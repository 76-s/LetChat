from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import FileResponse

from ..config import ROOT_DIR, STATIC_NO_CACHE_HEADERS

router = APIRouter()


@router.get("/")
def index() -> FileResponse:
    return FileResponse(ROOT_DIR / "index.html", headers=STATIC_NO_CACHE_HEADERS)


@router.get("/app.js")
def app_js() -> FileResponse:
    return FileResponse(ROOT_DIR / "app.js", media_type="text/javascript", headers=STATIC_NO_CACHE_HEADERS)


@router.get("/styles.css")
def styles_css() -> FileResponse:
    return FileResponse(ROOT_DIR / "styles.css", media_type="text/css", headers=STATIC_NO_CACHE_HEADERS)
