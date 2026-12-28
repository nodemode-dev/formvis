"""The desktop window's origin and its storage across launches.

The window is served by the engine at http://127.0.0.1:<port>, and the web view keeps localStorage and IndexedDB per
origin, port included. The engine therefore listens on the port it used last time when that port is free, so the
window keeps one origin and everything the page saved. When the port is taken the origin changes for that launch; for
that case the page's localStorage is also kept on disk (window-storage.json in the data folder) and written back into
the other origin by a script placed first in the page's head, before anything reads it, and the recovery copies the
page makes there are kept by the engine (routers/recovery.py), where the next launch finds them."""
import json
import os
import socket
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse

from app.core import config, window_key

PORT_NAME = "window.port"
STORE_NAME = "window-storage.json"
STAMP_KEY = "formvis.storageStamp"
STORE_LIMIT = 8 * 1024 * 1024
HOST = "127.0.0.1"
#: away: this launch could not have the window's own port, so what the web view keeps for that origin is out of reach.
STATE = {"away": False}

router = APIRouter(prefix="/api/window", tags=["window"])


def _bind(port: int) -> socket.socket:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        if os.name != "nt":
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind((HOST, port))
    except OSError:
        sock.close()
        raise
    return sock


def kept_ports(data: Path) -> dict[str, int]:
    """`port`, the window's own, and `spare`, the one used while another program holds it."""
    try:
        kept = json.loads((data / PORT_NAME).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return {name: kept[name] for name in ("port", "spare") if isinstance(kept, dict) and isinstance(kept.get(name), int) and 1024 <= kept[name] <= 65535}


def _bind_if_free(port: int | None) -> socket.socket | None:
    try:
        return _bind(port) if port else None
    except OSError:
        return None


def listen(data: Path, fixed: int) -> socket.socket:
    """A socket bound on 127.0.0.1: `fixed` when it is set (--port, FORMVIS_PORT), else the window's own port. While
    another program holds that one, the spare or any free port serves this launch only: the window's own stays kept, so
    the next launch finds the origin again with what the web view stored there."""
    STATE["away"] = False
    if fixed:
        return _bind(fixed)
    ports = kept_ports(data)
    sock = _bind_if_free(ports.get("port"))
    away = sock is None and "port" in ports
    if away:
        sock = _bind_if_free(ports.get("spare"))
    if sock is None:
        sock = _bind(0)
    now = {**ports, "spare" if away else "port": sock.getsockname()[1]}
    if now != ports:
        try:
            _write(data / PORT_NAME, json.dumps(now))
        except OSError:
            pass
    STATE["away"] = away
    return sock


def _write(path: Path, text: str) -> None:
    part = path.with_name(f"{path.name}.part-{os.getpid()}")
    part.write_text(text, encoding="utf-8")
    os.replace(part, path)


def _clean(body) -> dict | None:
    if not isinstance(body, dict) or not isinstance(body.get("stamp"), str) or not isinstance(body.get("items"), dict):
        return None
    stamp = body["stamp"][:64]
    items = {k: v for k, v in body["items"].items() if isinstance(k, str) and isinstance(v, str) and k != STAMP_KEY}
    return {"stamp": stamp, "items": items} if stamp else None


def read_store(data: Path) -> dict | None:
    try:
        return _clean(json.loads((data / STORE_NAME).read_text(encoding="utf-8")))
    except (OSError, ValueError):
        return None


@router.post("/storage")
async def keep_storage(request: Request) -> dict:
    """The page's localStorage, all of it, with the stamp the page will hold once this answers."""
    if not config.is_desktop():
        raise HTTPException(404, "Not Found")
    window_key.require(request)
    raw = await request.body()
    if len(raw) > STORE_LIMIT:
        raise HTTPException(413, "The window's storage is larger than the engine keeps")
    try:
        store = _clean(json.loads(raw))
    except ValueError:
        store = None
    if store is None:
        raise HTTPException(422, "Expected {stamp, items}")
    try:
        _write(config.data_dir() / STORE_NAME, json.dumps(store, ensure_ascii=False))
    except OSError as err:
        raise HTTPException(507, f"The window's storage could not be kept: {err}") from err
    return {"stamp": store["stamp"], "items": len(store["items"])}


def seed_script(store: dict | None) -> str:
    """Runs first in the page's head: when the origin's stamp is not the kept one (a new origin, or one last used long
    ago), the kept storage replaces what the origin holds. Same stamp: the origin is current and nothing changes."""
    data = json.dumps(store, ensure_ascii=True).replace("<", "\\u003c")
    return (
        "<script>(function(){try{var m=" + data + ";if(!m||typeof m.stamp!=='string'||!m.items)return;"
        "var S=window.localStorage,K=" + json.dumps(STAMP_KEY) + ",h=Object.prototype.hasOwnProperty;"
        "if(S.getItem(K)===m.stamp)return;"
        "for(var i=S.length-1;i>=0;i--){var k=S.key(i);if(k!==null&&!h.call(m.items,k))S.removeItem(k);}"
        "for(var n in m.items)if(h.call(m.items,n))S.setItem(n,m.items[n]);"
        "S.setItem(K,m.stamp);}catch(e){}})();</script>"
    )


def page_router(dist: Path) -> APIRouter:
    """`/` and `/index.html` of the desktop window, with the seed script placed right after `<head>`."""
    pages = APIRouter(tags=["window"])
    index = dist / "index.html"

    def page() -> HTMLResponse:
        html = index.read_text(encoding="utf-8")
        at = html.find("<head>")
        if at >= 0:
            at += len("<head>")
            html = html[:at] + seed_script(read_store(config.data_dir())) + html[at:]
        return HTMLResponse(html, headers={"Cache-Control": "no-store"})

    pages.add_api_route("/", page, methods=["GET", "HEAD"], include_in_schema=False)
    pages.add_api_route("/index.html", page, methods=["GET", "HEAD"], include_in_schema=False)
    return pages
