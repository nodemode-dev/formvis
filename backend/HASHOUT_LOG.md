# backend HASHOUT_LOG

Living log for the engine service side, _v0.1.0. Read the map and the TOC first; entries are anchored by file and symbol, and removed code is quoted in full.

## The vector library's pin, and `.fpth` files · _v2.18.0 (../setup/formvector.py new; ../setup/formvector_update.py new; ../setup/collect_licenses.py; app/routers/io.py DISK_KINDS; app/routers/mcp.py place_image; ../Dockerfile; ../.github/workflows/ci.yml, e2e.yml, formvector-update.yml new)

- Kind: feature · logged 2026-12-26. `formvector.py` is FormPath's: it reads `frontend/formvector.json`, checks the archive's SHA-256 and unpacks it into `frontend/vendor/formvector`, which is not tracked; `FORMVECTOR_ARCHIVE` names a local archive instead. The npm scripts call it before they build, test or type check, so the Docker image needs python3 in its Node stage.
- `collect_licenses.py --check` compares `licenses/formvector` with the hashes the pin records, so an update that forgets the notices fails.
- `.fpth` is a kind the engine may read from a path the user opened, as `.svg` is. `place_image` with `smart_object` keeps an SVG as vector artwork.
- No removed code.
## Send To through formlink, and the drawing reader · _v2.18.0 (app/services/form_link.py, app/routers/form_link.py, app/services/drawing.py, app/services/vectorimport.py, app/data/vectorimport.json, formlink.json, ../setup/formlink.py new; app/main.py; app/routers/io.py drawing, drawing_install; app/routers/mcp.py link_apps, link_send, link_open, open_file; formvis_engine.py announce_port; oc_install, oc_install.bat; ../setup/freeze_backend, freeze_backend.bat; ../.gitignore)

- Kind: feature · logged 2026-12-26. `setup/formlink.py` is formlink's own install script, unchanged; it unpacks the archive pinned in `formlink.json` into `vendor/`, which git ignores. Without it the engine starts, `/api/link/status` says what is missing and the window shows no Send To, so a plain install does not depend on the release.
- Every `/api/link` route asks for the window key, reads included: `WindowKeyGuard` lets reads through, and a parcel is the person's work.
- Presence starts in `announce_port` for the packaged engine, which knows the port it got. `uvicorn app.main:app` does not tell the app its port, so a development engine is announced at the window's first call.
- `open_app` starts only a path from FormPortal's record, found again by formlink; no path is taken from a caller.
- FormDepth's hand-off is untouched: it writes its own folder and calls `open_file` over `/mcp`.
- `services/vectorimport.py` is the family's client, copied unchanged: replace it whole, do not edit it. `data/vectorimport.json` is its record: since 2026-12-29 the file of the published release `vectorimport-0.1.0`, with macOS on both processors, Linux x64 and Windows x64. On a computer it does not name, the install answers that there is no drawing reader for it, and `VECTORIMPORT_BIN` names a local one.
- Not run: the frozen engine, Windows and macOS.

## An approved agent call stays with its document · _v2.17.3 (app/routers/mcp.py _held, _ask, _on_show, _write_back, _agent_call, _BLENDS, _LAYER_BLENDS, add_adjustment, set_adjustment, set_layer, set_filter)

- Kind: fix · logged 2026-12-25. The path of a save with no path came from the document active at the call, but the window packed the one active after the approval, so another tab chosen meanwhile was written over the file. Before the person is asked, `_on_show` now reads the active document; the question names it, and `_held` sends its id with the request as `document`. The window brings it forward or refuses. This covers every tool that asks and works in the window (save, the exports, timeline_render, risky commands), not `ui_window` quit.
- `_on_show` asks with `once`, so it also works before outside agents are allowed; the name then stays out of the question, because the words of a declined question go back to the agent.
- `blend` is an enum in set_layer and set_filter. The lists repeat LAYER_BLEND_MODES and BLEND_MODES of `frontend/src/engine/types.ts`: change both.
- Removed: `"blend": {"type": "string"}` (twice); from set_adjustment's text `Takes the parametric adjustments (such as photoFilter, colorBalance, channelMixer, selectiveColor), grain and exposure; apply_preset sets gradientMap, curves and levels from a preset.`

## The desktop app's pickers read every kind they offer · _v2.17.3 (app/routers/io.py DISK_KINDS, read_path; ../frontend/src/io/api.ts readPath; ../frontend/src/io/native-file-picker.ts pick; ../frontend/src/app.ts openPaths)

- Kind: fix · logged 2026-12-25. `DISK_KINDS` was not extended when the window learned .af, .psdt, .krz, .svgz, .dds and most camera raw kinds, so File > Open offered them and the engine refused them. Since _v2.12.1 every other picker of the desktop app (LUTs, color tables, styles, actions, shortcuts, profiles, fonts, video, 3D models) reads through the same route and met the same refusal. The list has the window's own kinds now, and `kinds` names what else the window takes there: the plug-ins' formats in Open, the ending of the chosen file in the other pickers. A file with no ending is still refused, and the route still answers only formvis's window.

## Exports through the save panel for every file kind · _v2.17.3 (app/routers/io.py EXPORT_TYPES, PLUGIN_KIND, export, write_path; app/routers/large.py _assembled, save_assembled)

- Kind: fix · logged 2026-12-25. The page side is in `frontend/HASHOUT_LOG.md`. `.xmp` and `.md` join `EXPORT_TYPES`. A format a plug-in added has an ending no list can know, so the window names it in `kind`; the ending must still be the file's own, and the plain lists stay as they were for everything else. `save_assembled` copies an assembled picture to the chosen path on the engine's side, since such a picture is never held in the page.
- No removed code.

## The window's port is not given up when another program holds it · _v2.17.3 (app/core/window_origin.py STATE, kept_ports, _bind_if_free, listen; app/routers/recovery.py new; app/main.py)

- Kind: fix · logged 2026-12-25. `listen` wrote the port it had to take instead into `window.port`, so one busy start moved the window to another origin for good, and the recovery copies, Earlier States, imported brushes and file links in the web view's IndexedDB stayed behind the old one. `window.port` now keeps `port`, the window's own, and `spare`, used only while the first is busy; the spare is kept too, so a port that stays busy does not give a new origin at every start.
- Keeping the port alone would lose the other half: work done in a launch on the spare port is in the spare origin, and the next launch goes home. So in such a launch (`STATE["away"]`) the window keeps its recovery copies with the engine, as project files in `Recovery` in the data folder, and every launch lists what is there. Launches on the window's own port keep using IndexedDB, unchanged.
- `/api/recovery` answers only the desktop's own window, reads included: a copy is somebody's open document.
- Removed: `def last_port(data: Path) -> int | None:` (replaced by `kept_ports`), `_write(data / PORT_NAME, json.dumps({"port": port}))`.

## A project that is saved opens again · _v2.17.3 (app/core/config.py MAX_MANIFEST_BYTES, MAX_MANIFEST_VALUES, MAX_ASSET_BYTES, MAX_PROJECT_FILES; app/core/runtime.py allow_open_files; app/main.py lifespan; app/services/project_format.py Asset, parse_manifest, check_sizes, _collect, open_zip, write_zip; app/services/sessions.py create, _kept_as; app/routers/projects.py _form, _sent, _opened, _atomic, _write_project)

- Kind: fix · logged 2026-12-25. The save measured the compact text the window sent, then wrote it indented (3.5 to 8 times larger, more in nested smart objects), and the open measured that against the same 4 MiB. The text is now written as it was sent and checked, and both ways use one `parse_manifest`, `check_sizes` and `validate`: never give one side a check or a limit of its own. Indented manifests of older versions are far below the new ceiling and open.
- The framework's form reader stops a field at 1 MiB and a request at 1,000 files, long before formvis's own limits. `_form` reads the form with the project limits; do not put `Form` or `File` parameters back on these routes.
- The ceiling against a hostile file is the number of values as well as the size: 256 MiB of `{},` in a 230 KB zip would take gigabytes as Python objects, while a 40,000,000 character 3D model is one string. Counting `,`, `[` and `{` in the bytes costs a tenth of a second.
- A CMYK layer's floats are 20 bytes a pixel, so 512 MiB stopped at 26.8 megapixels. The asset limit is a constant (a browser's largest canvas, 268,435,456 pixels, at 20 bytes), not this computer's pixel budget, so a file from a larger computer opens on a smaller one. Pictures are copied stream to stream both ways, never held whole: an 800 MB layer saved and opened with the engine at 127 MB. They stay stored, not deflated: the save is several times faster and older versions read them.
- Each part over a megabyte is an open temporary file in the framework, and a program may start with room for 256 (macOS), hence `allow_open_files`. Windows stops a path at 260 characters, hence `_kept_as` for the long names of nested smart objects in the session folder.
- Removed: `json.dumps(manifest, indent=2)` (write_zip), `if size > config.MAX_MANIFEST_BYTES: raise ProjectError("The manifest is too large.")` (_collect), `read_zip(data: bytes)`, `_manifest`, `_assets`, `_validated` (projects.py).

## `run mcp`, and lists that answer with formvis closed · _v2.17.0 (engine_mcp.py new; formvis_engine.py main, run_mcp, answers_alone; ../setup/mcp_stdio.py ALONE, LISTS, answer_alone, source_answers, rejoin, forward, main `--check`; ../setup/agents.py launch, manifest; ../formvis; ../formvis.bat; ../src-tauri/src/packaged.rs command_line)

- Kind: feature · logged 2026-12-21. The family's command is `[program] run mcp`; `mcp` and `--mcp` keep working. Before, a client that only listed the tools started the whole app and waited for its engine; now `initialize`, the lists, `prompts/get` and `ping` are answered inside the process from the same `/mcp` route (`engine_mcp.Session.ask_inside`), and the app is started at the first message that needs it.
- `mcp_stdio.py` keeps all it did (`--attach`, `--headless`, `--root`, `--read-root`, `--where`, the core tool set, listChanged). When an engine appears after a client was answered alone, `rejoin` sends the client's own initialize to it first, so the client keeps its name in the consent question. A port that changed is read again from engine.port.
- The packaged engine started directly (FormPortal, FormMCP) finds the app beside it with `startup.app_beside` when FORMVIS_LAUNCHER is not set. Inside an AppImage's mount it opens the AppImage itself (`own_image`): a window opened from inside the mount loses its files when the MCP server leaves and the mount goes with it.
- `./formvis mcp` runs in the engine's venv when there is one, so it can answer alone; without FastAPI it starts the engine as before.
- Removed: `if len(sys.argv) > 1 and sys.argv[1] == "mcp":` (formvis_engine.py main), `  mcp) exec python3 "$here/setup/mcp_stdio.py" "$@" ;;` (formvis).
- Verified: `mcp_smoke.py` with `run mcp`, `mcp` and `--mcp`, 143 tools each, as the manifest; `run mcp --check` printed 143.

## The Windows engine is one folder · _v2.17.0 (../setup/freeze_backend, freeze_backend.bat, clean, clean.bat; ../setup/package_desktop.py windows_engine_files, cmd_portable_windows, cmd_msix; ../src-tauri/tauri.windows.conf.json new)

- Kind: fix · logged 2026-12-21. A one-file engine unpacks itself into %TEMP% at every start, and an antivirus program can hold that past the window's limit. On Windows PyInstaller now makes `formvis-engine.exe` with its files in `formvis-engine-files` (`--onedir --contents-directory`); Tauri bundles the program as `externalBin` and the folder as a resource, so both land beside formvis.exe. `resources` in tauri.conf.json is a map, repeated in the Windows file with the folder added. The portable zip and the MSIX take the folder too. Linux stays one file and macOS keeps `src-tauri/engine`.
- The self-check runs in dist-engine, where the folder is beside the program under its own name.
- Removed: `if [ "$mode" = --onedir ]; then` (freeze_backend, now asks for macOS), `--onefile` and the two lines after it that copied and checked `dist-engine\formvis-engine.exe` (freeze_backend.bat).
- Not run: a Windows build.

## CI: the fastest Linux mirror is measured, not guessed · _v2.17.0 (../.github/workflows/ci.yml window; e2e.yml)

- Kind: build · logged 2026-12-21. The step that deleted the runner's own mirror and pinned a slow one is replaced by formcompiler's `actions/linux-packages`, which orders the mirrors by measured speed and keeps the packages and Playwright's browsers between runs. e2e.yml's own browser cache and its ffmpeg install went into that step.

## Windows start: no WMI question, and a start that says where it hangs · _v2.17.0 (engine_start.py new; formvis_engine.py main, serve)

- The pipe from the window (2026-12-21): `own_stdin()`, called by `prepare()`, moves stdin to a private descriptor and gives 0 the null device before anything loads. On Windows the C runtime locks descriptor 0 while a read waits; NumPy's OpenBLAS (its Fortran runtime looks at stdin as it loads), or a program that inherits the pipe, then waits for ever. This, not WMI, is what stopped FormWav 2.48.5: no report has shown the WMI hang described below, so that part is a precaution. GFORTRAN_STDIN_UNIT=-1 is set with `os.putenv`, so programs given a copy of `os.environ` do not get it. Checked on Linux with a shim that adds Windows' lock; not run on Windows.
- Kind: fix · logged 2026-12-21. Python 3.12's `platform` asks WMI with no time limit; on a PC whose WMI never answers, `ffmpeg_fetch.start()` (called while app/main.py is imported) held the engine and the window gave up. `engine_start.prepare()` is the first call in `main()`, before any app import. `watch_start` writes the line the main thread is at to formvis-engine.log when the start takes over 30 seconds. FormWav 2.48.5 has the same fix.
- Not run: a Windows PC.

## Release 2.15.1 · _v2.15.1 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-16. A small fix release: the FFmpeg record names ffmpeg-7.1.5-3 (the entry below). Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.15.0"
src-tauri/Cargo.toml: version = "2.15.0"
src-tauri/Cargo.lock (formvis): version = "2.15.0"
src-tauri/tauri.conf.json:  "version": "2.15.0",
```

## The FFmpeg record names ffmpeg-7.1.5-3, with the Android build · _v2.15.1 (app/ffmpeg_record.py RELEASE, FILES; licenses/ffmpeg.txt; android/README.md)

- Kind: fix · logged 2026-12-16. formai-binaries published `ffmpeg-7.1.5-3`: the four desktop builds of 7.1.5-2 byte for byte (same files, same SHA-256, archive names that carry the new release) plus `aarch64-linux-android`. `RELEASE` is `7.1.5-3` and `FILES` gains `aarch64-linux-android` with the nine files of the published `ffmpeg-licence.json` (the two programs and the seven libraries in `lib-aarch64-linux-android/`); the desktop pins did not change. Edited by hand; all five targets equal the published record. `setup/android_binaries.py` no longer exits 3, so `setup/build_android` carries FFmpeg without `FORMAI_ANDROID_ALLOW_MISSING_BINARIES` and Video works in the APK. The desktop download now lands in `formcut-binaries/ffmpeg-7.1.5-3`; a 7.1.5-2 folder from before is not read again. `licenses/ffmpeg.txt` names the new release, edited by hand to exactly what `setup/collect_licenses.py runtime` writes (that step also recopies the interpreter's LICENSE.txt, which this change does not touch). The android README's "once formai-binaries publishes" line now says the build is published.
- Checked against the real release: `setup/android_binaries.py` placed `libffmpeg.so`, `libffprobe.so` (AArch64 PIEs) and the seven libraries with every hash matching; `ffmpeg_fetch.fetch()` on Linux x86_64 into a temporary `XDG_DATA_HOME` installed the build and `ffmpeg -version` printed 7.1.5; `tests/test_ffmpeg_sources.py` passed.

## Release 2.15.0 · _v2.15.0 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-15. Issue #59 is in the page (`frontend/HASHOUT_LOG.md`); the engine gains the Android entry, the language model presets and FFmpeg on Android; the shell opens frameless on Windows and Linux. Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.14.0"
src-tauri/Cargo.toml: version = "2.14.0"
src-tauri/Cargo.lock (formvis): version = "2.14.0"
src-tauri/tauri.conf.json:  "version": "2.14.0",
```

## The engine inside the Android app · _v2.15.0 (formvis_android.py start, stop; app/core/android_guard.py; requirements_android.txt; app/ffmpeg_fetch.py ANDROID, host_triple, runner; app/routers/video.py _ffmpeg, _desktop_ffmpeg)

- Kind: feature · logged 2026-12-15 · contract C5. `start` sets the data folder (`files/Formvis`), `FORMVIS_DESKTOP`, the window key on the app's side (`FORMVIS_WINDOW_KEY_STDOUT`, so no page can claim it), holds the packages Android lacks, imports the app, binds through `window_origin.listen` (the last port, so the window's storage keeps its origin) and serves uvicorn with h11 and wsproto in a thread; it returns the address and the key. `android_guard` is the one `available()` check: placeholders for OpenCV, ONNX Runtime, onnx, rawpy, psd-tools, OpenEXR and pillow-heif raise `NotOnAndroid` (an ImportError) on first use, answered with 501 and "Not available on Android: ...". FFmpeg: `host_triple` is `aarch64-linux-android` on Android; nothing is downloaded there (`start` returns at once) and `runner` starts `libffmpeg.so` from the APK's native library folder (`FORMVIS_NATIVE_DIR`, from `Engine.kt`), which `setup/build_android` fills at build time; a build made without it says Video is not in this build.
- Verified: on the host (Python 3.12 venv with backend/requirements.txt and wsproto) `formvis_android.start` served `/api/llm/status` with a 43-character key, and a placeholder raised the message above. Not run: the engine on a device or emulator.

```text
app/routers/video.py:
def _ffmpeg() -> str:
    r = subprocess.run([_ffmpeg(), "-hide_banner", "-i", str(path)], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)
    cmd = [_ffmpeg(), "-hide_banner", "-loglevel", "error", "-ss", f"{max(0.0, start):.3f}", "-i", str(path)]
    cmd = [_ffmpeg(), "-hide_banner", "-loglevel", "error", "-framerate", _rate(fps), "-i", str(folder / "s%06d.png"),
```

## API keys are never written in plain text · _v2.15.0 (app/services/secrets.py use_key, _store_key, _sealed_read, _sealed_write, _sealed_clear, _seal_plain, _sealed_or_plain, get, summary, put, delete, where; app/main.py _seal_plain_keys, lifespan; llm.py _row_state; generative.py _key_state; localgen/model_manager.py _token_state; comfyui_auth.py status, needs_sign_in; formvis_android.py start; android SecretKey.kt, Engine.kt; requirements.txt and requirements_android.txt cryptography)

- Kind: fix · logged 2026-12-15 · review round. Before, a key went to the password store or, where there was none or it failed, in plain text into a 0600 settings file (llm.json `key` and `keys`, generative.json `falKey`, the Hugging Face token file, comfyui-auth's `secret`). Now the fallback is secrets/[name].key in the data folder, sealed with AES-GCM (`fvs1:` then base64 of nonce and ciphertext, associated data `formvis-secret`), 0600 in a 0700 folder. The sealing key is SecretKey.kt's 32 bytes on Android (made once, wrapped by an Android Keystore AES key, kept in noBackupFilesDir, passed to `formvis_android.start`), elsewhere 32 random bytes in secrets/.store-key (0600). The callers' plain writers are no longer called.
- Migration: the lifespan runs every key status check once before serving; `summary` seals a plain key it finds and deletes the plain copy, without asking the password store; `get` moves a sealed key into the password store on its first use. Run synchronously so keyring makes its one choice before requests (a background run raced keyring's first pick in the tests).
- Updated test expectations: backend/tests/test_secrets.py `test_an_old_plain_key_is_sealed_at_a_status_check_and_the_store_is_not_asked` and `test_with_no_store_or_a_failing_one_the_key_is_sealed_in_a_file` (were: the plain file copy stays). Verified: test_secrets, test_llm, test_mcp_fal_tools, test_window_key, test_f1_guard, test_legacy_store_and_formats, 156 passed; a no-keyring run sealed llm.json's plain key and left no key text in any file.

## Contract C3: OpenCode and Ollama, and Grok as Grok Build · _v2.15.0 (app/services/claude_code.py OVERRIDES and the agent_lookup.register calls; app/services/agent_programs.py PROGRAMS, TABS, FILE_KINDS, _mcp_file, _entry, _table, _servers, write_tab_entry, remove_tab_entry, status, _ollama, _answers, _ollama_argv, open_terminal; app/routers/agents.py InstallBody; app/routers/terminal.py AgentBody; app/services/terminal.py restart; setup/agents.py DOCK)

- Kind: feature · logged 2026-12-15 · contract C3. The family's finder (agent_lookup.py 1.2.0) is not edited: claude_code.py registers `opencode` and `ollama` with `agent_lookup.register` at import time (names, install lines for macOS, Linux and Windows, known folders) and re-registers `grok` with the title Grok Build, keeping every other key.
- An OpenCode tab runs in formvis's own folder (data folder, agent-tabs/opencode) with the entry formvis_tab in its opencode.json, under `mcp`, as `{"type": "remote", "url", "headers": {"x-formvis-inapp": token}, "enabled": true}`, taken out when the tab closes, like Antigravity's and Grok Build's.
- An Ollama tab runs `ollama run` with the model of the Ollama provider row (or the first one `ollama list` gives), in the home folder, with no token and no tools; with no model it runs `ollama list` and says to pull one. With the program missing, the status asks the provider row's address (or 127.0.0.1:11434) for its model list with a 1.5 second limit and, when it answers, says so.
- Updated test expectations in the same change: backend/tests/test_agent_lookup.py (the program set and the Grok Build sentence) and backend/tests/test_agent_programs.py (the status set). test_agent_lookup's chat `idle` check fails when run after test_agent_programs, with or without this change.

## Language model providers · _v2.15.0 (app/services/providers.py; app/services/llm.py _settings, _entry, _write, _row_public, status, save_row, _call, chat_stream; app/routers/llm.py add_row, change_row)

- Kind: feature · logged 2026-12-15 · contract C2. The existing rows (any OpenAI-compatible service) keep their form and gain the presets: OpenCode (https://opencode.ai/inference/openai/v1, Anthropic models at /inference/anthropic/v1/messages, an old /zen/v1 address still matches), OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama and LM Studio. `providers.complete` sends formvis's chat completions body in the provider's shape and answers in chat completions: Anthropic's Messages (system apart, tool_use and tool_result blocks, base64 images, x-api-key), OpenAI's Responses for OpenCode's gpt- models (input items, function_call and function_call_output), chat completions for the rest; OpenCode models its model list marks Anthropic-compatible go to Messages. Streaming stays for chat completions; the other two answer in one done event. llm.json now keeps `providers` (`active`, `list` of id, kind, preset, name, base_url, model, key_ref, vision); a file with the old rows is moved into it the first time it is read, and `_settings` hands the rest of the module the same rows as before. Keys stay where they were (password store names `llm` and `llm-[id]`, or the file's keys); `key_ref` names the row. OpenRouter here is a language model provider only; images stay with fal (harness law 11).
- Verified: an old llm.json with one Ollama row read back as the preset `ollama` and was rewritten in the C2 shape; `_to_messages` and `_to_responses` turned a conversation with a tool call and its result into each shape; `endpoint` gave responses, messages and chat for a Zen gpt- model, Anthropic and a custom row. Not run: requests to the providers themselves (no keys here).

```text
app/services/llm.py:
from app.services import outbound, secrets
        s = json.loads(_path().read_text())
        return s if isinstance(s, dict) else {}
        json.dump(s, f)
            "last4": last4, "refusedAt": _refused.get(mark, 0) if mark else 0}
def save_row(row_id: str | None, name: str, base_url: str, model: str, vision: bool, key: str | None = None, forget_key: bool = False) -> dict:
    """Adds a row (no id) or changes one; it becomes the one in use when it is the first."""
    base_url, model = _check(base_url, model, key, forget_key)
    row = {"id": row_id, "name": name.strip()[:80] or model, "baseUrl": base_url, "model": model, "vision": bool(vision)}
    headers = {"Content-Type": "application/json", **({"Authorization": f"Bearer {key}"} if key else {})}
    req = urllib.request.Request(s["baseUrl"] + path, data=json.dumps(body).encode() if body is not None else None, headers=headers, method="POST" if body is not None else "GET")
        with outbound.opener.open(req, timeout=timeout) as r:
            if mark:
                _refused.pop(mark, None)
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as exc:
        raise LlmError(f"The model's service answered with an error ({exc.code}).", 502)
app/routers/llm.py:
def add_row(name: str = Form(""), base_url: str = Form(...), model: str = Form(...), vision: bool = Form(False), key: str | None = Form(None)) -> dict:
    return _run(llm.save_row, None, name, base_url, model, vision, key, False)
def change_row(row_id: str, name: str = Form(""), base_url: str = Form(...), model: str = Form(...), vision: bool = Form(False), key: str | None = Form(None), forget_key: bool = Form(False)) -> dict:
    return _run(llm.save_row, row_id, name, base_url, model, vision, key, forget_key)
```

## The main window opens frameless on Windows and Linux · _v2.15.0 (src-tauri/src/main.rs main window builder; capabilities/default.json)

- Kind: feature · logged 2026-12-15 · contract C4. The builder takes `decorations(false)` off macOS, so the system frame never shows before the page's title bar; the page puts it back on Linux when Use the Desktop's Title Bar is on. `core:window:allow-start-resize-dragging` lets the page's resize edges work. No lines removed.

## Release 2.14.0 · _v2.14.0 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-14. Every change is in the page (`frontend/HASHOUT_LOG.md`: Text in Shape, and new text no longer coming out on the path of type on a path edited before); the engine and the shell change only their version. Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.13.0"
src-tauri/Cargo.toml: version = "2.13.0"
src-tauri/Cargo.lock (formvis): version = "2.13.0"
src-tauri/tauri.conf.json:  "version": "2.13.0",
```

## Release 2.13.0 · _v2.13.0 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-14. Every change is in the page (`frontend/HASHOUT_LOG.md`: the view kept on the picture, the Move tool's box round the pixels and on hover, a click away deselecting, When Changing Tools, the task bar pinned by default, drops on every Layers footer button); the engine and the shell change only their version. Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.12.1"
src-tauri/Cargo.toml: version = "2.12.1"
src-tauri/Cargo.lock (formvis): version = "2.12.1"
src-tauri/tauri.conf.json:  "version": "2.12.1",
```

## Release 2.12.1 · _v2.12.1 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-13. The change is in the page (`frontend/HASHOUT_LOG.md`, every file input of the desktop app); it reads files through the engine's existing `/api/io/read-path`. Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.12.0"
src-tauri/Cargo.toml: version = "2.12.0"
src-tauri/Cargo.lock (formvis): version = "2.12.0"
src-tauri/tauri.conf.json:  "version": "2.12.0",
```

## Release 2.12.0 · _v2.12.0 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-13 · issue #55, Report Catalog #1. Every change is in the page (`frontend/HASHOUT_LOG.md`); the engine and the shell change only their version. Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.11.2"
src-tauri/Cargo.toml: version = "2.11.2"
src-tauri/Cargo.lock (formvis): version = "2.11.2"
src-tauri/tauri.conf.json:  "version": "2.11.2",
```

## Release 2.11.2 · _v2.11.2 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-13 · the owner's report of 2026-12-13 (Preferences reset in FormVis when closing the app, with a screen recording on Linux). The CHANGELOG has a 2.11.2 section; the metainfo lists 2.11.2. Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.11.1"
src-tauri/Cargo.toml: version = "2.11.1"
src-tauri/Cargo.lock (formvis): version = "2.11.1"
src-tauri/tauri.conf.json:  "version": "2.11.1",
```

## The desktop window keeps its origin, and its storage, across launches · _v2.11.2 (app/core/window_origin.py new: listen, last_port, read_store, keep_storage, seed_script, page_router; formvis_engine.py serve, announce_port; app/main.py the window routers before the frontend mount)

- Kind: fix · logged 2026-12-13 · reported 2026-12-13 4:38 PM EST. The recording: Preferences > Performance set to X11, OpenGL and Native GPU, Done, the app closed and opened again from FormPortal, and all three were Automatic.
- Cause: the shell starts the engine with `FORMVIS_PORT=0` and loads the window from `http://127.0.0.1:<port>`. Port 0 is a new free port every launch, the web view keeps localStorage and IndexedDB per origin (port included), so every launch opened on an empty origin with the defaults. The page then put the defaults into effect, and `keepDisplayServer` and `keepGraphicsBackend` sent `auto` to the shell, which overwrote the shell's own display-server and graphics-backend files too. Every setting in localStorage was affected, not only those three; IndexedDB (imported brushes, file links, recovery) as well. `e2e/desktop/test_linux_desktop_library.py` passes only because its stub keeps one address across the restart, as its docstring says.
- Now, first: `window_origin.listen` binds the socket itself, on the port kept in `window.port` in the data folder when that port is free, else on a free one, which is then kept. `--port` and `FORMVIS_PORT` other than 0 are used as given. The socket goes to `uvicorn.Server.run(sockets=[...])`, so there is no gap between choosing the port and listening. uvicorn logs no address line for a socket handed to it (`if sockets is None: self._log_started_message(...)` in uvicorn 0.53.0 server.py), and the shell reads the port from that line, so `announce_port` logs `Uvicorn running on http://127.0.0.1:<port>` itself once `server.started`, where uvicorn logged it before. SO_REUSEADDR is set off Windows, as uvicorn does, so a port in TIME_WAIT from the last run binds; a port another program listens on does not.
- Now, second, for a launch whose kept port is taken: `POST /api/window/storage` (window key, desktop only, 8 MiB at most, `{stamp, items}` strings only) keeps the page's whole localStorage in `window-storage.json`, written through a `.part-<pid>` file and `os.replace`. On the desktop, `/` and `/index.html` are served by `page_router` with `seed_script` placed right after `<head>`, before the theme boot and every other script: when the origin's `formvis.storageStamp` is not the kept stamp, the kept items replace what the origin holds and the stamp is set; when it is the same, nothing changes. The JSON is escaped (`ensure_ascii`, `<` as `<`). The page answer is `no-store` and still gets COOP and COEP from `IsolateWindow`.
- Verified here (Linux, Chromium through Playwright, the built window served by this engine with `FORMVIS_DESKTOP=1` and the shell's environment): launch 1 on a fresh data folder took port 41583; X11, OpenGL and Native GPU were set; `window-storage.json` held them; launch 2 took 41583 again; with 41583 held by another listening socket, launch 3 took 37069 and the window opened with X11, OpenGL and Native GPU, and the page sent `x11` and `gl` to the shell, not `auto`. Seed: a fresh origin, a stale stamp and a current stamp each behaved as above; a `</script>` key stayed inside its string; `POST` without the key 403, a bad body 422. At 4x CPU and 150 ms, 200 kB/s: layout shift 0, the interface scale the same at DOMContentLoaded as at the end. Not run: the Tauri shell itself (no WebKitGTK here), Windows and macOS. Replaced, quoted exactly:

```text
backend/formvis_engine.py serve:
    port = int(os.environ.get("FORMVIS_PORT", "0") or 0)
    server = uvicorn.Server(uvicorn.Config(fastapi_app, host="127.0.0.1", port=port, log_level="info"))
    announce_port(server, data)
    try:
        server.run()
backend/formvis_engine.py announce_port docstring end:
    asks for a free port), so the packaged app's `mcp` mode finds an engine that chose its own."""
backend/app/main.py:
_dist = config.dist_dir()
if _dist is not None:
    app.mount("/", StaticFiles(directory=str(_dist), html=True), name="frontend")
```

- Left: the shell has no command that reads its display-server and graphics-backend files back, so a page that somehow starts with no settings still sends `auto`. A `get_display_server` and `get_graphics_backend` pair in `src-tauri/src/main.rs`, read by `loadPrefs` when the page has no saved choice, would close that too; it needs a Rust build to check, which this turn did not have.

## Release 2.11.1 · _v2.11.1 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-11 · issue 51 (Brush Settings), the title row and Grok's user-level entry (frontend/HASHOUT_LOG.md has the window's two). The CHANGELOG has a 2.11.1 section; the metainfo lists 2.11.1. Version lines replaced, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.11.0"
src-tauri/Cargo.toml: version = "2.11.0"
src-tauri/Cargo.lock (formvis): version = "2.11.0"
src-tauri/tauri.conf.json:  "version": "2.11.0",
```

## ./formvis agents install sets Grok up · _v2.11.1 (setup/agents.py install_grok new, main, module doc; backend/formvis_engine.py run_agents; formvis help line; AGENTS.md, .docs/wiki/Agents.md, docs/MANUAL.md, formvis-driving SKILL.md and terminal SUB-SKILL.md, formvis-editing SKILL.md and their .agents mirrors)

- Kind: fix · logged 2026-12-11 · found 2026-12-11 01:52 EST (setup/agents.py:469; "needs Grok's user config location and format confirmed").
- Confirmed from xAI's own pages (docs.grok.com/build/features/mcp-servers and build/settings): Grok Build's user config is `~/.grok/config.toml`, or `$GROK_HOME/config.toml`; a stdio server is a `[mcp_servers.<name>]` table with `command`, `args`, and optional `env`, `startup_timeout_sec` (default 30) and `tool_timeout_sec`; user skills are read from `~/.grok/skills` and `~/.agents/skills`. Grok also reads `~/.claude.json` and project `.mcp.json` below `config.toml`, so a user scope Claude Code entry was already visible to it when Claude Code was set up, but not otherwise.
- `install_grok` writes the same block Codex gets (startup 90 s, tools 600 s), backs the file up, writes through a `.part-<pid>` file and `os.replace`, and leaves a `[mcp_servers.formvis]` table alone when its `args` line is not formvis's. It copies the skills to `~/.agents/skills` (`_copy_skill`, as Codex and Cursor). `grok` is in the default list and the accepted names.
- Verified: a temporary HOME: `install grok --dry-run`, `install grok` twice (the second: already in), the file read back by `tomllib`, a foreign entry left alone, `GROK_HOME` honoured, `install bogus` exit 2; `./formvis agents sync --check` in step; `./formvis test backend` 673 passed, 9 skipped. Not run: a real `grok` reading the file. Removed, quoted exactly:

```text
backend/formvis_engine.py run_agents:
    """`agents install [claude|codex|cursor]` of the packaged app: setup/agents.py, which registers this app's own binary
    (`mcp` as its argument) with Claude Code, Codex and Cursor."""
        print("formvis agents: the packaged app offers install only (agents install [claude|codex|cursor|antigravity] [--dry-run]).", file=sys.stderr)
formvis:
  agents install|sync  set up Claude Code, Codex and Cursor for editing in plain language (install), or refresh every skill and its generated references (sync [--check])
setup/agents.py:
  install [--user] [--dry-run] [claude|codex|cursor|antigravity ...]
                            ~/.gemini/config/mcp_config.json; a server named formvis that formvis did not write is left alone
        which = [a for a in rest if not a.startswith("--")] or ["claude", "codex", "cursor", "antigravity"]
        bad = [w for w in which if w not in ("claude", "codex", "cursor", "antigravity")]
            print(f"agents: unknown client {', '.join(bad)} (claude, codex, cursor or antigravity)", file=sys.stderr)
            {"claude": install_claude, "codex": install_codex, "cursor": install_cursor, "antigravity": install_antigravity}[w](home, dry, said)
```

## Release 2.11.0 · _v2.11.0 (CHANGELOG.md; packaging/linux/ai.nodemode.formvis.metainfo.xml; version sites)

- Kind: release · logged 2026-12-11 · the FormAI full-suite sprint (finder 1.2.0, dock 2.3.1, Grok, Install buttons, Windows starts, the installer's engine stop, the AppImage menu entry, the interface size, themes, Home's header, README).
- The CHANGELOG has a 2.11.0 section (Added, Changed, Fixed, and a line saying Chat already sends messages on standard input); the metainfo lists 2.11.0. Version lines replaced at 2.11.0, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.10.2"
src-tauri/Cargo.toml: version = "2.10.2"
src-tauri/Cargo.lock (formvis): version = "2.10.2"
src-tauri/tauri.conf.json:  "version": "2.10.2",
```

## An Antigravity tab can be restarted · _v2.11.0 (services/terminal.py restart)

- Kind: fix · logged 2026-12-11.
- Why: the dock's restart button on an Antigravity tab answered 409 "The Claude terminal has no shell to restart.": `restart` listed every program kind but `antigravity` (added at 2.4.0 without it), so only the read-only Claude terminal should get that answer.
- Now: `antigravity` is in the list beside `grok`. The tab starts again with the same words, environment and folder, whose `.agents/mcp_config.json` still holds that tab's entry until it closes. Replaced, quoted exactly: `    if session.kind not in ("shell", "claude", "codex", "cursor", "grok"):`.

## The interface size is the family's ui_scale, applied as each page loads · _v2.11.0 (src-tauri/src/ui_scale.rs new; src-tauri/src/window_state.rs module doc, restore, carry_zoom new, ui_zoom removed; src-tauri/src/main.rs mod list, invoke_handler, main window's place, on_page_load; src-tauri/build.rs APP_COMMANDS; src-tauri/capabilities/default.json)

- Kind: feature · logged 2026-12-11 · the family's interface size.
- Why: formvis had its own interface zoom (`ui_zoom`, kept as `zoom` in window.json and set after the window was built). The family's is one file in every app, kept in `ui-scale.json` in the config folder and set on the web view as each page loads, so a reload or a second window gets it too.
- Now: `ui_scale.rs` is the family file byte for byte; `ui_scale_get` and `ui_scale_set` are registered, in `APP_COMMANDS` and allowed, with `core:webview:allow-set-webview-zoom`; the main window's `on_page_load` calls `ui_scale::apply` before its own work. `carry_zoom` runs once before the window is built: a `zoom` kept by an earlier formvis becomes `ui-scale.json` when there is none yet, and is then set to 0 in window.json, so the two never both apply. `restore` no longer zooms.
- Removed, quoted in full: the command `ui_zoom(window: tauri::WebviewWindow, memory: tauri::State<Memory>, factor: Option<f64>) -> Result<f64, String>`, which read `kept.place.zoom` (1.0 when 0), returned it with no factor, and otherwise clamped the factor to `ZOOM_RANGE`, called `window.set_zoom(asked)`, kept it in `kept.place.zoom` and wrote window.json; and in `restore`: `    if place.zoom > 0.0 && (place.zoom - 1.0).abs() > 1e-6 {` / `        let _ = window.set_zoom(place.zoom);` / `    }`. Its build.rs name `"ui_zoom"` and capability `"allow-ui-zoom"` went with it.
- Seen: `cargo check` of src-tauri on Linux, no warnings. Not run: the desktop window (the desktop e2e tests now read `ui-scale.json`).

## The AppImage adds itself to the applications menu and says so once · _v2.11.0 (src-tauri/src/integration.rs Outcome, DesktopEntry, Status, declined, sync, status, set_enabled new, first_run removed; src-tauri/src/main.rs desktop_entry_status, desktop_entry_set new, builder manage, invoke_handler, setup; src-tauri/build.rs APP_COMMANDS; src-tauri/capabilities/default.json)

- Kind: feature · logged 2026-12-11 · the family's Linux menu entry.
- Why: the family adds an AppImage to the applications menu on its first start, then says so once with Remove and a switch in the settings. formvis already wrote a fuller launcher than the family's `desktop_entry.rs` (the wrapper with the library check, the icon and the picture file types, under the same `ai.nodemode.formvis.desktop`), behind a yes or no question. Copying the family file beside it would write two different entries to one path, so formvis keeps its own writer and takes the family's behaviour, commands and answers.
- Now: `integration::sync` runs first in `setup` on Linux (after `system_wayland`, which runs first in `main`). With no marker it adds the launcher and keeps `added` (`Added`); with `added` it writes it again when the AppImage moved (`Updated`) or leaves it (`Kept`); `declined`, from the old question or from Remove, is `Off`; not an AppImage is `None`. `desktop_entry_status` answers `{outcome, appimage, enabled, path}` and `desktop_entry_set(on)` adds (keeps `added`) or removes (keeps `declined`) and answers the status. Elsewhere both answer `{"outcome": "none", "appimage": false, "enabled": false, "path": ""}`. Both are in `APP_COMMANDS` and allowed in the capability.
- Removed `first_run` and its dialog, quoted exactly: `            .message("Add formvis to your applications menu? This puts a launcher, an icon and the picture file types in your own applications folder. Nothing is installed for other users and nothing is sent anywhere. formvis --remove-launcher takes it out again.")`, with `.title("formvis")`, `.buttons(MessageDialogButtons::YesNo)` and `.show(move |yes| keep(&marker, if yes && add(&image).is_ok() { "added" } else { "declined" }))`; and its call after the window was built: `                        integration::first_run(&handle);`.
- Seen: `cargo check` of src-tauri on Linux. Not run: an AppImage.

## The Windows installer stops a running engine first · _v2.11.0 (src-tauri/windows/hooks.nsh new; src-tauri/tauri.conf.json bundle.windows.nsis)

- Kind: fix · logged 2026-12-11.
- Why: installing over a running formvis, or uninstalling it, on Windows met `formvis-engine.exe` still running from the old copy and stopped with an error about a file in use.
- Now: `NSIS_HOOK_PREINSTALL` and `NSIS_HOOK_PREUNINSTALL` run `"$SYSDIR\taskkill.exe" /F /T /IM formvis-engine.exe` (the tree, so the engine's own children go too), drop its exit code and wait 800 ms; `bundle.windows.nsis.installerHooks` names the file beside the existing `wix` settings. The MSI (WiX) is unchanged.
- Not run: a Windows build or install.

## Install buttons: the maker's install command in a shell tab · _v2.11.0 (services/agent_programs.py PROGRAMS codex and cursor install, TITLES new, _forget_when_done new, install_tab new; services/terminal.py Session.banner, open_session banner, restart; routers/agents.py InstallBody new, install new; routers/mcp.py WINDOW_ONLY, module doc)

- Kind: feature · logged 2026-12-11.
- Why: the dock module 2.3.1 gives a missing program an Install button when the adapter offers `install`.
- Now: `POST /api/agents/install {kind, cols, rows}` (claude, codex, cursor, antigravity or grok; the window key and a local origin, like every terminal route) opens a shell tab titled "Install <Program>" in the home folder running `agent_lookup.install_argv(kind)` (PowerShell on Windows, the login shell elsewhere). The tab's scrollback starts with `$ <line>`, kept again after a restart (`Session.banner`). It answers 404 for a kind with no line on this system, 422 for an unknown kind, and gives the running install tab on a second click. When the tab ends, `agent_lookup.forget()` and Claude Code's status cache are cleared, so the dock's next `agentStatus()` finds the program.
- Codex's and Cursor's status line now comes from the finder (`agent_lookup.install`), so Cursor shows its Windows line there and the line shown is the one the button runs. Replaced, quoted exactly: `    "codex": {"bin": "codex", "title": "Codex", "install": "npm install -g @openai/codex"},` and `    "cursor": {"bin": "cursor-agent", "title": "Cursor", "install": "curl https://cursor.com/install -fsS | bash"},`.
- `WINDOW_ONLY` has `agent.install`, so no agent runs the new Install commands through `run_command`; installing a program is the person's own act. Before, quoted exactly: `WINDOW_ONLY = ("terminal.", "claudecode.", "chat.", "agent.claude", "agent.chat")`.
- Seen: with a stand-in login shell, the Grok tab's scrollback is the `$` line then the shell's words; an unknown kind is 422 and a call without the window key 403. Not run: a real install of any of the five.

## The shell tab finds a shell on Windows when COMSPEC is quoted or missing · _v2.11.0 (services/terminal.py windows_shell new, login_shell)

- Kind: fix · logged 2026-12-11.
- Why: the shell tab started `COMSPEC` as it stood. The pseudo terminal (pywinpty) looks the program up with `which`, so a quoted value or one naming a missing file stopped the tab from opening.
- Now: `windows_shell` uses `COMSPEC` when it names a file and has no quote, else `cmd.exe`, `pwsh.exe` or `powershell.exe` from PATH. The tab still passes its folder only as the pseudo terminal's working folder (a path with spaces is fine there) and no words of formvis's, so cmd.exe parses nothing of the app's. Replaced, quoted exactly: `        return [os.environ.get("COMSPEC", "cmd.exe")]`.
- Seen: pywinpty 3.0.5's `spawn` (quotes the words with `list2cmdline`, looks the program up on PATH). Not run: Windows.

## Claude Code starts on Windows when cmd.exe would refuse its words · _v2.11.0 (services/claude_code.py BESIDE, PASTE, CHAT_FILES, FILES, _private_file, private_file, forget_files, spaced, plain, beside, windows_files, type_when_ready, chat_argv, chat_launch, start, stop, terminal_argv, terminal_launch, open_terminal; .gitignore)

- Kind: fix · logged 2026-12-11.
- Why: Claude Code installed by npm is a `.cmd`. When the finder cannot follow the shim, it starts through `cmd.exe /c` and refuses any word cmd.exe would change. The tab and Chat both passed the MCP settings as inline JSON (its `"` is refused), so on such a computer neither started; a first prompt with `&`, `%` or `!` was refused too.
- Now, following formpdf: the words are tried as before; on a refusal on Windows, the system note goes in a private file passed with `--append-system-prompt-file`, the MCP settings (still only the `${FORMVIS_INAPP_TOKEN}` placeholder; the token stays in the environment) in a private file passed to `--mcp-config`, both 0600 in `<data>/AgentTokens` (0700). Spaced paths take their 8.3 short names (`agent_lookup.short_name`), and when a name still has a space the two files are copied to `.formvis-tab/` in the working folder and named relative to it. If the first prompt is still refused, the tab starts without it and `type_when_ready` types it as one bracketed paste once the screen has been still for 1.5 seconds. The tab's files go when the tab closes; Chat's when it stops or starts again. Elsewhere nothing changes.
- Removed from `start`, quoted exactly: `    args = [found["path"], "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--include-partial-messages",` / `            "--permission-prompt-tool", "stdio", "--permission-mode", MODES[mode], "--append-system-prompt", NOTE]` and the `--mcp-config` and `--resume` lines after it, now in `chat_argv`. `terminal_argv` took `mcp` and `note`; before, `    cmd = [path, "--mcp-config", inapp_mcp_config(port), "--allowedTools", "mcp__formvis", "--append-system-prompt", TERMINAL_NOTE]`.
- Codex, Cursor, Antigravity and Grok tabs pass only their program's path, which the finder gives by its short name when it has a space.
- Seen: on Linux with the finder's Windows mode (`platform="win32"`) and a `.cmd` it cannot follow: the tab's words carry the two files and the prompt with `&` comes back to be typed; Chat's words carry the two files; all files removed after. Not run: Windows.

## Grok is the fifth agent program in a tab · _v2.11.0 (services/agent_programs.py PROGRAMS, TABS, FILE_KINDS new, _mcp_file, _entry new, write_tab_entry, remove_tab_entry, open_terminal; services/claude_code.py OVERRIDES; services/terminal.py restart; routers/terminal.py AgentBody; tests/conftest.py dock_start; tests/test_agent_programs.py)

- Kind: feature · logged 2026-12-11.
- Why: Grok Build (`grok`) joins Claude Code, Codex, Cursor and Antigravity in the dock.
- Now: `PROGRAMS` and `TABS` list `grok` (its install line from the finder), `/api/claude-code/status` reports it under `agents`, `POST /api/terminal/agent` opens it, and `FORMVIS_GROK_BIN` overrides the finder. Grok reads project `.mcp.json` files in Claude Code's format, so like Antigravity it starts in `<data>/agent-tabs/grok`, whose `.mcp.json` gets `formvis_tab` (`type` http, `url`, the tab's token in `x-formvis-inapp`), mode 0600, other entries and keys kept, removed when the tab closes while it still carries that token. `_mcp_file` and the two entry functions take the kind; Antigravity's file and entry are unchanged. A Grok tab can be restarted.
- The test guard clears `FORMVIS_GROK_BIN`; the status test expects four programs. Replaced, quoted exactly: `    assert set(agents) == {"codex", "cursor", "antigravity"}` and `    for kind in ("codex", "cursor", "antigravity"):`.
- Seen: tests/test_agent_programs.py; the Grok entry written and taken out again around another entry (mode 0600). Not run: a real Grok.

## The shared finder is 1.2.0: Grok, install lines and short names · _v2.11.0 (services/agent_lookup.py VERSION, PROGRAMS, install_argv new, short_name new, start_argv; setup/agents.py LOOKUP_HASHES; tests/test_dock_manifest.py test_the_shared_finder_imports_nothing_from_the_app; docs/AGENT_LOOKUP.md)

- Kind: feature · logged 2026-12-11.
- Why: the family adds Grok Build as the fifth agent program, an Install button per program, and a Windows start that survives a user folder with a space in it.
- Now: `PROGRAMS` has `grok` (PATH, `~/.grok/bin`; Windows `%USERPROFILE%\.grok\bin` and `%LOCALAPPDATA%\Programs\grok`) with its maker's install lines, and Cursor has its Windows line. `install_argv(kind)` gives PowerShell words on Windows and the login shell's elsewhere. `start_argv` tries `short_name` (8.3) on spaced words before it refuses. The file is the family's 1.2.0 byte for byte; `LOOKUP_HASHES` records `1.2.0`: `83cce4f6826747d70ade7f0340e69602187ca27b8e386e0f913ac06b5bfd911b`, older lines kept.
- The import test now allows `ctypes` (standard library, used only on Windows by `short_name`). Replaced, quoted exactly: `    assert imports == {"__future__", "dataclasses", "os", "pathlib", "re", "shutil", "signal", "subprocess", "sys", "threading", "time", "winreg"}`.
- Seen: tests/test_agent_lookup.py and tests/test_agent_lookup_windows.py on Linux, also with short names stood in. The Windows suite's spaced paths do not exist, so they stay refusals on a real runner. Not run: Windows itself.

## The HEIC build ignores a build constraint meant for OpenCV · _v2.10.2 (setup/heif_decode.py _pip_pillow_heif)

- Kind: fix · logged 2026-12-10.
- Why: both macOS release builds of 2.10.1 stopped with `ERROR: --build-constraint cannot be used with --no-build-isolation.` formcompiler 0.33.2 sets PIP_BUILD_CONSTRAINT (a file holding `scikit-build<1`) on macOS, so OpenCV's isolated source build gets a scikit-build that still has `skbuild.cmaker`. pip reads the variable as `--build-constraint`, and pip 25.3 and newer refuse that with `--no-build-isolation`, which `pillow_heif_install_args` passes so pillow-heif builds against the hash-pinned setuptools and wheel.
- Now: `_pip_pillow_heif` removes PIP_BUILD_CONSTRAINT from the environment of its two pip calls. The build is not isolated and installs its own tools, so a constraint for isolated builds has nothing to act on. PIP_CONSTRAINT stays; pip accepts it with `--no-build-isolation`. Nothing was removed.
- Verified: with pip 26.3.1, `PIP_BUILD_CONSTRAINT` plus `--no-build-isolation` gives the build log's error, and the same install without the variable goes ahead. `tests/test_heif_build_rules.py`: 25 passed. Not run: a macOS release build.
- Version lines replaced at 2.10.2, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.10.1"
src-tauri/Cargo.toml: version = "2.10.1"
src-tauri/Cargo.lock (formvis): version = "2.10.1"
src-tauri/tauri.conf.json:  "version": "2.10.1",
```

## The AppImage starts with the system's Wayland libraries · _v2.10.1 (src-tauri/src/system_wayland.rs new: LIBRARIES, system_dirs, fits, preloaded, use_system_wayland; src-tauri/src/main.rs mod list, main, apply_display_server doc comment)

- Kind: fix · logged 2026-12-10 · issue #47, on top of Nyzinux's pull request #48 (commit 67fad93, kept as it is).
- Why: the AppImage carries libwayland-client, -cursor, -egl and -server from the Ubuntu 22.04 build machine. Mesa's EGL driver loads libwayland-client on X11 too, and on newer systems it needs the newer copy, so with the bundled one first WebKitGTK stopped with "Could not create default EGL display: EGL_BAD_PARAMETER". Starting it with `LD_PRELOAD=/usr/lib/libwayland-client.so` worked. #48 sets GDK_BACKEND=x11 and WEBKIT_DISABLE_DMABUF_RENDERER=1 on an Automatic X11 desktop; that is kept as a sensible default, but on the reporter's X11 machine GDK already picked X11, and it does not reach the library mismatch.
- Now: `main` calls `use_system_wayland` right after `packaged::command_line` (so `mcp` and `agents install` never start twice). With APPDIR set and a Wayland library in `$APPDIR/usr/lib`, it finds the system's copy (the multiarch folder of this processor, then /usr/lib64, /usr/lib, /lib64, /lib, NixOS's /run/current-system/sw/lib; `fits` checks ELF, 64-bit, little-endian and the machine number) and execs the same program with those paths ahead of any LD_PRELOAD already set. The loader reads LD_PRELOAD only at start, and WebKit's own processes inherit it. A library LD_PRELOAD already names (any `.so` suffix, as the reporter's `libwayland-client.so`) is skipped, so the new start finds nothing to add and goes on; that is the only loop guard and it also covers an update restart. A failed exec prints one line and the window goes on with the bundled copies. `FORMVIS_BUNDLED_WAYLAND=1` turns it off. The deb, rpm, tarball and Flatpak have no APPDIR.
- Not done here: removing the libraries from the AppImage at build time. The AppImage is made by `tauri build` inside formcompiler and signed for the updater; repacking it would have to happen there, before the signature.
- Verified: `cargo check` and `cargo clippy` of src-tauri on Linux x86_64 (Ubuntu, WebKitGTK 4.1 dev packages), no warnings. Not run: an AppImage build, a start on an affected system, Wayland, arm64.
- Replaced in `apply_display_server`'s doc comment, quoted exactly:

```text
/// clearly X11 (DISPLAY set, WAYLAND_DISPLAY unset) GDK_BACKEND is forced to x11 too: WebKitGTK built with Wayland support
/// can otherwise try a Wayland EGL display first and fail with EGL_BAD_PARAMETER on X11-only machines, aborting the window.
```

- Version lines replaced at 2.10.1, quoted exactly:

```text
backend/app/__init__.py: __version__ = "2.10.0"
src-tauri/Cargo.toml: version = "2.10.0"
src-tauri/Cargo.lock (formvis): version = "2.10.0"
src-tauri/tauri.conf.json:  "version": "2.10.0",
```

## The 69 crates and flatbuffers that ship no licence file now carry their upstream texts · after 2.8.4, unreleased (setup/licenses_vendored.py new; setup/licenses_rust.py KEPT, describe, kept, bare; setup/collect_licenses.py copy_kept, copy_dist, check; setup/licence_texts/ new; tests/test_licence_texts.py; licenses/rust-crates.txt; licenses/python/flatbuffers/)

- Kind: fix · logged 2026-11-29.
- Why: the 69 crates and the flatbuffers wheel that carry no licence file were listed with their SPDX licence and repository only, so the texts their licences ask to travel with the binaries were not in the installer.
- Now: `setup/licence_texts/<crate|python|npm>/<name>-<version>/` keeps each one's licence files, taken from its upstream repository at the published commit or tag (66 crates and flatbuffers), or the SPDX standard text with the holders its Cargo.toml names where upstream has none (dispatch 0.2.0, selectors 0.36.1, sigchld 0.2.5), each with a SOURCE.txt. `describe` falls back to `kept`, which prints the texts and SOURCE.txt under a Note naming the upstream files and ref or the SPDX text; `copy_dist` falls back to `copy_kept`, which copies them into the package's folder. `--check` fails when a crate or a NO-LICENCE-FILE.txt is bare while texts are kept for it. Tests: 7.
- Regenerated here: rust (42 crates for other systems from their crates.io archives; 0 crates left without texts) and python.

## licenses/ covers every crate, the Python runtime and the downloaded FFmpeg, and CI checks it · after 2.8.4, unreleased (setup/collect_licenses.py HAND_KEPT, RUST_FILE, FFMPEG_FILE, FFMPEG_NOTE, NO_FILE, dist_licence, dist_source, copy_dist, do_python, do_npm, do_rust, do_runtime, check, main; setup/licenses_rust.py new; tests/test_licence_texts.py new; licenses/; NOTICE.md; .github/workflows/ci.yml test job)

- Kind: fix · logged 2026-11-29.
- Why: the crate pages made with cargo-about on 2026-10-19 had fallen behind the lock files (25 crates of the shell and 137 of the renderer's lock file were not on them), fzstd and opentype.js shipped in the window with no folder under licenses/npm, and nothing said so. The Python interpreter's own licence and the FFmpeg build the engine downloads were not in the folder either.
- Now: `do_rust` writes `licenses/rust-crates.txt` (setup/licenses_rust.py): every registry crate reachable from `formvis` and `formvis-render` in their Cargo.lock files, every target, with each crate's licence files from the cargo registry (and folders named in FORMVIS_CRATE_SOURCES), shared texts printed once; a crate with no file, or with no source here, is listed with its SPDX licence and repository and a note. 658 crates, 69 of them carry no licence file. The two HTML pages, `src-tauri/about.toml` and `src-tauri/about.hbs` are removed. `do_runtime` copies the interpreter's LICENSE.txt to `licenses/python-runtime/` and writes `licenses/ffmpeg.txt` for release `RELEASE` of `app/ffmpeg_record.py`.
- `do_python` no longer empties `licenses/python` and `licenses/python-ml` first: each package's folder is replaced on its own, so packages collected on another system or with the ML extras stay; `pillow-heif` (written by hand) is left alone. A package with no licence file gets `NO-LICENCE-FILE.txt` with its licence and source (flatbuffers now); npm does the same.
- `--check` fails on a package installed from backend/requirements.txt, an npm production package of package-lock.json, or a crate of either Cargo.lock that has no texts, on a crate listed that is no longer locked, and on a missing runtime licence or an FFmpeg note for another release. The CI test job runs it before the engine tests. `tests/test_licence_texts.py` (4) runs it and checks that it names what is taken away.
- Regenerated here: python (macOS venv; ml-dtypes, numpy and tifffile texts changed), npm, rust (65 crates for other systems were read from their crates.io archives), runtime. Not regenerated: python-ml (the ML extras are not installed here).

## The shared finder is 1.1.0: one Windows starter for npm, pnpm and bun shims · after 2.8.4, unreleased (services/agent_lookup.py VERSION, BATCH_ENDINGS, RUNNERS, REFUSAL, plain_name, batch_file, _runner, shim_target, cmd_safe, start_argv; setup/agents.py LOOKUP_HASHES; tests/test_agent_lookup_windows.py new; docs/AGENT_LOOKUP.md new)

- Kind: fix · logged 2026-11-29.
- Why: the family's copies of the finder had drifted into several different 1.0.2 files, and some apps kept the Windows hardening in wrappers of their own. 1.1.0 is the one canonical file, with the best of those copies, for every app to take unchanged.
- Now: `batch_file` reads a name as Windows opens it (any letter case, trailing dots or spaces, a `::$DATA` stream name dropped) and `start_argv` uses it for the program and for what a shim names. Before, quoted exactly: `        if not words[0].lower().endswith((".cmd", ".bat")):` and `        if direct and not direct[0].lower().endswith((".cmd", ".bat")):`.
- `shim_target` also follows pnpm shims (they set `NODE_PATH`, which is now allowed and not carried over) and bun shims (`bun` or the shim's own `bun.exe` in front of the script). The runner is read from the script lines and from `_prog`'s values; a shim whose lines name different runners, or whose `_prog` is anything but node or bun, is not followed. Before, `"%_prog%"` was taken as node without reading `_prog`. Removed, quoted exactly: `_SHIM_SCRIPT = re.compile(r'(?:^|&)[ \t]*@?(?:"%_prog%"|node|"%(?:~dp0|dp0%)\\?node\.exe")[ \t]+' + _DP0.format(ext="(?:js|cjs|mjs)") + r'[ \t]+%\*[ \t\r]*$', re.I | re.M)` and `_SHIM_OWN_VARS = frozenset({"dp0", "_prog", "pathext"})`.
- `cmd_safe` keeps its character rule and adds the quoting rule FormWeb had: a program path with a space or tab keeps its quotes under `cmd /c` only when it is the one quoted word and holds no `@`, so such a path followed by a word with a space, a tab or an empty word is refused. The refusal text (`REFUSAL`) says to pass long or special text through standard input or a file.
- `LOOKUP_HASHES` records `1.1.0`: `313fcd40541199c920314516026a0b225aeb4915e9a5dc26bf51d1ba05f1da8e`. `docs/AGENT_LOOKUP.md` says how other apps copy the file; a test holds it to the file's version and hash.
- Seen: tests/test_agent_lookup_windows.py (runs on any system with `platform="win32"` and shims in a temporary folder) and tests/test_agent_lookup.py here on macOS. Not run: Windows itself, or a real pnpm or bun install.

## The command line is known by a key the engine writes, not by its name · _v2.8.5 (core/cli_key.py new; main.py lifespan; routers/mcp.py _from_cli; setup/cli.py ROOT, KEY_FILE, KEY_HEADER, engine_setting, data_folder, cli_key, headers, call, serve_request; tests/test_cli_key.py new; docs/MANUAL.md; .docs/wiki/Agents.md)

- Kind: fix · logged 2026-11-29.
- Why: `_from_cli` took any plain HTTP call with `X-Formvis-Client: formvis-cli` as the command line, and that skips the Ask question for `convert_file` and `run_command`. Any local program can send that header.
- Now: `lifespan` calls `cli_key.issue(data)`, which makes a new `secrets.token_urlsafe(32)` on each start, removes any `cli.key` already in the data folder and creates the file again with `O_CREAT | O_EXCL | O_NOFOLLOW` at mode 0600 (no file is written through, a symbolic link included); when the file cannot be made there is no key and the command line is asked like any agent. Shutdown calls `cli_key.revoke()`, which forgets the key and removes the file while it still holds this run's value. `_from_cli` is `cli_key.valid(header x-formvis-cli-key)` (compared with `hmac.compare_digest`) with no clientInfo and no session id. The `X-Formvis-Client` header still names the caller and skips nothing.
- Command line: `headers()` reads `cli.key` on each call from `data_folder()`, which follows `config.data_dir` for an engine run from the repo (FORMVIS_DATA_DIR, FORMVIS_PORTABLE=1, ~/Formvis when there, the platform folder) without making anything, accepts only a value of the key's shape, and sends it only when FORMVIS_URL is a loopback address. `serve`'s `tool.call` with `run_command` now goes through `command_result`, so a risky command needs `"yes": true` there as in `command.run`.
- Replaced, quoted exactly: `mcp.py` `_from_cli`: `    return request.headers.get("x-formvis-client") == "formvis-cli" and not info and not sid`; `cli.py` `call`: `headers={"Content-Type": "application/json", "X-Formvis-Client": "formvis-cli"}`.
- Then: `data_folder()` reads FORMVIS_DATA_DIR and FORMVIS_PORTABLE through `engine_setting(name)`, the environment first and else `backend/.env` with the rules of `config._load_env_file`, because the engine takes them from that file too (`backend/.env.example` names FORMVIS_DATA_DIR); before, a data folder set only there left the command line without its key. Replaced, quoted exactly: `    raw = os.environ.get("FORMVIS_DATA_DIR")` and `    if os.environ.get("FORMVIS_PORTABLE") == "1":`. The wiki's Agents page says what the key skips.
- Not covered: a frozen portable engine (FormvisData beside the installed program) is found by the command line only through FORMVIS_DATA_DIR. On Windows the file mode is not an access list; the key relies on the per-user data folder there.
- Seen: tests/test_cli_key.py here on macOS; two of its tests fail on the earlier `_from_cli`. Not run: Windows.

## The engine reaches the FormBridge pack in ComfyUI, and agents read and run its tasks · after 2.8.5, unreleased (services/formbridge.py; routers/comfy_bridge.py; main.py include; routers/mcp.py comfy_bridge_status, comfy_bridge_workflows, comfy_bridge_run, _risk, _run)

- Kind: feature · logged 2026-11-29.
- **One client, contract 1.** `services/formbridge.py` talks only to the user's ComfyUI address, sends `X-FormBridge-Contract: 1` and `X-FormBridge-Client: formvis/<version>`, and takes the sign-in headers from `comfyui_auth` through `outbound.request`, which follows same scheme, host and port redirects only. The client id is `formvis-<16 hex>` per engine start.
- **Errors are sentences with a code.** Failures answer `{detail: {message, code, detail?}}` with codes `not_installed`, `not_ready`, `comfyui_too_old` and `unreachable`; a 404 or 405 with no pack error body means the pack is not installed. Status calls time out at 3 s; uploads and downloads have long limits.
- **Progress.** A websocket follower per address, in a daemon thread, keeps the latest `formbridge.progress` and `formbridge.preview` per job in memory, reconnects after 2 s and exits after 10 minutes idle; polling `GET /jobs/{id}` is the fallback, so a stopped websocket still finishes the job.
- **Files.** Results are cached once in `data_dir()/formbridge/<file_id>.<ext>`, the id accepted only as `f_` and 32 hex digits, so a request cannot name another path. The upload kind follows the extension and the count. `/workflows` fetches readiness 6 at a time, 3 s each, and a failure means `ready: false`.
- **Routes** under `/api/comfyui/bridge` all take `target` and call `window_key.require` as the other ComfyUI reads do; writes pass the window key middleware. Mounted in the same `noComfy` block as the comfyui router.
- **MCP.** `comfy_bridge_status` and `comfy_bridge_workflows` are read-only and headless and take no address: they ask `formbridge.last_target()`, the ComfyUI the window last used (default 127.0.0.1:8188), so the saved sign-in never goes to an address an agent chose, and they are off under `--no-comfy`. `comfy_bridge_run` forwards to the window command `bridge-run` with `start: true`, so document and selection access, `_window_only` and the risk checks apply; `_risk` gives it its own approval sentence, since the generic one talks about paths and nothing here writes a file. `_run` catches `HTTPException` from `outbound.base`. `declaration_faults()` stays empty. The tool total is 143 (132 in `TOOLS`).
- **Keyframes and sequences (video round).** A keyframes slot is the list of frame numbers in the slots JSON plus one file part per keyframe named after the slot; the engine uploads each as a still and sends the contract's `[{frame, input}]`, refusing frame numbers that are not multiples of 8 or a count that does not match, as `bad_slot`. Slot kinds come from the pack's own workflow entry. A video slot with more than one file is sent as a sequence.
- **Streaming.** Uploads to the pack and downloads from it stream from disk in 1 MB chunks, through `data_dir()/formbridge/send/<hex>/`, removed afterwards, so a long movie is never joined in memory. The websocket follower has no hour limit and stops 10 minutes after the last poll.
- Video verified: selftest and selftest.matte end to end through `/api/comfyui/bridge/run` (3 frames; inverted frames and a 16-bit matte served); fluid keyframe refusals; `[0, 8]` accepted and then `not_ready` for lack of models. Not run: a video task with real models.
- Verified: the engine's `--selfcheck` passed; the routes were called against the live ComfyUI 0.46.0 with no pack (not installed, 403 without the window key, 400 on bad slots, 502 unreachable, 422 on an ftp address). Not run against a ComfyUI with the pack; `agents sync` and `counts --check` are left to the integrator. No tests were added this round, by the owner's decision.

## Hardening of the ComfyUI reads, the agent seal, the agent file writes, the library move and the Windows starter · _v2.8.5 (routers/comfyui.py status, last_graph, upscale_models_route, job, image; core/seal.py SEALED, EARLIER, VERSION, check, sign; services/agents.py _load; routers/mcp.py _convert, _run; routers/projects.py _free_beside, set_folder; services/agent_lookup.py shim_target, cmd_safe, start_argv, VERSION; setup/agents.py LOOKUP_HASHES)

- Kind: fix · logged 2026-11-29.
- **ComfyUI.** The GET routes that reach a ComfyUI server (`/status`, `/graph`, `/upscale-models`, `/job/{job}`, `/image`) attach the sign-in saved in Preferences > Plugins, and GETs pass `WindowKeyGuard`. Each now calls `window_key.require(request)`; the window already sends the key on every request. `upscale_models(target)` stays a plain function for `/upscale`, and the route is `upscale_models_route`.
- **Seal.** `SEALED` is `("policies", "allowed", "limits", "blocked")`. `check` returns `broken` for a seal that is there and does not match, whatever the values; before, it returned `unsealed` unless `allowed` or a policy was loosened, so a change to Blocked or to the folder limits stood with no note. A file sealed over the earlier three fields (`EARLIER`) reads as `earlier`, and `_load` saves it again so it carries the new seal.
- **Agent file writes.** `convert_file`, `export_image`, `save_project`, `export_mask`, `export_layer` and `timeline_render` wrote with `path.write_bytes(blob)` (and `dst.write_bytes(blob)`), which empties the file first. They now use `projects._write_atomic`, as the window's saves in `io.py` do.
- **Library move.** `set_folder` with `move` tried `name` and then `name (moved)`, and `shutil.copy2` replaced a `name (moved)` already there. Removed, quoted: `dst = new / src.name` / `if dst.exists():` / `dst = new / f"{src.stem} (moved){src.suffix}"`. `_free_beside` goes on to `(moved 2)` and on.
- **Windows starter (finder 1.0.2).** `start_argv` put `cmd.exe /c` in front of every .cmd or .bat. Removed, quoted: `return [env.get("COMSPEC") or "cmd.exe", "/c", *words] if words[0].lower().endswith((".cmd", ".bat")) else words`. Now `shim_target` reads an npm shim and returns its node script with `node.exe` beside it (or `node` on PATH), or its .exe, and that is started directly. Otherwise `cmd_safe` refuses a word with a control character or `%`, and a line where one of `& | < > ^ ( )` is outside quotes in any of the ways cmd.exe may read it (as given, with its first and last quote taken off, and the arguments alone as a batch file's `%*` reads them). `CommandLineRefused` is an `OSError`, so the routes answer with their "could not start" message.
- **Shim shape.** `shim_target` takes only the npm shapes: a `%*` line that is `"%_prog%"`, `node` or the shim's own `node.exe` in front of one script, or one .exe alone in front of `%*`, in a file that sets nothing but `dp0`, `_prog` and `PATHEXT`. A launcher that sets its own variables, or hands `%*` to a program with a script before it, goes through `cmd_safe` instead of being started as the first .exe it names.
- **Seal version.** `sign` writes `sealVersion` (`VERSION`, 2) and seals it with the rest. `check` reads a file as `earlier` only when it has no `sealVersion`; a file that carries one is checked against the current seal alone, so it cannot be read as the earlier format, and any other version, or a version with no seal, is `broken`. A mark that is not 64 lowercase hex characters is `broken` before any comparison, and digests are compared as bytes, so an odd value in the file cannot raise. `agents._load` treats a file it cannot read, parse or check (anything but a missing file) as a broken seal, and a broken seal now also sets Blocked: outside agents blocked, `allowed` false, every `allow` policy `ask`.
- **Missing seal and the earlier format.** A file with no seal mark is `unsealed` only while the keychain holds no seal key and no versioned file has been sealed; once either is true it is `broken`. Removed, quoted: `return "broken" if versioned or loosened(stored) else "unsealed"`. `loosened` also counts outside agents not blocked (`blocked` false or missing) and folder limits that are empty or that the loader would change (not 1 to 32 non-blank paths). `sign`, and `check` on a current versioned file, record that a versioned file was sealed in the same keychain item as the key (`agents-seal`, now the key in hex followed by `:v2`; an item without `:` is the earlier layout and gains the mark on the next seal), so the key and the record cannot be changed apart; from then on `check` returns `broken` for the earlier format. An item that is there but cannot be read as a key counts as no key and recorded, so stored choices read as broken and the next save writes a new key, rather than the seal turning off. A refused write of the record keeps it in memory with the key still in use. A file accepted in the earlier format keeps Blocked on and `allowed` false until it is sealed again, since that seal never covered `blocked`; its policies and limits stand. `agents._load` seals it again at once, so the person turns Blocked off in Preferences if they had it off.
- **Tests stay out of the home folder.** `tests/conftest.py` points HOME, USERPROFILE, LOCALAPPDATA, APPDATA and the XDG folders at a temporary folder when it is imported, before any test module, and removes it at the end; `localgen.paths.DATA_DIR` is read at import, so a fixture would have been too late, and the default data folder (agents.json, generated pictures, model folders) was written into the person's own. The ffmpeg tests' `fake_release` set only XDG_DATA_HOME, which macOS and Windows ignore, so a stub ffmpeg went into the shared `formcut-binaries` folder and onto PATH for the later video tests; it now points every folder `ff.folder()` reads inside tmp_path, restores PATH, and checks the real folder is unchanged. `test_select_object`'s shared model folder is beside pytest's temporary folders instead of `~/.cache`. `tests/test_stand_in_home.py` checks the stand-in.
- **Command interpreter words.** `cmd_safe` no longer reads quoting: whenever cmd.exe still starts a program, any word, the program's path included, with one of `& | < > ^ ( ) ! % "` or a control character is refused, quoted or not, with or without spaces, and the message says to pass long text through standard input or a file. A shim whose `node` turns out to be a .cmd or .bat is not started directly. The finder stays 1.0.2; `LOOKUP_HASHES` records its new hash.
- Seen: the engine tests for each part, here on macOS. Not run: Windows.

## The rpm carries the launcher and the library check, as the deb does · 2.8.2 (src-tauri/tauri.conf.json `bundle.linux.rpm`)

- Kind: fix · logged 2026-11-26 · asked after a Linux tester's FormVis, installed from its rpm, closed right after starting.
- **What was there.** `bundle.linux` had a `deb` section (the desktop entry from `packaging/linux/formvis-deb.desktop`, whose `Exec` is `formvis-launch`, plus `/usr/bin/formvis-launch` and `/usr/share/formvis/libcheck`) and an `appimage` section (the launcher), and no `rpm` section. The rpm therefore held `usr/bin/formvis` and Tauri's stock desktop entry (`Exec=formvis`): no launcher, no library check, so a missing library on an rpm system ended the program before any message.
- **The change.** An `rpm` section with the same `desktopTemplate` and the same two `files` as the deb. The template's name says deb; it holds nothing deb-specific and is used as it is. The deb's `recommends` are Debian package names and are not copied. formcompiler's `--config` for the rpm (`compression: none`) merges into this section.
- **Not the cause of the tester's report.** That was FormPortal's AppImage passing its own GTK settings to what it starts (fixed in FormPortal 0.73.1); the rpm's program runs on its own. This closes the gap found while looking.
- **Seen.** The section's keys are in `RpmConfig` of the Tauri CLI's `config.schema.json` (2.12.1, `additionalProperties: false`), and both sources exist. The deb's tree, which has the same two files at the same two paths, was run on Ubuntu 24.04: `formvis-launch` starts `formvis`. Not built here: no rpm was made with this section, so that the launcher arrives executable in the rpm is shown only by the release build.

## A tool that declares files must be one whose path a folder check covers, and a headless file tool must declare files · 2.8.1 (app/routers/mcp.py `_HEADLESS_FILES`, `declaration_faults`; tests/test_agent_approvals.py)

- Kind: fix · logged 2026-11-20 · the queued follow-up "the per-tool declaration check (read-only, approval-gated, folder-confined, document-only)".
- **What was there.** Batch 5 gave all 140 tools their own declaration and `declaration_faults` already failed on an impossible read-only, approval or document-only declaration. For files it knew only the window tools in `_FILES`: a declaration of `reads files` or `writes files` passed on any tool with a `path` property, even one whose path no folder check covers (`ui_menu_list`, whose path is a menu path), and the two headless file tools could declare `app` or `document` and pass (`file_info` reads its file in `_info`, `convert_file` in `_convert_paths`, both through `_path` and so `_confined`). Seen by setting each declaration in memory: `declaration_faults()` answered `[]` for all three.
- **The change.** `_HEADLESS_FILES` names the two headless tools that take a path and whether each only reads (`file_info` True, `convert_file` False), the same shape as `_FILES`' second field. `declaration_faults` reads both as one map: a tool in it that declares no files, or reads or writes otherwise than it declares, is named as before, and a tool that declares files and is in neither is named "declares files but no folder check covers its path". The gate's decisions are unchanged: `_refused`, `_risk` and `_FILES` are not touched, and `_HEADLESS_FILES` is read only by the check.
- **Seen.** Three new rows in `test_a_missing_or_impossible_declaration_is_named` (`file_info` declared `app`, `convert_file` declared `document`, `ui_menu_list` declared `reads files`) failed on the released 2.8.0 code (3 failed, 18 passed) and pass here (21 passed). In a scratch copy with `file_info` declared `reach="app"` in its `_tool` call, `test_every_tool_declares_what_it_is_and_nothing_impossible` failed with "file_info takes a file path but declares no files"; on this tree `declaration_faults()` is `[]` over 140 tools.

## The shell waits 90 seconds for the engine's address, and the Windows engine opens no console window · after 2.6.0, unreleased (src-tauri/src/engine_start.rs ADDRESS_WAIT; setup/freeze_backend; setup/freeze_backend.bat)

- Kind: change · logged 2026-11-20 · the owner's two decisions for every app of the family (D1 and D3 of the wave 7 brief).
- **D1.** `ADDRESS_WAIT` is 90 seconds, the family's standard; it was 300 because this app's Windows and Linux engine is a one-file build that unpacks about a gigabyte into a temporary folder before Python starts. Replaced, quoted exactly: `pub const ADDRESS_WAIT: Duration = Duration::from_secs(300);` and, in the test `a_wait_that_runs_out_says_how_long_and_for_what`, `contains("waited 300 seconds for its engine`. Nothing was measured here: no first start of a frozen engine on a slow disk was timed. If that unpacking takes longer than 90 seconds, the person sees the loading window, then the dialog "FormVis could not start: it waited 90 seconds for its engine to say which address it serves on and that did not happen.", with the engine's last lines and the log's path; the next start reuses nothing of the unpack, so it can fail the same way on the same machine.
- **D3.** `setup/freeze_backend` adds `--noconsole` on Windows unless `FORMVIS_ENGINE_WINDOWED=0`; `setup/freeze_backend.bat` the same. There was no switch before, so the default is the new one; macOS and Linux builds are unchanged. `formvis_engine.py` already replaces a missing stdin, stdout or stderr with the null device before anything prints (wave 4), so `--selfcheck` and the other printing modes do not fail with no console; their text is then not seen.
- **Seen.** `bash -n setup/freeze_backend` clean; the `.bat` line read against the `FORMVIS_FREEZE_ML` line above it, which has the same shape. `engine_start.rs` unit tests in the scratch crate: 5 passed. No Windows build has run with `--noconsole`.

## An engine that has ended but was not yet collected counts as gone where there is no /proc · after 2.6.0, unreleased (`app/core/startup.py` :: `finished`, `gone_by`)

- Kind: fix · logged 2026-11-20 · carried by hand from FormCut's fix for its 2.18.0 macOS job, with this app's names.
- **Why.** Ending a leftover engine waits until it is gone. `_alive_posix` asks `kill(pid, 0)`, which still answers for a process that has ended and whose parent has not collected it, and it tells such a process apart only by reading `/proc`, which macOS does not have. FormCut's macOS job saw the wait run out and the start refused with "could not stop an engine that was left running".
- **The change.** `finished(pid)` asks `ps -o stat= -p <pid>` where there is no `/proc` (never on Windows, never on Linux) and answers true for a state that starts with `Z`. `gone_by` stops waiting when the process is not alive or is finished. `alive` itself is unchanged, so the two second watch on the app starts no program.
- **Seen.** New test `test_an_engine_that_has_ended_but_is_not_yet_collected_counts_as_gone_where_there_is_no_proc`: a child `sleep 0` left uncollected, `PROC` pointed at a folder that does not exist. Before the change `gone_by(pid, 1.0)` answered False (the test failed on that line); after it, the test passes and `end` answers True. `tests/test_startup.py`: 14 passed. Not run on macOS.

## The engine's start and stop have their tests, and the shell's Windows module type-checks · after 2.5.0, unreleased (tests/test_startup.py new)

- Kind: test · logged 2026-11-19 · follows the two entries below, which say "not run" for these.
- `tests/test_startup.py` is FormTools's file with this app's names (`BACKEND` is worked out in the file, since this app's conftest has none): the lock rows with stand-in processes, the two ways of reading a start time, the engine serving with its three streams closed, the engine leaving when its stand-in app ends, and a frozen engine started alone, with a stand-in app beside it (exit 0, the app opened, no lock, no port) and with none (exit 4 and the sentence). So the started-alone branch has now run in this app.
- Seen: `tests/test_startup.py` and `tests/test_agent_programs.py` together, 20 passed.
- The whole suite then ran once: 506 passed, 9 skipped, 5 failed. Four are the ones that fail on this machine on `main` too (two video tests with no ffmpeg on the test path, two local-files tests under load). The fifth was this branch's: `tests/test_readme.py` said the README's Size line no longer matched (`Python: README says 24,000, the code has 24,842`, `Rust: README says 6,200, the code has 6,622`), because of `core/startup.py`, `engine_start.rs` and `win_job.rs`. The line now says 24,800 and 6,600; `setup/line_counts.py --check` passes.
- The scratch crate (outside the repository) has now run on the shell's two new files: `cargo check --target x86_64-pc-windows-msvc` finished with no error and no warning printed, which type-checks `win_job.rs` with `hold_pid` against windows-sys 0.61.2; `cargo test --lib` on Linux, the 5 unit tests of `engine_start.rs` passed. `main.rs` itself is still not compiled.

## The desktop shell says why the engine did not start before its last window closes, and holds the engine in a job on Windows · after 2.5.0, unreleased, NOT COMPILED (src-tauri/src/main.rs EngineStep, start_limit, engine_failed new, kill_backend, setup; src-tauri/src/engine_start.rs new; src-tauri/src/win_job.rs new; src-tauri/Cargo.toml)

- Kind: fix · logged 2026-11-19 · WINDOWS_APP_SPEC section 2; a tester saw FormVis close with no message on Windows while an engine from an earlier run was still there.
- The cause, read in the code: when the engine ended before it gave its address (exit code 2 from the lock, for one), the shell ran `close_splash(&handle)` first and showed its dialog second. The loading window was the last window, so closing it asked the app to exit, and the app went before or with the dialog. Removed: `close_splash(&handle); let _ = handle.dialog().message("The formvis engine failed to start. Please relaunch the app.").blocking_show(); kill_backend(&handle); handle.exit(1);`, and in the branch where the window could not be built, `close_splash(&handle);` alone, which closed the app with nothing said.
- `engine_failed` now builds the text (`engine_start::message`: the sentence for this failure, the engine's last lines without the window key, the log's path), shows it as an error dialog titled FormVis, and only after the dialog returns closes the loading window, stops the engine and exits 1. The window that fails to build goes the same way.
- The wait. The channel carries `Result<CommandEvent, Option<Wait>>`: an event, the output closing (`Err(None)`), or a limit running out (`Err(Some(wait))`). Every line goes to a `Tail`. `Terminated` gives the exit code (`Failure::Stopped(code)`), and the loop then reads for one more second or until the output closes, so the engine's last line is not lost if it arrives after the exit. The wait for the address had no limit and now has 300 seconds (FormTools has 60; this engine's one-file build unpacks about a gigabyte before it starts); the wait for the key keeps its 10.
- The start. Removed: `.expect("the formvis engine sidecar is missing; bundle its binary")` and `.expect("the formvis engine failed to spawn")`, each a panic with no window. A start that fails is now `Failure::Missing` or `Failure::NotStarted(reason)` and goes to `engine_failed` on its own thread (the dialog must not block the main thread).
- Windows: the engine is started through tauri-plugin-shell here, which gives no `std::process::Child`, so `win_job.rs` is FormTools's file unchanged plus one function, `hold_pid(pid)`, which opens the process (`PROCESS_SET_QUOTA | PROCESS_TERMINATE`) and puts it in the job; the start was not moved to `std::process::Command`. `hold` is kept and unused, which is a warning. `kill_backend` ends the job before the kill. `Cargo.toml` adds the four features to the `windows-sys` 0.61 this crate already depends on, so `Cargo.lock` does not change.
- `engine_start.rs` is FormTools's file with this app's names and limits, `EXIT_STEP` left out (the plugin gives the exit code), and `data_folder` rewritten to mirror `backend/app/core/config.py` `data_dir`: `--user-data-dir` or `FORMVIS_DATA_DIR`, then `FormvisData` beside the engine when `--portable`, `FORMVIS_PORTABLE=1` or a `portable` or `portable.txt` file is there, then `~/Formvis` where it or the folder of the former name exists, then the platform's folder.
- Not run, any of it: the shell cannot be compiled on this machine, and the scratch crate that type-checks `win_job.rs` for Windows and runs `engine_start.rs`'s unit tests did not get its turn in the shared lane before the session's stop time. `main.rs` was read against FormTools's and against tauri-plugin-shell's source (`TerminatedPayload.code`, `CommandChild::pid`), not built. The first compile is the owner's build. No test was written.

## An Antigravity tab whose MCP file is not valid JSON is refused with a sentence · after 2.5.0, unreleased (services/agent_programs.py _servers)

- Kind: fix · logged 2026-11-19 · WAVE5 item 2, the one part that applies here.
- `_servers` read the tab folder's `.agents/mcp_config.json` with `json.loads` outside any handler (before: `data = json.loads(path.read_text(encoding="utf-8") or "{}") if path.exists() else {}`), so a file that is not valid JSON, or not UTF-8, raised `ValueError` and the window got a bare 500. The read is now inside `try`, a `ValueError` counts as "not a file formvis can read", and the same `OSError` sentence as for a file of the wrong shape is raised: "[path] is not an MCP servers file formvis can read, so it was left alone". The file is not touched.
- Seen: `_servers` called on a file holding `not json {` raises the `OSError` with that sentence (a direct call from `backend/`). Not run: the route itself and `tests/test_agent_programs.py` (the shared test lane was held until the session's stop time), so no test was added.

## The engine starts with no output streams, replaces an engine left without its app, and leaves when its app is gone, on Windows too · after 2.5.0, unreleased (formvis_engine.py stream guard, watch_parent, main, serve new; core/startup.py new; core/runtime.py AlreadyRunning, start_logging, _alive, claim)

- Kind: fix · logged 2026-11-19 · WINDOWS_APP_SPEC sections 0 and 1; a tester saw FormVis close silently on Windows while an engine from an earlier run was still there.
- Seen first, the released entry (2.5.0) from `backend/` with its output closed (`>&-`, `>&- 2>&-`, `<&- >&- 2>&-`): exit 1 in all three, `ValueError: Unable to configure formatter 'default'` from uvicorn's log setup, no log file. A window program on Windows has no streams, so this is what a windowed engine would do there.
- The entry now replaces a missing `sys.stdin`, `sys.stdout` and `sys.stderr` with the null device before anything of the app is imported. Seen after: all three forms serve `/api/health`; descriptors 0, 1 and 2 are `/dev/null`; with standard error absent, `Logs/formvis-engine-errors.log` holds what would have gone there (`startup.keep_errors`).
- `core/startup.py` is FormTools's file, copied unchanged except the names at its top (`APP`, `NAMES`, `SHELL_ENV`, `ALONE_ENV`, `ERRORS_NAME`). `PLACES` covers this app's layouts: the one-file engine beside the app, `engine/` beside the app, and `Contents/Resources/engine` with the app in `Contents/MacOS`.
- The lock. `runtime.claim` now goes through `startup.claim` and records `born`, `shell` and `shellBorn` beside `pid` and `started`. Removed from `runtime.py`: `class AlreadyRunning(RuntimeError): pass` (now `startup.Busy` under the same name); the body of `_alive`, which on Windows was `handle = ctypes.windll.kernel32.OpenProcess(0x1000, False, pid)`, close, `return bool(handle)` (a finished process counts as alive while anything holds a handle to it) and elsewhere `os.kill(pid, 0)` plus the zombie test in `/proc`; and the body of `claim`: read `pid` from the lock, `if held and held != os.getpid() and _alive(held): raise AlreadyRunning(f"formvis is already running on {data} (engine process {held}).")`, then `lock.write_text(json.dumps({"pid": os.getpid(), "started": int(STARTED)}))`. That rule obeyed any live process with the recorded id for ever, which is how a leftover engine kept the next start out.
- What a new engine does now: an engine whose app is alive is obeyed (same sentence, exit code 2, and the sentence is in the log); an engine whose recorded app is gone is ended (SIGTERM, five seconds, SIGKILL; on Windows `taskkill /T /F`) and replaced; a lock written by 2.5.0 or older (it has `started` and no `shell`) is replaced by an engine that has an app and obeyed by one that has none; a damaged lock, or one naming a process that is not the engine, is replaced and that process is left alone.
- The watch. `watch_parent` (kept name, now takes the data folder) watches the process in `FORMVIS_SHELL_PID` through `startup.watch`, on Windows too (before: `if os.name != "posix": return`, and its own loop of `os.kill(pid, 0)` every two seconds); with no such variable it watches its parent on POSIX as before and nothing on Windows as before. On leaving it gives up the lock and the port file, removes the unpacked `_MEI` folder on POSIX as before, and exits 0.
- A frozen engine started with no app (no `FORMVIS_SHELL_PID`, and `FORMVIS_NO_SHELL` not 1) opens the app beside it and exits 0, or says "formvis-engine is a part of FormVis and serves nothing on its own. Open FormVis instead." and exits 4. No lock, no port. `mcp`, `agents` and `--selfcheck` are decided before this and are unchanged, so the build's self-check of the frozen engine is untouched.
- The log starts before the lock is asked for (`serve` calls `runtime.start_logging` first; a data folder that cannot be made is one sentence and exit code 5). The web app's own call at startup finds the handler for the same file and keeps it, putting it back on the server's loggers, which uvicorn's log setup clears. An error that ends the engine is written to the log before it is raised.
- Seen on Linux with real engines and `sleep 300` stand-ins for the app (scratch script, not kept): a second engine exits 2 with the sentence while the first one's app lives, and the first keeps serving; the first exits 0 about 1.1 s after its app ends, lock and port file gone; an engine stopped with `kill -STOP` whose app was ended is replaced after the five seconds (its exit 137, the log says "an engine left running without its app was stopped"); the 2.5.0 engine holding the lock is obeyed by a new engine with no app (exit 2) and ended and replaced by one with an app (its exit 143).
- Not run: the started-alone branch in this app (the machine's shared test lane was held by other work until the session's stop time); the tests FormTools has for all of this, copied with this app's names, were not run for the same reason and are therefore not in this commit; the whole suite. Nothing on Windows or macOS: `_kernel`, `_open_windows`, `_alive_windows`, `_created_windows`, `_end_windows` and the handle branch of `watch` have never run. The line "Application startup complete." is in the log twice; it was before this change (the handler sits on `uvicorn` and `uvicorn.error`).

## The finder is 1.0.1: a hint line from `env` is not taken as a program's error · 2.5.0 (app/services/agent_lookup.py VERSION, _last_line; setup/agents.py LOOKUP_HASHES)

- Kind: fix · logged 2026-11-19 · found by the pull request's own test run for 2.5.0.
- A program that is found and does not start is reported with the last line it printed. On the test runner's system, `env` prints two lines for a script whose interpreter is missing: `env: '[name]': No such file or directory`, then `env: use -[v]S to pass options in shebang lines`. The second was taken, so the sentence named a hint and not the missing interpreter, and `test_a_program_that_is_there_but_does_not_start_says_so_with_its_error_line` failed there (it passed where `env` prints one line).
- `_last_line` now leaves out a line holding `use -[v]S to pass options` (before: `if line.strip()` alone). The file changed, so it is version 1.0.1, and `LOOKUP_HASHES` records `62667f9b68b7d101e1896ce617240424e33b7e498c560bc79d45f0ab26c77d51` beside the 1.0.0 hash.
- Seen: `_last_line` given the two lines the runner printed returns the first; the test file and the hash tests pass here. Not run: the runner's own system.

## agents install adds formvis to Antigravity · after 2.4.0, unreleased (setup/agents.py module text, _ours, install_antigravity, main; tests/test_agents_setup.py)

- Kind: feature · logged 2026-11-19 · ANTIGRAVITY_SPEC "MCP servers"; DOCK_MODULE_2_2_BRIEF item 4.
- `./formvis agents install` takes `antigravity` and includes it when no client is named (before: `["claude", "codex", "cursor"]` in both places of `main`). It writes `{"command": "[this folder]/formvis", "args": ["mcp"]}` under `mcpServers.formvis` in `~/.gemini/config/mcp_config.json`, the file Google documents for the IDE and the CLI. Everything else in the file is kept; the file is backed up, then replaced whole through a part file; a second run changes nothing and says "already".
- Its own entry is one whose `args` are `["mcp"]` and whose command is a file named like the launcher: such an entry at another path is brought up to date. Any other server named formvis is left alone and reported. A file that is not a JSON object with an object under `mcpServers` is left alone and reported. When only `~/.gemini/antigravity-cli/mcp_config.json` (the path guides for earlier versions name) exists, the documented file is still the one written, and the result says the older file was seen and left alone.
- No skill is copied for Antigravity: nothing read says where it looks for skills.
- Seen first with a made-up home: dry run, first run, second run, an own entry at another path, a foreign entry (file hash unchanged), only the older file, a file that is not JSON. Tests added after: two in `tests/test_agents_setup.py`. Not run: a real agy reading the file.

## An Antigravity tab: agy in its own folder, with the tab's entry in that folder's MCP file while the tab is open · after 2.4.0, unreleased (services/agent_programs.py TABS, TAB_ENTRY, TAB_HEADER, tab_folder, _mcp_file, _servers, _replace, write_tab_entry, remove_tab_entry, open_terminal; routers/terminal.py AgentBody; setup/agents.py DOCK; agents/manifest.json; tests/test_agent_programs.py)

- Kind: feature · logged 2026-11-19 · ANTIGRAVITY_SPEC "A tab in the terminal panel"; DOCK_MODULE_2_2_BRIEF item 3.
- `POST /api/terminal/agent` takes kind `antigravity` (before: `Literal["codex", "cursor"]`, and `TABS = ("codex", "cursor")`). The program is found and started exactly as Codex and Cursor are: `claude_code.usable`, `agent_lookup.start_argv([path])`, `claude_code.terminal_env` with the tab's token and `FORMVIS_MCP_URL`.
- Antigravity reads MCP servers from a file, not from its environment, so the tab also gets the entry `formvis_tab` in `[working folder]/.agents/mcp_config.json`: `{"serverUrl": "http://127.0.0.1:[port]/mcp", "headers": {"x-formvis-inapp": "[the tab's token]"}}`. Decision, stated: formvis gives its Codex and Cursor tabs the open picture's folder and writes no file for them, so neither branch of the spec fits as written. The Antigravity tab gets a working folder of formvis's own, `[data folder]/agent-tabs/antigravity`, so a token is never written into a folder of the person's pictures (which may be shared or synced). The cost: agy does not start in the picture's folder; it reaches the picture through formvis's tools.
- The file is read, the one entry is set, and the file is replaced whole through a part file made with mode 0600; every other entry and key is kept. A file that is not a JSON object with an object under `mcpServers` is left alone and the tab is refused with a sentence that names it. When the tab closes its token is revoked and the entry is taken out, only if it still carries this tab's token (a second Antigravity tab in the same folder replaces the entry with its own; closing the first then leaves it).
- Blocked, Ask and Allowed are untouched: the tab's token is an in-app token like a Codex tab's, checked in `routers/mcp.py` where it always was.
- Seen first, engine on port 4721 with a made-up home, a stand-in shell and a stand-in agy first on PATH (the real program was never started), in the window on port 4720: the tab opened and showed the stand-in's banner with its working folder; the file, seeded with another server and another key, held both and `formvis_tab` while the tab was open, mode 0600; a call with the tab's token reached the tool with no question; after the cross on the tab the file held exactly what it was seeded with, and a call with the dead token was refused as an outside agent's. Tests added after: two in `tests/test_agent_programs.py`. `./formvis agents sync` regenerated `agents/manifest.json` (the dock's tabs gain `antigravity`).
- Not run: a real agy, so whether it reads `headers` from this file as the documentation says, and whether it wants its workspace trusted first, is unknown. Windows.

## agents sync holds the shared finder to the hash recorded for its version, and agents install finds claude through it · after 2.4.0, unreleased (setup/agents.py LOOKUP, LOOKUP_HASHES, lookup_problems, lookup, sync, install_claude; tests/test_dock_manifest.py; tests/test_agents_setup.py run)

- Kind: feat · logged 2026-11-19 · the same idea as the dock folder's MANIFEST.json.
- `LOOKUP_HASHES` in setup/agents.py, beside `DOCK_VERSION`, is the family's record: version of `agent_lookup.py` to the SHA-256 of its bytes (`1.0.0`: `252ea9bb9419d4990f174f91914f09800497bc69e98f849f5643bbf4217cc3f3`). `lookup_problems` reads `VERSION` from the file and compares; `./formvis agents sync` and `sync --check` both print the problem and exit 1, naming the file: "backend/app/services/agent_lookup.py: does not match the hash recorded for version 1.0.0 (the shared finder changes only as a whole new version)", or "missing". Unlike the dock's manifest, sync never rewrites the record: a new version of the finder is a new line in `LOOKUP_HASHES`, written by hand in the app that makes it and copied with the file.
- The hash is not in `frontend/src/dock/MANIFEST.json` because that file belongs to the shared dock module and lists the dock's own files; the finder is a backend file with its own version.
- `install_claude` (`./formvis agents install`, the command that connects Claude Code to formvis) found the program with `shutil.which("claude")`. It now loads the finder from its file (`lookup`; the finder imports nothing from the app, so the script still needs no engine), honours `FORMVIS_CLAUDE_BIN`, and runs `claude mcp get / remove / add` through the finder's start and child environment. When Claude Code is missing or does not start it prints the finder's sentence and then the `claude mcp add` line to run later. Removed line, in full: `    claude = shutil.which("claude")`; the three `subprocess.run([claude, "mcp", ...])` calls became `finder.run([...], env, 60)`.
- Seen: on a copy outside the tree, untouched `[]`, one newline added to the finder the message above, file removed "missing"; `sync --check` in the tree exits 0 "in step". `agents install --dry-run claude` with a made-up home and nothing anywhere printed "Claude Code was not found. Looked in: ..."; with a stand-in `claude` given by `FORMVIS_CLAUDE_BIN` the stand-in recorded `--version`, `mcp get formvis`, `mcp add --scope user formvis -- [launcher] mcp`; with the stand-in in the made-up home's `~/.local/bin` and PATH without it, the dry run recorded `--version` and `mcp get formvis`. The real claude was never started.
- Tests added after: three in `tests/test_dock_manifest.py` (the finder matches its recorded hash, the check names it when edited or missing, it imports only the standard library). `tests/test_agents_setup.py` changed: its install test now gives a stand-in `claude` through `FORMVIS_CLAUDE_BIN` and checks the calls it received, because with the finder a claude of the developer's computer could otherwise be found in a known folder and started by the test; "no claude command here" is covered by `tests/test_agent_lookup.py`.

## Every agent surface finds and starts its program through the one finder · after 2.4.0, unreleased (services/claude_code.py OVERRIDES, SHELL_WAIT, CHECK_WAIT, OTHERWISE, child_env, setting, located, usable, said, cli, _signed_in, info, start, program, terminal_env, terminal_argv, open_terminal; services/agent_programs.py PROGRAMS, TABS, find, status, open_terminal; routers/claude_code.py window_status; tests/conftest.py stand_in, dock_start; tests/test_agent_lookup.py; tests/test_agent_programs.py)

- Kind: fix · logged 2026-11-19 · AGENT_PATH_SWEEP sections 4, 5 and 7 (the formvis row).
- What was wrong: started from the Dock, formvis found Claude Code only in eight fixed places and Codex and Cursor only where a login file (not `.zshrc`) put them on PATH; Chat started `claude` with the engine's short PATH, so a `#!/usr/bin/env node` script was found and then failed with "env: node: No such file or directory"; the version and sign-in checks ran the same way; a program that did not start was still reported installed with no version; the message never said where formvis had looked.
- Now: `claude_code.located(kind, fresh)` is the one call (`agent_lookup.find` then `agent_lookup.check`, with formvis's override variables `FORMVIS_CLAUDE_BIN`, `FORMVIS_CODEX_BIN`, `FORMVIS_CURSOR_BIN`, `FORMVIS_ANTIGRAVITY_BIN`, 10 s for the shell and 15 s for a check). `cli`, `program`, `info`, `agent_programs.find` and `status` keep their names and call it. `child_env(path)` and `terminal_env(token, path, extra)` are `agent_lookup.child_env` with the repository folder directly after the program's own folder; `terminal_argv`, Chat's `start`, the Codex and Cursor tabs, `--version` and `auth status` all start through `agent_lookup.start_argv` / `run`.
- The status answers (`/api/agent/claude/status`, `/api/claude-code/status` and its `agents`) gain `finding` (runs, broken, missing; first written here as `state`, renamed in the next commit because the Chat status route already answers the Chat agent's own `state`), `how` (setting, override, path, folder, shell), `looked` (list), `error` and `said` (the sentence). `installed` is true only when the program answered `--version` with exit code 0; before, any exit code counted. `agents` gains `antigravity` (`agy`); `TABS` keeps the tab route to codex and cursor, so no Antigravity tab exists yet. `agent_programs.status(fresh)` takes the route's `fresh`.
- A tab or Chat for a program that is missing or does not start answers 404 (tab) or 409 (Chat) with the sentence, after one fresh look. Codex and Cursor tabs now get the same environment as a Claude Code tab, so `CLAUDE*` variables other than the four kept ones no longer reach them.
- Removed, in full: `CANDIDATES = (".claude/local/claude", ".local/bin/claude", ".npm-global/bin/claude", ".bun/bin/claude", ".volta/bin/claude")`, `SYSTEM_PATHS = ("/opt/homebrew/bin/claude", "/usr/local/bin/claude", "/usr/bin/claude")`, `_from_login_shell` (`subprocess.run(terminal.login_shell() + ["-c", "command -v claude"], capture_output=True, text=True, timeout=10, env=child_env(), stdin=subprocess.DEVNULL)`, last line taken when absolute), the old `cli` (`os.environ.get("FORMVIS_CLAUDE_BIN") or shutil.which("claude")`, then the two lists, then the login shell), the old `child_env` (`env["PATH"] = str(config.REPO_DIR) + os.pathsep + env.get("PATH", "")`), and in agent_programs.py `shutil.which(binary, path=terminal.base_env().get("PATH"))` followed by `terminal.login_shell() + ["-c", f"command -v {shlex.quote(binary)}"]`. `MISSING` stays as a constant nothing raises any more.
- Seen with the engine on port 4680, its own data folder, PATH exactly `/usr/bin:/bin:/usr/sbin:/sbin`, a made-up home and stand-in programs (never the real ones): the status route reported Claude Code (`~/.local/bin`, a node-style script with a stand-in `node` beside it), Codex (under `~/.nvm/versions/node/v22.3.0/bin`), Cursor (only on the stand-in shell's interactive PATH, how `shell`) and Antigravity (`~/.local/bin/agy`) as running with their versions; `POST /api/terminal/claude` and `/api/terminal/agent` (codex, cursor) opened tabs whose first PATH entry was the program's own folder and whose script ran through the stand-in `node`; Chat (`/api/agent/claude/start`, `send`, the stream socket) got the stand-in's answer the same way; with programs removed or broken the routes answered the sentences above.
- Tests added after that: `tests/test_agent_lookup.py` (18), the `dock_start` fixture in `tests/conftest.py`. `tests/test_agent_programs.py` changed for two reasons, both the approved change: its stand-ins now answer `--version` (they exited 1 on it, which is now "does not start"), and "nothing found" is made with the made-up home and stand-in shell (the old fixture replaced `terminal.login_shell`, which the finder does not use); the status test expects the third key `antigravity`. Backend suite before: 471 passed, 9 skipped, 2 failed (two video tests in test_legacy_bands_video.py, failing before this change); after: 489 passed, 9 skipped, the same 2 failed.

## One finder and one starter for the agent programs, as a file the family copies · after 2.4.0, unreleased (services/agent_lookup.py VERSION, PROGRAMS, Found, register, install, folders, candidates, shell_path, find, child_env, start_argv, run, check, sentence, answer)

- Kind: feat · logged 2026-11-19 · AGENT_PATH_SWEEP section 5, points 1 to 4 and 6; ANTIGRAVITY_SPEC "The program".
- Why: an app started from the Dock, the Finder, the Start menu or a desktop launcher gets the system's short PATH (`/usr/bin:/bin:/usr/sbin:/sbin` on macOS), so a PATH search reported programs installed by Homebrew, npm, a version manager or into the home folder as not installed. Each engine in the family had its own partial answer. This file is the one answer for the Python engines: standard library only, nothing imported from the app, copied unchanged.
- `PROGRAMS` is a table with four entries: `claude`, `codex`, `cursor` (`cursor-agent`, then `agent` only when its real path contains "cursor", so an unrelated program of that name is not taken) and `antigravity` (`agy`). `register` adds or replaces an entry without changing the file.
- `find` looks in the family's order and records each place that gave nothing: the person's setting, the app's override variables, the engine's PATH, the known folders (`folders`, `candidates`: formref's `places`, formPDF's `_managed`, the Claude folders, formweb's Windows names; for `agy` on Windows also one and two levels under `%LOCALAPPDATA%` in folders named like it), then `shell_path`: the PATH of the person's login, interactive shell printed between two markers with stdin closed, in its own session, with a timeout, falling back to login only; `/bin/zsh` on macOS when `SHELL` is unset; on Windows the user and system `Path` values in the registry. Asked once and kept; an empty answer is asked again after a minute.
- `child_env` is the one environment for every start: PATH is the program's own folder, the app's folders, the shell PATH, the known folders that exist, then the engine's PATH; `CLAUDE*` variables other than the four kept ones are left out; a frozen engine's `LD_LIBRARY_PATH` / `DYLD_LIBRARY_PATH` is put back (formwav's rule). `start_argv` starts through `$SHELL -l -c "exec ..."` on macOS and Linux and directly on Windows with the command interpreter in front of `.cmd` / `.bat` (formweb's rule). `check` runs `--version` that way and answers runs, or broken with the error line; with no path the state stays missing. `sentence` and `answer` build the message and the status fields from that record.
- Seen with stand-in programs under a made-up home, the engine PATH exactly `/usr/bin:/bin:/usr/sbin:/sbin` and a stand-in login shell: each of the four programs found under each of the 69 known places inside the home (the four real system folders were not populated) and answering `--version`; found through the shell's PATH when in none of them, from the interactive file and from the login file; found through the setting and through an override variable; a script whose interpreter is missing answered broken with `/usr/bin/env: 'node-that-is-not-here': No such file or directory`; a `#!/usr/bin/env node` script ran with the stand-in `node` beside it although a real node sits later on the PATH; nothing anywhere answered missing with the list of places. Not run: anything on Windows (registry, `.exe` / `.cmd` / `.bat`, `cmd.exe /c`; the `%LOCALAPPDATA%` search was only simulated on Linux with `platform="win32"`), anything on macOS, a fish shell, and the real programs.

## The Windows release build of 2.3.6 stopped at HEIC: the build step held the library it was replacing · 2.4.0 (setup/heif_decode.py main, _child_status, _verify; tests/test_heif_build_rules.py)

- Kind: fix (build) · logged 2026-11-19.
- What happened: on the Windows runner `setup/heif_decode.py` built libde265 and libheif, then asked pip to reinstall pillow-heif from source, and pip failed with "[WinError 5] Access is denied" on `_pillow_heif.cp312-win_amd64.pyd`. `main` had called `status()` first, which imports pillow-heif in the script's own process to see whether the wanted build is already there. Windows does not let a file be replaced while a running process has it loaded, so the script was holding the very file its own pip call had to replace. macOS and Linux allow it, which is why only Windows failed.
- Now: `main` asks a fresh Python (`_child_status`, the same `--status` call `_verify` already used after the build), so the script's process never loads pillow-heif. A status that cannot be read counts as "not built" and the build runs.
- Seen on Linux with the build itself stubbed: the released script has `pillow_heif` in `sys.modules` when the build starts; this one does not. The pip step on Windows itself was not run here.
- Removed line, in full: `    current = status()`.

## Always allow is one agent's standing yes, Blocked is kept by the engine and stops every agent, and a waiting question can be listed again · after 2.3.5, unreleased (services/agents.py _stored, _load, _save, state, set_blocked, blocked, standing, admit; routers/agents.py BlockedBody, block; routers/mcp.py _declined, _questions, _ask, _call, bridge_next, bridge_questions)

- Kind: feat · logged 2026-11-19 · DOCK_SPEC_2 section A rules 1 to 4.
- `agents.standing(name)` is true when the person set that client's policy to Allow all (`_policies[name] == "allow"`, sealed in agents.json; a broken seal already turns it back to ask). In `_call`, a client with a standing yes runs its call marked `once` while outside agents as a whole stay not allowed, so the shared dialog's "Always allow [agent]" (the window posts `/api/agents/policy` for the agent named in the request) covers that agent and no other. This widens what Allow all means for a client: before, it only skipped the approval of risky steps and the first-connection question was still asked while outside agents were not allowed. The client name is the one the agent gives when it connects, as for every per-client policy.
- A Deny now pauses that client for ten minutes (`_declined[client]`), not every agent: before, `_declined_until` was one clock, so denying one agent refused another whose question the person had never seen. `_declined_until` stays for the explicit turn-off (`bridge_stop`). A question nobody answered in 180 s now says so ("Nobody answered the question in the formvis window in time") and starts no pause; before, it was reported as "The person did not allow" with the ten-minute pause.
- Blocked is `blocked` in agents.json (sealed with the rest), set by `POST /api/agents/blocked` (window key required, as every write route) and read first in `admit`, so a blocked engine refuses every agent call at once: outside agents with no window open, and the window's own Claude Code tabs and Chat (the in-app token is not an exception). Before, Blocked was a flag in the window's own storage and did nothing once the window was closed.
- `_questions` holds each `__consent__` item while its caller waits; `GET /api/mcp/bridge/questions` (window key required) lists them with the seconds left. A page that reloads while a question shows asks for the list and shows it again (before: the new page showed nothing and the caller waited out the 180 s in silence, then every agent was paused for ten minutes); the window also reads the list to learn that a question is gone (caller hung up, time ran out) and closes its dialog unanswered. The question's arguments carry `wait: 180`.
- Verified by running the engine on 32001 with the dev window in headless Chrome and real `/mcp` calls: two agents at once, Always allow for the first ran it and left the second asking, Deny for the second paused only the second, a third still asked; a caller that hung up closed the dialog in under 4 s; Blocked refused outside and in-app calls at once, with the page closed and after an engine restart; reload with a question pending showed it again and Allow once ran the call. Tests added after: `tests/test_outside_agents.py` (four).

## The window can answer the outside-agent question with Allow once · after 2.3.5, unreleased (routers/mcp.py _caller, _ask, _call, _agent_call, bridge_next eligible)

- Kind: feat · logged 2026-11-19 · DOCK_SPEC section 3 (the shared dialog's three buttons).
- Before, the first-connection question had two answers: `{"allowed": false}` (refused, not asked again for ten minutes) and `{"allowed": true}` (`_allowed` set, the window then polls as allowed). There was no "this request only". Added, without changing the other two: `{"allowed": true, "once": true}` runs that one call and leaves `_allowed` as it was, so the next call asks again. `_ask` takes `once` and marks the queued item `"once": true`; `bridge_next` hands such an item to a window still polling with `allowed=0` (the same way it hands the window's own Claude Code calls). Removed text, quoted: `eligible = lambda it: allowed or it.get("name") == "__consent__" or it.get("inapp") is True   # not allowed: only the question and the window's own Claude Code go out` and `answer = await _ask("__consent__", {}, 180)`.
- The question now carries `{"tool": name, "client": <MCP client name>}` (the new `_caller` context variable, set in `_agent_call`), so the window can say who asked for what. No gate rule, policy or stored value changed meaning; the window key is still required to poll and to answer (`bridge/result` without it: 403).
- Verified by running the engine on 31201 with the dev window in headless Chrome and real `/mcp` calls: Allow once ran `list_commands` and the next call asked again; two calls at once were both asked and both ran; Deny and Escape refused as before. Test added after: `tests/test_mcp.py::test_allow_once_runs_that_call_and_the_next_call_asks_again`.

## agents sync writes the shared dock's MANIFEST.json and --check names a shared file edited in place · after 2.3.5, unreleased (setup/agents.py DOCK, DOCK_DIR, DOCK_MANIFEST, DOCK_VERSION, _dock_files, dock_manifest, dock_problems, generated, sync; frontend/src/dock/MANIFEST.json; agents/manifest.json)

- Kind: feat · logged 2026-11-19 · DOCK_SPEC sections 1 and 8.
- `frontend/src/dock/MANIFEST.json` is generated by `./formvis agents sync`: module `dock`, version `1.0.0-stage1` (`DOCK_VERSION`), and the SHA-256 of every other file in the folder. formvis is the module's source, so sync rewrites it here; `--check` reports it drifted and, through `dock_problems`, names each shared file whose bytes differ from the committed manifest. In the other apps the same check is what stops a local edit of the copied folder.
- `DOCK`, the one declared value in the agent manifest, now says positions bottom and right and tabs chat, shell, claude, codex, cursor and agent; the truth lives in `frontend/src/dock/dock.ts` (the kinds it mounts) and `frontend/src/dock-adapter.ts` (`tabs`).
- Verified: sync wrote both files; formadaptor's `scripts/manifest.py check` accepts agents/manifest.json; `--check` exits 0; on a copy outside the tree with one newline added to `dock/dock.ts`, `--check` exits 1, reports the manifest drifted and names `frontend/src/dock/dock.ts`. Tests added after: `tests/test_dock_manifest.py` (the files match, the check names an edited file, the folder imports only itself and `@xterm/*`).
 in a terminal tab, offered only when found · after 2.3.5, unreleased (services/agent_programs.py PROGRAMS, find, status, open_terminal; routers/terminal.py open_agent, AgentBody; routers/claude_code.py window_status; services/terminal.py restart)

- Kind: feat · logged 2026-11-19 · DOCK_SPEC 2 and 6; launch approach from formVFX `backend/app/agent/terminals.py` (AGENTS, find_agent, open_agent).
- `GET /api/claude-code/status` now also answers `agents`: for `codex` (program `codex`) and `cursor` (program `cursor-agent`), installed, path and the install line when missing. Found on the engine's PATH, else by `command -v` in the login shell, as `claude` is.
- `POST /api/terminal/agent` {kind, cols, rows} starts the found program in a PTY tab of that kind (404 when it is not found, 422 for any other kind). The tab gets its own in-app token from `agents.issue_inapp()` in the child's environment as `FORMVIS_INAPP_TOKEN`, with `FORMVIS_MCP_URL` beside it; the command line carries only the program's path; the token is revoked when the tab closes. The route is a write, so the window key guard refuses it without the key like every other write. `restart` now accepts the two kinds too.
- How each program uses the token to reach formvis's MCP server is its own configuration (Codex's `mcp_servers` entry, Cursor's `mcp.json` reading the environment); nothing is written into the person's configuration files here. Neither program is installed on this machine: verified with stand-in scripts of both names on PATH, and without them.
- Verified by running the engine on 31001: status without the stand-ins (both missing, with install lines) and with them (both found, paths); the route without the key 403, with it 200 (a Codex tab), kind `vim` 422; the stand-in's `/proc` environ held the token, its command line did not. Tests added after: `tests/test_agent_programs.py`.
 agents/manifest.json, what formvis offers agents · after 2.3.5, unreleased (setup/agents.py MANIFEST, APP, DOCK, manifest, generated; agents/manifest.json)

- Kind: feat · logged 2026-11-18.
- The family reads one file per app (formadaptor spec/agent-manifest.schema.json, docs/SPEC.md "The agent manifest") instead of hand-typed counts. `manifest()` builds it and `generated()` lists it, so `sync` writes it and `--check` names it when it drifts.
- From the source: `mcp.tools` is `mcp.TOOLS` in the order tools/list gives them; `read_only` the tools declared `read` (the readOnlyHint the server sends); `approval_gated` the tools declared with `asks` (the gate's own data: six file writers, ui_window quit and the three that run catalogue commands, which ask only when the command is marked risky); `transports` stdio when setup/mcp_stdio.py is there and http when the router serves `/mcp`; `skills` each folder of .claude/skills with a SKILL.md and the folders in its sub-skills; `extensions.host_api` is `formext_host.API`.
- Declared in the script: `APP` (formvis, the file name of its entry in formcompiler apps/) and `DOCK`. The dock's truth is frontend/src/ui/terminal-dock.ts: one band at the foot of the window (styles/terminal.css, `.ft-dock` under the stage, `bottom` only, no other position), the Chat tab first (`DockKind` chat), then a tab per engine terminal by `Tab.kind`: shell, claude, agent (Claude's commands, read only). Change DOCK when that file changes.
- Not counted as approval-gated: steps the window itself asks about (set_settings, an extension's first run, a fal model that costs money, the first edit when outside agents are not allowed); they are not in the gate's data.
- Checked by running: sync wrote the file (140 tools, 36 read-only, 10 approval-gated, stdio and http, 4 skills with 0, 13, 0 and 12 sub-skills, dock bottom with 4 tabs, host API 1); formadaptor `scripts/manifest.py check ... --app formvis` accepts it; `--check` exits 0; on a copy outside the tree with ailabel_info no longer read-only, `--check` exits 1 naming agents/manifest.json (and tools.md, tool-map.md); the engine from source on 28301 answered tools/list with the same 140 names in the same order and the same read-only set.
- Replaced, quoted exactly:

```py
    want = {SKILLS / "formvis-editing" / "references" / "tools.md": tools_reference(), SKILLS / "formvis-harness" / "references" / "tool-map.md": tool_map()}
```

```py
                            the command reference and command map from the window's command catalogue, the tool map),
```

## Each MCP tool declares what it is where it is defined, and the approval gate reads that · after 2.3.5, unreleased (routers/mcp.py _tool, DECLARED, REACHES, ASKS_IF, declaration_faults, _risk, _agent_call; routers/mcp_pack.py _tool, PACK_DECLARED; services/agents.py; setup/agents.py tool_problems, sync)

- Kind: refactor · logged 2026-11-18.
- Why: the gate ran on hand lists kept apart from the 140 definitions (`agents.RISKY_TOOLS`, `HEADLESS_TOOLS`), so a new tool missing from a list was treated as needing no approval. Each `_tool(...)` (both copies) now takes keyword-only `reach` (document, app, reads files, writes files: the open document; formvis itself; files at paths, which `_path` keeps inside the folders agents may use), `asks` (what the person approves, the words that were in RISKY_TOOLS), `asks_if` (empty: always; overwrite: only when replacing a file, convert_file; quit: ui_window; a risky command: run_command, run_commands, ui_menu_invoke) and `headless` (runs in the engine with no window: convert_file, file_info), beside the existing `read`. They go into `DECLARED` (mcp_pack's into `PACK_DECLARED`, merged after `TOOLS.extend`), never into the tools/list reply.
- `_risk` and `_agent_call` read `DECLARED`; RISKY_TOOLS and HEADLESS_TOOLS are gone. setup/mcp_stdio.py keeps `WRITES` and `MENUS` because it runs without the engine's packages; `tool_problems` checks them against the declarations (WRITES: writes files with no output_path; MENUS: a `path` that is not a file), and `CONTROL` against `CONTROL_METHODS`.
- `declaration_faults` names a tool with no declaration or no reach, read-only with asks, read-only and destructive, read-only that writes files, writes files without asks, an unknown asks_if or one with no asks, headless on the document, output_path not declared as writing, files without a path, and a `_FILES` tool whose reach disagrees with its read flag there. `sync` adds `tool_problems` to its problems, so `--check` exits 1.
- control_call is declared document: the gate judges it as the tool it names (it is swapped before the gate), so its own declaration only says it has no file path.
- Behaviour unchanged, checked by running: the gate's branches for all 140 tools (`_agent_call` under Ask with a window, a screenless window and none, overwrite false and true, a stand-in window answering commands as risky; `_refused`; stdio `outside_roots`) dumped before and after, byte-identical; and the engine from source on 28300 through `/mcp` with a stand-in window and person, 45 calls (get_document, set_layer, export_image, convert_file new and overwrite, file_info, under ask, allow and deny, with no window, a window and a screenless window), identical before and after. `--check` on a copy with delete_layer's reach removed, asks on file_info and none on export_layer names all three and exits 1; with save_project left out of WRITES, names it.
- Replaced, quoted exactly:

```py
from app.routers.mcp_pack import PACK_TOOLS, PACK_USE_WHEN
```

```py
def _tool(name: str, description: str, props: dict, required: list[str] | None = None, **hints: bool) -> dict:
    return {"name": name,
```

(the same two lines in mcp_pack.py), and on each of the 140 definitions the closing `..., read=True, idempotent=True),` or `...),` without the new keywords.

```py
    if name in agents.RISKY_TOOLS and (name != "convert_file" or args.get("overwrite") is True):   # a new file replaces nothing
        return f"{name} {agents.RISKY_TOOLS[name]} at {args.get('output_path') or args.get('path', 'a path')}, which Undo cannot restore"
    if name == "ui_window" and args.get("action") == "quit":
        return "ui_window quit closes formvis, which Undo cannot reverse"
```

```py
HEADLESS_TOOLS = {"convert_file", "file_info"}
```

```py
            if why and name in HEADLESS_TOOLS and not _live():
```

```py
RISKY_TOOLS = {"save_project": "overwrites a project file", "export_image": "overwrites a picture file", "export_mask": "overwrites a picture file", "export_layer": "overwrites a picture file", "timeline_render": "overwrites a video file", "convert_file": "writes a picture file"}
```

```py
    problems = skill_problems() + routing_problems()
```

## agents sync --check also checks each skill's routing table against its sub-skill folders · after 2.3.5, unreleased (setup/agents.py routing_problems, sync)

- Kind: feat · logged 2026-11-19.
- `routing_problems` reads, for every skill with a `sub-skills` folder, the table rows of SKILL.md whose last cell is one backticked name, and reports a name with no folder and a folder no row names. `sync` adds them to the upload-gate problems, so `--check` exits 1 on either. The tool declaration check (each tool exactly one of read-only, approval-gated, folder-confined write or document-only) is not done yet.
- Checked by running `sync --check` (in step: formvis-driving 13 rows and folders, formvis-harness 12) and `routing_problems` on a copy with one folder renamed (both directions reported).
- Replaced, quoted exactly:

```py
    problems = skill_problems()
```

## mcp --headless uses the session's engine and tells the client when the window could not start · after 2.3.5, unreleased (setup/mcp_stdio.py HEADLESS_FAILED, forward, start_headless)

- Kind: fix · logged 2026-11-19.
- headless.py finds the engine through `FORMVIS_URL` or `FORMVIS_PORT` (8190 by default), while the stdio session uses `FORMVIS_MCP_URL` or the packaged port file. Confirmed by running the old code with `FORMVIS_MCP_URL` on port 21040: it reported "not answering at http://127.0.0.1:8190". `start_headless` now sets `headless.ENGINE` to the session's own address before it checks or starts anything.
- A failure was said only on standard error, which MCP clients usually hide, and the session went on with no window. The reason is now kept in `HEADLESS_FAILED`, still printed on stderr, and every `tools/call` gets it back as a JSON-RPC error (-32000, "formvis mcp --headless: ..."); initialize, tools/list and the rest still answer, so the client connects and sees why. It holds for the whole session: a window opened later is not picked up until the client restarts the server.
- Checked by running `mcp_stdio.py --headless` against an engine on 21040 whose key was taken: the tool call came back as that error, and initialize answered.
- Replaced, quoted exactly:

```py
    """The engine started if need be, then a window with no screen when none is open; None when none was needed or it could not start (said on stderr)."""
    import headless as window_host
    try:
        urllib.request.urlopen(URL.rsplit("/mcp", 1)[0] + "/api/version", timeout=2).close()
    except (urllib.error.URLError, OSError):
        if not start_engine():
            print("[formvis mcp] --headless: the engine is not running and could not be started.", file=sys.stderr, flush=True)
            return None
    try:
        return window_host.ensure()
    except RuntimeError as exc:
        print(f"[formvis mcp] --headless: {exc}", file=sys.stderr, flush=True)
        return None
```

## The window with no screen follows the stored choice and refuses at once where it would ask · after 2.3.5, unreleased (services/agents.py set_outside_allowed, outside_allowed; routers/mcp.py _headless, _screenless, bridge_next, _call, _agent_call; setup/headless.py key_taken, host, ensure, release; frontend app.ts AgentBridge start)

- Kind: fix · logged 2026-11-19.
- `./formvis headless` wrote `agentsAllowed=true` into the fresh browser profile's prefs (`SEED`), so its window arrived with outside agents allowed whatever the person had chosen. The seed is gone. The choice now lives on the engine side: the window's keyed poll (`bridge_next`, `allowed=0|1`) stores it with `agents.set_outside_allowed` as `allowed` in agents.json (sealed with the rest), and `GET /api/agents` reports it. At boot the page reads it and uses it, writing it into its own prefs when they differ; with nothing stored yet (the first run after this update) the page's own pref stands and its first poll stores it. A fresh profile therefore inherits the person's choice.
- With nobody to answer: `bridge_next` notes whether the polling window is a headless browser (`HeadlessChrome` in its user agent). While such a window is the live one (`_screenless`), a call that would ask whether outside agents may edit is refused at once ("Outside agents are not allowed in formvis, and the formvis window running now has no screen to ask in..."), and a step that needs approval under the Ask policy (the six approval tools and risky commands) is refused at once instead of waiting 120 s. The approval list is unchanged; those steps still ask whenever a window with a screen is open.
- headless.py: `ensure` no longer needs the engine to report `allowed`, only a live window. It fails at once, in one line, when the engine's window key was already given to a window or the engine is the desktop app's (`key_taken`, from `GET /api/window/key`): run from source the key is given once per engine launch. `release` no longer posts `/api/mcp/bridge/stop` itself (that now needs the key); the page posts it before the browser closes.
- Checked by running the engine and the Vite dev server with the page in headless Chrome: not allowed, a call was refused in 0.0 s; the person allowed in the page and agents.json stored `allowed: true`; after an engine restart a fresh browser profile with no seed came up allowed and new_document ran; export_image was refused at once. tests/test_agent_approvals.py.
- Replaced, quoted exactly:

```py
SEED = ("try{const k='formvis.prefs',o=JSON.parse(localStorage.getItem(k)||'{}');"
        "if(o.agentsAllowed!==true){o.agentsAllowed=true;localStorage.setItem(k,JSON.stringify(o));}}catch(e){}")
            context.add_init_script(SEED)
    if now.get("live") and now.get("allowed"):
        if seen.get("live") and seen.get("allowed"):
    try:   # the engine counts a window live for 30 seconds after its last poll: tell it this one is gone
        urllib.request.urlopen(urllib.request.Request(ENGINE + "/api/mcp/bridge/stop", method="POST"), timeout=3).close()
    except (urllib.error.URLError, OSError):
        pass
```

```ts
  agents.setEnabled(loadPrefs().agentsAllowed);
```

## No answer and Stop are their own statuses, and the activity record is kept on disk · after 2.3.5, unreleased (services/agents.py approval, end, _record, ACTIVITY_FILE, ACTIVITY_MAX_BYTES, ACTIVITY_KEEP; frontend ui/panels/agent-connect.ts STATUS)

- Kind: fix · logged 2026-11-19.
- `approval` ended a step that timed out, was stopped and was declined all as `denied`; only the message differed. It now ends them as `timeout`, `stopped` and `denied`. The window's Agent Connect labels the two new ones "No answer in time" and "Stopped" (no style change). A step refused at once because no window is open to approve it stays `denied` (mcp.py `_no_window_to_approve`).
- The activity feed lived only in memory (deque of 200). `end` now appends every finished step (any status but running and waiting) as one JSON line to `agents-activity.jsonl` in the data folder beside agents.json: t, client, tool, command, summary, status, message. Past 1 MB (`ACTIVITY_MAX_BYTES`) the file becomes `.1`, the older `.2` and `.3`, and the oldest is dropped (`ACTIVITY_KEEP` 3). A write error is ignored, as `_save` does.
- Checked by running approval with no answer, Stop, Decline and Allow (timeout, stopped, denied, ok, each on disk) and 30 steps with a 600-byte cap (four files, none over the cap). tests/test_agent_approvals.py.
- Replaced, quoted exactly:

```py
    end(entry, "denied", message)
```

## export_mask and export_layer ask like export_image · after 2.3.5, unreleased (services/agents.py RISKY_TOOLS)

- Kind: fix · logged 2026-11-19.
- Both write a picture file at the agent's path (mcp.py writes them where it writes export_image's) and could replace an existing file with nobody asked, because they were on neither the approval list nor the read-only list. They are now in `RISKY_TOOLS` ("overwrites a picture file"), so `_risk` holds them for the person's approval under the Ask policy, as export_image is. setup/mcp_stdio.py already counted them as writes for `--root`.
- Checked by running `_agent_call` for export_layer with no window: it waited for approval and was refused when nobody answered. tests/test_agent_approvals.py.
- Replaced, quoted exactly:

```py
RISKY_TOOLS = {"save_project": "overwrites a project file", "export_image": "overwrites a picture file", "timeline_render": "overwrites a video file", "convert_file": "writes a picture file"}
```

## ffmpeg comes from formai-binaries first, formcut-binaries second · after 2.3.5, unreleased (app/ffmpeg_fetch.py SOURCES, sources, fetch; NOTICE.md)

- Kind: feat · logged 2026-11-19.
- The binaries repository is being renamed from `nodemode-dev/formcut-binaries` to `nodemode-dev/formai-binaries`. `SOURCES` holds both release addresses, the new one first; `sources()` returns the asset address under each, or only the one under `FORMCUT_FFMPEG_RELEASE` when that is set. `fetch()` tries each in turn and installs from the first whose archive matches the SHA-256 record in `ffmpeg_record.py` (unchanged); a download error or bytes that do not match move on to the next address, and when none matches it raises with every address's reason and installs nothing. The tag, the asset names, the shared install folder (`formcut-binaries/ffmpeg-<release>`) and the variable names are unchanged.
- Checked against a local server: the first address answering with bytes that do not match the record, the second matching (installed from the second); the first missing (404); both wrong (nothing installed); the override set (only it is tried). tests/test_ffmpeg_sources.py.
- Replaced, quoted exactly:

```py
SOURCE = "https://github.com/nodemode-dev/formcut-binaries/releases/download"
def source() -> str:
    base = os.environ.get("FORMCUT_FFMPEG_RELEASE") or f"{SOURCE}/ffmpeg-{RELEASE}"
    return f"{base.rstrip('/')}/ffmpeg-lgpl-{RELEASE}-{host_triple()}.tar.gz"
    with tempfile.TemporaryDirectory() as scratch:
        archive = Path(scratch) / "ffmpeg.tar.gz"
        _download(source(), archive)
        _install(archive, pins, folder())
    return prefer()
```

## The window key: only the person's window holds window rights · after 2.3.5, unreleased (core/window_key.py new; core/seal.py new; main.py; formvis_engine.py main; routers/agents.py read, stream; routers/claude_code.py stream; routers/terminal.py attach; routers/mcp.py bridge_next; services/agents.py _load, _save, state, issue_inapp, revoke_inapp, is_inapp; services/claude_code.py start, stop, terminal_env, open_terminal; services/terminal.py Session.on_close, close; setup/cli.py run_cmd, command_result; src-tauri/src/main.rs)

- Kind: fix · logged 2026-11-19.
- The key: `window_key.KEY`, `secrets.token_urlsafe(32)` made at import, kept in memory only, compared with `hmac.compare_digest`. Header `x-formvis-window-key`. A refusal is 403 with `{"detail": "Only the formvis window can do this"}`.
- One place: `WindowKeyGuard`, an ASGI middleware added before CORS (so CORS still wraps its answer), refuses every HTTP request whose method is not GET, HEAD or OPTIONS unless it carries the key or its path is in `OPEN`. `OPEN` is `/mcp` (outside agents; consent and approvals apply there), `/api/window/key` (the development bootstrap) and `/api/merge/panorama` and `/api/merge/hdr`, which `./formvis cli photomerge` and `hdr` (setup/cli_offline.py) call with no window: they take pictures and return one, and change no state and no file. LocalGuard (Host and Origin) is unchanged; the key is a layer on top.
- Reads that need the key too: `GET /api/agents` (it lists the pending approval ids) and `GET /api/mcp/bridge/next` (the window's poll: it takes queued requests and sets whether outside agents are allowed, so only a client with the key can say that).
- Sockets: `/api/agents/stream`, `/api/agent/claude/stream` and `/api/terminal/{sid}/stream` accept, then wait up to `SOCKET_WAIT` (5 s) for a first message `{"type": "key", "key": ...}`; without it the socket is closed with 4403 before anything is sent or read.
- How the window gets it. The desktop shell sets `FORMVIS_WINDOW_KEY_STDOUT=1`; `formvis_engine.main` then prints `formvis-window-key: <key>` once on standard output, flushed, after the app is imported and before uvicorn starts (so before the address line). The engine log (`runtime.start_logging`) is a logging handler that starts in the lifespan and never sees that print. In `src-tauri/src/main.rs` (tauri 2.11.6, whose `WebviewWindowBuilder::initialization_script` takes `impl Into<String>`, read in that crate's source) the sidecar's events are forwarded into a `tauri::async_runtime::channel`; the key is matched on stdout only (`formvis-window-key: ([A-Za-z0-9_-]{32,})`), the address on either stream as before, and the loop ends when both are seen, on `Terminated`, or 10 s after the address if no key came (a thread sends a sentinel), so it cannot wait forever. The init script sets `window.__FORMVIS_WINDOW_KEY` only when `location.origin` is `http://127.0.0.1:<port>`. Not compiled here (no WebKit libraries); rustfmt parses the file. Run from source the variable is unset, nothing is printed, and `POST /api/window/key` answers the key once per engine launch, then 409 (`GET /api/window/key` reports `claimed` and `secondClaim`); with the variable set it answers 404. From source the first local program to ask gets the key; that is the weaker mode by nature.
- The command line is an outside agent: `./formvis cli run` and the steps of `cli` scripts used `POST /api/commands/{id}`; they now call the MCP `run_command` tool on `/mcp`, which is the same `_agent_call` with the same `formvis-cli` name, so consent and the stored choice apply and it cannot change them.
- The in-app token: `agents.INAPP_TOKEN` (one per engine run) is gone. `agents.issue_inapp()` makes one token per Claude Code terminal tab and one per Chat run; it reaches that one child through its environment only (`FORMVIS_INAPP_TOKEN`; the MCP config on the command line names the variable, not the value), never a plain terminal tab. A tab's token is revoked by `Session.on_close` when the tab closes, the Chat's by `claude_code.stop`. Claude Code's program comes from `FORMVIS_CLAUDE_BIN` or the path only; no stored setting names it, so there is nothing to key.
- The seal: `core/seal.py` keeps a random 32-byte key in the system keychain (`keyring`, service `formvis`, account `agents-seal`, made on first save), and `agents._save` writes `seal`, HMAC-SHA256 over the canonical JSON of `policies`, `allowed` and `limits` in agents.json. Only the window-keyed routes save. On load, a wrong or missing seal while a policy is `allow` or `allowed` is true makes every `allow` policy `ask` and `allowed` false, and `state()` reports `sealBroken: true`; the next save from the window seals the file again. No keychain (import fails, the fail or null backend, any error): the stored values stand and `state()` reports `seal: "unavailable"`; `keyring` is imported inside a try for that reason. `keyring` was already a pinned dependency (requirements.txt, NOTICE.md).
- Measured: an OpenAPI sweep of the write operations with no key and no Origin gave 1 refused of 174 on 12de2af and 170 refused of 175 now; the 5 that answer are the open list.
- Checked: tests/test_window_key.py. The session `client` fixture now sends the key, because every test that writes stands in for the window; the new `bare` fixture has none. tests/test_f1_guard.py's own-socket test sends the key first; tests/test_mcp.py's window clients send it.
- Replaced, quoted exactly:

```py
INAPP_TOKEN = secrets.token_urlsafe(24)
    return bool(token) and hmac.compare_digest(token.encode(), INAPP_TOKEN.encode())
    return {k: v for k, v in terminal.base_env().items() if not k.startswith("CLAUDE") or k in KEEP_ENV} | {INAPP_VAR: agents.INAPP_TOKEN}
        return terminal.open_session(folder, cols, rows, title, terminal_argv(path, port, prompt, resume), terminal_env(), "claude").describe()
            out.write(json.dumps({"policies": _policies, "limits": _limits}))
    status, out = call("POST", "/api/commands/" + quoted, {"params": params})
```

## The Windows run of 2.3.5: .HIF by path, file_info's depth, convert_file with no window, the pillow-heif licence · after 2.3.5, unreleased (routers/io.py DISK_KINDS; routers/mcp.py _PICTURES, open_file and convert_file descriptions, _file_depth, HEADLESS_TOOLS, _no_window_to_approve, _agent_call; routers/system.py _LINK_IMAGE_SUFFIXES; licenses/python/pillow-heif/LICENSES_bundled.txt; src-tauri/src/main.rs pick_image_path)

- Kind: fix · logged 2026-11-17 · found by the owner's Windows run of the released 2.3.5.
- .HIF (Canon's HEIF) was refused by path ("formvis takes ... .heic, .heif ... here"). It is now in every list that takes .heic and .heif: the desktop panels' DISK_KINDS, the MCP open_file suffixes, the linked-file suffixes (which also lacked .heif) and the native linked-file picker (with upper-case spellings, for GTK's case-sensitive filters). The checks lower-case the suffix, so any spelling is taken.
- file_info said "depth 8" for a 16-bit TIFF because Pillow opens 16-bit RGB as mode RGB. `_file_depth` reads a TIFF's BitsPerSample, a PNG's IHDR bit depth and a HEIF's declared depth, and keeps the mode's depth otherwise.
- convert_file said it works with no window, but replacing a file (overwrite true) is a step Undo cannot reverse, so under the Ask policy it waited 120 s for an approval no window could show. A file_info or convert_file call that needs approval now fails at once when no window is live, saying to write a new output_path or open formvis; a new file still converts with no window. Making the replace headless was not chosen: it would skip the person's approval for overwriting a file.
- The deep-decode refusal is two messages (`imaging.HEIF_NO_DECODER`, `imaging.HEIF_EIGHT_BIT`; entry below).
- LICENSES_bundled.txt described the PyPI wheel (x265, MinGW runtime). It now describes what ships: pillow-heif from source against libheif 1.23.7 and libde265 1.1.3, decoders only, with the texts in licenses/native/, and that a FORMVIS_HEIF=0 build leaves all three out. setup/collect_licenses.py would copy the PyPI wheel's file back from a development venv; that is listed for the owner.
- Checked: tests/test_windows_review_fixes.py; they fail on the code before this commit.
- Replaced, quoted exactly:

```text
              ".webp", ".avif", ".gif", ".bmp", ".tif", ".tiff", ".heic", ".heif", ".qoi", ".tga", ".ico", ".pcx", ".xpm", ".pbm", ".pgm", ".ppm",
_PICTURES = {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".tif", ".tiff", ".heic", ".heif", ".bmp", ".qoi", ".tga", ".ico", ".pbm", ".pgm", ".ppm", ".pnm", ".pam", ".dng", ".cr2", ".cr3", ".nef", ".arw", ".raf", ".orf", ".rw2"}
                            alpha="A" in mode or "transparency" in im.info, depth=_depth_of(mode), pages=getattr(im, "n_frames", 1), profile=bool(im.info.get("icc_profile")))
    ".pam", ".heic", ".psd", ".dng", ".cr2", ".cr3", ".nef", ".arw", ".raf", ".orf", ".rw2", ".pef", ".srw",
        "png", "jpg", "jpeg", "webp", "gif", "avif", "tif", "tiff", "dpx", "qoi", "tga", "ico", "pgm", "ppm", "pam", "heic",
        "psd", "dng", "cr2", "cr3", "nef", "arw", "raf", "orf", "rw2", "pef", "srw",
```

and in the two tool descriptions "TIFF, HEIC, QOI" and "A file already at output_path is kept unless overwrite is true. Works with no window open."

## The review of fix/review-gaps: HEIF memory, the build's honesty, Core ML, and the selection defaults · after 2.3.5, unreleased (services/imaging.py heif_deep, HEIF_NO_DECODER, HEIF_EIGHT_BIT; services/contained.py heif_deep, _heif_worker, _cap_memory, heif_memory_limit; routers/io.py decode_deep; formvis_engine.py heic_problem, heic_check; setup/freeze_backend, setup/freeze_backend.bat; setup/heif_decode.py GPL_LIBRARY, HEIF_PLUGIN, is_wanted, windows_arch, generator_args, mac_arch_args, BUILD_TOOLS, pillow_heif_install_args; services/segment.py sam_providers, _sam_session, _onnx_sessions, _onnx_encode, _onnx_select; services/selection_models.py defaults, mark_unusable, set_preference; services/background.py _ml)

- Kind: fix · logged 2026-11-17 · the review of the branch up to 0a2c759d (H1 to H3, M1 to M3, M6, the low ones).
- H1: `heif_deep` checks the declared size with `_check` before any pixel is decoded, works in uint32 (the uint64 copy was 21 GB at 30k squared), raises DecodeError on an unreadable file and takes the page. The deep route runs it through `contained.heif_deep`, a spawned child with the EXR time limit and, on Linux, an address-space cap of about 40 bytes a pixel of the engine's own limit plus 1.5 GB (RLIMIT_AS is not enforced on macOS or Windows, where the size check is the guard). A crash, hang or refusal comes back as a message. `pages()` still reads HEIF headers in the engine; it decodes no pixels. libheif's own security limits are left at pillow-heif's defaults (not disabled).
- H2: the freeze scripts export FORMVIS_REQUIRE_HEIC=1 when they built HEIC, and `--selfcheck` then fails without a decoder, with decoders other than exactly libde265, or with any encoder beyond mask; both scripts now stop when the self-check fails (the .bat ignored its result). `-A` comes from `sysconfig.get_platform()` (win32 Win32, win-amd64 x64, win-arm64 ARM64) and only for a Visual Studio generator.
- M1: the GPL name check is `x26[45][^/\\'" ]*\.(so|dylib|dll|a|lib)` and any `libheif-*` plugin file is flagged too; `is_wanted` uses the same allowlist as the self-check. M2: pillow-heif's sdist is installed with `--require-hashes` against PyPI's SHA-256 and `--no-build-isolation`, after setuptools 80.9.0 and wheel 0.45.1 pinned by hash. M3: FORMVIS_PYI_ARCH=universal2 builds both architectures (`CMAKE_OSX_ARCHITECTURES`, `ARCHFLAGS`).
- H3: SAM 2.1, tiny and base-plus, never builds a Core ML session (`sam_providers`); both stalled at 0% CPU here (tiny: 347 of 692 nodes in 101 pieces). With Core ML left out, base-plus encoded and answered a click in 3.1 s. A click decodes with the model that encoded the picture.
- M6: recommended is the default only with 12 GB of memory or more; a BiRefNet that fails is logged once and marked unusable, so U2-Net runs until the engine restarts and the report says why. Low: the choice file must hold an object and is written through os.replace.
- Checked: tests/test_heif_safety.py, tests/test_heif_build_rules.py, tests/test_selection_models.py (new cases); tests/test_heif.py's damaged-file case now expects DecodeError instead of None.
- Replaced, quoted exactly:

```text
def decode_deep(file: UploadFile = File(...)) -> Response:
        deep = imaging.heif_deep(raw)
            raise HTTPException(status_code=415, detail="This HEIF holds 8 bits a channel, or no HEIF engine is installed.")
def heif_deep(data: bytes) -> tuple[np.ndarray, int] | None:
    except Exception:
    bits = int(heif.info.get("bit_depth") or 8)
    if bits <= 8 or heif.mode.split(";")[0] not in ("RGB", "RGBA", "L"):
    arr = np.asarray(heif)
    px = np.minimum(arr.astype(np.uint64) * 65535 // top, 65535).astype(np.uint16)
    if getattr(sys, "frozen", False) and info["heic"]["gpl"]:
    encoders = sorted((pillow_heif.libheif_info().get("encoders") or {}).keys())
  "$out/formvis-engine" --selfcheck
"$out" --selfcheck
"%ROOT%\src-tauri\binaries\formvis-engine-%TRIPLE%.exe" --selfcheck
GPL_LIBRARY = re.compile(r"(?:^|[\\/\s'\"(,])(?:lib)?(x265|x264)[-_.0-9a-f]*\.(?:so|dylib|dll|a|lib)\b", re.I)
            if GPL_LIBRARY.search(" " + f.name):
    return bool(s.get("installed") and s.get("decode_only") and s.get("version") == PILLOW_HEIF and s.get("libheif") == LIBHEIF
                and "libde265" in s.get("decoders", []))
        common += ["-A", "x64"] if platform.machine().lower() in ("amd64", "x86_64") else []
    subprocess.run([sys.executable, "-m", "pip", "install", "--force-reinstall", "--no-deps", "--no-cache-dir",
                    "--no-binary", "pillow-heif", f"pillow-heif=={PILLOW_HEIF}"], check=True, env=env)
        return sessions.get(f"sam2:{model}", lambda: (onnx_session(model_manager.model_file(folder + "vision_encoder.onnx")),
                                                      onnx_session(model_manager.model_file(folder + "prompt_encoder_mask_decoder.onnx"))))
        return (onnx_session(model_manager.model_file(folder + "vision_encoder.onnx")),
                onnx_session(model_manager.model_file(folder + "prompt_encoder_mask_decoder.onnx")))
DEFAULTS: dict[str, str] = {"subject": "recommended", "object": "recommended"}
    _file().write_text(json.dumps(prefs), encoding="utf-8")
    if preferences()[kind] == "recommended" and model_manager.ready(spec["recommended"]):
        return _birefnet(image)
```

## BiRefNet is the Swin-T file formlit uses, on the CPU only · after 2.3.5, unreleased (app/localgen/model_manager.py MODELS birefnet-swin-t, PINNED; app/services/background.py BIREFNET, BIREFNET_PROVIDERS, _birefnet_session; app/services/selection_models.py KINDS)

- Kind: change · logged 2026-11-17 · the owner's follow-up: the family shares one BiRefNet, formlit's.
- Now: `birefnet-general` (the full model, 973 MB) is replaced by `birefnet-swin-t`, BiRefNet general on the Swin-T backbone from the same v1 release (`BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx`, 224,005,088 bytes, SHA-256 5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333, checked against a real download), MIT. It runs on the CPU only (`BIREFNET_PROVIDERS`), as formlit runs it; the filter that dropped Core ML and kept DirectML and CUDA (`birefnet_providers`) is gone.
- Input and preprocessing: the file declares `input_image` float [1, 3, 1024, 1024] and `output_image` [1, 1, 1024, 1024]; `_matte` reads that shape, so it resizes to 1024 squared as formlit does, normalises with the ImageNet mean and deviation, and reads the output through a sigmoid when it holds logits. Formlit's normalisation and resampling were not compared here (its BiRefNet code is not on any of its GitHub branches).
- Measured on macOS arm64: a 640 by 480 picture in 9.4 s with a 3.07 GB peak, loading included; a 45 MP picture (8192 by 5504) in 8.5 s with a 4.29 GB peak (formlit measured 8.5 s and 5.9 GB at 45 MP). Inside a drawn subject 255, background 0.
- The full 973 MB model is left as a note for the owner (formlit found it no better on its test photo); it is not in `MODELS`.
- Replaced, quoted exactly: `    "birefnet-general": {`, `        "name": "BiRefNet general (ONNX)",`, `        "size": "973 MB",`, the file line `        "files": {"birefnet/BiRefNet-general-epoch_244.onnx": "https://github.com/ZhengPeng7/BiRefNet/releases/download/v1/BiRefNet-general-epoch_244.onnx"},`, its pin `    "birefnet/BiRefNet-general-epoch_244.onnx": "58f621f00f5d756097615970a88a791584600dcf7c45b18a0a6267535a1ebd3c",`, and `    return [p for p in chosen if p != "CoreMLExecutionProvider"] or ["CPUExecutionProvider"]` with its `birefnet_providers` wrapper.

## Select Subject and Object Selection get a recommended model: BiRefNet and SAM 2.1 base-plus · after 2.3.5, unreleased (app/services/selection_models.py new; app/routers/selection_models.py new; app/main.py; app/services/background.py _ml, _birefnet, _matte, available; app/services/segment.py FOLDERS, onnx_model, _onnx_sessions, _tiny_sessions, encode, select; app/localgen/model_manager.py MODELS, PINNED)

- Kind: feat · logged 2026-11-17 · the owner asked for stronger selection models after the review preparation.
- Now: `model_manager.MODELS` gains `birefnet-general` (BiRefNet general, MIT, the author's ONNX from the ZhengPeng7/BiRefNet v1 release, 973 MB, hashed from the real download on 17 November 2026) and `sam2-base-plus-onnx` (SAM 2.1 base-plus, Apache-2.0, the onnx-community export at bab18593, 328 MB, the four SHA-256 values Hugging Face records, the same export and pinning as the tiny one). U2-Net and SAM 2.1 tiny gain a `size`. Neither new model downloads by itself; the person installs it (window or Local models).
- `selection_models.py` holds the choice per kind (`subject`, `object`): `recommended` (the default) or `small`, kept in `<data>/selection_models.json` (an unreadable file falls back to the defaults, logged). `active(kind)` is the recommended model only when it is chosen and downloaded, else the small one, which still fetches itself on first use as before. `GET /api/selection-models` reports both options (recommended first, with name, size, licence and whether downloaded) and `PUT` takes `{kind, choice}` (pydantic: anything else is a 422).
- `background._ml` runs `_birefnet` when it is the active subject model, ahead of rembg and U2-Net, so Remove Background's ML engine uses it too; `_birefnet` runs through `_matte`, the matting-file path factored out of `_file_matte` unchanged (model's own input size, ImageNet normalisation, first output, a sigmoid when the values are logits). `available()` adds `subjectModel`.
- `segment` runs the active SAM export: base-plus from its own folder and session (`sam2:sam2-base-plus-onnx`), tiny through the old loader (now `_tiny_sessions`). An encoding remembers its model; a click on an encoding made with the other model drops it and answers KeyError, the route's 409, so the window sends the picture again. The torch path is unchanged.
- BiRefNet never runs on Core ML (`birefnet_providers`, its own `_birefnet_session`): Core ML takes 1,892 of its 5,271 nodes in 207 pieces, and building that session had not finished after more than an hour on an M-series Mac; on the CPU it loads and runs a 640 by 480 picture in about 16 s. DirectML and CUDA are kept. SAM 2.1 keeps the engine's providers as before (on this machine Core ML session building also stalled for both SAM exports; on the CPU base-plus encoded and answered a click in 2.8 s).
- Checked: tests/test_selection_models.py (fallback, the kept small choice, the report order and sizes, refused choices, the unreadable file, pins and hosts, BiRefNet routed in `_ml`, BiRefNet's matte from logits, no Core ML for BiRefNet, re-encode after a switch). Real runs on macOS arm64: the BiRefNet file downloaded from the release (972,666,916 bytes, the pinned SHA-256), loaded through `_birefnet` and gave 255 inside a drawn subject and 0 on the background; SAM 2.1 base-plus downloaded through `model_manager.download` (every pin matched, 14 s) and selected the clicked circle and not the square.
- e2e: `small_selection_models` (e2e/conftest.py) puts both actions on their small model for test_select_subject.py and test_object_select.py, which test the selection itself, so the offer does not wait in front of them.
- Replaced, quoted exactly: `    return {"ml": ml, "lite": lite, "default": "ml" if ml else ("lite" if lite else None), "model": model_name()}`; in `_file_matte`, `    import numpy as np` / `` / `    session, input_name, shape = _matting_session(name)` (now in `_file_matte` and `_matte`); in segment, `def _onnx_sessions():` (renamed `_tiny_sessions`), `            _embeddings[key] = {"onnx": _onnx_encode(rgb), "size": (rgb.shape[1], rgb.shape[0])}` and `        if entry is None:`.

## A HEIC with no decoder says why and what to do · after 2.3.5, unreleased (app/services/imaging.py decode_to_png, heic_unavailable)

- Kind: fix · logged 2026-11-17 · from the Creative Bloq review preparation. feat/heic-decode (merged beside this) gives the Windows and Linux desktop engines a decode-only libheif, but an engine can still have no HEIC decoder: a build made with FORMVIS_HEIF=0, or pillow-heif failing to load, with no `sips` (only macOS has it). A HEIC then failed with Pillow's own words ("cannot identify image file"), which read like a damaged file.
- Now: when the suffix is a HEIF one, Pillow failed, sips is not there and pillow-heif is not loaded, `decode_to_png` raises `DecodeError(heic_unavailable(label))`: the file name, that this engine has no HEIC decoder (built without one, or it did not load), and to convert to JPEG or TIFF. A damaged HEIC on an engine that has pillow-heif keeps the old "Could not decode" message. The decode route already passes the message on as its 415 detail.
- Checked: `tests/test_heic_unavailable.py` (no decoder, the route's 415, and the damaged-file case); the first two fail on 8ca14e15.
- No line was removed.

## A missing local model's 409 names the model, and the list gives its size · after 2.3.5, unreleased (app/localgen/model_manager.py missing, MISSING_HEADER, list_models, MODELS sizes; the 409s in inpaint, ai_upscale, colorize, depth, face, sky, style and routers/remove_find)

- Kind: fix · logged 2026-11-17 · so the window can offer Install now and retry (frontend log, same date), instead of sending the person to Preferences > Plugins > Local models.
- Now: `model_manager.missing(model, detail)` returns the 409 with an `X-Formvis-Model` header naming the model id; each route that waited for a model raises it with its old message unchanged. `MODELS` gains a `size` (the download size the Local models cards already state: LaMa 208 MB, Depth Anything 99 MB, DDColor 135 MB, the style presets 34 MB, YuNet 232 KB, the sky model 176 MB, Real-ESRGAN 67 MB) and `GET /api/models` lists it (`null` for the rest). No download source, pin or route was added: the window uses the existing `POST /api/models/{id}/download` and `/api/jobs/{id}`.
- Not changed: remove_find's "needs Segment Anything 2" 409 (SAM 2.1 ONNX is fetched on first use, it is not a model-manager download), Relight's Marigold 409, and the Krea 2 and FLUX.2 [klein] licence 409s, which have their own install cards.
- Checked: `tests/test_missing_models.py` (each route answers 409 with the header and the old words; each of those models lists a size); they fail on 8ca14e15.
- Replaced, quoted exactly:

```text
        raise HTTPException(409, "Download LaMa first: Preferences > Plugins > Local models.")
        raise HTTPException(409, "Download the Real-ESRGAN model first: Preferences > Plugins > Local models.")
        raise HTTPException(409, "Download DDColor first: Preferences > Plugins > Local models.")
        raise HTTPException(409, "Download Depth Anything first: Preferences > Plugins > Local models.")
        raise HTTPException(409, "Download the face finder first: Preferences > Plugins > Local models (YuNet, 232 KB, MIT).")
        raise HTTPException(409, "Select > Sky needs the sky model (176 MB, MIT): Preferences > Plugins > Local models.")
        raise HTTPException(409, "Download the style models first: Preferences > Plugins > Local models.")
        raise HTTPException(409, "Finding people needs the face finder (YuNet, 232 KB, MIT): Preferences > Plugins > Local models.")
```

## HEIC opens in the Windows and Linux desktop engines, at full depth, with no GPL code · after 2.3.5, unreleased (setup/heif_decode.py new; setup/freeze_backend; setup/freeze_backend.bat; formvis_engine.py heic_check new, selfcheck; app/services/imaging.py decoders, pages; requirements.txt)

- Kind: fix · logged 2026-11-17 · branch feat/heic-decode.
- Why: the frozen engine excluded `pillow_heif` because its PyPI wheels link GPL x265 (libheif links it directly, so the library cannot be left out of the wheel), so HEIC did not open at all on Windows and Linux, and macOS fell back to `sips` at 8 bits.
- Options weighed. pi-heif (the decode-only sibling) was the first lead: its 1.4.0 wheels hold only libheif and libde265, but pillow-heif's README says pi-heif is discontinued, 1.4.0 is final, and its libheif 1.23.0 has CVE-2026-84383 (GHSA-g89c-p67h-r497, heap overflow on a crafted HEIC, critical, fixed in 1.23.2); the Windows wheel also carries MinGW's libstdc++ and libgcc_s (GPL-3.0 with the GCC runtime exception). Declined. imagecodecs has no HEIF codec in its Linux wheel and its Windows one needs an outside `heif.dll`. Declined. pillow-heif 1.8.1 links `libx265.217` in every platform wheel. Chosen: build libde265 1.1.3 and libheif 1.23.7 (the current release, 14 high-rated fixes over 1.23.6) from their GitHub release archives, SHA-256 pinned, decoders only, and pillow-heif 1.8.1 from its sdist against them, the way `setup/opencv_macos` rebuilds OpenCV.
- Now: `setup/heif_decode.py` does that in the engine's venv (libraries in `venv/formvis-heif/libheif-1.23.7`, downloads and builds in `backend/build/heif`), every libheif codec and plugin `OFF` except built-in libde265, `ENABLE_PLUGIN_LOADING=OFF` so a system x265 plugin can never load; it is a no-op once the installed build is this one. `--check PATH...` fails on any x265 or x264 file name or TOC entry. `setup/freeze_backend` and the `.bat` run the build, add `--hidden-import pillow_heif`, and after PyInstaller run `--check dist-engine build/pyinstaller` (the TOCs cover the one-file builds, whose libraries are inside the exe). `FORMVIS_HEIF=0` freezes without HEIC as before. `--selfcheck` reports `heic` and a frozen engine with a GPL encoder fails it. `decoders()` adds `heicEngine` and `heicBits`; `pages()` lists a HEIF's top-level images, which `decode_to_png(page=)` already opened through Pillow's `seek`. requirements.txt moves pillow-heif 1.7.0 to 1.8.1, the version the desktop builds (the server keeps the PyPI wheel).
- Checked: macOS arm64, the build in 1 min 26 s; `_pillow_heif` links only the new libheif, which links only the new libde265, libc++ and libSystem; `libheif_info()` encoders `['mask']`, decoders `['libde265']`. A PyInstaller one-file probe decoded the 10-bit fixture exactly and `--check` passed on its dist and TOCs. Linux x86_64 (python:3.12-bookworm under emulation, `CMAKE_BUILD_PARALLEL_LEVEL=2`; an unbounded `--parallel` ran out of memory there, so the build now uses at most four jobs): the extension needs only `libheif.so.1` with a RUNPATH into the venv, encoders `['mask']`, and a PyInstaller one-file probe decoded the 8 and 10 bit fixtures exactly with `--check` clean. Windows was not built or run here: the MSVC route (`-A x64`, `heif.lib` copied to `libheif.lib` for pillow-heif's setup, the two DLLs beside `_pillow_heif.pyd`) is untested.
- Replaced, quoted exactly: freeze_backend `  --exclude-module pillow_heif "${extra[@]}" \`; freeze_backend.bat `--hidden-import OpenEXR --exclude-module pillow_heif %ML% "%ROOT%\backend\formvis_engine.py"`; imaging.py `            if image.format != "TIFF":` and `    return {"heic": HEIF or sips_available(), "tiff": True, "engine": engine, "raw": RAW, "rawEngine": RAW_ENGINE}`; requirements.txt `pillow-heif==1.7.0`.

## Release 2.3.4: the review fixes and the version lines · _v2.3.4 (CHANGELOG.md; the version sites)

- Kind: release · logged 2026-11-11. Every engine, setup, packaging and shell change of 2.3.4 has its own entry below, one per fix, each naming the review finding it answers; the frontend's are in `frontend/HASHOUT_LOG.md`. Deferred findings are listed in the fixers' logs, not here.
- Verified at release: `npx tsc --noEmit` clean; vitest 48 files, 222 tests passed; backend pytest on this machine without OpenCV: 60 passed, 8 skipped, and every other engine test stopped at `import cv2` (OpenCV is not installed here; 8 modules not collected for the same reason); `cargo check --locked` of native/formvis-render (all targets) and native/formvis-kernels clean; `./formvis counts --check` accurate; `agents sync --check` in step. The desktop shell (src-tauri) was not built (no WebKit here).
- Verified afterwards, on a machine with the pinned requirements: every job of `ci.yml` with its own commands (engine tests on Python 3.12: 317 passed, 9 skipped; window smoke: 2 passed); the browser suite as `e2e.yml` runs it, 12 shards, on SwiftShader. Its first pass failed six tests, all on two review fixes: the options bar refit (five tests; withdrawn, see `frontend/HASHOUT_LOG.md`) and play-action from the menu path (one test; fixed, same log). All six pass after those two changes, and nothing else failed.
- Removed version lines, the desktop shell's quoted too:

```text
__version__ = "2.3.3"
version = "2.3.3"
version = "2.3.3"
 "version": "2.3.3",
```

## A window that never polled is not live on a machine that has just started · _v2.3.4 (app/routers/mcp.py _live, _open_window)

- Kind: fix · logged 2026-11-11 · found in formpath, where the same line failed CI on a runner that had been up for under 30 s.
- Why: `_seen` and `_opened_at` start at 0.0 and were compared with `time.monotonic()` as if 0.0 were long ago. That clock counts from when the machine started, so for the first 30 s after a start `_live()` was true with no window ever seen, and an agent call was queued for consent (180 s) instead of being told formvis is not open; for the first 60 s `_open_window()` held back as if a window had just been opened.
- Now: `_live()` needs `_seen > 0` for the poll half (the `_taken` half is unchanged), and `_open_window()` only holds back when `_opened_at > 0`.
- Checked: a scratch probe outside the repo sets the clock and reads `_live()` with nothing ever seen. Clock at 3 s: True before, False after. Clock at 100 s: False both times. Engine tests with the clock starting at 3 s: 317 passed, 9 skipped.
- Replaced, quoted exactly: `    return now - _seen <= LIVE or any(now - t < 600 for t in _taken.values())` and, in `_open_window`, `config.is_desktop() or time.monotonic() - _opened_at < 60:`

## The desktop engine exits when the shell that started it is gone · _v2.3.4 (formvis_engine.py watch_parent)

- Kind: fix · logged 2026-11-11 · handoff from fixer N, review formvis__native-tauri-packaging F8 (engine half).
- Why: in a one-file build the server's parent is the PyInstaller launcher, which outlives a shell killed by a panic, kill -9 or a web view crash, so watching `getppid()` never fired: the server kept its port and memory and the _MEI folder stayed.
- Now: when FORMVIS_SHELL_PID (the shell's pid, passed since b73fbca) is a positive integer, `run()` loops while `os.kill(pid, 0)` finds it (ProcessLookupError: gone; PermissionError: alive), then removes the _MEI folder and exits as before; without it the getppid watch is unchanged. POSIX only, as before. A shell left as an unreaped zombie still counts as alive.
- Checked: a child running `watch_parent` with the variable set to a stand-in process exited 1.1 s after that process was killed; without the variable it kept running under a live parent. Not run on a frozen build.
- Replaced, quoted exactly: `    if parent <= 1:` and `        while os.getppid() == parent:` / `            time.sleep(2)`

## A model downloaded after a Relight is used on the next one · _v2.3.4 (app/localgen/relight_split.py _split)

- Kind: fix · logged 2026-11-11 · review formvis__backend-localgen F8.
- Why: the split cache key held only selfie-multiclass and YuNet readiness, from the old classic split; `_scene_split` now depends on U2-Net, Depth Anything and MoGe-2 with its runtime, so a download of one of them did not change the cached result for the same picture.
- Now: the key adds `ready("u2net-onnx")`, `ready("depth-anything-v2-small")` and `relight_scene.moge_ready()`.
- Checked: with a stub cv2 and a counting `_scene_split`: the same picture splits once; after depth-anything is ready it splits again.
- Replaced, quoted exactly: `    key = hashlib.sha1(data).hexdigest() + engine + str(model_manager.ready(PARTS)) + str(model_manager.ready("yunet-face"))`

## FLUX.2 [klein] cannot be installed where it never runs · _v2.3.4 (app/localgen/klein.py start_install; app/localgen/model_manager.py start_download)

- Kind: fix · logged 2026-11-11 · review formvis__backend-localgen F9.
- Why: on Windows and Linux the klein install and a klein model download went ahead (several GB of MLX weights and an mflux environment) although `policy()` does not offer klein there; only the licence was checked.
- Now: both answer 400 "FLUX.2 [klein] runs on Apple silicon only" when `_is_apple_silicon()` is false, before the licence check.
- Checked: both entry points answer 400 on this Linux machine. Not run on Apple silicon.
- Replaced, quoted exactly: `        from .klein import consent as klein_consent` (now beside `from .klein import _is_apple_silicon`).

## "One custom address" is refused for a model of several files · _v2.3.4 (app/localgen/model_manager.py set_source)

- Kind: fix · logged 2026-11-11 · review formvis__backend-localgen F6.
- Why: a custom source is one exact URL that `source_for` gives for every file, so a multi-file model always failed on a checksum mismatch and could never be installed that way.
- Now: `set_source` raises ValueError (the route's 400) for mode "custom" when the model has more than one file; a mirror still works. A custom source saved earlier is left as it is. No line was removed.
- Checked: krea-2-mlx-q8 custom refused; lama-inpaint custom and krea-2-mlx-q8 mirror saved.

## A command slot with a random seed gets a fresh seed per picture · _v2.3.4 (app/localgen/local_models.py run_command_slot)

- Kind: fix · logged 2026-11-11 · review formvis__backend-localgen F5.
- Why: a None seed (random, the default) filled `{seed}` with "0", so every picture of a command slot batch was the same.
- Now: a None seed becomes `int.from_bytes(os.urandom(4), "little")` for each call, and the result has `"seed"`.
- Checked: `printf {seed} > {out}` twice with no seed wrote two different seeds matching the results; seed 42 stays 42.
- Replaced, quoted exactly: `        "seed": str(seed if seed is not None else 0),` and `    return {"path": str(out), "model": slot["id"], "provider": "command", "seconds": round(time.time() - started, 1)}`

## One FLUX.2 [klein] picture withheld by the filter no longer fails the batch · _v2.3.4 (app/localgen/klein.py generate_to_file; app/localgen/generate.py _generate_local)

- Kind: fix · logged 2026-11-11 · review formvis__backend-localgen F4.
- Why: klein raised ValueError for a withheld picture and the loop had no handler, so the whole batch ended in "error" and the pictures already made were lost; Krea 2 notes the picture and keeps the rest.
- Now: klein deletes the picture and returns `{"withheld": True, "nsfw", "seed"}` like `krea2.generate_many`, and the klein branch of `_generate_local` appends the same note and continues.
- Checked: a fake klein runner withholding call 3 of 4: "done", three pictures, one note.
- Replaced, quoted exactly: `            raise ValueError(f"The content filter withheld this picture (NSFW score {verdict['nsfw']:.2f}).")`

## The browser window opened for an agent uses the engine's port · _v2.3.4 (app/routers/mcp.py _open_window)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F13.
- Why: the URL named `config.BACKEND_PORT`, so an engine started with `FORMVIS_PORT=8300 ./formvis backend` and a built `frontend/dist` opened 8190 for an agent's first call and the call failed after 45 s.
- Change: the port is `FORMVIS_PORT` when set and not 0 (what `boot_backend` gives uvicorn), else `BACKEND_PORT`, as `services/terminal.py` reads it; the desktop app, which sets 0, never opens a browser window.
- Checked: `_open_window` with `webbrowser.open` stubbed: 8300 opens `http://127.0.0.1:8300/`, empty or 0 opens 8190.
- Replaced, quoted exactly: `    url = f"http://127.0.0.1:{config.BACKEND_PORT}/" if config.dist_dir() else f"http://localhost:{config.FRONTEND_PORT}/"`.

## Agent file reads and writes encode and decode off the event loop · _v2.3.4 (app/routers/mcp.py _run)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F12.
- Why: `open_file`, `place_image` and `glb_place`/`glb_info` read the file in a thread but base64-encoded it (up to 512 MB) on the event loop, and `timeline_render`, `export_mask`/`export_layer` and `save_project`/`export_image` decoded the window's base64 there; for a few hundred MB that held every other request, the bridge poll and the terminal streams for seconds.
- Change: `data = await asyncio.to_thread(lambda: base64.b64encode(path.read_bytes()).decode())` at the three reads, `blob = await asyncio.to_thread(base64.b64decode, data)` at the three writes. Left as they were: the `json.dumps` in `bridge_next` and `await request.json()` in `bridge_result`.
- Checked: a scratch script through `_run` with the window call stubbed: open_file sends the file's bytes; export_mask and timeline_render write the decoded bytes. The timing check was not run.
- Replaced, quoted exactly: `            data = base64.b64encode(await asyncio.to_thread(path.read_bytes)).decode()` (three times) and `            blob = base64.b64decode(data)` (three times).

## Malformed PNM numbers, profile data and XPM rgbi colours answer 4xx · _v2.3.4 (app/services/pnm.py _Reader.number, read; app/services/colour.py _b64 new, _profile, _raw, _ref_bytes; app/services/xpm.py _colour)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F10.
- Why: built-in exceptions escaped the parsers' own error classes, so these gave a 500: a PNM number over 4,300 digits (int string limit), `icc` that is not valid base64 or not a string, a proof ref with neither `icc` nor `id` (KeyError), and an XPM `rgbi:1..2/0/0`.
- Now: pnm refuses a header number or a P2/P3 word longer than nine digits (PnmError); colour decodes `icc` through `_b64` (ColourError on ValueError or TypeError) and `_raw` raises ColourError when neither key is set; xpm raises XpmError when an rgbi part is not a number.
- Checked: each input raises the module's error; a valid P2 file and `rgbi:1/0.5/0` still read.
- Replaced, quoted exactly:
  - `pnm._Reader.number`: `        if not t.isdigit():`
  - `pnm.read`: `        if len(words) < count or not all(w.isdigit() for w in words[:count]):`
  - `colour._profile`: `        data = base64.b64decode(ref["icc"])`
  - `colour._raw`: `    return base64.b64decode(ref["icc"]) if ref.get("icc") else _find(str(ref["id"]))`
  - `colour._ref_bytes`: `        return base64.b64decode(ref["icc"])`
  - `xpm._colour`: `        r, g, b = (round(min(1.0, float(p)) * 255) for p in m.groups())`

## The README's line counts leave tests out · _v2.3.4 (setup/line_counts.py counts; README.md Size line)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts (outside-area note, handed to the lead).
- Why: the README and line_counts.py say "tests excluded", but `counts()` took every tracked .ts under frontend/src (13 *.test.ts files) and every .rs under native/ (native/formvis-render/tests).
- `counts()` skips files ending in `.test.ts` and paths with `/tests/`. Rust fell from 6,7xx to 6,207, so the README Size line says 6,200 of Rust. Replaced, quoted exactly: `            if f.endswith(ext) and f.startswith(prefixes):` and `6,700 of Rust`.
- Checked: `line_counts.py --check` accurate; tests/test_readme.py 2 passed.

## Bad input on window routes answers 4xx, not 500 · _v2.3.4 (app/routers/large.py assemble; app/routers/bands.py _write, read_open; app/routers/io.py encode_cmyk_psd, encode_lab_psd; app/routers/nodemode.py send)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F10.
- Why: unchecked input raised past the handlers: `assemble` read `w["x"]` from places that are not objects or lack whole-number x and y; `_write` took `rows[0]` of an empty body; `read_open` hit `struct.error` on a PNG shorter than its header and left the file open; the two PSD encoders read `json.loads(meta)` and `m["width"]` unguarded; `nodemode.send` called `m.get` on non-objects and `int()` on a non-numeric width after earlier files were uploaded.
- Change: `assemble` asserts each place is an object with int x and y (422); `_write` refuses an empty body with its row check (400); `read_open` reads the header in a try that closes the file (400); the encoders read meta and the size in a try for ValueError, KeyError and TypeError (422); `nodemode.send` asserts every item is an object with numeric width and height before uploading (422).
- Checked: a scratch app with the four routers (OpenCV and psd-tools stubbed): each bad input answers 422 or 400. `tests/test_nodemode.py`, `test_large.py`, `test_legacy_bands_video.py`: 22 passed (OpenCV stubbed).
- Replaced, quoted exactly: `bands.py` `_write`: `    if len(body) % row:` and `        raise HTTPException(400, "Not a whole number of rows.")`; `read_open`'s four header lines are now indented under `try`; in each encoder `    m = json.loads(meta)` and `    W, H, raw = int(m["width"]), int(m["height"]), file.file.read()` are now under `try`.

## The nginx hosting template no longer proxies to an engine that refuses it · _v2.3.4 (packaging/web/nginx.conf)

- Kind: fix · logged: v2.3.4 · 2026-11-11 · refers to `packaging/web/nginx.conf` `location /api/`; review formvis__native-tauri-packaging F6.
- Wrong: the block proxied `/api/` to 127.0.0.1:8190 with `Host $host`; `LocalGuard._permitted` refuses a Host that is not loopback and an Origin that is not one of `config.window_origins()`, so every request got 403. Passing the guard would mean exposing the local engine to the public site, which the guard is there to prevent. The block is removed and the template says the hosted page runs without the engine.
- Verified: read against `app/core/local_guard.py`. Not run: `nginx -t` (nginx not installed).
- Replaced, quoted exactly:

```text
    location /api/ {
        proxy_pass http://127.0.0.1:8190;
        proxy_set_header Host $host;
        client_max_body_size 512m;
    }

```

## A failed save keeps agents.json as it was · _v2.3.4 (app/services/agents.py _save)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F9.
- Why: `write_text` truncated agents.json before writing, and a full disk's OSError was swallowed, so the file could be left empty; the next start then lost every Deny, the tool policies and the agents' folder and reply limits.
- Now: written to a `tempfile.mkstemp` file in the data folder and moved over with `os.replace`; on failure the temporary file is removed and the old file kept. The file is now created 0600.
- Checked: temporary data folder: a save, then a save failing with ENOSPC: the first contents stay, no temporary file left.
- Replaced, quoted exactly: `        _file().write_text(json.dumps({"policies": _policies, "limits": _limits}), encoding="utf-8")`

## cli hdr --times 1/0 prints the usage message · _v2.3.4 (setup/cli_offline.py hdr_cmd)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F13.
- Why: `eval_fraction("1/0")` raised ZeroDivisionError, which `hdr_cmd` did not catch, so the command ended in a traceback.
- `hdr_cmd` catches `(ValueError, ZeroDivisionError)` and prints the --times message, exit 2. Replaced, quoted exactly: `    except ValueError:` (the one after the --times parse).
- Checked: `cli.py hdr h1.png h2.png --times 1/0` printed the message and exited 2.

## clean --all on Windows removes the venv on its own · _v2.3.4 (setup/clean.bat)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F12.
- Why: in `if exist A rmdir A & if exist B rmdir B` the second command belongs to the first `if`, so with frontend\node_modules already gone backend\venv was kept.
- Each `if exist ... rmdir` is now in its own parentheses inside the `--all` block. Replaced, quoted exactly: `if /i "%~1"=="--all" ( if exist frontend\node_modules rmdir /s /q frontend\node_modules & if exist backend\venv rmdir /s /q backend\venv )`.
- Not run on Windows; reasoned from cmd's parsing. CRLF kept.

## Store manifests list every release and name the FormVis bundles · _v2.3.4 (packaging/linux/ai.nodemode.formvis.metainfo.xml, packaging/flatpak/ai.nodemode.formvis.yml, packaging/homebrew/formvis.rb)

- Kind: fix · logged: v2.3.4 · 2026-11-11 · refers to the metainfo `<releases>`, the Flatpak deb sources and their `x-checker-data`, the cask `url` and `app`; review formvis__native-tauri-packaging F10.
- Wrong: the metainfo's newest release was 1.96.4. Tauri names the bundles after productName FormVis since 1.99.1, but the Flatpak url-queries selected `"formvis_" + $version + "_<arch>.deb"`, which never matches, and the cask named `formvis_#{version}_aarch64.dmg` and `formvis.app`. Now the metainfo lists 1.96.5 to 2.3.3 with their CHANGELOG dates, and the Flatpak deb URLs and url-queries and the cask's url and app use `FormVis`.
- Left to the owner at release, as the 1.96.5 entry records: the version and sha256 lines of the Flatpak manifest (1.89.0), the cask (1.89.0) and the FreeBSD Makefile and distinfo (1.90.7), and the checkers that still read `nodemode-ai/formvis` releases. The metainfo is not in VERSION_SITES, so the release commit should add its newest `<release>` by hand.
- Verified: the metainfo parses and every date matches `CHANGELOG.md`; the Flatpak manifest parses as YAML; `ruby -c` on the cask. Not run: `appstreamcli validate` (not installed), `flatpak-external-data-checker`, `brew audit`.
- Replaced, quoted exactly:

```text
  url "https://github.com/nodemode-ai/formcompiler/releases/download/formvis-v#{version}/formvis_#{version}_aarch64.dmg"
  app "formvis.app"
        url: https://github.com/nodemode-ai/formcompiler/releases/download/formvis-v1.89.0/formvis_1.89.0_amd64.deb
          url-query: .assets[] | select(.name == "formvis_" + $version + "_amd64.deb") | .browser_download_url
        url: https://github.com/nodemode-ai/formcompiler/releases/download/formvis-v1.89.0/formvis_1.89.0_arm64.deb
          url-query: .assets[] | select(.name == "formvis_" + $version + "_arm64.deb") | .browser_download_url
```

## A TIFF directory cut inside an entry reads as not raw, no 500 · _v2.3.4 (app/services/raw_develop.py _ifd0, _ifd_at)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F8.
- Why: both directory readers kept an entry with 8 to 11 bytes left, and `sniff` (also `_baseline`, `gain_maps`) unpacked its 4-byte value outside a try, so an upload with a cut Make entry beside tag 330 raised struct.error from `imaging.is_raw`, a 500.
- Now: each loop breaks at the first entry shorter than 12 bytes. No line was removed.
- Checked: the review's 32-byte file: struct.error before, `sniff` returns "" after.

## mcp, cli and headless find an engine on FORMVIS_PORT · _v2.3.4 (setup/mcp_stdio.py URL; setup/cli.py URL; setup/cli_offline.py URL; setup/headless.py ENGINE)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F10.
- Why: boot_backend, serve, doctor and boot_all honour FORMVIS_PORT, but these four defaulted to 8190, so with FORMVIS_PORT=9000 the MCP autostart served on 9000 and polled 8190 for 60 s, and cli and headless said the engine was not answering.
- The default address takes `os.environ.get('FORMVIS_PORT', '').lstrip('0') or 8190`: unset, empty and 0 (the desktop sidecar's free-port value, inherited by its terminals) keep 8190. FORMVIS_MCP_URL and FORMVIS_URL still win.
- Replaced, quoted exactly: `URL = os.environ.get("FORMVIS_MCP_URL", "http://127.0.0.1:8190/mcp")`; `URL = os.environ.get("FORMVIS_URL", "http://127.0.0.1:8190").rstrip("/")` (cli.py, cli_offline.py); `ENGINE = os.environ.get("FORMVIS_URL", "http://127.0.0.1:8190").rstrip("/")`.
- Checked by importing the four with FORMVIS_PORT unset, 0 and 9000, and `FORMVIS_PORT=9000 formvis cli version` against a stand-in server on 9000.

## Malformed JSON-RPC to /mcp answers a JSON-RPC error · _v2.3.4 (app/routers/mcp.py mcp)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F9.
- Why: a body that is JSON but not an object, `params` that is a list or string, a non-object `params._meta`, or a list or object as the tools/call `name` raised AttributeError or TypeError in `mcp()`: an HTTP 500 with no JSON-RPC body.
- Change: a non-object body answers -32600 and non-object `params` or `params._meta` -32602 (status 400, as the parse and batch errors); tools/call tests `isinstance(name, str)` before `name in NAMES`.
- Checked: a scratch app with the mcp router: each malformed body answers -32600 or -32602; tools/list still answers.
- Replaced, quoted exactly: `        if name in NAMES and isinstance(args, dict):`.

## Undo keys and export names checked before the path is built · _v2.3.4 (app/routers/undo.py _find; app/routers/large.py exported)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F11.
- Why: `_find` tested `(d / f"{key}.z").exists()` before `_path` validated the key, so on Windows `DELETE /api/undo/..%5C..%5Csomefile` (a backslash after decoding) found and deleted an existing `.z` outside the store (`get` decompressed it). `exported` refused `/` and `\` but not a drive prefix, and on Windows `Path("C:/.../exports") / "D:name.png"` is the drive-relative `D:name.png`.
- Change: `_find` calls `_path(key)` first (400 unless 32 hex digits); `exported` also refuses `":"` (assembled names are letters, digits, space, `-` and `_`).
- Checked: `_find` answers 400 for `..\x`, `C:x` and `../x`; the PureWindowsPath join shown above. Not run on Windows.
- Replaced, quoted exactly: `    return _path(key)` (end of `_find`), and `    if "/" in file or "\\" in file or file.startswith(".") or not path.is_file():`.

## A JSON line that is not an object no longer ends the MCP stdio server · _v2.3.4 (setup/mcp_stdio.py forward)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F11.
- Why: only lines that failed `json.loads` were answered; a JSON-RPC batch `[{...}]`, a bare value or a non-object `params` raised `AttributeError: 'list' object has no attribute 'get'` out of `main`, and the client lost every tool.
- `forward` answers such a line with `-32600 Invalid Request` (the request's id when it has one) and the loop reads on.
- Checked by piping a batch, `5`, a list as params and a ping into the server in attach mode: three Invalid Request answers, then the ping answered; the old file stopped at the first line.

## Overlapping large-picture calls no longer leave the bomb limit raised · _v2.3.4 (app/services/large.py _raised new, _raised_lock new, _unbounded; app/services/imaging.py _truncated_lock new, _truncated_jpeg)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F7.
- Why: `_unbounded` saved and restored the process-wide `Image.MAX_IMAGE_PIXELS` with no lock, so two overlapping calls (A in, B in, A out, B out) left it at 65,535 squared for the session and every later untrusted decode lost the 100 MP guard. `_truncated_jpeg` switched `LOAD_TRUNCATED_IMAGES` on and off from any thread.
- Now: `_unbounded` counts its open blocks under `_raised_lock`; the first in saves and raises the limit, the last out restores it. `_truncated_jpeg` holds `_truncated_lock` for the whole decode. While any large operation runs, other decodes still see the raised limit, as before (moving off the globals is a larger change).
- Checked: two threads overlapping in the review's order: raised during B, `config.MAX_PIXELS` after both.
- Replaced, quoted exactly:
  - `_unbounded`: `    old = Image.MAX_IMAGE_PIXELS` / `    Image.MAX_IMAGE_PIXELS = LARGEST * LARGEST` / `    try:` / `        yield` / `    finally:` / `        Image.MAX_IMAGE_PIXELS = old`
  - `_truncated_jpeg`: the same body, now indented under `with _truncated_lock:`.

## The CI release notes step fails when the script fails · _v2.3.4 (.github/workflows/ci.yml lint)

- Kind: fix · logged: v2.3.4 · 2026-11-11 · refers to `.github/workflows/ci.yml` job `lint`, step "Release notes script reads the changelog"; review formvis__native-tauri-packaging F11.
- Wrong: the step piped `setup/release_notes.py` into `head -5`; a step with no `shell:` runs as `bash -e {0}` without pipefail, so its status was `head`'s and a raising script stayed green. The pipe is removed, so the step ends with the script's status. `shell: bash` (pipefail) was not chosen: `head` closing early could then fail the step with a broken pipe.
- Verified: the step's command run locally (exit 0); `ci.yml` parses as YAML. Not run: the workflow on GitHub.
- Replaced, quoted exactly:

```text
        run: python setup/release_notes.py "v$(sed -n 's/^## \([0-9][0-9.]*\) .*/\1/p' CHANGELOG.md | head -1)" | head -5
```

## A custom scratch disk starts each session empty · _v2.3.4 (app/routers/undo.py _taken new, scratch_set)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F8.
- Why: `clear()` at the engine's start empties only `<data>/undo`; tiles in `<scratch>/formvis-undo` (Preferences > Performance, sent again by the window at every start) from earlier sessions, or a crash, were never deleted, so the folder grew without bound.
- Change: `scratch_set` deletes the `*.z` files of a `formvis-undo` folder the first time this process takes it (after the write probe; the folder then goes into `_taken`), so a folder taken again in the same session keeps its live tiles. Like `clear()`, it assumes one engine per scratch folder at a time.
- Checked: a scratch app with the undo router: a stale `.z` is gone after the PUT; a tile kept in folder A survives A, B, A again and reads back.

## mcp --root lets menu calls through · _v2.3.4 (setup/mcp_stdio.py MENUS, CONTROL, outside_roots)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F8.
- Why: `ui_menu_invoke` and `ui_menu_list` use `path` for a menu path ("File > Save"); under any root `outside_roots` checked it as a file and refused every menu call.
- `MENUS` (`ui_menu_list`, `ui_menu_invoke`): their `path` is skipped; `CONTROL` maps `ui.menu.list` and `ui.menu.invoke` so control_call behaves the same. Replaced, quoted exactly: `        if not isinstance(value, str) or not value.strip():`.
- Checked with a scratch call of `outside_roots`: menu calls pass, the write-back and folder refusals still hold.

## The desktop app's terminals get the engine's real address · _v2.3.4 (app/services/terminal.py engine_port new, base_env)

- Kind: fix · logged 2026-11-11 · handoff from the routers and native-tauri-packaging reviews.
- Why: `base_env` built FORMVIS_ENGINE_URL from FORMVIS_PORT, which the desktop shell sets to 0 so the engine picks a free port, so every desktop terminal pointed at `http://127.0.0.1:0`.
- Now: `engine_port()` returns FORMVIS_PORT (or `config.BACKEND_PORT`) as before; when that is 0 it reads `engine.port` in the data folder (written by `formvis_engine.announce_port` once uvicorn listens) and takes its port when its `pid` is this process.
- Checked: temporary data folder: port 0 with no file stays :0; a file naming this pid and 51234 gives :51234; another pid's file is ignored; 8190 or unset gives :8190.
- Replaced, quoted exactly: `    env["FORMVIS_ENGINE_URL"] = f"http://127.0.0.1:{os.environ.get('FORMVIS_PORT', config.BACKEND_PORT)}"`

## cli stack, contact, fit, photomerge and hdr run on the engine's Python · _v2.3.4 (formvis py, cli branch)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F7.
- Why: `setup/cli_offline.py` needs numpy, Pillow and OpenCV from backend/venv, but the launcher ran `python3 setup/cli.py`, so `./formvis cli fit ...` stopped with `ModuleNotFoundError: No module named 'numpy'`.
- `formvis`: `py` is backend/venv/bin/python, else backend/venv/Scripts/python.exe, else python3 (as setup/counts and setup/bench pick); the cli branch uses it for `stack|contact|fit|photomerge|hdr` and keeps python3 for the rest. perf, headless and cli's --headless stay on python3, where the manual has Playwright installed. serve's `image.*` methods still run on python3.
- Replaced, quoted exactly: `  cli) exec python3 "$here/setup/cli.py" "$@" ;;`.
- Checked in a scratch tree with a numpy and Pillow venv as backend/venv: `cli fit some.png --width 100 --height 100` wrote some-fit.png in the caller's folder.

## Merge to HDR keeps the chosen ghost base with estimated times · _v2.3.4 (app/routers/merge.py hdr)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F7.
- Why: with no EXIF exposure times and none typed in, the estimation branch stored its median-bright reference in `base`, the person's chosen ghost base, so with Remove Ghosts on `pick` took the median photo and not the chosen one.
- Change: the estimation's reference is the local `ref`; `base` reaches the ghost step unchanged (with -1 it still uses the middle exposure).
- Checked: by reading only (hdr needs OpenCV and scipy, which the venv lacks).
- Replaced, quoted exactly: `        base = int(np.argsort([float(np.median(l)) for l in lin])[len(lin) // 2])`, `            if k == base:`, `            ok = (l > 0.05) & (l < 0.85) & (lin[base] > 0.05) & (lin[base] < 0.85)`, `            times[k] = float(np.median(l[ok] / lin[base][ok])) if ok.sum() > 100 else 1.0`.

## ffmpeg's report read as UTF-8 · _v2.3.4 (app/routers/video.py _probe, _frames, _encode)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F6.
- Why: the `subprocess.run` calls had `text=True` and no encoding, so on Windows (Python before 3.15, no UTF-8 mode) ffmpeg's UTF-8 stderr was decoded with cp1252, and metadata whose UTF-8 holds 0x81, 0x8D, 0x8F, 0x90 or 0x9D (for example U+306E, E3 81 AE) raised UnicodeDecodeError: a 500 from probe, frames or encode.
- Change: the four calls (the `-vsync` retry included) add `encoding="utf-8", errors="replace"`.
- Checked: a clip titled with U+306E: decoding the report as cp1252 raises at byte 0x81; `_probe` with `subprocess.run` defaulting to cp1252 answers size, rate and duration. Not run on Windows.

## A cancelled or failed local generation leaves nothing behind · _v2.3.4 (app/localgen/generate.py _generate_local: leftovers new, made, operation, guarded new; app/localgen/jobs.py run)

- Kind: fix · logged 2026-11-11 · review formvis__backend-localgen F2 and F3.
- Why: the image-to-image source copy, each staged picture and mflux's `<stem>-<seed>.png` files at the top of `data/generated` were removed only on success, and Local files' Clean never looks there. A cancel did not stop the operation from copying its pictures into `generated/pictures`, and `jobs.run` then dropped the result; a batch that failed part way left its first pictures there too.
- Now: `leftovers` holds the source copy and every staged path (the Krea 2 batch paths too); `made` moved out of `operation` so `guarded`, the function the job runs, can see it. `guarded` removes every leftover and any `<stem>-*.png` beside it in a `finally`, and on any exception forgets the pictures already ingested. `operation` raises InterruptedError when cancelled at the top of each picture and right before `ingest_path`. A 429 (or any HTTPException) from `jobs.submit` removes the source copy. `jobs.run` forgets the result's `media` items when the job was cancelled after the operation returned.
- Checked: a fake command slot, count 4, temporary data folder: done gives 4 library pictures and no top-level files; cancel during picture 2 gives "cancelled", empty library, no top-level files; a failure at picture 3 gives "error" and nothing left.
- Replaced, quoted exactly:
  - `operation`: `        made = []`
  - `_generate_local`: `    return jobs.submit("generate", operation)`

## formvis.bat test passes without Rust · _v2.3.4 (setup/test.bat native step)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F6.
- Why: the `)` of "(cargo)" in `echo [formvis] native renderer tests (cargo)` closed the `where cargo && ( ... )` block early, so `pushd`, `cargo test` and `popd` ran outside the guard: without Rust, FAIL=1 and exit 1 although every suite passed.
- The echo now reads `native renderer tests ^(cargo^)`. Replaced, quoted exactly: `echo [formvis] native renderer tests (cargo) &`.
- Not run on Windows; reasoned from cmd's block parsing. CRLF kept.

## Video Frames to Layers with an ffmpeg older than 5.1 · _v2.3.4 (app/routers/video.py _frames)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F5.
- Why: `-fps_mode vfr` exists from FFmpeg 5.1; the 4.x of Ubuntu 22.04 and Debian 11 exits with "Unrecognized option 'fps_mode'", so with it on the PATH (which `ffmpeg_fetch.start` and `_ffmpeg` both prefer) every clip answered 422.
- Change: when the run fails with that message, `_frames` swaps `-fps_mode` for `-vsync` (same `vfr` value) and runs once more. No version probe; a newer ffmpeg never takes the second run.
- Checked: a 1 s test clip, every 2nd frame, through a wrapper that refuses `-fps_mode` as 4.x does and then runs the system ffmpeg 6.1.1: 5 frames; ffmpeg 6.1.1 alone: 5 frames. A real 4.4 not run.

## Relative paths for cli, mcp, corpus and perf mean the caller's folder · _v2.3.4 (formvis; setup/perf.py main; setup/cli.py droplet_cmd)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F4.
- Why: `formvis` ran `cd "$(dirname "$0")"` before every command, so the Python helpers resolved relative names against the repository: `cli convert photo.jpg ...` from ~/Pictures found no file, `process`, `stack`, `contact` and the others wrote into the repository, `mcp --root .` meant the repository, and `perf --baseline base.json` found nothing and skipped the comparison (always a pass). Droplet scripts did `cd '<repo>'` before `./formvis cli process "$@"`.
- `formvis`: `here="$(cd "$(dirname "$0")" && pwd)"`; the `cd "$here"` is skipped for perf, corpus, mcp, headless, agents and cli, which run `python3 "$here/setup/<script>.py"` (each finds the repository from `__file__`). `perf.py` stops with exit 2 when `--baseline` names no file. Droplet scripts call `'<repo>/formvis'` and `"<repo>\setup\cli.py"` without a cd, and `--to` is written as an absolute path.
- Replaced, quoted exactly: `cd "$(dirname "$0")"`; `exec python3 setup/<name>.py "$@"` for the six commands; in droplet_cmd `exec ./formvis cli droplet ...`, `python setup\\cli.py droplet ...`, `exec ./formvis cli process ...`, `python setup\\cli.py process ...`, `cd '{root}' || exit 1\n` and `cd /d \"{root}\"\r\n`, and `flags['to']` unresolved.
- Checked from a scratch folder: `mcp --version`, `version`, `perf --baseline nope.json` (exit 2), a written droplet (`sh -n` passes). cli against a running engine and the .cmd twin were not run.

## file_info refuses a short PSD or an odd manifest; no agent call stays running · _v2.3.4 (app/routers/mcp.py _info, _agent_call)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F4.
- Why: `_info` raised `struct.error` on a `.psd` or `.psb` shorter than its header or cut inside its sections, and `AttributeError` on a `.fvd` or `.fmv` whose `manifest.json` is a list or whose layers are not objects. `_run` catches only ValueError and OSError, and `_agent_call` ended the activity entry only on CancelledError, so `/mcp` answered a bare 500 and the entry stayed "running" in Agent Connect, `jobs_list` and `formvis://jobs` for the session.
- Change: the PSD header block is inside `try`, and `struct.error` becomes ValueError "is not a readable PSD"; the project branch also catches AttributeError and TypeError. `_agent_call` has an `except Exception` after the CancelledError clause that ends the entry as error and answers `_fail(f"{name} failed: {exc}")`.
- Checked: a scratch script through `_agent_call`: a 6-byte PSD, a PSD cut in its sections, a list manifest and number layers each answer isError with the reason; a `_run` that raises RuntimeError answers "file_info failed: kaboom"; every entry ends as error.
- Replaced, quoted exactly: in `_info`, the PSD block now indented one level under `try` (unchanged otherwise), and `        except (zipfile.BadZipFile, KeyError, StopIteration, ValueError) as exc:`.

## formvis.bat passes every argument and runs the Python commands · _v2.3.4 (formvis.bat; setup/mcp_stdio.py main --where)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F3.
- Why: formvis.bat forwarded only `%~2`, so `counts --commands --check` dropped `--check` and always exited 0 and `bench --frames 30` lost its value; `mcp`, `cli`, `agents`, `headless`, `perf`, `corpus` and `version` were unknown commands, while `mcp --where` under Windows Python offered `formvis.bat mcp` as the client config.
- formvis.bat: `set REST=%*` then `call set REST=%%REST:*%1=%%` (the command line less its first word, quoting as typed) goes to install, counts, bench, verify-local and clean. `mcp cli agents headless perf corpus` jump to `:py` before `cd /d "%~dp0"` and run `backend\venv\Scripts\python.exe` (else `python`) on `setup\<name>.py` (`mcp_stdio.py` for mcp) with REST; `version` runs `mcp_stdio.py --version`; the usage lists them. test.bat and desktop_build.bat take no arguments and stay as they were.
- `--where` on Windows outside the packaged app gives `sys.executable` with `[mcp_stdio.py]` as the client's command (as `agents install` registers), since a client cannot start a .bat without a shell.
- Replaced, quoted exactly: `cd /d "%~dp0"` as line 3 (now after the Python jump), `%ARG%` in the install, counts, bench, verify-local and clean lines, and in --where `{"command": launcher, "args": ["mcp"]}`.
- Not run on Windows; reasoned from cmd's parsing rules. CRLF kept on every line.

## Sends to ComfyUI and NodeMode run off the event loop · _v2.3.4 (app/routers/comfyui.py send, run, upscale; app/routers/nodemode.py send)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F3.
- Why: the four routes were `async def` and called `outbound.request` (plain `urllib.request.urlopen`, 20 s connect timeout, up to 64 uploads a call) and `_follow`'s `ready.wait(2)` directly, so a slow, firewalled or busy target blocked the event loop and the whole engine (bridge long poll, terminal sockets, saves) waited.
- Change: each is a plain `def` route that FastAPI runs in its thread pool; uploads are read with `f.file.read()`, `run` calls `send(...)` and `upscale` calls `run(...)` without `await`.
- Checked: the ComfyUI and NodeMode test files (21 tests) pass with OpenCV stubbed by a scratch pytest plugin. The blackholed-target timing check was not run.
- Replaced, quoted exactly:
  - `comfyui.py`: `async def send(target: str = Form(...), items: str = Form(...), files: list[UploadFile] = File(...)) -> dict:`, `            data = await f.read()`, `async def run(target: str = Form(...), workflow: str = Form(...), items: str = Form("[]"), prompt: str | None = Form(None), files: list[UploadFile] | None = File(None)) -> dict:`, `    uploaded = await send(target=target, items=items, files=files) if takes_image and files else {"files": []}   # text to image sends nothing`, `async def upscale(target: str = Form(...), model: str = Form(...), image: UploadFile = File(...)) -> dict:`, `    return await run(target=target, workflow=json.dumps(flow), items=json.dumps([{"name": "Upscale", "kind": "image"}]), prompt=None, files=[image])`
  - `nodemode.py`: `async def send(target: str = Form(...), title: str = Form("formvis"), items: str = Form(...), files: list[UploadFile] = File(...)) -> dict:`, and `_upload(base, name, await f.read())` in its loop.

## Downloads and installs run beside generations; a waiting download cancels · _v2.3.4 (app/localgen/jobs.py _installs new, INSTALL_KINDS new, submit; app/localgen/model_manager.py download)

- Kind: fix · logged 2026-11-11 · review formvis__backend-localgen F1.
- Why: one pool of two workers ran every job, and `download()` holds `_lock` across all files of a model, so a running download plus a second one waiting on the lock took both workers and every later job stayed queued for the whole download. Cancel was read only in the chunk loop, so a waiting download could not be cancelled.
- Now: kinds in `INSTALL_KINDS` (model-download, krea-2-install, klein-install, lora-fetch, relight-runtime-install) go to `_installs`, a second pool of two; everything else keeps `_pool`. `download()` takes `_lock` with `acquire(timeout=0.25)` in a loop and raises InterruptedError once cancelled, then releases it in a `finally`.
- Not changed (open): a continuous Krea 2 session still holds HEAVY with no limit, so one ordinary generation waits in the second worker; `scan` and `remove_model` still wait synchronously for a running download's `_lock` (the review's 409 on a timed acquire would need the window to show it).
- Checked: with two download jobs running, an upscale job finished at once; a download waiting on a held `_lock` ended "cancelled" 0.05 s after its cancel.
- Replaced, quoted exactly:
  - `jobs.submit`: `    _pool.submit(run)`
  - `model_manager.download`: `    with _lock:`

## Gray to the same gray profile keeps four floats a pixel · _v2.3.4 (app/services/colour.py convert_deep)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F5.
- Why: with the same gray profile as source and destination, the identity short cut copied the document's three channels although `values` held the one gray channel, and the `dst_space == "GRAY"` repeat then made nine colour floats a pixel; the window read four a pixel and scrambled the layer.
- Now: the short cut copies `values`, which already match `src_kind`.
- Checked: a 2 by 1 RGBA body, source and destination `builtin:gray-g22`: 32 bytes back (was 80), values unchanged; sRGB to sRGB unchanged.
- Replaced, quoted exactly: `            result = px[:, :n_in].astype(np.float64)`

## A Claude Code prompt that starts with a dash stays the prompt · _v2.3.4 (app/services/claude_code.py terminal_argv)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F4.
- Why: a new Claude Code tab got the prompt as a bare argument after the options, so `- make the sky bluer` or `--help me with layers` went to Claude Code's option parser (unknown option and the tab died, or an option took effect).
- Now: `--` comes before the prompt. Not run: Claude Code is not started here; checked by reading `terminal_argv` and its one caller `open_terminal`.
- Replaced, quoted exactly: `        cmd.append(prompt)`

## Features that need scipy answer 501 naming it · _v2.3.4 (app/routers/merge.py panorama_route, hdr_route; app/routers/remove_find.py find_route)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F1.
- Why: `panorama` (layouts Auto and Reposition), `_ghost_weight` (Merge to HDR with ghost above 0), `_distractions` and `find` import `scipy.ndimage`, and scipy is in no base requirements file (NOTICE lists it only under the frozen ML extra). On a default install the merge routes answered a bare 500 (only ValueError was mapped) and `/api/remove/find` a 500 "Finding people failed: No module named 'scipy'".
- Change: the three routes catch `ModuleNotFoundError` before their other handlers and answer 501 with the feature and `exc.name`. Owner decision left open: add scipy to `requirements.txt` and `requirements_macos.txt` (and move its NOTICE row), or replace the four ndimage calls with OpenCV ones.
- Checked: a scratch app with the two routers (cv2 stubbed, the workers replaced by functions that import scipy, which the venv lacks): each route answers 501 naming scipy. The real paths not run (no OpenCV in the venv).

## mcp --root and --read-root refuse a save or export with no path · _v2.3.4 (setup/mcp_stdio.py CONTROL, outside_roots)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F5.
- Why: `outside_roots` checked only the `path` and `output_path` named in a call. After `open_file` on a file under `--read-root`, `export_image {}` or `save_project {}` made the engine write back to that file with `overwrite: True` (`_agent_call` and `_write_back` in app/routers/mcp.py), replacing a file the person allowed only to be read. `control_call` with `app.open`, `app.save` or `app.export` skipped the check too.
- `CONTROL` maps those three methods to their tools; `outside_roots` checks a control_call's `params` as that tool's arguments, and while any root is set refuses save_project and export_image with no path ("give a path inside" the --root folders). With no roots nothing changes.
- Replaced, quoted exactly: `    args = params.get("arguments") or {}` and `        writing = key == "output_path" or params.get("name") in WRITES`.
- Checked by calling `outside_roots` from a scratch script (read-only open passes, write-back refused, control_call cases refused, odd arguments do not raise); not run against a live engine.

## A DPX or Cineon line padding larger than the file is refused · _v2.3.4 (app/services/dpx.py read; app/services/cin.py read)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F3.
- Why: both readers pad the pixel block to `stride * h` before the reshape and trusted the header's end-of-line padding; for a one-row picture the length check leaves the padding out, so a 2 KB file with padding 0xFFFFFFF0 allocated gigabytes of zeros (MemoryError or the OOM killer).
- Now: right after `stride` is set, `eol > len(data)` raises DpxError and `line_pad > len(data)` raises CinError. For two rows or more the existing length check already bounds the padding. No line was removed.
- Checked: a 2,051-byte DPX with padding 0xFFFFFFF0 or 300,000,000 raises DpxError at once (peak RSS 37 MB), and a Cineon with 0xFFFFFFF0 raises CinError; both still decode with padding 0.

## Window commands over HTTP pass the agent gate; the command line is known by its connection · _v2.3.4 (app/routers/commands.py run; app/routers/mcp.py _agent_call, _from_cli new, _stream_call, mcp)

- Kind: fix · logged 2026-11-11 · review formvis__backend-routers F2, and the orchestrator's handoff from formvis__backend-services (the formvis-cli name).
- Why: `POST /api/commands/{id}` called `mcp._call("run_command", ...)` directly, so any local process (an agent in a shell, or one whose MCP client was denied) ran window commands past the `WINDOW_ONLY` refusal, the Agent Connect switch and deny policy (`agents.admit`), the Ask approval for risky commands (`_risk`, `agents.approval`) and the activity feed. Trigger: `curl -X POST 127.0.0.1:8190/api/commands/terminal.new` once outside agents had been allowed.
- Change: `run` calls `mcp._agent_call(client, "run_command", ...)`, the client named by `_client_of(request, {}, None)` as an MCP call is. The Ask-policy skip that was keyed on the client name `formvis-cli` (which any MCP client can claim in clientInfo) is now the `cli` flag of `_agent_call`, set by `_from_cli`: true only for a plain HTTP call with `X-Formvis-Client: formvis-cli` and no MCP session id or clientInfo (setup/cli.py and cli_offline.py). It covers `convert_file` and `run_command`, which the command line confirms with `--overwrite` and `--yes`.
- Checked: a scratch app with the two routers: agents off refuses, `terminal.new` and `agent.claude.open` are refused as window-only (also from the CLI), each shows in the activity feed as denied; `_from_cli` is false with clientInfo, a session id or a User-Agent only. `tests/test_mcp.py` not run (no OpenCV in the venv).
- Replaced, quoted exactly:
  - `commands.py` `run`: `    task = asyncio.ensure_future(mcp._call("run_command", {"id": cid, "params": body.params if body else {}}))`
  - `mcp.py` `_agent_call`: `        if agents.policy_of(client) == "ask" and not (client == "formvis-cli" and name == "convert_file"):   # the command line names both files and --overwrite itself`

## A key never follows a redirect to another host · _v2.3.4 (app/services/outbound.py _SameOrigin, opener, request; app/services/llm.py _call, chat_stream; app/services/generative.py _post)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F2.
- Why: urllib's default redirect handler copies every header but Content-Length and Content-Type into the redirected request, so a 30x from the language model service, a ComfyUI proxy or a plain-http man in the middle sent `Authorization` (or ComfyUI's sign-in header) to any host it named.
- Now: `outbound.opener` follows a redirect only when scheme, host and port stay the same; otherwise it raises HTTPError with the redirect's code, which each caller already reports as a service error. `outbound.request`, `llm._call`, `llm.chat_stream` and `generative._post` open through it. `generative._download` sends no key and still uses `urlopen`.
- Checked: two local servers: a 302 to another port is refused and the other server sees no request; a same-origin 302 is still followed with its header.
- Replaced, quoted exactly:
  - `outbound.request`: `    return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers or {}, method=method), timeout=timeout)`
  - `llm._call`: `        with urllib.request.urlopen(req, timeout=timeout) as r:`
  - `llm.chat_stream`: `            r = urllib.request.urlopen(req, timeout=180)`
  - `generative._post`: `        with urllib.request.urlopen(request, timeout=180) as response:`

## agents install on Windows writes a Codex config that parses · _v2.3.4 (setup/agents.py ARGS, install_claude, install_codex, install_cursor)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F2.
- Why: `install_codex` wrote `command = "C:\Users\..."`, a TOML basic string with raw backslashes that TOML refuses, so Codex lost its whole config.toml; from a Windows checkout every client was also given the bash script `formvis`, which Windows cannot start.
- `ARGS` (`["mcp"]`) beside `LAUNCH`; on Windows in a checkout `LAUNCH, ARGS = sys.executable, [setup\mcp_stdio.py]`. The Codex block writes both with `json.dumps(..., ensure_ascii=False)`; Claude Code and Cursor take `LAUNCH, *ARGS`. Elsewhere the written config is the same as before.
- Replaced, quoted exactly: `    block = f'[mcp_servers.formvis]\ncommand = "{LAUNCH}"\nargs = ["mcp"]\nstartup_timeout_sec = 90\ntool_timeout_sec = 600\n'` and `    entry = {"command": LAUNCH, "args": ["mcp"]}`.
- Not changed: the CRLF case in the review, because `read_text` gives the regex LF lines. Checked with a scratch run over a CRLF config.toml (Windows and POSIX launchers, tomllib parses, other servers kept, a second run changes nothing); not run on Windows.

## The MCP server, agents and cli start on Python 3.9 · _v2.3.4 (setup/mcp_stdio.py, setup/agents.py, setup/cli.py, setup/cli_offline.py)

- Kind: fix · logged 2026-11-11 · review formvis__setup-scripts F1.
- Why: annotations such as `-> str | None` are evaluated when a function is defined, which needs Python 3.10, so on 3.9 (the macOS /usr/bin/python3 that a GUI client finds first, and the runtime the .mcpb manifest declares) `./formvis mcp`, `agents` and `cli` stopped at import with `TypeError: unsupported operand type(s) for |`.
- Each of the four files now has `from __future__ import annotations` right after its docstring (in cli.py before `HELP`). An ast scan of every setup/*.py found no other 3.10-only syntax.
- Checked with Python 3.9.25: the old mcp_stdio.py raised the TypeError; now `--version`, `agents install --dry-run`, `cli version` and the cli_offline import all run.

## A negative or non-finite FITS axis is refused, no endless loop · _v2.3.4 (app/services/fits.py _num, _data_size)

- Kind: fix · logged 2026-11-11 · review formvis__backend-services F1.
- Why: a header with a negative NAXISn made `_data_size` negative, so `_image_extension` read the primary header again forever (one worker at full CPU, the open never answered). A NAN or INF card made `int(...)` raise ValueError or OverflowError, a 500.
- Now: `_num` raises FitsError for a value that is not finite; `_data_size` raises FitsError ("The FITS header gives a negative size.") for a negative NAXIS, NAXISn, GCOUNT or PCOUNT.
- Checked: the reviewer's repro on a copy of the module raises FitsError at once for both headers; a valid 2 by 2 file still reads.
- Replaced, quoted exactly:
  - `_num`: `        return float(cards[key].replace("D", "E").replace("d", "e"))`
  - `_data_size`: `    count = 1 if naxis else 0` / `    for i in range(1, naxis + 1):` / `        count *= int(_num(cards, f"NAXIS{i}"))` / `    size = abs(int(_num(cards, "BITPIX"))) // 8 * int(_num(cards, "GCOUNT", 1)) * (count + int(_num(cards, "PCOUNT", 0)))`

## Version only · _v2.3.3

No engine code changed in 2.3.3 (`frontend/HASHOUT_LOG.md` has the changes). The full engine suite ran on an archive copy: 316 passed, 9 skipped (u2net, lama-inpaint, ai-upscale and sam2 models not downloaded; three macOS-only layout tests), and `test_readme.py::test_the_readme_matches_the_code` failed there only because the copy had no `.git` for `git ls-files` (it passes once a repository exists). Note for e2e: the engine's LocalGuard accepts window origins on 5190 and 5191 only (`window_origins()` in `app/core/config.py`, or FORMVIS_CORS_ORIGINS), so a dev server on another port makes the agent and MCP tests time out. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "2.3.2"
version = "2.3.2"
version = "2.3.2"
 "version": "2.3.2",
```

## Version only · _v2.3.2

No engine code changed in 2.3.2: the changes are in the window (`frontend/HASHOUT_LOG.md`). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "2.3.1"
version = "2.3.1"
version = "2.3.1"
 "version": "2.3.1",
```

## Version only · _v2.3.1

No engine code changed in 2.3.1: the changes are in the window (`frontend/HASHOUT_LOG.md`). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "2.3.0"
version = "2.3.0"
version = "2.3.0"
 "version": "2.3.0",
```

## Version only · _v2.3.0

No engine code changed in 2.3.0: the paint-tool and Layers panel changes are all in the window (`frontend/HASHOUT_LOG.md`). 2.1.1 and 2.2.0 changed no engine code either and left no entry here. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "2.2.0"
version = "2.2.0"
version = "2.2.0"
 "version": "2.2.0",
```

## Form extensions: list, stamp, files and the portal link · _v2.1.0 (app/services/formext_host.py new, app/routers/extensions.py new, app/main.py, app/core/local_guard.py, app/routers/mcp.py; setup/cli.py, formvis)

- Why: the Form Extension Contract, API 1. `app/services/formext_host.py` is the kit's resolver copied unchanged (Apache-2.0, NOTICE row): FormPortal's root, `enabled.json` and `dev.json` under `extensions/formvis/`, manifest checks with the kit's refusal messages, `file_for` and `headers_for`.
- `app/routers/extensions.py`: `GET /api/extensions` (the rows with `base` `/api/extensions/files/{id}/{version}/`, the root and `stamp`; `?reload=1` resolves again), `GET /api/extensions/stamp` (the two files' times, what the window polls every 2 s), `GET|HEAD /api/extensions/files/{id}/{version}/{path}` (404 with no detail for anything `file_for` refuses: outside the folder, a symlink, a type not in the list, a refused or unknown extension or version), `POST /api/extensions/portal` (opens `formai://extensions?product=formvis` with the system opener; 501 when there is none). The resolved list is cached by the root and the stamp.
- Isolation: the window is COOP same-origin and COEP credentialless (`IsolateWindow`, which skips `/api`), and a framed document under COEP must send COEP itself, so every extension file answer adds `Cross-Origin-Embedder-Policy: credentialless` to the kit's headers (CSP for HTML, nosniff, no-store, CORP cross-origin, ACAO *). The 404s carry the kit's headers too.
- `LocalGuard`: the frame is sandboxed without same-origin, so its requests come with `Origin: null` or `sec-fetch-site: cross-site` and were refused; `_extension_file` lets GET and HEAD under `/api/extensions/files/` through on a loopback host only. Everything else under `/api/extensions` keeps the guard.
- MCP: `extensions_list` and `extension_command` (the window answers them, with its consent). CLI: `./formvis cli extensions [list] | run <id> <command> key=value ...`. The tool's words say a headless command stops after 120 s with no pending request (the kit's idle clock) and the call waits at most 10 minutes (`_ask(..., 600)`).
- `setup/agents.py` `_catalogue` leaves out `ext.*` and `panel-ext-*` ids, so a window that has extensions installed when `agents sync` reads its catalogue does not write them into `commands.md` and `command-map.md` (extensions are never part of the app).
- Replaced, quoted exactly:
  - `setup/agents.py`: `    rows = [c for c in rows if not str(c.get("id", "")).startswith(("plugin.", "recent-")) and c.get("kind") != "plugin"]`
  - `mcp.py` `extension_command`: `... and a refusal fails. Waits for the extension to finish, at most 120 seconds.",`
  - `local_guard.py`: `        if self._permitted(headers):`
  - `setup/cli.py`: `            "jobs": jobs_cmd, "serve": serve_cmd, "version": version_cmd, **{n: offline(n) for n in ("stack", "contact", "fit", "photomerge", "hdr")}}`
  - `formvis`: `  cli list|describe|run|process|batch|droplet|info|convert|jobs|serve|version  the command catalogue of the open window: list [text], describe <id>, run <id> key=value ...; process <files|folder> --action NAME (file in, file out); droplet <action> (a script to drop files onto); info <file> and convert <in> <out> need only the engine; jobs list|cancel; serve (JSON lines on stdin and stdout); each takes --help`

## The Python-choice tests hide the runner's own Pythons · _v1.99.7 (backend/tests/test_setup_python_pick.py fake_bin)

- Why: 1.99.6's CI `test` job failed on main (082bddcf) in `test_an_intel_mac_with_only_python_3_14_is_told_why`. Ubuntu has `/usr/bin/python3` and `python3.12`; with PATH `<fakes>:/usr/bin:/bin` and only a fake python3.14, `cv_python` found the real 3.12, made a real venv and pip stopped on the missing `requirements.txt`. On macOS `/usr/bin/python3` is 3.9, so it passed here.
- `fake_bin` now writes stubs that exit 1 for `python3`, `python` and every `python3.10` to `python3.15` the test did not ask for. Checked in `python:3.12-slim` (Linux): 9 passed.

## The backend installer takes its Python from cv_python, so Intel Macs get 3.13 or 3.12 · _v1.99.6 (backend/oc_install; setup/lib.sh cv_python_ok, cv_python)

- Why: formcompiler's Intel Mac build of 1.99.4 (run 42119387492, macos-x64) still made `backend/venv` with Python 3.14 and stopped on `rawpy==0.25.1`. 1.99.4 put the Intel Mac ceiling (3.13) in `cv_python`, but `backend/oc_install`, which `./formvis install` reaches through `setup/install_all`, had its own loop (`python3.14 python3.13 python3.12 python3 python`, accepting any 3.12 or newer) and took python3.14 from Homebrew. The formcompiler pip cache holds only pip's `wheels` folder, not a venv, and it missed on that run, so the venv was new.
- `setup/lib.sh`: the version test moved out of `cv_python` into `cv_python_ok EXE` (3.12 or newer; 3.12 to 3.13 when `uname -s` is Darwin and `uname -m` is x86_64). `cv_python` walks the same list and calls it.
- `backend/oc_install` sources `../setup/lib.sh` and creates the venv with `cv_python`. An existing venv whose `bin/python` (or `Scripts/python`) fails `cv_python_ok` is removed and made again; on every machine but an Intel Mac that only happens for a venv older than 3.12. `backend/oc_install.bat` is unchanged (Windows).
- Tests: `backend/tests/test_setup_python_pick.py` fakes `uname` and python3.14, 3.13 and 3.12 on PATH and runs the real `cv_python` and `oc_install`; four of its nine fail on 1.99.5's scripts. #18 (merged into 1.99.5) skips rawpy on an Intel Mac with Python 3.14; with 3.13 or 3.12 chosen here, an Intel Mac installs rawpy 0.25.1 again, so camera RAW works there.

## The macOS engine ships without links, so Apple notarizes it · _v1.99.5 (setup/freeze_backend flatten_engine, sign_engine verify; tests/test_macos_engine_layout.py)

- Why: the first Developer ID build (formcompiler run 42119387492, job desktop / macos-arm64) failed notarization, submission 210a28f1-394a-42cd-b194-ec2e1b017a5b, status Invalid, with two issues, both "The signature of the binary is invalid." (arm64): `Contents/Resources/engine/_internal/Python` and `Contents/Resources/engine/_internal/Python.framework/Python`. Every other one of the engine's 112 Mach-O files passed.
- Cause: PyInstaller 6 collects a framework Python (Homebrew 3.14 on the runners) as `_internal/Python.framework/Versions/3.14/Python` with links `_internal/Python`, `Python.framework/Python`, `Python.framework/Resources` and `Versions/Current` (PyInstaller/utils/osx.py and building/build_main.py). `sign_engine` finds files with `find -type f`, so it signed only the real library, and codesign bound that signature to the framework's Info.plist. tauri-bundler's `copy_resources` walks the folder without following links, skips anything that is a folder once links are followed, and `fs::copy`s the rest (tauri-utils resources.rs `next_current_iter`, tauri-bundler fs_utils.rs `copy_file`): the two linked files became plain copies of the library, the linked folders were dropped, and outside the framework the copies fail with "invalid Info.plist (plist or signature have been modified)".
- `flatten_engine` runs right after the engine folder is copied out of `dist-engine`, before signing and `--selfcheck`: it copies the library to `_internal/Python` (the file PyInstaller's bootloader dlopens, by the name `Python`), removes `Python.framework`, ad hoc signs the copy so `sign_engine` re-signs it, and turns every other link into the file or folder it points at. It stops the build if a link survives, if another `.framework` is present, or if any Mach-O file still links Python.framework. The folder Tauri copies is then the folder that was signed and self-checked. `sign_engine` now verifies with `--strict`.
- `tests/test_macos_engine_layout.py` (3 tests, macOS only) builds PyInstaller's framework layout with a real Mach-O file, runs `flatten_engine` from the script, and checks that no link or framework is left, that `_internal/Python` is a real file with a valid signature, that linked files and folders keep their contents, and that another framework stops the build.
- Verified: a PyInstaller 6.22.3 one-folder build of a script importing ssl, sqlite3, json and ctypes under Homebrew Python 3.14.3, ad hoc signed with hardened runtime and `src-tauri/entitlements.plist`, then copied the way Tauri copies resources. Without the change `codesign --verify --strict` fails on exactly the two files Apple named; with it every Mach-O file verifies, the copy is identical to the source and the program runs. `python -m pytest tests/test_macos_engine_layout.py` 3 passed. Not verified: notarization itself and the full engine under the Developer ID, which only formcompiler can run.

```text
  for f in "${files[@]}"; do codesign --verify "$f" || cv_die "engine file failed its signature check: $f"; done
__version__ = "1.99.4"
version = "1.99.4"
version = "1.99.4"
 "version": "1.99.4",
```

## Packaging finds the FormVis bundles; update feed in the download store · _v1.99.2 (setup/package_desktop.py product_name, product_names, find_entry, macos_app, deb_data_dirs, cmd_mac_archive, cmd_notarize, cmd_linux_tar, cmd_portable_macos, cmd_zsync_info; src-tauri/tauri.conf.json plugins.updater.endpoints, bundle.linux.appimage.files; tests/test_package_desktop.py)

- Why: 1.99.1 set productName to FormVis. tauri-bundler 2.9.4 (tauri-cli 2.11.4) names the bundles after productName: `bundle/deb/FormVis_<version>_<arch>/data` (debian.rs `package_base_name`), `FormVis_<version>_<arch>.AppImage` (linuxdeploy.rs `appimage_filename`), `FormVis.app` (macos/app.rs). The program inside keeps the Cargo package name (`formvis`, `formvis.exe`): tauri-cli renames it only when `mainBinaryName` is set (interface/rust/desktop.rs `rename_app`). `linux-tar` globbed `formvis_*_<debarch>/data`, which never matches on Linux, so every Linux release job would have stopped there; `zsync-info` printed a `formvis_*` pattern that matches no AppImage `.zsync`. On macOS the lower-case lookups worked only because the disk ignores case.
- Every bundle lookup takes the name from tauri.conf.json `productName` and then the old lower-case name, compared exactly (`find_entry` lists the folder; `os.path.isfile` ignores case on macOS). `mac-archive` still writes `formvis_<arch>.app.tar.gz`, the name `FEED_TARGETS` and formcompiler's feed expect. The portable macOS zip now holds `FormVis.app`. Windows and MSIX keep `formvis.exe`, which is the binary's real name.
- AppImage update information: `gh-releases-zsync|nodemode-dev|formvis|latest|FormVis_*_ARCH.AppImage.zsync`, the newest release on this repository, where the AppImage and its `.zsync` sit side by side under the build's names (formcompiler's registry sets `file_names` to `app`). The `zsync|<url>` form was not used: it names one fixed file, every `.zsync` carries its version in the name and points at its AppImage beside it, and the store's `updates/` folder holds the `.zsync` files without the AppImages. Dropping the information was the other option; an empty `LDAI_UPDATE_INFORMATION` from formcompiler's setup step is not something formvis controls. The app's own updater is Tauri's and does not use it.
- `tauri.conf.json` names `https://dl.formai.studio/formvis/updates/latest.json`, the endpoint formcompiler already writes into its builds from `FORMCOMPILER_PUBLIC_BASE` (`scripts/tauri_config.py`), instead of the `formvis-updates` release on the private formcompiler.
- The AppImage did not start: "Error: Error executing 'formvis-launch': No such file or directory". tauri-bundler writes the one desktop file from `deb.desktopTemplate` for the deb and the AppImage alike, and linuxdeploy's AppRun runs its `Exec=formvis-launch` from the AppDir's `usr/bin`, but only the deb's `files` carried that script. `bundle.linux.appimage.files` now puts `packaging/linux/formvis-launch` at `/usr/bin/formvis-launch` in the AppImage too. Inside the AppImage it finds `formvis` beside itself and no `libcheck` (the deb-only `/usr/share/formvis/libcheck` is absent), so it starts the program without the library check; the AppImage bundles its libraries, so that check would only mislead there. This was on main before the rename.
- `tests/test_package_desktop.py` (12 tests) builds the deb staging tree and the macOS archive under both names, and checks that the AppImage carries the program its menu entry runs; seven fail on the 1.99.1 script on Linux (six on macOS, whose disk ignores case) and two on the 1.99.1 tauri.conf.json.
- Verified: a real `tauri build --bundles deb,appimage` (tauri-cli 2.11.4, Rust 1.99.1, ubuntu:22.04 arm64 in Docker, stub frontend and engine) wrote `bundle/deb/FormVis_1.99.1_arm64/data` (usr/bin `formvis`, `formvis-engine`, `formvis-launch`) and `bundle/appimage/FormVis_1.99.1_aarch64.AppImage`. Against that tree the 1.99.1 `linux-tar --arch arm64 --debarch arm64` printed "no deb data folder for arm64" and exited 1; this one wrote `formvis-linux-arm64.tar.gz` with `usr/bin/formvis`. The old zsync pattern does not match `FormVis_1.99.1_aarch64.AppImage.zsync`, the new one does, and the AppImage's `.upd_info` section holds the new value. The first AppImage stopped with the Exec error above; rebuilt with `appimage.files` it reached the program (GTK init without a display, and under xvfb-run it ran). No `.zsync` was written there because the container has no zsyncmake. `pytest tests` with Python 3.12: 4 failed, 304 passed, 6 skipped; the 4 are the known macOS-only failures (data folder order, two disk stats, test_llm keyring) and fail the same on main.

```text
__version__ = "1.99.1"
"""Packaging steps for the formvis desktop release, called by formcompiler (nodemode-ai/formcompiler).
in this order and drafts the release formvis-vX.Y.Z on its own release page. Steps run from the repository root.
  feed --tag formvis-vX.Y.Z --base-url https://github.com/nodemode-ai/formcompiler/releases/download/formvis-vX.Y.Z/ --dir bundles
AppImage update information. The old value was gh-releases-zsync|owner|repo|latest|formvis_*_ARCH.AppImage.zsync.
Under formcompiler set LDAI_UPDATE_INFORMATION to the output of zsync-info --appimage ARCH, which is
gh-releases-zsync|nodemode-ai|formcompiler|formvis-updates|formvis_*_ARCH.AppImage.zsync
The tauri.conf.json updater endpoint is https://github.com/nodemode-ai/formcompiler/releases/download/formvis-updates/latest.json
so formcompiler must also publish the newest latest.json, signatures and AppImage zsync files to the formvis-updates release.
ZSYNC_OWNER = "nodemode-ai"
ZSYNC_REPO = "formcompiler"
ZSYNC_TAG = "formvis-updates"
    for name in ("formvis.app.tar.gz", "formvis.app.tar.gz.sig"):
        src = os.path.join(folder, name)
        if os.path.isfile(src):
            os.replace(src, os.path.join(folder, name.replace("formvis", "formvis_" + args.arch, 1)))
    run(["spctl", "-a", "-t", "exec", "-vv", os.path.join(args.release_dir, "bundle", "macos", "formvis.app")])
    data = sorted(glob.glob(f"src-tauri/target/release/bundle/deb/formvis_*_{args.debarch}/data"))
    run(["ditto", "-c", "-k", "--keepParent", os.path.join(args.release_dir, "bundle", "macos", "formvis.app"),
         f"formvis-portable-macos-{args.arch}.zip"])
    print(f"gh-releases-zsync|{ZSYNC_OWNER}|{ZSYNC_REPO}|{ZSYNC_TAG}|formvis_*_{args.appimage}.AppImage.zsync")
version = "1.99.1"
version = "1.99.1"
 "version": "1.99.1",
      "endpoints": ["https://github.com/nodemode-ai/formcompiler/releases/download/formvis-updates/latest.json"]
```

## Keys move on first use again, 1.98.8 Keychain keys are found, keys.json through a unique temp file · _v1.98.9 (app/services/secrets.py get, _ask, _keep, _ask_once, _index_write, _index_set, _index_drop, put, delete; tests/conftest.py fresh_secrets; tests/test_secrets.py)

- Why: the review of the change below found that `get` stopped moving plaintext keys into the password store, so a key in `generative.json` (falKey), `llm.json` (key and keys), `huggingface_token.txt` or `comfyui_auth.json` (secret) stayed in plain text for good; that keys saved in the Keychain by 1.98.8 or earlier showed as not set and failed every use; that a refused read put the name in `_asked`, so status kept saying "set" while every use in the session read nothing; and that `_index_write` used the fixed name `keys.tmp`, so two writers raced and a planted `keys.tmp` symlink sent the index to another file.
- `get` order, under `_lock`: a key held this session; no password store at all, the file copy (unchanged fallback); a name `keys.json` lists, the password store; else the file copy, which `_keep` moves to the password store (write, read back, `keys.json` entry, then the file copy goes) and returns; else `_ask_once`, the 1.98.8 path. The first-use rule of the change below stands: only `get`, `put` and `delete` reach the store, and `summary` still never does. A use with no saved key at all asks the store once a session for the 1.98.8 item (a read of a missing item shows no prompt).
- 1.98.8 path (`_ask_once`): for a name `keys.json` does not list and no file holds, one read a session; a key found is held and gets a `keys.json` entry (last four only, 0600), so later status checks show it without asking. An answered empty read goes in `_asked`; a refused or failed read does not.
- Retry rule (chosen as the simplest that keeps status and use in step): `_ask` tells an answer from a refusal. A refusal (the person chose Deny, the store failed) is not remembered, so the next use asks again and Allow then works; status keeps saying "set", which is true. An answered empty read for a name `keys.json` lists means the item is gone: the entry is dropped (status says not set) and the name goes in `_asked`. `_asked` now holds only names with no entry and no key; `put` and `delete` clear it.
- `_index_write`: `tempfile.mkstemp` in the data folder (prefix `.keys-`), chmod 0600 before writing, `os.replace`; on any failure the temp file is removed and the error raised. `_index_set` and `_index_drop` build a new dict rather than popping from the one read.
- `put` reuses `_keep`; a failed keep drops the entry and writes the file, as before.
- Holding `_lock` across a password-store read means a Keychain prompt blocks other saves and uses until answered; it also stops two first uses moving the same file key twice.
- Not changed, for the owner: the plaintext fallback where no password store exists; `PUT /api/llm/rows/{id}` with a new `base_url` then chat, and the ComfyUI target routes, send a saved key to any server a local caller names; the ComfyUI 401 and 403 probe; Windows and Linux stores are readable by any process of the same user; pywin32-ctypes is not in NOTICE.md.
- Tests: `tests/conftest.py` `fresh_secrets` (autouse) gives `secrets._held` and `_asked` fresh values for every test, so no key leaks between tests. `tests/test_secrets.py` uses the in-memory store with a call record and `refusals`: one migration test per plaintext file (moved, file copy gone, `keys.json` last four only), the 1.98.8 path, one read a session for a name with no key, zero store calls from every status endpoint before and after migration, a refused read retried, a vanished item no longer set, and a planted `keys.tmp` symlink and directory that no longer redirect or stop a save. All ten fail on the code below.

```python
def _index_write(d: dict) -> None:
    path = _index_path()
    temp = path.with_suffix(".tmp")
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(d, f)
    os.replace(temp, path)


def get(name: str, file_read, file_clear) -> str | None:
    """The key called `name`, for a feature about to use it. The password store is asked only for a key saved there
    through `put`; a file copy stays in its file until the key is saved again. `file_clear` is kept for the callers."""
    if _entry(name) is None or name in _asked:
        return file_read()
    if name in _held:
        return _held[name]
    kr = _store()
    value = None
    if kr:
        try:
            value = kr.get_password(SERVICE, name)
        except Exception:
            value = None
    if value:
        _held[name] = value
        return value
    _asked.add(name)
    return file_read()
```

## The Keychain is reached only after Save, Remove, or a feature that uses a saved key · _v1.98.9 (app/services/secrets.py get, summary, put, delete, keys.json; status in generative, fal_run.listing, llm, model_manager token, comfyui_auth, providers.has_key; routers/comfyui.py status probe)

- Why: the first local desktop build (ad hoc signed) asked for Keychain access the moment it opened, with no key entered and no explanation. Every status check read the key itself: `generative.status` (last four, refused flag), `fal_run.listing`, `llm.status` and each row's `_row_public`, the Hugging Face token state, `comfyui_auth.status`, and the generators catalogue's `ready`. The window calls them on open, and the title bar's ComfyUI dot polls `/api/comfyui/status` (sign-in headers included) every 30 seconds. `get` also moved a file key into the store on first read, an unprompted write. macOS ties a Keychain item to the signature of the program that made it, and an ad hoc engine has a new identity each build, so each read asked. To a person it looks like an app collecting data.
- The rule now: the password store is asked only when the person saves or removes a key, or runs a feature that needs a key they saved. `keys.json` in the data folder (0600) records which keys `put` saved to the store and their last four characters, never a key. `get` asks the store only for a name in it; otherwise it reads the file copy. `summary(name, file_read)` answers status checks from what this session already holds, the file copy, or `keys.json`, and never asks the store. `_held` keeps a key read or saved this session, so later checks and uses in that session do not ask again; `put` and `delete` update it.
- File keys stay in their files until saved again (no migration on read). Keys saved in the Keychain by 1.98.8 or earlier are not in `keys.json`, so they show as not set until saved once more; the Keychain item stays until then, and the save overwrites it.
- `delete` runs only when the person removes a key (Clear, Forget, removing a model row, None for ComfyUI sign-in) and always asks the store, so Remove also clears a key an earlier version saved there that `keys.json` does not name. Deleting an item that is not there shows nothing.
- `put` writes `keys.json` before it clears the file copy, so a failed index write leaves the key in its file. `put` and `delete` hold one lock around the read, change and write of `keys.json`. A non-dict entry in `keys.json` counts as no entry. A name the store had nothing for (or refused) is not asked again in that session until it is saved (`_asked`).
- The ComfyUI check counts a 401 or 403 as reachable only when a sign-in mode is set and its secret saved.
- ComfyUI connection check: `headers(probe=True)` signs in only with a secret held this session or in the file. Unsigned, a 401 or 403 from a server that has a sign-in set up counts as reachable; jobs still sign in through `_secret()`.
- `model_manager.download` checks the host before reading the Hugging Face token, so a mirror download never reaches the store.
- `tests/test_secrets.py`: the one test that asserted the old move-on-read (`test_an_old_file_key_moves_to_the_store`) now asserts the file key stays put and the store is not asked (`test_an_old_file_key_stays_in_its_file_and_the_store_is_not_asked`). The other three pass unchanged.
- Checked here: full backend suite (286 passed, 6 skipped for model downloads); a recording store over the real app: window-open endpoints (`/api/generative/status`, `/api/llm/status`, `/api/models/token`, `/api/comfyui/auth`, `/api/comfyui/status`, `/api/generate`, `/api/fal/models`) made 0 calls fresh, with 1.98.8 Keychain items present, after saves, and after a restart; three dot polls 0; saving four keys 8 (write and read-back each); a first use 1 read, a second 0; Remove 1 delete; `keys.json` mode 0600 with no secret in it. Also: Remove of a key saved by 1.98.8 deleted the item; 20 concurrent saves all reached `keys.json` with no stray temp file; a malformed `keys.json` left the status endpoints at 200; a saved name missing from the store was read once over five uses. An independent review of the diff found no path that reaches the store on opening or in a status check. Not yet run in a built Mac app.

```python
def get(name: str, file_read, file_clear) -> str | None:
    """The key called `name`: from the password store, moving a file copy there first if there is one."""
    kr = _store()
    if not kr:
        return file_read()
    try:
        value = kr.get_password(SERVICE, name)
    except Exception:
        value = None
    if value:
        return value
    legacy = file_read()
    if legacy:
        try:
            kr.set_password(SERVICE, name, legacy)
            if kr.get_password(SERVICE, name) == legacy:
                file_clear()   # moved, and read back before the file copy goes
        except Exception:
            pass
    return legacy
```

## The macOS desktop build compiles OpenCV without FFmpeg · _v1.98.8 (setup/opencv_macos; setup/install_desktop; setup/freeze_backend GPL guard message)

- Why: `./build_app` on macOS stopped at the freeze with "GPL FFmpeg library in the engine: dist-engine/formvis-engine/_internal/cv2/.dylibs/libx264.164.dylib". The guard (1a8249b4, 1.96.7) assumed macOS builds install OpenCV from source, but only formcompiler did; `backend/oc_install` installs the PyPI wheel, and every macOS arm64 wheel checked (4.14.0.94 and 5.0.0.93) bundles libx264, libx265, librubberband, libvidstab and libpostproc. No wheel on PyPI avoids them, so the guard stopped every local build.
- `setup/opencv_macos` is new and macOS only (it exits at once elsewhere). It finds the installed `cv2` folder, and if any of the five GPL libraries is in it, reinstalls the same `opencv-python-headless` version from source with `CMAKE_ARGS=-DWITH_FFMPEG=OFF` (an existing `CMAKE_ARGS` is kept after it), `--no-deps --force-reinstall`, then checks again and stops if a GPL part is still there. A cv2 already built without FFmpeg passes in well under a second. pip keeps the built wheel in its cache, so the compile happens once per OpenCV version.
- `setup/install_desktop` runs it after the desktop requirements, so `./build_app` and `./formvis install-desktop` both repair an existing venv. `./formvis install` (dev mode) still takes the wheel: nothing is distributed from it.
- Nothing in the engine reads video through OpenCV (no `VideoCapture` or `VideoWriter` in `backend/app`); video goes through the separate ffmpeg binary (`routers/video.py`, `app/ffmpeg_fetch.py`), so an OpenCV without FFmpeg loses no feature.
- The freeze guard stays as the backstop; its message now names `setup/opencv_macos` in place of a hand-typed `pip` line that reinstalled every requirement.
- Checked here: `bash -n` on the three scripts; with `uname -s` stubbed to Darwin, a fake cv2 carrying `libx264` and a stub pip, the script called `pip install --force-reinstall --no-deps --no-binary opencv-python-headless opencv-python-headless==5.0.0.93` with `CMAKE_ARGS=-DWITH_FFMPEG=OFF -DBUILD_opencv_dnn=OFF`, a clean cv2 skipped the build, and Linux exited 0. Not yet run on a Mac.

```text
  [ -z "$gpl" ] || cv_die "GPL FFmpeg library in the engine: $gpl. Reinstall opencv from source without FFmpeg: PIP_NO_BINARY=opencv-python,opencv-python-headless CMAKE_ARGS=-DWITH_FFMPEG=OFF pip install --force-reinstall -r requirements_macos.txt"
```

## The README's line counts follow the code again · _v1.98.7 (README.md Stack line; tests/test_readme.py)

- Why: `tests/test_readme.py` failed on main at 1.98.6: "Python: README says 21,800, the code has 22,512". The ffmpeg fetch (`app/ffmpeg_fetch.py`, `app/ffmpeg_record.py`) took the engine past the 3 percent band. The Stack line now carries the figures `python3 setup/line_counts.py` prints: about 166,800 lines of TypeScript, 2,400 of CSS, 22,500 of Python and 6,700 of Rust.
- No engine code changed.
- Verified: `python3 setup/line_counts.py` prints the new sentence; `tests/test_readme.py` passes.

```text
about 163,000 lines of TypeScript, 2,400 of CSS, 21,800 of Python and 6,600 of Rust
__version__ = "1.98.6"
version = "1.98.6"
 "version": "1.98.6",
```

## ffmpeg arrives on first run, from formcut-binaries · _v1.98.6 (app/ffmpeg_fetch.py, app/ffmpeg_record.py, app/main.py ffmpeg_fetch.start)

- `app/ffmpeg_fetch.py` and `app/ffmpeg_record.py` are new and identical in formvis, formvfx, formwav, formlit, formpromo and formDAM. ffmpeg stays external, as formcut's does: nothing is bundled. When no ffmpeg is on PATH, the frozen engine downloads, in a background thread, the LGPL build pinned in `ffmpeg_record.py` (release 7.1.5-2, the record formcut carries) from `nodemode-dev/formcut-binaries`, checks every file for the host triple against its SHA-256 before placing any, and installs it in the shared per-person folder `formcut-binaries/ffmpeg-7.1.5-2` (Application Support on macOS, LOCALAPPDATA on Windows, XDG_DATA_HOME or ~/.local/share on Linux), so the family downloads it once. The programs get their plain names and the folder goes first on PATH, so `routers/video.py` (FORMVIS_FFMPEG, then PATH) finds it with no change.
- `main.py` calls `ffmpeg_fetch.start()` after the MIME lines. An ffmpeg already on PATH is used and nothing is fetched. Outside a frozen build nothing is fetched unless `FORM_FFMPEG_AUTO=1`, so tests never reach the network; `FORM_FFMPEG_AUTO=0` turns it off in a desktop build, and `FORMCUT_FFMPEG_RELEASE` points at a mirror, as in formcut. Archives exist for macOS (Apple silicon and Intel), Linux x86_64 and Windows x86_64; Linux and Windows on ARM keep using an installed ffmpeg.
- Checked here against the real release: the pins equal formcut-binaries' `ffmpeg-licence.json`; the fetch downloaded, verified and installed the Linux archive and `ffmpeg -version` ran from the new PATH entry (7.1.5, no `--enable-gpl` or `--enable-nonfree`); a tampered hash installed nothing; with no ffmpeg on PATH and auto on, `start()` fetched in its thread; not frozen and no variable, it fetched nothing. Not run in a built desktop app.

## .js, .mjs and .css keep their types on Windows · _v1.98.6 (app/main.py, the three mimetypes.add_type calls after the last import)

- Python's `mimetypes` takes file types from the Windows registry (`HKEY_CLASSES_ROOT\.js`, value `Content Type`) over its own table, and some installers and editors set `.js` to `text/plain`. On those PCs the engine served the built window's scripts as `text/plain`, WebView2 refused every module script under strict MIME checking, and the desktop window stayed blank; macOS, Linux, dev mode (Vite serves the page) and Windows PCs with the default value never showed it.
- The three calls pin `.js` and `.mjs` to `text/javascript` and `.css` to `text/css`, which covers `StaticFiles`, `FileResponse` and any direct `guess_type`. They sit after the last import, not above the imports: a module that re-reads the registry while importing cannot undo them, and no import follows a statement (E402). They look redundant off Windows; keep them.
- Repro on a Windows PC: `reg add "HKCU\Software\Classes\.js" /v "Content Type" /d "text/plain" /f`, then launch the rebuilt app (`formvis.bat desktop build`); restore with `/d "text/javascript"`.
- Checked here: with the table poisoned to `text/plain` for js, mjs and css through `mimetypes.init(files=...)`, the three calls return `text/javascript`, `text/javascript` and `text/css`; `py_compile` passes. Not yet run on a Windows PC.

## The desktop app asks for macOS 14, which its engine needs · _v1.98.5 (src-tauri/tauri.conf.json bundle.macOS.minimumSystemVersion, packaging/homebrew/formvis.rb)

- `minimumSystemVersion` was 11.0 (12.0 until 1.90.7, lowered without a reason recorded), the Homebrew cask said Monterey and formcompiler's catalog says macOS 12. None of them held for the engine that ships: `requirements_macos.txt` is unpinned, and on the macOS 15 runners pip takes NumPy's `macosx_14_0` wheels (built on Accelerate, NumPy 2.0 and later), which load only on macOS 14 and newer; recent ONNX Runtime wheels ask for 13 or 14 as well. An app that opened on 11 or 12 would start an engine that fails at `import numpy`.
- So the app now says 14.0, which also becomes formcompiler's `MACOSX_DEPLOYMENT_TARGET` for the Rust shell and for OpenCV built from source, and the cask says Sonoma. Going lower would need NumPy's `macosx_11_0` OpenBLAS wheels forced and every other wheel checked; not done.
- Verified: `src-tauri/tauri.conf.json` parses. The wheel tags are from NumPy's and ONNX Runtime's published wheel names, not from a build here.

```text
      "minimumSystemVersion": "11.0",
  depends_on macos: ">= :monterey"
```

## Post-build signing steps leave Tauri's and formcompiler's work alone · _v1.98.5 (setup/package_desktop.py cmd_notarize, cmd_portable_windows, cmd_config)

- `notarize` (formcompiler's macOS post-build when APPLE_ID, APPLE_PASSWORD and APPLE_TEAM_ID are set): Tauri already signs, notarizes and staples `formvis.app` during the build, and formcompiler's own step after post-build notarizes any dmg not yet stapled. The subcommand now returns at once without `APPLE_SIGNING_IDENTITY` (formcompiler sets it in post-build only when its build keychain holds the identity; an ad hoc build cannot be notarized, and it used to submit one anyway). With it, `spctl` checks the app first, then each dmg in `bundle/dmg` is skipped when `stapler validate` passes, signed with the identity and a timestamp when `codesign --verify` fails, then submitted, stapled and validated, the same rule as formcompiler's step, which then sees it stapled and skips it.
- Windows: formcompiler signs Windows builds itself (its `tauri.windows.conf.json` sign command or the certificate thumbprint it passes in `--config`, and its signing step for the zips). `portable-windows` no longer re-signs the copied exes with `Set-AuthenticodeSignature` (they are the ones Tauri signed in the release folder), and `config`, which formcompiler does not call, no longer adds `certificateThumbprint`. `shell_name` was only used by that signing and is gone. The docstring says so.
- Verified: `python3 -m py_compile setup/package_desktop.py`. Not run here: notarize and portable-windows need macOS and Windows.

```text
  2. Windows only, when WINDOWS_CERTIFICATE is set: import the base64 PFX with WINDOWS_CERTIFICATE_PASSWORD into
     Cert:\\CurrentUser\\My and export its thumbprint as WINDOWS_CERT_THUMBPRINT
  6. macOS: mac-archive, then notarize when APPLE_ID, APPLE_PASSWORD and APPLE_TEAM_ID are all set
def shell_name():
    return shutil.which("pwsh") or shutil.which("powershell") or "powershell"
    if os.environ.get("WINDOWS_CERT_THUMBPRINT"):
        bundle["windows"] = {"certificateThumbprint": os.environ["WINDOWS_CERT_THUMBPRINT"]}
def cmd_notarize(args):
    env = os.environ
    for dmg in sorted(glob.glob(os.path.join(args.release_dir, "bundle", "dmg", "*.dmg"))):
        run(["xcrun", "notarytool", "submit", dmg, "--apple-id", env["APPLE_ID"], "--password", env["APPLE_PASSWORD"],
             "--team-id", env["APPLE_TEAM_ID"], "--wait"])
        run(["xcrun", "stapler", "staple", dmg])
        run(["xcrun", "stapler", "validate", dmg])
    run(["spctl", "-a", "-t", "exec", "-vv", os.path.join(args.release_dir, "bundle", "macos", "formvis.app")])
    return 0
    thumb = os.environ.get("WINDOWS_CERT_THUMBPRINT")
    if thumb:
        script = (
            "$cert = Get-Item \"Cert:\\CurrentUser\\My\\$env:WINDOWS_CERT_THUMBPRINT\"; "
            "Get-ChildItem \"" + out.replace("\\", "/") + "/*.exe\" | ForEach-Object { Set-AuthenticodeSignature -FilePath $_.FullName "
            "-Certificate $cert -HashAlgorithm SHA256 -TimestampServer http://timestamp.digicert.com | Out-Null }"
        )
        run([shell_name(), "-NoProfile", "-NonInteractive", "-Command", script])
```

## The macOS engine folder: every Mach-O signed with the hardened runtime, a secure timestamp and the entitlements · _v1.98.5 (setup/freeze_backend sign_engine)

- On macOS the engine is a PyInstaller one-folder build that `tauri.macos.conf.json` adds to the app as the `engine` resource. Tauri signs the app and its externalBin sidecars but not resources, and notarization refuses the app if any Mach-O inside lacks the hardened runtime, a secure timestamp or a Developer ID signature. formcompiler now imports the Developer ID certificate into a build keychain before the build, so PyInstaller's `--codesign-identity "$APPLE_SIGNING_IDENTITY"` finds it; PyInstaller signs the binaries it classifies as binaries, but a Mach-O it collects as data, or one it leaves ad hoc, would still fail notarization.
- `sign_engine DIR` runs after the folder is copied to `src-tauri/engine` and before `--selfcheck`, only when `APPLE_SIGNING_IDENTITY` is set. It lists every regular file whose `file -b` says Mach-O executable, shared library or bundle, deepest path first, so inner files are signed before the outer executable. A file is kept when `codesign -d` shows a `Timestamp=`, the `runtime` flag, no ad hoc signature, and entitlements naming `com.apple.security.cs.disable-library-validation`; any other is signed with `codesign --force --timestamp --options runtime --entitlements src-tauri/entitlements.plist --sign "$APPLE_SIGNING_IDENTITY"`. Then every file must pass `codesign --verify`, and the line printed counts the files signed here and the ones PyInstaller had signed. Symlinks are skipped (their targets are in the list).
- Without the identity nothing changes: PyInstaller signs ad hoc and Tauri gets `signingIdentity "-"` from formcompiler's `--config`.
- Verified: `bash -n setup/freeze_backend`. Not run here: it needs macOS, codesign and the certificate.

## The bash build chain runs on Windows: `python`, `venv/Scripts`, native paths for PyInstaller · _v1.98.5 (oc_install, setup/lib.sh, setup/freeze_backend)

- formcompiler builds formvis on Windows in Git Bash (`windows_shell` bash, so `--target i686-pc-windows-msvc` reaches the x86 build) with `./formvis install --lite`, `./formvis install-desktop` and `./formvis desktop build`. Three things stopped that chain (audit of 2026-10-30, family problem 3): setup-python gives `python` and `py` but not always `python3`, and the candidates ended at `python3`; a Windows venv keeps `activate` in `venv/Scripts`, and `oc_install` and `cv_venv` only knew `venv/bin`; and PyInstaller got `--add-data "/d/a/.../frontend/dist;frontend_dist"`, an MSYS path inside a `src;dest` pair, which Git Bash may not convert.
- `oc_install` and `cv_python` try `python` last; `oc_install` and `cv_venv` source `venv/bin/activate`, else `venv/Scripts/activate` (formtxt's pattern). `setup/install_ml`, `setup/install_desktop` and `setup/freeze_backend` reach the venv through `cv_venv` and follow without edits. New `cv_native_path` gives `cygpath -w` of a path on Windows and the path unchanged elsewhere; `freeze_backend` builds every `--add-data` source, the hooks folder and the entry script from it. `cv_os` also takes `*_NT-*` from `uname -s`, so Git for Windows on Arm (CLANGARM64_NT) is Windows. `setup/package_desktop.py msix` already uses `backend/venv/Scripts/python.exe`, which this venv now is.
- Not changed: `boot_backend`, `setup/doctor`, `bench`, `counts`, `test` and `verify_local` still look for `venv/bin` only; they are not in the release chain, and Windows users have their `.bat` twins.
- Verified: `bash -n` on the three scripts; no build was run here.

```text
backend/oc_install:
for c in python3.14 python3.13 python3.12 python3; do
# shellcheck disable=SC1091
source venv/bin/activate
setup/lib.sh:
    MINGW*|MSYS*|CYGWIN*) echo windows ;;
  for c in python3.14 python3.13 python3.12 python3; do
cv_venv() {
  [ -f "$FORMVIS_ROOT/backend/venv/bin/activate" ] || cv_die "backend venv missing, run ./formvis install"
  # shellcheck disable=SC1091
  source "$FORMVIS_ROOT/backend/venv/bin/activate"
}
setup/freeze_backend:
extra=(--additional-hooks-dir "$FORMVIS_ROOT/setup/pyi_hooks")
  --add-data "$FORMVIS_ROOT/frontend/dist${sep}frontend_dist" \
  --add-data "$FORMVIS_ROOT/backend/app/profiles${sep}profiles" \
  --add-data "$FORMVIS_ROOT/backend/app/data${sep}data" \
  --add-data "$FORMVIS_ROOT/setup/mcp_stdio.py${sep}setup" --add-data "$FORMVIS_ROOT/setup/agents.py${sep}setup" \
  "$FORMVIS_ROOT/backend/formvis_engine.py"
```

## Engine tests send a loopback Host, model tests skip without their model, family layers F1 F4 F5 F9 · _v1.97.7 (tests/conftest.py, tests/test_f*.py)

- Since LocalGuard (1.97.4) the default TestClient Host (testserver) and the httpx base_url `http://test` answered 403, so 125 of the 232 engine tests failed on the 1.97.6 tree and `test_not_allowed_asks_once_in_the_window_then_runs` waited forever for a window that was refused. The shared `client` fixture and every direct client now use `http://127.0.0.1:8190`. The app was right; only the tests were stale.
- `need_model(model, download=False)` in conftest: six tests need a model in the data folder: LaMa, Real-ESRGAN, SAM 2.1 ONNX (`test_segment_onnx`, and the click and box tests of `test_select_object`, which fetched SAM on first use over the network) and U^2-Net (`test_background_onnx`, which fetched it the same way). `test_segment_onnx` also asserted a device name `onnx` that the capability report never gives (it names the provider's device, `cpu`); it now checks the reason text. They skip with the reason when it is absent, and fetch it (pinned, SHA-256 checked) only with `FORMVIS_TEST_DOWNLOAD_MODELS=1`, so a network-less CI never reaches out. Nothing was deleted. The repo had no registered marker, so the skip is runtime rather than a `skipif`, since the models live in the data folder chosen at run time.
- `test_f1_guard.py` is the family guard contract on `/api/health` and the agents websocket (`/api/agents/stream`), with an explicit loopback Host on every websocket case. `test_f4_versions.py` checks the six version sites and both lockfiles agree with a one-digit patch. `test_f5_boot.py` starts `formvis_engine.py` on a free port with an empty data folder and checks health, version, `engine.port` and an untouched home. `test_f9_release_profiles.py` fails on a stripping Cargo profile (the two `examples/` wasm crates are exempt, not shipped) or a freeze script that strips. formvis has `engine.port` where the template expects `engine.json`, and no consent policy tests here (F2 and F3 are not in this release's scope). FB-033: formvis answers a foreign Host with 403 before any route, as F1 shows.

## LocalGuard refuses cross-site requests that carry no Origin · _v1.97.5 (core/local_guard.py LocalGuard._permitted)

- The family agent-stack standard, rule G4 (`AGENT_STACK_STANDARD.md` v0.2.0, owner decision D4, ledger FB-035, formai_dev sidecar; the design of formpdf 0.56.4). The entry below let a request with no Origin through once its Host was local, so a web page could still make the engine answer a GET by pointing an `<img>` or a link at `http://127.0.0.1:<port>/...`: browsers send no Origin on those, and any GET route with a side effect would run.
- Browsers label every request with `Sec-Fetch-Site`, and only a page on another site gets `cross-site`. So a request with no Origin is now refused when that header says `cross-site` (trimmed, case-insensitive). A request that carries an Origin is still decided by the Origin rule alone, and `same-site` is kept on purpose: a dev window on `localhost:5190` loading straight from `localhost:8190` is same-site, and no outside page can be same-site with localhost. The CLI, `setup/mcp_stdio.py` and Claude Code's MCP client send neither header and pass as before.
- Checked against the running engine: no Origin with `cross-site` 403; `same-site`, `same-origin`, `none`, no header at all, and `cross-site` with the allowed dev Origin 200; foreign Host and an `evil.example` Origin still 403. In Chromium, a page served from `http://127.0.0.2:9901` with an `<img>` and a clicked link pointing at `/api/health` got 403 for both, shown in the engine log. The built window served by the engine (`FORMVIS_DIST`) in Chromium at 4x CPU, 150 ms latency and about 1.6 Mbps, two shift runs and one throttle run: layout shift 0, no errors, 0 refusals from the window in 226 requests. `/mcp` initialize with no Origin 200 (serverInfo formvis 1.97.4 before the bump); `setup/mcp_stdio.py` initializes and lists 138 tools.

## LocalGuard: only this computer's own window and agents reach the engine · _v1.97.4 (core/local_guard.py, new; core/config.py window_origins; main.py middleware)

- The family stabilization plan's Phase 3a (`FAMILY_DEV_PLAN.md` v0.4.2, formai_dev sidecar; ledger FB-032). The engine answered a request whose Host was a foreign name: `curl -H 'Host: evil.example:8190' http://127.0.0.1:8190/api/health` returned 200. A DNS-rebinding page (a hostile name that resolves to 127.0.0.1) could therefore call every route as if it were the window, among them the terminals (`/api/terminal`, which start shells), the Claude Code routes, the agent consent and stop routes (`/api/agents`), the file and project routes and `/mcp`. CORS decides whether a page may read a response, not whether a request runs, so it did not help.
- LocalGuard is a pure ASGI middleware in front of every route and websocket, added right after CORSMiddleware. It refuses a request whose Host is not 127.0.0.1, localhost or ::1. When an Origin header is present it must be one of `config.window_origins()` (`cors_origins()`, the preview port 5191, `tauri://localhost` and `http://tauri.localhost`) or exactly the engine's own origin, compared on parsed scheme, host and port, never by prefix, so `http://localhost.evil.com` and `null` fail. The desktop window loads from the engine's own address, so its origin is the request's own Host and needs no list entry. Requests with no Origin (the CLI, `setup/mcp_stdio.py`, Claude Code's MCP client) pass once the Host is local. HTTP refusals answer 403 with a JSON detail; websocket refusals close with 4403 before accept. The existing `origin_ok` check on the agents socket and IsolateWindow stay as they were.
- Checked against the running engine: a foreign Host, `Origin: http://evil.example`, `http://localhost.evil.com` and `null` on `/api/health` answer 403 (4 of 4); no Origin, `http://127.0.0.1:8190`, `http://localhost:5190` and `tauri://localhost` answer 200 (4 of 4). `/mcp` initialize with no Origin answers with serverInfo formvis, and `setup/mcp_stdio.py` initialize answers 1.97.3 through the guard. `/api/agents/stream`: a foreign Origin and a rebound Host are refused with 403, the engine's own origin, `localhost:5190` and no Origin open. The built window served by the engine (`FORMVIS_DIST`) in Chromium at 1440 by 900 with 4x CPU and network throttling: layout shift 0 on two shift runs and the throttle run, no page or console error, no 403 from the window (the 6 in the log are the probes).
- Left for the family standard: a per-launch token on the routes that write files, run processes or answer consent, and a review of GET routes with side effects, which a cross-site page can still trigger without an Origin.

## Releases move to formcompiler, desktop.yml removed · _v1.96.5 (setup/package_desktop.py, .github/workflows/desktop.yml, .github/workflows/ci.yml, src-tauri/tauri.conf.json, frontend/src/app.ts, packaging/)

- The owner: formvis must not build releases in its own repository. The separate repo nodemode-ai/formcompiler builds every form* app from a `compile_vX.Y.Z` branch (8-hourly watch or a manual run) and drafts the release `formvis-vX.Y.Z` on its own release page, holding the Apple and Windows signing identities and the updater key. So `.github/workflows/desktop.yml` was deleted after its inline logic became app-owned code in `setup/package_desktop.py`, which formcompiler calls; the build matrix is the `MATRIX` constant there and the call order is in the module docstring.
- Where each step went: updater and signing config python -> `config`; macOS update archive rename -> `mac-archive`; notarize, staple, validate and spctl -> `notarize`; portable Windows zip and Authenticode signing -> `portable-windows` (powershell for the signing only); Microsoft Store package -> `msix`; Linux tar.gz -> `linux-tar`; portable macOS zip -> `portable-macos`; the whole linux-riscv64 job packing -> `riscv64` (expects `frontend/dist` built); latest.json -> `feed --tag --base-url --dir` (version from the tag with a `formvis-` prefix and `v` removed, notes from `release_notes.section("v" + version)`, download base URL passed in); SHA256SUMS -> `sums`; the AppImage zsync string -> `zsync-info`. Plain tool installs, `actions/*` uses, the Windows certificate import, the unset of empty secrets, `./formvis install`, `./formvis desktop build`, `release_notes.py` and `mcpb.py` stay as direct calls listed in the docstring.
- Other changes: the updater endpoint in `src-tauri/tauri.conf.json` is now `https://github.com/nodemode-ai/formcompiler/releases/download/formvis-updates/latest.json` (formcompiler must keep the newest latest.json on a release tagged `formvis-updates`); the portable-copy releases page in `app.ts` and the download URLs in the flatpak, FreeBSD and Homebrew manifests point at formcompiler as `formvis-v<version>`; `ci.yml` also runs on pushes to `compile_v*`. Left alone on purpose and to be done at each release by the owner: the flatpak and Homebrew sha256 and version lines, the flatpak x-checker URL (api.github.com/repos/nodemode-ai/formvis/releases/latest) and the Homebrew `strategy :github_latest` livecheck, which no longer see the releases; the "Source and releases" link in the About dialog stays on the source repository.
- Verified: `python3 -m py_compile setup/package_desktop.py`; `config` with and without environment, `feed`, `sums`, `mac-archive`, `zsync-info` and the `msix` skips run on Linux against fake files in a scratch folder; `sha256sum -c` accepted the sums. Not run here: notarize, portable-windows, msix packing, linux-tar, portable-macos (need the platform tools) and riscv64 (no `frontend/dist`).
- Removed, quoted in full: the inline step bodies of `desktop.yml` (the env block of the build job followed by its run scripts).

```text
env:
  LDAI_UPDATE_INFORMATION: matrix.appimage && format('gh-releases-zsync|{0}|{1}|latest|formvis_*_{2}.AppImage.zsync', github.repository_owner, github.event.repository.name, matrix.appimage) || ''
  NOTARIZE: secrets.APPLE_ID != '' && secrets.APPLE_PASSWORD != '' && secrets.APPLE_TEAM_ID != '' && 'true' || 'false'
  TAURI_TARGET_ARGS: matrix.target && format('--target {0}', matrix.target) || ''
  RELEASE_DIR: matrix.target && format('src-tauri/target/{0}/release', matrix.target) || 'src-tauri/target/release'
  FORMVIS_FREEZE_ML: inputs.bundle_ml && '1' || '0'

Linux webview packages:
  sudo apt-get update
  sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf libxdo-dev libssl-dev

Import the Windows signing certificate (pwsh, when WINDOWS_CERTIFICATE is set):
  $pfx = Join-Path $env:RUNNER_TEMP 'formvis-signing.pfx'
  [IO.File]::WriteAllBytes($pfx, [Convert]::FromBase64String($env:WINDOWS_CERTIFICATE))
  $password = ConvertTo-SecureString $env:WINDOWS_CERTIFICATE_PASSWORD -AsPlainText -Force
  $cert = Import-PfxCertificate -FilePath $pfx -CertStoreLocation Cert:\CurrentUser\My -Password $password
  Remove-Item $pfx
  "WINDOWS_CERT_THUMBPRINT=$($cert.Thumbprint)" | Out-File -FilePath $env:GITHUB_ENV -Append

Install both sides and the desktop toolchain:
  ./formvis install --lite
  ./formvis install-desktop

Build the desktop bundle (bash):
  # Unset empty secrets: an empty APPLE_CERTIFICATE would make Tauri try to import a blank certificate.
  [ -n "$APPLE_CERTIFICATE" ] || unset APPLE_CERTIFICATE APPLE_CERTIFICATE_PASSWORD APPLE_SIGNING_IDENTITY
  [ -n "$APPLE_ID" ] || unset APPLE_ID APPLE_PASSWORD APPLE_TEAM_ID
  [ -n "$TAURI_SIGNING_PRIVATE_KEY" ] || unset TAURI_SIGNING_PRIVATE_KEY TAURI_SIGNING_PRIVATE_KEY_PASSWORD
  # One merged config: updater artifacts only with the updater key (its public half from the TAURI_UPDATER_PUBKEY variable), the Windows thumbprint only when imported.
  cfg="$(WINDOWS_CERT_THUMBPRINT="${WINDOWS_CERT_THUMBPRINT:-}" python - <<'PY'
  import json, os, sys
  conf, bundle = {}, {}
  if os.environ.get('TAURI_SIGNING_PRIVATE_KEY'):
      bundle['createUpdaterArtifacts'] = True
      pub = os.environ.get('TAURI_UPDATER_PUBKEY', '')
      if pub:
          conf['plugins'] = {'updater': {'pubkey': pub}}
      elif not json.load(open('src-tauri/tauri.conf.json', encoding='utf-8'))['plugins']['updater']['pubkey']:
          print('warning: the updater key is set but no public key is configured, so installed apps cannot verify updates', file=sys.stderr)
  if os.environ.get('WINDOWS_CERT_THUMBPRINT'):
      bundle['windows'] = {'certificateThumbprint': os.environ['WINDOWS_CERT_THUMBPRINT']}
  if bundle:
      conf['bundle'] = bundle
  print(json.dumps(conf) if conf else '')
  PY
  )"
  if [ -n "$cfg" ]; then ./formvis desktop build $TAURI_TARGET_ARGS --config "$cfg"; else ./formvis desktop build $TAURI_TARGET_ARGS; fi

Name the macOS update archive by architecture (bash):
  cd "$RELEASE_DIR/bundle/macos"
  for f in formvis.app.tar.gz formvis.app.tar.gz.sig; do [ -f "$f" ] && mv "$f" "${f/formvis/formvis_ARCH}"; done
  true

Notarize and staple the DMG (bash, macOS, when NOTARIZE is true):
  for dmg in "$RELEASE_DIR"/bundle/dmg/*.dmg; do
    xcrun notarytool submit "$dmg" --apple-id "$APPLE_ID" --password "$APPLE_PASSWORD" --team-id "$APPLE_TEAM_ID" --wait
    xcrun stapler staple "$dmg"
    xcrun stapler validate "$dmg"
  done
  spctl -a -t exec -vv "$RELEASE_DIR/bundle/macos/formvis.app"

Portable Windows zip (pwsh):
  $out = "portable/formvis"
  New-Item -ItemType Directory -Force $out | Out-Null
  Copy-Item "$env:RELEASE_DIR/formvis.exe" $out
  Copy-Item "$env:RELEASE_DIR/formvis-engine.exe" $out
  if ($env:WINDOWS_CERT_THUMBPRINT) {
    $cert = Get-Item "Cert:\CurrentUser\My\$env:WINDOWS_CERT_THUMBPRINT"
    Get-ChildItem "$out/*.exe" | ForEach-Object { Set-AuthenticodeSignature -FilePath $_.FullName -Certificate $cert -HashAlgorithm SHA256 -TimestampServer http://timestamp.digicert.com | Out-Null }
  }
  Set-Content -Path "$out/portable.txt" -Value "formvis keeps its data in the FormvisData folder beside this file."
  Compress-Archive -Path "portable/formvis" -DestinationPath "portable/formvis-portable-windows-ARCH.zip"

Microsoft Store package (pwsh, Windows, arch not x86, MSIX_IDENTITY_NAME and MSIX_PUBLISHER set):
  $conf = Get-Content src-tauri/tauri.conf.json -Raw | ConvertFrom-Json
  $version = ($conf.version -replace '[-+].*$', '') + '.0'
  $arch = if ('ARCH' -eq 'arm64') { 'arm64' } else { 'x64' }
  $root = 'msix/layout'
  New-Item -ItemType Directory -Force "$root/Assets" | Out-Null
  Copy-Item src-tauri/target/release/formvis.exe, src-tauri/target/release/formvis-engine.exe $root
  $py = 'backend\venv\Scripts\python.exe'
  & $py -c "from PIL import Image; im = Image.open('src-tauri/icons/icon.png').convert('RGBA'); [im.resize((s, s), Image.LANCZOS).save('$root/Assets/' + n + '.png') for n, s in (('Square44x44Logo', 44), ('Square150x150Logo', 150), ('StoreLogo', 50))]"
  $manifest = Get-Content packaging/msix/AppxManifest.xml -Raw
  $manifest = $manifest.Replace('@MSIX_IDENTITY_NAME@', $env:MSIX_IDENTITY_NAME).Replace('@MSIX_PUBLISHER@', $env:MSIX_PUBLISHER).Replace('@MSIX_PUBLISHER_DISPLAY_NAME@', $env:MSIX_PUBLISHER_DISPLAY_NAME).Replace('@MSIX_VERSION@', $version).Replace('@MSIX_ARCH@', $arch)
  Set-Content -Path "$root/AppxManifest.xml" -Value $manifest -Encoding utf8
  $tool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makeappx.exe" | Sort-Object FullName | Select-Object -Last 1
  & $tool.FullName pack /d $root /p "msix/formvis_${version}_$arch.msix" /o
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Linux tar.gz:
  tar -czf formvis-linux-ARCH.tar.gz -C src-tauri/target/release/bundle/deb/formvis_*_DEBARCH/data usr

Portable macOS zip:
  ditto -c -k --keepParent "$RELEASE_DIR/bundle/macos/formvis.app" formvis-portable-macos-ARCH.zip

linux-riscv64 job (ubuntu-22.04, continue-on-error; node 22):
  npm ci --prefix frontend
  npm run build --prefix frontend
  root=formvis-linux-riscv64/usr/lib/formvis
  mkdir -p "$root/backend" "$root/frontend" formvis-linux-riscv64/usr/bin formvis-linux-riscv64/usr/share/applications
  cp -r backend/app backend/formvis_engine.py backend/requirements.txt "$root/backend/"
  cp -r frontend/dist "$root/frontend/dist"
  cp -r backend/app/profiles "$root/backend/profiles"
  cp packaging/linux/ai.nodemode.formvis.desktop formvis-linux-riscv64/usr/share/applications/
  printf '%s\n' '#!/bin/sh' 'here="$(cd "$(dirname "$0")/../lib/formvis" && pwd)"' 'FORMVIS_DIST="$here/frontend/dist"; export FORMVIS_DIST' 'cd "$here/backend" && exec python3 -m uvicorn app.main:app --host 127.0.0.1 --port "${FORMVIS_PORT:-8190}"' > formvis-linux-riscv64/usr/bin/formvis
  chmod +x formvis-linux-riscv64/usr/bin/formvis
  tar -czf formvis-linux-riscv64.tar.gz -C formvis-linux-riscv64 usr
  cp formvis-linux-riscv64.tar.gz formvis-web.tar.gz

release job (needs build and linux-riscv64; RELEASE_TAG = inputs.tag or the pushed tag; bundles/ from download-artifact with merge-multiple):
  PYTHONPATH=setup python3 - <<'PY'
  import datetime, glob, json, os
  tag = os.environ['RELEASE_TAG']
  base = f"https://github.com/{os.environ['GITHUB_REPOSITORY']}/releases/download/{tag}/"
  targets = {'darwin-aarch64': '*_aarch64.app.tar.gz', 'darwin-x86_64': '*_x86_64.app.tar.gz', 'linux-x86_64': '*amd64.AppImage',
             'linux-aarch64': '*aarch64.AppImage', 'windows-x86_64': '*x64-setup.exe', 'windows-aarch64': '*arm64-setup.exe', 'windows-i686': '*x86-setup.exe'}
  platforms = {}
  for key, pattern in targets.items():
      for f in sorted(glob.glob('bundles/**/' + pattern, recursive=True)):
          if os.path.exists(f + '.sig'):
              platforms[key] = {'signature': open(f + '.sig').read().strip(), 'url': base + os.path.basename(f)}
              break
  if platforms:
      import release_notes
      feed = {'version': tag.lstrip('v'), 'notes': release_notes.section(tag), 'platforms': platforms,
              'pub_date': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}
      json.dump(feed, open('bundles/latest.json', 'w'), indent=2)
      print('latest.json written for', ', '.join(platforms))
  else:
      print('no updater signatures (TAURI_SIGNING_PRIVATE_KEY unset); latest.json not written')
  PY
  python3 setup/release_notes.py "$RELEASE_TAG" --out release-notes.md
  python3 setup/mcpb.py --out bundles
  cd bundles && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
  softprops/action-gh-release@v2: draft true, tag_name RELEASE_TAG, target_commitish github.sha, body_path release-notes.md, files bundles/**/*

Triggers and matrix: push of tags v*.*.* and workflow_dispatch (draft_release, tag, bundle_ml); matrix as in MATRIX; macos-x64, macos-universal, linux-arm64, windows-x86 and windows-arm64 experimental (continue-on-error).
```

## The catalogue at 76, use-case prompt rewriting · _v1.96.3 (app/data/fal_models.json, app/routers/llm.py, app/services/llm.py, tests/test_fal_run.py, tests/test_mcp_fal_tools.py)

- The owner: 545 models was far too many, 76 at most. fal_models.json is regenerated by the unchanged generator from the sidecar's tools/fal_full/picks_76.json: the 51 earlier entries and 25 new ones (FLUX 3 and klein edit and generate, FIBO 2.0 edit and generate, FIBO Edit 1.5 edit and expand, Kontext pro and max, Nano Banana 2.1 edit and generate, Seedream 5 lite edit, Qwen Image Edit 2511, GPT Image 1.5 edit, FLUX.1 Fill pro, Ideogram v3 edit, Kontext inpaint, Bria eraser, FLUX erase, an outpaint app, Crystal and SeedVR seamless upscalers, SAM 3.1, BiRefNet v2). Tests count 76.
- llm (an agent's work): `USE_RULES` per use case and `_SHARED_RULES`; with a use case the system message is those rules, then the template as lower-priority guidance, and the request is repeated last when a picture goes; an unknown use case is a 400. The route takes `use_case` as a form field (the agent's `[use:x]` instructions prefix and `import re` removed by me). Removed lines, as the agent quoted them: the old `improve(...)` signatures in router and service, its docstring lines, `prompt, instructions = prompt.strip(), instructions.strip()`, `user = parts if len(parts) > 1 else prompt[:4000]`, and the old system message line; each re-added in changed form.
- Checked: the llm tests (14) and the fal, MCP, agents and frozen-resource tests (32) pass; the full suite 228 with the two local-files tests failing as before.

## The full fal image catalogue · _v1.96.2 (app/data/fal_models.json, tests/test_fal_run.py, tests/test_mcp_fal_tools.py)

- The owner: every fal model should be reachable, not only the ledger's rows. fal_models.json is regenerated by the sidecar's tools/fal_catalogue.py, unchanged, fed a source file built from fal's current OpenAPI schemas (tools/fal_full in the sidecar holds the fetch and build scripts and the extended pick table): 545 models, generate 200, edit 238, inpaint 24, remove 15 (new role), expand 8, upscale 32, relight 6, cutout 10, segment 12. Four endpoints fal lists return no schema (invisible-watermark, pixart-sigma, stable-cascade and its sote-diffusion); 68 with no fitting role are left out. Roles for the 494 new entries are assigned by rule from id and inputs. Prices come from each model page's billing figure, since fal's pricing API needs a key. One provider by design still holds: every endpoint runs through fal.
- The engine is data-driven (`_FAL_ROLES` from the catalogue), so remove appears in fal_models at once; agents sync updated tools.md. The file is about 1.1 MB on the wire, served in under 10 ms here.
- Tests in step: counts 545; the segment listing counts the role; the uncatalogued id is one that is not in the catalogue; the upscale check sends each model's own picture key and its required inputs as the window does.
- Known, not from this change: the two local-files stats tests fail in a full run and pass alone, on 1.96.1 as well.

## One-folder engine on macOS, session prune in the background · _v1.95.8 (setup/freeze_backend, setup/desktop_dev, build_app, app/main.py)

- The owner measured about 13 seconds from launch to the Home screen. The one-file engine unpacked its whole bundle (997 MB, 3,164 files at 1.86.0) to a new `_MEI` folder at every launch, and macOS checked each native library there again since the path was new each time (DEV_PLAN 37.53). On macOS freeze_backend now builds `--onedir` and copies `dist-engine/formvis-engine` to `src-tauri/engine`, which tauri.macos.conf.json ships as Resources/engine; the shell starts it by path. Nothing is unpacked, and the library checks are kept between launches since the paths stay put. With APPLE_SIGNING_IDENTITY set, PyInstaller signs every collected binary with it and the app's entitlements, since the bundler signs only the folders it knows (MacOS, Frameworks), not Resources. Windows and Linux keep the one-file sidecar for now (the portable zips, the AppImage and the .deb copy it by name).
- `sys._MEIPASS` is the folder's `_internal` in a one-folder build, so the data paths (fal_run.py, colour.py, lcms.py) resolve as before; `watch_parent` and `sweep_stale_unpacks` act only on `_MEI` folders and so do nothing there.
- main.py lifespan: `sessions.prune()` runs in the default executor instead of before the server answers; an old session folder holding large pictures was removed before the first request could be served. Removed: `    sessions.prune()`.

## Frozen engine data files · _v1.95.7 (app/services/fal_run.py, formvis_engine.py, setup/freeze_backend, setup/freeze_backend.bat)

- In the one-file build data files sit under `sys._MEIPASS`, not beside the code, and only what `--add-data` names is there. 1.95.6 read `app/data/fal_models.json` beside the code and mcp.py builds `_FAL_ROLES` from it at import, so the frozen engine exited at start. CATALOGUE now resolves under `_MEIPASS` when frozen, both freeze scripts add `backend/app/data` as `data`, and `_catalogue()` returns `{"models": []}` on OSError or ValueError.
- selfcheck imports `app.main` and reports `fal_models`; it returns 1 when the import fails or the count is 0, which fails the freeze. Any new data folder the engine reads needs its own `--add-data` in both scripts; tests/test_frozen_resources.py checks the two named today.

## fal catalogue and queue runner · _v1.95.6 (app/data/fal_models.json, app/services/fal_run.py, app/routers/fal.py, app/routers/mcp.py)

- fal_models.json is generated by the sidecar's tools/fal_catalogue.py from NodeMode's fal schema file, for the endpoints the ledger's deferred and declined rows name only (the owner's ruling); each entry keeps id, label, role, ledger row, license, price and a trimmed input schema. Regenerate it rather than editing it.
- fal_run.py: a model not in the catalogue is a 404; formvis never fills a default; a key the schema does not list is dropped and a bad value is a 422 naming the key. Image inputs go to the schema's own `*image_url(s)` and `*mask_url(s)` keys as data URIs.
- Queue: submit to FORMVIS_FAL_QUEUE_BASE (default https://queue.fal.run), poll every FORMVIS_FAL_POLL seconds (default 1) up to 10 minutes, then fetch the status URL without /status first, because fal truncates the response_url of multi-segment endpoints (ported from the owner's NodeMode provider). Results come back as RGBA PNG, so cutouts keep alpha and SAM 3 masks come back like images. The key, the refused-key memory and the error codes are shared with generative.py.
- mcp.py: fal_models runs in the engine (no window, no consent); generate_image and upscale take catalogue ids of their role; select_by_text sends the flattened document (2048 px long side) to fal-ai/sam-3/image and unions the masks into the selection. The window refuses a seed, negative_prompt or option the model lacks, since the engine drops unknown keys silently.

## Exact MP4 rate, 16-bit and RGB streamed TIFF · _v1.92.6 (app/routers/video.py, app/routers/bands.py)

- video: `_rate(fps)` gives an exact rational (n*1000/1001 for the 24/30/60 NTSC rates, otherwise Fraction(...).limit_denominator(1000)); `_encode(fps_in)` fixes the rate with one repeat per frame when the window sends `fps`, and the old delay grid still applies without it. 12 fps had become 1000/83.
- bands: `/api/bands/tiff` takes `depth` (8 or 16) and `alpha`; row bytes are `w * spp * depth/8`, 16-bit samples little-endian to match the "II" header. ExtraSamples (338) only with alpha, since readers treat RGB with it as unexpected. Removed `(258, 3, 4, struct.pack("<4H", 8, 8, 8, 8))`, `(277, 3, 1, struct.pack("<H", 4))`, `step = s["rps"] * s["w"] * 4`, `"rps": max(1, STRIP // (width * 4))` and `row = s["w"] * 4`. Parallel band deflate showed no speedup on the shared 2-core box.

## ComfyUI upscaler routes · _v1.92.4 (app/routers/comfyui.py)

- GET /api/comfyui/upscale-models lists ComfyUI's UpscaleModelLoader files and any missing nodes; POST /api/comfyui/upscale builds LoadImage, UpscaleModelLoader, ImageUpscaleWithModel and SaveImage and reuses run(), so progress, cancel and image fetch are unchanged. The model name must be in ComfyUI's own list, so no path reaches the graph.

## ComfyUI re-upload only what was lost · _v1.92.3 (app/routers/comfyui.py; tests/comfy_mock.py)

- The reupload route checks ComfyUI's /view?type=input for each mirrored picture (_held) and sends only the ones it no longer holds byte for byte; it answers `present` beside `sent` and `missing`. A failed check counts as not held, so it falls back to uploading.
- tests/comfy_mock.py is a stand-in ComfyUI (HTTP routes plus a hand-written /ws, since the stdlib server cannot share a port with a websocket server) that runs LoadImage, Invert, Blend, KSampler and SaveImage on real pixels and forgets its inputs on restart().

## Crop and Straighten Photos colour order and refusal · _v1.92.1 (app/routers/merge.py)

- `_read` returns OpenCV's BGR array and crop_photos warped it and saved it as RGB, so red and blue swapped; the cut-out is reversed to RGB before Pillow. Removed `Image.fromarray(warped).save(buf, "PNG")`.
- Pillow's UnidentifiedImageError is an OSError, so a file that is not an image gave a 500; the /photos route now catches (ValueError, OSError) and answers 422. Removed `except ValueError as exc:` at that route.

## One cloud provider by design: other providers declined and guarded · _v1.88.3 (setup/line_counts.py, CLAUDE.md, .claude/skills/formvis-harness/SKILL.md)

The owner's P23 decisions: fal is the one cloud provider; Replicate, WaveSpeedAI, Comfy Cloud, Comfy Router, the Comfy Partner API, OpenRouter for images, ToAPIs, BytePlus ModelArk, Oxen.ai, Magnific and a WaveSpeedAI assistant provider are declined, as Content-Aware Scale was; the named hosted models are deferred until his own fal integration (he has the schemas).

- `line_counts.py` `PROVIDERS_DECLINED` (replicate.com, api.replicate, wavespeed, cloud.comfy.org, comfy cloud, router or partner, toapis, byteplus, modelark, oxen.ai, magnific, freepik) checked in `declined_problems()` beside the patent pattern; the language-model chat's OpenAI-compatible services are not named by it. Checked on a scratch clone: an api.replicate.com line in a backend file gave the problem; the real tree passes (the code already holds fal alone: `localgen/providers.py` `PROVIDERS = {"fal": ...}`). Harness law 11 and `CLAUDE.md` say the same.
- Before promising a balance check or cost display: fal's `GET https://api.fal.ai/v1/account/billing?expand=credits` returns the credit balance and currency to a key with the `billing:usage:read` permission, and `GET https://api.fal.ai/v1/models/pricing?endpoint_id=...` a model's unit price; usage line items and estimates are documented without paths in the pricing page, so check the Platform APIs reference when the integration is built.

## Control roles to ComfyUI, native tables · _v1.91.7 (app/routers/comfyui.py, native/formvis-render, src-tauri/src/native.rs, src-tauri/src/main.rs)

- `_fill` fills LoadImage nodes titled "formvis control <role>" from the control uploads and leaves them out of the main-picture candidates.
- native/formvis-render: sep() cases 27 to 29, source quantisation from mode 27 as the web shader does, mode 101 reading a 2704 x 52 RGBA8 table with textureLoad at integer nodes; `native_table3` in the shell takes 52 x 52 x 52 x 4 raw bytes with an x-id header.

## Streamed chat and improve_prompt · _v1.91.6 (app/services/llm.py, app/routers/llm.py, app/routers/mcp.py, setup/agents.py)

- `POST /api/llm/chat/stream` forwards the slot's stream (stream true with include_usage), joins tool-call fragments by index and ends with a done event shaped like /chat's reply; a 400 or 422 to stream, or a reply that is not an event stream, is retried once without streaming.
- improve_prompt resolves a template against the three starters (STARTER_TEMPLATES, a copy of the page's STARTERS: keep them in step) and the data folder's prompt-templates Markdown; the page's own kept templates live in the browser and are not reachable from the engine.

## Shell crash page · _v1.91.5 (src-tauri/src/window_state.rs, src-tauri/src/main.rs)

- Policy: the first renderer stop reloads; a second within 120 s loads a plain page with `formvis-shell://restart` and `formvis-shell://quit` links, caught in on_navigation (renderer_choice opens the exit gate, since the dead page cannot answer the unsaved-documents prompt). macOS uses on_web_content_process_terminate (Tauri exposes it there only). Checked by cargo check for Linux and aarch64-apple-darwin; not run. Removed: `const CRASH_RELOADS: usize = 2;`, `const CRASH_WINDOW: Duration = Duration::from_secs(60);` and `give_up`, whose dialog read "The window's web view stopped twice within a minute, so formvis has left it as it is. Save what you can, close formvis and open it again; unsaved pictures are offered back when it starts."

## Window jobs over MCP, assets beside the document · _v1.91.4 (app/routers/mcp.py, app/routers/io.py, native/formvis-kernels)

- jobs_list asks a live, allowed window for its jobs (`__jobs`, 5 s) and lists them first; jobs_cancel with all or a `window:` id asks `__job_stop`. A window that does not answer leaves its rows out.
- `POST /io/export-beside` writes Generator assets atomically into a folder beside the document; it requires the X-Formvis header and validates the document path, file and folder names.
- native/formvis-kernels gains the `patch` feature (insideDistance, scaleHealCorrection).

## Window change notices · _v1.91.3 (app/routers/mcp.py, native/formvis-kernels)

- `POST /api/mcp/bridge/changed` takes kinds only (selection, history, layers, document) and marks the matching resources for subscribed sessions: selection marks selection; history marks document, layers, selection and history; layers marks document and layers; document marks document, layers and history.
- native/formvis-kernels gains the `noise` feature (fv_noise_uniform), built with `RUSTFLAGS="-C target-feature=+simd128" cargo build --release --offline --target wasm32-unknown-unknown --no-default-features --features noise`.

## Matting files, depth detail, select_by_depth · _v1.91.2 (app/services/background.py, app/routers/ops.py, app/localgen/depth.py, app/routers/mcp.py)

- Matting file contract: input 1x3xHxW (a fixed size used as is, a dynamic one at 1024), ImageNet normalisation, first output squeezed to 2D, a sigmoid when values leave 0 to 1, resized to the picture. Refusals are 422 with the reason; the folder takes bare names only. `GET /api/ops/matting-models` lists the files.
- Depth detail: DETAIL_SIZE 770 (55 times the 14 px patch); a model with a fixed input answers 422 "does not accept the detail size; use standard". Not run on the real model here.
- MCP tool select_by_depth (near, far, feather, combine, quality).
- An agent's fal image-input endpoint for Generate Image references was reverted by the lead before release (named hosted models wait for the owner's fal integration); `generative.generate` is as in 1.91.1.

## MCP subscriptions, ONNX upscalers, giant projects, recent documents in the shell · _v1.91.1 (app/routers/mcp.py, app/services/agents.py, app/localgen/ai_upscale.py, app/services/project_format.py, src-tauri/src/main.rs, src-tauri/Cargo.toml, src-tauri/Cargo.lock, build_app)

- MCP subscriptions: the transport has no server push, so a session opts in by opening GET /mcp as an event stream; each subscribed session holds a set of changed uris and an event, so notifications coalesce. Changes are announced after a tool call through MCP (mutating tools mark document, layers, selection and history; any call marks jobs; plug-in tools mark plugins); edits made by hand in the window do not notify yet. initialize now reports resources {subscribe: true}; server/discover is unchanged.
- Upscalers: `<models>/upscalers` takes bare file names only; the factor is learned by running a 32 by 32 zero tile; fixed-size or non 1x3xHxW inputs are refused with a reason; .pth, .pt and .safetensors are listed as not loadable (no PyTorch loader).
- project_format.validate(): GIANT_SIDE 300,000 applies only when a layer record carries a `tiled` object; otherwise the old MAX_SIDE.
- note_recent_document: GTK and AppKit calls go through run_on_main_thread; SHAddToRecentDocs is thread-safe. objc2-app-kit and objc2-foundation have default features off because the defaults would add seven packages to Cargo.lock. Checked with `cargo check --locked` for Linux and for aarch64-apple-darwin (the latter with a stub C compiler for objc2-exception-helper's build script, so the Objective-C helper itself was not compiled); Windows unchecked.
- build_app prints the version from tauri.conf.json and the folder first: the owner's failing log for 1.91.0 showed `formvis@1.90.9` and engine 1.90.9, the tree before the window_state.rs fix.

## Parts spool drop, HEIF and AVIF metadata, ComfyUI mirror, improver references, the shell compiles · _v1.91.0 (app/routers/bands.py, app/services/imaging.py, app/routers/mcp.py, app/routers/comfyui.py, app/routers/llm.py, app/services/llm.py, src-tauri/src/window_state.rs)

- `DELETE /api/bands/psdl/{key}` (`_psdl_drop`) frees a stopped or failed layered export's spools; before, they stayed until the engine restarted.
- `source_meta` and `_kept_meta` carry EXIF and XMP into AVIF; Orientation is set to 1 because decode already applied exif_transpose and the writer turns Orientation into a rotation box.
- ComfyUI: `/api/comfyui/mirror` and `/reupload` keep a copy of each input so a restarted ComfyUI gets it again. The prompt improver passes reference images to the model.
- window_state.rs flush: the borrowed lock guard outlived its value (E0597); the statement now ends with `};`. `cargo check --locked` passes for src-tauri, formvis-render and formvis-kernels on Linux; Windows and macOS branches are unchecked.

## Packaged MCP and agents launcher, the real port, Chat tab trust, layered PSD parts, plug-in permissions and MCP resources · _v1.90.9 (formvis_engine.py, setup/mcp_stdio.py, setup/agents.py, setup/freeze_backend, setup/freeze_backend.bat, app/routers/mcp.py, app/routers/claude_code.py, app/services/claude_code.py, app/routers/bands.py, app/routers/plugins.py, src-tauri/src/packaged.rs, src-tauri/src/integration.rs, src-tauri/src/window_state.rs, src-tauri/src/main.rs, src-tauri/build.rs, src-tauri/capabilities/default.json, src-tauri/Cargo.toml, src-tauri/Cargo.lock)

- The desktop engine binds port 0, so an MCP client cannot guess it: `formvis_engine.py` runs `uvicorn.Server` and writes `engine.port` ({pid, port}) in the data folder once bound, removing it at exit (exit code 3 on a failed start); `mcp` and `agents` subcommands run the packaged `setup/mcp_stdio.py` and `setup/agents.py` (both added as PyInstaller data under `setup`), and a missing engine is started from `FORMVIS_LAUNCHER` (the AppImage or app bundle). `agents.py` registers the repository `./formvis` when present, else `FORMVIS_LAUNCHER`, else `APPIMAGE`. Rust (not built here): `packaged.rs` hands `mcp` and `agents` to the sidecar and adds `--add-launcher` and `--remove-launcher`; `integration.rs` writes the AppImage desktop entry once asked; `window_state.rs` keeps geometry and maximised state, the `ui_zoom` command, and on Linux reloads a web view whose renderer died (WebKitGTK's own signal, at most twice a minute, then a dialog); `webkit2gtk` 2 with v2_20 for Linux only (MIT, already in NOTICE through the shell).
- `mcp.py` status and registration use the request's socket port and `FORMVIS_LAUNCHER`; resources `formvis://plugins` and `formvis://history` and the template `formvis://command/{id}`. The Chat agent (`claude_code.start`) gets the in-app MCP configuration with `--strict-mcp-config` and `FORMVIS_INAPP_TOKEN` in the child environment only when the port is known (the repository `.mcp.json` would shadow the in-app server); no `--allowedTools`, so plan mode and the Allow and Deny cards still hold.
- `bands.py` layered PSD and PSB written from band uploads under `/api/bands/psdl` (uncompressed channels, four spools per layer joined behind the records; a PSD over 4 GB is refused with 413) and the flat route's side limit raised to a PSB's 300,000 px. Measured: 40,000 by 2,000 with two layers and a merged picture, 747 MB file at 102 MB peak in 5.4 s; psd-tools reads it.
- `plugins.py` permissions gain `formats` and `frames`.
- Removed, quoted exactly: `"endpoint": "http://127.0.0.1:8190/mcp"`; `launcher = str(config.REPO_DIR / ("formvis.bat" if os.name == "nt" else "formvis"))`; `url = f"http://127.0.0.1:{config.BACKEND_PORT}/mcp"`; `uvicorn.run(fastapi_app, host="127.0.0.1", port=port, log_level="info")` and its final `return 0`; the Chat Popen's `env=child_env()` and `conf = mcp_config()` followed by `if conf:`; `LAUNCH = str(ROOT / "formvis")`; bands.py `if not (1 <= width <= 65535 and 1 <= height <= 65535) or (not psb and max(width, height) > 30000):` and "Sides must be 1 to 30,000 pixels for a PSD, 65,535 for a PSB."; main.rs `.center()` in the builder chain, `let _ = builder.build();`, `RunEvent::Exit => kill_backend(handle)` and the one-step sidecar spawn chain.

## Claude Code tabs with in-app trust, window-only terminal commands, the sparkle guard · _v1.90.8 (app/services/agents.py, app/services/terminal.py, app/services/claude_code.py, app/routers/terminal.py, app/routers/claude_code.py, app/routers/mcp.py, app/main.py, setup/line_counts.py)

- `agents.py` `INAPP_TOKEN` (secrets.token_urlsafe(24) at import), `INAPP_CLIENT` "Claude Code in formvis", `is_inapp()` with hmac.compare_digest. The Claude tab's MCP configuration carries the header `x-formvis-inapp: ${FORMVIS_INAPP_TOKEN}` and the token lives only in that tab's environment, never in argv (any local user's process list would show it); Claude Code 2.1.303 expands it (checked with a header-logging server). The token is inherited by Claude's own child processes.
- `terminal.py` sessions carry `kind` (shell, claude, agent), `argv` and `env`; restart re-runs a Claude tab's argv; `live_claude()`; `_shell` and `_env` renamed `login_shell` and `base_env`. `claude_code.py` finds the program (FORMVIS_CLAUDE_BIN, PATH, install folders, the login shell's `command -v claude`), builds argv (`--mcp-config`, `--allowedTools mcp__formvis`, `--append-system-prompt`, the prompt last; on resume `--strict-mcp-config --resume [id]`), filters CLAUDE* variables out of the child and locks the check-then-open. Resume runs in the repository folder because the Chat agent runs there and conversations are kept per folder; strict stops the repository's `.mcp.json` from shadowing the in-app server.
- `routers/terminal.py` `POST /claude` with `ClaudeBody`; the URL uses the request's own socket port (right for the desktop's random port; `/api/mcp/registration` and `/api/mcp/status` still say 8190); Claude tabs take input over the WebSocket. `routers/claude_code.py` `GET /api/claude-code/status` (installed, path, version, signedIn, install, folder, terminal).
- `mcp.py`: in-app items are marked `inapp`, served with allowed=0 and run by the window (the Agent Connect switch, deny policy and risky-step approval still apply); a client claiming the in-app name without the token is renamed "(outside)"; `WINDOW_ONLY` (terminal., claudecode., chat., agent.claude, agent.chat) refuses those commands through run_command, run_commands and menu paths for every agent; `_command_ids` factored out of `_risk`.
- `line_counts.py` `SPARKLE_BANNED` in `declined_problems()` (also over frontend/public and index.html, and .svg files): an icon keyed `sparkle`, `icon('sparkle')`, the classic sparkle and three-star wand paths, and star glyphs; the Sparkle brush preset and the sparkle brush type of a filter are names, not icons, and do not match.
- Removed, now elsewhere: `mcp.py` `_risk`'s `ids = [args.get("id")] if name == "run_command" else [...]` and the ui_menu_invoke `__menu_id` block (now `_command_ids`); `terminal.py` `self.kind = "shell"`, `def _shell()`, `def _env()`, and the router's `session.kind == "shell"` tests (now `!= "agent"`).

## Streamed TIFF and PSD writing, user fonts, refused-key times, platform data folder, skill gates, release packaging · _v1.90.7 (app/routers/bands.py, app/routers/system.py, app/services/llm.py, app/services/generative.py, app/services/providers.py, app/core/config.py, app/routers/mcp.py, setup/agents.py, setup/release_notes.py, setup/pyi_hooks/hook-onnxruntime.py, setup/freeze_backend, setup/freeze_backend.bat, src-tauri/src/main.rs, src-tauri/build.rs, src-tauri/capabilities/default.json, src-tauri/tauri.conf.json, src-tauri/wix/app-paths.wxs, .github/workflows/ci.yml, .github/workflows/desktop.yml, packaging/flatpak, packaging/freebsd)

- `bands.py` TIFF route: strips are independent zlib streams, so a thread pool deflates them in parallel; the directory, tags and ICC (34675) are written last so no band needs a rewrite; a classic TIFF over 4 GB is refused (413); the file streams back from disk and is deleted after sending. The PSD and PSB route writes the flat merged picture in parts (four channel spools joined behind the header), raw, because RLE for the merged picture needs a vectorised PackBits and a byte-count table; straight alpha is written (psd-tools mattes the fourth plane to white where alpha is below 255 when it reads). Measured on 6000 by 5120 RGBA in 256-row bands: TIFF peak 84 MB against 405 MB for `imaging._tiff`, pixels equal; PSD 74 MB, planes byte-equal. No window command calls the PSD route yet.
- `system.py` user fonts: `[data]/fonts`, created on first ask; `GET /api/fonts/user` lists family, style and PostScript name from the TTF and WOFF name tables (WOFF2 by file name); `GET /api/fonts/user/{path}` serves one file and refuses traversal, absolute paths, non-font files and null bytes; `/api/fonts/file` looks there first.
- Keys: `llm.py`, `generative.py` and `providers.py` keep the time a key was refused (`refusedAt`), lifted by a new key or a success; language model rows carry `last4`. Fixed: `delete_row` now clears the legacy baseUrl and model when no rows remain, so removing the last row no longer brings it back as the default.
- `config.py` `platform_data_dir()`: new installs use ~/Library/Application Support/formvis, %APPDATA%\formvis or $XDG_DATA_HOME/formvis (a relative XDG value is ignored); an existing ~/Formvis (or the legacy folder) stays in use; FORMVIS_DATA_DIR wins and the portable marker or FORMVIS_PORTABLE=1 puts data beside the engine. setup/agents.py, setup/line_counts.py and e2e/test_local_models.py still default to ~/Formvis and miss a fresh install's platform folder.
- `mcp.py` list_plugins words `plugin:[file]:[command]` (were angle brackets, which the skill gate refuses in the generated tools reference). `setup/agents.py` `skill_problems()` also fails on tag-shaped text in skill markdown and on a colon and space in an unquoted description (both broke the skill upload gates); `tool_map()` writes a Contents list.
- `main.rs` (not built here): `set_display_server` writes `$XDG_CONFIG_HOME/formvis/display-server` and `main()` reads it before the builder (GDK_BACKEND x11 or wayland; X11 also sets WEBKIT_DISABLE_DMABUF_RENDERER=1; a variable already set is never replaced); `system_fonts_english` assumes fontdb re-exports `Language::English_UnitedStates`.
- Packaging (not run): `release_notes.py` takes the CHANGELOG section for the tag; the release carries the .mcpb, SHA256SUMS, a macOS portable zip and zsync files; a lint job; the e2e job installs the engine and waits for its health; macOS universal through PyInstaller universal2 (lipo on two one-file binaries leaves one archive at the end that only one slice finds); Windows i686 and App Paths (`wix/app-paths.wxs`, HKMU); Authenticode on the portable exes when the certificate exists; AppImage zsync update information; a riscv64 tar.gz job allowed to fail; the ONNX Runtime hook keeps the shared and CUDA providers on Linux and Windows and the shared one on macOS; Flatpak aarch64 source; a FreeBSD port skeleton with placeholder sums.
- Replaced, quoted exactly: the release job's inline notes script (a Python regex over CHANGELOG.md); the freeze flags `--collect-binaries onnxruntime --collect-data onnxruntime --copy-metadata onnxruntime` (now the hook); `"minimumSystemVersion": "12.0"`; the scripts job lines `case "$f" in *.bat) continue ;; esac` and `bash -n "$f"` (the loop also ran over Python files and folders; it now checks shell-shebang files only); `mcp.py` `plugin:<file>:<command>`.

## Skin CSS lint, XPM X11 colours, RAW-stage lens correction · _v1.90.6 (app/routers/system.py, app/services/xpm.py, app/services/raw_develop.py)

- `system.py` `_SKIN_CSS_BANNED`, `_skin_css()`; `_read_skin` takes a `"css"` text or a same-name `.css` file and lists a refused one with its reason (url, image-set, @import, @font-face, src:, expression, javascript:, behavior, escapes, `<`, at-rules other than @media, unbalanced braces, over 16 KB).
- `xpm.py` `_colour` reads `rgb:` and `rgbi:`; X11 values for gray, green, maroon, purple and others; `_x11` handles the 1 to 4 shade series (gold3 is 205,173,0). Replaced: `try: r, g, b = ImageColor.getrgb(low)[:3] except ValueError: r, g, b = 0, 0, 0; return r, g, b, 255`.
- `raw_develop.py` `options()` reads distortion, lensVignette, lensMidpoint; `active()` counts the first two; new `lens_correct()` (linear-light vignette gain and radial remap) runs first in `tone()`. Measured on synthetic data: vignette 60 lifts a 0.2 corner to 0.380 with the centre unchanged. Not run on a real RAW file.

## Parallel PNG band deflate, spatial Seamless Tones, plug-ins folder, socket cap and serve auth deadline, picture-aware prompt improve · _v1.90.5 (app/routers/bands.py, app/routers/merge.py, app/routers/plugins.py, app/routers/terminal.py, app/routers/agents.py, app/routers/claude_code.py, app/routers/llm.py, app/services/llm.py, setup/cli.py)

- `bands.py` `new_session`, `_deflate`, `_pieces`, `_finish`, `PIECE`, `_pool` (up to 4 threads): each band's rows are cut into about 1 MB pieces deflated in parallel with Z_SYNC_FLUSH inside one zlib stream (header and running adler32 written around them); the Up filter writes straight into a uint8 buffer. PIL decoded 1x1, 37x90, 3000x700 and 8192x4096 pixel-exact; CPU time unchanged, the wall gain unproven on 2 busy cores.
- `merge.py` `_tone_field` (a smoothed coarse log-ratio grid against the reference, at most 32 cells on the long side, flat gain where the overlap is thin); `blend(..., spatial=True)` returns `fields` and `_multiband` uses them; the route takes `spatial`. Not gradient-domain blending.
- `plugins.py` `_extra`, `GET` and `PUT /api/plugins/extra-folder`; `_folder` and `_inside` take a write flag, the extra folder is read-only and data-folder ids win.
- `terminal.py` `MAX_SOCKETS = 24`, `take_socket`, `release_socket` around the terminal, agents and Claude Code streams (close code 4429 over the cap); `cli.py` `serve --auth-seconds` (30 by default) ends a token session that never authenticates. Measured on a scratch engine: 28 streams gave 24 open and 4 refused.
- `llm.py` `improve` takes a picture for vision rows and returns `{prompt, restored, seen}`, putting back @img tokens the model dropped.
- `cli.py` `WINDOW_OUT` gained tiff-layers, tga and dpx with `WINDOW_EXT`, `process --options JSON`, and a layered .tif output routes through the window.
- Replaced, quoted exactly: `bands.py` `_open[key] = {"f": f, "z": zlib.compressobj(6), "w": width, "h": height, "rows": 0, "path": path, "last": np.zeros(width * 4, np.uint8)}`, `above = np.vstack([s["last"][None, :], rows[:-1]])`, `up = (rows.astype(np.int16) - above).astype(np.uint8)   # PNG's Up filter, modulo 256`, `lines = np.hstack([np.full((n, 1), 2, np.uint8), up])   # filter type 2 before each row`, `packed = s["z"].compress(lines.tobytes())` with `if packed: _chunk(s["f"], b"IDAT", packed)`, and in end `tail = s["z"].flush()`, `if tail: _chunk(s["f"], b"IDAT", tail)`, `_chunk(s["f"], b"IEND", b"")`. `merge.py` `_multiband` `if tones is not None: f = f * np.asarray(tones[k][::-1], np.float32)`. `services/llm.py` improve's `-> str` return of `text[:4000]`. `cli.py` `WINDOW_OUT = {"png", "jpg", "webp", "tiff", "psd", "psb", "ora", "fvd"}`, `name = f"{stem}{flags.get('suffix', '')}.{fmt}"`, the process flag tuple and the convert_cmd branch condition.

## Abandoned agent requests dropped, CLI timeout message, headless logs cleaned, macOS overlay title bar · _v1.90.3 (app/main.py, app/routers/mcp.py, app/routers/commands.py, setup/cli.py, setup/mcp_stdio.py, setup/headless.py, src-tauri/src/main.rs)

- Cause: the `@app.middleware("http")` wrapper kept `request.is_disconnected()` from ever seeing a caller hang up, so `_ask` waited up to 600 s and a killed CLI call's request stayed queued for the next window. `main.py` `IsolateWindow` is now plain ASGI middleware (same CSP for the plugin worker, same COOP and COEP; this supersedes the 1.90.2 note about `call_next`). `mcp.py` `_until_gone(request, task)` cancels the call when the caller leaves and `_ask`'s `finally` drops the queued item; `/mcp` tools/call answers 499 then; `commands.py` `run` uses it. Measured on a scratch engine: before, the next window poll received the stale request; after, the poll returned 204 and a connected caller still finished.
- `cli.py` `call()` reads `FORMVIS_CLI_TIMEOUT` (660 s) and says the request was dropped on a timeout; Ctrl-C exits 130. `mcp_stdio.py` `forward` returns an error tool result on a timeout. `headless.py` `remove_log`, `clean_logs` (dead pid or a day old) at `ensure`, and a run's own log removed when it stops. Measured: png to psd to png, `process --new`, a mixed `serve` batch and the stdio server's 134 tools with `listChanged`, on a real headless Chromium.
- `main.rs`: the main window builder is bound and, on macOS only, gets `.title_bar_style(tauri::TitleBarStyle::Overlay).hidden_title(true).traffic_light_position(tauri::LogicalPosition::new(14.0, 12.0))` before `.build()` (tauri 2.11.6 API). Built, unverified: no desktop build here, `cargo check` not completed.
- Replaced, quoted exactly: `main.py` `@app.middleware("http")`, `async def isolate_window(request, call_next):`, its docstring end `COEP credentialless, which still lets pictures and fonts from other sites load. FORMVIS_ISOLATED=0 turns it off."""`, `response = await call_next(request)`, `if is_plugin_worker(request.url.path):`, `response.headers["Content-Security-Policy"] = PLUGIN_WORKER_CSP`, `if os.environ.get("FORMVIS_ISOLATED", "1") != "0" and not request.url.path.startswith("/api"):`, `response.headers["Cross-Origin-Opener-Policy"] = "same-origin"`, `response.headers["Cross-Origin-Embedder-Policy"] = "credentialless"`, `return response`. `commands.py` `out = await mcp._call("run_command", {"id": cid, "params": body.params if body else {}})`. `cli.py` `with urllib.request.urlopen(req, timeout=660) as r:` and the `except (urllib.error.URLError, OSError):` branch that printed `The formvis engine is not answering at {URL}. Start it with ./formvis boot, then retry.`. `headless.py` release's `if proc is None or proc.poll() is not None:` / `return`. `main.rs` `let _ = WebviewWindowBuilder::new(&handle, "main", WebviewUrl::External(url.parse().unwrap()))` through `.disable_drag_drop_handler().build();` (only the binding and the final build changed).

## Plugin worker script served under a closed content policy · _v1.90.2 (app/main.py)

- `main.py` `PLUGIN_WORKER_CSP` (`default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'; frame-src 'none'; img-src 'none'; style-src 'none'`) and `is_plugin_worker(path)` (outside `/api`, file name starting `plugin-worker`, ending `.js`); the `isolate_window` middleware adds the header after `response = await call_next(request)`. A policy on a worker's own script governs what it loads, so a folder plugin's static or dynamic import of a URL no longer reaches any server. Measured with a stand-in worker: with the header, `import("http://...")` failed with 0 GETs (1 GET without it); a scratch engine served `assets/plugin-worker-abc.js` with the policy and `assets/index-abc.js` without, both with the isolation headers. Applies to the built app the engine serves; the Vite dev server on 5190 serves the worker without it.
- Replaced: nothing; two regions added.

## Intensity registration for Auto-Align, deep EXR flattened · _v1.90.1 (app/routers/merge.py, app/services/contained.py)

- `merge.py` `_intensity_refine` (ECC homography, translation for Reposition, on 800 px grey copies; rejected below a correlation of 0.3 or with an implausible determinant); `align` and `_align_plain` take `intensity`, `align_route` the form field `registration` (default "features"); a layer with too few features starts from no move and is refined by intensity instead of failing. Applies to Auto, Perspective and Reposition only. Measured on a scratch call: shift (23.4, -11.7) recovered as 23.40, -11.72 by intensity (23.48, -11.62 by features); a flat gradient with three or fewer matches as 9.47, 6.00 for 9.5, 6.0.
- `contained.py` `_flatten_deep`, called from `_binding_decode` for deepscanline and deeptile parts: samples composited front to back by Z, premultiplied over, BGRA float32. Measured: 1 sample (0, .25, .5, .5), 2 samples (0, .375, .75, .75), empty pixel clear. A Python loop per pixel: large deep frames are slow under the 60 s child limit.
- Replaced, quoted exactly: `def align(images: list[bytes], projection: str, vignette: bool, reference: int = 0, distortion: bool = False) -> dict:`, `res = _align_plain(data, projection, vignette)`, `def _align_plain(images: list[bytes], projection: str, vignette: bool) -> dict:` with its docstring line `RANSAC homography; Reposition keeps only a translation. With vignette, the`, `raise ValueError(f"Layer {n + 1} has too few features to align.")`, `good = [m[0] for m in bf.knnMatch(ds, rd, k=2) if len(m) == 2 and m[0].distance < 0.75 * m[1].distance]`, `if len(good) < 3:`, `out.append(mat if mat is not None else _translation(src, dst))`, `async def align_route(file: list[UploadFile] = File(...), projection: str = Form("auto"), vignette: bool = Form(False), reference: int = Form(0), distortion: bool = Form(False)) -> dict:` and `return await run_in_threadpool(align, data, projection, vignette, reference, distortion)`.

## DNG gain maps, white balance in Kelvin, the camera look from the embedded preview, contained file parts, cut-off JPEGs · _v1.90.0 (app/services/raw_develop.py, app/services/imaging.py, app/services/contained.py, tests/test_raw.py)

- `raw_develop.py`: `gain_maps` (opcode list 51009 read through `_ifd_at` and `_read_opcodes`), `gain_field` (lens shading applied to the linear image), `kelvin_multipliers` and `as_shot_kelvin` (temperature from the camera matrix), `look_curves` and `apply_look` (per-channel curves fitted to the embedded preview, kept monotonic); `develop` applies them when asked. `imaging.py` `_wb_kwargs(..., kelvin=)` and `_truncated_jpeg`; `options()` takes `kelvin` and `look`. `contained.py` `_view_of` for part labels and placement.
- Three tests the raw agent added to `tests/test_raw.py` (gain map, Kelvin, camera look) were removed by the lead: no self-written tests. The file is as it was at 1.89.9.
- Replaced, quoted exactly: `def _wb_kwargs(raw, wb: str, temperature: float, tint: float) -> dict:` and its docstring end `down, up to 0.5 stop at 100)."""`; `custom = wb != "as_shot" or bool(temperature) or bool(tint) or raw_develop.active(develop)`; both `raw_develop.develop(raw, _wb_kwargs(raw, wb, temperature, tint), develop, half, 8, rawpy)` and `raw_develop.develop(raw, _wb_kwargs(raw, wb, temperature, tint), develop or {}, half, 16, rawpy, space)`; `out = {"exposure": num("exposure", -5, 5), "noise": num("noise", 0, 100)}`; `def develop(raw, wb: dict, o: dict, half: bool, bits: int, rawpy, space: str = "srgb") -> np.ndarray:` with its docstring, `if not active(o):`, `return raw.postprocess(**wb, output_color=colour, output_bps=bits, half_size=half, **({"gamma": (1.8, 0)} if wide else {}))`, `lin = raw.postprocess(**wb, **libraw_kwargs(o, raw, rawpy), output_color=colour, output_bps=16, gamma=(1, 1), half_size=half)` and `return encode(tone(lin.astype(np.float32) / np.float32(65535.0), o), bits, space)`. `contained.py` `groups.append({"key": key, "label": _group_label(p, key), "channels": int(shape[2]) if len(shape) == 3 else 1})`, `q.put({"width": x1 - x0 + 1, "height": y1 - y0 + 1, "parts": listing,` and `meta.append({"name": _group_label(parts[i], str(pick.get("key"))),"width": px.shape[1], "height": px.shape[0], "x": boxes[i][0] - x0, "y": boxes[i][1] - y0})`.

## Language model rows and refused keys, data folders for templates and recipes, settings location, agent session idle, MCP export and open widened, masked Photomerge, ComfyUI graph, assistant tool policies, 16-bit depth, headless CLI · _v1.89.9 (app/services/llm.py, app/routers/llm.py, app/services/providers.py, app/services/generative.py, app/routers/comfyui.py, app/core/config.py, app/routers/system.py, app/services/agents.py, app/routers/agents.py, app/routers/mcp.py, app/services/stitch.py, app/routers/merge.py, app/localgen/depth.py, setup/cli.py, setup/headless.py, setup/mcp_stdio.py, formvis, src-tauri/src/main.rs, docs/MANUAL.md)

- `llm.py`: `_rows`, `_active`, `save_row`, `use_row`, `delete_row`, `_row_key`; routes `POST /rows`, `PUT /rows/{id}`, `POST /rows/{id}/use`, `DELETE /rows/{id}`; a model without the vision flag gets no pictures; keys never in responses or logs (measured 0 matches); `GET /api/llm/templates` reads the prompt-templates data folder. `providers.py`, `generative.py`: `_refused`, `_print` flag a key a service refuses (401, 403) until a new one is saved. `comfyui.py`: `GET, PUT, DELETE /api/comfyui/recipe-files` (path traversal refused) and `GET /api/comfyui/graph` through `_request`, so the same-host redirect guard stays.
- `config.py` `data_dir_source()`; `agents.py` `SESSION_IDLE` (1,800 s), `_idle_at`, `tool_policies(client)` and `GET /api/agents/tool-policies`. `mcp.py`: `open_file` `into`, `svg_width`, `reference`; `place_image` `reference` and SVG; `transform_layer` `distort` and `warp`; `export_image` TIFF, TGA, DPX, BMP, EXR, HDR with `layers`, `dpi`, `metadata`, `exr_compression`, `half`, `options` and write-back (`_EXPORTS`, `_ENCODED`, `_opened`, `_write_back`); `new_document` CMYK with a profile; `ui_window` quit with confirm.
- `stitch.py` `_canvas`, `_weight`, `compose_layers`; `merge.py` `panorama_layers` and the `layers` field. `depth.py` `encode16` and `fmt=png16` (1,024 levels from a 1,024-step ramp).
- CLI: `setup/headless.py` (`ensure`, `release`, `host`, `status`, `window_url`) and `./formvis headless`; `cli.py` `open_source`, `convert_window`, `COMMAND_METHODS`, `LAYERED`, `WINDOW_OUT`, `--atn`, `--new`, `--verbose`, `--headless`, serve `--token` and `doc.*` methods, mixed batches; `mcp_stdio.py` `tools.listChanged` with `watch_tools`, `--root`, `--read-root`, `--headless`. The layered convert path was not run end to end.
- `main.rs`: the shell's own start-up update check (`check_for_updates`, its dialog and restart) is removed; the page now checks at start and installs through the existing `install_update` command, still gated by the empty updater key (built, unverified: no desktop build here).
- Replaced, quoted exactly: `cli.py` `command_result("open-image-data", ...)` in `process_one`, the `if flags.get("action")` block, `fmt not in ("png","jpg","webp","tiff")`, and `command_result("export-to-file", params, yes)`. `main.rs` `use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};`, the whole `fn check_for_updates(handle: tauri::AppHandle)` (the `updater_configured` guard, `updater.check()`, the "Update available" OkCancel dialog, `download_and_install`, the `RestartAfterExit` store and `ask_page_to_quit`) and its call `check_for_updates(handle.clone());`. `stitch.py` compose's corner and canvas block (now `_canvas`).

## The engine no longer deletes /dev/null; multiband blend, spherical and collage alignment, HDR ghost removal · _v1.89.8 (app/__init__.py, app/services/lcms.py, app/routers/merge.py, app/services/stitch.py)

- Found by the lead after the 1.89.7 container lost `/dev/null`: on Linux, `ctypes.util.find_library` falls back to `ld -t -o /dev/null -l<name>` when its compiler probe finds nothing, and a failed link removes its output file. Run as root, `lcms.py` (probing `liblcms2.so.2`, `liblcms2.2.dylib`, `lcms2.dll`) and the keyring package's macOS backend (probing Security, Foundation and CoreServices at import) deleted the null device; traced with `strace -f -e unlink` against a stand-in file. Fixes: `lcms.py` passes library names straight to the loader (Linux sonames, the two usual macOS paths, the Windows names); `app/__init__.py` switches the `_findLib_ld` fallback off for the engine process on Linux before any dependency loads. Rechecked: no backend test file removes the stand-in any more; full suite 113 of 115 (the two real-model tests).
- `merge.py`: `_multiband` and the `multiband` branch in `blend()` (a Laplacian pyramid along the panorama seams, not gradient-domain); `align` takes `spherical` and `collage`; `_ghost_weight` and the `ghost` and `base` fields of `hdr` and `hdr_route` (synthetic bracket error 0.0450 to 0.0070). `stitch.py`: `sphere()`, and `register` bends with either projection.
- Replaced, quoted exactly: `lcms.py` `for name in ("lcms2", "liblcms2.so.2", "liblcms2.2.dylib", "lcms2.dll"):` with `path = ctypes.util.find_library(name) or name`, `found.append(path)` and the `except Exception: found.append(name)` fallback. `merge.py` `if projection != "cylindrical" and not distortion:`, `stitch.register(imgs, "cylindrical" if projection == "cylindrical" else ("reposition" if projection == "reposition" else "perspective"), 0)` and `changed = projection == "cylindrical" or ...`. `stitch.py` `if projection == "cylindrical":` and `out = [cylinder(im, f_used, fr[:2]) for ...]`.

## FITS extensions, DPX orientation, SubIFD pages, an XPM reader, graphics memory, the portable marker, packaging · _v1.89.7 (app/services/fits.py, app/services/dpx.py, app/services/imaging.py, app/services/xpm.py, app/services/metrics.py, app/core/config.py, setup/libcheck, setup/freeze_backend, setup/freeze_backend.bat, build_app, formvis, src-tauri, .github/workflows/desktop.yml, packaging/msix)

- `fits.py`: the first IMAGE extension when the primary holds no picture (`_data_size`, `_image_extension`), BITPIX 64, BLANK as missing, ROWORDER; `_header(data, pos=0)`. `dpx.py`: the orientation word at offset 768. `imaging.py`: SubIFD pages in `pages` and `decode_to_png` (`_subifd_pages`, `_subifd_image`); .xpm and .pm through the new `xpm.py` (XPM3 and XPM2, hex and CSS colour names).
- `metrics.py`: `graphics_memory()` (nvidia-smi, else the Windows counters, cached 2 s) as `gpu` in `/api/metrics`. `config.py`: a file named `portable` beside the frozen engine also turns portable mode on.
- Packaging (all built, unverified; no keys, tokens or updater key added; the updater stays gated): `desktop.yml` manual draft releases, more architectures, Windows signing only when its secrets exist, a tar.gz per architecture; `packaging/msix/AppxManifest.xml`; deb recommends and `setup/libcheck` (`./formvis libcheck [--dialogs]`); ONNX Runtime collected in both freeze scripts; `main.rs` keeps the web view data beside a portable Windows install.
- Replaced, quoted exactly: `fits.py` `if naxis < 2: raise FitsError("This FITS file holds no picture (NAXIS is under 2).")`. `config.py` the docstring `...a file named portable.txt sits beside the frozen engine...` and `(getattr(sys, "frozen", False) and (beside / "portable.txt").is_file())`. `metrics.py` `got.update({"pid": os.getpid(), "total": config.total_memory(), "uptime": int(time.time() - runtime.STARTED)})` (now with `gpu`). `build_app` `if [ "$open_app" = 1 ]; then "$CARGO_TARGET_DIR/release/formvis" >/dev/null 2>&1 & fi`. `freeze_backend` `extra+=(--collect-all rembg --collect-all onnxruntime --hidden-import rembg)`. `desktop.yml` the build step's if or else on `TAURI_SIGNING_PRIVATE_KEY`, the three-entry matrix, the zip names `formvis-portable-windows-x64.zip` and `formvis-linux-x64.tar.gz`, `os.environ['GITHUB_REF_NAME']` twice in `latest.json` with its three-platform `targets`, and the release job condition `startsWith(github.ref, 'refs/tags/v')`.

## Plugin folder routes, pack and UI control MCP tools, agent file roots and budgets, offline CLI, droplet data, 16-bit ProPhoto raw · _v1.89.5 (app/routers/plugins.py, app/routers/mcp.py, app/routers/mcp_pack.py, app/services/agents.py, app/routers/agents.py, app/services/raw_develop.py, app/services/imaging.py, app/routers/io.py, setup/cli.py, setup/cli_offline.py, setup/agents.py)

- `plugins.py`: `GET /api/plugins/folders`, `GET` and `PUT /folders/{id}/{path}`, `DELETE /folders/{id}` (path traversal and bad names give 422 or 404).
- `mcp.py`: 29 tools (134 in all), strict schemas, `_budgeted` output caps (text 200,000 characters, images 12 MB, settable), `file_roots` and `agents.limits()["roots"]` confining agent reads and writes, 8 calls in flight per client, Render Video progress and cancel; `mcp_pack.py` the ailabel, film and glb tools; `_EXPORTS` adds .psd, .psb, .ora. `agents.py` keeps `limits`; `GET/POST /api/agents/limits`.
- `raw_develop.py`: `SPACES` and a `space` argument (ProPhoto RGB through LibRaw, gamma 1.8); `/decode` takes `space` and returns `X-Profile`.
- `setup/cli.py`: `droplet_data`, `droplet_run`, `droplet_cmd` (`--data`, `--to`, `--quality`, `--suffix`, `--recursive`), `attach_files`, `OFFLINE_METHODS`; `setup/cli_offline.py` stack (mean, median, maximum, range, standard deviation equal to numpy), contact, fit, photomerge, hdr without the window.
- Replaced, quoted exactly: `mcp.py` `roots = [r for r in os.environ.get("FORMVIS_AGENT_ROOTS", "").split(os.pathsep) if r.strip()]   # when set, the only folders agents may read or write` (now also `or agents.limits()["roots"]`); `result = await task`; `_EXPORTS = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}`; `texture: frosted|blocks|canvas|tinyLens,`; `if name not in _FILES or (name == "place_image" and not args.get("path")):`. `agents.py` `_save` wrote `{"policies": _policies}`. `raw_develop.py` `def encode(x: np.ndarray, bits: int) -> np.ndarray:` (sRGB only) and `def develop(raw, wb: dict, o: dict, half: bool, bits: int, rawpy) -> np.ndarray:` with `output_color=rawpy.ColorSpace.sRGB` in both postprocess calls. `imaging.py` `raw_deep(..., develop: dict | None = None)` calling `..., half, 16, rawpy)`. `io.py` `develop: str = Form("")) -> Response:` without `X-Profile`. `cli.py` `words, flags, _ = split_flags(args, ("--format", "--out", "--name"))` and the script-writing body.

## Merge to HDR Pro align and exposure times, optimized JPEG · _v1.89.4 (app/routers/merge.py, app/services/imaging.py)

- `merge.py`: `hdr(images, align, times)` aligns only when asked and uses entered exposure times (a count mismatch raises); `hdr_route` takes `align` and `times` form fields. Replaced: `def hdr(images: list[bytes]) -> tuple[bytes, dict]:`, the unconditional `cv2.createAlignMTB().process(imgs, imgs)`, and `hdr_route(file: list[UploadFile] = File(...))`.
- `imaging.py`: JPEG save takes `optimize`. Replaced: `progressive=bool((options or {}).get("progressive")), dpi=(dpi, dpi), **extra)`, which now has `optimize=bool((options or {}).get("optimize")),` before `dpi=` (81,579 bytes plain, 77,428 optimized on the test image).

## DirectML choice, model folder scan, a download token, local files, user skins, seed for fal fill, ComfyUI probe and progress, quick sky · _v1.89.3 (app/services/compute.py, app/localgen/paths.py, app/localgen/model_manager.py, app/routers/system.py, app/services/generative.py, app/routers/generative.py, app/services/providers.py, app/routers/comfyui.py, app/localgen/inpaint.py, app/routers/sky.py)

- `compute.py`: `dml` (DirectML) in `DEVICES`, `PROVIDER` and `LABEL`; Automatic tries cuda, metal, dml, cpu; `paths.providers()` and `model_manager.providers()` return `compute.current()["providers"]` so every helper model follows the choice; `set_preference` releases sessions. `POST /api/models/scan` links files whose SHA-256 matches a pinned model; `GET/PUT /api/models/token` keeps a Hugging Face token in the keyring (last four shown) and sends it only to huggingface.co. `GET /api/localfiles/stats` and `POST /api/localfiles/clean`. `GET /api/skins` lists linted user theme files. API key status shows the last four characters. The fal fill route takes a seed.
- `comfyui.py`: `POST /api/comfyui/probe` (version, Python, PyTorch, devices, queue, node packs, and per kept recipe the missing nodes and unlisted models); `_watch` and `_follow` read the user's ComfyUI websocket for progress with a per-run client id (`/job` returns `progress`); the 1.88.7 same-host redirect guard is kept. `inpaint_warm` warms LaMa. `sky.py` `quick_sky` and `?quick=true`: a no-model sky method for when the model is not downloaded (IoU 0.89 clear, 0.97 overcast on synthetic scenes).
- Removed by the lead: a test the settings agent added to `tests/test_compute.py` (`test_directml_is_a_choice_and_the_last_automatic_gpu`), against the owner's no self-written tests rule.
- Replaced, quoted exactly: `paths.py` `providers()` was `import onnxruntime as ort\n    available = ort.get_available_providers()\n    return [name for name in PROVIDERS if name in available] or ["CPUExecutionProvider"]` (and the same logic in `model_manager.providers()`); `providers.py` `status()`'s one-line list comprehension became a loop adding `last4`; `comfyui.py`'s `client_id: "formvis"` and the `if job in running:` branch became `step = _PROGRESS.get(...)`.

## Photomerge layouts, cylindrical Auto-Align, lens correction in alignment, Auto-Blend halo control · _v1.89.2 (app/services/stitch.py, app/routers/merge.py)

- `stitch.py`: Perspective, Cylindrical and Collage layouts, a focal length from the pairwise homographies (701.6 against 700 true on synthetic views), cylindrical warping, a radial k1 estimate (0.0997 against 0.10) and vignette removal. `merge.py`: `_finish` (the crop and encode, moved out of `panorama`), `align` with Cylindrical, a reference layer and distortion correction (cylindrical 0.75 px mean error against ground truth), `_align_plain` (the old `align`), `_guided` for Halo Control in `blend`, and seamless tones by a mid-tone median ratio.
- Replaced, quoted exactly: the `panorama` crop block from `if crop:` / `small = cover[:: max(1, cover.shape[0] // 512), :: max(1, cover.shape[1] // 512)]` through `Image.fromarray(np.ascontiguousarray(rgba), "RGBA").save(out, "PNG")` and `return out.getvalue(), len(kept)` (now `_finish`); in `blend`, `wts` stays for non-halo runs and the tones `g = layers[0][0][both].mean(axis=0) / np.maximum(bgr[both].mean(axis=0), 1.0)` became a median ratio; the docstring line "Cylindrical is treated as Perspective." was removed.

## Readers, jobs, limits and agents: PFM and PAM CMYK, TGA split alpha, 10-bit HEIF, EXR layout and selection with Cryptomatte, link path safety, ComfyUI UI-format conversion, scratch folder, decompression limits, cross-origin isolation, 26 MCP tools, resources, transport limits, CLI info, convert, jobs and serve · _v1.89.1 (app/services/pnm.py, app/services/imaging.py, app/services/contained.py, app/routers/io.py, app/routers/system.py, app/services/comfy_convert.py, app/routers/comfyui.py, app/routers/undo.py, app/main.py, app/routers/mcp.py, app/services/agents.py, setup/cli.py, setup/mcp_stdio.py, setup/mcpb.py, setup/mcpb/manifest.json, setup/perf.py, setup/corpus.py, formvis, .claude-plugin/plugin.json)

- Readers: PFM and PAM CMYK (`read_pfm`, `_read_pam`), `POST /io/decode-split` (opaque colour and an alpha PNG for TGA), `heif_deep` (10-bit HEIF opens at 16 bits), `inspect_exr` with `POST /io/exr-layout` and `/io/exr-select` (parts, channel groups and Cryptomatte mattes per manifest object), `_plausible` refuses a header that declares an implausible size before decoding. `GET /api/file` resolves linked paths safely (`_link_target`: UNC refused, relative paths need a base and cannot leave it, the suffix is checked after symlinks, 1 GB cap). `comfy_convert.py` and `POST /api/comfyui/convert` turn a local ComfyUI editor-format workflow into API format using that ComfyUI's `/object_info` (the 1.88.7 same-host redirect guard is kept). `GET/PUT /api/undo/scratch` moves the history scratch folder. A middleware sets COOP same-origin and COEP credentialless on the window's pages (`FORMVIS_ISOLATED=0` turns it off).
- MCP 79 to 105: H1 added list_recipes, select_color, select_shape, select_range, set_active_layer, align_layers, group_layers, set_group, set_mask, add_filter, set_filter, set_text, list_history, take_snapshot, restore_snapshot, delete_snapshot, extend_canvas, export_layer, read_log, list_brush_tips, set_brush, sample_mean_color; set_layer takes locks, resize_image percent and long_side, export_image scale. H2 added file_info, convert_file, jobs_list, jobs_cancel (engine side, no window), five resources (document, layers, selection, commands, jobs), a 64 MB body limit (413), 32 calls in flight, a 24 MB reply budget and optional `FORMVIS_AGENT_ROOTS`; list_commands returns `enabled` and `keys`. CLI: info, convert, jobs, serve (JSON lines with `--root`), version and per-command help; `mcp_stdio.py --attach`; an .mcpb manifest and builder; a Claude Code plugin manifest. `./formvis perf` and `./formvis corpus` scripts.
- Replaced, quoted exactly:
  - `pnm.py`: the `wanted` tuple lines and `if depth not in (1, 2, 3, 4):` in `_read_pam`.
  - `mcp.py`: `if name in agents.RISKY_TOOLS:` and `at {args.get('path', 'a path')}, which Undo cannot restore"` in `_risk`; `"capabilities": {"tools": {}, "prompts": {}}` in both places; `try:\n        msg = json.loads(await request.body())\n    except ValueError:`; in tools/call `out = _ok(req_id, await task, modern)` became a size-checked `result`; list_commands' props `{"group": ..., "text": {"type": "string", "maxLength": 120}}`; set_layer's description "Changes a layer's name, visibility, opacity (0 to 1) or blend mode, or makes it the active layer." and its schema end `"active": {"type": "boolean"}}, ["id"], idempotent=True),`; resize_image's "Resamples the whole document to width x height pixels (keep the shape by scaling both by one factor)." with `}, ["width", "height"]),`.
  - `tests/test_mcp.py`: `d["capabilities"] == {"tools": {}, "prompts": {}}` (resources added).
  - `agents.py`: `"timeline_render": "overwrites a video file"}` gained convert_file; `setup/agents.py`: `("History", {"undo", "redo"})]` gained the new groups.
  - `cli.py` `split_flags`: `if a == "--yes":\n            flags["yes"] = True\n        elif a == "--run":`; the `call` headers gained `X-Formvis-Client`.

## Writers: PNG interlace, EXR compressions and channels, PFM, TIFF compression and BigTIFF, WebP lossless, JPEG grey and progressive, PDF grey and CMYK, fsync atomic saves; colour: built-in profiles, proof presets, gamut threshold, Profile Info · _v1.89.0 (app/services/png_write.py, app/services/contained.py, app/services/imaging.py, app/routers/io.py, app/services/projects.py, app/services/lcms.py, app/services/colour.py, app/routers/colour.py)

- `png_write.py`: Adam7 interlace with pHYs and iCCP (PIL reads the interlace flag 1 and equal pixels; cv2 and PIL decode 7 edge sizes with 0 mismatches). `contained.EXR_COMPRESSIONS` and `_binding_encode(img, opts)`: compression, half float, channels rgba, rgb, ya or y (all 8 compressions read back as themselves; lossless six exact); a PFM writer. TIFF: none, PackBits, LZW, Deflate and BigTIFF (none or Deflate; `imagecodecs` is absent so other BigTIFF compressions are refused), grey TIFF. WebP lossless (round trip equal), JPEG grey and progressive, PDF white or black background and grey or CMYK pages. `_write_atomic` fsyncs the file and the folder, and `/api/io/export` uses it (a failed save kept the old file and left no .tmp). Project zips carry QuickLook thumbnails. tests test_deep_io, test_api, test_comp_import 24 passed.
- `lcms.py`: ProPhoto, sRGB Linear, ACEScg, Rec. 2020 and Macintosh RGB (Gamma 1.8) built with `cmsCreateRGBProfile`, sGray and Dot Gain 20%, listed by `colour.profiles()` (ACEScg of linear sRGB red 0.6131 0.0702 0.0206). The gamut warning takes a delta E threshold (`gamutDelta`, 99 refused with 422). `profile_info` adds class, PCS, version, size and copyright. tests/test_colour.py 4 passed.
- Replaced, quoted exactly:
  - `contained.py`: `def _binding_encode(img: np.ndarray) -> "bytes | None":`; `header = {"compression": OpenEXR.ZIP_COMPRESSION, "type": OpenEXR.scanlineimage}` became `header = {"compression": getattr(OpenEXR, kind), ...}`; `with OpenEXR.File(header, {name: px}) as f:` became `with OpenEXR.File(header, packed) as f:`; `def _encode_worker(img: np.ndarray, q` became `(arg: tuple, q`; `def encode_exr(img: np.ndarray) -> bytes | None:` and `out = _run(_encode_worker, img)` became `encode_exr(img, opts=None)` and `_run(_encode_worker, (img, opts or {}))`.
  - `io.py`: `    target.write_bytes(file.file.read())` became `_write_atomic(target, file.file.read())`; the encode-deep formats gained `"pfm"`.
  - `imaging.py`: `elif fmt == "tiff": rgba.save(out, "TIFF", compression="tiff_lzw", dpi=(dpi, dpi), **extra)` became `return _tiff(...)`; the PDF branch's `flat = Image.new("RGB", rgba.size, (255, 255, 255))` takes the background and mode.
  - `projects.py` `_write_atomic`: the old body had no flush or fsync.
  - `lcms.py` grey branch: `if gamma is None: params = (c_double * 5)(2.4, 1 / 1.055, 0.055 / 1.055, 1 / 12.92, 0.04045); curve = lib.cmsBuildParametricToneCurve(None, 4, params) else: curve = lib.cmsBuildGamma(None, gamma)`.

## Raw: identification by content, metadata, raw-stage tone and noise in the develop, list_fonts · _v1.88.9 (app/services/raw_develop.py, app/services/imaging.py, app/routers/io.py, app/routers/mcp.py)

- `raw_develop.sniff` identifies raw files by content (RAF, ORF, RW2, MRW, X3F, CRW, CR3 and CR2 magics, the DNGVersion tag, maker TIFFs with SubIFDs), so a DNG named .tif decodes the same (diff 0); `info` gives make, model, sensor size, CFA pattern, white balance multipliers, orientation and baseline exposure (`POST /io/raw-info`; a non-raw gets 415). `imaging.is_raw` and `raw_info`; `decode_to_png` and `/io/decode` use `is_raw`.
- `develop`, `tone`, `encode` in linear light: Exposure, Highlight Recovery (LibRaw clip, unclip, blend, rebuild), Noise Reduction (FBDD and a guided-filter `denoise`; this LibRaw build ignores the wavelet threshold), adaptive Black Point, Shadows, Highlights, Clarity, Texture and Dehaze, through a `develop` JSON field on `/io/decode` at 8 and 16 bits. At zero the curve equals LibRaw's default within 1; a noisy DNG's flat-region spread went 2.2 to 0.54. tests/test_raw.py 4 of 4.
- `list_fonts` (MCP, 79 tools): families, or one family's four faces with whether the file is readable and how many characters it maps.
- Nothing removed or replaced.

## Twelve MCP tools: boxes, sample_box, frequency_separation, sample_depth, depth_edit, set_crop, export_mask · _v1.88.8 (app/routers/mcp.py)

- 66 to 78 tools: `boxes_list`, `boxes_add`, `boxes_set`, `boxes_remove`, `boxes_from_selection`, `boxes_clear` (at most 24 boxes), `sample_box` (mean colour in a box), `frequency_separation` (radius 1 to 250), `sample_depth` and `depth_edit` (flatten, nearer, farther, smooth, snap, inside a selection when there is one), `set_crop` (box, angle, output size and resolution), `export_mask` (a layer mask or the selection as a PNG; `_FILES["export_mask"] = ({".png"}, False)`; refuses folders outside the allowed ones, relative paths, other types and an existing file unless overwrite). Each has a `USE_WHEN` line. Nothing removed. tests/test_mcp.py 9 of 9.
- Not built: depth_from_layer (the command returns before the model finishes), apply_preset (presets live in panel constants), select_by_text, realism_pass, match_edges, ComfyUI graph tools (declined), set_status.

## ComfyUI sign-in, a saved models folder, chats kept and cleared · _v1.88.7 (app/services/comfyui_auth.py, app/routers/comfyui.py, app/services/llm.py, app/routers/llm.py, app/localgen/paths.py, app/localgen/model_manager.py, app/services/segment.py)

- `comfyui_auth.py`: none, basic, bearer or a custom header for the user's own ComfyUI server; the secret goes to the keyring (a 0600 file when there is none) and is never returned; bad header names, `Host` and unknown modes are refused with 422. `/api/comfyui/auth` reads and saves it; `_request` adds the headers to every ComfyUI call. With a sign-in, `_SameHostRedirects` follows a redirect only to the same scheme, host and port: urllib copies the request's headers onto a redirect, so a ComfyUI that redirected elsewhere would have handed the credentials to that server (the agent flagged it; fixed before release). Checked with two stand-in servers: a same-host redirect kept `Bearer tok123`, a cross-host one was refused and the other server saw no header; without a sign-in redirects follow as before.
- `llm.py`: chats kept is a setting (`keep`, at most `CHAT_LIMIT_MAX`) and `DELETE /api/llm/chats` clears them (keep 3 after 5 saves left 3). `paths.saved_folder` and `GET/PUT /api/models/folder`: a models folder chosen in Preferences, read at the next start; `FORMVIS_MODELS_DIR` still wins; a relative path is refused.
- Replaced, quoted exactly: `for old in chats()[CHAT_LIMIT:]:` became `for old in chats()[keep:]:`; the eight `outbound.request(` calls in `routers/comfyui.py` became `_request(`.

## Six MCP tools and wider get_image and new_document; seed for fal generation; free helper models · _v1.88.6 (app/routers/mcp.py, app/services/generative.py, app/routers/generative.py, app/routers/system.py)

- New tools (60 to 66): `ping` (version, window live, allowed, documents; never opens a window or asks consent), `close_document` (by id or active), `list_plugins`, `select_feather`, `select_grow` (positive grows, negative contracts), `select_point` (inside and outside points). `get_image` gains `view` (document, editor, layer), `id`, a 1:1 box, `format` and `quality`; `new_document` gains `aspect` and `size_class` (1k, 2k, 4k; sides in steps of 16) and no longer requires width and height (16:9 at 1k gave 1024x576, 21:9 at 2k 2048x880). `GET /api/mcp/registration` gives the Claude Code lines and the Claude Desktop JSON for Agent Connect's copy buttons. tests/test_mcp.py 9 of 9.
- `generative.generate` and the `/generative/generate` route take `seed` (sent to fal when set and not -1). `GET /api/helpers` and `POST /api/helpers/free` list and release formvis's own ONNX sessions.
- Replaced, quoted exactly:
  - `_tool("get_image", "The document as it looks, as a PNG image, its longer side at most max_size pixels.", {"max_size": {"type": "integer", "minimum": 64, "maximum": 2048, "default": 1024}}, read=True, idempotent=True),` and `_tool("new_document", "Opens a new document.", {"width": {...}, "height": {...}, "name": {...}, "background": {...}}, ["width", "height"]),`.
  - `def generate(prompt: str, width: int, height: int) -> bytes:` with the docstring `"""A picture from `prompt` alone with FLUX1.1 [pro], as PNG, at generation_size(width, height)."""`; `async def generate(prompt: str = Form(""), width: int = Form(1024), height: int = Form(1024), provider: str = Form("fal")) -> Response:` and `png = await run_in_threadpool(generative.generate, prompt, width, height)`.

## Engine log file, one engine per data folder, switches, process metrics, PCX, XPM and preset kinds on disk · _v1.88.5 (app/core/runtime.py, app/core/config.py, app/main.py, app/routers/system.py, app/routers/io.py, app/services/metrics.py, formvis_engine.py)

- `core/runtime.py`: `start_logging` writes `Logs/formvis-engine.log` through a `RotatingFileHandler` (1 MB, 3 backups; `FORMVIS_LOG_BYTES`, `FORMVIS_LOG_LEVEL`) and carries the uvicorn loggers; `GET /api/log` returns the tail (command `copy-engine-log`). At a 2048-byte limit 120 requests gave the log and .1 to .3, each at most 2046 bytes.
- `claim` and `release`: `engine.lock` in the data folder; a second engine on the same folder exits 2 with a message, a lock left by a dead or zombie process is replaced. Only the desktop entry (`formvis_engine.py main`) claims it: a claim in the app's lifespan stopped any second server in the same folder, the MCP stdio test's own server included, so it was taken out of `app/main.py` (the lifespan still calls `release`, which only removes a lock this process holds).
- `apply_switches`: `--user-data-dir`, `--portable`, `--port`, `--no-comfy` (the ComfyUI routes are left out; the window disables their commands), `--tiles` and `--no-tiles` (reported, not yet honoured by the page). `config.portable_dir()`; `data_dir()` takes the switch or `FORMVIS_DATA_DIR`, then a portable folder, then `~/Formvis`.
- `services/metrics.py` and `GET /api/metrics`: working set, peak, private bytes, threads, the computer's free and total memory (Linux measured: 566 MB working set, 4850 of 8030 MB free; the Windows and macOS branches are untested).
- `routers/io.py` `DISK_KINDS` gained `.pcx`, `.xpm` and the preset kinds.
- Removed from `app/main.py` lifespan, quoted exactly: `    runtime.claim(data)`.

## Language-model chat: tool exclusions, saved chats, token usage, a picture budget · _v1.88.3 (app/services/llm.py, app/routers/llm.py)

- `/chat` drops the tools named in `body.exclude`; `chat()` keeps at most the newest 4 pictures a request (`_budget_pictures`, an oversize one dropped) and returns the service's prompt, completion and total tokens and a `pictures` count. Saved chats live in the data folder under `chats/` with owner-only permissions, local callers only (`require_local`): a bad id is 404, a chat over 2 MB is 413, at most 100 are kept.
- Replaced: the old body of `chat()` sent `"messages": messages` with no usage and no picture count; it now sends `_budget_pictures(messages)` and returns usage. Added `import re`, `import time` and `from app.routers.terminal import require_local`.

## Four agent tools: select_mask, list_settings, set_settings, ui_inspect · _v1.87.8 (app/routers/mcp.py)

CLOSE_GAPS P21. Only additions; the catalogue goes from 56 to 60 tools, none in CORE, each with its USE_WHEN line.

- `select_mask` (transparency, layer mask or vector mask as the selection, invert, mode, optional layer); `list_settings` (the scalar preferences); `set_settings` (validates the name and type, asks the person first, then saves and applies through the window's preferences so values stay in range); `ui_inspect` (a CSS selector and a limit: tag, id, text, label, visible, disabled, pressed and box for each match).
- Measured through the window: select_mask on a 200 x 120 document answered "Selected from Background's transparency: 200 by 120 at 0, 0", the mask source on a layer with none "Background has no layer mask."; set_settings took History States from 100 to 50 and refused a string and an unknown name; ui_inspect on "button" found 3,003 and returned 3. Not done: a ui_screenshot tool.

## The Relight runtime installs from the app; MoGe-2 runs through it · _v1.87.7 (app/localgen/relight_runtime.py, app/localgen/relight_scene.py, app/localgen/relight_split.py)

CLOSE_GAPS D39, the owner's audit: the model file already downloaded from Local models (checked: a real 141 MB download reached ready), but nothing installed the Python packages MoGe-2 needs, and a frozen engine cannot take them.

- `relight_runtime.py` (new): a virtual environment of its own at models/relight-runtime, as Krea 2 has (`install(report, cancelled)` from requirements_relight.txt or the pinned `PINNED` list plus numpy, pip output streamed for progress and cancel, then an import check of torch and moge; refused without git, which the moge package needs; ready at once when the engine's own Python already has the packages), `start()` (one job at a time), `status()`, `installed()`, `engine_has_moge()`, `infer()` (runs MoGe-2 in the runtime's Python and returns the arrays as npz). `relight_split.py`: `GET /api/relight/runtime` and `POST /api/relight/runtime/install` (202) after `_moge_ready`.
- `relight_scene.py`: `moge_ready()` is `engine_has_moge() or installed()`; replaced:

```python
    try:
        import importlib.util
        return importlib.util.find_spec("moge") is not None and importlib.util.find_spec("torch") is not None
    except Exception:
        return False
```

  `_moge_raw(small)` runs in this process when it can, otherwise through the runtime; `_moge_scene` uses it. Moved out of `_moge_scene` into `_moge_raw`: `global _moge`, `import torch`, `from moge.model.v2 import MoGeModel`, `if _moge is None:` with `_moge = MoGeModel.from_pretrained(str(model_manager.model_file(MOGE_FILE))).eval()`, and `with torch.inference_mode():` with `out = _moge.infer(torch.from_numpy(small.astype(np.float32) / 255).permute(2, 0, 1), use_fp16=False)`; replaced `n = out["normal"].cpu().numpy().astype(np.float32)`, `z = out["depth"].cpu().numpy().astype(np.float32)` and `fx = float(out["intrinsics"].cpu().numpy()[0, 0])` (now plain arrays).
- Checked on a scratch engine with pip replaced by a stub: install 202, a second POST answered the same job, cancel ended it, the next run reached done; `/runtime` ready and `/engines` moge true; a stub MoGe in the runtime gave the same normals, depth and focal as the in-process path. Not run: a real PyTorch install (1 to 2 GB) or the GitHub moge package; Marigold still needs the packages in the engine itself; each runtime call loads the model again.

## WBMP, DDS and Cineon read · _v1.87.7 (app/services/wbmp.py, app/services/cin.py, app/services/imaging.py, app/routers/io.py)

CLOSE_GAPS P15.

- `wbmp.py` (`looks_like_wbmp`, `read`, `WbmpError`) and `cin.py` (10-bit left-justified, packed, 8, 12 and 16-bit, the density curve from `dpx.py`), new. `imaging.py` routes .wbmp in `_sniffed` and .cin in `decode_to_png`; DDS goes to Pillow. Replaced: `from app.services import camera_profiles, dcp, dpx, fits, ico, pnm, qoi, tga` and `except (qoi.QoiError, pnm.PnmError, tga.TgaError, ico.IcoError) as exc:` (both gained the new modules). `io.py` `decode_deep` reads Cineon at 16 bits (the import was `from app.services import camera_profiles, dpx, fits, imaging, pnm`).
- Measured: WBMP 13 x 3 alternating 0 and 255; DXT5 DDS 8 x 8 (206,28,57); Cineon 4 x 2: R 685 to 255, G 95 to 0, B 400 to 90, `/decode-deep` 64 bytes at 16 bits.

## BMP, FITS and WBMP written; PNG level and JPEG subsampling · _v1.87.6 (app/services/fits.py, app/services/imaging.py, app/routers/io.py)

CLOSE_GAPS P16. Only additions.

- `fits.py` `write`: a primary HDU, BITPIX 8, three planes or one grey plane, rows bottom-up, padded to 2,880 bytes. `imaging.py` `ENCODINGS`, `_flat_white`, `_wbmp`, and `encode` branches for bmp (32-bit with alpha or 24-bit on white), fits, wbmp, png (compress level, optimize) and jpeg (subsampling). `io.py` `EXPORT_TYPES` gains fits and wbmp.
- `tests/test_api.py` `test_encode_refuses_unknown_formats_and_bad_images` used bmp as the unknown format; bmp is real now, so it sends xyz (was `data={"format": "bmp"}).status_code == 415`).
- Measured with curl and Pillow on a scratch engine: FITS RGB plane [200,30,30] at (5,5) on a 37 x 21 picture; PNG level 0 3,218 bytes, level 9 225; JPEG 4:4:4 read back with sampling 0.

## Patent guard: the declined feature cannot come back unnoticed · _v1.87.6 (setup/line_counts.py, CLAUDE.md, .claude/skills/formvis-harness/SKILL.md)

The owner: Content-Aware Scale and its skin-tone protection must not come back and are declined for patents.

- `line_counts.py` `DECLINED` (content-aware-scale, contentAwareScale, ContentAwareScale, Content-Aware Scale, /api/seam, /seam/, seam carving, carve_width, carveWidth, Protect skin tones) and `declined_problems()`: product code under frontend/src (not the translation tables, which keep their unused strings on purpose), backend/app, src-tauri/src and native that names it fails `./formvis counts --check`. `check()` returns it beside the scrollbar problems (was `return problems + scrollbar_problems(root)`). Checked on a scratch clone: adding `contentAwareScale` to a frontend file and "seam carving" to a backend file gave 2 problems and exit 1; the real tree passes.
- `CLAUDE.md` and harness law 10 state the ban and the two related warnings (no Poisson blending after the adaptive Content-Aware Fill; no live fill during the Content-Aware Move drag). The ledger marks PC-UI-0071, PC-UI-0937 and PC-EN-0216 declined.

## Gray files decoded with their profile · _v1.87.5 (app/routers/io.py)

CLOSE_GAPS D37. Only additions.

- `io.py` `decode_gray` (`POST /api/io/decode-gray`, after `decode_cmyk`): the gray and alpha bytes of an 8-bit L or LA file and its embedded profile when it is a GRAY profile; 204 for 16-bit, multi-page or not gray.

## Model routes: remove, download sources, the Relight depth model's state · _v1.87.5 (app/localgen/model_manager.py, app/localgen/relight_split.py)

CLOSE_GAPS D36, D39 and D42. Only additions apart from one dictionary line.

- `model_manager.py`: `DELETE /api/models/{model}` removes a model's files and sidecars (409 for the generation models managed elsewhere, the safety filter, or one downloading); `GET /api/models/sources` (`{models: {id: {mode, url}}}`) and `PUT /api/models/{model}/source` with `SourceBody` (`mode` upstream, mirror or custom; 400 for a missing or non-http(s) URL, 404 for an unknown model) write `sources.json`, which `source_for` already read. The line `"license": "CreativeML Open RAIL++-M", "downloadGB": 5.2}` gained a following entry.
- `relight_split.py` `/engines` also answers `moge` and `mogeModel` (`_moge_ready`).
- Measured on a scratch engine: the sky model downloaded (176 MB, checksum checked) and DELETE left it not ready; DELETE on a managed model 409; PUT mirror wrote `{"skyseg":{"mode":"mirror","url":"https://mirror.example.com/m/"}}` and the next download went to the mirror host; PUT upstream reset it.

## NOTICE.md replaced with the owner's reviewed version · _v1.87.5 (NOTICE.md)

The owner's licence review (2026-10-19, against `src-tauri/Cargo.lock`, a clean install of both requirements files, the wheels' native libraries and the shipped npm packages) supplied a complete NOTICE.md (817 lines), used as given (it replaced the 235-line file: new rows for fontdb, @tauri-apps/api and onnx, OpenEXR moved into Distributed, and the sections for the shell's crates, the engine's Python packages, native libraries in the wheels, required credits, LGPL source with the written offer, the Linux AppImage and keeping the file current). Changed by hand after: the shell row names tauri-plugin-single-instance, a table "Added with tauri-plugin-single-instance (1.87.4)" lists its 33 crates with their licences from `cargo metadata`, and the DNG specification row names the document without its publisher. The FreeType credit's year 2026 matches 2.14.3 (packaged in April 2026). New beside it: `licenses/` (233 files, 4.6 MB: python/ 49 distributions, python-ml/ 50, npm/ 10, onnxruntime-ThirdPartyNotices.txt, and the crate pages rust-src-tauri.html (598 crates) and rust-formvis-render.html (139) made with cargo-about 0.9.2), `setup/collect_licenses.py` that regenerates it, `src-tauri/about.toml` and `about.hbs`, and `"resources": { "../licenses": "licenses" },` added to `bundle` in `tauri.conf.json` (checked with `cargo check`, which copied the folder; no full `tauri build` run). flatbuffers, antlr4-python3-runtime and cuda-toolkit carry no licence file in their wheels or sources, so they are listed, not invented.

## /api/seam removed · _v1.87.5 (app/routers/seam.py deleted, app/main.py)

Declined by the owner's IP review: seam carving and its skin-tone protection.

- Deleted `app/routers/seam.py` (140 lines: `_energy`, `_seam`, `_remove`, `_insert`, `carve_width`, `carve`, `skin_mask`, `POST /content-aware-scale`, `PROTECT = 1_000_000.0`, `MAX_PIXELS = 12_000_000`). Its full text is in git: `git show v1.87.4:backend/app/routers/seam.py`.
- `main.py` removed:

```python
from app.routers import seam as _seam  # noqa: E402  (1.55.4)
app.include_router(_seam.router, prefix="/api/seam")   # Content-Aware Scale (1.55.4, M4)
```

- The frontend's `engine/neural.ts` `skinMask()` and Skin Smoothing stay: not seam-based. Tests named for seams test tile edges, not seam carving.
- Warnings for future work: no gradient-domain (Poisson) blending after the adaptive Selection-Aware Fill; no live fill of the vacated area during the Content-Aware Move drag.

## Animation frames route · _v1.87.5 (app/services/imaging.py, app/routers/io.py)

CLOSE_GAPS D38. Only additions.

- `imaging.py` `MAX_ANIMATION_FRAMES = 500`, `frames(data, filename)`: a GIF or WebP of two or more frames, each seeked and converted to RGBA (Pillow applies disposal and blending), as PNGs with width, height, plays and per-frame delays; None for one frame; refused past 500 frames or the megapixel limit in total. `io.py` `POST /api/io/frames` (`animation_frames`): a 4-byte length, a JSON header, then the PNGs, as /exr-parts answers.
- Measured: GIF delays 100/250/400 and plays 0; WebP the same delays and plays 3; GIF with no loop block plays 1; one frame answers `{count: 1}`.

## Every export type allowed in the desktop app; Artboards to PDF embeds the profile · _v1.87.5 (app/routers/io.py, app/services/pdf_icc.py)

CLOSE_GAPS D35 and D41.

- `io.py` `EXPORT_TYPES`: one tuple of the 51 extensions the window writes (png, jpg, jpeg, webp, avif, tif, tiff, bmp, gif, pdf, svg, ai, eps, qoi, tga, ico, dpx, pbm, pgm, ppm, pnm, pam, exr, hdr, psd, psb, ora, fvd, fmv, formvis, mp4, webm, zip, cube, 3dl, csp, look, lut, json, csv, txt, atn, abr, grd, aco, ase, act, pat, csh, asl, sh); `EXPORT_NAME` and `OUTPUT_KINDS` are built from it, so /io/export, /io/write-path and /io/outputs agree. Replaced:

```python
EXPORT_NAME = re.compile(r"^[^/\\:*?\"<>|\x00-\x1f]{1,160}\.(png|jpg|jpeg|fvd|fmv|formvis|webp|tif|tiff|pdf|avif|dpx|psd|qoi|pbm|pgm|ppm|pam|tga|ico)$", re.IGNORECASE)
OUTPUT_KINDS = (".png", ".jpg", ".jpeg", ".webp", ".avif", ".tif", ".tiff", ".pdf", ".psd", ".psb", ".fvd", ".fmv", ".gif", ".qoi", ".tga",
                ".ico", ".dpx", ".pbm", ".pgm", ".ppm", ".pam", ".exr", ".mp4", ".zip", ".svg")
```

- `pdf_icc.py` `embed_rgb_profile(pdf, icc)`: rewrites Pillow's PDF with the profile as one ICCBased stream that every page image uses (JPEG and JPEG 2000 layouts). `io.py` `pdf_pages` reads the profile once, embeds an RGB one and answers `X-ICC: embedded` or `skipped`. Replaced: the docstring's ``to JPEG at 100 when the engine's Pillow has no JPEG 2000). `icc` is checked and then not embedded: Pillow's PDF`` and `writer carries no profile."""`, `ImageCms.ImageCmsProfile(io.BytesIO(icc.file.read()))`, `return Response(out.getvalue(), media_type="application/pdf")`.
- Measured on a desktop-mode scratch engine: 31 export names 200 (before, the old pattern refused gif, mp4, webm, ora, psb, hdr, exr, ai, zip, cube, 3dl, csp, json, csv, txt, atn, abr, grd, aco, ase, pat and sh); exe, bat, js, html, `.hidden.png`, `../../evil.exe`, `a:b.png`, no extension and `a.png.exe` 400; `../../x.png` lands inside Exports. PDF: ICCBased 0 to 2, profile bytes once, `qpdf --check` clean, a Lab profile skipped.

## Profiles in 16-bit and banded exports · _v1.87.4 (app/routers/io.py, app/routers/bands.py)

CLOSE_GAPS D14 remainder.

- `io.py` `encode_deep` takes optional `icc` and `icc_name`: a PNG gains an iCCP chunk after IHDR; a TIFF with a profile is written by tifffile (zlib, unassociated alpha, tag 34675). Without a profile the output is as before. Replaced: `def encode_deep(file: UploadFile = File(...), width: int = Form(...), height: int = Form(...), format: str = Form("png")) -> Response:`, its docstring `"""A 16-bit PNG or TIFF from RGBA, 16 bits a channel, little-endian (1.53.6, H1)."""` and `return Response(out.tobytes(), media_type={"png": "image/png", "hdr": "image/vnd.radiance", "exr": "image/x-exr"}.get(format, "image/tiff"))`.
- `bands.py` `begin(request, width, height, ppi, name)`: a request body of ICC bytes is written as iCCP. Replaced: `async def begin(width: int, height: int, ppi: float = 72.0) -> dict[str, str]:` and `"""Opens a PNG of `width` by `height` RGBA pixels at `ppi`; rows follow, top first."""`.
- Measured with Pillow: banded PNG with a profile carries the 588-byte source profile, without one none; 16-bit PNG uint16 with iCCP; 16-bit TIFF tag 34675, 16 bits per sample.

## Other products' names out of the engine's comments · _v1.87.4 (app/routers/io.py, app/routers/merge.py, app/routers/video.py, app/services/camera_profiles.py, app/services/dcp.py, app/services/imaging.py)

CLOSE_GAPS P26, the owner's rule. Comments and docstrings reworded to name the file format or specification instead of a product (for example "as the TIFF specification and Photoshop have them" is now "as the TIFF specification has them"; "Photoshop's layout" is "the PSD layout"; "the folder Adobe's converters keep theirs in" is "the shared system folder other raw converters keep theirs in"). Kept on purpose because they are identifiers the code needs: the IANA PSD media type `image/vnd.adobe.photoshop` (io.py, twice), the camera profile names matched in `PREFERRED`, and the system folder paths the shared camera profiles live in (camera_profiles.py).

## MCP arguments checked, paths confined, cancel honoured; SAM device; vignette removal · _v1.87.3 (app/routers/mcp.py, app/routers/system.py, app/routers/merge.py)

CLOSE_GAPS P05 (D31, D32, D33, D22). Window side: `ui/panels/align-blend-dialog.ts` `removeVignette`, `VignetteGain`.

- D31 `mcp.py`: `SCHEMAS`, `_typed`, `_invalid` validate every call against the tool's input schema (unknown keys, missing required, types, ranges, enums, patterns, nested items) and answer a tool error naming the argument and the allowed values; `notifications/cancelled` cancels a pending call (`_cancel`, `_inflight`, `_cancelled`; error -32800). The POST handler's `return Response(status_code=202)   # a notification` became a branch for cancels, and `out = _ok(req_id, await _agent_call(_client_of(request, params, sid)[0], name, args), modern)` became validate then run as a task kept in `_inflight`.
- D32: `_OVERWRITE`, `_FILES`, `_system_roots`, `_inside`, `_confined`, `_refused`; `_path(raw, kinds, reading, overwrite=False)` resolves symlinks, refuses system folders and an existing file unless `overwrite: true` (added to the save_project, export_image and timeline_render schemas). Replaced head of `_path`:

```python
    path = Path(os.path.expanduser(str(raw or "").strip()))
    if not str(raw or "").strip() or not path.is_absolute():
        raise ValueError("Give an absolute path, for example /Users/you/Pictures/photo.png (~ works too).")
    if path.suffix.lower() not in kinds:
        raise ValueError(f"{path.name}: formvis takes {', '.join(sorted(kinds))} here.")
    if reading and not path.is_file():
```

  and the four call sites' literal suffix sets (`_PICTURES | _PROJECTS`, `{".png", ".jpg", ".jpeg", ".webp"}`, `{".mp4", ".gif", ".zip"}`, `{".fvd"} if name == "save_project" else set(_EXPORTS)`), now `_FILES[name][0]`; the three "replacing a file there" texts.
- D33 `system.py` `_select_object`: the ONNX branch reports cpu, cuda or mps from the first provider. Replaced: `return {"available": True, "model": "SAM 2.1 tiny", "device": "onnx", "reason": "ONNX Runtime" if model_manager.ready("sam2-onnx") else "ONNX Runtime; the model (about 155 MB) downloads on first use"}`.
- D22 `merge.py` `align`: `_vignette_gains`, `_LUT`, `_MAX_GAIN` fit one radial falloff from the aligned overlaps and return `gains`; the window applies them. Replaced the docstring's "vignette removal is not done." and `return {"matrices": out, "layers": info, "vignette": "not applied" if vignette else "off"}`.
- D16 (window): `engine/abr.ts` `readDescSpacing` (spacing from the brush descriptor, was a fixed `spacing: 0.25` for version 6 and later), `io/brush-library.ts` passes it, `engine/brush-dynamics.ts` `BrushPreset.spacing`, `engine/index.ts` `applyBrushPreset` sets it (was `this.brushShape = { ...this.brushShape, angle: preset.angle ?? 0, roundness: preset.roundness ?? 100 };`).
- Measured: 'verticle' answers "use one of: horizontal, vertical."; /etc, /usr, symlinks to /etc refused, /tmp and home allowed, an existing file refused without `overwrite`; vignette pairs: mean error 21.8 to 2.7 and 17.3 to 3.0; ABR spacing 60 kept, v6 descriptor 80 and 10 read as 0.8 and 0.1. Backend suite: 111 passed, the two real-model tests fail for missing models. Not tested: Windows paths, a real version 6 ABR file.

## Palette PNG for Image Assets · _v1.87.3 (app/services/imaging.py)

- D23: `ENCODINGS` gains `png8`; `encode` quantises RGBA to 256 colours (fast octree, Floyd-Steinberg) and writes a palette PNG with transparency in its palette and the given ppi. The branch `if fmt == "tiff":` became `elif`. Checked: a 64 x 64 noisy RGBA with a transparent band came back mode P with `transparency`, 4,790 bytes against 16,405 for the full-colour PNG.

## Home's file details and stand-in thumbnails · _v1.87.1 (app/routers/io.py, app/routers/projects.py, app/services/project_format.py)

- `io.py`: `POST /io/stat` (`{paths}`, at most 200, behind `_local`): size, modification time and whether each file exists.
- `project_format.py`: `stand_in_thumbnail(data)`, the bottom picture layer at 512 px for a project saved before thumbnails. `projects.py` `thumbnail` falls back to it (was `pf.read_thumbnail(target.read_bytes())` alone). The owner's .fmv answers 200 with a 242 KB PNG.

## .fvd projects, thumbnails, files by path · _v1.87.0 (app/routers/projects.py, app/routers/io.py, app/routers/mcp.py, app/services/project_format.py, tests/test_api.py, tests/test_legacy.py)

CLOSE_GAPS P01. The owner's saved project (`2CD3A33C-....fmv`, 4 layers, a Relight layer) opens through `/projects/library`, `/projects/import` and the new `/projects/open-path`; the failure he saw was the window sending a whole folder to `/projects/import`.

- `projects.py`: `EXT` is `.fvd`, `OLD_EXTS` is `(".fmv", *legacy.PROJECT_EXTENSIONS)`. Replaced:

```python
#: The library writes .fmv; projects with the extensions from before the rename (core/legacy.py) are still read, listed,
#: opened and deleted, and saving one again writes .fmv in its place.
EXT, OLD_EXTS = ".fmv", legacy.PROJECT_EXTENSIONS
```

- `projects.py` new: `_thumb`, `_local` (403 unless `X-Formvis: 1`; a foreign page cannot send the header past the CORS preflight), `_disk_path`, `_write_atomic`, `POST /projects/save-to`, `POST /projects/open-path`, `GET /projects/thumbnail`. `save` and `package` take a `thumbnail` upload. `save`'s write moved into `_write_atomic`; removed from `save`:

```python
    blob = pf.write_zip(data, assets)
    fd, tmp_name = tempfile.mkstemp(dir=target.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(blob)
        os.replace(tmp_name, target)
    except BaseException:
        Path(tmp_name).unlink(missing_ok=True)
        raise
```

  and from `package`: `return Response(pf.write_zip(data, assets, root), media_type="application/zip")`.
- `project_format.py`: `THUMBNAIL`, `MAX_THUMBNAIL` (4 MiB); `write_zip(..., thumbnail=b"")` writes `thumbnail.png` beside the manifest when it is a PNG; `read_thumbnail(data)`. Readers before 1.87.0 skip the entry (`_collect` reads only `manifest.json` and `images/`).
- `io.py`: `EXPORT_NAME` takes `fvd`; new `DISK_KINDS`, `OUTPUT_KINDS`, `POST /io/read-path`, `POST /io/write-path`, `GET /io/outputs` (the exports folder and one level down, newest 200).
- `mcp.py`: `save_project` writes `.fvd`; `open_file` takes `.fvd` and `.fmv`; `agents sync` regenerated the tool reference.
- Tests: the two library tests now expect `.fvd` where they expected `.fmv` (the contract changed on purpose); 111 of 115 pass, the 2 real-model tests need models not installed here, the README count was stale before this change (14,600 against about 15,000) and is now 15,150.

## Stale unpack folders swept at start · _v1.86.3 (formvis_engine.py)

- The owner's Mac after the 1.86.2 checks: no `formvis-engine` process running, 31 `_MEI` folders in `$TMPDIR`, about 5.3 GB (116, 337, 338, 406 and 916 MB ones, one size per build of the day, and 12 empty). The servers had not outlived the app, but nearly every launch left its folder. The 1.86.0 launcher's name template is `%s_MEI%08xXXXXXX` (from its strings): the launcher's pid in hex, then six random characters.
- `sweep_stale_unpacks()` (new), called in `main` after `watch_parent()`: in the frozen engine on POSIX, a daemon thread lists the folder holding `sys._MEIPASS` and removes every `_MEI([0-9a-f]{8})[A-Za-z0-9]{6}` folder but its own whose pid is gone (`os.kill(pid, 0)` raising `ProcessLookupError` or `PermissionError`). Checked on mock folders: dead full and dead empty removed; a live pid, its own folder, an old-style `_MEI89Pw8z` and a non-`_MEI` folder kept.

## The frozen engine stops with the app · _v1.86.2 (formvis_engine.py)

- `watch_parent()` (new), called first in `main`: on POSIX, a daemon thread polls `os.getppid()` every 2 s; when the parent changes (the one-file launcher was forced closed), it removes `sys._MEIPASS` if that folder is a `_MEI` one and calls `os._exit(0)`. The 1.86.0 engine is a 320 MB one-file bundle that unpacks 997 MB (3,164 files, 843 MB of native libraries, torch's CPU library alone 386 MB) at every launch; the shell's forced stop reached only the launcher, so the server and that folder could outlive the app. The unpacking itself still happens each launch (DEV_PLAN 37.53, a one-folder build).

## The room's own light · _v1.85.0 (app/localgen/relight_scene.py, relight_split.py)

- `solve`: the room's shading is second-order SH over its normals (three robust reweightings) times `exp(blur(log(Y / SH), size / 12))` filled across the subject, normalised at the room's 75th percentile and clamped 0.35 to 1.5 (replaced the room's flat `+ (1 - mask)` shading of 1). Room normals are MoGe-2's where the room is seen, filled smoothly behind the subject (`_fill` per channel; replaced only the slope of the blurred layer). The room layer's depth is blurred at `size / 100` (was `size / 30`).
- `relight_split.py`: the full-size shading clamp is 0.15 to 1.6 (was 0.15 to 1.3) so a bright window side keeps its range.

## The scene in camera space · _v1.84.0 (app/localgen/relight_scene.py, relight_split.py)

- `relight_scene.py`: `_moge_scene` (replaces `_moge_normals`) returns MoGe-2's normals, metric depth (0 and unsure where MoGe masks it, such as sky), that mask and the focal length as a fraction of the width. `solve` works in log distance: unsure and stray pixels (more than 0.08 from a 5-pixel median) refilled with `_fill`, the subject's median at 1; without MoGe, Depth Anything's relative depth becomes `1 / (0.3 + 0.7 d)` with a focal of 1.2. Two layers as before, now `zs` and `zb`; the subject's `thickness` is its width over the focal (0.08 to 0.8) and the background is kept at least that far behind it. Normals from depth slope come from `_slope_z_normals(z, fpx)` (`n = (gx f / z, gy f / z, 1)`). The result gains `focal`, `thickness`, `bg_depth`, `bg_normals`; `depth` is now distance, not nearness. Removed:

```python
def _slope_normals(d: np.ndarray, size: int, relief: float = 0.7) -> np.ndarray:
    gy, gx = np.gradient(_blur(d, 1.2) * relief * size)
    n = np.stack([-gx, -gy, np.ones_like(gx)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)
```

and in `solve` the nearness pipeline (`d = _depth(g)`, `med = cv2.medianBlur((d * 255).astype(np.uint8), 5)...`, `bg = np.minimum(bg, subj - 0.03)`, `n_sub = _moge_normals(g)`, `n_bg = _slope_normals(bg, size)`), as at tag v1.83.0.
- `relight_split.py`: `extra` and `pack` carry `bg_depth` (f16) and `bg_normals` (f16 x 3) after the texture, `focal` and `thickness` in the header.

Verified on the benchmark portrait: MoGe-2 focal 1.74 of the long side, subject 0.87 to 1.05, background median 2.32, thickness 0.26.

## Texture for glints · _v1.83.0 (app/localgen/relight_scene.py, relight_split.py)

- `relight_scene.py`: `texture`, the photo's fine detail (`|g - blur 1.5| + 0.5 |g - blur 4|` on the square root of luminance, blurred 0.8, over its 95th percentile, times the subject mask x 1.5), in the result dict; the shading clamp is 0.4 to 1.3 on the grid (replaced `np.clip(S, 0.15, 1.3)`).
- `relight_split.py`: `extra` carries `texture`; `pack` writes it as u8 after the mask.

## Relight's scene · _v1.82.0 (app/localgen/relight_scene.py new, relight_split.py, model_manager.py, requirements_relight.txt, tests/test_localgen_krea2.py)

- `relight_scene.py` (new): `solve(rgb)` on a grid of at most 832 cells: Depth Anything depth with stray outline pixels (more than 0.08 from a 5-pixel median) refilled (`_fill`, normalised blurs coarse to fine); the subject from U2-Net (`services.background._u2net_onnx`, soft-thresholded); two layers, the subject's depth extended past its outline and the background's filled behind it, blurred at size/30 and kept 0.03 behind the subject; normals from MoGe-2 small (`_moge_normals`, `MoGeModel.infer(..., use_fp16=False)` at a short side of 518, OpenCV frame turned to Relight's: x, y, -z) for the subject, else the slope of its layer, the background's from its layer; the original light as second-order SH of the smoothed luminance over the subject's normals, fitted with four robust reweightings, normalised at the subject's 90th percentile, clamped 0.15 to 1.3, 1 on the background; `level`, the mean luminance of photo over shading on the subject. MoGe ran in 12 s on the CPU for the 464 x 832 grid.
- `relight_split.py`: `_scene_split` (albedo = photo / upsampled shading, signed residual, plus depth, mask, level, geometry) replaces `_classic` in `_split` (replaced: `result = _marigold(rgb) if engine == "marigold" else _classic(rgb)`); `pack` takes the optional fifth element and writes depth (f16) and mask (u8) after the normals with `scene`, `level`, `geometry` in the header (replaced: `albedo, shading, residual, normals = result` and the header line). `_classic` and its helpers stay for a later fallback.
- `model_manager.py`: MODELS `moge-2-vits-normal` (MIT, optional) and its PINNED hash (79a16621...); `requirements_relight.txt` gains `moge` at commit 74fbce05.
- `tests/test_localgen_krea2.py`: the optional allow-list gains `moge` (replaced the `startswith(("krea", "flux2-klein", "marigold"))` tuple).

Verified: 112 tests pass; `test_the_real_lama_fills_a_hole_from_its_surroundings` fails for want of the LaMa download here, as at 1.75.0.

## Relight split, finer face normals · _v1.78.0 (app/localgen/relight_split.py)

- `_shading`: a non-skin material is normalised at its 75th percentile, skin still at the 96th (hair sheen read as fully lit made the rest of the hair look shadowed and lifted it). Replaced: `level = float(np.percentile(est[core], 96)) if core.sum() > 100 else float(est.max())`.
- `_normals`: depth gradients averaged over a tenth of the face width, not a fifth, so the nose and cheeks shape the light. Replaced: `r = max([f["box"][2] for f in faces], default=s / 26) / 5`.

## Relight keeps the subject · _v1.76.0 (app/localgen/relight_split.py, app/localgen/model_manager.py)

The owner on 1.75.0: Marigold's albedo "is not the same face at all", and every split so far was "isolation and layered segment filtering" that degraded the subject. The classic engine is rewritten so the albedo is always `photo / shading` with a smooth shading field, so identity is the original's by construction; residual is signed and rebuilds the photo exactly (max error 6e-8).

- `relight_split.py`: new `KEEP_SIDE` (1024, the working side), `PARTS`, `PARTS_FILE`, `_parts_session`; `_blur`; `_faces` (YuNet via `face.find_faces` when `yunet-face` is ready); `_materials` (MediaPipe selfie multiclass to background, hair, skin, clothes, refined by a guided filter on the luminance; without it, 5 chroma k-means clusters, skin index -1); `_features` (eyes from landmarks, lips by a* above the skin's median inside the mouth ellipse, after formlit's `ai/parts.py`); `_shading` (per material: fill outside it, close fw/12 then open fw/18 so lashes and nostrils drop and shadow edges stay, 4 bilateral passes at half size, a guided pass r fw/8 on the filled luminance so the penumbra ramp is followed, gaps over 0.2 log moved into the shading, normalised at the 96th percentile of the material; clamp 0.02 to 1.25); `_normals` (Depth Anything gradient normals, cliff-masked, plus a head ellipsoid per face blended by a smoothstep of its interior over hair and skin); `_classic(rgb)` (working-size estimate, guided upsample of the shading, deep-shadow deblock with chroma calmed, removed noise into the residual). `_split` key gains the readiness of the parts and face models; `split` chooses Marigold only when asked; `engines` reports `regions` (`parts` or `colour`) and `faces`.
- Removed, quoted in full:

```python
def _sam_regions(rgb: np.ndarray, key: str) -> np.ndarray | None:
    from app.services import segment

    if not segment.available():
        return None
    h, w = rgb.shape[:2]
    out = io.BytesIO()
    Image.fromarray(rgb).save(out, "PNG")
    try:
        segment.encode(key, out.getvalue())
    except Exception:
        return None
    labels = np.full((h, w), -1, np.int32)
    area = np.full((h, w), np.inf, np.float32)
    cols, rows, n = 6, 8, 0
    for j in range(rows):
        for i in range(cols):
            x, y = (i + 0.5) * w / cols, (j + 0.5) * h / rows
            try:
                with Image.open(io.BytesIO(segment.select(key, [(x, y, 1)]))) as m:
                    mask = np.asarray(m.convert("L")) > 127
            except Exception:
                continue
            mask = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0
            size = float(mask.sum())
            if size < 0.01 * h * w:
                continue
            take = mask & (size < area)
            labels[take] = n
            area[take] = size
            n += 1
    if n == 0:
        return None
    if (labels < 0).any():
        _, nearest = cv2.distanceTransformWithLabels((labels < 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        seeds = np.zeros(nearest.max() + 1, np.int32)
        seeds[nearest[labels >= 0]] = labels[labels >= 0]
        labels = np.where(labels < 0, seeds[nearest], labels)
    return labels


def _chroma_regions(lin: np.ndarray) -> np.ndarray:
    chroma = lin / (lin.sum(-1, keepdims=True) + 1e-3)
    feat = (cv2.GaussianBlur(chroma, (0, 0), 2)[..., :2] * 12).reshape(-1, 2).astype(np.float32)
    _, _, centres = cv2.kmeans(feat[::7], 6, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1e-3), 2, cv2.KMEANS_PP_CENTERS)
    return ((feat[:, None, :] - centres[None]) ** 2).sum(-1).argmin(1).reshape(lin.shape[:2]).astype(np.int32)


def _classic(rgb: np.ndarray, key: str) -> tuple:
    lin = _lin(rgb)
    size = max(rgb.shape[:2])
    log_y = np.log(_lum(lin) + 1e-3)
    r = max(2, size // 120)
    smooth = _guided(log_y, log_y, r, 0.02)
    smooth = _guided(smooth, smooth, r, 0.02)
    labels = _sam_regions(rgb, key)
    if labels is None:
        labels = _chroma_regions(lin)
    lit = np.zeros_like(smooth)
    for label in np.unique(labels):
        mask = labels == label
        if mask.sum() < 32:
            lit[mask] = smooth[mask].max()
            continue
        lit[mask] = np.percentile(smooth[mask], 92)
    lit = _guided(log_y, lit, max(2, size // 200), 0.05)
    shading = np.exp(np.clip(smooth - lit, np.log(0.04), 0.15)).astype(np.float32)
    shading3 = np.repeat(shading[..., None], 3, -1)
    albedo = np.clip(lin / shading3, 0, 1)
    return albedo.astype(np.float32), shading3, np.zeros_like(lin), None
```

  Replaced lines: `result = _marigold(rgb) if engine == "marigold" else _classic(rgb, "relight-" + key)`; `key = hashlib.sha1(data).hexdigest() + engine`; `use = "marigold" if engine in ("auto", "marigold") and marigold_ready() else "classic"`; in `engines`, `from app.services import segment` and `"regions": "sam" if segment.available() else "colour",`. Why the old split failed: the SAM grid cut one material into pieces each normalised to its own lit level, the edge-keeping smoothing kept eyes and brows in the shading, and the albedo clip at 1 lost highlights.
- `model_manager.py`: PINNED `selfie-multiclass/model.onnx` and MODELS `selfie-multiclass` (Apache-2.0, 16 MB), the hash matching formlit 0.45.3's pin and the real download.

Verified: `_classic` 3.5 s at 736x1326 and 6.0 s at 2208x3978 on the CPU; reconstruction error 6e-8; through the window with `relight.apply`, a key from the left and from the right move the face's shadow to the opposite side and the face stays the same person (full-size crops beside the original). Tests: 111 pass; `test_the_skill_is_in_step_with_the_catalogue` and `test_the_engine_reports_sam` fail at HEAD 1.75.0 too (agents sync needs the window; SAM reporting in this sandbox), `test_segment_onnx` passes alone.

## Relight's light split · _v1.75.0 (app/localgen/relight_split.py new, app/localgen/model_manager.py, app/main.py, requirements_relight.txt new, tests/test_localgen_krea2.py)

- `relight_split.py`: `runtime_ready`, `models_ready`, `marigold_ready`; `_run_once` (load one Marigold pipeline in bfloat16 from the fp16 files, run at 768 px resized by PIL with `processing_resolution=0`, release it: the pipeline's own bf16 resize raises NotImplementedError on the CPU, and two float32 pipelines beside SAM and Depth Anything were OOM-killed at 8 GB); `_marigold` (albedo from photo / shading where shading is above about 0.012 to 0.06, guided-filter cleaned, the model's albedo, level-matched, only below; normals with y flipped to image space); `_sam_regions` (6 by 8 prompts through `segment.select`, masks opened by 5 px, at least 1 percent of the picture, smallest wins, gaps filled from the nearest region with `distanceTransformWithLabels`); `_chroma_regions` (fallback); `_classic`; `_split` (two results cached by SHA-1 and engine); `pack`; routes `GET /api/relight/engines`, `POST /api/relight/split`.
- `model_manager.py`: PINNED rows for the 24 Marigold files (hashes of the small files computed from the downloaded snapshot, of the weights from the Hub's LFS oids, all re-checked by the real download); MODELS `marigold-iid-lighting` and `marigold-normals`, optional, licence CreativeML Open RAIL++-M, revisions 08c3930b and 09cfdd25.
- `main.py`: router registered. Replaced line: `for _router in (... _lg_style.router, _lg_face.router, _lg_sky.router):` (now with `_lg_relight.router` before `_lg_face.router`).
- `tests/test_localgen_krea2.py`, `test_every_krea_file_is_pinned_to_a_revision_and_kept_out_of_bulk_downloads`: the allow-list of optional models gains the `marigold` prefix. Replaced: `if "GPL" not in model_manager.MODELS[k]["license"] and not k.startswith(("krea", "flux2-klein")) and k != "nsfw-filter"`.

Verified: downloads through `/api/models/{id}/download` with every pin matching; `_marigold` 48.6 s, peak RSS 4262 MB; `_classic` 5.2 s; tests `-k "depth or local or model"` pass but for `test_the_real_lama_fills_a_hole_from_its_surroundings` (LaMa not downloaded) and `test_segment_onnx` (passes with `FORMVIS_MODELS_DIR` set). Version lines removed:

```text
__version__ = "1.74.1"
version = "1.74.1"
version = "1.74.1"
  "version": "1.74.1",
```

## Float depth for Relight · _v1.74.1 (app/localgen/depth.py)

Relight needs depth finer than 8 bits: at its relief one grey level is about 5 px of height, which banded the normals. `_normalised` (the model run and min-max scaling, shared), `depth_map` (unchanged PNG for Depth Blur), `depth_values` (float32 resized bicubically in mode F to the size asked, clipped 0 to 1), and `depth_local` gains query `fmt` (`png` default, `f32`), `width`, `height` (1 to 16384, else the picture's size); the f32 answer is little-endian bytes with `X-Depth-Width` and `X-Depth-Height`. Replaced:

```python
def depth_map(picture: Image.Image) -> Image.Image:
    rgb = picture.convert("RGB")
    width, height = rgb.size
    small = np.asarray(rgb.resize((SIZE, SIZE), Image.Resampling.BICUBIC), np.float32) / 255.0
    x = ((small - MEAN) / STD).transpose(2, 0, 1)[None].astype(np.float32)
    out = _run(x)
    d = np.asarray(out).reshape(SIZE, SIZE).astype(np.float32)
    lo, hi = float(d.min()), float(d.max())
    norm = (d - lo) / (hi - lo) if hi > lo else np.zeros_like(d)
    img = Image.fromarray(np.clip(norm * 255 + 0.5, 0, 255).astype(np.uint8), "L")
    return img.resize((width, height), Image.Resampling.BICUBIC)
async def depth_local(image: UploadFile = File(...)) -> Response:
```

Verified: the engine run locally with the pinned model (SHA-256 matched) answered 975,936 bytes for 368 by 663; backend tests `-k "depth or local"`: 25 passed, 1 failed (`test_the_real_lama_fills_a_hole_from_its_surroundings`, which needs the LaMa model downloaded first; unrelated). Version lines removed:

```text
__version__ = "1.74.0"
version = "1.74.0"
version = "1.74.0"
  "version": "1.74.0",
```

## Version only · _v1.74.0

No engine code changed in 1.74.0. MCP agents reach `relight.apply` through the existing `run_command` tool. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.73.0"
version = "1.73.0"
version = "1.73.0"
  "version": "1.73.0",
```

## Version only · _v1.73.0

No engine code changed in 1.73.0. Relight reuses `POST /api/depth/local` (Depth Anything V2 Small) as it is. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.72.8"
version = "1.72.8"
version = "1.72.8"
  "version": "1.72.8",
```

## Version only · _v1.72.8

No engine code changed in 1.72.8 (alpha). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.72.7"
version = "1.72.7"
version = "1.72.7"
 "version": "1.72.7",
```

## Version only · _v1.72.7

No engine code changed in 1.72.7. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.72.6"
version = "1.72.6"
version = "1.72.6"
 "version": "1.72.6",
```

## Version only · _v1.72.6

No engine code changed in 1.72.6 (close-out). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.72.5"
version = "1.72.5"
version = "1.72.5"
 "version": "1.72.5",
```

## A font not installed answers 204 · _v1.72.5 (routers/system.py, __init__.py)

- `routers/system.py`, `font_file`: a family with no file on this computer now answers 204 with `X-Formvis-Font: missing` instead of 404, since absence is an answer and a 404 makes the browser log a failed load. A bad family name is still 400. Replaced:

```python
    if path is None or path.suffix.lower() not in _FONT_TYPES or not path.is_file():
        raise HTTPException(status_code=404, detail=f"No font file found for {name}.")
```

- Version lines removed, the desktop shell's quoted too:

```text
__version__ = "1.72.4"
version = "1.72.4"
version = "1.72.4"
 "version": "1.72.4",
```

## Version only · _v1.72.4

No engine code changed in 1.72.4 (`tests/test_deep_io.py` now writes its EXR through `contained.encode_exr`; `/api/capabilities` already reported `dataDir`). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.72.3"
version = "1.72.3"
version = "1.72.3"
 "version": "1.72.3",
```

## OpenEXR through the binding when OpenCV has no codec · _v1.72.3 (services/contained.py, __init__.py)

- `services/contained.py`: the venv's OpenCV 5.0 ships no OpenEXR codec, so every single-part EXR decode and Export EXR returned nothing. `_decode_worker` and `_encode_worker` fall back to new `_binding_decode` and `_binding_encode` over the OpenEXR binding (3.5.2, already a requirement since 1.71.5), still inside the contained child; a round trip is exact for 3 and 4 channels. Replaced:

```python
        img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_UNCHANGED)
        ok, out = cv2.imencode(".exr", np.ascontiguousarray(img))
        q.put(out.tobytes() if ok else None)
```

- `tests/test_deep_io.py::test_32_bit_hdr_exr_and_tiff_round_trip_past_white` still fails: the test itself calls `cv2.imencode('.exr')` in-process.
- Version lines removed, the desktop shell's quoted too:

```text
__version__ = "1.72.2"
version = "1.72.2"
version = "1.72.2"
 "version": "1.72.2",
```

## Version only · _v1.72.2

No engine code changed in 1.72.2. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.72.1"
version = "1.72.1"
version = "1.72.1"
 "version": "1.72.1",
```

## Version only · _v1.72.1

No engine code changed in 1.72.1 (the browser build works on the window's side; the engine's `/capabilities` is its one probe). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.71.9"
version = "1.71.9"
version = "1.71.9"
 "version": "1.71.9",
```

## Version only · _v1.71.9

No engine code changed in 1.71.9. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.71.8"
version = "1.71.8"
version = "1.71.8"
 "version": "1.71.8",
```

## Lab PSD writing, DEV_PLAN 36.11 · _v1.71.8 (routers/io.py, __init__.py)

- `routers/io.py`, new `encode_lab_psd` (`POST /io/encode-lab-psd`) after `encode_cmyk_psd`. psd-tools' own Lab writer converts from RGB, so the document is built as RGBA (keeping each layer's transparency channel), then `header.color_mode = ColorMode.LAB`, `header.channels = 3`, the composite planes set with `image_data.set_data`, and written with `psd._record.write(out)` (`psd.save` redraws the composite as RGB). Bytes as Photoshop stores them: L 0..255 for 0..100, a and b 0..255 with 128 neutral. Nothing replaced.
- Checked: written through `api.encodeLabPsd` and read back with `api.decodeLab`: header `8BPS`, colour mode 9, layer position and size kept, a pixel back as L 100, a 150, b 90, a transparent pixel at alpha 0.
- Version lines removed, the desktop shell's quoted too:

```text
__version__ = "1.71.7"
version = "1.71.7"
version = "1.71.7"
 "version": "1.71.7",
```

## Camera Raw white balance and preview, DEV_PLAN 36.21 · _v1.71.7 (services/imaging.py, routers/io.py, __init__.py)

- `imaging.py`, `_wb_kwargs` (new): as shot with no adjustment returns `{"use_camera_wb": True}`, as before; otherwise rawpy `user_wb` multipliers from as shot, daylight or a gray-world average (auto), times Temperature (2^(0.8 t/100) on red, its inverse on blue) and Tint (2^(-0.5 t/100) on green).
- `imaging.py`, `_raw_args` (new): validates `wb` and `bits`, clamps Temperature and Tint to -100..100; errors are `DecodeError`.
- `imaging.py`, `_raw`: `wb`, `temperature`, `tint`, `half`; a camera profile applies only with the plain as-shot white balance (an explicit profile with a custom white balance is a `DecodeError`). Replaced:

```python
                rgb = raw.postprocess(use_camera_wb=True, output_color=rawpy.ColorSpace.sRGB, output_bps=8)
```

  and `rgb = _profiled(raw, chosen)` became `_profiled(raw, chosen, half)`.
- `imaging.py`, `_profiled`: `half` to `half_size=half`. Replaced: `linear = raw.postprocess(use_camera_wb=True, output_color=rawpy.ColorSpace.raw, output_bps=16, gamma=(1, 1), no_auto_bright=True)`.
- `imaging.py`, `raw_deep` (new): 16 bits per channel sRGB RGBA little-endian, with `_check`'s size limit. `decode_to_png` passes the new arguments.
- `routers/io.py`, `decode`: form fields `wb`, `temperature`, `tint`, `bits`, `half` (defaults as before; with all absent the PNG is byte-identical); `bits=16` on a RAW returns octet-stream with X-Width, X-Height, X-Depth. Replaced:

```python
def decode(file: UploadFile = File(...), page: int = Form(0), camera_profile: str = Form("auto")) -> Response:
```

- Checked on `tests/fixtures/synthetic.dng`: full 64 by 48, half 32 by 24; a cool Temperature raises blue and green; Tint and Daylight change the output; 16 bits returns uint16 RGBA with alpha 65535; a bad `wb` and a profile with a custom white balance are refused. `pytest -k "raw or decode"`: 7 passed.
- Version lines removed, the desktop shell's quoted too:

```text
__version__ = "1.71.6"
version = "1.71.6"
version = "1.71.6"
 "version": "1.71.6",
```

## Version only · _v1.71.6

No engine code changed in 1.71.6 (the Object Finder reuses `/api/ops/select-object` and its embedding cache; the assistant reuses `/api/llm/chat`). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.71.5"
version = "1.71.5"
version = "1.71.5"
 "version": "1.71.5",
```

## Multi-part OpenEXR, DEV_PLAN 36.15 · _v1.71.5 (services/contained.py, routers/io.py, requirements.txt, requirements_macos.txt, NOTICE.md)

- `services/contained.py`, new `_parts_worker`, `MAX_PARTS` (64), `MAX_PART_PIXELS`, `is_multipart_exr`, `decode_exr_parts` (nothing replaced): the OpenEXR binding (3.5.2) reads every part inside a spawned child, like the OpenCV decode, so untrusted bytes are never parsed in the engine. Per part: name, size, data window offset relative to the canvas (part 1's display window joined with every data window), RGBA float32 (the `RGBA` or `RGB` group, else the first channel as grey with alpha 1). `is_multipart_exr` reads only the version flags (byte 5, bit 0x10), so a single-part file never starts the new child; `decode_exr` and `decode-deep` are untouched.
- `routers/io.py`, new route `exr_parts` (`POST /io/exr-parts`, before `encode_deep`): a 4-byte little-endian JSON length, JSON `{count, width, height, parts:[{name,width,height,x,y}]}`, then each part's RGBA as little-endian float32. One part, or a file the child cannot read as parts, answers `{count: 1}` and the window opens it the single-part way.
- `requirements.txt`: `OpenEXR==3.5.2` after tifffile; `requirements_macos.txt`: `OpenEXR` after tifffile. `NOTICE.md`: an OpenEXR (Academy Software Foundation) row, BSD-3-Clause.
- Checked: a three-part file (64 by 48; beauty ZIP with alpha, diffuse 32 by 24 at (10, 8) ZIPS without alpha, specular uncompressed) reads back with diffuse's red channel equal to its source; a single-part file answers count 1; garbage answers None. Over HTTP from the window the three names come back in order.

## Version only · _v1.71.5

No other engine code changed in 1.71.5. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.71.4"
version = "1.71.4"
version = "1.71.4"
 "version": "1.71.4",
```

## Version only · _v1.71.4

No engine code changed in 1.71.4 (Export As metadata reuses the window's XMP writer). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.71.3"
version = "1.71.3"
version = "1.71.3"
 "version": "1.71.3",
```

## Version only · _v1.71.3

No engine code changed in 1.71.3. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.71.2"
version = "1.71.2"
version = "1.71.2"
 "version": "1.71.2",
```

## Version only · _v1.71.2

No engine code changed in 1.71.2. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.71.1"
version = "1.71.1"
version = "1.71.1"
 "version": "1.71.1",
```

## Version only · _v1.71.1

No engine code changed in 1.71.1. Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.70.9"
version = "1.70.9"
version = "1.70.9"
 "version": "1.70.9",
```

## Version only · _v1.70.9

No engine code changed in 1.70.9 (Generative Fill's providers use the `provider` field `/generative/fill` has taken since 1.58.4). Removed version lines, the desktop shell's quoted too:

```text
__version__ = "1.70.8"
version = "1.70.8"
version = "1.70.8"
 "version": "1.70.8",
```

## Version only · _v1.70.8

No engine code changed in 1.70.8. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.70.7"
version = "1.70.7"
version = "1.70.7"
 "version": "1.70.7",
```

## Version only · _v1.70.7

No engine code changed in 1.70.7. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.70.6"
version = "1.70.6"
version = "1.70.6"
 "version": "1.70.6",
```

## Version only · _v1.70.6

No engine code changed in 1.70.6. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.70.5"
version = "1.70.5"
version = "1.70.5"
 "version": "1.70.5",
```

## Release 1.70.5 · _v1.70.5 (app/__init__.py)

Joined and probed: `GET /api/file` gave 200 for an image, 400 for a non-image suffix and 404 for a missing path; `cargo check --offline` clean with `pick_image_path`. The native dialog itself needs a desktop run to see. Removed version lines (the desktop shell's quoted too):

```text
__version__ = "1.70.4"
version = "1.70.4"
version = "1.70.4"
 "version": "1.70.4",
```

## Desktop link paths and slices · _v1.70.5 (app/routers/system.py, src-tauri/src/main.rs)

- app/routers/system.py, `linked_file` (`GET /api/file?path=`): returns the bytes of an existing regular file whose suffix is in `_LINK_IMAGE_SUFFIXES` (the extensions `pickLinkSource` lists), with a guessed media type and a Last-Modified header; 400 for another suffix, 404 for a missing or non-regular file.
- src-tauri/src/main.rs, `pick_image_path` (async command, `tauri_plugin_dialog::DialogExt`, `add_filter("Images", ...)`, `blocking_pick_file`): returns the picked file's disk path or None; registered in `generate_handler!` after `system_fonts`. The default capability needed no change (app commands are not gated by a capability without a build-time command manifest).

## Release 1.70.4 · _v1.70.4 (app/__init__.py)

Joined and probed: `POST /api/spell/check` answered "Helo" and "recieve" with suggestions in English and "mundoo" with "mundo" in Spanish, skipping NASA and x2; `POST /api/reveal` gave 404 for a missing path and 200 for a real one. Removed version lines (the desktop shell's quoted too):

```text
__version__ = "1.70.3"
version = "1.70.3"
version = "1.70.3"
 "version": "1.70.3",
```

## Reveal linked files · _v1.70.4 (app/routers/system.py)

- app/routers/system.py, `RevealBody` and `reveal` (POST /api/reveal): 404 when the path does not exist; macOS `open -R`; Windows `explorer /select,`; Linux `dbus-send` FileManager1.ShowItems, falling back to `xdg-open` on the parent folder (501 when neither exists). Popen, no shell. Logged at the join; the builder ran out of budget.
- Nothing removed.

## Check Spelling and missing fonts · _v1.70.4 (app/services/spell.py, app/routers/system.py, requirements.txt, requirements_macos.txt)

- app/services/spell.py, `check`, `_checker`, `_worth_checking`: new. A cached pyspellchecker `SpellChecker` per language (en, es, it; others use en); unknown words only, up to 6 suggestions, skipping numbers, words with digits, single letters and ALL-CAPS words up to 5 letters.
- app/routers/system.py, `SpellBody`, `spell_check`: new `POST /api/spell/check`, body `{words: string[], lang: string}`, answers `{unknown: [{word, suggestions}]}`.
- requirements.txt: `pyspellchecker==0.9.1`; requirements_macos.txt: `pyspellchecker`. The desktop lists hold only PyInstaller and are unchanged. NOTICE.md has the new row.
- Nothing removed.

## Version only · _v1.70.3

No engine code changed in 1.70.3. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.70.2"
version = "1.70.2"
version = "1.70.2"
 "version": "1.70.2",
```

## Version only · _v1.70.2

No engine code changed in 1.70.2. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.70.1"
version = "1.70.1"
version = "1.70.1"
 "version": "1.70.1",
```

## Release 1.70.1 · _v1.70.1 (app/__init__.py)

Checked: `tests/test_api.py` 16 of 16. Probed through the running engine: Inter, an installed font with a `frac` feature, came back from `/api/fonts/file`. The page registered it as `Inter__ot_<hash>` with `"frac" 1`, and "1/2 3/4" at 48 px rendered 111 px wide instead of 172 (the fractions set as single glyphs). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.9"
version = "1.69.9"
version = "1.69.9"
 "version": "1.69.9",
```

## Font file route, DEV_PLAN 32.6 part b · _v1.70.1 (app/routers/system.py)

`GET /api/fonts/file?family=X&bold=0|1&italic=0|1` returns a font file's bytes so the window can register a FontFace with OpenType features. It asks `fc-match` (list argument, no shell) and keeps the answer only when it is the requested family (fc-match otherwise answers with a fallback font), else scans the usual font folders for a file whose name holds the family. Only .ttf, .otf, .ttc, .woff and .woff2 files are read, served as font/ttf, font/otf, font/collection, font/woff or font/woff2; the request never names a path, and nothing found is a 404.

## Version only · _v1.69.9

No engine code changed in 1.69.9. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.8"
version = "1.69.8"
version = "1.69.8"
 "version": "1.69.8",
```

## Version only · _v1.69.8

No engine code changed in 1.69.8. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.7"
version = "1.69.7"
version = "1.69.7"
 "version": "1.69.7",
```

## Release 1.69.7 · _v1.69.7 (app/__init__.py)

Probed end to end: with the window open, `./formvis cli process cli_in.png --run invert --format png --out <dir> --suffix _cli --yes` opened the 30 by 20 picture (200, 40, 40), inverted it, exported `cli_in_cli.png` reading (55, 215, 215), moved it beside the input, and closed its document (the window's own two documents stayed open); exit 0. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.6"
version = "1.69.6"
version = "1.69.6"
 "version": "1.69.6",
```

## cli process and droplet · _v1.69.7 (setup/cli.py, formvis)

`./formvis cli process <input...>` reads each file, base64s it into `open-image-data`, runs the `--run id key=value` commands in order, then `--action` through `play-action`, then `export-to-file` named `<stem><suffix>.<format>`, always closes with `close-document`, and moves the exported file from the engine's exports path to `--out` (default beside the input) with `shutil.move`; it prints one line per file, exits 1 if any failed, and refuses risky commands without `--yes`. `./formvis cli droplet <action>` writes an executable `<action>-droplet.sh` with this repo's absolute path baked in, plus a `.cmd` twin calling `python setup\cli.py process %*`. The launcher's usage text names both. The engine is unchanged; the move assumes the CLI and engine share a machine.

## Version only · _v1.69.6

No engine code changed in 1.69.6. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.5"
version = "1.69.5"
version = "1.69.5"
 "version": "1.69.5",
```

## Version only · _v1.69.5

No engine code changed in 1.69.5. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.4"
version = "1.69.4"
version = "1.69.4"
 "version": "1.69.4",
```

## Version only · _v1.69.4

No engine code changed in 1.69.4. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.3"
version = "1.69.3"
version = "1.69.3"
 "version": "1.69.3",
```

## Release 1.69.3 · _v1.69.3 (app/__init__.py)

Checked: `tests/test_deep_io.py` and `tests/test_api.py` 18 of 19, the one failure the known 32-bit EXR round trip that fails on the baseline too. Probed through the running engine: a 16-bit FITS gave 60 by 40 at depth 16, the image's 1000 counts at 65535 and its zero floor at 0 after the flip; a -32 FITS gave depth 32 in 0 to 1; `/decode` turned the 16-bit file into an 8-bit picture that opened as a 60 by 40 document. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.2"
version = "1.69.2"
version = "1.69.2"
 "version": "1.69.2",
```

## FITS reader, DEV_PLAN 34.7 · _v1.69.3 (app/services/fits.py, app/routers/io.py)

New app/services/fits.py (numpy only): `is_fits`, `FitsError` and `read(data)` for the primary HDU in BITPIX 8, 16, 32, -32 and -64 with BZERO and BSCALE, NAXIS3 of 3 as RGB and otherwise plane 1 as grey, flipped bottom-up. It stretches on open (0.25 and 99.75 percentiles, NaN ignored, then asinh(10 x) / asinh(10)); integer data returns uint16 RGBA at 16 bits, floating point returns float32 RGBA in 0..1 at 32 bits. `/decode-deep` has a FITS branch beside the Netpbm one (415 on FitsError), and `/decode` turns a FITS file into an 8-bit PNG through the same reader.

## Version only · _v1.69.2

No engine code changed in 1.69.2. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.69.1"
version = "1.69.1"
version = "1.69.1"
 "version": "1.69.1",
```

## Version only · _v1.69.1

No engine code changed in 1.69.1. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.9"
version = "1.68.9"
version = "1.68.9"
 "version": "1.68.9",
```

## Version only · _v1.68.9

No engine code changed in 1.68.9. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.8"
version = "1.68.8"
version = "1.68.8"
 "version": "1.68.8",
```

## Version only · _v1.68.8

No engine code changed in 1.68.8. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.7"
version = "1.68.7"
version = "1.68.7"
 "version": "1.68.7",
```

## Version only · _v1.68.7

No engine code changed in 1.68.7. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.6"
version = "1.68.6"
version = "1.68.6"
 "version": "1.68.6",
```

## Version only · _v1.68.6

No engine code changed in 1.68.6. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.5"
version = "1.68.5"
version = "1.68.5"
 "version": "1.68.5",
```

## Version only · _v1.68.5

No engine code changed in 1.68.5. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.4"
version = "1.68.4"
version = "1.68.4"
 "version": "1.68.4",
```

## Release 1.68.4 · _v1.68.4

Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.3"
version = "1.68.3"
version = "1.68.3"
 "version": "1.68.3",
```

## Crop and Straighten Photos, DEV_PLAN 30.3 part b · _v1.68.4 (app/routers/merge.py)

Files: `app/routers/merge.py` (`crop_photos`, `POST /api/merge/photos`: background from the border median, colour-distance mask, close/open/erode, external contours above 1 percent, `minAreaRect` folded to -45..45, `getPerspectiveTransform` + `warpPerspective`; JSON `photos` of base64 PNG with `rect`). Nothing removed. Checked with TestClient on a 600 by 400 canvas, photos 200x140 at 8 degrees and 180x220 at -12: results 202x142 and 181x222.

## Release 1.68.3 · _v1.68.3

Engine tests: 108 passed, the seven known model and EXR cases failing. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.2"
version = "1.68.2"
version = "1.68.2"
 "version": "1.68.2",
```

## POST /api/merge/align and /api/merge/blend: Auto-Align and Auto-Blend Layers (DEV_PLAN 32.1) · _v1.68.3 (app/routers/merge.py)

`align` takes repeated `file` document-size RGBA PNGs (reference first), `projection`, `vignette`; SIFT (ORB if missing) with a 0.75 ratio test, then RANSAC `findHomography` (3 px) or, for reposition or when the homography is weak or implausible, a median-and-inliers translation. Answers `matrices` (row-major, layer to reference). `blend` takes `method` (`panorama`: layer farthest from its own edge; `stack`: largest blurred Laplacian energy), smooths the winner map with a Gaussian and normalises, answering base64 grey `masks` and `tones` gains over the overlap with the reference. Checked with TestClient: a copy shifted 12,7 gave -12.1,-7.0; two copies blurred on opposite halves gave masks near 248 on the sharp half and 10 on the other.

## POST /io/pdf-pages: Artboards to PDF (DEV_PLAN 29.4) · _v1.68.3 (app/routers/io.py)

`pdf_pages` takes repeated `file` PNGs plus `dpi`, `jpeg`, `quality` and an optional `icc`, flattens each on white and writes one PDF with Pillow `save_all=True, append_images, resolution=dpi`; pages may differ in size, each page is its pixels over dpi times 72 in points. Lossless encoding is RGBA saved as reversible JPEG 2000 (Pillow's PDF writer has no Flate for RGB), falling back to JPEG at quality 100 if that fails; some PDF viewers may not show JPEG 2000. The `icc` profile is checked with ImageCms and then NOT embedded, since Pillow's PDF writer carries none. Checked with TestClient: 288x144 and 100x200 PNGs at 144 dpi gave /MediaBox 144x72 and 50x100.

## Version only · _v1.68.2

No engine code changed in 1.68.2. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.1"
version = "1.68.1"
version = "1.68.1"
 "version": "1.68.1",
```

## Version only · _v1.68.1

No engine code changed in 1.68.1. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.68.0"
version = "1.68.0"
version = "1.68.0"
 "version": "1.68.0",
```

## Version only · _v1.68.0

No engine code changed in 1.68.0. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.67.9"
version = "1.67.9"
version = "1.67.9"
 "version": "1.67.9",
```

## Release 1.67.9 · _v1.67.9

Engine tests: 108 passed, the seven known model and EXR cases failing. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.67.8"
version = "1.67.8"
version = "1.67.8"
 "version": "1.67.8",
```

## QOI, Netpbm, TGA and ICO codecs, DEV_PLAN 34.1 · _v1.67.9 (app/services/qoi.py new, pnm.py new, tga.py new, ico.py new, imaging.py, app/routers/io.py, app/routers/mcp.py)

Four codecs written from the published specifications in numpy and the standard library (Pillow only encodes the PNG of an ICO entry, decodes a PNG entry and resamples; no new dependency, nothing for NOTICE). `qoi.py`: the 2022-01-05 spec, all six chunks, the 64-entry index, the 8-byte end marker, channels 3 or 4 (4 only when an alpha is below 255), the colourspace byte kept as a flag (informative, the numbers are not converted). `pnm.py`: P1 to P6 and P7 (BLACKANDWHITE, GRAYSCALE, RGB and the _ALPHA forms), comments, text with or without spaces for P1, maxval 1 to 65535, scaled to 8 bits or, above 255, 16; PBM's 1 is black, PAM's BLACKANDWHITE 1 is white; writes P4 (luma at half, transparency on white), P5 and P6 (luma 299/587/114, exact for gray, transparency on white), P7 (GRAYSCALE, GRAYSCALE_ALPHA, RGB or RGB_ALPHA by content), 8 or 16 bits. `tga.py`: types 1, 2, 3, 9, 10, 11, colour-map entries of 15, 16, 24, 32 bits, 8 or 16 bit indices with a first-entry offset, 15/16 (A1R5G5B5, alpha bit read only when the descriptor declares alpha bits), 24, 32 (a fourth byte that is all zero with no declared alpha bits is taken as opaque, as other readers do), 8-bit gray and 16-bit gray with alpha, image id, all four origins; writes 24 or 32 bits, bottom-left, run-length per scanline or not, 24 flattened on white, with the TGA 2.0 footer. `ico.py`: PNG and DIB entries (1, 4, 8, 16, 24, 32 bits, palette, 555 or bitfields, the AND mask used when a 32-bit alpha is all zero, top-down heights); the directory's size is not trusted (each entry's own header gives it); `listing` orders images largest first so page 0 is the largest; writes any of 1 to 256 as 32-bit BGRA DIBs with the AND mask (PNG for 256, or for all when asked), each size fitted in a square, centred, Lanczos on premultiplied alpha.

Routes: `imaging.decode_to_png` sniffs QOI and Netpbm by content, ICO and TGA by suffix plus a header check (TGA has no magic), before Pillow, so Pillow's own readers no longer see these; `pages` lists an ICO's images; `encode` takes `options` (a JSON form field on `/io/encode`: `linear`, `kind`, `bits` and `rle`, `sizes` and `png`); `/io/decode-deep` answers a PNM at its own depth (16 for maxval above 255, else 8); `/io/encode-pnm` writes a PNM from 16-bit RGBA; `EXPORT_NAME` allows the new extensions for the desktop export; `mcp.py` `_PICTURES` and the `open_file` description list the new suffixes (`agents sync` run). Limits are the engine's (`MAX_SIDE`, `MAX_PIXELS`); a bad file is a 415, a bad options object a 422.

Verified by scratch scripts outside the repo (no tests written): QOI against a reference decoder and a reference encoder written from the spec, 18 images (byte-identical output, both directions); PNM, 36 checks (hand-built P1 to P7, 16-bit, maxval 15 and 1000, Pillow-made files, writers decoded by Pillow, a 16-bit PGM round trip exact); TGA, 61 checks (hand-built colour-mapped, 15/16/24/32, gray, RLE, four origins; Pillow-written and Pillow-decoded files); ICO, 37 checks (hand-built DIBs of 1, 4, 8, 16, 24, 32 bits with masks, PNG entries, Pillow-written icons, my writer decoded by Pillow for all seven sizes in both modes), then 23 route checks through the test client. Engine tests 107 passed; the failures are the seven model and EXR cases and `test_agents_setup::test_the_skill_is_in_step_with_the_catalogue`, whose drift is in `commands.md` and `command-map.md` (the command catalogue changed under the other two engineers' work; `agents sync` regenerates them with the window open). Removed from backend:

```text
        import numpy as np
```

## Release 1.67.8: the first of Phases 29 to 35 · _v1.67.8

Joined and checked after the two builders: engine `tests/test_api.py` 16 passed; the browser tests nearest the change pass but for `test_duplicate_layer_dialog_names_the_copy_and_ctrl_j_stays_quick`, which fails the same on the unchanged 1.67.7 tree. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.67.7"
version = "1.67.7"
version = "1.67.7"
 "version": "1.67.7",
```

## POST /api/io/export takes a folder, DEV_PLAN 29.1 · _v1.67.8 (app/routers/io.py)

Layers to Files in the desktop app writes many files; an optional `folder` form field (one name, no separators, not starting with a dot or space, 100 characters at most; `EXPORT_FOLDER`) puts them in a folder made inside the exports folder, and a bad name is a 400. `psd` joins the allowed export extensions, which the one-layer PSD of Layers to Files needs. Without `folder` the route is as before.

## The project format, the project routes and the desktop shell's start rewritten from behaviour specs, DEV_PLAN 28.0 batch 28 · _v1.67.7 (app/services/project_format.py, app/routers/projects.py; src-tauri/src/main.rs)

Spec `cleanroom/batch-28-project-format-routes-shell.md`, 54 gaps, notes tagged Interface, Behaviour or Close, with an implementer who had not seen the old lines. Similarity, measured before placing: 21 of 54 identical, none of them a behaviour gap (route declarations, `close_splash`, `fn main` and the builder's run, all fixed by their interface). `project_format.py` as one whole-file write (about 85 percent changed), `projects.py` and `main.rs` as single-region edits. Review feedback as a compiler error only: the error dialog builder has no `title` before `message`; the line was removed in the repo by hand. Removed code: the earlier lines are not quoted, by the Phase 13 rule.

Verified: engine tests fail only as on the unchanged tree (the seven model and EXR cases); `cargo check` in `src-tauri` clean; the four browser test files that save, open or call the project routes pass but for `test_an_agent_edits_saves_exports_and_reopens`, which stops at its generative step for want of a local model or key here, before any project call. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.67.6"
version = "1.67.6"
version = "1.67.6"
 "version": "1.67.6",
```

## Release 1.67.6: DCP, display profile, presets and the sprint's close · _v1.67.6

The sections below were written by the engineers who built them this turn. Lead's checks after the joins: engine tests fail only as on the unchanged tree (seven: models absent here and this OpenCV's missing EXR codec); `cargo check` in `src-tauri` clean. Colour accuracy (Delta E 2000, 1,000 colours a pair, formvis against LittleCMS's own transform): every exact pair at or under 0.0028 except FOGRA39 to Lab D50 at 0.30, all under the 1.0 target; the 33-point RGB display table 0.79 to 1.17 at most (mean about 0.18); the 17-point FOGRA39 display table 2.05 at most on uniform random ink, over the 2.0 target, and 1.58 within 330 percent total ink. `FOGRA39L_coated.icc` matches TeX Live's colorprofiles copy; its copyright tag reads "free of known copyright restrictions" and CTAN gives zlib/libpng terms, so it ships (recorded in `NOTICE.md`). Removed:

```text
__version__ = "1.67.5"
version = "1.67.5"
version = "1.67.5"
 "version": "1.67.5",
```

## Every skill mirrored, references generated from the live catalogue, and the old skill pack removed, DEV_PLAN 28.8 and 28.9 (setup/agents.py; .claude/skills; AGENTS.md, CLAUDE.md, README.md, docs, .docs/wiki, NOTICE.md)

`setup/agents.py`: `sync` now mirrors every folder under `.claude/skills` that holds a `SKILL.md` into `.agents/skills` (and removes a `formvis-*` mirror whose skill is gone), and `install` copies every skill, not only `formvis-editing`, to `~/.claude/skills` and `~/.agents/skills`. Generated, so they cannot drift: `formvis-editing/references/tools.md` (the MCP catalogue, as before), `formvis-harness/references/tool-map.md` (each MCP tool, what it reads or changes, and the driving sub-skills that name it, `none` when no sub-skill does), and, from the window's mirror in `<data dir>/commands-catalogue.json` (the file `GET /api/commands` serves), `formvis-driving/references/commands.md` (every command: id, name, keys, what it does, and the exact parameters of the seven actions) and `formvis-harness/references/command-map.md` (counts per group with the harness sub-skill that owns it, and id families). Plug-in commands and the ten `recent-N` rows are left out and the labels that follow state (`undo`, `redo`, `toggle-*`) are written as the id, so the files do not change with what is open. With no catalogue file the two commands files are left as they are and a line says to open the window once. `sync --check` exits 1 on drift in any of these, in any mirror, and on a skill file that breaks the upload gates (a front matter name over 64 characters or description over 1024, an XML tag in either, an emoji, U+2014 anywhere in `.claude/skills`); all pass today.

`.claude/skills/formvis-skillset` (SKILL.md and eight sub-skills) is deleted: `grep -rn formvis-skillset` found only these logs, after `AGENTS.md`, `README.md`, `CLAUDE.md` and `docs/AGENT_EVALS.md` were pointed at `formvis-harness` and `formvis-driving`. Text brought up to date: `terminal-operator` (the dock, PTYs, the Claude Code panel and Agent Connect exist), `formvis-driving` (the command catalogue, `paint.stroke`), its `terminal` and `painting-and-brushes` sub-skills, `formvis-harness` `SKILL.md`. Docs: README features (terminal, Claude Code, command catalogue and CLI, DPX and Color Settings, Brushes, the native renderer), `docs/MANUAL.md` sections Terminal, Agents, The command line and Brushes plus Colour and Export bullets, wiki pages Terminal, Agents, Colour and Brushes with the sidebar and Home links, `NOTICE.md` rows for xterm.js and its fit addon, ptyprocess and pywinpty (LittleCMS and the 144 Rust crates were already listed; the crate rows match `cargo metadata` for `native/formvis-render`).

Removed from setup/agents.py:

```text
SKILL = ROOT / ".claude" / "skills" / "formvis-editing"
MIRROR = ROOT / ".agents" / "skills" / "formvis-editing"
```

## Release 1.67.5: review of the catalogue routes, the agent bridge and colour part 1 · _v1.67.5 (app/routers/commands.py)

The three sections below were written by the engineers who built them. Review: `POST /api/commands/catalogue` and `POST /api/commands/{cid}` now call `require_local` (the terminal router's loopback Host and Origin rule), because a cross-site form post with no JSON body would otherwise have reached `run`; the CLI, which sends no Origin from 127.0.0.1, still passes. Process breach, recorded as the colour engineer disclosed it: `convert_deep` and `profile_info` were appended to `app/services/colour.py` with a shell heredoc rather than a hand edit, against SEDO; the content was reviewed and kept. `tests/test_colour.py::test_rgb_documents_only_for_now` was changed by that engineer to expect a CMYK source to convert (it asserted the old refusal); no new test was written. Unverified here: black preservation between two different press profiles (only FOGRA39 ships), Gray and Lab against a reference, Follow Agent's view movement, and real Codex and Cursor clients.

Verified: engine tests fail only as on the unchanged tree (seven); `test_agents_setup` 3 of 3; `agents sync --check` in step; `counts --check` accurate. Removed lines taken after the version edit. Removed:

```text
__version__ = "1.67.4"
version = "1.67.4"
version = "1.67.4"
 "version": "1.67.4",
```

## The command catalogue's routes and the CLI, DEV_PLAN 28.3 (app/routers/commands.py new; app/main.py; setup/cli.py new, setup/line_counts.py, formvis)

`routers/commands.py`: `POST /api/commands/catalogue` keeps the window's catalogue in memory and in `<data dir>/commands-catalogue.json`; `GET /api/commands?group=&text=` lists it (with `live` and, when empty, how to fill it); `GET /api/commands/{id}` describes one (404 with near ids); `POST /api/commands/{id}` with `{ params }` hands the command to the window as the bridge's `run_command` message through `mcp._call` (consent, window start and timeouts are the MCP route's own) and answers `{ ok, result | error, risky }`. `mcp.py` is untouched.

`./formvis cli list [text] | describe <id> [kind=] | run <id> key=value ... [--yes]` (`setup/cli.py`, urllib only, `FORMVIS_URL` overrides the address). A command marked risky runs only with `--yes`. `./formvis counts --commands [--check]` reads the engine's catalogue file, because the ids are generated at run time (filters, adjustments, tools, options) and cannot be counted from source reliably; it prints the size by kind and every id without metadata, and with `--check` fails under 620 ids, on any missing metadata, or with no file (open the window once after a change).

## Colour that is real: 16-bit LittleCMS and DPX, DEV_PLAN 28.2 part 1 (app/services/lcms.py, dpx.py new; app/services/colour.py, imaging.py; app/routers/colour.py, io.py)

Decision: Pillow's `ImageCms` is 8-bit, so 16-bit and float conversion calls LittleCMS directly through `ctypes` (`services/lcms.py`) on the `liblcms2` Pillow's own wheel carries (`pillow.libs`, `PIL/.dylibs`), falling back to the system library. Nothing new is installed or linked; LittleCMS is MIT (NOTICE.md). Windows Pillow wheels link lcms statically, so there it needs a system `lcms2.dll`, else `LcmsError` names the problem. Conversion runs in `TYPE_*_DBL` (double) with `HIGHRESPRECALC`, then one rounding to 16 bits (`quantise`, optional triangular dither); `colour.convert_deep` and `POST /api/color/convert-deep` take the document's float32 channels (alpha last) and return float32 channels plus `X-Space`. CMYK to CMYK uses LittleCMS's black-only preserving intents (10 to 12) when `preserve_black`. Gray profiles LittleCMS makes itself (`builtin:gray-g22`, `g18`, `srgb`) are listed with the others; `builtin:lab` and `builtin:srgb` are internal. `POST /api/color/profile-info` gives a CMYK profile's total ink (`cmsDetectTAC`), black at the darkest RGB and the black generation implied by the black at 50 percent grey.

Removed: the refusal in `colour.lut()`, `raise ColourError("Documents and displays are RGB here; a CMYK profile can be proofed, not converted to yet.")`. A CMYK source or destination now gives a table (`_table`: GRID4^4 or GRID^3 with 8-bit values; `X-In` and `X-Out` headers say which); a gray source gives a ramp table (`_gray_table`); proofing still starts from RGB. `tests/test_colour.py::test_rgb_documents_only_for_now` asserted the removed refusal and became `test_a_cmyk_source_converts_to_a_four_dimensional_table`. README's Python line count moved to 11,000.

DPX (`services/dpx.py`, SMPTE 268M v2.0): read 8, 10, 12, 16 bits, both byte orders, filled Method A and B and the packed 10 and 12 bit stream, RGB, RGBA, ABGR, luma, end-of-line padding from the header; write 8, 10 (Method A), 12, 16, RGB (RGBA at 8 and 16). Transfer 1 (printing density) and 3 (log) go through the Cineon curve (white 685, black 95, 0.002 density a code, gamma 0.6) to linear, clipped at white, then sRGB encoded for the 16-bit document; 2 is linear and is sRGB encoded; video transfers pass through. Writing takes the transfer chosen. Wired in `io.py` (`decode-deep` for `.dpx`, `encode-dpx`, the export name filter) and `imaging.py` (`decode` as 8-bit PNG, `encode` as 10-bit log).

Verified: 16-bit RGB gradients and 204,800 random pixels to FOGRA39 CMYK and back against LittleCMS's own unoptimised 16-bit transform: maximum difference 0 and 1 code of 65535; a 10-bit log DPX ramp round trips within 111 of 65535 codes (0.43 of an 8-bit level); engine tests fail only as before (seven, models and the EXR codec).

## Agent bridge and Agent Connect, DEV_PLAN 28.4 (app/services/agents.py; app/routers/agents.py, mcp.py; app/main.py; setup/mcp_stdio.py, agents.py)

`services/agents.py` holds the master switch, each client's policy (allow, ask, deny; default ask, saved in `agents.json` in the data folder), sessions from MCP `initialize` clientInfo (`Mcp-Session-Id` returned and kept by `setup/mcp_stdio.py`; without a session, `_meta` clientInfo, then the User-Agent), the steps waiting for approval (120 second timeout, answered with what the agent should do next) and the activity log (200 entries). `routers/agents.py`: `/api/agents` state, `enabled`, `policy`, `approve`, `stop`, `activity` and a WebSocket `stream`. In `mcp.py`, `_agent_call` wraps every tool call; under Ask a call is risky when it writes a file (`save_project`, `export_image`, `timeline_render`) or when `describe_command` says the catalogue command is `risky`. New tools `list_commands`, `describe_command`, `run_command`, `run_commands`, `get_selection`, `get_layer_tree` (56 in all); every description ends in a "Use when" line from `USE_WHEN`; `/mcp?tools=core` (or `FORMVIS_MCP_TOOLS=core` for the stdio launcher, set in `.cursor/mcp.json`) lists the 31 most used for clients that cap tools. `GET /mcp` answers 405 and `DELETE /mcp` ends a session.

Verified: a live engine driven over `/mcp` and `/api/agents` (a risky step pending, approved, stopped, denied); the panel in headless Chromium.

## Terminals, Claude Code, the native renderer, the scrollbar check and the agent kit, DEV_PLAN 28.5, 28.6, 28.7 and 28.8 · _v1.67.4 (app/services/terminal.py, claude_code.py, native.py; app/routers/terminal.py, claude_code.py, native.py; app/main.py; native/formvis-render; setup/line_counts.py; .claude/skills)

`services/terminal.py`: PTY sessions (`ptyprocess`; `pywinpty` on Windows) with scrollback, resize, restart and close, started in the repo root with it first on PATH; `routers/terminal.py` under `/api/terminal`, output on a WebSocket as text frames and control messages as binary frames. Every terminal and Claude route and socket passes `origin_ok`: the Host header must be a loopback name (so a page that rebinds its domain to 127.0.0.1 is refused) and the Origin, when sent, must be a configured CORS origin or a loopback or Tauri one, because WebSockets are not covered by CORS. `services/claude_code.py`: finds `claude` (`FORMVIS_CLAUDE_BIN`, `which`, the install paths Format checks), reports installed, version and signed-in (`claude auth status`), spawns it in stream-JSON with `.mcp.json`'s formvis server and the chosen permission mode, streams its messages, answers Ask-mode permissions, and mirrors each bash call into a read-only terminal session; `routers/claude_code.py` under `/api/claude`. `native/formvis-render` 0.8.0, Format's crate's shape: dependencies pinned with `=`, winit behind a `window` feature, `Gpu::describe`, `native_start` and `enabled` on `FORMVIS_NATIVE`, `src/bench.rs` (the benchmark loop, moved from `bin/brush_bench.rs`, which now calls it), `bin/formvis-render.rs` (`info`, `composite --spec --out`, `bench`); `services/native.py` and `GET /api/native/status`; `NOTICE.md` lists the crate's 144 dependencies with their licences. `setup/line_counts.py` `scrollbar_problems`: `counts --check` fails on a scrollbar-width other than none, a scrollbar-color, a `::-webkit-scrollbar` rule that sizes or shows the bar, or `index.html` without the shared sheet. `.claude/skills`: `formvis-harness` (12 sub-skills), `formvis-driving` (12 sub-skills), `formvis-colour-science`, each with `EVALS.json`; `formvis-editing` is now a pointer to `formvis-driving` (its `references/tools.md` unchanged, still generated); `formvis-skillset` stays while `AGENTS.md`, `README.md` and `docs/AGENT_EVALS.md` name it; `./formvis agents sync` mirrors only `formvis-editing` so far.

Verified: engine tests fail only as on the unchanged tree (seven, models and the EXR codec); `test_agents_setup` 3 of 3; `agents sync --check` in step; `cargo build --release`, `cargo clippy --all-targets -D warnings` and `cargo test` clean, `cargo check` in `src-tauri` clean; `formvis-render info` JSON on llvmpipe, a two-layer multiply and screen composite matching hand values; `origin_ok` refuses a foreign Host and a foreign Origin. Removed lines taken after the version edit. Removed:

```text
__version__ = "1.67.3"
version = "1.67.3"
version = "1.67.3"
 "version": "1.67.3",
from app.services import sessions
version = "0.1.0"
wgpu = "30"
pollster = "1"
bytemuck = { version = "1", features = ["derive"] }
sysinfo = { version = "0.39", default-features = false, features = ["system"] }
[dev-dependencies]
# Only for examples/window.rs, which checks the display in a real window; the desktop shell brings its own window.
winit = "0.30"
            let mut placed: Option<([f32; 2], [f32; 2], Affine, [f32; 2])> = None;
```

From `native/formvis-render/src/bin/brush_bench.rs`, moved into `src/bench.rs`:

```rust
use formvis_render::composite::{Blender, Stack};
use formvis_render::{budget, Gpu, TiledLayer, TILE};
use std::collections::BTreeSet;
use std::time::Instant;
const STEP: f32 = 12.0; // pointer movement per update, in pixels
const RADIUS: f32 = 30.0;
const SPACING: f32 = 0.25 * 2.0 * RADIUS; // dabs every quarter of the diameter
    // A full background: every tile of the document holds pixels.
    let mut background = TiledLayer::new(SIZE, SIZE);
    let row: Vec<u8> = (0..SIZE).flat_map(|x| [(x % 256) as u8, 128, 200, 255]).collect();
    for band in (0..SIZE).step_by(TILE as usize) {
        let h = TILE.min(SIZE - band);
        let rows: Vec<u8> = (0..h).flat_map(|_| row.iter().copied()).collect();
        background.write(&gpu, 0, band, SIZE, h, &rows);
    }
    let mut paint = TiledLayer::new(SIZE, SIZE);
    let blender = Blender::new(&gpu);
    let _ = gpu.device.poll(wgpu::PollType::wait_indefinitely());
    let mut times = Vec::with_capacity(UPDATES);
    let (mut last, mut carry) = ([200.0f32, 200.0f32], 0.0f32);
    for i in 1..=UPDATES {
        let t = Instant::now();
        let p = [200.0 + i as f32 * STEP, 200.0 + i as f32 * STEP * 0.6];
        let (dx, dy) = (p[0] - last[0], p[1] - last[1]);
        let len = (dx * dx + dy * dy).sqrt();
        let mut dirty = BTreeSet::new();
        let mut d = SPACING - carry;
        while d <= len {
            let c = [last[0] + dx * d / len, last[1] + dy * d / len];
            paint.dab(&gpu, c, RADIUS, 0.8, [0.9, 0.2, 0.1, 1.0], 0.7);
            for ty in ((c[1] - RADIUS).max(0.0) as u32 / TILE)..=((c[1] + RADIUS) as u32 / TILE) {
                for tx in ((c[0] - RADIUS).max(0.0) as u32 / TILE)..=((c[0] + RADIUS) as u32 / TILE) {
                    dirty.insert((tx, ty));
                }
            }
            d += SPACING;
        }
        carry = len - (d - SPACING);
        last = p;
        let layers = [Stack::new(&background, 0, 1.0), Stack::new(&paint, 0, 1.0)];
        let rendered: Vec<_> = dirty.iter().map(|&(tx, ty)| blender.render_tile(&gpu, &layers, tx, ty)).collect();
        let _ = gpu.device.poll(wgpu::PollType::wait_indefinitely());
        drop(rendered);
        times.push(t.elapsed().as_secs_f64() * 1000.0);
    }
    times.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let q = |f: f64| times[((times.len() - 1) as f64 * f).round() as usize];
    println!("{UPDATES} pointer updates on a {SIZE} px document: median {:.2} ms, 95th percentile {:.2} ms, worst {:.2} ms", q(0.5), q(0.95), q(1.0));
```

`.claude/skills/formvis-editing/SKILL.md` (and its identical `.agents/skills` mirror) lost its body to the pointer; the former text, as it stood at 1.67.3, is in the tag `v1.67.3` at that path (`git show v1.67.3:.claude/skills/formvis-editing/SKILL.md`), and `CLAUDE.md` lost its two routing lines naming `formvis-skillset` and `formvis-editing`, replaced by the lines naming the new skills.

## Settings, sessions, decoding, background removal and the io and ops routes rewritten from behaviour specs, DEV_PLAN 28.0 batch 26b · _v1.67.3 (app/core/config.py, app/services/sessions.py, imaging.py, background.py; app/routers/io.py, ops.py)

Batch 26 was first specced with line-by-line notes and came back mostly identical, so it was not placed. `cleanroom/batch-26b-engine-service-core-gapfill.md` states interfaces exactly (names, routes, status codes, headers, environment variables, messages) and the rest as behaviour, for a new implementer. None of the gaps written from behaviour came back identical; constants, imports, route decorators and the capabilities keys match, as they must. `sessions.py` as one whole-file write, the rest as single-region edits. Behaviour changes: an export name sent with a Windows path keeps only the file name (in the CHANGELOG); the light background engine's inset rounds down rather than to nearest (at most a pixel of the working copy), and GrabCut now receives RGB rather than BGR, which its colour models treat alike. Removed code: the earlier lines are not quoted, by the Phase 13 rule.

Verified: the engine tests fail only where the unchanged tree fails (seven: the LaMa, upscale and SAM models are absent here, and this OpenCV has no EXR codec). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.67.2"
version = "1.67.2"
version = "1.67.2"
 "version": "1.67.2",
```

## Version only · _v1.67.2

No engine code changed in 1.67.2 (DEV_PLAN 28.0 batches 22 and 23 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.67.1"
version = "1.67.1"
version = "1.67.1"
 "version": "1.67.1",
```

## Version only · _v1.67.1

No engine code changed in 1.67.1 (DEV_PLAN 28.0 batches 20 and 21 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.9"
version = "1.66.9"
version = "1.66.9"
 "version": "1.66.9",
```

## Version only · _v1.66.9

No engine code changed in 1.66.9 (DEV_PLAN 28.0 batches 18 and 19 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.8"
version = "1.66.8"
version = "1.66.8"
 "version": "1.66.8",
```

## Version only · _v1.66.8

No engine code changed in 1.66.8 (DEV_PLAN 28.0 batches 15 to 17 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.7"
version = "1.66.7"
version = "1.66.7"
 "version": "1.66.7",
```

## Version only · _v1.66.7

No engine code changed in 1.66.7 (DEV_PLAN 28.0 batches 12 to 14 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.6"
version = "1.66.6"
version = "1.66.6"
 "version": "1.66.6",
```

## Version only · _v1.66.6

No engine code changed in 1.66.6 (DEV_PLAN 28.0 batches 9 to 11 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.5"
version = "1.66.5"
version = "1.66.5"
 "version": "1.66.5",
```

## Version only · _v1.66.5

No engine code changed in 1.66.5 (DEV_PLAN 28.0 batches 6 to 8 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.4"
version = "1.66.4"
version = "1.66.4"
 "version": "1.66.4",
```

## Version only · _v1.66.4

No engine code changed in 1.66.4 (DEV_PLAN 28.0 batches 3 to 5 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.3"
version = "1.66.3"
version = "1.66.3"
 "version": "1.66.3",
```

## Version only · _v1.66.3

No engine code changed in 1.66.3 (DEV_PLAN 28.0 batches 1 and 2 are in the window). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.66.2"
version = "1.66.2"
version = "1.66.2"
 "version": "1.66.2",
```

## Version only · _v1.66.2

No engine code changed in 1.66.2 (DEV_PLAN 28.A, `./build_app`). The engine froze with PyInstaller and passed its `--selfcheck` inside `./build_app`'s run, and the frozen engine answered from the built `.deb`. The first full build let cargo rewrite `src-tauri/Cargo.lock` in its own order (the `formvis` and `formvis-render` entries moved, their dependency lists sorted, nothing added or changed in version), so those entries count as removed and re-added. Removed lines taken after the version edit; the desktop shell's lines are quoted here too. Removed:

```text
__version__ = "1.66.1"
[[package]]
name = "formvis"
version = "1.66.1"
dependencies = [
 "fontdb",
 "regex",
 "serde",
 "serde_json",
 "formvis-render",
 "tauri",
 "tauri-build",
 "tauri-plugin-dialog",
 "tauri-plugin-shell",
 "tauri-plugin-updater",
]
[[package]]
name = "formvis-render"
version = "0.1.0"
dependencies = [
 "bytemuck",
 "pollster",
 "sysinfo",
 "wgpu",
]
version = "1.66.1"
 "version": "1.66.1",
```

## Version only · _v1.66.0

No engine code changed in 1.66.0 (DEV_PLAN 27.7's first part, fill layers, is in the window; a project's `fillContent` passes `project_format.validate`, which checks asset names and links, not a layer's other fields). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.9"
version = "1.65.9"
version = "1.65.9"
 "version": "1.65.9",
```

## Version only · _v1.65.9

No engine code changed in 1.65.9 (DEV_PLAN 27.6's last part, Edit > Search and the Keyboard Shortcuts list, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.8"
version = "1.65.8"
version = "1.65.8"
 "version": "1.65.8",
```

## Version only · _v1.65.8

No engine code changed in 1.65.8 (DEV_PLAN 27.6's fourth part, File > Close All, Close Others, Save a Copy, Revert and Automate > Fit Image, is in the window; Save a Copy and Revert use the library's existing save and open). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.7"
version = "1.65.7"
version = "1.65.7"
 "version": "1.65.7",
```

## Version only · _v1.65.7

No engine code changed in 1.65.7 (DEV_PLAN 27.6's third part, Toggle Last State, Paste Special and Edit > Stroke, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.6"
version = "1.65.6"
version = "1.65.6"
 "version": "1.65.6",
```

## Version only · _v1.65.6

No engine code changed in 1.65.6 (DEV_PLAN 27.6's second part, Edit > Transform's Again, Scale, Rotate, Skew, Distort, Perspective and the layer's quarter turns, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.5"
version = "1.65.5"
version = "1.65.5"
 "version": "1.65.5",
```

## Version only · _v1.65.5

No engine code changed in 1.65.5 (DEV_PLAN 27.6's first part, the Image menu's Auto Tone, Auto Contrast and Auto Color, Desaturate, Equalize and Replace Color, Arbitrary rotation, Crop and Duplicate, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.4"
version = "1.65.4"
version = "1.65.4"
 "version": "1.65.4",
```

## Version only · _v1.65.4

No engine code changed in 1.65.4 (DEV_PLAN 27.5's last part, Combine Shapes and the artboard and frame commands, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.3"
version = "1.65.3"
version = "1.65.3"
 "version": "1.65.3",
```

## Version only · _v1.65.3

No engine code changed in 1.65.3 (DEV_PLAN 27.5's sixth part, Lock Layers and linked layers, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.2"
version = "1.65.2"
version = "1.65.2"
 "version": "1.65.2",
```

## Version only · _v1.65.2

No engine code changed in 1.65.2 (DEV_PLAN 27.5's fifth part, Layer Style, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before, once the README's line counts were brought up to date (its check had found TypeScript at 47,983 lines against the README's 46,400). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.1"
version = "1.65.1"
version = "1.65.1"
 "version": "1.65.1",
```

## Agents under MCP 2026-07-28, a busy window, place_image from a path · _v1.65.1 (app/routers/mcp.py; the formvis-editing skill's generated reference)

From the bug bounty of 6 and 7 October 2026, run while rehearsing an agent's edit over MCP against 1.63.0; its patches 0001 to 0003, each read as a description and made again by hand on this code (the file had changed only in apply_filter since). Caching hints: MCP 2026-07-28's caching utility (server/utilities/caching, read at the source) says servers MUST put `ttlMs` (an integer of 0 or more) and `cacheScope` (`public` or `private`) on complete results of server/discover, tools/list and prompts/list (and the resource lists, not served here). `_ok` added `resultType` alone, and Claude Code 2.1.292 refused tools/list ("Invalid result for tools/list": ttlMs undefined, cacheScope not one of its options), so it loaded none of formvis's tools. `_ok(req_id, result, modern, cacheable)` now adds `CACHE_HINTS` (ttlMs 300000, cacheScope public) to those three under 2026-07-28: the lists are the same for every caller and change only with a new formvis version, the case the spec gives for public, and five minutes is its own example. 2025-11-25 replies are unchanged. A busy window: the window does not poll while it works through a call and only polls refreshed `_seen`, so a call past `LIVE` (30 s) made the next one wait 20 s and fail with "formvis is not open", and one past 300 s made the next fail at once. `_taken` holds the calls the window has taken and not answered (set by `bridge_next` as it hands one over, dropped by `bridge_result` and by `_ask` either way); `_live` counts one taken within the last 600 s, as long as `_ask` waits for any call, as a sign of life; an answer refreshes `_seen` as a poll does. place_image: it took base64 alone, so an agent could put a file from disk into a document only by writing its base64 into its own call. It now takes `path`, an absolute path to a .png, .jpg, .jpeg or .webp read here as open_file reads (`_path`'s checks, `_MAX_OPEN`), the layer named after the file's stem (cut to 120) unless named, the call going on to the window with the picture as `data`; data still works, and a call with neither is told to give one. Its description says the picture keeps its size and transform_layer scales it, and a read error says "read". `./formvis agents sync` regenerated the skill's tool reference and its .agents mirror (the place_image section: the description, path added, data no longer required). The window's side of the bounty (remove_background) and the docs' tool count are in the frontend log.

Verified against the running engine, restarted after each change. tools/list, prompts/list and server/discover under 2026-07-28 each carry resultType, ttlMs 300000 and cacheScope public, tools/list 50 tools; under 2025-11-25 the two lists carry none; ping carries resultType alone. Through the window with agents allowed: Motion Blur at 120 px on a 5000 by 3000 document took 126 s, and a get_document sent 40 s into it waited and answered the moment the filter finished (the code before would have waited 20 s for a poll and then failed it, as the bounty saw; not run again here). place_image placed a PNG, a JPEG with a space in its name and a WebP by path (named astronaut, trails photo, and Named as asked), and base64 as before, one Place step each; no path, a relative path, a .txt and a missing file were each refused with what to do. tests/test_mcp.py and tests/test_agents_setup.py 12 passed after each change; the MCP agents, agent consent and Select Subject browser suites passed. The whole engine suite: 112 passed, 3 failing for this machine as before. The skill's generated reference lost, in each copy, place_image's old description and its required data line, replaced as above. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.65.0"
    _tool("place_image", "Places a PNG or JPEG image (base64) as a new layer at x, y.", {"data": {"type": "string", "description": "Base64 image data."}, "name": {"type": "string", "maxLength": 120},
          "x": {"type": "number", "default": 0}, "y": {"type": "number", "default": 0}}, ["data"]),
def _ok(req_id, result: dict, modern: bool) -> dict:
    return {"jsonrpc": "2.0", "id": req_id, "result": {**result, **({"resultType": "complete"} if modern else {})}}
    return time.monotonic() - _seen <= LIVE
        return _fail(f"Could not {'read' if name == 'open_file' else 'write'} the file: {exc.strerror or exc}.")
        out = _ok(req_id, {"supportedVersions": VERSIONS, "capabilities": {"tools": {}, "prompts": {}}, "_meta": {"io.modelcontextprotocol/serverInfo": server}, "instructions": INSTRUCTIONS}, True)
        out = _ok(req_id, {"prompts": PROMPTS}, modern)
        out = _ok(req_id, {"tools": TOOLS}, modern)
version = "1.65.0"
version = "1.65.0"
 "version": "1.65.0",
```

## Version only · _v1.65.0

No engine code changed in 1.65.0 (DEV_PLAN 27.5's third part, the Select menu's commands, is in the window). Verified: the engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.64.9"
version = "1.64.9"
version = "1.64.9"
 "version": "1.64.9",
```

## The objects in a picture, for Mask All Objects · _v1.64.9 (app/services/background.py, app/routers/ops.py)

DEV_PLAN 27.5, second part. `background.objects(data, limit=24)`, served at `POST /api/ops/objects` (`find_objects`; 501 without ONNX Runtime, 422 for an unreadable or oversized picture, as Remove Background answers): U^2-Net's saliency at a working scale (the picture reduced so its longer side is at most 1024, before the model's own 320), its regions above half the threshold separated by OpenCV's `connectedComponentsWithStats` (8-connected), those of at least 0.05 percent of the picture (16 pixels at least) kept, largest first, at most 24. Every soft value at 8 or more goes to the object nearest it, by `distanceTransformWithLabels` with a label per pixel mapped back to its region (the labels number the regions' pixels in scan order, as `cc[fg == 1]` lists them, checked on a small grid), so touching soft edges are shared out rather than counted twice. Each object is a grey PNG cropped to its box, base64 in the JSON with the working size; the window scales them to the document. OpenCV, not SciPy: SciPy is used elsewhere in the engine but is no declared requirement. Verified: on a 1200 by 800 picture with three shapes on grey, three objects in 1.7 seconds, loading the model included, their boxes where the shapes are at the working scale; through the window, three masked folders matching the shapes. The engine's tests, 112 passed and 3 failing for this machine as before. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.64.8"
version = "1.64.8"
version = "1.64.8"
 "version": "1.64.8",
```

## Version only · _v1.64.8

No engine code changed in 1.64.8 (DEV_PLAN 27.5's first part, the Layer and Select operations, is in the window). Agents reach the same results through the tools they have (move_layer, merge_layers, set_layer, delete_layer). Verified: the engine's tests, 112 passed and 3 failing for this machine as before (no EXR codec, LaMa not downloaded, SAM's device reported as onnx). Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.64.7"
version = "1.64.7"
version = "1.64.7"
 "version": "1.64.7",
```

## apply_filter's Filter Gallery takes all 47 effects · _v1.64.7 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.4 closed. `apply_filter`'s description lists the Filter Gallery's Sketch effects (basRelief, chalkCharcoal, charcoal, chrome, conteCrayon, graphicPen, halftonePattern with its three patterns, notePaper, photocopy, plaster, reticulation, stamp, tornEdges, waterPaper) and its Texture effects (craquelure, grain with its ten types, mosaicTiles, patchwork, stainedGlass, texturizer), each with its settings and their ranges, and says the Sketch effects' ink and paper are the foreground and background colours; the kind enum is unchanged. `./formvis agents sync` regenerated the skill's reference and its mirror. Verified: the engine's tests that run here passed, test_mcp and test_agents_setup among them (112 passed, 3 failing for this machine, none touching agents); through the window, apply_filter applied stacks of the new effects by key, by name and with `params`. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.64.6"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur; with no settings: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle, ntscColors; boxBlur {radius}, shapeBlur {radius, shape: circle|ring|square|diamond|triangle|hexagon|star|heart|cross}, smartBlur {radius, threshold, quality: high|medium|low, mode: normal|edgeOnly|overlayEdge}, dustAndScratches {radius, threshold}, median {radius}, reduceNoise {strength 0 to 10, preserve, color, sharpen (percent), jpeg}, custom {kernel (25 integers, row by row), scale, offset}, hsbHsl {input, output: rgb|hsb|hsl}, highPass {radius}, maximum and minimum {radius, preserve: squareness|roundness}, offset {horizontal, vertical, undefinedAreas: transparent|repeat|wrap}, deInterlace {eliminate: oddFields|evenFields, createBy: interpolation|duplication}. Distort, centred on the selection's bounds (else the canvas): twirl {angle}, pinch {amount}, spherize {amount, mode: normal|horizontalOnly|verticalOnly}, ripple {amount, size: small|medium|large}, polarCoordinates {mode: rectangularToPolar|polarToRectangular}, wave {generators, wavelengthMin, wavelengthMax, amplitudeMin, amplitudeMax, scaleX, scaleY (percent), type: sine|triangle|square, undefinedAreas: wrap|repeat, seed}, zigZag {amount, ridges, style: pondRipples|outFromCenter|aroundCenter}, shear {top, middle, bottom (percent of half the width), undefinedAreas: wrap|repeat}, displace {horizontal, vertical (percent), fit: stretch|tile, undefinedAreas: repeat|wrap, map (the name of an open document, required)}. Pixelate: facet and fragment with no settings; colorHalftone {maxRadius, channel1 to channel4 (degrees)}, crystallize {cellSize}, mezzotint {type: fineDots|mediumDots|grainyDots|coarseDots|shortLines|mediumLines|longLines|shortStrokes|mediumStrokes|longStrokes}, mosaic {cellSize}, pointillize {cellSize} (dots on the background colour). Stylize: findEdges and solarize with no settings; diffuse {mode: normal|darkenOnly|lightenOnly|anisotropic}, emboss {angle, height, amount}, extrude {type: blocks|pyramids, size, depth, depthMode: random|levelBased, solidFront, maskIncomplete}, oilPaint {stylization, cleanliness, brush (its scale), bristle, lighting, angle, shine}, tiles {count, maxOffset, fill: background|foreground|inverse|unaltered}, traceContour {level, edge: lower|upper}, wind {method: wind|blast|stagger, direction: fromRight|fromLeft}. Render: clouds and differenceClouds with no settings, and fibers {variance, strength, seed}, between the foreground and background colours; lensFlare {brightness, centerX, centerY (percent of the selection's bounds, else the canvas), lens: zoom|prime35|prime105|moviePrime}; lightingEffects {type: spot|point|infinite, color (#rrggbb), intensity, x, y, targetX, targetY (percent of the selection's bounds, else the canvas), z (percent of their shorter side), cone, hotspot, radius, angle, elevation, gloss, metallic, exposure, ambience, texture: none|luminance|red|green|blue|alpha, height, whiteIsHigh}. Drawn over the layer (a new empty layer keeps them apart), each with a seed for its arrangement: flame {path (a path's name; else the selected path; with none, an arc low in the selection or canvas), flameType: oneFlameAlongPath|multipleFlamesAlongPath|multipleFlamesPathDirections|multipleFlamesVariousLength|candleLight|multipleFlamesOneDirection, length, randomizeLength, width, angle, interval (px), adjustIntervalForLoops, quality: draft|low|medium|high|fine, customColor, color (#rrggbb), turbulent, jag, opacity, flameLines, flameBottomAlignment, flameStyle: normal|violent|flat, flameShape: parallel|toCenter|spread|oval|pointed, randomizeShapes, seed}; pictureFrame {frame: vineWithFlowers|vine|leafGarland|flowerBorder|berries|ribbon|waves|zigzag|dots|rope|scallops|lines|stars|hearts|snowflakes|bamboo, margin (percent), size, arrangement, lines, thickness, fade, vineColor, flowerColor, leafColor (#rrggbb), seed}; tree {baseTreeType: oak|maple|autumnMaple|birch|elm|apple|cherryBlossom|olive|willow|pine|fir|spruce|cypress|poplar|palm|coconutPalm|bamboo|shrub|bareWinterTree, lightDirection (1 to 5), leavesAmount, leavesSize, branchesHeight, branchesThickness, defaultLeaves, leavesColor, customBranchColor, branchesColor (#rrggbb), flatShading, x, y, size (percent of the selection's bounds, else the canvas), seed}. Blur Gallery: spinBlur {blurAngle (degrees), x, y (percent of the selection's bounds, else the canvas), radiusX, radiusY (percent of their shorter side), angle}. Filter Gallery: filterGallery {effects: [{filter, values, visible}]}, its effect layers applied in order, the first at the bottom, hidden ones skipped; filter is one of: coloredPencil {pencilWidth 1 to 24, strokePressure 0 to 15, paperBrightness 0 to 50}, cutout {numberOfLevels 2 to 8, edgeSimplicity 0 to 10, edgeFidelity 1 to 3}, dryBrush and fresco {brushSize 0 to 10, brushDetail 0 to 10, texture 1 to 3}, filmGrain {grain 0 to 20, highlightArea 0 to 20, intensity 0 to 10}, neonGlow {glowSize -24 to 24, glowBrightness 0 to 50, glowColor (#rrggbb)}, paintDaubs {brushSize 1 to 50, sharpness 0 to 40, brushType: simple|lightRough|darkRough|wideSharp|wideBlurry|sparkle}, paletteKnife {strokeSize 1 to 50, strokeDetail 1 to 3, softness 0 to 10}, plasticWrap {highlightStrength 0 to 20, detail 1 to 15, smoothness 1 to 15}, posterEdges {edgeThickness 0 to 10, edgeIntensity 0 to 10, posterization 0 to 6}, roughPastels {strokeLength 0 to 40, strokeDetail 1 to 20, texture: canvas|brick|burlap|sandstone, scaling 50 to 200, relief 0 to 50, light: top|topRight|right|bottomRight|bottom|bottomLeft|left|topLeft, invert}, smudgeStick {strokeLength 0 to 10, highlightArea 0 to 20, intensity 0 to 10}, sponge {brushSize 0 to 10, definition 0 to 25, smoothness 1 to 15}, underpainting {brushSize 0 to 40, textureCoverage 0 to 40, and roughPastels' texture, scaling, relief, light, invert}, watercolor {brushDetail 1 to 14, shadowIntensity 0 to 10, texture 1 to 3}, accentedEdges {edgeWidth 1 to 14, edgeBrightness 0 to 50, smoothness 1 to 15}, angledStrokes {directionBalance 0 to 100, strokeLength 3 to 50, sharpness 0 to 10}, crosshatch {strokeLength 3 to 50, sharpness 0 to 20, strength 1 to 3}, darkStrokes {balance 0 to 10, blackIntensity 0 to 10, whiteIntensity 0 to 10}, inkOutlines {strokeLength 1 to 50, darkIntensity 0 to 50, lightIntensity 0 to 50}, spatter {sprayRadius 0 to 25, smoothness 1 to 15}, sprayedStrokes {strokeLength 0 to 20, sprayRadius 0 to 25, strokeDirection: rightDiagonal|horizontal|leftDiagonal|vertical}, sumiE {strokeWidth 3 to 15, strokePressure 0 to 15, contrast 0 to 40}, diffuseGlow {graininess 0 to 10, glowAmount 0 to 20, clearAmount 0 to 20}, glass {distortion 0 to 20, smoothness 1 to 15, texture: frosted|blocks|canvas|tinyLens, scaling 50 to 200, invert}, oceanRipple {rippleSize 1 to 15, rippleMagnitude 0 to 20}, glowingEdges {edgeWidth 1 to 14, edgeBrightness 0 to 20, smoothness 1 to 15}; colours come from the foreground and background colours. Unnamed settings keep their defaults.",
version = "1.64.6"
version = "1.64.6"
 "version": "1.64.6",
```

## apply_filter's Filter Gallery takes twelve more effects · _v1.64.6 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.4, third part. `apply_filter`'s description lists the Filter Gallery's Brush Strokes effects (accentedEdges, angledStrokes, crosshatch, darkStrokes, inkOutlines, spatter, sprayedStrokes with its four stroke directions, sumiE), its Distort effects (diffuseGlow, glass with its four textures, oceanRipple) and Stylize's glowingEdges, each with its settings and their ranges; the kind enum is unchanged. `./formvis agents sync` regenerated the skill's reference and its mirror. Verified: the engine's tests that run here passed, test_mcp and test_agents_setup among them (112 passed, 3 failing for this machine, none touching agents); through the window, apply_filter applied stacks of the new effects by key, by name and with `params`. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.64.5"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur; with no settings: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle, ntscColors; boxBlur {radius}, shapeBlur {radius, shape: circle|ring|square|diamond|triangle|hexagon|star|heart|cross}, smartBlur {radius, threshold, quality: high|medium|low, mode: normal|edgeOnly|overlayEdge}, dustAndScratches {radius, threshold}, median {radius}, reduceNoise {strength 0 to 10, preserve, color, sharpen (percent), jpeg}, custom {kernel (25 integers, row by row), scale, offset}, hsbHsl {input, output: rgb|hsb|hsl}, highPass {radius}, maximum and minimum {radius, preserve: squareness|roundness}, offset {horizontal, vertical, undefinedAreas: transparent|repeat|wrap}, deInterlace {eliminate: oddFields|evenFields, createBy: interpolation|duplication}. Distort, centred on the selection's bounds (else the canvas): twirl {angle}, pinch {amount}, spherize {amount, mode: normal|horizontalOnly|verticalOnly}, ripple {amount, size: small|medium|large}, polarCoordinates {mode: rectangularToPolar|polarToRectangular}, wave {generators, wavelengthMin, wavelengthMax, amplitudeMin, amplitudeMax, scaleX, scaleY (percent), type: sine|triangle|square, undefinedAreas: wrap|repeat, seed}, zigZag {amount, ridges, style: pondRipples|outFromCenter|aroundCenter}, shear {top, middle, bottom (percent of half the width), undefinedAreas: wrap|repeat}, displace {horizontal, vertical (percent), fit: stretch|tile, undefinedAreas: repeat|wrap, map (the name of an open document, required)}. Pixelate: facet and fragment with no settings; colorHalftone {maxRadius, channel1 to channel4 (degrees)}, crystallize {cellSize}, mezzotint {type: fineDots|mediumDots|grainyDots|coarseDots|shortLines|mediumLines|longLines|shortStrokes|mediumStrokes|longStrokes}, mosaic {cellSize}, pointillize {cellSize} (dots on the background colour). Stylize: findEdges and solarize with no settings; diffuse {mode: normal|darkenOnly|lightenOnly|anisotropic}, emboss {angle, height, amount}, extrude {type: blocks|pyramids, size, depth, depthMode: random|levelBased, solidFront, maskIncomplete}, oilPaint {stylization, cleanliness, brush (its scale), bristle, lighting, angle, shine}, tiles {count, maxOffset, fill: background|foreground|inverse|unaltered}, traceContour {level, edge: lower|upper}, wind {method: wind|blast|stagger, direction: fromRight|fromLeft}. Render: clouds and differenceClouds with no settings, and fibers {variance, strength, seed}, between the foreground and background colours; lensFlare {brightness, centerX, centerY (percent of the selection's bounds, else the canvas), lens: zoom|prime35|prime105|moviePrime}; lightingEffects {type: spot|point|infinite, color (#rrggbb), intensity, x, y, targetX, targetY (percent of the selection's bounds, else the canvas), z (percent of their shorter side), cone, hotspot, radius, angle, elevation, gloss, metallic, exposure, ambience, texture: none|luminance|red|green|blue|alpha, height, whiteIsHigh}. Drawn over the layer (a new empty layer keeps them apart), each with a seed for its arrangement: flame {path (a path's name; else the selected path; with none, an arc low in the selection or canvas), flameType: oneFlameAlongPath|multipleFlamesAlongPath|multipleFlamesPathDirections|multipleFlamesVariousLength|candleLight|multipleFlamesOneDirection, length, randomizeLength, width, angle, interval (px), adjustIntervalForLoops, quality: draft|low|medium|high|fine, customColor, color (#rrggbb), turbulent, jag, opacity, flameLines, flameBottomAlignment, flameStyle: normal|violent|flat, flameShape: parallel|toCenter|spread|oval|pointed, randomizeShapes, seed}; pictureFrame {frame: vineWithFlowers|vine|leafGarland|flowerBorder|berries|ribbon|waves|zigzag|dots|rope|scallops|lines|stars|hearts|snowflakes|bamboo, margin (percent), size, arrangement, lines, thickness, fade, vineColor, flowerColor, leafColor (#rrggbb), seed}; tree {baseTreeType: oak|maple|autumnMaple|birch|elm|apple|cherryBlossom|olive|willow|pine|fir|spruce|cypress|poplar|palm|coconutPalm|bamboo|shrub|bareWinterTree, lightDirection (1 to 5), leavesAmount, leavesSize, branchesHeight, branchesThickness, defaultLeaves, leavesColor, customBranchColor, branchesColor (#rrggbb), flatShading, x, y, size (percent of the selection's bounds, else the canvas), seed}. Blur Gallery: spinBlur {blurAngle (degrees), x, y (percent of the selection's bounds, else the canvas), radiusX, radiusY (percent of their shorter side), angle}. Filter Gallery: filterGallery {effects: [{filter, values, visible}]}, its effect layers applied in order, the first at the bottom, hidden ones skipped; filter is one of: coloredPencil {pencilWidth 1 to 24, strokePressure 0 to 15, paperBrightness 0 to 50}, cutout {numberOfLevels 2 to 8, edgeSimplicity 0 to 10, edgeFidelity 1 to 3}, dryBrush and fresco {brushSize 0 to 10, brushDetail 0 to 10, texture 1 to 3}, filmGrain {grain 0 to 20, highlightArea 0 to 20, intensity 0 to 10}, neonGlow {glowSize -24 to 24, glowBrightness 0 to 50, glowColor (#rrggbb)}, paintDaubs {brushSize 1 to 50, sharpness 0 to 40, brushType: simple|lightRough|darkRough|wideSharp|wideBlurry|sparkle}, paletteKnife {strokeSize 1 to 50, strokeDetail 1 to 3, softness 0 to 10}, plasticWrap {highlightStrength 0 to 20, detail 1 to 15, smoothness 1 to 15}, posterEdges {edgeThickness 0 to 10, edgeIntensity 0 to 10, posterization 0 to 6}, roughPastels {strokeLength 0 to 40, strokeDetail 1 to 20, texture: canvas|brick|burlap|sandstone, scaling 50 to 200, relief 0 to 50, light: top|topRight|right|bottomRight|bottom|bottomLeft|left|topLeft, invert}, smudgeStick {strokeLength 0 to 10, highlightArea 0 to 20, intensity 0 to 10}, sponge {brushSize 0 to 10, definition 0 to 25, smoothness 1 to 15}, underpainting {brushSize 0 to 40, textureCoverage 0 to 40, and roughPastels' texture, scaling, relief, light, invert}, watercolor {brushDetail 1 to 14, shadowIntensity 0 to 10, texture 1 to 3}; colours come from the foreground and background colours. Unnamed settings keep their defaults.",
version = "1.64.5"
version = "1.64.5"
 "version": "1.64.5",
```

## apply_filter takes the Filter Gallery · _v1.64.5 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.4, second part. `apply_filter`'s `kind` enum gains filterGallery (67 kinds), and its description the stack's shape: `effects`, a list of effect layers `{filter, values, visible}` applied in order with the first at the bottom and hidden ones skipped; the fifteen Artistic effects by key, each with its settings and their ranges; colours from the foreground and background colours. `./formvis agents sync` regenerated the skill's reference and its mirror. Verified: the engine's tests that run here passed, test_mcp and test_agents_setup among them (112 passed, 3 failing for this machine, none touching agents); through the window, apply_filter applied a stack by key, by name and with `params`, refused a hidden stack, an unknown name and an empty list with the window's reasons and changed nothing, and tools/list carries the kind. Removed lines taken after the version edit; the desktop shell's version lines are quoted here too. Removed:

```text
__version__ = "1.64.4"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur; with no settings: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle, ntscColors; boxBlur {radius}, shapeBlur {radius, shape: circle|ring|square|diamond|triangle|hexagon|star|heart|cross}, smartBlur {radius, threshold, quality: high|medium|low, mode: normal|edgeOnly|overlayEdge}, dustAndScratches {radius, threshold}, median {radius}, reduceNoise {strength 0 to 10, preserve, color, sharpen (percent), jpeg}, custom {kernel (25 integers, row by row), scale, offset}, hsbHsl {input, output: rgb|hsb|hsl}, highPass {radius}, maximum and minimum {radius, preserve: squareness|roundness}, offset {horizontal, vertical, undefinedAreas: transparent|repeat|wrap}, deInterlace {eliminate: oddFields|evenFields, createBy: interpolation|duplication}. Distort, centred on the selection's bounds (else the canvas): twirl {angle}, pinch {amount}, spherize {amount, mode: normal|horizontalOnly|verticalOnly}, ripple {amount, size: small|medium|large}, polarCoordinates {mode: rectangularToPolar|polarToRectangular}, wave {generators, wavelengthMin, wavelengthMax, amplitudeMin, amplitudeMax, scaleX, scaleY (percent), type: sine|triangle|square, undefinedAreas: wrap|repeat, seed}, zigZag {amount, ridges, style: pondRipples|outFromCenter|aroundCenter}, shear {top, middle, bottom (percent of half the width), undefinedAreas: wrap|repeat}, displace {horizontal, vertical (percent), fit: stretch|tile, undefinedAreas: repeat|wrap, map (the name of an open document, required)}. Pixelate: facet and fragment with no settings; colorHalftone {maxRadius, channel1 to channel4 (degrees)}, crystallize {cellSize}, mezzotint {type: fineDots|mediumDots|grainyDots|coarseDots|shortLines|mediumLines|longLines|shortStrokes|mediumStrokes|longStrokes}, mosaic {cellSize}, pointillize {cellSize} (dots on the background colour). Stylize: findEdges and solarize with no settings; diffuse {mode: normal|darkenOnly|lightenOnly|anisotropic}, emboss {angle, height, amount}, extrude {type: blocks|pyramids, size, depth, depthMode: random|levelBased, solidFront, maskIncomplete}, oilPaint {stylization, cleanliness, brush (its scale), bristle, lighting, angle, shine}, tiles {count, maxOffset, fill: background|foreground|inverse|unaltered}, traceContour {level, edge: lower|upper}, wind {method: wind|blast|stagger, direction: fromRight|fromLeft}. Render: clouds and differenceClouds with no settings, and fibers {variance, strength, seed}, between the foreground and background colours; lensFlare {brightness, centerX, centerY (percent of the selection's bounds, else the canvas), lens: zoom|prime35|prime105|moviePrime}; lightingEffects {type: spot|point|infinite, color (#rrggbb), intensity, x, y, targetX, targetY (percent of the selection's bounds, else the canvas), z (percent of their shorter side), cone, hotspot, radius, angle, elevation, gloss, metallic, exposure, ambience, texture: none|luminance|red|green|blue|alpha, height, whiteIsHigh}. Drawn over the layer (a new empty layer keeps them apart), each with a seed for its arrangement: flame {path (a path's name; else the selected path; with none, an arc low in the selection or canvas), flameType: oneFlameAlongPath|multipleFlamesAlongPath|multipleFlamesPathDirections|multipleFlamesVariousLength|candleLight|multipleFlamesOneDirection, length, randomizeLength, width, angle, interval (px), adjustIntervalForLoops, quality: draft|low|medium|high|fine, customColor, color (#rrggbb), turbulent, jag, opacity, flameLines, flameBottomAlignment, flameStyle: normal|violent|flat, flameShape: parallel|toCenter|spread|oval|pointed, randomizeShapes, seed}; pictureFrame {frame: vineWithFlowers|vine|leafGarland|flowerBorder|berries|ribbon|waves|zigzag|dots|rope|scallops|lines|stars|hearts|snowflakes|bamboo, margin (percent), size, arrangement, lines, thickness, fade, vineColor, flowerColor, leafColor (#rrggbb), seed}; tree {baseTreeType: oak|maple|autumnMaple|birch|elm|apple|cherryBlossom|olive|willow|pine|fir|spruce|cypress|poplar|palm|coconutPalm|bamboo|shrub|bareWinterTree, lightDirection (1 to 5), leavesAmount, leavesSize, branchesHeight, branchesThickness, defaultLeaves, leavesColor, customBranchColor, branchesColor (#rrggbb), flatShading, x, y, size (percent of the selection's bounds, else the canvas), seed}. Blur Gallery: spinBlur {blurAngle (degrees), x, y (percent of the selection's bounds, else the canvas), radiusX, radiusY (percent of their shorter side), angle}. Unnamed settings keep their defaults.",
                                               "clouds", "differenceClouds", "fibers", "lensFlare", "lightingEffects", "flame", "pictureFrame", "tree", "spinBlur"]}, "settings": {"type": "object", "default": {}}}, ["kind"]),
version = "1.64.4"
version = "1.64.4"
 "version": "1.64.4",
```

## apply_filter takes Spin Blur · _v1.64.4 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.4, first part. `apply_filter`'s `kind` enum gains spinBlur (66 kinds), and its description its settings under "Blur Gallery": blurAngle in degrees, x and y in percent of the selection's bounds (else the canvas), radiusX and radiusY in percent of their shorter side, and angle. Fade and Last Filter are window commands with no agent tool of their own: an agent repeats a filter by calling apply_filter again. `./formvis agents sync` regenerated the skill's reference and its mirror. Verified: the engine's tests that run here passed, test_mcp and test_agents_setup among them (112 passed, 3 failing for this machine, none touching agents); through the window, spinBlur with blurAngle 60 and radiusX 40 applied one step ("Applied spinBlur to Rectangle."). Removed lines taken after the version edit:

```text
__version__ = "1.64.3"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur; with no settings: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle, ntscColors; boxBlur {radius}, shapeBlur {radius, shape: circle|ring|square|diamond|triangle|hexagon|star|heart|cross}, smartBlur {radius, threshold, quality: high|medium|low, mode: normal|edgeOnly|overlayEdge}, dustAndScratches {radius, threshold}, median {radius}, reduceNoise {strength 0 to 10, preserve, color, sharpen (percent), jpeg}, custom {kernel (25 integers, row by row), scale, offset}, hsbHsl {input, output: rgb|hsb|hsl}, highPass {radius}, maximum and minimum {radius, preserve: squareness|roundness}, offset {horizontal, vertical, undefinedAreas: transparent|repeat|wrap}, deInterlace {eliminate: oddFields|evenFields, createBy: interpolation|duplication}. Distort, centred on the selection's bounds (else the canvas): twirl {angle}, pinch {amount}, spherize {amount, mode: normal|horizontalOnly|verticalOnly}, ripple {amount, size: small|medium|large}, polarCoordinates {mode: rectangularToPolar|polarToRectangular}, wave {generators, wavelengthMin, wavelengthMax, amplitudeMin, amplitudeMax, scaleX, scaleY (percent), type: sine|triangle|square, undefinedAreas: wrap|repeat, seed}, zigZag {amount, ridges, style: pondRipples|outFromCenter|aroundCenter}, shear {top, middle, bottom (percent of half the width), undefinedAreas: wrap|repeat}, displace {horizontal, vertical (percent), fit: stretch|tile, undefinedAreas: repeat|wrap, map (the name of an open document, required)}. Pixelate: facet and fragment with no settings; colorHalftone {maxRadius, channel1 to channel4 (degrees)}, crystallize {cellSize}, mezzotint {type: fineDots|mediumDots|grainyDots|coarseDots|shortLines|mediumLines|longLines|shortStrokes|mediumStrokes|longStrokes}, mosaic {cellSize}, pointillize {cellSize} (dots on the background colour). Stylize: findEdges and solarize with no settings; diffuse {mode: normal|darkenOnly|lightenOnly|anisotropic}, emboss {angle, height, amount}, extrude {type: blocks|pyramids, size, depth, depthMode: random|levelBased, solidFront, maskIncomplete}, oilPaint {stylization, cleanliness, brush (its scale), bristle, lighting, angle, shine}, tiles {count, maxOffset, fill: background|foreground|inverse|unaltered}, traceContour {level, edge: lower|upper}, wind {method: wind|blast|stagger, direction: fromRight|fromLeft}. Render: clouds and differenceClouds with no settings, and fibers {variance, strength, seed}, between the foreground and background colours; lensFlare {brightness, centerX, centerY (percent of the selection's bounds, else the canvas), lens: zoom|prime35|prime105|moviePrime}; lightingEffects {type: spot|point|infinite, color (#rrggbb), intensity, x, y, targetX, targetY (percent of the selection's bounds, else the canvas), z (percent of their shorter side), cone, hotspot, radius, angle, elevation, gloss, metallic, exposure, ambience, texture: none|luminance|red|green|blue|alpha, height, whiteIsHigh}. Drawn over the layer (a new empty layer keeps them apart), each with a seed for its arrangement: flame {path (a path's name; else the selected path; with none, an arc low in the selection or canvas), flameType: oneFlameAlongPath|multipleFlamesAlongPath|multipleFlamesPathDirections|multipleFlamesVariousLength|candleLight|multipleFlamesOneDirection, length, randomizeLength, width, angle, interval (px), adjustIntervalForLoops, quality: draft|low|medium|high|fine, customColor, color (#rrggbb), turbulent, jag, opacity, flameLines, flameBottomAlignment, flameStyle: normal|violent|flat, flameShape: parallel|toCenter|spread|oval|pointed, randomizeShapes, seed}; pictureFrame {frame: vineWithFlowers|vine|leafGarland|flowerBorder|berries|ribbon|waves|zigzag|dots|rope|scallops|lines|stars|hearts|snowflakes|bamboo, margin (percent), size, arrangement, lines, thickness, fade, vineColor, flowerColor, leafColor (#rrggbb), seed}; tree {baseTreeType: oak|maple|autumnMaple|birch|elm|apple|cherryBlossom|olive|willow|pine|fir|spruce|cypress|poplar|palm|coconutPalm|bamboo|shrub|bareWinterTree, lightDirection (1 to 5), leavesAmount, leavesSize, branchesHeight, branchesThickness, defaultLeaves, leavesColor, customBranchColor, branchesColor (#rrggbb), flatShading, x, y, size (percent of the selection's bounds, else the canvas), seed}. Unnamed settings keep their defaults.",
                                               "clouds", "differenceClouds", "fibers", "lensFlare", "lightingEffects", "flame", "pictureFrame", "tree"]}, "settings": {"type": "object", "default": {}}}, ["kind"]),
version = "1.64.3"
version = "1.64.3"
 "version": "1.64.3",
```

## apply_filter takes Flame, Picture Frame and Tree · _v1.64.3 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.3 closed. `apply_filter`'s `kind` enum gains flame, pictureFrame and tree (65 kinds), and its description their settings as the window's library names them: Flame's `path` is a path's name (else the selected path; with none, an arc low in the selection or canvas), its six flame types, quality, style and shape by name; Picture Frame's sixteen frames by name and its three colours as `#rrggbb`; Tree's 19 base types by name, its colours, and its position and height in percent of the selection's bounds (else the canvas). It says the three draw over the layer and that a new empty layer keeps them apart, and that each takes a seed for its arrangement. `./formvis agents sync` regenerated the skill's reference and its mirror. Verified: the engine's tests that run here passed, test_mcp and test_agents_setup among them (112 passed, 3 failing for this machine, none touching agents); tools/list after a restart gives 65 kinds; through the window, on a layer just added by add_layer (empty, given pixels as Render filters now are), tree (cherryBlossom), pictureFrame (stars, a blue vine), flame along a path named "Wick" and flame as candleLight each applied one step; flame with the path "Nowhere" answered 'Flame: this document has no path named "Nowhere".' and changed nothing; an unknown tree type was held to Oak, as unknown choices are. Removed lines taken after the version edit:

```text
__version__ = "1.64.2"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur; with no settings: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle, ntscColors; boxBlur {radius}, shapeBlur {radius, shape: circle|ring|square|diamond|triangle|hexagon|star|heart|cross}, smartBlur {radius, threshold, quality: high|medium|low, mode: normal|edgeOnly|overlayEdge}, dustAndScratches {radius, threshold}, median {radius}, reduceNoise {strength 0 to 10, preserve, color, sharpen (percent), jpeg}, custom {kernel (25 integers, row by row), scale, offset}, hsbHsl {input, output: rgb|hsb|hsl}, highPass {radius}, maximum and minimum {radius, preserve: squareness|roundness}, offset {horizontal, vertical, undefinedAreas: transparent|repeat|wrap}, deInterlace {eliminate: oddFields|evenFields, createBy: interpolation|duplication}. Distort, centred on the selection's bounds (else the canvas): twirl {angle}, pinch {amount}, spherize {amount, mode: normal|horizontalOnly|verticalOnly}, ripple {amount, size: small|medium|large}, polarCoordinates {mode: rectangularToPolar|polarToRectangular}, wave {generators, wavelengthMin, wavelengthMax, amplitudeMin, amplitudeMax, scaleX, scaleY (percent), type: sine|triangle|square, undefinedAreas: wrap|repeat, seed}, zigZag {amount, ridges, style: pondRipples|outFromCenter|aroundCenter}, shear {top, middle, bottom (percent of half the width), undefinedAreas: wrap|repeat}, displace {horizontal, vertical (percent), fit: stretch|tile, undefinedAreas: repeat|wrap, map (the name of an open document, required)}. Pixelate: facet and fragment with no settings; colorHalftone {maxRadius, channel1 to channel4 (degrees)}, crystallize {cellSize}, mezzotint {type: fineDots|mediumDots|grainyDots|coarseDots|shortLines|mediumLines|longLines|shortStrokes|mediumStrokes|longStrokes}, mosaic {cellSize}, pointillize {cellSize} (dots on the background colour). Stylize: findEdges and solarize with no settings; diffuse {mode: normal|darkenOnly|lightenOnly|anisotropic}, emboss {angle, height, amount}, extrude {type: blocks|pyramids, size, depth, depthMode: random|levelBased, solidFront, maskIncomplete}, oilPaint {stylization, cleanliness, brush (its scale), bristle, lighting, angle, shine}, tiles {count, maxOffset, fill: background|foreground|inverse|unaltered}, traceContour {level, edge: lower|upper}, wind {method: wind|blast|stagger, direction: fromRight|fromLeft}. Render: clouds and differenceClouds with no settings, and fibers {variance, strength, seed}, between the foreground and background colours; lensFlare {brightness, centerX, centerY (percent of the selection's bounds, else the canvas), lens: zoom|prime35|prime105|moviePrime}; lightingEffects {type: spot|point|infinite, color (#rrggbb), intensity, x, y, targetX, targetY (percent of the selection's bounds, else the canvas), z (percent of their shorter side), cone, hotspot, radius, angle, elevation, gloss, metallic, exposure, ambience, texture: none|luminance|red|green|blue|alpha, height, whiteIsHigh}. Unnamed settings keep their defaults.",
                                               "clouds", "differenceClouds", "fibers", "lensFlare", "lightingEffects"]}, "settings": {"type": "object", "default": {}}}, ["kind"]),
version = "1.64.2"
version = "1.64.2"
 "version": "1.64.2",
```

## apply_filter takes Stylize and Render · _v1.64.2 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.3, first part. `apply_filter`'s `kind` enum gains the nine Stylize and five Render filters (62 kinds), and its description their settings, named as the window's library names them: findEdges, solarize, clouds and differenceClouds with no settings; diffuse, emboss, extrude, oilPaint, tiles, traceContour and wind with theirs; fibers, lensFlare and lightingEffects with theirs. It says that Clouds, Difference Clouds and Fibers lie between the foreground and background colours, and that Lens Flare's centre and Lighting Effects' light and target are in percent of the selection's bounds (else the canvas), the light's height in percent of their shorter side. `./formvis agents sync` regenerated the skill's reference and its mirror. Verified: the engine's tests that run here passed, test_mcp and test_agents_setup among them (112 passed, 3 failing for this machine, none touching agents); tools/list after a restart gives the new description and 62 kinds; through the window, all 14 applied one step each by name ("Applied clouds to Rectangle." and so on), and Diffuse in each of its four modes. Removed lines taken after the version edit:

```text
__version__ = "1.64.1"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur; with no settings: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle, ntscColors; boxBlur {radius}, shapeBlur {radius, shape: circle|ring|square|diamond|triangle|hexagon|star|heart|cross}, smartBlur {radius, threshold, quality: high|medium|low, mode: normal|edgeOnly|overlayEdge}, dustAndScratches {radius, threshold}, median {radius}, reduceNoise {strength 0 to 10, preserve, color, sharpen (percent), jpeg}, custom {kernel (25 integers, row by row), scale, offset}, hsbHsl {input, output: rgb|hsb|hsl}, highPass {radius}, maximum and minimum {radius, preserve: squareness|roundness}, offset {horizontal, vertical, undefinedAreas: transparent|repeat|wrap}, deInterlace {eliminate: oddFields|evenFields, createBy: interpolation|duplication}. Distort, centred on the selection's bounds (else the canvas): twirl {angle}, pinch {amount}, spherize {amount, mode: normal|horizontalOnly|verticalOnly}, ripple {amount, size: small|medium|large}, polarCoordinates {mode: rectangularToPolar|polarToRectangular}, wave {generators, wavelengthMin, wavelengthMax, amplitudeMin, amplitudeMax, scaleX, scaleY (percent), type: sine|triangle|square, undefinedAreas: wrap|repeat, seed}, zigZag {amount, ridges, style: pondRipples|outFromCenter|aroundCenter}, shear {top, middle, bottom (percent of half the width), undefinedAreas: wrap|repeat}, displace {horizontal, vertical (percent), fit: stretch|tile, undefinedAreas: repeat|wrap, map (the name of an open document, required)}. Pixelate: facet and fragment with no settings; colorHalftone {maxRadius, channel1 to channel4 (degrees)}, crystallize {cellSize}, mezzotint {type: fineDots|mediumDots|grainyDots|coarseDots|shortLines|mediumLines|longLines|shortStrokes|mediumStrokes|longStrokes}, mosaic {cellSize}, pointillize {cellSize} (dots on the background colour). Unnamed settings keep their defaults.",
                                               "colorHalftone", "crystallize", "facet", "fragment", "mezzotint", "mosaic", "pointillize"]}, "settings": {"type": "object", "default": {}}}, ["kind"]),
version = "1.64.1"
version = "1.64.1"
 "version": "1.64.1",
```

## apply_filter takes Distort and Pixelate · _v1.64.1 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.2. `apply_filter`'s `kind` enum gains the nine Distort and seven Pixelate filters, and its description their settings, named as the window's library names them; it says distortions centre on the selection's bounds (else the canvas), that Displace's `map` is the name of an open document and is required, and that Pointillize's dots sit on the background colour. `./formvis agents sync` regenerated the skill's reference and its mirror. Verified: the engine's tests that run here passed, test_mcp and test_agents_setup among them (112 passed, 3 failing for this machine, none touching agents); through the window, Twirl, Mosaic, Facet, Pointillize, Wave and Displace (its map named "Ripples") applied one step each, and Displace without a map answered "Displace needs its map: choose an open document.". Removed lines taken after the version edit:

```text
__version__ = "1.64.0"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur; with no settings: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle, ntscColors; boxBlur {radius}, shapeBlur {radius, shape: circle|ring|square|diamond|triangle|hexagon|star|heart|cross}, smartBlur {radius, threshold, quality: high|medium|low, mode: normal|edgeOnly|overlayEdge}, dustAndScratches {radius, threshold}, median {radius}, reduceNoise {strength 0 to 10, preserve, color, sharpen (percent), jpeg}, custom {kernel (25 integers, row by row), scale, offset}, hsbHsl {input, output: rgb|hsb|hsl}, highPass {radius}, maximum and minimum {radius, preserve: squareness|roundness}, offset {horizontal, vertical, undefinedAreas: transparent|repeat|wrap}, deInterlace {eliminate: oddFields|evenFields, createBy: interpolation|duplication}. Unnamed settings keep their defaults.",
                                               "custom", "hsbHsl", "highPass", "maximum", "minimum", "offset", "deInterlace", "ntscColors"]}, "settings": {"type": "object", "default": {}}}, ["kind"]),
version = "1.64.0"
version = "1.64.0"
 "version": "1.64.0",
```

## apply_filter takes the filter library's 21 filters · _v1.64.0 (app/routers/mcp.py; the formvis-editing skill's tools.md and its .agents mirror regenerated)

DEV_PLAN 27.1. The agents' `apply_filter` tool lists the stage's 21 filters in its `kind` enum and their settings in its description: average (the selection filled with its average colour), blur, blurMore, sharpen, sharpenMore, sharpenEdges, despeckle and ntscColors with no settings; boxBlur, shapeBlur, smartBlur, dustAndScratches, median, reduceNoise, custom, hsbHsl, highPass, maximum, minimum, offset and deInterlace with theirs, named as the window's filter library names them (the window holds every value to its range and ignores names it does not know). `./formvis agents sync` regenerated the skill's tool reference and its `.agents` mirror, which test_agents_setup checks. Verified: the engine's tests that can run here passed, test_mcp and test_agents_setup among them (111 passed; 4 failing for this machine, none touching agents: no EXR codec in its OpenCV, the LaMa and SAM ONNX models not downloaded, the SAM device read as onnx); through the window, apply_filter with boxBlur and with average applied one step each ("Applied boxBlur to A.", "Applied average to A."). Removed lines taken after the version edit:

```text
__version__ = "1.63.0"
    _tool("apply_filter", "Applies a filter to the active layer (inside the selection if there is one). kind and its settings: gaussianBlur {radius}, motionBlur {angle, distance}, addNoise {amount, gaussian, monochromatic}, unsharpMask {usmAmount, usmRadius, threshold}, lensBlur {lensRadius}, surfaceBlur, radialBlur, tiltShift, irisBlur, fieldBlur. Unnamed settings keep their defaults.",
          {"kind": {"type": "string", "enum": ["gaussianBlur", "motionBlur", "addNoise", "unsharpMask", "lensBlur", "smartSharpen", "surfaceBlur", "radialBlur", "tiltShift", "irisBlur", "fieldBlur"]}, "settings": {"type": "object", "default": {}}}, ["kind"]),
version = "1.63.0"
version = "1.63.0"
 "version": "1.63.0",
```

## The undo store's batch drop; the bench's giant-document check · _v1.63.0 (app/routers/undo.py; setup/bench.py)

`POST /api/undo/drop` forgets many keys in one request (up to 100,000; keys not in the store's form skipped, the unlinking off the event loop). Found by DEV_PLAN 26.6h's 600 MP run: closing a document whose undo held a blur over the whole giant layer dropped about 34,000 keys one request each, and a browser runs six requests at a time to one server, so reopening the saved project waited behind them for many minutes (the engine opened it in 0.15 s, and the window, called directly, reopened it in 120 s). Checked through the engine's test client: three keys dropped, a malformed and a repeated one skipped, the others untouched, a body that is not `{"keys": [...]}` refused with 400. `./formvis bench` now also reports whether the window's own display draws a giant document (120 MP, kept in tiles) on the GPU, beside an ordinary one, in its results file and JSON (`giant_on_gpu`), for the check 1.62.9 could not make in a GPU-less browser. Removed lines taken after the version edit:

```text
__version__ = "1.62.9"
  return { res, checks, text: B.benchText(res, webgpu || webgl || 'unknown'), webgl, webgpu, ua: navigator.userAgent };
              "matches_cpu": got["checks"]}
version = "1.62.9"
version = "1.62.9"
 "version": "1.62.9",
```

## Version only · _v1.62.9

No engine code changed in 1.62.9 (the GPU per tile is in the window). Removed lines taken after the version edit:

```text
__version__ = "1.62.8"
version = "1.62.8"
version = "1.62.8"
 "version": "1.62.8",
```

## The streaming PNG reader · _v1.62.8 (app/routers/bands.py)

`/api/bands/read`: POST with an opened project's session and file opens its PNG (resolved by `sessions.asset_path`, so only files of an opened project, by safe names) to be read a band of rows at a time, 8-bit RGB or RGBA, not interlaced; GET to the key returns the next rows as RGBA, the reader closing after the last. Rows are inflated as they are asked for and unfiltered one at a time (`_unfilter`: None and Up at numpy speed, Up being what the banded writer uses; Sub by cumulative sums; Average and Paeth a byte at a time, correct and slow, for a PNG from elsewhere), holding only the current row and what is inflated ahead; RGB is given opaque alpha. It is how a giant layer (past what a browser can decode) is opened. Checked through the engine's test client: the writer's random RGBA (varying alpha) read back in bands of 300, 500 and 37 rows exactly; a Pillow RGB PNG (adaptive filters) read back exactly with alpha 255; an unknown key and a file not in the session 404; and through the window, the 120 MP project reopened exactly. Nothing removed besides the version lines:

```text
__version__ = "1.62.7"
version = "1.62.7"
version = "1.62.7"
 "version": "1.62.7",
```

## Version only · _v1.62.7

No engine code changed in 1.62.7 (filters on giant layers, their undo through the 1.60.8 store, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.62.6"
version = "1.62.6"
version = "1.62.6"
 "version": "1.62.6",
```

## Version only · _v1.62.6

No engine code changed in 1.62.6 (giant documents exported through the 1.61.2 banded PNG writer, from the window). Removed lines taken after the version edit:

```text
__version__ = "1.62.5"
version = "1.62.5"
version = "1.62.5"
 "version": "1.62.5",
```

## Version only · _v1.62.5

No engine code changed in 1.62.5 (painting on giant layers, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.62.4"
version = "1.62.4"
version = "1.62.4"
 "version": "1.62.4",
```

## Version only · _v1.62.4

No engine code changed in 1.62.4 (a giant document's tiles paged through the 1.60.8 undo store, from the window). Removed lines taken after the version edit:

```text
__version__ = "1.62.3"
version = "1.62.3"
version = "1.62.3"
 "version": "1.62.3",
```

## Version only · _v1.62.3

No engine code changed in 1.62.3 (giant documents open, display and compose, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.62.2"
version = "1.62.2"
version = "1.62.2"
 "version": "1.62.2",
```

## Version only · _v1.62.2

No engine code changed in 1.62.2 (tiled layers' first stage, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.62.1"
version = "1.62.1"
version = "1.62.1"
 "version": "1.62.1",
```

## The macOS install's missing packages · _v1.62.1 (requirements_macos.txt; tests/test_requirements.py new; setup/verify_local.py)

The owner's `./formvis verify-local` stopped at `No module named 'httpx'`. A Mac installs from requirements_macos.txt (backend/oc_install, the unpinned macOS base) and every other system from requirements.txt; six packages added to the main list over time never reached the Mac's: httpx (local generation's downloads; the engine imports local generation as it starts, so on a Mac installed this way it could not start), keyring (API keys in the system password store), onnxruntime and onnx (the local models and the style presets, base since 1.53.4 and 1.55.1), psd-tools (Photoshop files) and tifffile (TIFF). The six are added, unpinned as the rest of that list; tests/test_requirements.py fails whenever requirements.txt or requirements_ml.txt names a package its macOS list lacks (it failed with the old list, naming all six); verify-local names a missing package in one line with what to run instead of a traceback. Checked: the new tests pass, and fail with the old list put back; in a Python with no packages, verify-local said "formvis's engine is missing the Python package 'fastapi': run ./formvis install" and exited 1; the stand-in run still completes. Removed lines taken after the version edit:

```text
__version__ = "1.61.9"
    from app.localgen import klein, krea2
version = "1.61.9"
version = "1.61.9"
 "version": "1.61.9",
```

## The CLI names its version; the owner's second bench recorded · _v1.61.9 (formvis; docs/BENCH.md)

The owner's `./formvis verify-local` said "unknown command": the copy's `formvis` was older than 1.61.8 (on a Mac, opening a zip extracts a second copy beside the first and overwrites nothing, so "unzip it over your folder" could not be done as written). The help's first line now names the version, read from frontend/src/version.ts as it runs ("formvis 1.61.9 · layered image editor"), so a copy that missed an update shows it at once, and an unknown command is followed by it. The owner's second bench (1.61.7) is recorded in docs/BENCH.md: on the Apple M5's Metal 3, WebGPU and WebGL2 each 100.00% of values within 4 levels of the CPU's picture, the largest difference 3, so both are correct on real hardware; Automatic's WebGPU never more than 0.9 ms from the fastest path across the two runs and 22 times faster than the CPU with adjustment layers; the first run's section points to it. Checked: help's first line shows the version, an unknown command shows it, the CLI parses. Removed lines taken after the version edit (docs/BENCH.md's with them):

```text
__version__ = "1.61.8"
formvis · layered image editor
version = "1.61.8"
version = "1.61.8"
 "version": "1.61.8",
Not yet measured on this computer: whether each GPU path draws exactly what the CPU draws (`./formvis bench` checks it
from 1.61.7, against the bar formvis's GPU adjustment tests use: 99% of values within 4 levels), and the Channels view
through the native renderer, which needs the desktop app (H3).
```

## ./formvis verify-local · _v1.61.8 (setup/verify_local.py, setup/verify_local and setup/verify_local.bat new; formvis, formvis.bat)

The register's M7 named `./formvis verify-local`, never built. Now, for Krea 2 (Apple silicon, or Windows and Linux) and FLUX.2 [klein] 4B (Apple silicon), through the app's own localgen modules: a model not for this computer is said so; a licence not yet accepted is shown (name, version, link, summary, use policy) and accepted only by the person's yes, recorded by the module's own `record_consent` (declined or unanswered: skipped, nothing recorded); a model not installed has the build for this memory chosen (`krea2.recommended()`, Klein's 8-bit from 16 GB; the 4-bit builds with --small), its size stated and the download made only on a yes, through the module's own `install`; then one 1,024 by 1,024 picture from a fixed prompt and seed, timed. Results to bench-results/local-<date>-<machine>.md and .json, the pictures beside them, the machine recorded as bench records it. --yes answers every question (only when passed); --stand-in runs the flow with no download and no model. The shell and Windows wrappers find formvis's Python as `bench` does; the CLI and formvis.bat dispatch it. Checked here: --stand-in wrote both files and two pictures, labelled a stand-in; a real run with no one to answer showed the Krea 2 licence in full, skipped it, recorded no consent and downloaded nothing, and said Klein is not for this computer. Nothing removed besides the version lines:

```text
__version__ = "1.61.7"
version = "1.61.7"
version = "1.61.7"
 "version": "1.61.7",
```

## bench writes each GPU path's check · _v1.61.7 (setup/bench.py)

After the timings, bench runs the window's `checkPaths` and writes, per GPU path, the share of values within 4 levels of the CPU's picture and the largest difference, with "matches" or "DIFFERS" by the 99% bar, into the terminal, the .md (a table) and the .json (`matches_cpu`). Removed lines taken after the version edit:

```text
__version__ = "1.61.6"
  return { res, text: B.benchText(res, webgpu || webgl || 'unknown'), webgl, webgpu, ua: navigator.userAgent };
              "user_agent": got["ua"], "frames": args.frames, "rows": got["res"]["rows"], "notes": got["res"]["notes"], "native": native}
version = "1.61.6"
version = "1.61.6"
 "version": "1.61.6",
```

## ./formvis bench in the background, and the window server found on macOS · _v1.61.6 (setup/bench.py)

The owner's first run on a MacBook Air said the window server had not started, and asked for no window at all. Cause: Vite (host false) listens on localhost, which on macOS is IPv6 (::1) only, and bench asked 127.0.0.1 alone, so a running server went unseen for 90 s. Now `up()` asks localhost, then 127.0.0.1, and returns the address that answers, which the page opens; a server bench starts is logged to bench-results/window-server.log and waited for up to 2 minutes, and if it never answers (or exits) bench quotes its last lines instead of guessing; a missing npm is said plainly. No window by default: Chrome runs in the background with its GPU switched on (`GPU_ARGS`: enable-gpu, ignore-gpu-blocklist, enable-unsafe-webgpu, and Metal through ANGLE on macOS); `--window` opens one. Whether the GPU drew is read back, never assumed: an adapter the browser names as software (SwiftShader, llvmpipe, Microsoft Basic Render) is recorded (`software` in the .json, the .md's browser line) and bench says those numbers do not show the GPU and to run `--window`. Checked here: the default run with the server stopped started it, ran in the background (WebGPU now included, software on this machine), wrote both files and named the software adapter with the advice; with port 5190 held by another program, bench quoted Vite's "Port 5190 is already in use"; with no npm on the path, the plain message. Removed lines taken after the version edit:

```text
__version__ = "1.61.5"
Options: --frames N (default 60), --no-native (skip the native renderer), --headless (no window: software graphics,
for checking the command itself, not for numbers worth sending).
URL = os.environ.get("FORMVIS_BENCH_URL", "http://127.0.0.1:5190/")
def up() -> bool:
    try:
        with urllib.request.urlopen(URL, timeout=2) as r:
            return r.status == 200
    except OSError:
        return False
def open_browser(p, headless: bool):
    try:
        return p.chromium.launch(channel="chrome", headless=headless), "Google Chrome"
    except Exception:
        pass
    try:
        return p.chromium.launch(headless=headless), "Playwright's Chromium"
    except Exception:
        sys.exit("[formvis] no browser to run in: install Google Chrome, or run "
                 f"'{sys.executable} -m playwright install chromium'")
    ap.add_argument("--headless", action="store_true")
    started = None
    if not up():
        say("starting formvis's window server (stopped again when the benchmark ends)")
        started = subprocess.Popen(["npm", "run", "dev"], cwd=ROOT / "frontend", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                   start_new_session=True, shell=os.name == "nt")
        for _ in range(90):
            if up():
        else:
            sys.exit("[formvis] the window server did not start: run ./formvis install, then try again")
            browser, which = open_browser(p, args.headless)
            say(f"running in {which}{' (headless: software graphics, numbers not worth sending)' if args.headless else ''}; keep its window in front until it closes")
            page.goto(URL)
              "browser": f"{which} {browser_version}", "headless": args.headless, "webgl": got["webgl"], "webgpu": got["webgpu"],
| Browser | {record['browser']}{' (headless, software graphics)' if args.headless else ''} |
    say("send that .md file back; it holds the numbers and the machine they were measured on")
version = "1.61.5"
version = "1.61.5"
 "version": "1.61.5",
```

## ./formvis bench · _v1.61.5 (setup/bench.py, setup/bench and setup/bench.bat new; formvis, formvis.bat, .gitignore)

The register's H4 named `./formvis bench`, and it had never been built; the owner ran it on a MacBook Air and got "unknown command". Now: it starts the window server if it is not running (and stops it after), opens the installed Google Chrome in a visible window (a hidden browser draws on a software GPU) or else Playwright's Chromium, installs Playwright first if needed, runs Help > Performance Benchmark's tests (gpu/bench.ts) on every display path the browser has with 60 frames by default, asks the browser which adapter WebGL2 and WebGPU draw with, runs the native renderer's brush benchmark when Rust is installed (said plainly when not), and writes bench-results/<date>-<machine>.md and .json (the machine, the browser, both adapters, every timing, the notes) and says which file to send back; bench-results/ is ignored by git. Options: --frames N, --no-native, --headless (software graphics, for checking the command). The shell and Windows wrappers find formvis's Python as `test` does; formvis.bat dispatches it; the npm start and the server's stop work on Windows too. Checked here as the owner would run it, headless with the window server stopped first: it started the server, ran in Chrome on the software adapter (named in the file), wrote both files, and stopped the server again. Nothing removed besides the version lines:

```text
__version__ = "1.61.4"
version = "1.61.4"
version = "1.61.4"
 "version": "1.61.4",
```

## Version only · _v1.61.4

No engine code changed in 1.61.4 (room made before a large filter, in the window; the register's test drives the engine's MCP, library, undo store and banded PNG writer as they were). Removed lines taken after the version edit:

```text
__version__ = "1.61.3"
version = "1.61.3"
version = "1.61.3"
 "version": "1.61.3",
```

## Version only · _v1.61.3

No engine code changed in 1.61.3 (raster paging and automatic history memory, in the window; the paged layer's tiles use the 1.60.8 store). Removed lines taken after the version edit:

```text
__version__ = "1.61.2"
version = "1.61.2"
version = "1.61.2"
 "version": "1.61.2",
```

## The banded PNG writer · _v1.61.2 (app/routers/bands.py new; app/main.py)

`/api/bands/png`: POST with width, height and ppi opens a PNG (signature, IHDR as 8-bit RGBA, pHYs) in the data folder's bands directory and returns a key; POST to the key appends whole rows (RGBA, top first), each band given PNG's Up filter with numpy (the row before kept between bands) and deflated straight into IDAT chunks; POST to the key's end checks every row came, closes the stream (IEND) and returns the file. Part rows, extra rows and missing rows are refused; the directory is emptied when the engine starts (`bands.clear()` in main.py, beside the router's inclusion). Checked through the engine's test client (random RGBA with varying alpha in three bands decoded back exactly at its 300 ppi; a part row and missing rows refused) and through the window (the 150 MP export, the engine peaking 161 MB). Nothing removed besides the version lines:

```text
__version__ = "1.61.1"
version = "1.61.1"
version = "1.61.1"
 "version": "1.61.1",
```

## Version only · _v1.61.1

No engine code changed in 1.61.1 (whole-layer filters' room from measured peaks, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.60.9"
version = "1.60.9"
version = "1.60.9"
 "version": "1.60.9",
```

## Version only · _v1.60.9

No engine code changed in 1.60.9 (filters in bands, in the window; a banded filter's undo uses the 1.60.8 store). Removed lines taken after the version edit:

```text
__version__ = "1.60.8"
version = "1.60.8"
version = "1.60.8"
 "version": "1.60.8",
```

## The undo store · _v1.60.8 (app/routers/undo.py new; app/main.py)

`/api/undo`: POST keeps the bytes sent (a tile's pixels before and after) deflated with zlib at level 1 under a new 32-hex key and returns it; GET gives them back as sent; DELETE forgets them; keys other than 32 lower-case hex are refused. The folder (`undo` under the data folder) is emptied when the engine starts (`undo.clear()` in main.py, beside the router's inclusion), so nothing outlives its session. Checked through the engine's test client (a 1 MB put stored as 8 KB, given back byte for byte, dropped, then 404; a bad key 400) and through the window's paging in the browser (47 tiles put, all given back and dropped by undo, none left after closing). Nothing removed besides the version lines:

```text
__version__ = "1.60.7"
version = "1.60.7"
version = "1.60.7"
 "version": "1.60.7",
```

## Version only · _v1.60.7

No engine code changed in 1.60.7 (a stroke's undo as tiles, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.60.6"
version = "1.60.6"
version = "1.60.6"
 "version": "1.60.6",
```

## Version only · _v1.60.6

No engine code changed in 1.60.6 (strokes in a window on large layers, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.60.5"
version = "1.60.5"
version = "1.60.5"
 "version": "1.60.5",
```

## Version only · _v1.60.5

No engine code changed in 1.60.5 (the opening snapshot, the stroke pool and the count, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.60.4"
version = "1.60.4"
version = "1.60.4"
 "version": "1.60.4",
```

## Version only · _v1.60.4

No engine code changed in 1.60.4 (memory back on close, and the count as measured, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.60.3"
version = "1.60.3"
version = "1.60.3"
 "version": "1.60.3",
```

## Version only · _v1.60.3

No engine code changed in 1.60.3 (Markup, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.60.2"
version = "1.60.2"
version = "1.60.2"
 "version": "1.60.2",
```

## Version only · _v1.60.2

No engine code changed in 1.60.2: the window's memory budget uses the memory the engine already reports (`/api/capabilities`, since 1.53.4). Removed lines taken after the version edit:

```text
__version__ = "1.60.1"
version = "1.60.1"
version = "1.60.1"
 "version": "1.60.1",
```

## timeline_transition takes a colour · _v1.60.1 (app/routers/mcp.py)

`timeline_transition` gains `color` (transparent, black or white) for its fades, Photoshop's Fade With Black and Fade With White, and says so in its description; the formvis-editing skill's generated reference regenerated by `./formvis agents sync` (that description and field in its .claude and .agents copies). Checked as a real MCP client: a white fade-in made and read back. Removed lines taken after the version edit:

```text
__version__ = "1.59.9"
    _tool("timeline_transition", "Adds a transition to a layer's clip: fade_in, fade_out or fade (both) over seconds; cross_fade with the clip starting or ending within it (only the upper fades, so the picture never dips); or remove.",
          {"id": _ID, "kind": {"type": "string", "enum": ["fade_in", "fade_out", "fade", "cross_fade", "remove"]}, "seconds": {"type": "number", "minimum": 0.01, "maximum": 600, "default": 1}}, ["id", "kind"]),
version = "1.59.9"
version = "1.59.9"
 "version": "1.59.9",
```

## Version only · _v1.59.9

No engine code changed in 1.59.9 (the Move tool keying a keyed layer, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.59.8"
version = "1.59.8"
version = "1.59.8"
 "version": "1.59.8",
```

## Version only · _v1.59.8

No engine code changed in 1.59.8 (the timeline's empty state and single steps, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.59.7"
version = "1.59.7"
version = "1.59.7"
 "version": "1.59.7",
```

## The video timeline's MCP tools · _v1.59.7 (app/routers/mcp.py)

The catalogue gains eleven tools (39 to 50), named after Photon Studio's timeline operations, with their hints: `timeline_get` and `timeline_frame_image` read only and idempotent; `timeline_delete` and `timeline_render` destructive; `timeline_set`, `timeline_go_to` and `timeline_clip` idempotent. `_run` handles `timeline_render` as it handles export_image: the path checked (absolute, ending .mp4, .gif or .zip), the window asked for the file (`__render`, with the format from the suffix and from, to and scale as given), and the bytes written there. Checked as a real MCP client against the open window: the eleven listed, each run, and the three renders written (an MP4 of 20 frames, a 20-frame GIF, a 20-file zip). The formvis-editing skill's tool reference (generated from this catalogue, "do not edit by hand") was regenerated by `./formvis agents sync`, as at 1.56.1: 95 lines added in its .claude and .agents copies, none removed; the check in step. Nothing removed besides the version lines:

```text
__version__ = "1.59.6"
version = "1.59.6"
version = "1.59.6"
 "version": "1.59.6",
```

## Render Video's picture sequence · _v1.59.6 (app/routers/video.py)

`POST /api/video/sequence` (frames as PNGs in order, and a name): the frames as `name_00001.png` and on in one zip, stored rather than deflated again (PNG is compressed already), the name cleaned to letters, digits, spaces, hyphens and underscores. Checked through the window's Render Video: 30 frames zipped as T_00001.png to T_00030.png at 100 by 50. Removed lines taken after the version edit:

```text
__version__ = "1.59.5"
version = "1.59.5"
version = "1.59.5"
 "version": "1.59.5",
```

## Version only · _v1.59.5

No engine code changed in 1.59.5 (timeline edits as undo steps, in the window). Removed lines taken after the version edit:

```text
__version__ = "1.59.4"
version = "1.59.4"
version = "1.59.4"
 "version": "1.59.4",
```

## Version only · _v1.59.4

No engine code changed in 1.59.4 (the keyframe lanes in the window). Removed lines taken after the version edit:

```text
__version__ = "1.59.3"
version = "1.59.3"
version = "1.59.3"
 "version": "1.59.3",
```

## Version only · _v1.59.3

No engine code changed in 1.59.3 (the video timeline's panel in the window). Removed lines taken after the version edit:

```text
__version__ = "1.59.2"
version = "1.59.2"
version = "1.59.2"
 "version": "1.59.2",
```

## Version only · _v1.59.2

No engine code changed in 1.59.2 (the video timeline's model in the window; Video (MP4) uses the 1.58.9 encoder). Removed lines taken after the version edit:

```text
__version__ = "1.59.1"
version = "1.59.1"
version = "1.59.1"
 "version": "1.59.1",
```

## Version only · _v1.59.1

No engine code changed in 1.59.1 (the Layers panel's sizing in the window). Removed lines taken after the version edit:

```text
__version__ = "1.58.9"
version = "1.58.9"
version = "1.58.9"
 "version": "1.58.9",
```

## Video · _v1.58.9 (app/routers/video.py new, app/main.py)

The parity plan's L1. ffmpeg runs as a separate program, never bundled (its usual builds are LGPL or GPL): FORMVIS_FFMPEG, else ffmpeg on the PATH, else imageio-ffmpeg's binary when that package happens to be installed (it is not a dependency); without one, 503 says how to install it. POST /api/video/probe: size, frame rate and duration from ffmpeg's own report (no ffprobe needed). POST /api/video/frames: from `start` to `end` seconds, every `every`th frame (a select filter), scaled to fit `max_side` on even sizes, at most 300, as a 4-byte length, a JSON header (width, height, fps, every, delayMs, count, sizes) and PNGs. POST /api/video/encode: frames and their delays to H.264 (yuv420p, CRF 18, faststart): the frames are repeated on a common grid of time (the delays' greatest common divisor, up to 60 a second; else 30 a second with each delay rounded) and written as a constant-rate image sequence. Found on the way: ffmpeg's concat list either added a frame (the last listed twice, 11 frames and 1.04 seconds for 10 and 1.0) or drifted to its own time base (1.36 seconds for 1.4); the grid gives ten frames in 1.000 seconds, a 500 ms frame among 100 ms ones fourteen frames in 1.400 seconds, and delay 0 ten frames at 30 a second in 0.33 seconds. Checked here with a real clip: the probe's figures; a 1 to 2 second trim of ten frames identical to ffmpeg's own frames 10 to 19; every third frame (ten at 300 ms); an encode checked by ffprobe. (A still picture probes as a one-frame video, as ffmpeg reads it; the dialog offers video files.) Removed lines taken after the version edit:

```text
__version__ = "1.58.8"
version = "1.58.8"
version = "1.58.8"
 "version": "1.58.8",
```

## The library in any folder, conflict-safe saves · _v1.58.8 (app/core/config.py, app/routers/projects.py)

The parity plan's L13. `config.projects_dir` is FORMVIS_LIBRARY_DIR, else the folder kept in library.json in the data folder, else the data folder's Projects (`default_projects_dir`), falling back to it when a chosen folder cannot be made. GET /api/projects/folder answers where the library is, the default, whether the environment fixes it, and the synced folders found on this computer (iCloud Drive's Mobile Documents, Dropbox, OneDrive, Google Drive and macOS's CloudStorage providers, each with a Formvis folder suggested); PUT moves it (made if missing and tested by writing a temporary file; with `move`, each project copied with its times, checked by size and only then removed, a same-named project there kept and the one moved in renamed "(moved)"; an empty folder means the default). Saves stay atomic (a temporary file in the same folder, then renamed) and became conflict-safe: a save naming the version it was based on (`base`, the file's modification time in nanoseconds and size) overwrites only a file still at that version; otherwise it is written beside it as "name (conflict date time)" (the library's name rule allows it), the answer saying so and what was kept. Every save and every open answers with the file's version. Checked here over the API with a temporary data folder: a first save, an open at the same version, a save on it overwriting; another device's copy appended, then a save on the old version: the conflict copy written and the other version byte for byte; saving on to the copy without conflict; the library moved to a "synced" folder with three projects (a same-named one there kept, the incoming one "(moved)"), listed and opened from there, and back to the default with all four; a folder that cannot be written refused with the reason. Removed lines taken after the version edit:

```text
__version__ = "1.58.7"
    return _ensure(data_dir() / "Projects")
def save(name: str = Form(...), manifest: str = Form(...), files: list[UploadFile] = File(default=[])) -> dict:
    for x in OLD_EXTS:
        target.with_suffix(x).unlink(missing_ok=True)
    return {"name": target.stem, "path": str(target), "size": len(blob)}
    return sessions.payload(sessions.create(assets), manifest, assets, path.stem)
version = "1.58.7"
version = "1.58.7"
 "version": "1.58.7",
```

## Version only · _v1.58.7

No engine code changed in 1.58.7 (the compact layout in the window). Removed lines taken after the version edit:

```text
__version__ = "1.58.6"
version = "1.58.6"
version = "1.58.6"
 "version": "1.58.6",
```

## Version only · _v1.58.6

No engine code changed in 1.58.6 (touch gestures in the window). Removed lines taken after the version edit:

```text
__version__ = "1.58.5"
version = "1.58.5"
version = "1.58.5"
 "version": "1.58.5",
```

## Version only · _v1.58.5

No engine code changed in 1.58.5 (the dialogs' defaults). Removed lines taken after the version edit:

```text
__version__ = "1.58.4"
version = "1.58.4"
version = "1.58.4"
 "version": "1.58.4",
```

## More generation providers · _v1.58.4 (app/services/providers.py new, app/routers/generative.py)

The parity plan's L7. `providers.py`: OpenAI, Google, Black Forest Labs and Ideogram, each request its provider's documented one (checked against the providers' documentation this session for Black Forest Labs, polling included, and Ideogram's v3 multipart; OpenAI's images API and Gemini's generateContent as documented): OpenAI images/generations with a Bearer key (and images/edits with the mask's fill area made transparent, as OpenAI reads it), Google generateContent with x-goog-api-key, the IMAGE modality and the nearest aspect ratio, Black Forest Labs flux-pro-1.1 (and flux-pro-1.0-fill) with x-key, then its polling_url until Ready, Ideogram v3 generate with Api-Key as a multipart form. Keys from each provider's usual environment variable, else the password store through secrets.py (a private providers.json where there is none), never sent back; each base movable with FORMVIS_<PROVIDER>_BASE. Errors named: a missing key 428, a rejected key "rejected the API key", no credit 402, Google's and Ideogram's fill refused by name. Routes: GET /generative/providers, PUT and DELETE /generative/providers/{id}/key; /generative/generate and /fill take `provider` (fal by default). Checked here against stand-in servers (a harness in /tmp): no key 428, a wrong key named; a picture from each in its colour (OpenAI 1536 by 1024 for a wide document, Black Forest Labs 1440 by 800 within its limits on 32-pixel steps); fills from OpenAI and Black Forest Labs; the stand-ins' log shows each request's header, model, size or aspect, Black Forest Labs polled from Pending to Ready, Ideogram's multipart fields, and OpenAI's edit mask transparent over exactly the quarter that was white. Removed lines taken after the version edit:

```text
__version__ = "1.58.3"
from app.services import generative
async def fill(image: UploadFile = File(...), mask: UploadFile = File(...), prompt: str = Form("")) -> Response:
        png = await run_in_threadpool(generative.fill, image_bytes, mask_bytes, prompt)
async def generate(prompt: str = Form(""), width: int = Form(1024), height: int = Form(1024)) -> Response:
    """Generate Image (1.51.2): a picture from a prompt alone, as PNG."""
        png = await run_in_threadpool(generative.generate, prompt, width, height)
version = "1.58.3"
version = "1.58.3"
 "version": "1.58.3",
```

## Version only · _v1.58.3

No engine code changed in 1.58.3 (Vanishing Point works in the window). Removed lines taken after the version edit:

```text
__version__ = "1.58.2"
version = "1.58.2"
version = "1.58.2"
 "version": "1.58.2",
```

## Photomerge and Merge to HDR · _v1.58.2 (app/routers/merge.py new, app/main.py)

`POST /api/merge/panorama` (photos, layout auto or reposition, crop): OpenCV's Stitcher in panorama (spherical) or scans (move and turn) mode; transparent where no photo reaches, found as the pure black the stitcher leaves there joined to the edge; or cropped to the largest rectangle the photos fill (the histogram method on a reduced mask); the header X-Photos-Stitched says how many photos the stitch kept. `POST /api/merge/hdr` (exposures): aligned by median threshold bitmaps, the camera's response recovered and the exposures merged by Debevec, scaled so the exposure nearest the middle keeps its mid-tones; exposure times from EXIF, or when any photo lacks one estimated from the photos (the median ratio of pixels mid-toned in both, in linear light). Found on the way: OpenCV 5.0's bindings expose no warper and no result mask, so Perspective and Cylindrical are out of reach; recomposing white copies to find the covered area crashed (composePanorama segfaults when the stitch kept only some photos), so that path was dropped; three tiles cut from one flat picture are a degenerate test (no camera rotation, so the cameras cannot be worked out: one tile was dropped, and a lower confidence gave a tiny picture), so the test set became views from a virtual camera turning about its centre. Checked here: the three turned views stitch whole in 0.5 s (582 by 405, 0.988 covered; cropped 582 by 383, fully covered), looked at; the exposures (a scene up to four times white, shot at 0.25, 1 and 4) give estimated times 0.25, 1.0 and 3.994, the merge reaching 4.07 against the scene's 4, mid-tones at a median ratio of 1.000 and a log correlation of 0.998, the brightest parts averaging 1.59 against the scene's 1.75. Removed lines taken after the version edit:

```text
__version__ = "1.58.1"
version = "1.58.1"
version = "1.58.1"
 "version": "1.58.1",
```

## The Lab reader · _v1.58.1 (app/routers/io.py)

`POST /io/decode-lab` answers 204 for anything not Lab, else a 4-byte length, a JSON header (width, height, bits, layers) and each layer's L, a, b and alpha as 16-bit values in the window's encoding. Three libraries, three conventions, each found by test here: an 8-bit CIELab TIFF through Pillow, whose bytes are the file's own, so a* and b* are read signed as the TIFF specification has them (formvis's own 8-bit export round-trips exactly, -30 and -60 included; Pillow's own TIFF writer puts them offset, which this reads as the specification says); a 16-bit one through tifffile (a* and b* signed, times 256; tifffile cannot read LZW without imagecodecs, so 8-bit files stay with Pillow); a Lab PSD through psd-tools' numpy, which for Photoshop's layout (L, a, b over 0 to 255, a and b offset by 128) gives each over 0 to 1, the window's encoding as it is, and a layer's transparency from its shape channel. Two wrong turns on the way, both caught by the tests: a first version took Pillow's "A" band for transparency, but Pillow's Lab bands are L, A and B and its A is a*; a second read a* and b* as signed from psd-tools, which held only for psd-tools' own Lab writer, which puts them signed on disk where Photoshop's layout keeps them offset (test files were then written in Photoshop's layout, Lab bytes in RGB(A) channels numbered 0, 1, 2 and -1, the header marked Lab). Checked here: 8-bit and 16-bit TIFF, flat and layered PSD, an RGB TIFF refused with 204. Removed lines taken after the version edit:

```text
__version__ = "1.57.9"
version = "1.57.9"
version = "1.57.9"
 "version": "1.57.9",
```

## CMYK to CMYK, pure black kept · _v1.57.9 (app/routers/colour.py)

`POST /color/convert-ink` (form: width, height, source and dest as base64 ICC, intent, preserve_black, and the 8-bit inks): through LittleCMS by Pillow's ImageCms. Pillow reaches only the four standard intents, so LittleCMS's black-preserving ones (tried: intents 11 and 14 are refused) are done here: with `preserve_black` (the default) a pixel inked with black alone stays black alone, its black moved to the value of the same lightness under the new profile (both profiles' black ramps measured in Lab and matched). Checked here with FOGRA39L to itself: with it (0, 0, 0, 255) and (0, 0, 0, 128) come back unchanged; without it they become (195, 179, 161, 212) and (102, 80, 80, 25), four-colour black, as plain colorimetric conversion makes them (in Photoshop too); a blue (200, 100, 0, 0) converts the same either way. Removed lines taken after the version edit:

```text
__version__ = "1.57.8"
version = "1.57.8"
version = "1.57.8"
 "version": "1.57.8",
```

## 16-bit CMYK and Lab TIFF · _v1.57.8 (app/routers/io.py, requirements.txt; NOTICE.md)

`POST /io/encode-tiff16` (fields width, height, space; files values.raw and, for CMYK, profile.icc): 16-bit CMYK as separated inks with the profile in tag 34675, and 16-bit Lab as CIELab with L* over 0 to 65535 and a* and b* as signed 16-bit values (a* times 256), both zlib-compressed, through tifffile, since Pillow writes neither. tifffile pinned at 2026.3.3 (BSD-3-Clause, Christoph Gohlke) in requirements.txt and credited in NOTICE.md; it needs only numpy for zlib. Checked through the browser's exports: tifffile reads the CMYK file back as uint16 separated with the profile and the inks exact, and the Lab file as CIELab within 1/256 of the floats. Removed lines taken after the version edit:

```text
__version__ = "1.57.7"
version = "1.57.7"
version = "1.57.7"
 "version": "1.57.7",
```

## Version only · _v1.57.7

No engine code changed in 1.57.7 (32-bit adjustments compose in the window). Removed lines taken after the version edit:

```text
__version__ = "1.57.6"
version = "1.57.6"
version = "1.57.6"
 "version": "1.57.6",
```

## The sky model · _v1.57.6 (app/localgen/sky.py new, app/localgen/model_manager.py, app/main.py)

The gate first: xiongzhu666's sky segmenter (Sky-Segmentation-and-Post-processing on GitHub, MIT, Copyright 2021, licence read there; a U-2-Net its author trained, its README not saying on what data) through the Hugging Face copy the VGGT project uses (JianyuanWang/skyseg, tagged MIT, its card naming the origin), pinned to revision 3ba8c6df and SHA-256 ab9c34c6... from the real 175,997,079-byte download. `sky.py`: the picture at 320 by 320 with ImageNet's normalisation, the output stretched to 0 to 255 and scaled back to the picture as a soft mask; `POST /api/sky/mask`, 409 until the model is downloaded. Checked here on scikit-image's rocket: 1.1 s on the CPU, the top band 0.95 sky, the rocket's body 0.25 and the bottom 0.20 in the soft mask, looked at as an overlay (sky and the gaps in the towers' lattice tinted, the rocket, towers and hills not); over HTTP 1.9 s. Removed lines taken after the version edit:

```text
__version__ = "1.57.5"
for _router in (_lg_jobs.router, _lg_models.router, _lg_krea2.router, _lg_klein.router, _lg_loras.router, _lg_checkpoints.router, _lg_generate.router, _lg_upscale.router, _lg_inpaint.router, _lg_depth.router, _lg_colorize.router, _lg_style.router, _lg_face.router):
version = "1.57.5"
version = "1.57.5"
 "version": "1.57.5",
```

## Version only · _v1.57.5

No engine code changed in 1.57.5 (Grayscale and the mode chains are window code). Removed lines taken after the version edit:

```text
__version__ = "1.57.4"
version = "1.57.4"
version = "1.57.4"
 "version": "1.57.4",
```

## Remove's finder · _v1.57.4 (app/routers/remove_find.py new, app/main.py)

`POST /api/remove/find` (kind `people` or `distractions`): People turns each face YuNet finds into a box around the person (from 1.3 face widths left to 2.3 right, half a face above to 7.5 below) that SAM2 makes the person's mask; the largest person is kept as the subject when their face is at least 2.5 times the next one's, or, alone, fills at least 0.5% of the picture. Distractions adds U2-Net's salient objects other than the largest (and at least 0.05% of the picture) to the people other than the subject. The mask is dilated by a few pixels; 409 names a missing model. A first subject rule (at least 4% of the picture) marked a portrait-sized subject for removal; corrected before release. Checked here on the scene: the background person covered 0.71, the subject 0.00, everything else 0.000; 4.6 s for People on the CPU (22.5 s the first time, while SAM2 loaded); over HTTP the same mask in 4.8 s. Removed lines taken after the version edit:

```text
__version__ = "1.57.3"
version = "1.57.3"
version = "1.57.3"
 "version": "1.57.3",
```

## Convert to Profile at 32 bits: the linear matrix · _v1.57.3 (app/services/colour.py, app/routers/colour.py)

`colour.linear_matrix(source, dest)`: the 3 by 3 matrix taking linear RGB in one profile to linear RGB in another through each profile's D50 primaries (Pillow's `red_colorant`, `green_colorant`, `blue_colorant`), `np.linalg.solve(dest, source)`; a non-RGB profile and an RGB profile without primaries (table-based) are refused by name. `POST /color/linear-matrix` returns it. Checked here: sRGB to sRGB is the identity; sRGB to Adobe RGB (1998) takes white to (0.999991, 1.000003, 1.000013) and pure red to 0.7151, the known value; the shipped CMYK profile is refused. Removed lines taken after the version edit:

```text
__version__ = "1.57.2"
version = "1.57.2"
version = "1.57.2"
 "version": "1.57.2",
```

## Version only · _v1.57.2

No engine code changed in 1.57.2 (the float filters and gates are window code). Removed lines taken after the version edit:

```text
__version__ = "1.57.1"
version = "1.57.1"
version = "1.57.1"
 "version": "1.57.1",
```

## Version only · _v1.57.1

No engine code changed in 1.57.1 (32-bit composing is window code). Removed lines taken after the version edit:

```text
__version__ = "1.56.9"
version = "1.56.9"
version = "1.56.9"
 "version": "1.56.9",
```

## Version only · _v1.56.9

No engine code changed in 1.56.9 (styles compose in the window). Removed lines taken after the version edit:

```text
__version__ = "1.56.8"
version = "1.56.8"
version = "1.56.8"
 "version": "1.56.8",
```

## Version only · _v1.56.8

No engine code changed in 1.56.8 (the gates and derive are window code). Removed lines taken after the version edit:

```text
__version__ = "1.56.7"
version = "1.56.7"
version = "1.56.7"
 "version": "1.56.7",
```

## Faces for Face-Aware Liquify · _v1.56.7 (app/localgen/face.py new, app/localgen/model_manager.py, app/main.py)

`face.py`: YuNet through OpenCV's `FaceDetectorYN` (score 0.75, NMS 0.3), the picture capped at 2,048 px on its long side for detection and the results scaled back; each face's box and five landmarks named by the side of the picture they are on (`eyeLeft`, `eyeRight`, `nose`, `mouthLeft`, `mouthRight`), largest first; `POST /api/face/landmarks`, 409 until the model is downloaded. `model_manager.py`: the registry entry (MIT, OpenCV's Hugging Face revision 3cc26e7f) and the SHA-256 pin from the real download. `main.py` includes the router. Checked here: on scikit-image's astronaut portrait one face, score 0.93, box (178, 63, 90, 113), the eyes at (200, 102) and (247, 103), the nose at (220, 125), the mouth corners at (199, 143) and (240, 144), looked at on the picture; 0.2 s. Removed lines taken after the version edit:

```text
__version__ = "1.56.6"
for _router in (_lg_jobs.router, _lg_models.router, _lg_krea2.router, _lg_klein.router, _lg_loras.router, _lg_checkpoints.router, _lg_generate.router, _lg_upscale.router, _lg_inpaint.router, _lg_depth.router, _lg_colorize.router, _lg_style.router):
version = "1.56.6"
version = "1.56.6"
 "version": "1.56.6",
```

## Lab TIFF · _v1.56.6 (app/routers/io.py)

`POST /io/encode-lab-tiff`: the window's 8-bit Lab bytes (L * 255 / 100, a and b offset by 128) with a* and b* turned to signed bytes, as the TIFF specification's CIELab (photometric 8) and Photoshop have them, then written by Pillow with LZW. Pillow writes the bytes it is given; its own reading of a CIELab file adds 128 back, which is why the file reads through Pillow as L 17.3, a 22, b 0 for a pixel the window composed as (17.3, 22.2, 0.2). Removed lines taken after the version edit:

```text
__version__ = "1.56.5"
version = "1.56.5"
version = "1.56.5"
 "version": "1.56.5",
```

## Version only · _v1.56.5

No engine code changed in 1.56.5 (Liquify runs in the window). Removed lines taken after the version edit:

```text
__version__ = "1.56.4"
version = "1.56.4"
version = "1.56.4"
 "version": "1.56.4",
```

## Version only · _v1.56.4

No engine code changed in 1.56.4 (Lab is computed in the window; LittleCMS was used only to check the formulas). Removed lines taken after the version edit:

```text
__version__ = "1.56.3"
version = "1.56.3"
version = "1.56.3"
 "version": "1.56.3",
```

## Version only · _v1.56.3

No engine code changed in 1.56.3 (the Art History Brush paints in the window). Removed lines taken after the version edit:

```text
__version__ = "1.56.2"
version = "1.56.2"
version = "1.56.2"
 "version": "1.56.2",
```

## Version only · _v1.56.2

No engine code changed in 1.56.2 (the Mixer Brush paints in the window). Removed lines taken after the version edit:

```text
__version__ = "1.56.1"
version = "1.56.1"
version = "1.56.1"
 "version": "1.56.1",
```

## CMYK PSD through psd-tools · _v1.56.1 (app/routers/io.py, app/routers/mcp.py, requirements.txt)

`POST /io/decode-cmyk-psd`: psd-tools reads the file; 204 unless it is an 8-bit CMYK PSD; each pixel layer's ink read as stored (`topil(apply_icc=False)`: by default psd-tools converts through the embedded profile, which turned every layer of a profiled file into RGB and made the first version return no layers), its alpha from `numpy()`, a layer mask folded into the alpha, its name, place, size, opacity, visibility (`is_visible`, parents counted) and blend mode; the answer is a 4-byte length, a JSON header, the layers' bytes, the profile. `POST /io/encode-cmyk-psd`: the composite laid on paper as the PSD's merged image, each layer by `PixelLayer.frompil` with its transparency as a layer mask (`create_mask`; Photoshop's CMYK documents carry no transparency band), opacity, visibility and blend mode, the profile as the ICC image resource. `_PSD_BLENDS` maps formvis's 27 blend modes to psd-tools'. `get_document`'s description names the depth and profile. Checked here: a two-layer document written and read back with names, places, sizes, opacity, a hidden layer, Multiply and Normal, ink exactly, the transparent half at alpha 0 and the 121,368-byte profile byte for byte; a PNG answers 204. Removed lines taken after the version edit:

```text
__version__ = "1.55.9"
    _tool("get_document", "The open document: name, size, resolution, colour mode, the layers bottom to top (id, name, kind, visible, opacity, blend, parent group), the active layer and the selection's bounds.", {}, read=True, idempotent=True),
version = "1.55.9"
version = "1.55.9"
 "version": "1.55.9",
```

## Version only · _v1.55.9

No engine code changed in 1.55.9 (derive runs in the window). Removed lines taken after the version edit:

```text
__version__ = "1.55.8"
version = "1.55.8"
version = "1.55.8"
 "version": "1.55.8",
```

## Version only · _v1.55.8

No engine code changed in 1.55.8 (Adaptive Wide Angle runs in the window). Removed lines taken after the version edit:

```text
__version__ = "1.55.7"
version = "1.55.7"
version = "1.55.7"
 "version": "1.55.7",
```

## Version only · _v1.55.7

No engine code changed in 1.55.7 (colour-model operations compose in the window). Removed lines taken after the version edit:

```text
__version__ = "1.55.6"
version = "1.55.6"
version = "1.55.6"
 "version": "1.55.6",
```

## Version only · _v1.55.6

No engine code changed in 1.55.6 (Perspective Warp runs in the window). Removed lines taken after the version edit:

```text
__version__ = "1.55.5"
version = "1.55.5"
version = "1.55.5"
 "version": "1.55.5",
```

## Version only · _v1.55.5

No engine code changed in 1.55.5 (the float compositor is window code). Removed lines taken after the version edit:

```text
__version__ = "1.55.4"
version = "1.55.4"
version = "1.55.4"
 "version": "1.55.4",
```

## Seam carving · _v1.55.4 (app/routers/seam.py new, app/main.py)

`seam.py`: `_energy` (luminance gradient plus the protection mask times a million), `_seam` (the dynamic programme over rows, vectorised across the row's columns, with a back-pointer array), `_remove`, `_insert` (the seam duplicated with its left neighbour averaged), `carve_width` (removal one seam at a time with the mask carved along; enlargement by the k lowest seams of the original tracked back to original columns, sorted per row and inserted with offsets), `carve` (height through the transpose, the mask carved to the new width first), `skin_mask` (Cb 77 to 127, Cr 133 to 173); `POST /api/seam/content-aware-scale` with `file`, `width`, `height`, `skin`, and an optional `mask`; limits a quarter to twice the size and 12 megapixels. Registered in `main.py`. Checked here: 320 by 200 to 240 in 0.58 s, to 400 in 0.72 s, a protected disc kept whole. Removed lines taken after the version edit:

```text
__version__ = "1.55.3"
version = "1.55.3"
version = "1.55.3"
 "version": "1.55.3",
```

## Version only · _v1.55.3

No engine code changed in 1.55.3. Removed lines taken after the version edit:

```text
__version__ = "1.55.2"
version = "1.55.2"
version = "1.55.2"
 "version": "1.55.2",
```

## Version only · _v1.55.2

No engine code changed in 1.55.2 (the deblocker runs in the window; Super Zoom reuses the shipped upscaler). Removed lines taken after the version edit:

```text
__version__ = "1.55.1"
version = "1.55.1"
version = "1.55.1"
 "version": "1.55.1",
```

## Style Transfer presets · _v1.55.1 (app/localgen/style.py new, app/localgen/paths.py, app/localgen/model_manager.py, app/main.py, requirements.txt)

`style.py`: the ONNX model zoo's five fast neural style models (BSD-3-Clause), each pinned by SHA-256 from the real download; the zoo exports a fixed 224 by 224 input, so the graph's input and output dims are made dynamic in memory when the session is built (the onnx package, Apache-2.0, pinned in requirements at 1.23.1; the file on disk stays the pinned original); RGB floats 0 to 255 in and out, the picture capped at 1024 on its long side for the model and scaled back; `POST /api/style/local` with a `style` field. `paths.session()` also takes model bytes, so the patched graph gets the same providers and memory settings as every model. Checked here: each preset on a photograph at 640 px in 1.1 to 1.5 s at the picture's own size. Removed lines taken after the version edit:

```text
__version__ = "1.54.9"
    SAM 2.1 and U^2-Net held 2,575 MB after three runs each; off, 687 MB (a peak of 1,314 MB), for a little speed."""
    return ort.InferenceSession(str(path), options, providers=providers())
for _router in (_lg_jobs.router, _lg_models.router, _lg_krea2.router, _lg_klein.router, _lg_loras.router, _lg_checkpoints.router, _lg_generate.router, _lg_upscale.router, _lg_inpaint.router, _lg_depth.router, _lg_colorize.router):
version = "1.54.9"
version = "1.54.9"
 "version": "1.54.9",
```

## Colour for a black-and-white picture · _v1.54.9 (app/localgen/colorize.py new, app/localgen/model_manager.py, app/main.py)

`colorize.py`: DDColor-tiny as ONNX on ONNX Runtime with DDColor's own recipe (the picture's L of Lab as an RGB made of L alone, 512 by 512 in 0 to 1 NCHW; the predicted a and b scaled back to the picture's size and joined to the picture's own L through OpenCV's float Lab, so luminance is never touched); `POST /api/colorize/local`, 409 until the model is downloaded. `model_manager.py`: the registry entry (Apache-2.0, edgetools' revision 4755ae9f) and the SHA-256 pin computed from the real download. `main.py` includes the router. Checked here: a grey pier photograph colourised plausibly with luminance within 0.9; ONNX Runtime prints constant-folding warnings for the fp16 weights, harmless. Removed lines taken after the version edit:

```text
__version__ = "1.54.8"
for _router in (_lg_jobs.router, _lg_models.router, _lg_krea2.router, _lg_klein.router, _lg_loras.router, _lg_checkpoints.router, _lg_generate.router, _lg_upscale.router, _lg_inpaint.router, _lg_depth.router):
version = "1.54.8"
version = "1.54.8"
 "version": "1.54.8",
```

## Depth from one picture · _v1.54.8 (app/localgen/depth.py new, app/localgen/model_manager.py, app/main.py)

`depth.py`: Depth Anything V2 Small as ONNX on ONNX Runtime; the picture scaled to 518 by 518 and ImageNet-normalised (NCHW), the relative inverse depth scaled back to the picture's size and written as an 8-bit PNG with near bright; `POST /api/depth/local`, 409 until the model is downloaded. The session's real names are `pixel_values` and `predicted_depth`. `model_manager.py`: the registry entry (Apache-2.0, onnx-community's revision 413ce838) and the SHA-256 pin computed from the real download. `main.py` includes the router. Checked here: the model listed ready once in place; a synthetic scene's near object reads 203 and its far sky 85, in 1.8 s on this CPU. Removed lines taken after the version edit:

```text
__version__ = "1.54.7"
for _router in (_lg_jobs.router, _lg_models.router, _lg_krea2.router, _lg_klein.router, _lg_loras.router, _lg_checkpoints.router, _lg_generate.router, _lg_upscale.router, _lg_inpaint.router):
version = "1.54.7"
version = "1.54.7"
 "version": "1.54.7",
```

## Version only · _v1.54.7

No engine code changed in 1.54.7 (the first Neural Filters run in the window). Removed lines taken after the version edit:

```text
__version__ = "1.54.6"
version = "1.54.6"
version = "1.54.6"
 "version": "1.54.6",
```

## Version only · _v1.54.6

No engine code changed in 1.54.6. Removed lines taken after the version edit:

```text
__version__ = "1.54.5"
version = "1.54.5"
version = "1.54.5"
 "version": "1.54.5",
```

## Version only · _v1.54.5

No engine code changed in 1.54.5 (Blend If and Knockout are window compositing). Removed lines taken after the version edit:

```text
__version__ = "1.54.4"
version = "1.54.4"
version = "1.54.4"
 "version": "1.54.4",
```

## OpenEXR contained · _v1.54.4 (app/services/contained.py new, app/routers/io.py, app/__init__.py, formvis_engine.py)

The parity plan's L14, closed. The engine keeps OpenCV's OpenEXR codec off; `contained.py` decodes and encodes EXR in a spawned child interpreter that turns the codec on for itself (`decode_exr`, `encode_exr`, `is_exr` by the file's magic), polling the result queue so a child that dies answers at once and a 60 s ceiling for one that hangs; workers answer None on any failure rather than tracing into the engine's log. `/io/decode-deep` routes an EXR to the child and names the refusal; `/io/encode-deep` writes EXR through it. `formvis_engine.py` calls `multiprocessing.freeze_support()` for the frozen build. Checked: a malformed EXR fails in 0.17 s with the engine process's codec still off and the process up; this sandbox's OpenCV wheel cannot write EXR at all (OpenEXR: NO), so the round trip is the owner's to confirm. Removed lines taken after the version edit:

```text
"""formvis engine."""
import os
# 32-bit documents (1.53.9, the parity plan's H1): OpenEXR is off in OpenCV by default, because its parser has had
# security problems with untrusted files (opencv/opencv#21326). formvis opens the person's own files on their own
# machine, so it is turned on for the engine, before OpenCV is first imported.
os.environ.setdefault("OPENCV_IO_ENABLE_OPENEXR", "1")
__version__ = "1.54.3"
    data = np.frombuffer(file.file.read(), np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_UNCHANGED)
        raise HTTPException(status_code=415, detail="The picture could not be read at its depth.")
        ok, out = cv2.imencode({"png": ".png", "tiff": ".tif", "exr": ".exr", "tiff32": ".tif"}[format], cv2.cvtColor(np.ascontiguousarray(img), cv2.COLOR_RGBA2BGRA))
version = "1.54.3"
version = "1.54.3"
 "version": "1.54.3",
```

## Version only · _v1.54.3

No engine code changed in 1.54.3 (the one float pixel model is a window change). Removed lines taken after the version edit:

```text
__version__ = "1.54.2"
version = "1.54.2"
version = "1.54.2"
 "version": "1.54.2",
```

## The sRGB to ink table · _v1.54.2 (app/services/colour.py, app/routers/colour.py)

`rgb_cmyk_lut(profile, source, intent, bpc)`: a GRID^3 table of C, M, Y, K bytes (r slowest, b fastest) from an RGB profile (sRGB when none) to a CMYK one, the window's readouts and paint colours; `/color/rgb-cmyk-lut`. The exact path for pixels stays `convert_pixels`. Checked: 33^3 by 4 bytes; a red through the table lands within 1 level of the direct transform. Removed lines taken after the version edit:

```text
__version__ = "1.54.1"
version = "1.54.1"
version = "1.54.1"
 "version": "1.54.1",
```

## CMYK documents · _v1.54.1 (app/services/colour.py, app/routers/colour.py, app/routers/io.py, app/profiles/FOGRA39L_coated.icc new; setup/freeze_backend and .bat)

`colour.py`: `shipped_dir` (beside the app, or PyInstaller's `_MEIPASS`), `default_cmyk`, `cmyk_lut` (GRID4 = 17, c slowest, k fastest, relative intent), `convert_pixels` (LittleCMS at 8 bits, RGBA to CMYK and alpha or back, alpha through, MAX_BYTES times 8 a request); `profile_dirs` lists the shipped folder second; `profiles()` marks `shipped`. `routers/colour.py`: `/cmyk-lut`, `/convert-pixels` (multipart: pixels, width, height, to, profile base64, source base64, intent, bpc), `/default-cmyk`. `routers/io.py`: `/decode-cmyk` (Pillow; ink and alpha bytes then the embedded profile, `X-Profile-Bytes`; 204 when not CMYK) and `/encode-cmyk` (alpha lays the ink over paper, TIFF deflate or JPEG, profile embedded). The freeze scripts bundle `profiles`. The profile is colord's FOGRA39L under the zlib licence (NOTICE.md); ECI's own is not shippable. Checked: the conversion equals `ImageCms.applyTransform` directly; the table is 17^4 by 3 bytes; a TIFF ink round trip is exact and JPEG within 1 level. Removed lines taken after the version edit:

```text
__version__ = "1.53.9"
from fastapi import APIRouter, File, HTTPException, UploadFile
    dirs = [config.data_dir() / "Profiles"]
            out.append({"id": digest, **info, "file": path.name, "added": d == profile_dirs()[0]})
pyinstaller --noconfirm --clean --onefile --name formvis-engine --distpath dist-engine --workpath build\pyinstaller --specpath build\pyinstaller --add-data "%ROOT%\frontend\dist;frontend_dist" --collect-submodules app --collect-submodules uvicorn --collect-submodules keyring --hidden-import cv2 --exclude-module pillow_heif "%ROOT%\backend\formvis_engine.py" || exit /b 1
version = "1.53.9"
version = "1.53.9"
 "version": "1.53.9",
```

## Click-to-select with SAM 2.1 · _v1.42.0 (app/services/segment.py new, app/routers/ops.py, app/routers/system.py, app/services/compute.py, requirements_sam2.txt new; tests/test_select_object.py new)

`segment.py`: `available`, `torch_device`, `ensure_checkpoint` (SHA-256 checked), `encode`, `select`, `clear`, `model_dir` (FORMVIS_MODELS_DIR). `ops.py`: `select_object`. `system.py`: `_select_object` in capabilities. `compute.set_preference` also clears the SAM model. Removed:

```python
from app.services import background
from app.services import background, compute, imaging
        from app.services import background
```

## .comp import · _v1.40.0 (app/services/project_format.py, app/routers/projects.py; tests/test_comp_import.py new)

`project_format.py`: `COMP_LABEL`, `COMP_VERSIONS`, `is_comp` (a .comp recognised by its shape, then fully validated); the refusal messages name .comp. `projects.py`: `.comp` in `SUFFIXES`. Removed:

```python
SUFFIXES = (".fmv", ".formvis", ".canvasor", ".zip")
    if fmt not in SUPPORTED:
        raise ProjectError("This is not a formvis or canvasor project.")
    if not isinstance(version, int) or version not in SUPPORTED[fmt]:
        raise ProjectError(f"This project uses format version {version}, which this build cannot read.")
        raise ProjectError("The file is not a formvis or canvasor package.") from exc
```

## Camera RAW decoding · _v1.39.0 (app/services/imaging.py, requirements.txt, requirements_macos.txt; tests/test_raw.py and tests/fixtures/ new)

`imaging.py`: `RAW`, `RAW_ENGINE`, `RAW_SUFFIXES`, `_raw` (LibRaw through rawpy, before Pillow), and `decoders` reporting `raw` and `rawEngine`. Removed:

```python
    return {"heic": HEIF or sips_available(), "tiff": True, "engine": engine}
```

## The engine's compute device · _v1.26.0 (app/services/compute.py new; app/services/background.py, app/routers/system.py; tests/test_compute.py new)

`compute.py`: `DEVICES`, `PROVIDER`, `LABEL`, `available_providers`, `choose` (pure), `current`, `set_preference`. `background.py`: `_session(model, providers)` with the older-rembg fallback, `clear_sessions`, the providers from `compute.current()`. `system.py`: `GET` and `POST /api/compute` (`ComputeChoice`), `compute` in `/api/capabilities`. Removed:

```python
from fastapi import APIRouter
from app.services import background, imaging
def _session(model: str):
    return new_session(model)
    mask = remove(image.convert("RGB"), session=_session(model_name()), only_mask=True)
```

## The reference app's project format removed · _v1.4.0 (app/services/project_format.py, app/routers/projects.py, app/__init__.py)

`project_format.py` no longer accepts `com.reference.project`: `SUPPORTED` holds `com.nodemode.formvis` and `com.nodemode.canvasor` version 1; the refusals and `write_zip`'s docstring name only formvis's and canvasor's projects. `projects.py` drops `.ref` from `SUFFIXES`. Version 1.4.0. Removed:

```py
__version__ = "1.3.0"
SUFFIXES = (".fmv", ".formvis", ".ref", ".canvasor", ".zip")
REFERENCE = "com.reference.project"
# NodeMode canvasor's projects: the same manifest and images/ layout as .ref (bottom-to-top layers, each transform an
# origin and a displayed size), under their own id. Version 1 is the one seen; later versions are rejected, not guessed.
SUPPORTED = {REFERENCE: range(1, 8), FORMVIS: range(1, 2), CANVASOR: range(1, 2)}
        raise ProjectError("This is not a formvis, .ref or canvasor project.")
        raise ProjectError("The file is not a formvis, .ref or canvasor package.") from exc
    """The project as a zip: manifest.json and images/. With `root`, everything sits inside that one folder, so
    unzipping a .ref export yields a `Name.ref` package."""
```

## canvasor projects open · _v0.97.0 (app/services/project_format.py, app/routers/projects.py; tests/test_api.py)

`project_format.py`: `CANVASOR = "com.nodemode.canvasor"`, accepted at version 1 in `SUPPORTED` (later versions refused); the refusals name canvasor. `projects.py`: `SUFFIXES` strips `.canvasor` from project names. Removed:

```py
SUFFIXES = (".fmv", ".formvis", ".ref", ".zip")
SUPPORTED = {REFERENCE: range(1, 8), FORMVIS: range(1, 2)}
        raise ProjectError("This is not a formvis or .ref project.")
        raise ProjectError("The file is not a formvis or .ref package.") from exc
```

## Colour profiles in the encoder · _v0.92.0 (app/services/imaging.py, app/routers/io.py, tests/test_api.py)

`imaging.encode` takes `icc`: checked by LittleCMS (`ImageCms`), at most 1 MB, embedded in TIFF, WebP and AVIF, not in PDF. `/encode` takes an optional `icc` file. One test added. Removed:

```python
def encode(file: UploadFile = File(...), format: str = Form(...), quality: int = Form(90), dpi: int = Form(72)) -> Response:
        data = imaging.encode(file.file.read(), format.lower(), quality, dpi)
from PIL import Image, ImageOps
def encode(png: bytes, fmt: str, quality: int = 90, dpi: int = 72) -> bytes:
    images carry no alpha here), WebP or AVIF (at `quality`, alpha kept)."""
        rgba.save(out, "TIFF", compression="tiff_lzw", dpi=(dpi, dpi))
        rgba.save(out, "WEBP", quality=q, method=4)
        rgba.save(out, "AVIF", quality=q)
```

## .fmv projects · _v0.90.0 (app/routers/projects.py, app/routers/io.py, tests/test_api.py)

`projects.py`: `EXT` (.fmv) and `OLD_EXT` (.formvis); `_library_path` names `.fmv`; `_existing` finds either for opening; the library lists both, `.fmv` preferred; save removes an older `.formvis` of the same name; delete removes either; `SUFFIXES` strips `.fmv` from imported names. `io.py`: the export rule takes `.fmv`. One test added. Removed:

```python
EXPORT_NAME = re.compile(r"^[^/\\:*?\"<>|\x00-\x1f]{1,160}\.(png|jpg|jpeg|formvis|webp|tif|tiff|pdf|avif)$", re.IGNORECASE)
SUFFIXES = (".formvis", ".ref", ".zip")
    return config.projects_dir() / f"{clean}.formvis"
    items = []
    for path in config.projects_dir().glob("*.formvis"):
        stat = path.stat()
        items.append({"name": path.stem, "modified": stat.st_mtime, "size": stat.st_size})
    return sorted(items, key=lambda item: item["modified"], reverse=True)
    path = _library_path(name)
    _library_path(name).unlink(missing_ok=True)
```

## Export encodings · _v0.75.0 (app/services/imaging.py, app/routers/io.py, tests/test_api.py, logged together)

`imaging.encode` re-encodes the editor's PNG as TIFF (LZW, alpha kept), PDF (one page at the given dpi, flattened on white), WebP or AVIF (quality, alpha kept), refusing other formats and unreadable input with `DecodeError`; `ENCODINGS` maps each to its media type. `POST /api/io/encode` serves it (415 on refusal). `EXPORT_NAME` accepts .webp, .tif, .tiff, .pdf and .avif. Two tests added. Removed from `app/routers/io.py`:

```python
EXPORT_NAME = re.compile(r"^[^/\\:*?\"<>|\x00-\x1f]{1,160}\.(png|jpg|jpeg|formvis)$", re.IGNORECASE)
```

## tests/

### tests/__init__.py, conftest.py, test_api.py · new · _v0.67.0

The backend suite, run by `python -m pytest -q tests` from `backend/`. `conftest.py` points `FORMVIS_DATA_DIR` at a fresh temporary folder per test and yields a FastAPI `TestClient`, plus `png_bytes` and `manifest` helpers; `test_api.py` covers health, version, capabilities, decode, export naming, the project library and its validation, packaging and the background engine's 501 answer, 9 tests. Nothing was removed.

## app/routers/generative.py

### app/routers/generative.py · new · _v0.37.0

`GET /status`, `PUT /key`, `DELETE /key`, `POST /fill` (the call runs in a thread so it never blocks the server). Nothing was removed.

### app/routers/generative.py · /upscale · _v0.38.0

`POST /upscale` (image, scale 2 or 4). Nothing was removed.

## app/services/generative.py

### app/services/generative.py · new · _v0.37.0

fal client for FLUX.1 Fill [pro] and Erase [pro]: key from FAL_KEY, FAL_API_KEY or `generative.json` (mode 600) in the data folder, never returned; inline PNG data URIs; fal's errors mapped to clear messages; `FORMVIS_FAL_BASE` points it elsewhere for testing. Nothing was removed.

### app/services/generative.py · upscale, _result_png · _v0.38.0

Real-ESRGAN upscaling; result parsing shared by Fill, Erase and Upscale. Removed:

```py
    images = result.get("images") or ([result["image"]] if isinstance(result.get("image"), dict) else [])
    if not images or not isinstance(images[0], dict) or not images[0].get("url"):
        raise GenerativeError("fal returned no image.", 502)
    if any(result.get("has_nsfw_concepts") or []):
        raise GenerativeError("fal withheld the result under its safety filter. Try another prompt.", 422)
    raw = _download(str(images[0]["url"]))
    try:
        with Image.open(io.BytesIO(raw)) as im:
            out = io.BytesIO()
            im.convert("RGBA").save(out, "PNG")
            return out.getvalue()
    except Exception as exc:  # noqa: BLE001 - any decode failure is a bad result
        raise GenerativeError("fal returned an image formvis could not read.", 502) from exc
```

## Org-navi-map

```text
.env.example  · template for backend/.env
HASHOUT_LOG.md  · this log
app/
    __init__.py  · version string
    core/
        __init__.py  · package marker
        config.py  · ports, limits, folders, .env loading
    ffmpeg_fetch.py  · first-run download of the pinned LGPL ffmpeg, PATH order
    ffmpeg_record.py  · release and per-file SHA-256 pins for that download
    main.py  · app assembly, CORS, static mount
    routers/
        __init__.py  · package marker
        io.py  · decode and export
        ops.py  · remove background
        projects.py  · library, import, sessions
        system.py  · health, version, capabilities
    services/
        __init__.py  · package marker
        background.py  · rembg and GrabCut
        imaging.py  · Pillow and pillow-heif decoding, sips fallback
        project_format.py  · manifest validation, zip and folder IO
        sessions.py  · opened-project sessions
boot_backend  · start the engine (unix)
boot_backend.bat  · start the engine (windows)
formvis_engine.py  · PyInstaller sidecar entry
oc_install  · install this side (unix)
oc_install.bat  · install this side (windows)
requirements.txt  · pinned base
requirements_desktop.txt  · pinned PyInstaller
requirements_desktop_macos.txt  · unpinned PyInstaller
requirements_macos.txt  · unpinned base for macOS
requirements_ml.txt  · pinned ML extra
requirements_ml_macos.txt  · unpinned ML extra
```

## Table of contents

- [.env.example](#envexample)
- [app/__init__.py](#app__init__py)
- [app/core/__init__.py](#appcore__init__py)
- [app/core/config.py](#appcoreconfigpy)
- [app/main.py](#appmainpy)
- [app/routers/__init__.py](#approuters__init__py)
- [app/routers/io.py](#approutersiopy)
- [app/routers/ops.py](#approutersopspy)
- [app/routers/projects.py](#approutersprojectspy)
- [app/routers/system.py](#approuterssystempy)
- [app/services/__init__.py](#appservices__init__py)
- [app/services/background.py](#appservicesbackgroundpy)
- [app/services/imaging.py](#appservicesimagingpy)
- [app/services/project_format.py](#appservicesproject_formatpy)
- [app/services/sessions.py](#appservicessessionspy)
- [boot_backend](#boot_backend)
- [boot_backend.bat](#boot_backendbat)
- [formvis_engine.py](#formvis_enginepy)
- [oc_install](#oc_install)
- [oc_install.bat](#oc_installbat)
- [requirements.txt](#requirementstxt)
- [requirements_desktop.txt](#requirements_desktoptxt)
- [requirements_desktop_macos.txt](#requirements_desktop_macostxt)
- [requirements_macos.txt](#requirements_macostxt)
- [requirements_ml.txt](#requirements_mltxt)
- [requirements_ml_macos.txt](#requirements_ml_macostxt)

## .env.example

### .env.example · template for backend/.env · _v0.1.0

Created in _v0.1.0.

## app/__init__.py

### app/__init__.py · version string · _v0.1.0

Created in _v0.1.0.

## app/core/__init__.py

### app/core/__init__.py · package marker · _v0.1.0

Created in _v0.1.0.

## app/core/config.py

### app/core/config.py · ports, limits, folders, .env loading · _v0.1.0

Created in _v0.1.0.

## app/main.py

### app/main.py · app assembly, CORS, static mount · _v0.1.0

Created in _v0.1.0.

### app/main.py · generative router · _v0.37.0

Mounts `/api/generative`. Removed:

```py
from app.routers import io, ops, projects, system
```

## app/routers/__init__.py

### app/routers/__init__.py · package marker · _v0.1.0

Created in _v0.1.0.

## app/routers/io.py

### app/routers/io.py · decode and export · _v0.1.0

Created in _v0.1.0.

## app/routers/ops.py

### app/routers/ops.py · remove background · _v0.1.0

Created in _v0.1.0.

## app/routers/projects.py

### app/routers/projects.py · save · _v0.1.0

Writes through a temporary file and `os.replace`, so a crash never leaves a half-written project.

### app/routers/projects.py · package · root folder · _v0.28.0

The package route takes an optional `root` form field, checked as a safe name, so a export unzips to `Name.ref/`. Removed:

```py
def package(manifest: str = Form(...), files: list[UploadFile] = File(default=[])) -> Response:
```

## app/routers/system.py

### app/routers/system.py · health, version, capabilities · _v0.1.0

Created in _v0.1.0.

## app/services/__init__.py

### app/services/__init__.py · package marker · _v0.1.0

Created in _v0.1.0.

## app/services/background.py

### app/services/background.py · remove · _v0.1.0

rembg is the default when installed; OpenCV GrabCut is always available. Both return a mask PNG, never cut pixels. Verified live: GrabCut isolates a test subject (center 255, corner 0); `ml` answers 501 when not installed.

## app/services/imaging.py

### app/services/imaging.py · decode_to_png · _v0.1.0

`pillow-heif` bundles GPL x265, so the frozen sidecar excludes it and macOS falls back to `sips`.

## app/services/project_format.py

### app/services/project_format.py · validate · _v0.1.0

Accepts `com.reference.project` 1 to 7 and `com.nodemode.formvis` 1; checks sizes, ids, folder parents, clip links, depth 64 and clip chains 256 before anything touches disk. Verified live: a version 9 manifest is rejected with 422.

### app/services/project_format.py · write_zip · root folder · _v0.28.0

`write_zip` wraps the manifest and images in an optional root folder. Removed:

```py
def write_zip(manifest: dict, assets: dict[str, bytes]) -> bytes:
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_STORED) as archive:
        archive.writestr("manifest.json", json.dumps(manifest, indent=2), compress_type=zipfile.ZIP_DEFLATED)
        for name, data in assets.items():
            archive.writestr(f"images/{name}", data)
```

## app/services/sessions.py

### app/services/sessions.py · opened-project sessions · _v0.1.0

Created in _v0.1.0.

## boot_backend

### boot_backend · start the engine (unix) · _v0.1.0

Created in _v0.1.0.

## boot_backend.bat

### boot_backend.bat · start the engine (windows) · _v0.1.0

Created in _v0.1.0.

## formvis_engine.py

### formvis_engine.py · main · _v0.1.0

Serves the bundled `frontend_dist`; with `FORMVIS_PORT=0` uvicorn prints `http://127.0.0.1:PORT`, which the Tauri shell parses. Verified live. `--selfcheck` prints dependency versions as JSON.

## oc_install

### oc_install · install this side (unix) · _v0.1.0

Created in _v0.1.0.

## oc_install.bat

### oc_install.bat · install this side (windows) · _v0.1.0

Created in _v0.1.0.

## requirements.txt

### requirements.txt · pinned base · _v0.1.0

Created in _v0.1.0.

## requirements_desktop.txt

### requirements_desktop.txt · pinned PyInstaller · _v0.1.0

Created in _v0.1.0.

## requirements_desktop_macos.txt

### requirements_desktop_macos.txt · unpinned PyInstaller · _v0.1.0

Created in _v0.1.0.

## requirements_macos.txt

### requirements_macos.txt · unpinned base for macOS · _v0.1.0

Created in _v0.1.0.

## requirements_ml.txt

### requirements_ml.txt · pinned ML extra · _v0.1.0

Created in _v0.1.0.

## requirements_ml_macos.txt

### requirements_ml_macos.txt · unpinned ML extra · _v0.1.0

Created in _v0.1.0.
