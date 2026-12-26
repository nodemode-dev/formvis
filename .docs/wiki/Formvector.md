# formvector

formvector is the vector library formvis shares with formpath and the other form apps: the document engine, the drawing tools and the editor a [vector artwork layer](Manual-Type-and-Shapes) opens in. Its source lives in formai-binaries (`formvector/`), and each release publishes `formvector-<version>.tar` (uncompressed, so its hash does not depend on a zlib) and `SHA256SUMS` on the tag `formvector-<version>`. formvis does not keep a copy in git. It pins one archive by hash and builds it with the window.

| File | What it does |
| --- | --- |
| `frontend/formvector.json` | The pin: `version`, `asset` (`formvector-<version>.tar`), `sha256`, and the record's other fields copied from formai-binaries |
| `setup/formvector.py` | Fetches the pinned archive, checks its sha256, unpacks it into `frontend/vendor/formvector/` |
| `setup/formvector_update.py` | Finds a newer release, verifies it and moves the pin |
| `frontend/vendor/formvector/` | The unpacked library, gitignored, with a `.formvector-sha256` stamp |
| `frontend/vite.config.ts`, `frontend/tsconfig.json`, `demo/tsconfig.json` | Resolve `@formai/vector` and `@formai/vector/<path>` into the vendor folder |
| `frontend/package.json` | `predev`, `prebuild`, `pretypecheck`, `pretest`, `predemo` and `predemos` run the script |
| `licenses/formvector/` | The archive's licence and third-party notices, which ship with the app |

## Where formvis uses it

Only `frontend/src/vector/library.ts` imports the library, and `frontend/src/ui/vector-art.ts` reaches that file with one dynamic import, so the library is a chunk of its own that loads the first time artwork is edited, converted, placed from a FormPath project, or shown larger than its pixels. Nothing at start-up imports it; keep it that way. `frontend/src/engine/vector-art.ts` holds what the document engine knows about artwork and imports nothing from the library. The demo pages put `demo/src/shim/vector-library.ts` in its place.

The layer itself is a smart object that carries the library's document (`smart.art`) and the same artwork as SVG (`smart.original`); [[Project-Format]] has the fields.

## How it installs

`npm run build`, `npm run dev`, `npm test`, `npm run typecheck` and the demo builds run `setup/formvector.py` first, so a fresh clone needs nothing extra. CI runs it as a step in the frontend, lint and window jobs, the browser tests do too, and the Dockerfile runs it before its build.

The script:

1. Reads the pin. A copy already unpacked from the same sha256 is left as it is and nothing is fetched.
2. Fetches `https://github.com/nodemode-dev/formai-binaries/releases/download/formvector-<version>/formvector-<version>.tar`, or reads the file `FORMVECTOR_ARCHIVE` names.
3. Checks the archive's sha256 against the pin. If they differ it says so, installs nothing and exits 1.
4. Unpacks the archive's one top folder, `formvector-<version>/`, into `frontend/vendor/formvector/`, replacing what was there.

`python3 setup/formvector.py --check` fetches nothing and exits 1 unless the unpacked copy matches the pin.

## Updating the pin

The window never downloads formvector: the build fetches the pinned archive and Vite compiles it into the app, so an installed formvis has the library it was tested with and works offline. The pin moves only when someone moves it; `python3 setup/formvector_update.py` prints whether there is a newer one.

**From the Actions tab:** run the `formvector update` workflow. It has no schedule and never opens an issue. When formai-binaries has a newer release, `setup/formvector_update.py --apply` goes on only when its archive, record and `SHA256SUMS` agree. It moves `frontend/formvector.json`, the version in `NOTICE.md` and the texts in `licenses/formvector`, runs the type check, build and unit tests with the new library, and pushes the branch `formvector/update-<version>` with the result and a link that opens the pull request in the run's summary.

**By hand:**

1. In formai-binaries, the release must be published: the tag `formvector-<version>` with its archive, record and `SHA256SUMS`.
2. Run `python3 setup/formvector_update.py --apply`, or copy the record into `frontend/formvector.json`, run `python3 setup/formvector.py`, change the formvector row's version in `NOTICE.md` and copy the archive's `LICENSE` and `THIRD-PARTY-NOTICES.txt` into `licenses/formvector`. `setup/collect_licenses.py --check` fails until those texts match the pin.
3. Run `npm run build` and `npm test`, and open a vector artwork layer in the window.
4. Commit the pin with the code changes it needs, in one commit.

## Before a release is tagged

To build against a formvector that is not published yet, pack it in a formai-binaries clone and point the script at the archive:

```bash
python3 formvector/pack.py                       # in formai-binaries; prints the archive path and its sha256
FORMVECTOR_ARCHIVE=/path/to/formvector-<version>.tar python3 setup/formvector.py
```

The pin must already hold that archive's sha256, so put it in `frontend/formvector.json` first. CI fetches from the release, so CI fails until the tag is published with exactly that archive. A published tag is never replaced; a changed library is a new version.

## Troubleshooting

- **`... is not published (404)`**: the tag is not on formai-binaries yet. Publish it, or use `FORMVECTOR_ARCHIVE` as above.
- **`sha256 mismatch`**: the archive is not the pinned one. Nothing was installed. Use the archive the release published, or fix the pin from the release's `SHA256SUMS`.
- **`Cannot find module '@formai/vector'`** in tsc or Vite: the vendor folder is missing. Run `python3 setup/formvector.py`.
