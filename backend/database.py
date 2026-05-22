from __future__ import annotations

import psycopg
from fastapi import HTTPException
from psycopg_pool import ConnectionPool

from .config import (
    AUTO_INIT_DB,
    DATABASE_DIRECT_URL,
    DATABASE_URL,
    DB_MAX_IDLE_SECONDS,
    DB_MAX_LIFETIME_SECONDS,
    DB_POOL_MAX_SIZE,
    DB_POOL_MIN_SIZE,
    DB_TIMEOUT_SECONDS,
    ROOT_DIR,
)

pool: ConnectionPool | None = None


def ensure_schema() -> None:
    if not DATABASE_DIRECT_URL:
        raise RuntimeError("DATABASE_DIRECT_URL is required")
    schema = (ROOT_DIR / "schema.sql").read_text(encoding="utf-8")
    with psycopg.connect(DATABASE_DIRECT_URL) as conn:
        with conn.cursor() as cur:
            cur.execute(schema)


def init_pool() -> None:
    global pool
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is required")
    if AUTO_INIT_DB:
        ensure_schema()
    pool = ConnectionPool(
        DATABASE_URL,
        min_size=DB_POOL_MIN_SIZE,
        max_size=DB_POOL_MAX_SIZE,
        timeout=DB_TIMEOUT_SECONDS,
        max_idle=DB_MAX_IDLE_SECONDS,
        max_lifetime=DB_MAX_LIFETIME_SECONDS,
        check=ConnectionPool.check_connection,
        kwargs={"autocommit": False, "connect_timeout": DB_TIMEOUT_SECONDS},
    )


def close_pool() -> None:
    if pool is not None:
        pool.close()


def get_pool() -> ConnectionPool:
    if pool is None:
        raise HTTPException(status_code=503, detail="数据库尚未连接")
    return pool
