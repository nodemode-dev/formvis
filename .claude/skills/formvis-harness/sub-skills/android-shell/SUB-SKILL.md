---
name: android-shell
description: The formvis Android app in android/, setup/build_android and the engine's Android entry. Use for the Kotlin WebView shell, Chaquopy, requirements_android.txt, the packages Android cannot carry and their Not available on Android message, the form factor the window reads, saving and opening files on Android, Termux for command line agents, FFmpeg on Android, signing, and building the APK.
---

# android-shell

The Android app is FormPDF's shell with formvis's names (the suite's contract C5): a Kotlin activity shows the engine's own window in a WebView, and Chaquopy runs `backend/` unchanged inside the app on 127.0.0.1. Read `android/README.md` and `android/HASHOUT_LOG.md` first.

## Files

| File | Holds |
| --- | --- |
| `android/app/build.gradle.kts` | AGP 8.13.2, Kotlin 2.2.21, Chaquopy 17.2.0, Python 3.13, minSdk 34, targetSdk and compileSdk 35, arm64-v8a, `ai.nodemode.formvis`; release signing from `FORMAI_ANDROID_*` (then `FORMVIS_ANDROID_*`), debug signing otherwise |
| `android/app/src/main/java/ai/nodemode/formvis/` | `MainActivity` (WebView, window key, form factor, file chooser, the `FormvisAndroid` bridge: save, share, termux, allowTermux, runInTermux), `Engine` (Python once per process), `Files`, `FormvisApp` |
| `backend/formvis_android.py` | `start(home, dist, notices)`: the engine on the last port it used, its address and window key |
| `backend/app/core/android_guard.py` | `available(name)`, the placeholders for missing packages, the 501 answer |
| `backend/requirements_android.txt` | what the APK installs; numpy and Pillow from Chaquopy's index, pydantic-core built by `setup/android_wheels.py` |
| `frontend/src/io/android.ts` | `platform()`, `applyPlatform()` (`data-os`, `data-form`), `androidSave`, `listenAndroid` |
| `setup/build_android`, `setup/android_wheels.py`, `setup/android_binaries.py`, `setup/notices_android.py` | the build, the wheels no index publishes, FFmpeg for jniLibs, the notices |

## Rules

- Change the shell only as FormPDF's changes, so the suite keeps one shell; formvis-only differences are listed in `android/HASHOUT_LOG.md`.
- A package with no Android build is added to `android_guard.FEATURES` with the features that need it, never imported around; the message stays "Not available on Android: ...".
- The window decides layouts from `data-form` (desktop, tablet, phone) in CSS, never from the user agent.
- Every program the app runs ships in the APK's jniLibs as `lib[name].so`, placed at build time by `setup/android_binaries.py` (triple `aarch64-linux-android`, checked against the record) and started from `nativeLibraryDir` (`ffmpeg_fetch.runner`); nothing is downloaded and run on Android.
- `Termux.kt` is the suite's shared file: copy it unchanged but for the package line.
- Build with `setup/build_android [version]`; the result is `release-dist/formvis-[version]-android-arm64.apk`.
