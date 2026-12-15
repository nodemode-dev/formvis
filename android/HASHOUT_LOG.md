# android HASHOUT_LOG

Living log for the Android shell, _v2.15.0. The Kotlin carries no comments beyond its bridge methods; the reasons live here, anchored by file and symbol.

## Org navi map

```
settings.gradle.kts, build.gradle.kts   one app module; AGP 8.13.2, Kotlin 2.2.21, Chaquopy 17.2.0, Gradle 8.14.3
app/build.gradle.kts                    version from src-tauri/tauri.conf.json or -PformvisVersion, minSdk 34, arm64-v8a, signing, chaquopy block
app/src/main/AndroidManifest.xml        one activity, image VIEW and SEND filters, FileProvider, loopback-only cleartext, Termux query
app/src/main/java/ai/nodemode/formvis/  FormvisApp (owns Engine), Engine (Python once per process), MainActivity (WebView, bridge), Files
staged/                                 written by setup/build_android, never committed: python sources, wheels, venv, site
```

## 1. FormPDF's shell, copied with formvis's names · _v2.15.0, logged 2026-12-15 (the whole folder)

kind: feat · logged: v2.15.0 · 2026-12-15 · contract C5

The sprint's contract C5 asks every Python app to copy FormPDF's layout and change only names, the engine entry and file types, so the suite has one Android shell. Differences from FormPDF, all of them forced by formvis: the VIEW and SEND filters take `image/*` instead of PDF; there is no print bridge; `Files.bringIn` keeps the picture's own extension; the window key goes into `window.__FORMVIS_WINDOW_KEY`, the name `frontend/src/io/window-key.ts` already reads; `android:largeHeap` is on, since a layered picture can need far more memory than a PDF page; signing reads `FORMAI_ANDROID_*` first and `FORMVIS_ANDROID_*` after.

## 2. The engine keeps its port · _v2.15.0 (backend/formvis_android.py start)

FormPDF's engine binds a new free port each launch. formvis keeps settings, brushes and layouts in the window's localStorage, which a WebView keys by origin, port included, so `start` uses `window_origin.listen`, the desktop engine's own choice of the last port when it is free. When it is taken the desktop's on-disk copy of the storage carries it over, as on a computer.

## 3. What Android cannot carry is held, not removed · _v2.15.0 (backend/app/core/android_guard.py)

Chaquopy publishes numpy 1.26.2 and Pillow 11.0.0 for Python 3.13 on arm64-v8a and nothing for OpenCV, ONNX Runtime, rawpy, psd-tools, OpenEXR, pillow-heif or onnx. Removing those imports would touch dozens of desktop modules. Instead `hold_missing` puts a placeholder module in each missing package's place before the app is imported, so the engine imports as on the desktop; the first use of one raises `NotOnAndroid` (an `ImportError`, so code that already falls back on a missing package still does), and the engine answers it with 501 and "Not available on Android: ...". `available(name)` is the one check. numpy 1.26 is older than the desktop's 2.5 pin; code that needs a numpy 2 call fails the same plain way until Chaquopy publishes numpy 2 for 3.13.

## 4. FFmpeg through the system loader · _v2.15.0 (backend/app/ffmpeg_fetch.py host_triple, runner; routers/video.py _ffmpeg)

formai-binaries publishes `aarch64-linux-android` with the same address and record format. Android 10 and later refuse to exec a file an app downloaded, so on Android the engine runs `/system/bin/linker64 <ffmpeg>`; until the record holds the Android release, Video says FFmpeg has not arrived instead of naming desktop package managers.

## 5. Termux for command line agents · _v2.15.0 (MainActivity.Bridge termux, allowTermux, runInTermux)

Contract C3: Claude Code, Codex, OpenCode and Grok Build run on Android only inside Termux, started through its RUN_COMMAND service. The app declares `com.termux.permission.RUN_COMMAND` and asks for it at runtime; `termux()` reports missing, permission or ready. Termux's own `allow-external-apps=true` lives in Termux's home and cannot be read from outside, so the dock explains it as the second step. Cursor and Antigravity never appear on Android.
