from __future__ import annotations

import uuid
from typing import Any

import psycopg
from fastapi import HTTPException


def assert_friendship(cur: psycopg.Cursor, owner_id: uuid.UUID, friend_id: uuid.UUID) -> None:
    if friend_id == owner_id:
        return
    cur.execute(
        "SELECT 1 FROM friendships WHERE owner_id = %s AND friend_id = %s",
        (owner_id, friend_id),
    )
    if not cur.fetchone():
        raise HTTPException(status_code=404, detail="好友不存在")


def fetch_friend(cur: psycopg.Cursor, owner_id: uuid.UUID, friend_id: uuid.UUID) -> dict[str, Any] | None:
    cur.execute(
        """
        SELECT f.friend_id, f.note, f.created_at, u.profile_id, u.display_name, u.status, u.avatar_media_id
        FROM friendships f
        JOIN users u ON u.id = f.friend_id
        WHERE f.owner_id = %s AND f.friend_id = %s
        """,
        (owner_id, friend_id),
    )
    return cur.fetchone()


def fetch_friends(cur: psycopg.Cursor, owner_id: uuid.UUID) -> list[dict[str, Any]]:
    cur.execute(
        """
        SELECT f.friend_id, f.note, f.created_at,
               u.profile_id, u.display_name, u.status, u.avatar_media_id
        FROM friendships f
        JOIN users u ON u.id = f.friend_id
        WHERE f.owner_id = %s
        ORDER BY f.created_at DESC
        """,
        (owner_id,),
    )
    return cur.fetchall()


def fetch_friend_requests(cur: psycopg.Cursor, user_id: uuid.UUID) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    cur.execute(
        """
        SELECT r.id, r.note, r.status, r.created_at, r.updated_at,
               u.id AS user_id, u.profile_id, u.display_name, u.status AS status_text, u.avatar_media_id
        FROM friend_requests r
        JOIN users u ON u.id = r.requester_id
        WHERE r.recipient_id = %s AND r.status = 'pending'
        ORDER BY r.created_at DESC
        """,
        (user_id,),
    )
    incoming = cur.fetchall()
    cur.execute(
        """
        SELECT r.id, r.note, r.status, r.created_at, r.updated_at,
               u.id AS user_id, u.profile_id, u.display_name, u.status AS status_text, u.avatar_media_id
        FROM friend_requests r
        JOIN users u ON u.id = r.recipient_id
        WHERE r.requester_id = %s AND r.status = 'pending'
        ORDER BY r.created_at DESC
        """,
        (user_id,),
    )
    outgoing = cur.fetchall()
    return incoming, outgoing


def ensure_friendship_pair(
    cur: psycopg.Cursor,
    requester_id: uuid.UUID,
    recipient_id: uuid.UUID,
    note: str,
) -> None:
    cur.execute(
        """
        INSERT INTO friendships (id, owner_id, friend_id, note)
        VALUES (%s, %s, %s, %s)
        ON CONFLICT (owner_id, friend_id) DO UPDATE SET note = EXCLUDED.note
        """,
        (uuid.uuid4(), requester_id, recipient_id, note),
    )
    cur.execute(
        """
        INSERT INTO friendships (id, owner_id, friend_id, note)
        VALUES (%s, %s, %s, '')
        ON CONFLICT (owner_id, friend_id) DO NOTHING
        """,
        (uuid.uuid4(), recipient_id, requester_id),
    )
