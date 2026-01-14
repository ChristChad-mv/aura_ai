import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import List

from app.services.adk_service import adk_service
from app.schemas.message import ChatMessage

router = APIRouter()

@router.get("/history/{user_id}", response_model=List[ChatMessage])
async def get_history(user_id: str):
    """
    Retrieve chat history for a specific user session.
    
    Args:
        user_id (str): The unique identifier for the user/session
        
    Returns:
        List[ChatMessage]: List of chat messages from the session history
    """
    history = await adk_service.get_session_history(user_id)
    return history

# ℹ️ NOTE: Le WebSocket endpoint est défini dans main.py à /ws/{user_id}
# Il n'est pas sous /api/v1/chat/ car les WebSockets ont souvent leur propre route
# Ceci évite la duplication et facilite la configuration côté client
