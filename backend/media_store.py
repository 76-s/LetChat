from __future__ import annotations

import re
import uuid
from typing import Annotated

import psycopg
from fastapi import Header, HTTPException, Response, UploadFile, status

from .config import AVATAR_MAX_BYTES, IMAGE_TYPES, MEDIA_CACHE_HEADERS, MESSAGE_AUDIO_TYPES, MESSAGE_MEDIA_MAX_BYTES


def create_media(
    cur: psycopg.Cursor,
    owner_id: uuid.UUID,
    filename: str,
    content_type: str,
    data: bytes,
) -> uuid.UUID:
    media_id = uuid.uuid4()
    cur.execute(
        """
        INSERT INTO media_files (id, owner_id, filename, content_type, byte_size, data)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (media_id, owner_id, filename[:160] or "media", content_type, len(data), data),
    )
    return media_id


async def read_image_upload(file: UploadFile, max_bytes: int = AVATAR_MAX_BYTES) -> tuple[str, str, bytes]:
    content_type = file.content_type or ""
    if content_type not in IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="只支持 PNG、JPG、WebP 或 GIF")
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="文件不能为空")
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail="图片文件过大")
    return file.filename or "image", content_type, data


async def read_message_upload(file: UploadFile) -> tuple[str, str, bytes]:
    content_type = file.content_type or ""
    is_image = content_type in IMAGE_TYPES
    is_audio = content_type in MESSAGE_AUDIO_TYPES or content_type.startswith("audio/")
    if not is_image and not is_audio:
        raise HTTPException(status_code=400, detail="只支持图片、动图或语音")
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="文件不能为空")
    if len(data) > MESSAGE_MEDIA_MAX_BYTES:
        raise HTTPException(status_code=413, detail="媒体文件过大")
    return file.filename or "media", content_type, data


def media_response(
    data: bytes,
    content_type: str,
    range_header: Annotated[str | None, Header(alias="Range")] = None,
) -> Response:
    data_size = len(data)
    headers = {
        "Accept-Ranges": "bytes",
        "Content-Length": str(data_size),
        **MEDIA_CACHE_HEADERS,
    }
    if range_header:
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", range_header.strip())
        if not match:
            raise HTTPException(
                status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                detail="范围请求无效",
                headers={"Content-Range": f"bytes */{data_size}"},
            )
        start_text, end_text = match.groups()
        if start_text:
            start = int(start_text)
            end = int(end_text) if end_text else data_size - 1
        else:
            suffix_size = int(end_text or "0")
            start = max(data_size - suffix_size, 0)
            end = data_size - 1
        if start >= data_size or end < start:
            raise HTTPException(
                status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                detail="范围请求超出媒体大小",
                headers={"Content-Range": f"bytes */{data_size}"},
            )
        end = min(end, data_size - 1)
        partial = data[start : end + 1]
        headers.update(
            {
                "Content-Range": f"bytes {start}-{end}/{data_size}",
                "Content-Length": str(len(partial)),
            }
        )
        return Response(
            content=partial,
            media_type=content_type,
            headers=headers,
            status_code=status.HTTP_206_PARTIAL_CONTENT,
        )
    return Response(content=data, media_type=content_type, headers=headers)
