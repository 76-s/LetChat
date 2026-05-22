from __future__ import annotations

import psycopg
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import ALLOWED_ORIGINS
from .database import close_pool, init_pool
from .routes import auth, friends, health, media, messages, profile, search, static


def create_app() -> FastAPI:
    app = FastAPI(title="LetChat API")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(psycopg.OperationalError)
    async def database_operational_error_handler(
        _request: Request,
        _exc: psycopg.OperationalError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"detail": "数据库连接暂时不可用，请稍后再试"},
        )

    app.add_event_handler("startup", init_pool)
    app.add_event_handler("shutdown", close_pool)

    app.include_router(health.router)
    app.include_router(media.router)
    app.include_router(auth.router)
    app.include_router(profile.router)
    app.include_router(friends.router)
    app.include_router(search.router)
    app.include_router(messages.router)
    app.include_router(static.router)
    return app


app = create_app()
