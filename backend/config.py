from __future__ import annotations

import os
import re
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

ROOT_DIR = Path(__file__).resolve().parent.parent

DATABASE_URL = os.getenv("DATABASE_URL")
DATABASE_DIRECT_URL = os.getenv("DATABASE_DIRECT_URL", DATABASE_URL)
APP_SECRET = os.getenv("APP_SECRET", "dev-only-change-me")
AUTO_INIT_DB = os.getenv("AUTO_INIT_DB", "true").lower() == "true"

STATIC_NO_CACHE_HEADERS = {"Cache-Control": "no-store"}
MEDIA_CACHE_HEADERS = {"Cache-Control": "public, max-age=31536000, immutable"}

DEFAULT_ALLOWED_ORIGINS = ["http://127.0.0.1:8000", "http://localhost:8000", "null"]
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", ",".join(DEFAULT_ALLOWED_ORIGINS)).split(",")
    if origin.strip()
]

USERNAME_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_-]{2,19}$")
PROFILE_ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_-]{3,19}$")

IMAGE_TYPES = {"image/png", "image/jpeg", "image/gif", "image/webp"}
MESSAGE_AUDIO_TYPES = {"audio/webm", "audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg"}

AVATAR_MAX_BYTES = 2 * 1024 * 1024
MESSAGE_MEDIA_MAX_BYTES = 8 * 1024 * 1024

DB_POOL_MIN_SIZE = 1
DB_POOL_MAX_SIZE = 8
DB_TIMEOUT_SECONDS = 10
DB_MAX_IDLE_SECONDS = 60
DB_MAX_LIFETIME_SECONDS = 300
