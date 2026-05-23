from __future__ import annotations

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from ..config import ROOT_DIR, STATIC_NO_CACHE_HEADERS

router = APIRouter()
STATIC_FILES = {
    "app.js": "text/javascript",
    "config.js": "text/javascript",
    "styles.css": "text/css",
}


@router.get("/")
def index() -> FileResponse:
    return FileResponse(ROOT_DIR / "index.html", headers=STATIC_NO_CACHE_HEADERS)


@router.get("/{filename}")
def static_file(filename: str) -> FileResponse:
    media_type = STATIC_FILES.get(filename)
    if not media_type:
        raise HTTPException(status_code=404, detail="文件不存在")
    return FileResponse(ROOT_DIR / filename, media_type=media_type, headers=STATIC_NO_CACHE_HEADERS)
