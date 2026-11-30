"""Licence texts kept in setup/licence_texts/ for packages and crates whose published form carries no licence file.

Each folder, setup/licence_texts/<crate|python|npm>/<name>-<version>/, holds the licence files from the package's
upstream repository at the published commit or tag, or the SPDX standard text with the holders the metadata names when
upstream has none, and a SOURCE.txt saying which. setup/collect_licenses.py uses them in place of a bare entry."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "licence_texts"
SOURCE = "SOURCE.txt"
FILE_URL = re.compile(r"^\s+(\S+): (https?://\S+)$", re.M)


def folder(kind: str, name: str, version: str) -> Path | None:
    """The kept folder for this package and version, when there is one with a SOURCE.txt."""
    path = ROOT / kind / f"{name}-{version}"
    return path if (path / SOURCE).is_file() else None


def files(path: Path) -> list[tuple[str, str]]:
    """The licence files in a kept folder, SOURCE.txt last, as (name, text)."""
    names = sorted(p.name for p in path.iterdir() if p.is_file() and p.name != SOURCE)
    return [(name, (path / name).read_text(encoding="utf-8", errors="replace")) for name in [*names, SOURCE]]


def source_line(path: Path) -> str:
    """One line naming where the texts come from: the upstream files and their ref, or the SPDX text used."""
    text = (path / SOURCE).read_text(encoding="utf-8")
    urls = ", ".join(f"{name} ({url})" for name, url in FILE_URL.findall(text))
    first = text.splitlines()[0].strip() if text.strip() else ""
    if first.startswith("reconstructed"):
        return f"{first}: {urls}"
    return f"upstream {urls}"
