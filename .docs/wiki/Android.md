# Android

FormVis for Android is the same window and the same engine as the desktop app, packed into one APK for Android 14 or later on 64-bit Arm. Chaquopy runs the engine's Python inside the app on 127.0.0.1, and an Android WebView shows the window from it. Tablets, Samsung DeX and Chromebooks come first; phones get a narrower layout. The Android build is **in testing**: the APK builds in formcompiler's experimental Android job, no FormVis APK is in the download index yet, and nobody has checked it on a physical device. `android/README.md` and `android/HASHOUT_LOG.md` are the shell's own notes.

## Layout

| Path | What lives there |
| --- | --- |
| `android/app/src/main/java/ai/nodemode/formvis/MainActivity.kt` | The WebView, the form factor it tells the window, opening files, saving through ACTION_CREATE_DOCUMENT, sharing, the Termux bridge |
| `android/app/src/main/java/ai/nodemode/formvis/Engine.kt` | Starts Python once per process, hands the engine the native library folder (FFmpeg) and the secrets key, publishes the engine to other Form apps |
| `android/app/src/main/java/ai/nodemode/formvis/Files.kt` | Copies a picture shared or opened from another app into the engine's storage |
| `android/app/src/main/java/ai/nodemode/formvis/EngineProvider.kt` | The suite's shared provider: other Form apps signed with the same key find the engine's address |
| `android/app/src/main/java/ai/nodemode/formvis/Termux.kt` | The suite's shared Termux bridge for command line agents |
| `android/app/src/main/java/ai/nodemode/formvis/SecretKey.kt` | The Keystore-wrapped key that seals API keys on the device |
| `android/app/build.gradle.kts` | minSdk 34, `arm64-v8a` only, version from `src-tauri/tauri.conf.json`, signing, the Chaquopy block |
| `android/app/src/main/AndroidManifest.xml` | One activity, VIEW and SEND filters for `image/*`, the FileProvider, loopback-only cleartext |
| `backend/formvis_android.py` | The engine's Android entry: starts it on 127.0.0.1, keeping the last port |
| `backend/app/core/android_guard.py` | Puts a placeholder in place of each package Android cannot carry; using one answers 501 "Not available on Android" |
| `backend/requirements_android.txt` | The engine's packages for Android |
| `setup/build_android` | The whole build, from the repository root |
| `setup/android_wheels.py`, `setup/android_binaries.py` | Builds pydantic-core for Android; fetches FFmpeg from formai-binaries |

## How the APK is built

```sh
setup/build_android 2.16.1
```

It needs Java 17 or newer, the Android SDK (`ANDROID_SDK_ROOT` or `ANDROID_HOME`), Node 22, Python 3.13 as `python3.13` (Chaquopy's build Python must match the app's) and Rust with the `aarch64-linux-android` target. It installs NDK 28.2 unless `NDK_HOME` names one. It builds the window (the frontend's production build), stages the engine's Python sources and wheels, builds pydantic-core with `setup/android_wheels.py` (Maven Central first, then Google's mirror, accepted only when the SHA-256 matches the pin), fetches the `aarch64-linux-android` FFmpeg and ffprobe from formai-binaries with `setup/android_binaries.py` and places them as `libffmpeg.so` and `libffprobe.so`, then runs Gradle. The result is `release-dist/formvis-<version>-android-arm64.apk`.

Signing: the release key when `FORMAI_ANDROID_KEYSTORE`, `FORMAI_ANDROID_KEYSTORE_PASSWORD`, `FORMAI_ANDROID_KEY_ALIAS` and `FORMAI_ANDROID_KEY_PASSWORD` are set (the `FORMVIS_ANDROID_*` names also work), Android's debug key otherwise. The build stops when formai-binaries has no Android FFmpeg unless `FORMAI_ANDROID_ALLOW_MISSING_BINARIES=1`, and Video then says it is not in this build.

In a release, formcompiler's experimental Android job runs the same script with the release version (`setup/build_android "$FORMCOMPILER_VERSION"`) on ubuntu-24.04 with Python 3.13, Java 17 and the Rust Android target. formcompiler's android extra is experimental: a failure there does not block the desktop release. There is no Android build workflow in this repository.

## What works and what does not

| Works on Android (as the code is written; untested on a device) | Not available on Android |
| --- | --- |
| The whole window: layers, masks, selections, painting, type, adjustments, the filters that run in the window | The local models on ONNX Runtime (Select Subject, Remove Background, upscaling and the rest) |
| Opening pictures from Files, Drive, a mail attachment or Share to FormVis | OpenCV steps: panorama merge, raw development |
| Saving and exporting through Android's own save sheet (ACTION_CREATE_DOCUMENT) | Camera raw files (rawpy) |
| Sharing an export to another app | CMYK PSD through psd-tools |
| Video, with the FFmpeg the APK carries | Multi-part OpenEXR, HEIC pictures |
| Language model providers for the assistant and Chat | The native Rust renderer |
| Command line agents through Termux, when allowed | The MCP server for outside agents, and the desktop programs in the dock (Claude Code, Codex, Cursor, Antigravity and the rest) |

numpy on Android is 1.26 (Chaquopy's newest for Python 3.13), older than the desktop's pin; code that needs a numpy 2 call fails with the same plain message.

## Saving through ACTION_CREATE_DOCUMENT

Every save and export on Android goes through ACTION_CREATE_DOCUMENT. The window writes the file into the engine's storage, then `MainActivity`'s `save` bridge method opens Android's create-document sheet with the file's name and type; the person picks the place (the device, an SD card, a cloud provider), and the app copies the file there. Nothing is written outside the app's private storage (its files folder, Formvis) without that sheet. Share sends the same file through ACTION_SEND instead.

## Termux

With Termux installed, the dock shows a Termux Agents tab (`frontend/src/dock-adapter.ts`, `termuxTab`). It finds claude, codex, opencode and grok on Termux's PATH and starts one there, once the app holds Termux's Run commands permission and `allow-external-apps=true` is in `~/.termux/termux.properties`. The tab names the missing step when one is missing. Cursor and Antigravity never appear on Android.

## The contract

1. The shell stays a copy of the suite's shared Android shell with formvis's names: change the shared files (`EngineProvider.kt`, `Termux.kt`) only in step with the other Form apps.
2. A package Android cannot carry is held by `android_guard.py`, not removed from desktop code; a new feature that needs one must fail with the plain "Not available on Android" message.
3. Nothing is downloaded and run at run time: programs ship in the APK's `jniLibs`.
4. Every save goes through ACTION_CREATE_DOCUMENT; never write to shared storage directly.
5. The engine keeps its port between launches, because the WebView keys the window's stored settings by origin, port included.

## Gotchas

- The APK needs an Android System WebView recent enough to run start-of-document scripts; an older one shows a message asking to update it.
- `android:largeHeap` is on, since a layered picture can need far more memory than the default heap.
- A debug-signed APK cannot see other Form apps' engines: the shared provider answers only callers signed with the same key.

## Related

[[Architecture]] · [[Getting-Started]] · [[Releasing]] · [[Manual-Android-and-Touch]]
