# Licenses

The licence texts and copyright notices of the third-party software formvis ships. MIT, BSD and Apache-2.0 require them to travel with the binaries, so this folder is bundled into every installer (`bundle.resources` in `src-tauri/tauri.conf.json`) and sits in the repository.

`NOTICE.md` at the repository root is the index: it names each work, its licence and where it is used. This folder holds the texts.

| Path | Holds |
| --- | --- |
| `python/<distribution>/` | The licence files of every Python package in the engine's requirements tree (`backend/requirements.txt`), with the file names the package uses |
| `python-ml/<distribution>/` | The same for the optional ML extras (`requirements_ml.txt`, `requirements_sam2.txt` and `sam-2`), when they are installed in the build environment |
| `onnxruntime-ThirdPartyNotices.txt` | ONNX Runtime's notice for the software inside it |
| `native/<library>-<version>/` | Native libraries the engine builds from source rather than taking from a wheel: libheif and libde265 (`setup/heif_decode.py`), copied from their release archives; update them with the versions in that script |
| `npm/<package>/` | The licence files of the npm packages in the built bundle (the `dependencies` of `frontend/package.json` and what they depend on) |
| `formvector/` | The licence and third-party notices of formvector, the family's vector library, as the archive pinned in `frontend/formvector.json` carries them; `setup/formvector_update.py` copies them when the pin moves |
| `rust-crates.txt` | Every Rust crate in the desktop shell's and the native renderer's `Cargo.lock` (every target, so the Windows and Linux crates too), with each crate's own licence files from the cargo registry; texts shared by several crates are printed once at the end. A crate that carries no licence file takes the texts kept in `setup/licence_texts/crate/`, under a Note naming their source |
| `python-runtime/LICENSE.txt` | The licence of the Python interpreter frozen into the engine |
| `ffmpeg.txt` | The FFmpeg build the engine downloads when none is installed: where it comes from, and that its release carries its own `THIRD-PARTY-NOTICES.txt`, the LGPL-2.1 text and the source |

Some packages ship no licence file: 69 Rust crates and the flatbuffers wheel among those collected here, and the ML extras antlr4-python3-runtime and cuda-toolkit. For each of the first, `setup/licence_texts/<crate|python|npm>/<name>-<version>/` (in the repository, not bundled) keeps the licence files from its upstream repository at the published commit or tag, or, where upstream has none, the SPDX standard text with the copyright holders its metadata names, and a `SOURCE.txt` saying which. The collector prints them in `rust-crates.txt` under a Note naming their source, and copies them with their `SOURCE.txt` into a Python package's folder. A package with nothing kept gets `NO-LICENCE-FILE.txt` in its folder (or a Note in `rust-crates.txt`) with the licence and source its metadata gives; `--check` fails when one of those is bare while texts are kept for it. To add a package, put its folder there with a `SOURCE.txt` and run the step again.

## Regenerate

From the repository root, with the engine's build environment installed (`./formvis install-all`, and `./formvis install-ml` for the extras):

    backend/venv/bin/python setup/collect_licenses.py
    backend/venv/bin/python setup/collect_licenses.py --check

On Windows use `backend\venv\Scripts\python`. Name steps to run only some: `collect_licenses.py npm rust runtime`. `--check` fails when the folder lacks a package installed from `backend/requirements.txt`, an npm package that ships in the window, a crate in either `Cargo.lock`, the interpreter's licence or the current FFmpeg note; CI runs it in the test job.

The Python step reads the packages installed in the Python it runs under, so run it with the venv that matches the release. It follows the requirement files and skips pip, setuptools, wheel and pytest. Packages that are only for another platform (pywinpty on Windows) are collected when the script runs there.

Each Python package's folder is replaced on its own, so a package installed only on another system (pywinpty on Windows, secretstorage on Linux) or only with the ML extras keeps the folder collected there. `python/pillow-heif/` is written by hand (it describes the decoder-only build that ships) and the collector leaves it alone.

The Rust step reads crate sources from `CARGO_HOME/registry/src`. A crate for another system is often not there; download its `.crate` archive from crates.io, extract it into a folder and name that folder in `FORMVIS_CRATE_SOURCES` (several are separated like PATH) before running the step, or the crate is listed with the licence and source of the previous file and a note that its texts are missing.

Review `git status` afterwards and commit the folder with the release.
