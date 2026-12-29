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

## 4. FFmpeg inside the APK · _v2.15.0 (setup/android_binaries.py; setup/build_android step 3; app/build.gradle.kts jniLibs; AndroidManifest extractNativeLibs; backend/app/ffmpeg_fetch.py ANDROID, runner, start; routers/video.py _ffmpeg; Engine.kt nativeLibraryDir)

Contract C5 (orchestrator decision 1): an app targeting API 29 or newer cannot run a program from its writable storage, so nothing is downloaded at run time. `setup/build_android` fetches formai-binaries' `aarch64-linux-android` FFmpeg at build time, checks every file against the engine's record, and puts `ffmpeg` and `ffprobe` in `staged/jniLibs/arm64-v8a` as `libffmpeg.so` and `libffprobe.so`, with `extractNativeLibs` and legacy packaging so they land as files in `nativeLibraryDir`, which `Engine.kt` hands to `formvis_android.start`. The engine never fetches FFmpeg on Android. While the record has no Android release the build stops, unless `FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1`, and Video then says it is not in this build.

## 6. Other Form apps find the engine · _v2.15.0 (EngineProvider.kt, shared; AndroidManifest permission and provider; Engine.whenReady publish)

Contract C9: `EngineProvider.kt` and its manifest lines are the suite's shared files, copied unchanged but for the package line. Once the engine answers, `Engine` publishes its address, window key and `/mcp`; the provider itself answers only callers signed with the same key (debug builds answer nothing). A declared signature permission made the second Form app fail to install, so the round-two shared file checks the caller's signature instead and the manifest declares no permission. `Engine` clears the provider when the engine fails to start and, polling `formvis_android.alive()` every five seconds, when it stops serving; the process ending takes the provider with it.

## 7. The key that seals API keys · _v2.15.0 (SecretKey.kt new; Engine.kt start call; backend/formvis_android.py start secret)

`SecretKey.dataKey` makes 32 random bytes once, keeps them in noBackupFilesDir wrapped with AES-GCM by the Keystore key `formvis-secrets` (AndroidKeyStore, 256-bit, never exported), and hands them to `formvis_android.start`, which gives them to `secrets.use_key`. The engine seals every API key with them (backend/HASHOUT_LOG.md, "API keys are never written in plain text"); Android has no password store for keyring, so every key on the device is sealed.

## 5. Termux for command line agents · _v2.15.0 (Termux.kt, shared; MainActivity.Bridge termux, allowTermux, startAgent)

Contract C3 and orchestrator decision 2: `Termux.kt` is the suite's one shared file, copied unchanged but for its package line. `termux(token)` answers with the state as JSON (installed, permitted, answered, the agents Termux found on its PATH among claude, codex, opencode and grok, and the two setup steps when something is missing); `startAgent` starts one. Cursor and Antigravity never appear on Android. The window's dock reads it through `io/android.ts` (`termuxCheck`, `termuxAllow`, `termuxRun`) from a Termux Agents tab of formvis's own (dock-adapter.ts `termuxTab`), so the shared dock module 2.3.1 stays unchanged; on Android the dock offers no desktop program at all.

## 8. The Chaquopy runtime has a second source and a pinned hash · _v2.16.1 (setup/android_wheels.py TARGET_URLS, TARGET_SHA256, target)

The first suite release built every Android app at once, and Maven Central answered the shared download of Chaquopy's arm64-v8a runtime with 429 Too Many Requests, so the pydantic-core build stopped. `target()` now tries Maven Central and then Google's mirror of it, which serves the same file, and accepts the zip only when its SHA-256 matches the pin for CHAQUOPY_PYTHON 3.13.16-0, so a second source cannot bring in a different runtime.

## 9. The engine answers its own window only · _v2.18.2 (backend/formvis_android.py `OwnWindowOnly`, MainActivity.kt)

Every app on a device can reach 127.0.0.1. Whatever is under `/api/`, sockets too, needs the window key. The check wraps the whole app in the start file, so a route added later has it, and the desktop engine is untouched. `/mcp` keeps its own question to the person.

Pictures, downloads and sockets cannot carry a header. The shell sets the key as a cookie (HttpOnly, SameSite=Strict) before it loads the page, and the check takes it for GET, HEAD and sockets only; a change still needs the header. `/api/extensions/files/` stays open: a plugin's frame is sealed, has no origin and gets no cookie.

Run: the engine started through `formvis_android.start` on Linux, asked with and without the key, and the built window in Chrome with the cookie. No APK was built and no device was tried.
