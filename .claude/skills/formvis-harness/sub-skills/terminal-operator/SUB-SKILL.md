---
name: terminal-operator
description: Terminals, pseudo-terminals, the Claude Code panel, Agent Connect and child processes in formvis. Use when changing the terminal dock (xterm in the window, PTYs in the engine), the Claude Code panel and its stream, the Agent Connect panel and its approvals, or code that already starts processes (the model runner's terminal echo, process waiting in processes.py, the contained EXR child, the Tauri sidecar spawn, or the engine auto-start of ./formvis mcp). Lists the real files and the rules a process feature must follow.
---

# terminal-operator

Since 1.67.4 formvis has a terminal dock (with Claude Code and Chat tabs since 1.90.8, as in formlit) and (1.67.5) Agent Connect. The dock is the family's shared module, at 2.0.1 (`frontend/src/dock/MANIFEST.json`; `CONTRACT.md` beside it is what an engine must provide). The engine owns every process; the window only draws and sends keys. This skill records where each piece lives and the rules process code must follow.

## What exists

| Where | What it does |
| --- | --- |
| `backend/app/services/terminal.py`, `routers/terminal.py` | PTY sessions (`ptyprocess`, `pywinpty` on Windows) with a 256 KiB scrollback, resize, restart and close under `/api/terminal`; output on a WebSocket at `/api/terminal/{sid}/stream`. Every route and socket passes `origin_ok` (loopback Host, known Origin) |
| `backend/app/services/claude_code.py`, `routers/claude_code.py` | Finds `claude` (`FORMVIS_CLAUDE_BIN`, PATH), starts it in stream-JSON with the in-app MCP configuration (the request's own port, the per-run token in its environment, `--strict-mcp-config`), streams its messages on `/api/agent/claude/stream`, answers Ask-mode permissions, mirrors bash calls into a read-only terminal tab |
| `backend/app/routers/agents.py` | Agent Connect: master switch, a policy per agent, approvals, the activity feed and Stop under `/api/agents`, with a WebSocket at `/api/agents/stream` |
| `frontend/src/dock/dock.ts`, `dock/dock.css`, `styles/terminal.css` | The family's shared dock module (never edited in formvis alone; `dock/MANIFEST.json` holds each file's SHA-256 and `agents sync --check` fails on a mismatch): a tab per PTY (shell, Claude Code, and Codex, Cursor, Antigravity or Grok when the engine finds them, each with its own mark; Chat with `agentChat`), the head buttons, a More agents menu (also Outside agents and Show me around), a side switch between the bottom band and a right column, the ask bar at the foot, and a status note in the stage when a tab cannot start; xterm with the fit addon lives in `dock/terminal.ts` alone and loads with the first terminal; `dock/keys.ts` keeps keys typed in the dock from reaching the app's shortcuts (the adapter's `passKey` and `isDockChord` name the exceptions); `dock/consent.ts` is the outside-agent question (a native modal dialog) and `dock/tour.ts` the first-run guide; the dock is constructed in `app.ts` and then mounted (`dock.mount`); open state, side, height and width under `formvis.agentDock` and on `documentElement` attributes set by a boot script in `index.html` before first paint; xterm's own scrollbar elements hidden |
| `frontend/src/dock/chat.ts`, `frontend/src/dock-adapter.ts` | The Chat tab: Claude Code in stream-JSON mode over `/api/agent/claude/*`, messages, tool chips, Allow and Deny cards, and Continue in Claude Code (a Claude Code tab that resumes the chat's session); formvis's adapter: routes, host classes, `t()`, theme signal, mount point |
| `frontend/src/ui/panels/agent-connect.ts` | The Agent Connect panel, built once and patched in place |
| `backend/app/localgen/local_runner.py` | `run(...)` and `_run(...)` start a local model as a subprocess, pump its output through `_pump` and a queue, enforce time limits and cancellation, and end it with `_end`. `_Terminal` echoes the model's own output (a tqdm bar) into the terminal the engine was started from, sized with `COLUMNS` and `LINES`; it is a mirror to a console, not an interactive terminal |
| `backend/app/localgen/processes.py` | `communicate(process, data, timeout, cancelled)` waits for a process in 0.25 second steps so a cancel or a timeout can stop it |
| `backend/app/services/contained.py` | Runs OpenEXR decode and encode in a child interpreter (`multiprocessing`) with `TIMEOUT_S` 60 so a crash or hang cannot take the engine down; `OPENCV_IO_ENABLE_OPENEXR` is turned on only in the child |
| `src-tauri/src/main.rs` | Spawns the frozen `formvis-engine` sidecar with `FORMVIS_PORT=0`, reads its port from stdout (`CommandEvent::Stdout`), kills it on exit |
| `setup/mcp_stdio.py` | `start_engine()` starts `./formvis serve` or `./formvis boot` detached (`start_new_session=True`, stdin from `/dev/null`, output to `formvis-engine.log` in the temporary folder) when `./formvis mcp` finds no engine; `FORMVIS_MCP_AUTOSTART=0` turns it off |
| `src-tauri/src/packaged.rs`, `backend/formvis_engine.py` | The desktop binary's first argument `mcp` (or `agents install`) runs the frozen engine's mode of the same name (`setup/mcp_stdio.py` and `setup/agents.py` ride in the freeze as data); the engine keeps its real port in `engine.port` beside its lock, and a missing engine is started by running `FORMVIS_LAUNCHER` (the AppImage or the app bundle's binary, which the shell passes to the sidecar) |
| `src-tauri/capabilities/default.json` | Grants only `core:default`; the app uses no shell or process permissions from the page |

Agents already reach formvis the other way round: Claude Code, Codex and Cursor start `./formvis mcp` themselves and call tools (see `agent-bridge`). That path needs no terminal inside formvis.

## Rules for terminal and process code

Constraints that bind every change to the above:

1. Where it runs: process control belongs to the engine service (Python) or the Tauri shell (Rust), never to page code. The page may only talk to the engine over `/api` through `frontend/src/io/api.ts`.
2. Security: the engine binds loopback only and checks the Origin header on `/mcp`; a PTY endpoint is remote code execution, so it needs the same loopback and Origin checks and the window key (`backend/app/core/window_key.py`): every POST, PUT and DELETE outside `window_key.OPEN` is refused with 403 "Only the formvis window can do this" unless it carries `X-Formvis-Window-Key`, and a socket calls `window_key.socket_admitted` before anything else. A new route that changes agent access, answers an approval or reaches a process must stay behind that key; never add it to `OPEN`. Tests that play the window use the key the test client sends. In the desktop app, adding Tauri shell or process permissions needs a capability review in `src-tauri/capabilities/`.
3. Lifecycle: every child is killed when the window closes, the engine exits or the person turns the setting off; follow `processes.communicate` and `_end` for timeouts and cancellation. Never leave orphans.
4. Windows: the repo ships `.bat` twins for every script; a PTY layer must name how it works on Windows (ConPTY) or say it does not.
5. Frontend: any new panel obeys the zero-DOM-flash law and the z-index scale (see `ui-builder`); terminal output is appended to an existing node, never rebuilt. Register the panel with `registerPanel` in `frontend/src/ui/dock.ts` and add a Window menu command (see `command-author`).
6. Dependencies: no GPL code in the frozen engine (see `references/desktop-and-embedding.md`); check any PTY library's licence before adding it to `backend/requirements.txt`.
7. Agents: a Claude Code tab (`POST /api/terminal/claude`) and the Chat tab (`POST /api/agent/claude/start`, which keeps its own Allow and Deny cards) get formvis's MCP through its own configuration carrying the per-run in-app token in its environment (`FORMVIS_INAPP_TOKEN`, header `x-formvis-inapp`), so its calls count as the window's own, as in formlit; the Agent Connect switch, deny policy and risky-step approval still apply, and so does Blocked: `agents.admit` checks it first, so with Outside agents set to Blocked the engine refuses outside agents and the tool calls of formvis's own Claude Code tabs and Chat, with or without a window and after a restart, while a plain shell tab still opens. Outside agents keep the consent flow (`outsideAgents` in `frontend/src/dock-adapter.ts`, the dialog in `dock/consent.ts`): an answer goes to `POST /api/mcp/bridge/result` for the one request shown; Allow once runs that call only; Always allow stores `allow` as that client's policy (`POST /api/agents/policy`), and the client name is the agent's own claim, so never treat it as proof of who is calling; a Deny holds that agent for ten minutes; a question whose caller hung up or timed out leaves `GET /api/mcp/bridge/questions`, which the window reads every two seconds while a question is open, and the dialog closes unanswered. Nothing auto-approves an outside agent's consent prompt, and the terminal and Claude commands stay window-only.
8. Record the change in `frontend/HASHOUT_LOG.md` and `backend/HASHOUT_LOG.md`, and update this skill's table with any new file. `formvis-driving` gets a `terminal` entry only if an MCP tool is added for it.

## Do not

- Do not shell out from a request handler with `shell=True` or an unvalidated string.
- Do not copy a terminal emulator from another project without checking its licence.
- Do not mistake `_Terminal` in `local_runner.py` for the dock: it only mirrors a model's output to the console the engine started from.
- Do not auto-approve an agent's permission request on the person's behalf.
