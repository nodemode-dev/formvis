import hashlib
import re
import secrets
import shutil
import time
from pathlib import Path

from app.core import config
from app.services.project_format import Asset, ProjectTooLarge, safe_name

SID = re.compile(r"\A[0-9a-f]{32}\Z")


def prune() -> None:
    cutoff = time.time() - config.SESSION_TTL_SECONDS
    for folder in config.sessions_dir().iterdir():
        if folder.is_dir() and folder.stat().st_mtime < cutoff:
            shutil.rmtree(folder, ignore_errors=True)


def _kept_as(name: str) -> str:
    """A long name (a nested smart object's) is kept under its hash: Windows stops a whole path at 260 characters."""
    return name if len(name) <= 100 else hashlib.sha256(name.encode()).hexdigest()


def create(assets: dict[str, Asset]) -> str:
    prune()
    needed = sum(asset.size for asset in assets.values())
    if needed > shutil.disk_usage(config.sessions_dir()).free:
        raise ProjectTooLarge(f"There is not enough free disk space to open this project: it needs {needed // 1048576 + 1:,} MB for its pictures.")
    sid = secrets.token_bytes(16).hex()
    images = config.sessions_dir() / sid / "images"
    images.mkdir(parents=True, exist_ok=True)
    try:
        for asset_name, asset in assets.items():
            with asset.open() as source, open(images / _kept_as(asset_name), "wb") as out:
                shutil.copyfileobj(source, out, 1024 * 1024)
    except BaseException:
        shutil.rmtree(images.parent, ignore_errors=True)
        raise
    return sid


def asset_path(sid: str, name: str) -> Path | None:
    if not sid or not SID.fullmatch(sid) or not safe_name(name):
        return None
    found = config.sessions_dir() / sid / "images" / _kept_as(name)
    return found if found.is_file() else None


def payload(sid: str, manifest: dict, assets: dict[str, Asset], name: str) -> dict:
    return {"session": sid, "name": name, "manifest": manifest, "images": {key: f"/api/projects/session/{sid}/{key}" for key in assets}}
