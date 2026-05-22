from __future__ import annotations

import uuid
from typing import Any


def media_url(media_id: uuid.UUID | None) -> str | None:
    return f"/api/media/{media_id}" if media_id else None


def public_user(user: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(user["id"]),
        "username": user["username"],
        "profile_id": user["profile_id"],
        "display_name": user["display_name"],
        "status": user["status"],
        "avatar_url": media_url(user.get("avatar_media_id")),
        "created_at": user["created_at"].isoformat(),
        "updated_at": user["updated_at"].isoformat(),
    }


def public_user_card(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(row["id"]),
        "profile_id": row["profile_id"],
        "display_name": row["display_name"],
        "status": row["status"],
        "avatar_url": media_url(row.get("avatar_media_id")),
    }


def public_friend(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(row["friend_id"]),
        "profile_id": row["profile_id"],
        "display_name": row["display_name"],
        "status": row["status"],
        "avatar_url": media_url(row.get("avatar_media_id")),
        "note": row["note"],
        "created_at": row["created_at"].isoformat(),
    }


def public_friend_request(row: dict[str, Any], direction: str) -> dict[str, Any]:
    return {
        "id": str(row["id"]),
        "direction": direction,
        "status": row["status"],
        "note": row["note"],
        "created_at": row["created_at"].isoformat(),
        "updated_at": row["updated_at"].isoformat(),
        "user": {
            "id": str(row["user_id"]),
            "profile_id": row["profile_id"],
            "display_name": row["display_name"],
            "status": row["status_text"],
            "avatar_url": media_url(row.get("avatar_media_id")),
        },
    }


def public_friend_requests(incoming: list[dict[str, Any]], outgoing: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "incoming": [public_friend_request(row, "incoming") for row in incoming],
        "outgoing": [public_friend_request(row, "outgoing") for row in outgoing],
    }


def public_message(row: dict[str, Any]) -> dict[str, Any]:
    attachment_media_id = row.get("attachment_media_id")
    return {
        "id": str(row["id"]),
        "sender_id": str(row["sender_id"]),
        "receiver_id": str(row["receiver_id"]),
        "body": row["body"],
        "attachment_url": media_url(attachment_media_id),
        "attachment_type": row.get("attachment_type"),
        "attachment_name": row.get("attachment_name"),
        "created_at": row["created_at"].isoformat(),
        "read_at": row["read_at"].isoformat() if row["read_at"] else None,
    }


def public_search_message(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "message": public_message(row),
        "peer": {
            "id": str(row["peer_id"]),
            "profile_id": row["peer_profile_id"],
            "display_name": row["peer_display_name"],
            "status": row["peer_status"],
            "avatar_url": media_url(row.get("peer_avatar_media_id")),
            "note": row.get("peer_note") or "",
        },
    }
