"""Window > Agent Connect (DEV_PLAN 28.4): the master switch, each agent's policy, the steps waiting for approval, the
activity feed and Stop, over HTTP, and the live feed over a WebSocket (the state and the log so far, then changes). The
same local-origin rule as the terminals."""

import asyncio
import json
from typing import Literal

from fastapi import APIRouter, HTTPException, Request, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

from app.core import window_key
from app.routers.terminal import origin_ok, release_socket, require_local, take_socket
from app.services import agent_programs, agents

router = APIRouter(prefix="/api/agents", tags=["agents"])


class EnabledBody(BaseModel):
    enabled: bool


class BlockedBody(BaseModel):
    blocked: bool


class PolicyBody(BaseModel):
    client: str = Field(min_length=1, max_length=80)
    policy: str = Field(max_length=20)


class ApproveBody(BaseModel):
    id: str = Field(max_length=40)
    allow: bool


class StopBody(BaseModel):
    client: str | None = Field(None, max_length=80)


class LimitsBody(BaseModel):
    roots: list[str] | None = Field(None, max_length=32)
    text_chars: int | None = None
    image_bytes: int | None = None


@router.get("/limits")
def read_limits(request: Request) -> dict:
    require_local(request)
    return agents.limits()


@router.post("/limits")
async def write_limits(body: LimitsBody, request: Request) -> dict:
    require_local(request)
    try:
        return agents.set_limits(body.model_dump(exclude_unset=True))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.get("")
def read(request: Request) -> dict:
    require_local(request)
    window_key.require(request)
    return agents.state() | {"activity": agents.activity()}


@router.get("/tool-policies")
def tool_policies(request: Request, client: str = "assistant") -> dict:
    require_local(request)
    return {"client": client, "policies": agents.tool_policies(client)}


@router.get("/activity")
def feed(request: Request, limit: int = 100) -> list[dict]:
    require_local(request)
    return agents.activity(max(1, min(limit, agents.LOG_LIMIT)))


@router.post("/enabled")
async def enable(body: EnabledBody, request: Request) -> dict:
    require_local(request)
    agents.set_enabled(body.enabled)
    return agents.state()


@router.post("/blocked")
async def block(body: BlockedBody, request: Request) -> dict:
    require_local(request)
    agents.set_blocked(body.blocked)
    return agents.state()


@router.post("/policy")
async def policy(body: PolicyBody, request: Request) -> dict:
    require_local(request)
    try:
        agents.set_policy(body.client, body.policy)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return agents.state()


@router.post("/approve")
async def approve(body: ApproveBody, request: Request) -> dict:
    require_local(request)
    if not agents.decide(body.id, body.allow):
        raise HTTPException(status_code=404, detail="That step is no longer waiting: it was answered, stopped or timed out.")
    return agents.state()


@router.post("/stop")
async def stop(body: StopBody, request: Request) -> dict:
    require_local(request)
    return {"stopped": agents.stop(body.client)} | agents.state()


class InstallBody(BaseModel):
    kind: Literal["claude", "codex", "cursor", "antigravity", "grok", "opencode", "ollama"]
    cols: int = Field(100, ge=10, le=500)
    rows: int = Field(30, ge=4, le=200)


@router.post("/install")
def install(body: InstallBody, request: Request) -> dict:
    require_local(request)
    try:
        return agent_programs.install_tab(body.kind, body.cols, body.rows)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except OSError as exc:
        raise HTTPException(status_code=500, detail=f"The install could not start: {exc}")


@router.websocket("/stream")
async def stream(ws: WebSocket) -> None:
    if not origin_ok(ws.headers.get("origin"), ws.headers.get("host")):
        await ws.close(code=4403)
        return
    if not take_socket():
        await ws.close(code=4429)
        return
    await ws.accept()
    if not await window_key.socket_admitted(ws):
        release_socket()
        await ws.close(code=4403)
        return
    queue = agents.subscribe()

    async def outbound() -> None:
        await ws.send_text(json.dumps({"type": "state", **agents.state(), "activity": agents.activity()}))
        while True:
            await ws.send_text(json.dumps(await queue.get()))

    sender = asyncio.create_task(outbound())
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        release_socket()
        sender.cancel()
        agents.unsubscribe(queue)
