from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from ..database import get_pool
from ..dependencies import get_current_user
from ..serializers import public_friend, public_search_message

router = APIRouter()


@router.get("/api/search")
def search(
    q: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db_pool: ConnectionPool = Depends(get_pool),
) -> dict[str, Any]:
    query = q.strip()
    if not query:
        return {"contacts": [], "messages": []}
    pattern = f"%{query}%"
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                SELECT f.friend_id, f.note, f.created_at,
                       u.profile_id, u.display_name, u.status, u.avatar_media_id
                FROM friendships f
                JOIN users u ON u.id = f.friend_id
                WHERE f.owner_id = %s
                  AND (u.display_name ILIKE %s OR u.profile_id ILIKE %s OR f.note ILIKE %s)
                ORDER BY u.display_name ASC
                LIMIT 12
                """,
                (current_user["id"], pattern, pattern, pattern),
            )
            contacts = cur.fetchall()
            cur.execute(
                """
                SELECT m.id, m.sender_id, m.receiver_id, m.body, m.attachment_media_id,
                       mf.content_type AS attachment_type, mf.filename AS attachment_name,
                       m.created_at, m.read_at,
                       peer.id AS peer_id, peer.profile_id AS peer_profile_id,
                       peer.display_name AS peer_display_name, peer.status AS peer_status,
                       peer.avatar_media_id AS peer_avatar_media_id, f.note AS peer_note
                FROM messages m
                LEFT JOIN media_files mf ON mf.id = m.attachment_media_id
                JOIN users peer ON peer.id = CASE
                    WHEN m.sender_id = %s THEN m.receiver_id
                    ELSE m.sender_id
                END
                LEFT JOIN friendships f ON f.owner_id = %s AND f.friend_id = peer.id
                WHERE (m.sender_id = %s OR m.receiver_id = %s)
                  AND (m.body ILIKE %s OR mf.filename ILIKE %s)
                ORDER BY m.created_at DESC
                LIMIT 24
                """,
                (current_user["id"], current_user["id"], current_user["id"], current_user["id"], pattern, pattern),
            )
            message_rows = cur.fetchall()
    return {
        "contacts": [public_friend(row) for row in contacts],
        "messages": [public_search_message(row) for row in message_rows],
    }
