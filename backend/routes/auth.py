from __future__ import annotations

import uuid
from typing import Any

import psycopg
from fastapi import APIRouter, Depends, HTTPException
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from ..database import get_pool
from ..schemas import LoginInput, RegisterInput
from ..security import create_token, hash_password, validate_profile_id, validate_username, verify_password
from ..serializers import public_user

router = APIRouter()


@router.post("/api/auth/register")
def register(payload: RegisterInput, db_pool: ConnectionPool = Depends(get_pool)) -> dict[str, Any]:
    username = validate_username(payload.username)
    profile_id = validate_profile_id(payload.profile_id)
    password_hash, salt = hash_password(payload.password)
    user_id = uuid.uuid4()

    try:
        with db_pool.connection() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    """
                    INSERT INTO users (id, username, profile_id, display_name, password_hash, password_salt)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    RETURNING id, username, profile_id, display_name, status, avatar_media_id, created_at, updated_at
                    """,
                    (user_id, username, profile_id, payload.display_name.strip(), password_hash, salt),
                )
                user = cur.fetchone()
            conn.commit()
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(status_code=409, detail="账号或个人 ID 已存在") from exc

    return {"token": create_token(user["id"]), "user": public_user(user)}


@router.post("/api/auth/login")
def login(payload: LoginInput, db_pool: ConnectionPool = Depends(get_pool)) -> dict[str, Any]:
    username = validate_username(payload.username)
    with db_pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                SELECT id, username, profile_id, display_name, status, avatar_media_id,
                       password_hash, password_salt, created_at, updated_at
                FROM users
                WHERE username = %s
                """,
                (username,),
            )
            user = cur.fetchone()

    if not user or not verify_password(payload.password, user["password_hash"], user["password_salt"]):
        raise HTTPException(status_code=401, detail="账号或密码不正确")

    return {"token": create_token(user["id"]), "user": public_user(user)}
