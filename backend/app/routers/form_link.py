"""/api/link: File > Send To and what other Form apps send here. The routes are formlink's own, mounted behind the window
key, reads included, since a parcel is the person's work; opening an installed app is formvis's."""

from fastapi import APIRouter, Depends, HTTPException, Request

from app.core import window_key
from app.services import form_link


def window_only(request: Request) -> None:
    """The window alone. A development engine learns the port it was given from the window's first call."""
    window_key.require(request)
    server = request.scope.get("server")
    form_link.present(int(server[1]) if server and server[1] else 0)


router = APIRouter()
own = APIRouter(prefix="/api/link", tags=["link"], dependencies=[Depends(window_only)])


@own.get("/status")
def status() -> dict:
    return {"ready": form_link.ready(), "detail": "" if form_link.ready() else form_link.MISSING}


@own.post("/apps/{app}/open")
def open_app(app: str) -> dict:
    if not form_link.ready():
        raise HTTPException(501, form_link.MISSING)
    try:
        form_link.open_app(app)
    except form_link.LaunchError as exc:
        raise HTTPException(409, str(exc)) from None
    return {"opened": app}


router.include_router(own)
if form_link.ready():
    router.include_router(form_link.link_routes(form_link.APP, window_only))
