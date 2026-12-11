# The shared agent finder

`backend/app/services/agent_lookup.py` is the one finder and starter for the agent programs a Form engine runs for the person (Claude Code, Codex, Cursor's agent, Antigravity and Grok). FormVis is its source. Other Form apps copy the file unchanged; nothing in it is app specific, and it imports only the standard library.

## Current version

| Field | Value |
| --- | --- |
| File | `backend/app/services/agent_lookup.py` |
| Version | 1.2.0 (`VERSION` in the file) |
| SHA-256 | `83cce4f6826747d70ade7f0340e69602187ca27b8e386e0f913ac06b5bfd911b` |

FormVis records each version's hash in `LOOKUP_HASHES` in `setup/agents.py`. `./formvis agents sync` and `./formvis agents sync --check` fail when the file does not match the hash recorded for the version it states, and `tests/test_dock_manifest.py` checks the same in the engine tests.

## What 1.2.0 adds

- Grok (`grok`) is the fifth program, found on PATH and in `~/.grok/bin`, on Windows also in `%USERPROFILE%\.grok\bin` and `%LOCALAPPDATA%\Programs\grok`, with its maker's install lines.
- Cursor has its Windows install line (`irm 'https://cursor.com/install?win32=true' | iex`).
- `install_argv(kind)` gives the words that run a program's install line in a terminal tab: PowerShell on Windows, the login shell elsewhere; empty when there is no line for the system.
- When a `.cmd` or `.bat` program's path and another word both have a space, `start_argv` gives each such word that names a file or folder by its short (8.3) name (`short_name`) before refusing; it refuses only when that is not enough.

## What 1.1.0 does on Windows

- A `.cmd` or `.bat` program (any letter case, with or without trailing dots or spaces) that is an npm, pnpm or bun shim is started as what it wraps: the runner (`node.exe` or `bun.exe` beside the shim, else `node` or `bun` on PATH) with the script, or the `.exe` the shim names. The words go to it as an argv list, and no command interpreter reads them.
- A shim is followed only when it has the known shape: one script or one `.exe` in front of `%*`, one runner across its lines, and no variable set other than `dp0`, `_prog`, `PATHEXT` and pnpm's `NODE_PATH`. `NODE_PATH` is not carried over; node resolves a package's own dependencies from the script's folder.
- Any other `.cmd` or `.bat` still goes through `cmd.exe /c`, and only when the command interpreter would pass every word through unchanged. A word or the program path holding any of `& | < > ^ ( ) ! % "` or a control character is refused (`CommandLineRefused`, an `OSError`), quoted or not, and so is a program path with a space that holds `@` or is followed by a word with a space or an empty word. The refusal says to pass long or special text through standard input or a file.
- macOS and Linux are unchanged: the program starts through the person's login shell with `exec`.

`tests/test_agent_lookup_windows.py` covers this on any system with a made-up environment (`platform="win32"` and shims written into a temporary folder).

## Copying it into another Form app

1. Copy the file byte for byte from FormVis `main` into the app's own place for it (for example `backend/app/services/agent_lookup.py`). Do not reformat it or change its line endings.
2. Check the copy: `shasum -a 256 <path>` (or `certutil -hashfile <path> SHA256` on Windows) must print the SHA-256 above, and `grep '^VERSION' <path>` must print `VERSION = "1.2.0"`.
3. Add the version and hash to the app's own record (`LOOKUP_HASHES` or its equivalent), keeping the earlier lines.
4. Remove any wrapper the app kept around `start_argv` for the Windows command interpreter; 1.1.0 and later do that work. Code that caught the app's own refusal should catch `agent_lookup.CommandLineRefused` (or `OSError`).
5. Run the app's tests.

A change to the file is a new version: change it here first, raise `VERSION`, record the new hash in `setup/agents.py` and update this page, then copy it out.
