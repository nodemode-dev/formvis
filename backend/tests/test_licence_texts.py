"""licenses/ holds the licence text of everything formvis ships, and setup/collect_licenses.py --check says when it does not."""

import shutil
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "setup"))

import collect_licenses  # noqa: E402
import licenses_rust  # noqa: E402
import licenses_vendored  # noqa: E402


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


def test_a_crate_that_ships_no_licence_file_takes_its_kept_texts_and_names_their_source():
    info = licenses_rust.kept(("objc2", "0.6.4"))
    names = [name for name, _text in info["files"]]
    assert names[-1] == licenses_vendored.SOURCE and "LICENSE-MIT.txt" in names
    assert info["note"].startswith(licenses_rust.KEPT + "upstream ")
    assert "github.com/madsmtm/objc2/blob/" in info["note"]
    reconstructed = licenses_rust.kept(("dispatch", "0.2.0"))
    assert "reconstructed from SPDX MIT" in reconstructed["note"] and "license-list-data" in reconstructed["note"]
    assert licenses_rust.kept(("demo", "1.0.0")) == {"files": [], "note": licenses_rust.NO_FILES}


def test_no_listed_crate_or_package_is_bare_while_texts_are_kept_for_it():
    assert licenses_rust.bare(ROOT / "licenses" / collect_licenses.RUST_FILE) == set()
    assert not list((ROOT / "licenses").glob(f"python*/flatbuffers/{collect_licenses.NO_FILE}"))
    assert (ROOT / "licenses" / "python" / "flatbuffers" / licenses_vendored.SOURCE).is_file()


def test_the_check_names_a_bare_entry_whose_texts_are_kept(copied):
    rust = copied / collect_licenses.RUST_FILE
    blocks = licenses_rust.blocks(rust.read_text(encoding="utf-8"))
    bare = [f"crate: dispatch 0.2.0\nLicence: MIT\nSource: x\nNote: {licenses_rust.NO_FILES}\n\n"
            if b.startswith("crate: dispatch 0.2.0\n") else b for b in blocks]
    rust.write_text((licenses_rust.RULE + "\n").join(bare), encoding="utf-8")
    folder = copied / "python" / "flatbuffers"
    shutil.rmtree(folder)
    folder.mkdir()
    (folder / collect_licenses.NO_FILE).write_text("flatbuffers 25.12.19 carries no licence file in its distribution\n", encoding="utf-8")
    problems = collect_licenses.check()
    assert any(p.startswith("crate dispatch 0.2.0 is listed with no licence file") for p in problems)
    assert any(p.startswith("licenses/python/flatbuffers/ has NO-LICENCE-FILE.txt") for p in problems)
