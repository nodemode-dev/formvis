import json
import os
import re
import tempfile
from collections.abc import AsyncIterator, Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import BinaryIO, NamedTuple

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse, Response, StreamingResponse
from pydantic import BaseModel
from starlette.datastructures import FormData, UploadFile
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core import config, legacy
from app.services import project_format as pf
from app.services import sessions

router = APIRouter(tags=["projects"])
NAME = re.compile(r'[^/\\:*?"<>|\x00-\x1f\x7f]{1,120}')
#: The library writes .fvd (1.87.0); .fmv projects and those with the extensions from before the rename (core/legacy.py)
#: are still read, listed, opened and deleted, and saving one again writes .fvd in its place.
EXT, OLD_EXTS = ".fvd", (".fmv", *legacy.PROJECT_EXTENSIONS)
SUFFIXES = (EXT, *OLD_EXTS, ".canvasor", ".comp", ".zip")


def _library_path(name: str) -> Path:
    clean = name.strip()
    if not NAME.fullmatch(clean) or clean.startswith("."):
        raise HTTPException(400, "Invalid project name.")
    return config.projects_dir() / f"{clean}{EXT}"


def _existing(name: str) -> Path:
    """The library file for `name`: the .fmv one, or else one saved before the rename."""
    path = _library_path(name)
    if path.is_file():
        return path
    return next((o for o in (path.with_suffix(x) for x in OLD_EXTS) if o.is_file()), path)


def _project_name(raw: str) -> str:
    """A project name from a file or folder name, without any known project suffix."""
    name = raw.replace("\\", "/").rstrip("/").split("/")[-1] or "Untitled"
    trimmed = True
    while trimmed:
        trimmed = False
        for suffix in SUFFIXES:
            if name.lower().endswith(suffix) and len(name) > len(suffix):
                name = name[: -len(suffix)]
                trimmed = True
    return name.strip() or "Untitled"


def _refused(exc: pf.ProjectError, name: str = "") -> HTTPException:
    return HTTPException(413 if isinstance(exc, pf.ProjectTooLarge) else 422, f"{name}: {exc}" if name else str(exc))


async def _form(request: Request) -> AsyncIterator[FormData]:
    """The parts of a save, a package or an import, read with the project format's own limits: left alone, the framework
    stops a field at 1 MiB and a request at 1,000 files."""
    try:
        form = await request.form(max_files=config.MAX_PROJECT_FILES + 100, max_fields=config.MAX_PROJECT_FILES + 100, max_part_size=config.MAX_MANIFEST_BYTES)
    except StarletteHTTPException as exc:
        detail = str(exc.detail)
        if "exceeded maximum size" in detail:
            raise _refused(pf.too_much_data()) from exc
        if detail.startswith("Too many"):
            raise _refused(pf.too_many_pictures()) from exc
        raise
    try:
        yield form
    finally:
        await form.close()


def _field(form: FormData, key: str, default: str | None = None) -> str:
    value = form.get(key, default)
    if not isinstance(value, str):
        raise HTTPException(422, f"The {key} field is missing.")
    return value


def _uploads(form: FormData, key: str) -> list[UploadFile]:
    return [part for part in form.getlist(key) if isinstance(part, UploadFile)]


class Sent(NamedTuple):
    """A project as the window sends it, held to everything an open checks."""
    manifest: bytes
    assets: dict[str, BinaryIO]
    thumbnail: bytes


def _sent(form: FormData) -> Sent:
    raw = _field(form, "manifest").encode("utf-8", "replace")
    files = _uploads(form, "files")
    for upload in files:
        if not pf.safe_name(upload.filename or ""):
            raise HTTPException(400, "Unsafe asset name.")
    try:
        manifest = pf.parse_manifest(raw)
        pf.check_sizes([upload.size or 0 for upload in files])
        pf.validate(manifest, {upload.filename for upload in files})
    except pf.ProjectError as exc:
        raise _refused(exc) from exc
    return Sent(raw, {upload.filename: upload.file for upload in files}, _thumb(next(iter(_uploads(form, "thumbnail")), None)))


def _opened(package: Path | BinaryIO, name: str = "") -> tuple[str, dict, dict[str, pf.Asset]]:
    """A project file read into a new session: the session, the manifest and the pictures."""
    try:
        with pf.open_zip(package) as (manifest, assets):
            pf.validate(manifest, set(assets))
            return sessions.create(assets), manifest, assets
    except pf.ProjectError as exc:
        raise _refused(exc, name) from exc


@router.get("")
def library() -> list[dict]:
    items: dict[str, dict] = {}
    for suffix in (*OLD_EXTS, EXT):
        for path in config.projects_dir().glob(f"*{suffix}"):
            stat = path.stat()
            items[path.stem] = {"name": path.stem, "modified": stat.st_mtime, "size": stat.st_size}
    return sorted(items.values(), key=lambda item: item["modified"], reverse=True)


def _version(path: Path) -> str:
    """A library file's version (1.58.8): its modification time and size, which a synced folder changes when another
    device's copy arrives."""
    st = path.stat()
    return f"{st.st_mtime_ns}-{st.st_size}"


def _thumb(upload: UploadFile | None) -> bytes:
    """The thumbnail sent with a save (1.87.0), or nothing when none came or it is too large to keep."""
    if upload is None:
        return b""
    blob = upload.file.read(pf.MAX_THUMBNAIL + 1)
    return blob if len(blob) <= pf.MAX_THUMBNAIL else b""


def _local(request: Request) -> None:
    """Files by path are read and written only for formvis's own window (1.87.0): a page from anywhere else cannot send
    this header, because the browser asks the engine first and the engine's CORS answer names only formvis's origins."""
    if request.headers.get("x-formvis") != "1":
        raise HTTPException(403, "Only the formvis window can open or save files by path.")


def _disk_path(raw: str, kinds: tuple[str, ...], reading: bool) -> Path:
    """An absolute path on this computer with one of `kinds` as its extension; a file to read must exist, a folder to
    write in must exist."""
    path = Path(os.path.expanduser((raw or "").strip()))
    if not (raw or "").strip() or not path.is_absolute():
        raise HTTPException(400, "Give the file's full path.")
    if not path.name.lower().endswith(kinds):
        raise HTTPException(400, f"{path.name}: formvis takes {', '.join(kinds)} here.")
    if reading and not path.is_file():
        raise HTTPException(404, f"There is no file at {path}. It may have been moved, renamed or deleted.")
    if not reading and not path.parent.is_dir():
        raise HTTPException(400, f"The folder {path.parent} does not exist.")
    return path


def _write_atomic(target: Path, blob: bytes) -> None:
    with _atomic(target) as handle:
        handle.write(blob)


@contextmanager
def _atomic(target: Path) -> Iterator[BinaryIO]:
    """Written beside the target first, flushed to disk, then renamed over it, then the folder is flushed, so a failed save
    or a power cut never leaves half a file."""
    fd, tmp_name = tempfile.mkstemp(dir=target.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "wb") as handle:
            yield handle
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_name, target)
        try:
            dir_fd = os.open(target.parent, os.O_RDONLY)
            try:
                os.fsync(dir_fd)
            finally:
                os.close(dir_fd)
        except OSError:
            pass   # a platform that cannot open a folder (Windows) skips the folder flush
    except BaseException:
        Path(tmp_name).unlink(missing_ok=True)
        raise


def _write_project(target: Path, project: Sent) -> None:
    try:
        with _atomic(target) as out:
            pf.write_zip(out, project.manifest, project.assets, thumbnail=project.thumbnail)
    except OSError as exc:
        raise HTTPException(400, f"formvis could not write {target.name}: {exc.strerror or exc}.") from exc


@router.post("/save-to")
def save_to(request: Request, form: FormData = Depends(_form)) -> dict:
    """Save or Save As to a file the person chose in the desktop app's save panel (1.87.0): a .fvd anywhere on this
    computer, written atomically. A .fvd in the library folder is listed in the library as well."""
    _local(request)
    target = _disk_path(_field(form, "path"), (EXT,), False)
    _write_project(target, _sent(form))
    return {"name": target.stem, "path": str(target), "size": target.stat().st_size, "version": _version(target)}


class PathBody(BaseModel):
    path: str = ""


@router.post("/open-path")
def open_path(request: Request, body: PathBody) -> dict:
    """A project file at a path on this computer (1.87.0), from the desktop app's open panel, Open Recent or Home."""
    _local(request)
    path = _disk_path(body.path, SUFFIXES, True)
    return {**sessions.payload(*_opened(path, path.name), _project_name(path.name)), "version": _version(path), "path": str(path)}


@router.get("/thumbnail")
def thumbnail(request: Request, name: str = "", path: str = "") -> Response:
    """The thumbnail a saved project carries (1.87.0): a library project by `name`, or a file by `path`; 404 for one
    saved before thumbnails."""
    if path:
        _local(request)
        target = _disk_path(path, SUFFIXES, True)
    else:
        target = _existing(name)
        if not target.is_file():
            raise HTTPException(404, "Project not found.")
    blob = pf.read_thumbnail(target) or pf.stand_in_thumbnail(target)
    if blob is None:
        raise HTTPException(404, "This project has no thumbnail.")
    return Response(blob, media_type="image/png", headers={"Cache-Control": "no-cache"})


@router.post("/save")
def save(form: FormData = Depends(_form)) -> dict:
    """Saved atomically (a temporary file in the same folder, then renamed), and conflict-safe (1.58.8, L13): a save
    that names the version it was based on overwrites only a file still at that version; when the file changed since
    (another device's copy synced in, or another window saved), the save goes beside it as "name (conflict date time)"
    and the other version is kept. The answer carries the saved file's version for the next save."""
    name, base = _field(form, "name"), _field(form, "base", "")
    target = _library_path(name)
    project = _sent(form)
    conflict = bool(base) and target.is_file() and _version(target) != base
    if conflict:
        from datetime import datetime
        target = _library_path(f"{target.stem[:80]} (conflict {datetime.now().strftime('%Y-%m-%d %H.%M.%S')})")
    _write_project(target, project)
    if not conflict:
        for x in OLD_EXTS:
            target.with_suffix(x).unlink(missing_ok=True)
    out = {"name": target.stem, "path": str(target), "size": target.stat().st_size, "version": _version(target)}
    if conflict:
        out.update({"conflict": True, "kept": name.strip()})
    return out


def _synced() -> list[dict]:
    """Synced folders found on this computer (iCloud Drive, Dropbox, OneDrive, Google Drive), each with the Formvis
    folder suggested inside it."""
    home, found = Path.home(), []
    cands = [("iCloud Drive", home / "Library/Mobile Documents/com~apple~CloudDocs"), ("Dropbox", home / "Dropbox"), ("OneDrive", Path(os.environ.get("OneDrive", str(home / "OneDrive")))), ("Google Drive", home / "Google Drive")]
    cloud = home / "Library/CloudStorage"
    if cloud.is_dir():
        for d in sorted(cloud.iterdir()):
            label = d.name.split("-")[0].replace("GoogleDrive", "Google Drive")
            cands.append((label, d / "My Drive" if (d / "My Drive").is_dir() else d))
    for label, path in cands:
        if path.is_dir() and not any(f["base"] == str(path) for f in found):
            found.append({"label": label, "base": str(path), "suggested": str(path / "Formvis")})
    return found


@router.get("/folder")
def folder() -> dict:
    """Where the library is (1.58.8, L13), the default, and the synced folders found here to choose from."""
    current, default = config.projects_dir(), config.default_projects_dir()
    return {"folder": str(current), "default": str(default), "custom": current.resolve() != default.resolve(), "fixed": bool(os.environ.get("FORMVIS_LIBRARY_DIR", "").strip()), "synced": _synced()}


class FolderBody(BaseModel):
    folder: str = ""
    move: bool = False


def _free_beside(folder: Path, stem: str, suffix: str) -> Path:
    """`stem` in `folder`, or "stem (moved)", "stem (moved 2)" and on, the first name no file there has."""
    for n in range(1, 1000):
        dst = folder / (f"{stem}{suffix}" if n == 1 else f"{stem} (moved){suffix}" if n == 2 else f"{stem} (moved {n - 1}){suffix}")
        if not dst.exists():
            return dst
    raise HTTPException(status_code=409, detail=f"Too many projects named {stem} in that folder; nothing more was moved.")


@router.put("/folder")
def set_folder(body: FolderBody) -> dict:
    """The library moved to `folder` (empty: back to the default): made if missing and tested writable; with `move`,
    each project is copied there, checked by size, and only then removed here (a project of the same name there is
    kept, the one moved in renamed beside it)."""
    if os.environ.get("FORMVIS_LIBRARY_DIR", "").strip():
        raise HTTPException(status_code=409, detail="The library folder is set by FORMVIS_LIBRARY_DIR for this engine.")
    old = config.projects_dir()
    new = Path(body.folder).expanduser() if body.folder.strip() else config.default_projects_dir()
    if not new.is_absolute():
        raise HTTPException(status_code=400, detail="Give the folder's full path.")
    try:
        new.mkdir(parents=True, exist_ok=True)
        fd, probe = tempfile.mkstemp(dir=new, suffix=".tmp")
        os.close(fd)
        os.unlink(probe)
    except OSError as exc:
        raise HTTPException(status_code=400, detail=f"formvis cannot write in that folder: {exc.strerror or exc}.") from exc
    moved = 0
    if body.move and new.resolve() != old.resolve():
        import shutil
        for src in sorted(p for s in (EXT, *OLD_EXTS) for p in old.glob(f"*{s}")):
            dst = _free_beside(new, src.stem, src.suffix)
            shutil.copy2(src, dst)
            if dst.stat().st_size != src.stat().st_size:
                raise HTTPException(status_code=500, detail=f"{src.name} did not copy whole; nothing more was moved.")
            src.unlink()
            moved += 1
    settings = config.data_dir() / "library.json"
    if body.folder.strip():
        settings.write_text(json.dumps({"folder": str(new)}))
    else:
        settings.unlink(missing_ok=True)
    return {**folder(), "moved": moved}


@router.post("/package")
def package(form: FormData = Depends(_form)) -> Response:
    """The project as a downloadable zip, optionally inside one named folder, with its thumbnail when one is sent."""
    project, root = _sent(form), _field(form, "root", "")
    if root and (not NAME.fullmatch(root) or root.startswith(".")):
        raise HTTPException(400, "Invalid package folder name.")
    out = tempfile.TemporaryFile()
    try:
        pf.write_zip(out, project.manifest, project.assets, root, project.thumbnail)
        size = out.tell()
        out.seek(0)
    except BaseException:
        out.close()
        raise

    def pieces() -> Iterator[bytes]:
        with out:
            while piece := out.read(1024 * 1024):
                yield piece

    return StreamingResponse(pieces(), media_type="application/zip", headers={"Content-Length": str(size)})


@router.get("/library/{name}")
def open_library(name: str) -> dict:
    path = _existing(name)
    if not path.is_file():
        raise HTTPException(404, "Project not found.")
    return {**sessions.payload(*_opened(path), path.stem), "version": _version(path)}   # 1.58.8


@router.delete("/library/{name}")
def delete_library(name: str) -> dict:
    path = _library_path(name)
    path.unlink(missing_ok=True)
    for x in OLD_EXTS:
        path.with_suffix(x).unlink(missing_ok=True)
    return {"deleted": name}


@router.post("/import")
def import_project(form: FormData = Depends(_form)) -> dict:
    """Open a packaged project (one zip) or a dropped folder into a new session."""
    files, paths = _uploads(form, "files"), [path for path in form.getlist("paths") if isinstance(path, str)]
    if not files:
        raise HTTPException(422, "The files field is missing.")
    if len(files) == 1 and not paths:
        return sessions.payload(*_opened(files[0].file), _project_name(files[0].filename or ""))
    listed = [(paths[index] if index < len(paths) and paths[index] else (upload.filename or ""), upload.size or 0, upload.file) for index, upload in enumerate(files)]
    try:
        manifest, assets, folder = pf.read_folder(listed)
        pf.validate(manifest, set(assets))
        return sessions.payload(sessions.create(assets), manifest, assets, _project_name(folder))
    except pf.ProjectError as exc:
        raise _refused(exc) from exc


@router.get("/session/{sid}/{filename}")
def session_asset(sid: str, filename: str) -> FileResponse:
    path = sessions.asset_path(sid, filename)
    if path is None:
        raise HTTPException(404, "Asset not found.")
    return FileResponse(path, media_type="image/png")
