# FormVis for Android

FormVis on Android tablets, Samsung DeX, Chromebooks and other large-screen Android devices first, and on phones. It is the same window and the same engine as the desktop app, so the tools the window has work the same way, except those listed under What stays on the desktop.

## How it works

| Part | What it is |
| --- | --- |
| Engine | `backend/` unchanged, run inside the app by Chaquopy (Python 3.13). `backend/formvis_android.py` starts it on `127.0.0.1`, keeping the port of the last launch so the window keeps its settings, in a thread of the app's own process. |
| Window | `frontend/dist`, served by the engine and shown in an Android WebView. The shell tells the window its form factor (`window.__FORM_PLATFORM__`): the desktop layout with a keyboard and mouse on a wide window, the same layout at touch sizes on a tablet, and the canvas with the side column as its icons on a phone. |
| Window key | The engine hands its key to the app, which gives it only to pages from the engine's own address (a document-start script limited to that origin), as the desktop shell does. |
| Shell | `app/src/main/java/ai/nodemode/formvis/`: `MainActivity` (the WebView, opening files, saving, sharing, Termux), `Engine` (starts Python once per process) and `Files`. |
| Packages | `backend/requirements_android.txt`. numpy and Pillow come from Chaquopy's repository, pydantic-core is built by `setup/android_wheels.py`, the rest are pure Python. |
| GPU | The window draws with WebGPU where the device's WebView offers it, else WebGL2, else on the CPU, as on the desktop. |

The engine's data lives in the app's private storage (`files/Formvis`), with the same folders as on a computer.

## What Android adds

- Open a picture from Files, Drive, a mail attachment or any app: FormVis is offered for images, and Share to FormVis works too.
- Export goes through Android's own save sheet, so a file can go to the device, an SD card or any cloud provider the device has.
- Resizing a DeX or ChromeOS window, rotating a tablet or plugging in a keyboard never reloads the window; the layout follows.
- Agents: language model providers (OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama by address, LM Studio and your own) work in the app. With Termux installed, FormVis may start a command line agent there once the app holds Termux's Run commands permission and `allow-external-apps=true` is in `~/.termux/termux.properties`.

## What stays on the desktop

These need packages that have no Android build for Python 3.13, so they say "Not available on Android" when used: the local models (Select Subject, Remove Background, upscaling and the rest that run on ONNX Runtime), OpenCV's steps (panorama merge, raw development), camera raw files (rawpy), CMYK PSD through psd-tools, multi-part OpenEXR, and HEIC pictures. Video needs FFmpeg, which the APK carries from formai-binaries' `aarch64-linux-android` build (published from release 7.1.5-3); `setup/build_android` puts it in at build time and stops without it unless `FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1`. The native Rust renderer and the MCP server for outside agents are desktop only.

## Build

```bash
setup/build_android 2.15.0
```

It needs Java 17 or newer, the Android SDK (`ANDROID_SDK_ROOT`), Node 22, Python 3.13 as `python3.13` and Rust with the `aarch64-linux-android` target; it installs NDK 28.2 unless `NDK_HOME` names one. The result is `release-dist/formvis-<version>-android-arm64.apk`, signed with the release key when `FORMAI_ANDROID_KEYSTORE`, `FORMAI_ANDROID_KEYSTORE_PASSWORD`, `FORMAI_ANDROID_KEY_ALIAS` and `FORMAI_ANDROID_KEY_PASSWORD` are set and with Android's debug key otherwise.

## Requirements

- Android 14 (API level 34) or newer, 64-bit Arm (`arm64-v8a`).
- An Android System WebView recent enough to run start-of-document scripts. An older one gets a message asking to update it.
