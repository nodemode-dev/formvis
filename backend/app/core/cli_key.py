"""The command line's key: a random value the engine makes on each start and writes into cli.key in its data folder,
readable by this user only. `./formvis cli` reads the file and sends the value in a header; a request carrying it is
the command line's own, which names its files and confirms risky commands itself. A caller that only names itself
formvis-cli is an outside agent like any other. The file is always made new (a file already there is removed first,
never written through), and it is removed when the engine stops."""

import hmac
import logging
import os
import secrets
from pathlib import Path

FILE_NAME = "cli.key"
HEADER = "x-formvis-cli-key"
_held: dict = {"value": None, "file": None}
log = logging.getLogger("formvis")


def path(data: Path) -> Path:
    return data / FILE_NAME


def _create(target: Path, value: str) -> None:
    """Writes value into a file that must not exist yet (O_EXCL, and no symbolic link followed), mode 0600."""
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_BINARY", 0)
    fd = os.open(target, flags, 0o600)
    try:
        os.write(fd, value.encode("ascii"))
    finally:
        os.close(fd)


def issue(data: Path) -> str | None:
    """A new key for this run, written to the data folder; None (no key, so the command line is asked like any agent)
    when the file cannot be made."""
    value = secrets.token_urlsafe(32)
    target = path(data)
    _held.update(value=None, file=None)
    try:
        target.unlink(missing_ok=True)
        _create(target, value)
    except OSError as exc:
        log.warning("the command line key could not be written to %s: %s", target, exc)
        return None
    _held.update(value=value, file=target)
    return value


def valid(given) -> bool:
    held = _held["value"]
    return isinstance(given, str) and bool(given) and bool(held) and hmac.compare_digest(given.encode("utf-8"), held.encode("ascii"))


def revoke() -> None:
    """Forgets this run's key and removes its file, when the file still holds it."""
    value, target = _held["value"], _held["file"]
    _held.update(value=None, file=None)
    if not value or target is None:
        return
    try:
        if target.read_text(encoding="ascii") == value:
            target.unlink()
    except (OSError, ValueError):
        pass
