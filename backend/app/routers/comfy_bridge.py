"""The FormBridge pack in the user's ComfyUI, reached through the engine: handshake, workflows with readiness, runs with
uploaded media slots, job status with the latest preview, result files, and cancel. Reads take the window key, as the
other ComfyUI reads do; writes are held by the window key middleware."""

import json
import shutil
import uuid

from fastapi import APIRouter, Form, HTTPException, Request
from fastapi.responses import FileResponse

from app.core import config, window_key
from app.services import formbridge

router = APIRouter(prefix="/api/comfyui/bridge", tags=["comfyui"])


def _fail(exc: formbridge.BridgeError) -> HTTPException:
    detail = {"message": str(exc), "code": exc.code}
    if exc.detail is not None:
        detail["detail"] = exc.detail
    return HTTPException(status_code=exc.status if 400 <= exc.status < 600 else 502, detail=detail)


@router.get("/handshake")
def handshake(target: str, request: Request) -> dict:
    window_key.require(request)
    formbridge.remember(target)
    try:
        return formbridge.handshake(target)
    except formbridge.BridgeError as exc:
        raise _fail(exc)


@router.get("/workflows")
def workflows(target: str, request: Request) -> dict:
    window_key.require(request)
    formbridge.remember(target)
    try:
        return formbridge.workflows(target)
    except formbridge.BridgeError as exc:
        raise _fail(exc)


@router.get("/workflows/{workflow}/readiness")
def readiness(workflow: str, target: str, request: Request) -> dict:
    window_key.require(request)
    formbridge.remember(target)
    try:
        return formbridge.readiness(target, workflow)
    except formbridge.BridgeError as exc:
        raise _fail(exc)


@router.post("/run")
async def run(request: Request, target: str = Form(...), workflow: str = Form(...), slots: str = Form("{}"),
              reuse: str = Form("true")) -> dict:
    formbridge.remember(target)
    try:
        values = json.loads(slots or "{}")
    except ValueError:
        values = None
    if not isinstance(values, dict):
        raise HTTPException(status_code=400, detail={"message": "The slot values are not a JSON object.", "code": "bad_request"})
    from starlette.concurrency import run_in_threadpool
    form = await request.form()
    await run_in_threadpool(formbridge.sweep_sends)
    folder = config.data_dir() / "formbridge" / "send" / uuid.uuid4().hex
    media: dict[str, list[tuple[str, object, str]]] = {}
    try:
        folder.mkdir(parents=True, exist_ok=True)
        for n, (name, value) in enumerate(form.multi_items()):
            if name in ("target", "workflow", "slots", "reuse") or isinstance(value, str):
                continue
            path = folder / f"{n:05d}"
            with open(path, "wb") as fh:
                await run_in_threadpool(shutil.copyfileobj, value.file, fh, 1 << 20)
            await value.close()
            media.setdefault(name, []).append((value.filename or "input.png", path, value.content_type or ""))
        return {"job": await run_in_threadpool(formbridge.run, target, workflow, values, media, reuse.lower() != "false")}
    except formbridge.BridgeError as exc:
        raise _fail(exc)
    finally:
        await form.close()
        shutil.rmtree(folder, ignore_errors=True)


@router.get("/job/{job_id}")
def job(job_id: str, target: str, request: Request) -> dict:
    window_key.require(request)
    formbridge.remember(target)
    try:
        return formbridge.job(target, job_id)
    except formbridge.BridgeError as exc:
        raise _fail(exc)


@router.get("/file")
def file(file_id: str, target: str, request: Request) -> FileResponse:
    window_key.require(request)
    formbridge.remember(target)
    try:
        path, ctype = formbridge.file(target, file_id)
    except formbridge.BridgeError as exc:
        raise _fail(exc)
    return FileResponse(path, media_type=ctype)


@router.post("/cancel/{job_id}")
def cancel(job_id: str, target: str = Form(...)) -> dict:
    formbridge.remember(target)
    try:
        return {"job": formbridge.cancel(target, job_id)}
    except formbridge.BridgeError as exc:
        raise _fail(exc)
