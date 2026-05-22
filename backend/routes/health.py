from __future__ import annotations

from fastapi import APIRouter, Depends
from psycopg_pool import ConnectionPool

from ..database import get_pool

router = APIRouter()


@router.get("/api/health")
def health(db_pool: ConnectionPool = Depends(get_pool)) -> dict[str, str]:
    with db_pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1")
    return {"status": "ok"}
