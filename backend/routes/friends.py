from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from ..database import get_pool
from ..dependencies import get_current_user
from ..friend_service import (
    ensure_friendship_pair,
    fetch_friend,
    fetch_friend_requests,
    fetch_friends,
)
from ..schemas import FriendNoteInput, FriendRequestInput
from ..security import validate_profile_id
from ..serializers import public_friend, public_friend_request, public_friend_requests

router = APIRouter()


@router.get("/api/friends")
def list_friends(
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            rows = fetch_friends(cur, current_user["id"])
    return {"friends": [public_friend(row) for row in rows]}


@router.patch("/api/friends/{friend_id}")
def update_friend_note(
    friend_id: uuid.UUID,
    payload: FriendNoteInput,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                UPDATE friendships
                SET note = %s
                WHERE owner_id = %s AND friend_id = %s
                RETURNING friend_id
                """,
                (payload.note.strip(), current_user["id"], friend_id),
            )
            if not cur.fetchone():
                raise HTTPException(status_code=404, detail="好友不存在")
            row = fetch_friend(cur, current_user["id"], friend_id)
        conn.commit()
    return {"friend": public_friend(row)}


@router.get("/api/friend-requests")
def list_friend_requests(
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            incoming, outgoing = fetch_friend_requests(cur, current_user["id"])
    return public_friend_requests(incoming, outgoing)


@router.post("/api/friend-requests")
def send_friend_request(
    payload: FriendRequestInput,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    profile_id = validate_profile_id(payload.profile_id)
    note = payload.note.strip()
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute("SELECT id FROM users WHERE profile_id = %s", (profile_id,))
            target = cur.fetchone()
            if not target:
                raise HTTPException(status_code=404, detail="没有找到这个个人 ID")
            if target["id"] == current_user["id"]:
                raise HTTPException(status_code=400, detail="不能添加自己")
            cur.execute(
                "SELECT 1 FROM friendships WHERE owner_id = %s AND friend_id = %s",
                (current_user["id"], target["id"]),
            )
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="对方已经是你的好友")
            cur.execute(
                """
                SELECT id
                FROM friend_requests
                WHERE requester_id = %s AND recipient_id = %s AND status = 'pending'
                """,
                (target["id"], current_user["id"]),
            )
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="对方已经向你发送申请，请在好友申请中同意")
            cur.execute(
                """
                SELECT id, status
                FROM friend_requests
                WHERE requester_id = %s AND recipient_id = %s
                """,
                (current_user["id"], target["id"]),
            )
            existing = cur.fetchone()
            if existing and existing["status"] == "pending":
                raise HTTPException(status_code=409, detail="申请已发送，等待对方同意")
            if existing:
                cur.execute(
                    """
                    UPDATE friend_requests
                    SET status = 'pending', note = %s, updated_at = now()
                    WHERE id = %s
                    RETURNING id
                    """,
                    (note, existing["id"]),
                )
                request_id = cur.fetchone()["id"]
            else:
                request_id = uuid.uuid4()
                cur.execute(
                    """
                    INSERT INTO friend_requests (id, requester_id, recipient_id, note)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (request_id, current_user["id"], target["id"], note),
                )
            cur.execute(
                """
                SELECT r.id, r.note, r.status, r.created_at, r.updated_at,
                       u.id AS user_id, u.profile_id, u.display_name, u.status AS status_text, u.avatar_media_id
                FROM friend_requests r
                JOIN users u ON u.id = r.recipient_id
                WHERE r.id = %s
                """,
                (request_id,),
            )
            row = cur.fetchone()
        conn.commit()
    return {"request": public_friend_request(row, "outgoing")}


@router.post("/api/friend-requests/{request_id}/accept")
def accept_friend_request(
    request_id: uuid.UUID,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                SELECT id, requester_id, recipient_id, note
                FROM friend_requests
                WHERE id = %s AND recipient_id = %s AND status = 'pending'
                FOR UPDATE
                """,
                (request_id, current_user["id"]),
            )
            request = cur.fetchone()
            if not request:
                raise HTTPException(status_code=404, detail="好友申请不存在")
            cur.execute(
                """
                UPDATE friend_requests
                SET status = 'accepted', updated_at = now()
                WHERE id = %s
                """,
                (request_id,),
            )
            ensure_friendship_pair(cur, request["requester_id"], request["recipient_id"], request["note"])
            row = fetch_friend(cur, current_user["id"], request["requester_id"])
        conn.commit()
    return {"friend": public_friend(row)}


@router.post("/api/friend-requests/{request_id}/decline")
def decline_friend_request(
    request_id: uuid.UUID,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, str]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                UPDATE friend_requests
                SET status = 'declined', updated_at = now()
                WHERE id = %s AND recipient_id = %s AND status = 'pending'
                RETURNING id
                """,
                (request_id, current_user["id"]),
            )
            if not cur.fetchone():
                raise HTTPException(status_code=404, detail="好友申请不存在")
        conn.commit()
    return {"status": "declined"}
