# Architecture

formvis is two programs that always run together: the **window**, a vanilla TypeScript and Vite application that owns the open documents and draws them, and the **engine**, a Python FastAPI service on this computer that does what a browser cannot do alone (decoding, color management through LittleCMS, PSD, the local models, video through FFmpeg, the library, the MCP server and the terminal). Shells wrap the pair for each platform: a Tauri 2 desktop shell, an Android shell, and NodeMode's portal when formvis is embedded. Everything an agent or a script does goes through the same command catalogue the menus use.

## Top-level folders

| Path | What lives there |
| --- | --- |
| `frontend/` | The window: `frontend/src/engine/` (the DOM-free document engine), `frontend/src/gpu/` (WebGPU, WebGL2 and CPU display), `frontend/src/ui/` (menus, panels, dialogs), `frontend/src/io/` (file formats and engine calls), `frontend/src/automation/` (the command catalogue and the agent bridge), `frontend/src/dock/` (the terminal dock), `frontend/src/formext/` (the extension host), `frontend/src/plugins/` (sandboxed plugins) |
| `backend/` | The engine: `backend/app/main.py`, `backend/app/routers/` (HTTP and MCP routes), `backend/app/services/` (imaging, color, formats, agents, terminal), `backend/app/core/` (window key, CLI key, local guard, the Android guard), `backend/app/localgen/` (local generation) |
| `native/` | Rust crates: `native/formvis-render/` (the wgpu renderer) and `native/formvis-kernels/` |
| `src-tauri/` | The Tauri 2 desktop shell: starts the frozen engine as a sidecar, owns the window, the title bar and the `mcp` and `agents install` arguments |
| `android/` | The Android shell (Kotlin, Chaquopy): a WebView over the same window, with the engine inside the app |
| `agents/` | `agents/manifest.json`, the generated summary of what formvis offers agents |
| `.claude/skills/` | The agent skills (`formvis-driving`, `formvis-colour-science`, `formvis-editing`, `formvis-harness`), mirrored to `.agents/skills/` |
| `setup/` | Every script behind `./formvis` and `formvis.bat`, plus `setup/build_android` and `setup/package_desktop.py` |
| `docs/` | `docs/MANUAL.md` (the user manual the Help window searches), `docs/EXTENSIONS.md`, `docs/LOCAL.md` and the README images |
| `e2e/` | The Playwright browser suite |
| `demo/`, `demos/` | Offline demos of the real window that open straight from a file, with no server |
| `packaging/` | Packaging recipes: `packaging/linux/` (desktop entry, metainfo, `formvis-launch`), `packaging/msix/` (the Microsoft Store package), and Flatpak, Homebrew, FreeBSD and web folders |

## How the parts fit

| Part | Role | Page |
| --- | --- | --- |
| Document engine | Layers, masks, history, compositing, every edit; no DOM | [[Engine]] |
| Tools and brushes | The tool registry and the brush engine | [[Tools]], [[Brushes]] |
| UI shell | Stage, panels, menus, dialogs, themes, the zero-flash rules | [[UI-Shell]] |
| Engine service | FastAPI routes and services | [[Engine-Service]] |
| Color | Modes, depths, profiles, LittleCMS | [[Colour]] |
| Projects | The `.fvd` format | [[Project-Format]] |
| Agents | MCP, the command catalogue, Agent Connect, the skills | [[Agents-and-MCP]] |
| Terminal dock | Shells and agent programs in tabs | [[Terminal]] |
| Extensions | The Form Extension Contract host | [[Extensions]] |
| Desktop shell | Tauri, the sidecar, packaging | [[Desktop]] |
| Android shell | Chaquopy, the WebView, ACTION_CREATE_DOCUMENT saves | [[Android]] |
| NodeMode | Portal embedding and send to canvas | [[NodeMode-Embedding]] |

## How an action flows

1. **A click.** A menu item, a key or the command palette names a command id. `frontend/src/ui/commands.ts` looks it up and runs it; the command changes the document through the document engine, which records one history step and redraws through `frontend/src/gpu/`.
2. **Work the browser cannot do.** When a command needs the engine (open a HEIC file, convert a profile, run a model), the window calls the engine's HTTP API under `/api` on 127.0.0.1:8190 (or the desktop app's own port) through `frontend/src/io/api.ts`, and applies the answer as an ordinary undoable step.
3. **An agent.** An MCP client calls a tool on `/mcp` (`backend/app/routers/mcp.py`). The engine checks Agent Connect and the Outside agents choice (Ask, Allowed, Blocked), queues the call, and the window's agent bridge (`frontend/src/automation/agent-bridge.ts`) picks it up, runs it through the same catalogue, and answers. The step lands in History like a click would.
4. **The command line.** `./formvis cli run <id>` (`setup/cli.py`) goes through the engine to the open window (or a headless one) the same way; `./formvis cli convert` and the offline commands use the engine alone.
5. **Who may change things.** Only the window holds the window key the engine makes at each start (`backend/app/core/window_key.py`); requests that change agent permissions, answer approvals or use the terminal are refused without it.

## Shells

- **Browser.** `./formvis boot` runs the Vite dev server on 5190 and the engine on 8190; `./formvis serve` serves the built window from the engine.
- **Desktop.** `src-tauri/` starts the engine frozen by PyInstaller (`setup/freeze_backend`) on a free port, reads the port from its first line, and opens the window there. On macOS the menus are in the system menu bar; on Windows and Linux formvis draws its own title bar.
- **Android.** `backend/formvis_android.py` starts the same engine inside the app through Chaquopy, and a WebView shows the built window (the `npm run build` output) from it. Saves go through Android's ACTION_CREATE_DOCUMENT. See [[Android]].
- **NodeMode.** Embedded as a portal app, formvis takes NodeMode's theme and sends results to its canvas. See [[NodeMode-Embedding]].

## Related

[[Getting-Started]] · [[Development-Workflow]] · [[Releasing]]
