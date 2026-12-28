"""Recovery copies kept by the engine, each a project file in the data folder's Recovery.

The window keeps its copies in the web view's IndexedDB, which belongs to its address. In a launch that could not have
its own port (core/window_origin.py) that store is left behind at the end, so the window keeps its copies here instead,
and every launch asks what is here."""
import re
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from starlette.datastructures import FormData

from app.core import config, window_key, window_origin
from app.routers.projects import EXT, _form, _opened, _sent, _write_project
from app.services import sessions

router = APIRouter(prefix="/api/recovery", tags=["recovery"])
COPY_ID = re.compile(r"[A-Za-z0-9-]{1,64}")


def _folder(request: Request) -> Path:
    if not config.is_desktop():
        raise HTTPException(404, "Not Found")
    window_key.require(request)
    return config.data_dir() / "Recovery"


def _copy(request: Request, copy_id: str) -> Path:
    if not COPY_ID.fullmatch(copy_id):
        raise HTTPException(400, "Invalid recovery copy.")
    return _folder(request) / f"{copy_id}{EXT}"


@router.get("")
def copies(request: Request) -> dict:
    """The copies here, and whether this window should keep its own here."""
    return {"away": window_origin.STATE["away"], "copies": sorted(path.stem for path in _folder(request).glob(f"*{EXT}"))}


@router.post("/{copy_id}")
def keep(request: Request, copy_id: str, form: FormData = Depends(_form)) -> dict:
    target = _copy(request, copy_id)
    project = _sent(form)
    target.parent.mkdir(parents=True, exist_ok=True)
    _write_project(target, project)
    return {"kept": copy_id}


@router.get("/{copy_id}")
def read(request: Request, copy_id: str) -> dict:
    path = _copy(request, copy_id)
    if not path.is_file():
        raise HTTPException(404, "Recovery copy not found.")
    return sessions.payload(*_opened(path), copy_id)


@router.delete("/{copy_id}")
def drop(request: Request, copy_id: str) -> dict:
    _copy(request, copy_id).unlink(missing_ok=True)
    return {"dropped": copy_id}
