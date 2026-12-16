"""The engine inside the Android app (contract C5): Chaquopy imports this module and calls start(), which serves the
same FastAPI app as the desktop engine on 127.0.0.1 in a background thread and returns its address and the window key
(the Kotlin shell injects the key into the window at document start, as the desktop shell does)."""
import logging
import os
import threading
import time
from pathlib import Path

START_LIMIT = 120.0
_HELD: dict = {}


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
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, loop="asyncio", http="h11", ws="wsproto",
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
