from __future__ import annotations

from typing import Any

import psycopg
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from ..config import AVATAR_MAX_BYTES
from ..database import get_pool
from ..dependencies import get_current_user
from ..friend_service import fetch_friend_requests, fetch_friends
from ..media_store import create_media, read_image_upload
from ..schemas import ProfileInput
from ..security import validate_profile_id
from ..serializers import public_friend, public_friend_requests, public_user, public_user_card

router = APIRouter()


@router.get("/api/me")
def me(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"user": public_user(current_user)}


@router.get("/api/bootstrap")
def bootstrap(
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            friends = fetch_friends(cur, current_user["id"])
            incoming, outgoing = fetch_friend_requests(cur, current_user["id"])
    return {
        "user": public_user(current_user),
        "friends": [public_friend(row) for row in friends],
        "friend_requests": public_friend_requests(incoming, outgoing),
    }


@router.patch("/api/me")
def update_me(
    payload: ProfileInput,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    profile_id = validate_profile_id(payload.profile_id)
    try:
        with db_pool.connection() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    """
                    UPDATE users
                    SET display_name = %s, profile_id = %s, status = %s, updated_at = now()
                    WHERE id = %s
                    RETURNING id, username, profile_id, display_name, status, avatar_media_id, created_at, updated_at
                    """,
                    (payload.display_name.strip(), profile_id, payload.status.strip() or "在线", current_user["id"]),
                )
                user = cur.fetchone()
            conn.commit()
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(status_code=409, detail="这个个人 ID 已被使用") from exc

    return {"user": public_user(user)}


@router.post("/api/me/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    filename, content_type, data = await read_image_upload(file, AVATAR_MAX_BYTES)
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            media_id = create_media(cur, current_user["id"], filename, content_type, data)
            cur.execute(
                """
                UPDATE users
                SET avatar_media_id = %s, updated_at = now()
                WHERE id = %s
                RETURNING id, username, profile_id, display_name, status, avatar_media_id, created_at, updated_at
                """,
                (media_id, current_user["id"]),
            )
            user = cur.fetchone()
        conn.commit()
    return {"user": public_user(user)}


@router.get("/api/users/by-profile/{profile_id}")
def find_user_by_profile_id(
    profile_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    profile_id = validate_profile_id(profile_id)
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                SELECT id, profile_id, display_name, status, avatar_media_id
                FROM users
                WHERE profile_id = %s
                """,
                (profile_id,),
            )
            user = cur.fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="没有找到这个个人 ID")
    return {"user": public_user_card(user), "is_self": user["id"] == current_user["id"]}
