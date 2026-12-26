"""File > Send To: formvis's side of formlink, the family's hand-over folder (setup/formlink.py installs it into
backend/vendor). Presence while the engine runs, what formvis takes, and starting an installed app. A formvis without
the package has no Send To and says so; nothing else depends on it."""

import logging
import os
import subprocess
import sys
import threading
from pathlib import Path

from app import __version__
from app.core import startup

VENDOR = Path(__file__).resolve().parents[2] / "vendor"
if VENDOR.is_dir() and str(VENDOR) not in sys.path:
    sys.path.insert(0, str(VENDOR))

try:
    import formlink
    from formlink.fastapi_routes import router as link_routes
except ImportError:
    formlink = None
    link_routes = None

APP, NAME = "formvis", "FormVis"
ACCEPTS = (("picture", ("png", "tiff", "psd")), ("vector", ("svg", "fpth")))
DOES = ("photo-edit", "photo-composite")
MISSING = "Send To needs the formlink package, which this copy of formvis was made without. Run python3 setup/formlink.py, then start formvis again."
QUIET = ("/api/link/inbox ", "/api/link/apps ")

_lock = threading.Lock()
_state: dict = {"presence": None}
log = logging.getLogger("formvis.link")


class LaunchError(Exception):
    pass


class QuietPolls(logging.Filter):
    """The window looks in the inbox every few seconds; those reads stay out of the log file."""

    def filter(self, record: logging.LogRecord) -> bool:
        line = record.getMessage()
        return not (" 200" in line and any(q in line for q in QUIET))


_quiet = QuietPolls()


def ready() -> bool:
    return formlink is not None and os.environ.get("FORMVIS_PLATFORM") != "android"


def present(port: int) -> None:
    """Announces this engine at the port it really listens on. A second call does nothing; a folder that cannot be used is logged."""
    if not ready() or not port:
        return
    with _lock:
        if _state["presence"] is not None:
            return
        try:
            _state["presence"] = formlink.announce(APP, NAME, __version__, f"http://127.0.0.1:{port}", ACCEPTS, DOES)
        except (formlink.LinkError, OSError) as exc:
            _state["presence"] = False
            log.warning("formvis is not shown to the other Form apps: %s", exc)
            return
        logging.getLogger("uvicorn.access").addFilter(_quiet)


def gone() -> None:
    with _lock:
        held, _state["presence"] = _state["presence"], None
    if held:
        held.withdraw()


def overview() -> dict:
    """For agents: the apps formvis can hand work to, and what waits here."""
    kinds = [(kind, fmt) for kind, formats in ACCEPTS for fmt in formats]
    apps = [a.as_dict() for a in formlink.apps() if a.app != APP and (not a.ready or any(a.takes(*k) for k in kinds))]
    waiting = [{"id": p.id, "from": p.sender, "kind": p.kind, "title": p.title, "files": [f.name for f in p.files], "returned": p.returned, "made": p.made} for p in formlink.inbox(APP)]
    return {"apps": apps, "waiting": waiting}


def _target(folder: Path, app: str) -> Path | None:
    """What to start inside an app's own folder: the bundle on macOS, the AppImage or the program named after the app elsewhere."""
    if folder.is_file():
        return folder
    here = folder
    for _ in range(3):
        if sys.platform == "darwin" and here.suffix.lower() == ".app":
            return here
        entries = sorted(p for p in here.iterdir() if not p.name.startswith("."))
        if sys.platform == "darwin":
            hit = next((p for p in entries if p.suffix.lower() == ".app"), None)
        elif sys.platform == "win32":
            hit = next((p for p in entries if p.is_file() and p.suffix.lower() == ".exe" and p.stem.lower() == app), None)
        else:
            files = [p for p in entries if p.is_file()]
            hit = next((p for p in files if p.suffix.lower() == ".appimage"), None) or next((p for p in files if p.name.lower() == app and os.access(p, os.X_OK)), None)
        if hit:
            return hit
        inner = [p for p in entries if p.is_dir()]
        if len(inner) != 1:
            return None
        here = inner[0]
    return None


def open_app(app: str) -> None:
    """Starts an app FormPortal installed. Only a path from FormPortal's own record is started, never one a caller gives."""
    found = next((a for a in formlink.apps(probe=False) if a.app == app), None)
    if found is None or found.path is None:
        raise LaunchError("That app is not installed on this computer. FormPortal installs it.")
    try:
        target = _target(Path(found.path), app)
    except OSError:
        target = None
    if target is None:
        raise LaunchError(f"formvis could not find the program of {found.name}. Open it yourself, then send again.")
    if sys.platform == "darwin":
        try:
            started = subprocess.run(["open", str(target)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20).returncode == 0
        except (OSError, subprocess.TimeoutExpired):
            started = False
    else:
        started = startup.open_app(target)
    if not started:
        raise LaunchError(f"{found.name} did not start. Open it yourself, then send again.")
