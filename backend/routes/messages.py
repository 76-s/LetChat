from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, File, Form, UploadFile
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from ..database import get_pool
from ..dependencies import get_current_user
from ..friend_service import assert_friendship
from ..media_store import create_media, read_message_upload
from ..schemas import MessageInput
from ..serializers import public_message

router = APIRouter()


@router.get("/api/messages/{friend_id}")
def list_messages(
    friend_id: uuid.UUID,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            assert_friendship(cur, current_user["id"], friend_id)
            cur.execute(
                """
                SELECT m.id, m.sender_id, m.receiver_id, m.body, m.attachment_media_id,
                       mf.content_type AS attachment_type, mf.filename AS attachment_name,
                       m.created_at, m.read_at
                FROM messages m
                LEFT JOIN media_files mf ON mf.id = m.attachment_media_id
                WHERE (m.sender_id = %s AND m.receiver_id = %s)
                   OR (m.sender_id = %s AND m.receiver_id = %s)
                ORDER BY m.created_at ASC
                LIMIT 200
                """,
                (current_user["id"], friend_id, friend_id, current_user["id"]),
            )
            rows = cur.fetchall()
    return {"messages": [public_message(row) for row in rows]}


@router.post("/api/messages")
def send_message(
    payload: MessageInput,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            assert_friendship(cur, current_user["id"], payload.friend_id)
            cur.execute(
                """
                INSERT INTO messages (id, sender_id, receiver_id, body)
                VALUES (%s, %s, %s, %s)
                RETURNING id, sender_id, receiver_id, body, attachment_media_id,
                          NULL AS attachment_type, NULL AS attachment_name, created_at, read_at
                """,
                (uuid.uuid4(), current_user["id"], payload.friend_id, payload.body.strip()),
            )
            row = cur.fetchone()
        conn.commit()
    return {"message": public_message(row)}


@router.post("/api/messages/upload")
async def send_media_message(
    friend_id: uuid.UUID = Form(...),
    body: str = Form(default=""),
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    filename, content_type, data = await read_message_upload(file)
    body = body.strip()
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            assert_friendship(cur, current_user["id"], friend_id)
            media_id = create_media(cur, current_user["id"], filename, content_type, data)
            cur.execute(
                """
                INSERT INTO messages (id, sender_id, receiver_id, body, attachment_media_id)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id, sender_id, receiver_id, body, attachment_media_id,
                          %s AS attachment_type, %s AS attachment_name, created_at, read_at
                """,
                (uuid.uuid4(), current_user["id"], friend_id, body, media_id, content_type, filename),
            )
            row = cur.fetchone()
        conn.commit()
    return {"message": public_message(row)}
