from fastapi import FastAPI, HTTPException, Request, Depends
from starlette.middleware.cors import CORSMiddleware
import asyncio
from fastapi import WebSocket, WebSocketDisconnect
import logging
import httpx

from sqlalchemy.ext.asyncio import AsyncSession
from app.db.database_service import get_db_session
from sqlalchemy import text

from app.api.v1.api import api_router
from app.core.config import settings
from app.services.adk_service import adk_service
# Configure logger
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.APP_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set all CORS enabled origins
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
        max_age=3600,
    )
else:
    # Fallback CORS for development
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:8080", "http://localhost:3000", "http://127.0.0.1:8080"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
async def read_root():
    """
    Point d'entrée principal qui retourne les informations sur l'application.
    """

    return {
        "Welcome to": settings.APP_NAME,
        "status": "running",
        "version": "1.0.0"
    }

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: str,
    is_audio: bool = False
):
    await adk_service.handle_websocket(websocket, user_id, is_audio)

@app.get("/healthcheck")
async def healthcheck():
    """
    Health check endpoint for monitoring
    """
    return {"status": "healthy"}
