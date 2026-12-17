# Getting Started

Install once, then boot both sides with one command. Every command exists as a shell script (`./formvis ...`) and a Windows twin (`formvis.bat ...`).

| Command | What it does |
| --- | --- |
| `install` | Creates `backend/venv`, installs the pinned Python packages including the ML extra (rembg), and runs `npm install` in `frontend/` |
| `install --lite` | Same, but skips the ML extra; Remove Background then uses the lightweight GrabCut engine |
| `install-ml` | Adds rembg and onnxruntime later and fetches the background model |
| `install-desktop` | Adds PyInstaller and checks the Rust and Tauri toolchain |
| `boot` | Starts the engine on 8190 and the Vite dev server on 5190 |
| `backend` / `frontend` | Starts one side only |
| `build` | Production build of the frontend into `frontend/dist` |
| `serve` | Serves the built frontend and the API from the engine on 127.0.0.1:8190 |
| `freeze` | Freezes the engine into `src-tauri/binaries/formvis-engine-<target triple>` |
| `desktop dev` / `desktop build` | Runs or bundles the Tauri app |
| `doctor` | Checks the toolchain, the installs and the ports |
| `clean` | Removes build output; `clean --all` also removes `backend/venv` and `frontend/node_modules` |
| `test [unit\|backend\|e2e]` | Runs the vitest unit suite, the engine's pytest suite and the Playwright browser suite (all three by default) |
| `counts [--check]`, `counts --commands` | The README's code sizes, and the command catalogue's size |
| `mcp`, `cli`, `headless`, `agents` | The agent surfaces: see [[Agents-and-MCP]] |
| `libcheck [--dialogs]` | Linux only (no Windows twin): the shared libraries the desktop program cannot find |
| `version` | The version and build |

`./formvis help` prints the full list with every option. The Windows dispatcher (`formvis.bat`) has every command except `libcheck`.

## Requirements

Node 20.19 or newer (CI uses Node 22), Python 3.10 or newer (CI uses 3.12) and git. The desktop shell also needs Rust and the Tauri 2 system packages; `./formvis install-desktop` checks them. `./formvis doctor` checks the whole toolchain and the ports.

## macOS and Linux

```sh
git clone git@github.com:nodemode-dev/formvis.git
cd formvis
./formvis install          # engine, the local-model runtime and the frontend (add --lite to skip the ML extra)
./formvis boot             # web UI at http://localhost:5190, engine at http://127.0.0.1:8190
./formvis desktop dev      # the desktop window instead of a browser tab
./build_app --open         # build the desktop app here and open it (macOS copies it to Applications; Linux --install installs the .deb)
```

On Linux, `./formvis libcheck` names any missing shared library before you run a desktop build.

## Windows

```bat
git clone git@github.com:nodemode-dev/formvis.git
cd formvis
formvis.bat install
formvis.bat boot
formvis.bat desktop dev
formvis.bat desktop build
```

`formvis_oc_install.bat` (and `formvis_oc_install` on macOS and Linux) runs the same install as `install`.

## The desktop app

People who only want to use formvis download it instead of building it: the README's Download table links the macOS, Windows and Linux builds on formai.tools (https://formai.tools/get/formvis/macos, and the same address ending in windows or linux), and every build is compiled and released from formcompiler. The newest build in the download index is v2.16.0 (the index was generated on 2026-12-16 at 6:04 PM Eastern); v2.16.1 is the version on main and is not yet published.

## The Android APK

formcompiler's experimental Android job builds `formvis-<version>-android-arm64.apk` for Android 14 or later on 64-bit Arm (`arm64-v8a`). When that job succeeds the APK is attached to the formcompiler release beside the desktop files; no FormVis APK is in the download index yet. Install it by opening the APK on the device and allowing installs from that source. It is untested on a physical device. To build it yourself, see [[Android]].

| Service | URL | Notes |
| --- | --- | --- |
| Frontend (dev) | http://localhost:5190 | bound to localhost only, strict port |
| Engine | http://127.0.0.1:8190 | API under `/api` |
| Preview | http://localhost:5191 | production build preview |

The engine keeps projects in `~/Formvis/Projects` and desktop exports in `~/Formvis/Exports`; `FORMVIS_DATA_DIR` moves both.
