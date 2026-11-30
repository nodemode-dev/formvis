"""The engine's client for the FormBridge pack inside the user's ComfyUI server (contract 1): handshake, workflows,
readiness, inputs, jobs, files, and one websocket follower per ComfyUI address that keeps the latest progress and
preview of each job in memory."""

import json
import mimetypes
import threading
import time
import urllib.error
import urllib.parse
import uuid
from pathlib import Path

from app import __version__
from app.core import config
from app.services import comfyui_auth, outbound

try:
    from websockets.sync.client import connect as _ws_connect
except ImportError:
    _ws_connect = None

PREFIX = "/formbridge/v1"
CONTRACT = "1"
CLIENT_ID = "formvis-" + uuid.uuid4().hex[:16]
PACK = "Comfy-FormBridge-Suite"
NOT_INSTALLED = (f"The {PACK} pack is not installed in this ComfyUI. Put it in ComfyUI's custom_nodes folder, "
                 "restart ComfyUI, then try again.")
STATUS_TIMEOUT = 3
LONG_TIMEOUT = 600
MOVIE = {".mp4", ".mov", ".mkv", ".webm"}

_lock = threading.Lock()
_progress: dict[str, dict] = {}
_preview: dict[str, dict] = {}
_followers: dict[str, threading.Event] = {}
_active: dict[str, float] = {}
_inputs: dict[str, list[str]] = {}
_last: dict[str, str] = {}
DEFAULT_TARGET = "http://127.0.0.1:8188"
CACHE_DAYS = 7
SIGN_IN_HINT = "Something at {base} asks for the sign-in set up in Preferences > Plugins; formvis signs in when it sends a job."


class BridgeError(Exception):
    def __init__(self, status: int, message: str, code: str = "", detail=None):
        super().__init__(message)
        self.status, self.code, self.detail = status, code, detail


def base(target: str) -> str:
    return outbound.base(target, "ComfyUI", DEFAULT_TARGET)


def _target_file() -> Path:
    return _cache_dir() / "target.json"


def remember(target: str) -> None:
    root = base(target)
    with _lock:
        if _last.get("target") == root:
            return
        _last["target"] = root
    try:
        _target_file().write_text(json.dumps({"target": root}), encoding="utf-8")
    except OSError:
        pass


def last_target() -> str:
    with _lock:
        if _last.get("target"):
            return _last["target"]
    try:
        saved = json.loads(_target_file().read_text(encoding="utf-8")).get("target")
        return base(saved) if isinstance(saved, str) else DEFAULT_TARGET
    except Exception:
        return DEFAULT_TARGET


def _headers(extra: dict | None = None, probe: bool = False) -> dict:
    return {**comfyui_auth.headers(probe), "X-FormBridge-Contract": CONTRACT,
            "X-FormBridge-Client": f"formvis/{__version__}", **(extra or {})}


def _plain(status: int, raw: bytes, root: str = "") -> BridgeError:
    if status in (401, 403) and comfyui_auth.needs_sign_in():
        return BridgeError(status, SIGN_IN_HINT.format(base=root), "sign_in")
    try:
        err = json.loads(raw or b"{}").get("error") or {}
    except (ValueError, AttributeError):
        err = {}
    code, message = str(err.get("code") or ""), str(err.get("message") or "")
    if status in (404, 405) and not code:
        return BridgeError(404, NOT_INSTALLED, "not_installed")
    if code == "unsupported_contract":
        message = "This ComfyUI's FormBridge pack does not serve contract 1. Update the pack."
    return BridgeError(status, message or f"ComfyUI answered with status {status}.", code, err.get("detail"))


def _open(url: str, data: bytes | None, headers: dict, method: str, timeout: float):
    try:
        return outbound.request(url, data, headers, method, timeout)
    except urllib.error.HTTPError as exc:
        raise _plain(exc.code, exc.read(), url.split(PREFIX)[0]) from None
    except (urllib.error.URLError, OSError, ValueError) as exc:
        detail = outbound.unreachable("ComfyUI", url.split(PREFIX)[0], "Preferences > Plugins", exc).detail
        raise BridgeError(502, str(detail), "unreachable") from None


def call(target: str, method: str, path: str, body: dict | None = None, timeout: float = STATUS_TIMEOUT, probe: bool = False) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    extra = {"Content-Type": "application/json"} if data is not None else None
    with _open(base(target) + PREFIX + path, data, _headers(extra, probe), method, timeout) as r:
        try:
            return json.loads(r.read() or b"{}")
        except ValueError:
            raise BridgeError(502, "ComfyUI sent an answer formvis could not read.", "bad_answer") from None


def handshake(target: str) -> dict:
    try:
        hs = call(target, "GET", "/handshake", probe=True)
    except BridgeError as exc:
        if exc.code == "not_installed":
            return {"installed": False, "message": NOT_INSTALLED}
        raise
    comfy = hs.get("comfyui") or {}
    out = {"installed": True, "pack": hs.get("pack"), "contract": hs.get("contract"), "comfyui": comfy,
           "supported": bool(comfy.get("supported")), "memory_profile": hs.get("memory_profile"), "device": hs.get("device")}
    if 1 not in (hs.get("contract") or []):
        out["message"] = "This ComfyUI's FormBridge pack does not serve contract 1. Update the pack."
    elif not out["supported"]:
        out["message"] = (f"This ComfyUI ({comfy.get('version') or 'unknown version'}) is too old for the FormBridge pack. "
                          f"Update ComfyUI to {comfy.get('minimum') or 'a newer version'} or later.")
    return out


def readiness(target: str, workflow: str) -> dict:
    return call(target, "GET", f"/workflows/{urllib.parse.quote(workflow, safe='')}/readiness", probe=True)


def workflows(target: str) -> dict:
    items = call(target, "GET", "/workflows").get("workflows") or []

    def ready(entry: dict) -> dict:
        try:
            return {**entry, "ready": bool(readiness(target, str(entry.get("id"))).get("ready"))}
        except BridgeError:
            return {**entry, "ready": False}

    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=6) as pool:
        return {"workflows": list(pool.map(ready, [w for w in items if isinstance(w, dict)]))}


def _kind(names: list[str], slot_type: str = "") -> str:
    movie = any(Path(n).suffix.lower() in MOVIE for n in names)
    if slot_type in ("image", "mask"):
        return "still"
    if slot_type == "frames":
        return "sequence"
    if slot_type == "movie" or movie:
        return "movie"
    if slot_type == "video" or len(names) > 1:
        return "sequence"
    return "still"


def _slot_types(target: str, workflow: str) -> dict[str, str]:
    try:
        entry = call(target, "GET", f"/workflows/{urllib.parse.quote(workflow, safe='')}")
    except BridgeError:
        return {}
    entry = entry.get("workflow", entry) if isinstance(entry, dict) else {}
    return {str(s.get("name")): str(s.get("type") or "") for s in entry.get("slots") or [] if isinstance(s, dict)}


def _stream(heads: list[bytes], paths: list[Path], tail: bytes):
    for head, path in zip(heads, paths):
        yield head
        with open(path, "rb") as fh:
            while chunk := fh.read(1 << 20):
                yield chunk
        yield b"\r\n"
    yield tail


def upload(target: str, files: list[tuple[str, Path, str]], kind: str | None = None) -> dict:
    boundary = uuid.uuid4().hex
    kind = kind or _kind([n for n, _, _ in files])
    lead = f"--{boundary}\r\nContent-Disposition: form-data; name=\"kind\"\r\n\r\n{kind}\r\n".encode()
    heads, paths = [], []
    for name, path, ctype in files:
        safe = name.replace('"', "").replace("\r", "").replace("\n", "") or "input.png"
        ctype = ctype or mimetypes.guess_type(safe)[0] or "application/octet-stream"
        heads.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"files\"; filename=\"{safe}\"\r\n"
                     f"Content-Type: {ctype}\r\n\r\n".encode())
        paths.append(Path(path))
    heads[0:1] = [lead + heads[0]] if heads else []
    tail = f"--{boundary}--\r\n".encode()
    length = sum(len(h) + p.stat().st_size + 2 for h, p in zip(heads, paths)) + len(tail)
    headers = _headers({"Content-Type": f"multipart/form-data; boundary={boundary}", "Content-Length": str(length)})
    with _open(base(target) + PREFIX + "/inputs", _stream(heads, paths, tail), headers, "POST", LONG_TIMEOUT) as r:
        return (json.loads(r.read() or b"{}").get("input") or {})


def _keyframes(target: str, slot: str, frames, files: list[tuple[str, Path, str]], sent: list[str]) -> list[dict]:
    if not isinstance(frames, list) or len(frames) != len(files):
        raise BridgeError(400, f"The {slot} slot needs one frame number for each keyframe picture, in the same order.", "bad_slot")
    keys = []
    seen = [f for f in frames if isinstance(f, int) and not isinstance(f, bool)]
    twice = next((f for i, f in enumerate(seen) if f in seen[:i]), None)
    if twice is not None:
        raise BridgeError(400, f"Each keyframe needs its own frame; frame {twice} is given more than once.", "bad_slot")
    for frame, item in zip(frames, files):
        if isinstance(frame, bool) or not isinstance(frame, int) or frame < 0 or frame % 8:
            raise BridgeError(400, f"Keyframes go on frames 0, 8, 16 and so on; frame {frame} is not one of them.", "bad_slot")
        input_id = upload(target, [item], "still").get("id")
        if input_id:
            sent.append(str(input_id))
        keys.append({"frame": frame, "input": input_id})
    return keys


def run(target: str, workflow: str, slots: dict, media: dict[str, list[tuple[str, Path, str]]], reuse: bool) -> dict:
    filled, sent = dict(slots), []
    types = _slot_types(target, workflow) if media else {}
    try:
        for slot, files in media.items():
            if types.get(slot) == "keyframes":
                filled[slot] = _keyframes(target, slot, slots.get(slot), files, sent)
                continue
            filled[slot] = upload(target, files, _kind([n for n, _, _ in files], types.get(slot, ""))).get("id")
            if filled[slot]:
                sent.append(str(filled[slot]))
        job = call(target, "POST", "/jobs", {"workflow": workflow, "slots": filled, "client_id": CLIENT_ID, "reuse": reuse},
                   timeout=30).get("job") or {}
    except BridgeError:
        _drop_inputs(target, sent)
        raise
    if not job.get("id") or job.get("state") in ("done", "failed", "cancelled"):
        _drop_inputs(target, sent)
    else:
        with _lock:
            _inputs[str(job["id"])] = sent
        _watch(target, str(job["id"]))
    return job


def _drop_inputs(target: str, ids: list[str]) -> None:
    for input_id in ids:
        try:
            call(target, "DELETE", f"/inputs/{urllib.parse.quote(input_id, safe='')}", timeout=STATUS_TIMEOUT)
        except BridgeError:
            pass


def job(target: str, job_id: str) -> dict:
    j = call(target, "GET", f"/jobs/{urllib.parse.quote(job_id, safe='')}").get("job") or {}
    out: dict = {"job": j}
    spent: list[str] = []
    with _lock:
        live, shot = _progress.get(job_id), _preview.get(job_id)
        if j.get("state") in ("done", "failed", "cancelled"):
            _active.pop(job_id, None)
            _progress.pop(job_id, None)
            _preview.pop(job_id, None)
            spent = _inputs.pop(job_id, [])
        else:
            _active[job_id] = time.monotonic()
    if spent:
        _drop_inputs(target, spent)
    if live and j.get("state") == "running":
        j["progress"] = live
    if shot and j.get("state") == "running":
        out["preview"] = shot
    if j.get("state") not in ("done", "failed", "cancelled"):
        _watch(target, job_id)
    return out


def cancel(target: str, job_id: str) -> dict:
    return call(target, "POST", f"/jobs/{urllib.parse.quote(job_id, safe='')}/cancel", {}, timeout=10).get("job") or {}


def _cache_dir() -> Path:
    folder = config.data_dir() / "formbridge"
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def file(target: str, file_id: str) -> tuple[Path, str]:
    if not (file_id.startswith("f_") and len(file_id) == 34 and all(c in "0123456789abcdef" for c in file_id[2:])):
        raise BridgeError(400, "That is not a FormBridge file id.", "bad_request")
    folder = _cache_dir()
    kept = next((p for p in folder.glob(file_id + "*") if not p.name.endswith(".part")), None)
    if kept:
        return kept, mimetypes.guess_type(kept.name)[0] or "application/octet-stream"
    _sweep(folder)
    with _open(base(target) + PREFIX + "/files/" + file_id, None, _headers(), "GET", LONG_TIMEOUT) as r:
        ctype = r.headers.get("Content-Type", "application/octet-stream")
        ext = mimetypes.guess_extension(ctype.split(";")[0].strip()) or ""
        dest = folder / (file_id + ext)
        part = dest.with_suffix(dest.suffix + ".part")
        part.unlink(missing_ok=True)
        with open(part, "wb") as fh:
            while chunk := r.read(1 << 20):
                fh.write(chunk)
        part.replace(dest)
    return dest, ctype


def _sweep(folder: Path) -> None:
    cutoff = time.time() - CACHE_DAYS * 86400
    for p in folder.glob("f_*"):
        try:
            if p.stat().st_mtime < cutoff:
                p.unlink()
        except OSError:
            pass


def sweep_sends() -> None:
    import shutil
    cutoff = time.time() - 86400
    for p in (_cache_dir() / "send").glob("*"):
        try:
            if p.is_dir() and not p.is_symlink() and p.stat().st_mtime < cutoff:
                shutil.rmtree(p, ignore_errors=True)
        except OSError:
            pass


def _watch(target: str, job_id: str) -> None:
    with _lock:
        _active[job_id] = time.monotonic()
        root = base(target)
        if _ws_connect is None or root in _followers:
            return
        stop = threading.Event()
        _followers[root] = stop
    threading.Thread(target=_follow, args=(root, stop), daemon=True, name="formbridge-ws").start()


def _idle() -> bool:
    now = time.monotonic()
    with _lock:
        for k, seen in list(_active.items()):
            if now - seen > 600:
                _active.pop(k, None)
        return not _active


def _follow(root: str, stop: threading.Event) -> None:
    url = ("wss" if root.startswith("https") else "ws") + root[root.index(":"):] + "/ws?clientId=" + CLIENT_ID
    try:
        while not stop.is_set() and not _idle():
            try:
                with _ws_connect(url, additional_headers=comfyui_auth.headers() or None, open_timeout=3, max_size=2**25) as ws:
                    while not stop.is_set() and not _idle():
                        try:
                            msg = ws.recv(timeout=1)
                        except TimeoutError:
                            continue
                        if isinstance(msg, str):
                            _take(msg)
            except Exception:
                stop.wait(2)
    finally:
        with _lock:
            _followers.pop(root, None)


def _take(msg: str) -> None:
    try:
        m = json.loads(msg)
        kind, data = m.get("type"), m.get("data") or {}
        jid = str(data.get("job") or "")
    except (ValueError, AttributeError):
        return
    if not jid:
        return
    with _lock:
        if jid not in _active:
            return
        if kind == "formbridge.progress":
            _progress[jid] = {"value": data.get("value"), "max": data.get("max"), "node": data.get("node")}
        elif kind == "formbridge.preview" and isinstance(data.get("image"), str):
            mime = str(data.get("mime") or "image/jpeg")
            _preview[jid] = {"step": data.get("step"), "steps": data.get("steps"),
                             "image": f"data:{mime};base64,{data['image']}"}
