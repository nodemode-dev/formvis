#!/usr/bin/env python3
"""Collect the licence texts of everything formvis ships into licenses/.

Run it from the engine's build environment so the Python part sees the installed packages:

    backend/venv/bin/python setup/collect_licenses.py            (Windows: backend\\venv\\Scripts\\python)

Steps: python, npm, rust, runtime. Name some to run only those, for example `collect_licenses.py npm rust`.
Each Python package's folder is replaced on its own, so packages collected on another system or with the ML extras stay.
Rust reads the two Cargo.lock files and each crate's licence files from the cargo registry into licenses/rust-crates.txt
(setup/licenses_rust.py). Runtime copies the interpreter's LICENSE.txt and writes licenses/ffmpeg.txt for the FFmpeg
build the engine downloads. A package or crate that carries no licence file takes the upstream (or SPDX) texts kept for
it in setup/licence_texts/ with their SOURCE.txt; one with none kept is recorded with its licence and source.

    python setup/collect_licenses.py --check

fails when licenses/ lacks a package installed from backend/requirements.txt, an npm package that ships in the window,
a crate in either Cargo.lock, the interpreter's licence or the current FFmpeg note. CI runs it in the test job.
"""
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "licenses"
LICENSE_NAME = re.compile(r"^(licen[cs]e|licen[cs]es|copying|notice|copyright)([-_. ].*)?$", re.I)
SKIP_TOOLS = {"pip", "setuptools", "wheel", "pytest", "pluggy", "iniconfig", "pyinstaller"}
HAND_KEPT = {"pillow-heif"}   # its LICENSES_bundled.txt describes the decoder-only build that ships, not the PyPI wheel
RUST_FILE = "rust-crates.txt"
FFMPEG_FILE = "ffmpeg.txt"
FFMPEG_NOTE = """FFmpeg {release} (LGPL-2.1-or-later), downloaded, not bundled

formvis does not ship FFmpeg. When no ffmpeg is installed (and FORMVIS_FFMPEG is not
set), the engine downloads this LGPL build (--disable-gpl --disable-nonfree; libopus
and libvpx BSD-3-Clause) on first use from

    https://github.com/nodemode-dev/formai-binaries/releases/tag/ffmpeg-{release}

checks each file against backend/app/ffmpeg_record.py and runs it as a separate
program. That release carries its own THIRD-PARTY-NOTICES.txt (the licences of
everything in the build), LGPL-2.1.txt (the licence text) and the source code, and
the engine keeps those files beside the program it downloads. The LGPL-2.1 text is
also at https://www.gnu.org/licenses/old-licenses/lgpl-2.1.txt. An ffmpeg already
installed is used instead and keeps its own licence.
"""


def norm(name):
    return re.sub(r"[-_.]+", "-", name).lower()


def read_requirements(path):
    names = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.split("#")[0].strip()
        if not line or line.startswith("-"):
            continue
        line = line.split(" @ ")[0].strip()
        names.append(line)
    return names


def closure(requirement_lines):
    from importlib import metadata
    from packaging.requirements import Requirement

    seen = {}
    todo = [Requirement(line) for line in requirement_lines]
    while todo:
        req = todo.pop()
        if req.marker is not None and not req.marker.evaluate({"extra": ""}):
            continue
        key = norm(req.name)
        try:
            dist = metadata.distribution(req.name)
        except metadata.PackageNotFoundError:
            seen.setdefault(key, None)
            continue
        extras = set(req.extras)
        have = seen.get(key)
        if have is not None and extras <= have[1]:
            continue
        seen[key] = (dist, extras | (have[1] if have else set()))
        for text in dist.requires or []:
            sub = Requirement(text)
            if sub.marker is not None and not any(sub.marker.evaluate({"extra": e}) for e in (extras | {""})):
                continue
            todo.append(Requirement(text.split(";")[0]))
    return seen


def license_files(dist):
    found = []
    for f in dist.files or []:
        parts = f.parts
        if not parts[0].endswith(".dist-info"):
            continue
        rel = parts[1:]
        if not rel:
            continue
        if rel[0] == "licenses" and len(rel) > 1:
            found.append((f, Path(*rel[1:])))
        elif len(rel) == 1 and LICENSE_NAME.match(rel[0]):
            found.append((f, Path(rel[0])))
    return found


def package_dir_files(dist):
    found = []
    for f in dist.files or []:
        if f.parts[0].endswith(".dist-info") or len(f.parts) < 2 or len(f.parts) > 3:
            continue
        if LICENSE_NAME.match(f.name):
            found.append((Path(str(dist.locate_file(f))), Path(f.name)))
    return found


NO_FILE = "NO-LICENCE-FILE.txt"


def dist_licence(dist):
    meta = dist.metadata
    for value in (meta.get("License-Expression"), meta.get("License")):
        if value and len(value) < 120 and "\n" not in value.strip():
            return value.strip()
    classifiers = [c.rsplit("::", 1)[-1].strip() for c in meta.get_all("Classifier") or [] if c.startswith("License ::")]
    return ", ".join(classifiers) or "not stated in its metadata"


def dist_source(dist):
    meta = dist.metadata
    urls = [u.split(",", 1)[-1].strip() for u in meta.get_all("Project-URL") or []]
    return meta.get("Home-page") or (urls[0] if urls else f"https://pypi.org/project/{meta['Name']}/")


def copy_dist(dist, dest_root, missing):
    """Replaces the package's folder with its licence files, or with a note naming its licence and source when the
    distribution carries none."""
    name = norm(dist.metadata["Name"])
    dest = dest_root / name
    if name in HAND_KEPT and dest.is_dir():
        print(f"python: kept {dest.relative_to(ROOT)} as it is (written by hand)")
        return 1
    shutil.rmtree(dest, ignore_errors=True)
    count = 0
    pairs = [(Path(str(dist.locate_file(f))), rel) for f, rel in license_files(dist)]
    if not pairs:
        pairs = package_dir_files(dist)
    for src, rel in pairs:
        if not src.is_file():
            continue
        target = dest / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, target)
        count += 1
    if count == 0:
        count = copy_kept(dist, dest)
    if count == 0:
        missing.append(name)
        dest.mkdir(parents=True, exist_ok=True)
        (dest / NO_FILE).write_text(
            f"{dist.metadata['Name']} {dist.version} carries no licence file in its distribution, so its text is not here.\n"
            f"Licence (from its metadata): {dist_licence(dist)}\nSource: {dist_source(dist)}\n", encoding="utf-8")
    return count


def copy_kept(dist, dest):
    """Copies the texts kept in setup/licence_texts/python/ for a distribution that carries none, with their SOURCE.txt;
    the number of files copied."""
    import licenses_vendored

    folder = licenses_vendored.folder("python", norm(dist.metadata["Name"]), dist.version)
    if folder is None:
        return 0
    dest.mkdir(parents=True, exist_ok=True)
    for name, _text in licenses_vendored.files(folder):
        shutil.copyfile(folder / name, dest / name)
    print(f"python: {dest.relative_to(ROOT)} takes the texts kept in {folder.relative_to(ROOT)}")
    return len(licenses_vendored.files(folder))


def do_python():
    from importlib import metadata

    base_lines = read_requirements(ROOT / "backend" / "requirements.txt")
    ml_lines = read_requirements(ROOT / "backend" / "requirements_ml.txt")
    ml_lines += read_requirements(ROOT / "backend" / "requirements_sam2.txt")
    ml_lines.append("sam-2")
    base = closure(base_lines)
    ml = closure(ml_lines)
    # Each package's folder is replaced on its own, so a package installed only on another system (pywinpty on Windows,
    # secretstorage on Linux) or only with the ML extras keeps the folder collected there.
    missing = []
    not_installed = []
    for key, value in sorted(base.items()):
        if key in SKIP_TOOLS:
            continue
        if value is None:
            not_installed.append(key)
            continue
        copy_dist(value[0], OUT / "python", missing)
    for key, value in sorted(ml.items()):
        if key in base or key in SKIP_TOOLS:
            continue
        if value is None:
            not_installed.append(key + " (ml)")
            continue
        copy_dist(value[0], OUT / "python-ml", missing)

    def site_file(dist_name, relative, target):
        dist = metadata.distribution(dist_name)
        src = Path(str(dist.locate_file(relative)))
        if src.is_file():
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, target)
        else:
            missing.append(str(relative))

    site_file("onnxruntime", "onnxruntime/ThirdPartyNotices.txt", OUT / "onnxruntime-ThirdPartyNotices.txt")
    site_file("onnxruntime", "onnxruntime/LICENSE", OUT / "python" / "onnxruntime" / "LICENSE")
    site_file("opencv-python-headless", "cv2/LICENSE-3RD-PARTY.txt",
              OUT / "python" / "opencv-python-headless" / "LICENSE-3RD-PARTY.txt")
    print("python: no licence file found for:", ", ".join(missing) or "none")
    print("python: named but not installed here:", ", ".join(not_installed) or "none")


def do_npm():
    modules = ROOT / "frontend" / "node_modules"
    package = json.loads((ROOT / "frontend" / "package.json").read_text(encoding="utf-8"))
    shutil.rmtree(OUT / "npm", ignore_errors=True)
    seen = set()
    todo = list(package.get("dependencies", {}))
    missing = []
    while todo:
        name = todo.pop()
        if name in seen:
            continue
        seen.add(name)
        folder = modules / name
        meta_path = folder / "package.json"
        if not meta_path.is_file():
            missing.append(name)
            continue
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        todo.extend(meta.get("dependencies", {}))
        copied = 0
        for p in sorted(folder.glob("*")):
            if p.is_file() and LICENSE_NAME.match(p.name):
                target = OUT / "npm" / name / p.name
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(p, target)
                copied += 1
        if copied == 0:
            missing.append(name)
            target = OUT / "npm" / name / NO_FILE
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(f"{name} {meta.get('version', '')} carries no licence file in its package, so its text is not here.\n"
                              f"Licence (from its package.json): {meta.get('license', 'not stated')}\n"
                              f"Source: https://www.npmjs.com/package/{name}\n", encoding="utf-8")
    print("npm: packages", len(seen), "without a licence file or not installed:", ", ".join(missing) or "none")


def do_rust():
    """Writes licenses/rust-crates.txt from the two Cargo.lock files and the cargo registry (setup/licenses_rust.py)."""
    import licenses_rust

    text, crates, without = licenses_rust.render(ROOT, OUT / RUST_FILE)
    (OUT / RUST_FILE).write_text(text, encoding="utf-8", newline="\n")
    print(f"rust: crates {crates}, of which {without} have no licence text here (see their Note lines)")


def do_runtime():
    """The Python interpreter frozen into the engine, and the FFmpeg build the engine downloads."""
    import sysconfig

    sys.path.insert(0, str(ROOT / "backend"))
    from app.ffmpeg_record import RELEASE

    src = Path(sysconfig.get_paths()["stdlib"]) / "LICENSE.txt"
    target = OUT / "python-runtime" / "LICENSE.txt"
    if src.is_file():
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, target)
        print("runtime: copied the interpreter's LICENSE.txt")
    else:
        print("runtime: this interpreter has no LICENSE.txt beside its standard library; the file was left as it was")
    (OUT / FFMPEG_FILE).write_text(FFMPEG_NOTE.format(release=RELEASE), encoding="utf-8", newline="\n")
    print("runtime: wrote", FFMPEG_FILE)


def _npm_production():
    lock = json.loads((ROOT / "frontend" / "package-lock.json").read_text(encoding="utf-8"))["packages"]
    return sorted({path.split("node_modules/")[-1] for path, meta in lock.items()
                   if path.startswith("node_modules/") and not meta.get("dev") and not meta.get("devOptional")})


def check():
    """What licenses/ lacks for what ships: each problem as a line. Python is checked against the packages installed
    in the Python that runs this (CI installs backend/requirements.txt); npm and Rust against the lock files."""
    import licenses_rust
    import licenses_vendored

    problems = []
    folders = {p.name for sub in ("python", "python-ml") if (OUT / sub).is_dir() for p in (OUT / sub).iterdir()}
    for key, value in sorted(closure(read_requirements(ROOT / "backend" / "requirements.txt")).items()):
        if value is not None and key not in SKIP_TOOLS and key not in folders:
            problems.append(f"python {key} {value[0].version} ships but licenses/python/{key}/ is missing")
    for name in _npm_production():
        if not (OUT / "npm" / name).is_dir():
            problems.append(f"npm {name} ships in the window but licenses/npm/{name}/ is missing")
    vector = json.loads((ROOT / "frontend" / "formvector.json").read_text(encoding="utf-8"))
    for name, digest in sorted(vector["documents"].items()):
        text = OUT / "formvector" / name
        if not text.is_file() or hashlib.sha256(text.read_bytes()).hexdigest() != digest:
            problems.append(f"licenses/formvector/{name} is not the one formvector {vector['version']} carries "
                            "(copy it from frontend/vendor/formvector)")
    have = licenses_rust.listed(OUT / RUST_FILE)
    want = set(licenses_rust.locked(ROOT))
    problems += [f"crate {n} {v} is in a Cargo.lock but not in licenses/{RUST_FILE}" for n, v in sorted(want - have)]
    problems += [f"crate {n} {v} is in licenses/{RUST_FILE} but no longer in a Cargo.lock" for n, v in sorted(have - want)]
    problems += [f"crate {n} {v} is listed with no licence file but setup/licence_texts/crate/{n}-{v}/ has its texts "
                 "(run the rust step)" for n, v in sorted(licenses_rust.bare(OUT / RUST_FILE))
                 if licenses_vendored.folder("crate", n, v)]
    for note in sorted(OUT.glob(f"*/*/{NO_FILE}")):
        head = note.read_text(encoding="utf-8").split(" carries no licence file", 1)[0].split(" ")
        kind = {"python": "python", "python-ml": "python", "npm": "npm"}.get(note.parent.parent.name)
        if kind and len(head) == 2 and licenses_vendored.folder(kind, note.parent.name, head[1]):
            problems.append(f"licenses/{note.parent.relative_to(OUT)}/ has {NO_FILE} but setup/licence_texts/{kind}/"
                            f"{note.parent.name}-{head[1]}/ has its texts (run the {kind} step)")
    if not (OUT / "python-runtime" / "LICENSE.txt").is_file():
        problems.append("the Python interpreter frozen into the engine has no licenses/python-runtime/LICENSE.txt")
    sys.path.insert(0, str(ROOT / "backend"))
    from app.ffmpeg_record import RELEASE

    note = OUT / FFMPEG_FILE
    if not note.is_file() or note.read_text(encoding="utf-8") != FFMPEG_NOTE.format(release=RELEASE):
        problems.append(f"licenses/{FFMPEG_FILE} does not describe FFmpeg {RELEASE} (run the runtime step)")
    return problems


def main():
    args = sys.argv[1:]
    if args == ["--check"]:
        problems = check()
        print("\n".join(problems) or "licenses/ covers everything that ships")
        return 1 if problems else 0
    steps = args or ["python", "npm", "rust", "runtime"]
    OUT.mkdir(exist_ok=True)
    for step in steps:
        {"python": do_python, "npm": do_npm, "rust": do_rust, "runtime": do_runtime}[step]()
    return 0


if __name__ == "__main__":
    sys.exit(main())
