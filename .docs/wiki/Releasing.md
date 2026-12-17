# Releasing

formvis builds nothing for release in its own repository. formcompiler (nodemode-dev/formcompiler) builds, signs and drafts every release from its registry entry for formvis, and its publishing pipeline feeds the download store and the download index at formai.tools. This repository's job is to land a version bump on main with CI green. The app reads updates from `https://dl.formai.studio/formvis/updates/latest.json` once the updater key is set (below).

## The release flow

1. **The work.** Work branches land on main through pull requests, each merged with a merge commit, never squashed ([[Development-Workflow]], `.docs/BRANCHING.md`).
2. **The release commit.** The last commit of a series is `chore(release): X.Y.Z`. It changes every version site at once (the table below) and adds the release's section to `CHANGELOG.md`.
3. **The pull request.** The owner's `fpush` (or `formpr`) signs the commits, opens the pull request and merges it with a merge commit when CI passes.
4. **The build.** The owner runs `formai-build`. It offers formvis when the version on main is new and, once confirmed, creates or moves the branch `compile_vX.Y.Z` to main's head and starts formcompiler's release. Nobody creates or pushes a `compile_v*` branch by hand. formcompiler's watch also runs every hour.
5. **The gate and the builds.** formcompiler waits for `ci.yml` to pass on that exact commit and checks the branch name against the version in `src-tauri/tauri.conf.json`. It then builds macOS (Apple silicon and Intel), Linux x64 and arm64 (arm64 optional) and Windows x64 with `setup/package_desktop.py`, plus two experimental extras: Linux riscv64 (a browser bundle) and Android (`setup/build_android "$FORMCOMPILER_VERSION"`, see [[Android]]). An experimental extra that fails does not block the release.
6. **Publish.** formcompiler drafts the release `formvis-vX.Y.Z` on its release page (https://github.com/nodemode-dev/formcompiler/releases); the owner reviews it and publishes it.

formcompiler holds the Apple and Windows signing identities, the updater key and the Android release key (`FORMAI_ANDROID_*`); none of them live here.

## Version sites

The v2.16.1 release commit (`git show --stat 76c5f0db`) changed these, and every release changes the same set:

| File | What changes |
| --- | --- |
| `src-tauri/tauri.conf.json` | `version` (formcompiler and the Android build read the version here) |
| `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock` | The shell crate |
| `frontend/package.json`, `frontend/package-lock.json` | `version` |
| `frontend/src/version.ts` | `VERSION` (the dispatcher's banner reads it) |
| `backend/app/__init__.py` | The engine's version |
| `packaging/linux/ai.nodemode.formvis.metainfo.xml` | A new release line |
| `README.md` | The version badge and the `Status: Live - vX.Y.Z` badge |
| `CHANGELOG.md` | The release's section, newest first, with Added, Changed, Fixed and Known issues written for the people who use the app |

The release-keeper sub-skill (`.claude/skills/formvis-harness/sub-skills/release-keeper/SUB-SKILL.md`) keeps the same list.

## One-time setup: formcompiler secrets

Add these to the formcompiler repository (Settings, Secrets and variables, Actions), not to formvis. Builds work without them (unsigned, no updater artifacts); each group switches on its feature when present.

| Secret | What it is |
| --- | --- |
| `APPLE_CERTIFICATE` | Your Developer ID Application certificate exported as `.p12`, then base64-encoded (`base64 -i cert.p12`) |
| `APPLE_CERTIFICATE_PASSWORD` | The password chosen when exporting the `.p12` |
| `APPLE_SIGNING_IDENTITY` | The certificate's name, for example `Developer ID Application: Your Name (TEAMID)` |
| `APPLE_ID` | The Apple ID email used for notarization |
| `APPLE_PASSWORD` | An app-specific password for that Apple ID (appleid.apple.com, Sign-In and Security) |
| `APPLE_TEAM_ID` | Your ten-character team ID |
| `TAURI_SIGNING_PRIVATE_KEY` | The updater private key (below) |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Its password, if you set one |
| `WINDOWS_CERTIFICATE` | A code-signing certificate exported as `.pfx`, base64-encoded; the Windows jobs import it and sign the exe, MSI and setup |
| `WINDOWS_CERTIFICATE_PASSWORD` | The `.pfx` password |

Repository variables (Settings, Secrets and variables, Variables) switch on the Microsoft Store package: `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER` and `MSIX_PUBLISHER_DISPLAY_NAME`, all from Partner Center, Product identity. The Store signs the package itself, so no key is stored for it.

## One-time setup: the updater key pair

Generate it on your own machine, never in a shared environment, and keep the private key out of the repository:

```bash
cd frontend && npx tauri signer generate -w ~/.tauri/formvis.key
```

Put the private key file's contents in `TAURI_SIGNING_PRIVATE_KEY` and paste the printed public key into `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`, then commit that one line. Until the public key is there, the app skips update checks entirely.

## What formcompiler does with the build

The release flow above ends with formcompiler building the targets, signing and notarizing the macOS app, and writing `latest.json` from the updater signatures with `setup/package_desktop.py feed`. Installed apps see a published update the next time they open and ask before installing.

## Running it by hand

`formai-build` is the normal way in; formcompiler's workflow can also be run manually from its Actions page with the branch. When a stable release is published, the publishing pipeline copies its `latest.json` and AppImage `.zsync` files to the download store, and the app's updater endpoint (`https://dl.formai.studio/formvis/updates/latest.json`, which formcompiler writes into the build) reads it there. The AppImage update information is printed by `python3 setup/package_desktop.py zsync-info --appimage ARCH`: the newest release on nodemode-dev/formvis, matching `FormVis_*_ARCH.AppImage.zsync`. Nothing is published or tagged in the formvis repository.

Builds per run: macOS Apple silicon and Intel (separate DMGs; a universal DMG would need the PyInstaller engine built as one universal binary, which is not done), Linux x64 and arm64 (AppImage, deb, rpm, tar.gz), Windows x64 (MSI, NSIS setup, portable zip, and the Store package when its variables exist). The Linux arm64 job is optional in formcompiler's registry entry (`linux-arm64?`): if it fails the others still release. Windows arm64 is not in the registry entry, so it is not built. Windows x86 is not built either: it needs a 32-bit Python and Rust target and every engine dependency in a 32-bit wheel, none of which is checked.

## Turning the updater on (owner steps)

The updater stays off until you do all three: generate the key pair (above), paste the public key into `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`, and add the private key as the `TAURI_SIGNING_PRIVATE_KEY` secret in formcompiler. formcompiler then builds updater artifacts and writes `latest.json` for every platform that has a signature. Help, Check for Updates says "no update key" until the public key is there.

## Portable Windows zip and Linux checks

A file named `portable` or `portable.txt` beside the engine makes it keep everything in a `FormvisData` folder there, and the shell moves the web view's data into the same folder. The zip carries `portable.txt`. `FORMVIS_PORTABLE=1` or `--portable` does the same for a source checkout.

`./formvis libcheck [--dialogs]` (Linux) names the shared libraries the desktop program cannot find and what the file dialogs need; the deb and the rpm install the same script as `/usr/share/formvis/libcheck`, and `./build_app --open` runs it first. A program missing a library never reaches its own code, so the check also runs before it starts: `formvis-launch` (the deb and the rpm install it as `/usr/bin/formvis-launch`; it lives in `packaging/linux/`) runs libcheck on the program, shows the missing libraries and the install command with zenity, kdialog or notify-send (whichever exists; it always prints them), and starts formvis only when nothing is missing. For an AppImage run `FORMVIS_PROGRAM=/path/formvis.AppImage formvis-launch`, which checks the window's libraries by name (`libcheck --names`); `FORMVIS_SKIP_LIBCHECK=1` skips the check. `libcheck --dialogs` also says when neither zenity nor kdialog is installed (formvis's own dialogs are GTK and do not need them), and when a file dialog closes at once the shell shows and prints the same facts (session, display, session bus). One running window owns each data folder on Linux: a second launch on the same folder hands its files to that window, and a launch on another folder (`--user-data-dir`, `FORMVIS_DATA_DIR`, portable) opens its own. Help, System Info lists graphics memory when `nvidia-smi` (or, on Windows, the performance counters) can read it.

## Notes

- The macOS bundle runs with the hardened runtime; `src-tauri/entitlements.plist` lets the PyInstaller engine sidecar load the libraries it unpacks at launch.
- Windows builds are unsigned until a code-signing certificate is available, so SmartScreen warns on first run.
- `.fvd` files, and `.fmv` and `.formvis` (older projects), are associated with the app; opening a clicked file in the running app is not built yet.
