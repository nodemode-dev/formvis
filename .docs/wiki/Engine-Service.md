# Engine Service

The Python engine does what a browser cannot: decode HEIC and TIFF, keep the project library on disk, import packages, remove backgrounds, and write exports for the desktop app. It binds to loopback only.

| Source path | What lives there |
| --- | --- |
| `backend/app/main.py` | App assembly, CORS, the static mount for the built frontend |
| `backend/app/core/config.py` | Ports, limits, data folders, `.env` loading |
| `backend/app/routers/system.py` | `/api/health`, `/api/version`, `/api/capabilities` |
| `backend/app/routers/io.py` | `/api/io/decode`, `/api/io/export` |
| `backend/app/routers/projects.py` | Library list, save, package, open, delete, import, session assets |
| `backend/app/routers/recovery.py` | `/api/recovery`: recovery copies as project files in the data folder's `Recovery`, for a launch away from the window's own port ([Desktop](Desktop)); every route needs the window key |
| `backend/app/routers/ops.py` | `/api/ops/remove-background`: returns the engine's raw subject mask; since 0.9.0 the frontend's Remove Background panel refines it (`frontend/src/engine/matte.ts`) and lays it down as a layer mask |
| `backend/app/routers/form_link.py`, `services/form_link.py` | `/api/link`, for the window alone (reads too): formlink's own routes (`GET /apps`, `POST /send`, `POST /back`, `GET /inbox`, `POST /inbox/{id}/take`, `GET /inbox/{id}/files/{index}`, `POST /inbox/{id}/release`, `DELETE /inbox/{id}`), plus `GET /status` and `POST /apps/{app}/open`, which starts an app from FormPortal's own record. The package is installed by `setup/formlink.py` from `backend/formlink.json`; without it only `/status` and `/apps/{app}/open` answer and the window has no Send To |
| `services/drawing.py`, `services/vectorimport.py` | `POST /api/io/drawing` (a .cdr or .cmx as SVG pages; 424 when the drawing reader is not installed) and `POST /api/io/drawing/install` |
| `backend/app/routers/comfy_bridge.py`, `services/formbridge.py` | `/api/comfyui/bridge` (not mounted with `--no-comfy`): `GET /handshake`, `/workflows` (each with `ready`), `/workflows/{id}/readiness`, `/job/{job_id}` (job and latest preview), `/file?file_id=`; `POST /run` (multipart, media slots as files; a video slot with several files is a frame sequence, a keyframes slot takes the frame numbers in the slots JSON plus one file each, multiples of 8 only; uploads and downloads stream from disk), `/cancel/{job_id}`. Each takes `target`, the ComfyUI address; reads need the window key like the other ComfyUI reads. The client speaks FormBridge contract 1 to the pack in ComfyUI (headers `X-FormBridge-Contract` and `X-FormBridge-Client`), follows ComfyUI's websocket for progress and previews with polling as the fallback, caches result files in `<data>/formbridge`, and turns failures into `{detail: {message, code}}` with code `not_installed`, `not_ready`, `comfyui_too_old` or `unreachable` |
| `backend/app/services/project_format.py` | Manifest validation, zip and folder reading, zip writing |
| `backend/app/services/background.py` | rembg (ML) and OpenCV GrabCut (lightweight) |
| `backend/app/services/imaging.py`, `sessions.py` | Decoding w/ Pillow and pillow-heif, opened-project sessions |
| `backend/formvis_engine.py` | Frozen sidecar entry, `--selfcheck` |

## Contract

- Validate every manifest against the limits before touching disk; reject what this build cannot read with a clear message.
- Write library files atomically (temporary file, then replace).
- Accept only safe asset names; never build paths from request text without validation.
- Never ship `pillow-heif`'s PyPI wheel (it links GPL x265): the frozen sidecar carries the decode-only build that `setup/heif_decode.py` makes, and `setup/freeze_backend` fails if x265 or x264 reaches it.
