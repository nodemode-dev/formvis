# formvis

formvis is a layered image editor for the web and the desktop, built in the NodeMode design system. It saves its own `.fvd` projects (older `.fmv` and `.formvis` projects still open) and opens NodeMode canvasor projects. It runs in a browser, inside NodeMode as a full-screen portal app, as a Tauri desktop app, and as an Android app that is still in testing. Outside agents drive it over MCP and from a command line through the same command catalogue the menus use.

**Current version:** v2.18.2 · **Stack:** TypeScript and Vite (window), Python and FastAPI (engine), Rust (Tauri 2 shell and the wgpu renderer), Kotlin with Chaquopy (Android shell) · **Platforms:** macOS, Windows, Linux, web (browser), Android (in testing)

## Status at a glance

| Area | State |
| --- | --- |
| Editor, engine and the `.fvd` project format | Stable, released |
| Desktop apps for macOS, Windows and Linux | Stable, built and released by formcompiler; the download index lists v2.16.0 as the newest published build |
| Agents over MCP, the command line, Agent Connect | Stable, released |
| Local models (Krea 2 Turbo, FLUX.2 klein, LaMa, Real-ESRGAN and the rest) | Working; each downloads on request and needs a capable computer |
| Android (Android 14 or later, arm64) | **In testing.** formcompiler's experimental Android job builds the APK for each release and it is in the download index, but it has not been checked on a physical device. Several features say "Not available on Android" ([[Android]]) |
| Linux arm64 | Built and published, but marked optional in formcompiler, so a failed arm64 build does not stop a release |
| Linux riscv64 | **Experimental** formcompiler extra: a browser bundle and a tarball, not a desktop app |
| Windows arm64, Windows x86 | **Not built** |
| Cascade and Tile window arrangements | **Not built** |

The README's Status note, `CHANGELOG.md` and `./formvis counts --commands` (how many commands the catalogue holds) give the detail.

## Where to go

| Page | What it covers |
| --- | --- |
| [[User-Manual]] | The user manual: what every menu, panel and tool does, step by step, for people using formvis |
| [[Getting-Started]] | Install, boot, every dispatcher command, ports, the desktop download and the Android APK |
| [[Architecture]] | How the window, the engine, the shells, the MCP server and the skills fit together |
| [[Engine]] | The document engine in `frontend/src/engine/` |
| [[Formvector]] | The shared vector library behind vector artwork layers: the pin, installing it, moving the pin |
| [[Tools]] | The tool registry and the tool modules |
| [[Brushes]] | Strokes, dynamics, `.abr` brushes, pen pressure |
| [[Colour]] | Modes, depth, profiles, LittleCMS, Color Settings, DPX |
| [[Terminal]] | The terminal dock (bottom or right): shells, Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity and Ollama tabs, the Chat tab, and the question an outside agent's request raises |
| [[Agents-and-MCP]] | MCP tools and transports, connecting each client, the command catalogue and CLI, Agent Connect, the skills |
| [[Extensions]] | formvis as a host of the Form Extension Contract |
| [[UI-Shell]] | Stage, panels, menus, dialogs, themes, the zero-flash rules |
| [[Languages]] | The 30 interface languages: the tables, `t()`, the page translator, adding a string |
| [[Engine-Service]] | The FastAPI engine in `backend/` |
| [[Project-Format]] | The project manifest (`.fvd`), field by field |
| [[Desktop]] | The Tauri shell, the frozen sidecar, release builds |
| [[Android]] | The Android shell, how the APK is built, what works and what does not |
| [[NodeMode-Embedding]] | Portal protocol, theme bridge, send to canvas |
| [[Keyboard-Shortcuts]] | Every shortcut |
| [[Development-Workflow]] | Conventions, the CI checks, branches and pull requests |
| [[Verification]] | The throttled browser procedure every UI change passes |
| [[Releasing]] | formcompiler, the version sites, signing and updater secrets, cutting a release |
| [[Troubleshooting]] | Known failure modes and their fixes |

## Editing this wiki

The source of truth is `.docs/wiki/` in this repository. Edit pages there on a `docs/*` branch and merge them through a pull request like any other change. The `wiki` workflow (`.github/workflows/wiki.yml`) publishes the folder to the GitHub wiki on every push to main that touches `.docs/wiki/`, and can be run by hand. Direct edits in the GitHub wiki UI are overwritten at the next publish, so keep changes in the repository. The GitHub wiki must have one page created by hand once before the first publish; until then the workflow stops and says so.

Changing a subsystem's contract means updating its page in the same pull request.

Formatting rules for every page: no emoji anywhere, no em dash (use an interpunct `·`, a comma, a colon or parentheses), versions written `v1.2.3` with dots, times in US Eastern.
