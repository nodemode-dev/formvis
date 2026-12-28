# Agents and MCP

Outside agents (Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity and any MCP client) edit what is open in the window through three layers that share one set of rules: the MCP tools, the command catalogue and Agent Connect. `agents/manifest.json` is the generated summary of what formvis offers agents: 146 MCP tools (39 read-only, 13 that wait for approval), two transports (stdio and HTTP), the four skills, the terminal dock and the extension host.

## Transports

| Transport | How it starts | Who uses it |
| --- | --- | --- |
| HTTP | The engine serves `/mcp` on 127.0.0.1:8190 (or the desktop app's own port); `/mcp` checks the Origin header and answers this computer only | The window's own Chat tab, the dock's program tabs, and any client given the address |
| stdio | `./formvis mcp` (`setup/mcp_stdio.py`) from a checkout, or the installed program with `mcp` as its first argument (`formvis mcp`, `./formvis.AppImage mcp`); it starts the engine and a window when none is running | Claude Code, Codex, Cursor, Antigravity and Grok Build after `./formvis agents install` |

`run mcp` is the command every Form app takes (`./formvis run mcp`, or `formvis run mcp` for the installed program); `mcp` alone keeps working. It lists its tools with no window open, opens formvis at the first tool call that needs it, and `run mcp --check` prints the version and the number of tools as one JSON line.

`./formvis mcp` takes `--headless` (a window with no screen), `--root DIR` (file tools confined to DIR, repeatable), `--read-root DIR` (read but not write) and `--attach` (never start the engine). The server declares `tools.listChanged` and sends the MCP tools list_changed notification when the engine's tool count changes.

## Connecting each client

| Client | Inside this repository | From any folder |
| --- | --- | --- |
| Claude Code | `.mcp.json` (stdio, `./formvis mcp`) | `./formvis agents install claude` runs `claude mcp add --scope user formvis` |
| Codex | `.codex/config.toml` (trusted projects only) | `./formvis agents install codex` writes `[mcp_servers.formvis]` to `~/.codex/config.toml` (`$CODEX_HOME` when set) |
| Cursor | `.cursor/mcp.json` (the 31 core tools, `FORMVIS_MCP_TOOLS=core`) | `./formvis agents install cursor` writes `~/.cursor/mcp.json` and copies the skills to `~/.agents/skills` |
| Grok Build | `.mcp.json`, which Grok Build reads too | `./formvis agents install grok` writes `[mcp_servers.formvis]` to `~/.grok/config.toml` (`$GROK_HOME/config.toml` when set) and the skills to `~/.agents/skills` |
| Antigravity | not wired in the repository | `./formvis agents install antigravity` writes the MCP server only, to `~/.gemini/config/mcp_config.json` |
| OpenCode | not wired in the repository and not set up by `agents install` | A dock tab: the OpenCode tab starts in a folder of formvis's own whose opencode.json holds that tab's entry, removed when the tab closes |

`./formvis agents install` with no names sets up the five clients it knows (claude, codex, cursor, antigravity, grok); `--dry-run` prints what it would change. The installed desktop app has the same `agents install` argument, and Window > Agent Connect shows the line to paste. Grok Build needs a SuperGrok or X Premium+ plan to sign in.

## The dock

The terminal dock (`frontend/src/dock/`, adapted to formvis by `frontend/src/dock-adapter.ts`, served by `backend/app/routers/terminal.py`) sits at the bottom of the window or in a right column. Its tabs are Chat, plain shells, Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity and Ollama (each only when the program is on this computer, with an Install button when it is not), a Providers tab, and a read-only tab of Claude's shell commands. An Ollama tab has no formvis tools. On Android the dock offers no desktop program; it offers a Termux Agents tab instead ([[Android]]). The [[Terminal]] page covers the dock in depth.

| Source path | What lives there |
| --- | --- |
| `backend/app/routers/mcp.py` | The MCP server (`/mcp`): 146 tools (135 in `TOOLS` and 11 from `mcp_pack.py`; `link_apps` lists the other Form apps and waiting work with no window, `link_send` and `link_open` ask first; `comfy_bridge_status` and `comfy_bridge_workflows` read the FormBridge pack in ComfyUI with no window, `comfy_bridge_run` asks first and runs the `bridge-run` command through the window), each description ending in a "Use when" line; `/mcp?tools=core` lists the 31 most used for clients that cap tools |
| `frontend/src/automation/agent-bridge.ts` | The window side: polls the engine for tool calls, runs them through the engine and the catalogue, answers |
| `frontend/src/automation/catalogue.ts`, `command-meta.ts` | The command catalogue: every registered command, `tool.select.*`, `tool.options.*` and seven exact actions (`paint.stroke`, `select.rect`, `select.ellipse`, `select.lasso`, `layer.set`, `adjust.apply`, `filter.apply`); the words for each id live in `command-meta.ts` |
| `backend/app/routers/commands.py` | `POST /api/commands/catalogue` (the window mirrors its catalogue to `commands-catalogue.json` in the data folder), `GET /api/commands`, `GET /api/commands/{id}`, `POST /api/commands/{id}` |
| `setup/cli.py`, `setup/cli_offline.py` | `./formvis cli list|describe|run`: the same catalogue from a shell; a risky command needs `--yes`. `droplet FILE.fvdrop pictures` runs a saved droplet; `serve` is the JSON-lines session (see the manual); `stack`, `contact`, `fit`, `photomerge` and `hdr` need no window |
| `backend/app/services/agents.py`, `routers/agents.py` | Agent Connect: master switch, a policy per client (allow, ask, deny), sessions, approvals that time out after 120 seconds, an activity log of 200 entries, and a WebSocket at `/api/agents/stream` |
| `frontend/src/ui/panels/agent-connect.ts` | The panel: master switch, a row per agent with its policy, approval sheet, activity feed, Follow Agent, Stop |
| `setup/agents.py` | `./formvis agents install` sets up the five clients (Claude Code, Codex, Cursor, Antigravity, and Grok in `~/.grok/config.toml`) with every skill; `sync` regenerates the references that follow the code, mirrors `.claude/skills` to `.agents/skills`, and writes `agents/manifest.json` (what the app offers agents: every MCP tool, which are read-only, which wait for approval, the skills and their sub-skills, the dock, the extension host), the file the family's shared spec is built from; `sync --check` fails on drift, on a manifest that is not what it would write, and on a skill file over the upload gates |

## Skills

- `formvis-harness` for changing formvis's code, with a sub-skill per subsystem.
- `formvis-driving` for editing pictures through the MCP tools, with a sub-skill per action family.
- `formvis-colour-science` for profile, intent, CMYK and Lab questions.
- `formvis-editing` is a pointer to `formvis-driving` and holds the generated tool reference.

Generated by `./formvis agents sync` and never edited by hand: `formvis-editing/references/tools.md`, `formvis-driving/references/commands.md`, `formvis-harness/references/command-map.md` and `tool-map.md`. The commands references need the window to have run once, because the catalogue is built there.

## Rules

- Every agent step is an undoable step in the window; a list of commands is one step.
- Under Ask, a step that writes a file or that undo cannot reverse waits for the person.
- Whether outside agents may edit at all is the Outside agents choice (Preferences > Plugins): Ask, Allowed or Blocked. On Ask, a request opens the dock module's dialog with Deny, Allow once and Always allow; an answer covers only the request shown, Always allow is kept for that one agent name (the agent's own claim), and Blocked is held by the engine and refuses every agent at once. The [Terminal](Terminal) page has the details.
- Only this computer can connect; `/mcp` checks the Origin header.
- Only the formvis window can change what agents may do, answer a question or an approval, or use the terminal dock. The engine makes a window key at each start (`backend/app/core/window_key.py`); every POST, PUT and DELETE except `/mcp`, `/api/window/key` and the two merge routes needs it in `X-Formvis-Window-Key` and is refused with 403 "Only the formvis window can do this" without it, and the terminal, Claude Code and agent sockets must send it as their first message. Run from source, the first page to ask gets the key; the desktop app hands it to its own window.
- The saved choice (`agents.json` in the data folder) is sealed. Changed outside formvis, it reads as Ask again, and Agent Connect and Preferences say so once.
- formvis's own command line (`./formvis cli`, `./formvis headless`, `./formvis mcp`) goes in through `/mcp` as an outside agent and is asked about like any other, with one exception: `./formvis cli` sends the key the engine writes to `cli.key` in its data folder on each start (`backend/app/core/cli_key.py`, readable by this user only, removed on stop), and a request with that key is not asked about `convert_file` (the command line names the files and `--overwrite`) or `run_command` (a command undo cannot reverse needs `--yes`). The `X-Formvis-Client` header only names the caller and skips nothing. A script that used to change the agent setting through the engine must now have the person set Outside agents to Allowed in the window (Preferences > Plugins) first.
- After changing the tools in `mcp.py` or the commands in the window, run `./formvis agents sync` (with `backend/venv/bin` first on the path); the engine tests run `--check`.
