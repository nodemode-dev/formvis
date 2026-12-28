# Development Workflow

How changes to formvis are made, checked and merged. The branch model, tags and the release flow are in `.docs/BRANCHING.md` and [[Releasing]]; this page covers the conventions and the checks.

## Conventions

- **HASHOUT logs.** The reasons behind the code live in the living logs, anchored by file and symbol: `frontend/HASHOUT_LOG.md`, `backend/HASHOUT_LOG.md`, `android/HASHOUT_LOG.md`, and the logs in `demo/`, `demos/retouch/` and `demos/design/`. Read the log before editing a file; a change whose reason is not obvious from the code adds an entry there.
- **No comments in code.** New code explains itself in the HASHOUT log, not inline (the Kotlin shell carries none beyond its bridge methods). Older TypeScript and Python files still carry comments; leave them unless the edit touches them.
- **Surgical edits.** Change one region at a time, by hand, against the file as it is now. No codemods, no scripted rewrites, no patches applied wholesale.
- **Versions with dots.** `v2.16.1`, everywhere: tags, the CHANGELOG, file names. The version sites are listed on [[Releasing]].
- **Commits.** Conventional Commits (`feat`, `fix`, `docs`, `chore`, `refactor`), with the version in the summary where there is one. nodemode-ai's own work is committed as `nodemode-ai <mackin@nodemode.ai>`. A contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email; nobody re-authors, re-signs, squashes or rebases another person's commits. The last commit of a release series is `chore(release): X.Y.Z`.
- **Text.** No emoji anywhere and no em dash in markdown; CI checks both.
- **Agent references.** After changing the MCP tools in `backend/app/routers/mcp.py` or the commands in the window, run `./formvis agents sync` so the skills' generated references and `agents/manifest.json` follow the code; the engine tests run `--check`.
- **UI changes** pass the throttled browser procedure on [[Verification]] before they are called done.

## Pull requests

Branch from main (`feat/<topic>`, `fix/<topic>`, `docs/<topic>`, `chore/<topic>`), keep the branch short-lived, and open a pull request into main. Pull requests merge with a merge commit through the owner's `fpush` or `formpr`, never squashed. Packaging and releases belong to formcompiler, not to this repository.

## What CI checks

`.github/workflows/ci.yml` runs on pushes to main and `compile_v*` branches and on every pull request. A newer push to a pull request cancels its older run; runs on main and `compile_v*` are never cancelled, because formcompiler releases a commit only when this workflow passed on that exact commit.

| Job | What it runs |
| --- | --- |
| `frontend` | `npm ci`, `npm audit --audit-level=low`, `npm test` (vitest), `npm run build` (type check and Vite build) |
| `lint` | `tsc --noEmit`, byte-compiles the engine, the setup scripts and the browser tests, parses every workflow file, and checks that `setup/release_notes.py` reads the newest CHANGELOG section |
| `backend` | Installs the engine, byte-compiles it, runs `backend/formvis_engine.py --selfcheck`, then boots it and probes it |
| `test` | `setup/collect_licenses.py --check` (licence texts cover what ships) and the engine's pytest suite, with no network; model tests skip |
| `window` | Builds the window and runs the window smoke tests in `frontend/tests/window` with Playwright |
| `scripts` | `bash -n` on every shell script, and the check for em dashes in tracked markdown and emoji in tracked text |

`.github/workflows/e2e.yml` runs the Playwright browser suite in `e2e/` in 12 shards. It runs only when started by hand (Actions, e2e, Run workflow): run it before a release and after changes to the UI, the engine or the suite.

`.github/workflows/wiki.yml` publishes `.docs/wiki/` to the GitHub wiki after a push to main that touches it.

## Local checks

| Command | What it does |
| --- | --- |
| `./formvis test` | vitest, pytest and the browser suite (`unit`, `backend` or `e2e` for one) |
| `./formvis counts --check` | Fails when the README's code sizes have drifted |
| `./formvis counts --commands --check` | Fails under 620 commands or while a command lacks its description |
| `./formvis agents sync --check` | Fails when a skill reference or the agent manifest is stale |
| `./formvis doctor` | The toolchain, the installs and the ports |
| `./formvis perf` | The budgeted performance scenarios (exit 1 over budget) |

## Related

[[Getting-Started]] · [[Verification]] · [[Releasing]] · [[Troubleshooting]]
