from __future__ import annotations

import base64
import hashlib
import hmac
import json
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status

from .config import APP_SECRET, PROFILE_ID_PATTERN, USERNAME_PATTERN


def normalize_identifier(value: str) -> str:
    return re.sub(r"[^a-z0-9_-]", "", value.strip().lower().replace(" ", "_"))


def validate_username(username: str) -> str:
    username = normalize_identifier(username)
    if not USERNAME_PATTERN.fullmatch(username):
        raise HTTPException(status_code=400, detail="账号格式不正确")
    return username


def validate_profile_id(profile_id: str) -> str:
    profile_id = normalize_identifier(profile_id)
    if not PROFILE_ID_PATTERN.fullmatch(profile_id):
        raise HTTPException(status_code=400, detail="个人 ID 格式不正确")
    return profile_id


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_urlsafe(24)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 240_000)
    return base64.b64encode(digest).decode(), salt


def verify_password(password: str, password_hash: str, salt: str) -> bool:
    digest, _ = hash_password(password, salt)
    return hmac.compare_digest(digest, password_hash)


def b64url_encode(payload: bytes) -> str:
    return base64.urlsafe_b64encode(payload).rstrip(b"=").decode()


def b64url_decode(payload: str) -> bytes:
    return base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))


def create_token(user_id: uuid.UUID) -> str:
    payload = {
        "sub": str(user_id),
        "exp": int((datetime.now(timezone.utc) + timedelta(days=7)).timestamp()),
    }
    body = b64url_encode(json.dumps(payload, separators=(",", ":")).encode())
    signature = hmac.new(APP_SECRET.encode(), body.encode(), hashlib.sha256).digest()
    return f"{body}.{b64url_encode(signature)}"


def parse_token(token: str) -> uuid.UUID:
    try:
        body, signature = token.split(".", 1)
        expected = hmac.new(APP_SECRET.encode(), body.encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(b64url_decode(signature), expected):
            raise ValueError
        payload = json.loads(b64url_decode(body))
        if int(payload["exp"]) < int(datetime.now(timezone.utc).timestamp()):
            raise ValueError
        return uuid.UUID(payload["sub"])
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录已失效") from exc
