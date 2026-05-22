from __future__ import annotations

import uuid

from pydantic import BaseModel, Field


class RegisterInput(BaseModel):
    username: str = Field(min_length=3, max_length=20)
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(min_length=1, max_length=24)
    profile_id: str = Field(min_length=4, max_length=20)


class LoginInput(BaseModel):
    username: str = Field(min_length=3, max_length=20)
    password: str = Field(min_length=6, max_length=128)


class ProfileInput(BaseModel):
    display_name: str = Field(min_length=1, max_length=24)
    profile_id: str = Field(min_length=4, max_length=20)
    status: str = Field(default="在线", max_length=32)


class FriendRequestInput(BaseModel):
    profile_id: str = Field(min_length=4, max_length=20)
    note: str = Field(default="", max_length=32)


class FriendNoteInput(BaseModel):
    note: str = Field(default="", max_length=32)


class MessageInput(BaseModel):
    friend_id: uuid.UUID
    body: str = Field(min_length=1, max_length=2000)
