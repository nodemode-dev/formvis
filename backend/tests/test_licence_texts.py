"""licenses/ holds the licence text of everything formvis ships, and setup/collect_licenses.py --check says when it does not."""

import shutil
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "setup"))

import collect_licenses  # noqa: E402
import licenses_rust  # noqa: E402


def test_the_licence_folder_covers_what_ships():
    assert collect_licenses.check() == []


def test_every_locked_crate_has_a_section_and_each_section_has_texts_or_a_note():
    text = (ROOT / "licenses" / collect_licenses.RUST_FILE).read_text(encoding="utf-8")
    assert licenses_rust.listed(ROOT / "licenses" / collect_licenses.RUST_FILE) == set(licenses_rust.locked(ROOT))
    for block in licenses_rust.blocks(text)[1:-1]:
        assert block.startswith("crate: ") and ("[[ " in block or "\nNote: " in block), block.splitlines()[0]


@pytest.fixture
def copied(tmp_path, monkeypatch):
    out = tmp_path / "licenses"
    shutil.copytree(ROOT / "licenses", out)
    monkeypatch.setattr(collect_licenses, "OUT", out)
    return out


def test_the_check_names_a_crate_npm_package_runtime_or_ffmpeg_note_that_is_missing(copied):
    rust = copied / collect_licenses.RUST_FILE
    first = sorted(licenses_rust.locked(ROOT))[0]
    blocks = licenses_rust.blocks(rust.read_text(encoding="utf-8"))
    rust.write_text((licenses_rust.RULE + "\n").join(b for b in blocks if not b.startswith(f"crate: {first[0]} {first[1]}\n")), encoding="utf-8")
    shutil.rmtree(copied / "npm" / "pako")
    (copied / "python-runtime" / "LICENSE.txt").unlink()
    (copied / collect_licenses.FFMPEG_FILE).write_text("old", encoding="utf-8")
    problems = collect_licenses.check()
    assert f"crate {first[0]} {first[1]} is in a Cargo.lock but not in licenses/{collect_licenses.RUST_FILE}" in problems
    assert "npm pako ships in the window but licenses/npm/pako/ is missing" in problems
    assert any("python-runtime" in p for p in problems) and any(collect_licenses.FFMPEG_FILE in p for p in problems)


def test_a_crate_without_a_registry_source_keeps_its_earlier_licence_and_says_so(tmp_path):
    earlier = tmp_path / "rust-crates.txt"
    earlier.write_text(f"intro\n\n{licenses_rust.RULE}\ncrate: demo 1.0.0\nLicence: MIT\nSource: https://example.invalid/demo\n\n", encoding="utf-8")
    known = licenses_rust.previous(earlier)
    info = licenses_rust.describe(("demo", "1.0.0"), [str(tmp_path / "none")], known)
    assert (info["licence"], info["source"], info["files"], info["note"]) == ("MIT", "https://example.invalid/demo", [], licenses_rust.NO_SOURCE)
