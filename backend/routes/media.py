from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from ..database import get_pool
from ..media_store import media_response

router = APIRouter()


@router.get("/api/media/{media_id}")
def get_media(
    media_id: uuid.UUID,
    range_header: Annotated[str | None, Header(alias="Range")] = None,
    db_pool: ConnectionPool = Depends(get_pool),
):
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                "SELECT content_type, data FROM media_files WHERE id = %s",
                (media_id,),
            )
            row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="媒体不存在")
    return media_response(bytes(row["data"]), row["content_type"], range_header)
