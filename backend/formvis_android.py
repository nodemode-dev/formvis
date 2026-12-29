"""The engine inside the Android app (contract C5): Chaquopy imports this module and calls start(), which serves the
same FastAPI app as the desktop engine on 127.0.0.1 in a background thread and returns its address and the window key
(the Kotlin shell injects the key into the window at document start, as the desktop shell does)."""
import json
import logging
import os
import re
import threading
import time
from pathlib import Path

START_LIMIT = 120.0
COOKIE = "formvis-window"
OPEN = re.compile(r"/api/extensions/files/.+")
_HELD: dict = {}


class OwnWindowOnly:
    """Every app on the device can reach 127.0.0.1, so what is under /api/ answers only the app's own window here:
    the window key comes in its header, or for a read or a socket in the cookie the shell sets before the page loads."""

    def __init__(self, app, window_key) -> None:
        from starlette.requests import cookie_parser

        self.app, self.window_key, self.cookies = app, window_key, cookie_parser

    def admits(self, scope) -> bool:
        path = "/" + str(scope.get("path", "")).lstrip("/")
        if not path.startswith("/api/") or OPEN.fullmatch(path):
            return True
        headers = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope.get("headers", [])}
        if self.window_key.valid(headers.get(self.window_key.HEADER)):
            return True
        return (scope["type"] == "websocket" or scope.get("method") in ("GET", "HEAD")) and self.window_key.valid(self.cookies(headers.get("cookie", "")).get(COOKIE))

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] == "lifespan" or self.admits(scope):
            await self.app(scope, receive, send)
            return
        if scope["type"] == "websocket":
            await send({"type": "websocket.close", "code": 4403})
            return
        body = json.dumps({"detail": self.window_key.REFUSED}).encode("utf-8")
        await send({"type": "http.response.start", "status": 403, "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
        await send({"type": "http.response.body", "body": body})


def _environment(home: str, dist: str, notices: str) -> Path:
    data = Path(home) / "Formvis"
    os.environ["HOME"] = home
    os.environ["FORMVIS_DATA_DIR"] = str(data)
    os.environ["FORMVIS_PLATFORM"] = "android"
    os.environ["FORMVIS_DESKTOP"] = "1"
    os.environ["FORMVIS_WINDOW_KEY_STDOUT"] = "1"
    os.environ["FORMVIS_NO_SHELL"] = "1"
    os.environ.setdefault("FORMVIS_NO_COMFY", "1")
    if dist and os.path.isfile(os.path.join(dist, "index.html")):
        os.environ["FORMVIS_DIST"] = dist
    if notices and os.path.isfile(notices):
        os.environ["FORMVIS_NOTICES"] = notices
    return data


def start(home: str, dist: str, notices: str, native: str = "", secret: bytes = b"") -> str:
    """`secret` is the 32-byte key that seals API keys on the device, kept wrapped by the Android Keystore (SecretKey.kt)."""
    if _HELD.get("address"):
        return _HELD["address"]
    here = Path(__file__).resolve().parent
    data = _environment(home, dist or str(here / "formvis_dist"), notices or str(here / "THIRD-PARTY-NOTICES.txt"))
    if native:
        os.environ["FORMVIS_NATIVE_DIR"] = native
    if secret:
        from app.services import secrets

        secrets.use_key(bytes(secret))

    from app.core import android_guard

    held = android_guard.hold_missing()
    import uvicorn

    from app.core import config, runtime, window_key, window_origin

    try:
        runtime.start_logging(config.data_dir())
    except OSError:
        pass
    log = logging.getLogger("formvis")
    if held:
        log.info("android: not carried, so their features are off: %s", ", ".join(held))
    from app.main import app

    android_guard.install_handler(app)
    sock = window_origin.listen(data, 0)
    port = sock.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(OwnWindowOnly(app, window_key), host="127.0.0.1", port=port, loop="asyncio", http="h11", ws="wsproto",
                                           lifespan="on", log_level="info", access_log=False))
    failure: list[BaseException] = []

    def serve() -> None:
        try:
            server.run(sockets=[sock])
        except BaseException as err:
            failure.append(err)
            log.exception("the engine stopped on an error")

    thread = threading.Thread(target=serve, name="formvis-engine", daemon=True)
    thread.start()
    deadline = time.monotonic() + START_LIMIT
    while not server.started:
        if failure or not thread.is_alive():
            raise RuntimeError(f"the engine stopped before it served: {failure[0] if failure else 'no reason given'}")
        if time.monotonic() > deadline:
            raise RuntimeError(f"the engine did not start within {int(START_LIMIT)} seconds")
        time.sleep(0.05)
    log.info("android engine serving on 127.0.0.1:%s with data in %s", port, data)
    _HELD.update(server=server, thread=thread, address=f"http://127.0.0.1:{port}\n{window_key.KEY}")
    return _HELD["address"]


def alive() -> bool:
    """Whether the engine started here still serves (the shell clears its engine provider when it does not)."""
    thread = _HELD.get("thread")
    return bool(thread and thread.is_alive())


def stop() -> None:
    server = _HELD.get("server")
    if server is not None:
        server.should_exit = True
