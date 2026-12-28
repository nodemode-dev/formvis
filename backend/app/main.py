import asyncio
import logging
import mimetypes
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.datastructures import MutableHeaders

from app import ffmpeg_fetch
from app.core import cli_key, config, runtime
from app.core.local_guard import LocalGuard
from app.core import window_key
from app.routers import fal as _fal_router
from app.routers import comfyui, generative, io, large, llm, mcp, ops, plugins, projects, system, nodemode, colour
from app.services import claude_code as _claude_service, form_link as _link_service, sessions, terminal as _terminal_service

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
ffmpeg_fetch.start()


def _seal_plain_keys() -> None:
    """Every key status check once at start: a key an earlier version kept in plain text in a settings file is sealed
    (services/secrets.py) and the plain copy deleted. None of these asks the password store."""
    from app.localgen import model_manager
    from app.services import comfyui_auth, generative as generative_service, llm as llm_service

    for check in (llm_service.status, generative_service.status, model_manager.get_token, comfyui_auth.status):
        try:
            check()
        except Exception:
            logging.getLogger("formvis.secrets").exception("sealing a plain-text key at start failed")


@asynccontextmanager
async def lifespan(_: FastAPI):
    data = config.data_dir()
    runtime.start_logging(data)
    runtime.allow_open_files()
    cli_key.issue(data)
    _seal_plain_keys()   # before serving, so no request sees a plain key and keyring settles its choice once, here
    asyncio.get_running_loop().run_in_executor(None, sessions.prune)
    _terminal_service.bind(asyncio.get_running_loop())
    yield
    _link_service.gone()
    cli_key.revoke()
    _claude_service.stop(quiet=True)
    _terminal_service.close_all()
    runtime.stop_logging()
    runtime.release(data)


app = FastAPI(title=config.APP_NAME, version=config.VERSION, lifespan=lifespan)
app.add_middleware(window_key.WindowKeyGuard)
app.add_middleware(CORSMiddleware, allow_origins=config.cors_origins(), allow_methods=["*"], allow_headers=["*"])
app.add_middleware(LocalGuard, origins=config.window_origins())


PLUGIN_WORKER_CSP = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'; frame-src 'none'; img-src 'none'; style-src 'none'"


def is_plugin_worker(path: str) -> bool:
    """The built script of the sealed folder-plugin worker. A policy on a worker's own script governs everything it loads,
    so the plugin module (a blob) is the only script it may import and import() of any address sends no request."""
    name = path.rsplit("/", 1)[-1]
    return not path.startswith("/api") and name.startswith("plugin-worker") and name.endswith(".js")


class IsolateWindow:
    """The window served by the engine is cross-origin isolated (SharedArrayBuffer, precise timers): COOP same-origin and
    COEP credentialless, which still lets pictures and fonts from other sites load. FORMVIS_ISOLATED=0 turns it off.
    Plain ASGI so a handler can still see its caller hang up (request.is_disconnected)."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.inner(scope, receive, send)
            return
        path = scope["path"]
        worker = is_plugin_worker(path)
        isolate = os.environ.get("FORMVIS_ISOLATED", "1") != "0" and not path.startswith("/api")

        async def with_headers(message):
            if message["type"] == "http.response.start" and (worker or isolate):
                headers = MutableHeaders(scope=message)
                if worker:
                    headers["Content-Security-Policy"] = PLUGIN_WORKER_CSP
                if isolate:
                    headers["Cross-Origin-Opener-Policy"] = "same-origin"
                    headers["Cross-Origin-Embedder-Policy"] = "credentialless"
            await send(message)

        await self.inner(scope, receive, with_headers)


app.add_middleware(IsolateWindow)


app.include_router(system.router, prefix="/api")
app.include_router(window_key.router)
app.include_router(io.router, prefix="/api/io")
app.include_router(projects.router, prefix="/api/projects")
app.include_router(ops.router, prefix="/api/ops")
from app.routers import selection_models as _selection_models  # noqa: E402
app.include_router(_selection_models.router, prefix="/api")
app.include_router(colour.router, prefix="/api/color")   # colour management (1.53.5)
from app.routers import remove_find  # noqa: E402  (Remove's People and Distractions, 1.57.4)
app.include_router(remove_find.router)
from app.routers import merge  # noqa: E402  (Photomerge and Merge to HDR, 1.58.2)
app.include_router(merge.router)
from app.routers import video  # noqa: E402  (Video Frames to Layers and MP4 export, 1.58.9)
app.include_router(video.router)
from app.routers import undo  # noqa: E402  (the undo store, 1.60.8, DEV_PLAN 26.3)
app.include_router(undo.router)
undo.clear()   # nothing kept outlives the session that made it
from app.routers import bands  # noqa: E402  (pictures written a band at a time, 1.61.2, DEV_PLAN 26.4)
app.include_router(bands.router)
bands.clear()
app.include_router(generative.router, prefix="/api/generative")
app.include_router(_fal_router.router, prefix="/api/fal")
app.include_router(nodemode.router)   # Send to NodeMode, standalone (1.50.8); its prefix is its own
if runtime.switches()["noComfy"] is False:   # --no-comfy leaves Send to ComfyUI out
    app.include_router(comfyui.router)   # Send to ComfyUI (1.50.9); its prefix is its own
    from app.routers import comfy_bridge
    app.include_router(comfy_bridge.router)
app.include_router(llm.router)   # prompt improvement (1.51.5); its prefix is its own
app.include_router(mcp.router)   # the MCP server at /mcp and the window's bridge (1.52.1)
from app.routers import commands as _commands  # noqa: E402  (the command catalogue, DEV_PLAN 28.3)
app.include_router(_commands.router)
from app.routers import agents as _agents_router  # noqa: E402  (Window > Agent Connect, DEV_PLAN 28.4)
app.include_router(_agents_router.router)
app.include_router(plugins.router)   # plugins (1.52.6); its prefix is its own
from app.routers import extensions as _extensions  # noqa: E402  (Form Extension Contract API 1, 2.1.0)
app.include_router(_extensions.router)
from app.routers import form_link as _form_link  # noqa: E402  (File > Send To, the family's formlink)
app.include_router(_form_link.router)
app.include_router(large.router)   # pictures larger than formvis edits in one piece (1.52.7)
from app.routers import native as _native  # noqa: E402  (the native renderer's status, DEV_PLAN 28.6)
app.include_router(_native.router)
from app.routers import terminal as _terminal_router  # noqa: E402  (the window's terminals, DEV_PLAN 28.5)
app.include_router(_terminal_router.router)
from app.routers import claude_code as _claude_router  # noqa: E402  (Claude Code in the window, DEV_PLAN 28.5)
app.include_router(_claude_router.router)
app.include_router(_claude_router.window_router)
# Local image generation (1.52.9), from formcut's engine: jobs, model downloads, Krea 2, FLUX.2 [klein], LoRAs, checkpoints.
from app.localgen import checkpoints as _lg_checkpoints, generate as _lg_generate, jobs as _lg_jobs, klein as _lg_klein, krea2 as _lg_krea2, loras as _lg_loras, model_manager as _lg_models  # noqa: E402
from app.localgen import ai_upscale as _lg_upscale  # noqa: E402  (1.53.1)
from app.localgen import inpaint as _lg_inpaint  # noqa: E402  (1.53.2)
from app.localgen import depth as _lg_depth  # noqa: E402  (1.54.8)
from app.localgen import colorize as _lg_colorize  # noqa: E402  (1.54.9)
from app.localgen import style as _lg_style  # noqa: E402  (1.55.1)
from app.localgen import face as _lg_face  # noqa: E402  (1.56.7)
from app.localgen import sky as _lg_sky  # noqa: E402  (1.57.6)
from app.localgen import relight_split as _lg_relight  # noqa: E402  (1.75.0)
for _router in (_lg_jobs.router, _lg_models.router, _lg_krea2.router, _lg_klein.router, _lg_loras.router, _lg_checkpoints.router, _lg_generate.router, _lg_upscale.router, _lg_inpaint.router, _lg_depth.router, _lg_colorize.router, _lg_style.router, _lg_relight.router, _lg_face.router, _lg_sky.router):
    app.include_router(_router)

from app.core import window_origin as _window_origin  # noqa: E402  (the window's storage across launches, 2.11.2)
app.include_router(_window_origin.router)
from app.routers import recovery as _recovery  # noqa: E402
app.include_router(_recovery.router)

_dist = config.dist_dir()
if _dist is not None:
    if config.is_desktop():
        app.include_router(_window_origin.page_router(_dist))
    app.mount("/", StaticFiles(directory=str(_dist), html=True), name="frontend")
