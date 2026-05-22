from __future__ import annotations

from typing import Annotated, Any

from fastapi import Depends, Header, HTTPException, status
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .database import get_pool
from .security import parse_token


def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="请先登录")
    user_id = parse_token(authorization.removeprefix("Bearer ").strip())
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                SELECT id, username, profile_id, display_name, status, avatar_media_id, created_at, updated_at
                FROM users
                WHERE id = %s
                """,
                (user_id,),
            )
            user = cur.fetchone()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="账号不存在")
    return user
