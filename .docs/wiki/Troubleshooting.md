# Troubleshooting

Real failure modes, taken from `CHANGELOG.md`, the HASHOUT logs, `android/README.md` and the manual's "When something goes wrong", each with its fix. For people using the app, the short version is on [[User-Manual]].

## Running from source

| Symptom | Cause | Fix |
| --- | --- | --- |
| "The formvis engine is offline" in the window | The engine on 127.0.0.1:8190 is not running, or another program holds the port | `./formvis boot` starts both sides; `./formvis doctor` checks the toolchain, the installs and the ports |
| `npm audit` fails in CI or locally with a Vite advisory (GHSA-p4f5-76q4-ffq7) | Vite before 8.3.8 | Fixed on main by the Vite 8.3.8 update (pull request #65); run `npm ci` in `frontend/` again |
| Remove Background gives a rough edge | Installed with `./formvis install --lite`, which skips the ML extra, so Remove Background uses the lightweight GrabCut engine | `./formvis install-ml` adds rembg and onnxruntime and fetches the background model |
| `./formvis cli` asks in the window, or is refused with Ask | The command line is treated as an outside agent; with no window or no answer it is refused | Open the window, or set Outside agents to Allowed in Preferences > Plugins before `--headless` runs (no screen means nobody can answer) |
| An agent is refused for ten minutes | It was denied once; Deny refuses that agent for ten minutes without asking | Wait, or allow it in Window > Agent Connect |
| The Outside agents choice reads Ask again after an upgrade or an edit | The saved choice is sealed; a file changed outside formvis reads as Ask, and an older sealed format is resealed as Blocked once | Set it again in Preferences > Plugins |
| `./formvis counts --check` fails in CI | The README's code sizes drifted from the code | Run `./formvis counts` and update the README's numbers in the same change |
| `./formvis agents sync --check` fails in the engine tests | MCP tools or commands changed without regenerating the references | Run `./formvis agents sync` (with the engine's virtual environment first on the path) and commit the result |

## Desktop builds and the desktop app

| Symptom | Cause | Fix |
| --- | --- | --- |
| `./build_app` on macOS stopped at the engine freeze | Every macOS OpenCV wheel on PyPI carries GPL FFmpeg parts, which the licence guard keeps out | Fixed in v1.98.8: the desktop install builds OpenCV from source without FFmpeg (`setup/opencv_macos`); the first build after it takes longer |
| The Windows app opens to a blank window | An installer set the .js file type to text/plain in the registry | Fixed in v1.98.6: the engine serves scripts and stylesheets with their real types. Update the app |
| Windows SmartScreen warns on first run | Windows builds are unsigned until a code-signing certificate is set in formcompiler | Choose More info, Run anyway; the owner adds `WINDOWS_CERTIFICATE` to formcompiler ([[Releasing]]) |
| The Linux program does not start at all | A shared library is missing, so the program never reaches its own code | `./formvis libcheck` names the missing libraries; the deb and rpm install `formvis-launch`, which checks first and shows the install command |
| A Linux file dialog closes at once | Neither zenity nor kdialog, or a session problem | `./formvis libcheck --dialogs`; the shell also prints the session, display and session bus when a dialog fails |
| Help > Check for Updates says "no update key" | `plugins.updater.pubkey` in `src-tauri/tauri.conf.json` is empty | The owner steps on [[Releasing]], Turning the updater on |
| Video Frames to Layers or Export Video (MP4) says ffmpeg is missing | No ffmpeg was found and the download did not run | The desktop app downloads its own LGPL ffmpeg on first run and checks each file's SHA-256; an installed ffmpeg, or `FORMVIS_FFMPEG` pointing at one, is used instead |

## Android

| Symptom | Cause | Fix |
| --- | --- | --- |
| `setup/build_android` stops while building pydantic-core with 429 Too Many Requests | Maven Central turned away the Chaquopy runtime download | Fixed in v2.16.1: `setup/android_wheels.py` tries Google's mirror next and checks the pinned SHA-256 |
| `setup/build_android` stops: no Android FFmpeg | The formai-binaries record has no `aarch64-linux-android` build | Since v2.15.1 the published FFmpeg 7.1.5 release has one; for a build without video, set `FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1` |
| A feature says "Not available on Android: ..." | It needs a package with no Android build for Python 3.13 (ONNX Runtime, OpenCV, rawpy, psd-tools, OpenEXR, pillow-heif) | Expected; use the desktop app for it ([[Android]]) |
| The app asks to update the WebView | The Android System WebView is too old to run start-of-document scripts | Update Android System WebView from the Play Store |
| The Termux Agents tab names a missing step | Termux lacks the Run commands permission or `allow-external-apps=true` | Grant the permission and add the line to `~/.termux/termux.properties` |

The Android app has not been checked on a physical device; report anything else with Help > Copy Error Log.

## Using the app

| Symptom | Fix |
| --- | --- |
| A generative tool will not run | Its message says why: no key set, the service not answering, or a model's safety filter. Keys are set in the Generate Image dialog or Preferences > Plugins |
| A language model or ComfyUI does not answer | Check its address with Check in Preferences > Plugins |
| A filter or a stroke on a very large picture is refused | formvis checks memory first and refuses with a message rather than losing work; the status bar shows how much it holds |
| Something went wrong and you want to report it | Help > Copy Error Log copies what went wrong |

## Related

[[Getting-Started]] · [[Development-Workflow]] · [[Android]] · [[Desktop]]
