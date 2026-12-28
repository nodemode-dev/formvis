"""Opening .cdr and .cmx drawings: formvis's use of vectorimport, a separate program it runs as a child process with a
time limit and never loads. vectorimport.py beside this is the family's client, copied unchanged; app/data/vectorimport.json
is the record its install checks the download against."""

import sys
import tempfile
import threading
from pathlib import Path

from app.core import config
from app.services import vectorimport

RECORD = Path(getattr(sys, "_MEIPASS", str(Path(__file__).resolve().parent.parent))) / "data" / "vectorimport.json"
SUFFIXES = vectorimport.EXTENSIONS
STATUS = {"missing": 424, "not_a_drawing": 415, "unsupported": 415, "limit": 413, "file": 422, "install": 502}
MISSING = "formvis needs the drawing reader to open .cdr and .cmx files, and it is not installed."
_installing = threading.Lock()


class DrawingError(Exception):
    def __init__(self, kind: str, message: str):
        super().__init__(message)
        self.kind, self.status = kind, STATUS.get(kind, 422)


def _said(error: vectorimport.VectorImportError) -> DrawingError:
    return DrawingError(error.kind, str(error))


def installed() -> bool:
    return vectorimport.find(config.data_dir()) is not None


def read(path: Path) -> dict:
    """A drawing's pages as SVG text with their size in inches, and what could not be carried."""
    if not installed():
        raise DrawingError("missing", MISSING)
    try:
        found = vectorimport.read_drawing(path, config.data_dir())
    except vectorimport.VectorImportError as error:
        raise _said(error) from None
    return {"pages": [{"svg": p.svg, "width": p.width, "height": p.height, "unit": p.unit} for p in found.pages], "warnings": found.warnings, "fonts": found.fonts}


def read_bytes(source, name: str) -> dict:
    """The same for an uploaded file, kept in a private temporary folder while it is read."""
    suffix = Path(name).suffix.lower()
    with tempfile.TemporaryDirectory(prefix="formvis-drawing-", ignore_cleanup_errors=True) as made:
        path = Path(made) / f"drawing{suffix if suffix in SUFFIXES else '.cdr'}"
        size = 0
        with path.open("wb") as out:
            while block := source.read(1 << 20):
                size += len(block)
                if size > config.MAX_ASSET_BYTES:
                    raise DrawingError("limit", "A drawing may be 512 MB at most.")
                out.write(block)
        return read(path)


def install() -> None:
    if not _installing.acquire(blocking=False):
        raise DrawingError("install", "The drawing reader is being installed.")
    try:
        if not installed():
            vectorimport.install(RECORD, config.data_dir())
    except vectorimport.VectorImportError as error:
        raise _said(error) from None
    except (OSError, ValueError, KeyError) as error:
        raise DrawingError("install", f"The drawing reader could not be installed: {error}") from None
    finally:
        _installing.release()
