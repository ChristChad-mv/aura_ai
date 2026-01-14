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

@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket, 
    user_id: str, 
    is_audio: bool = False
):
    """
    Main WebSocket endpoint for real-time chat communication.
    
    This endpoint handles:
    - Client connection and disconnection
    - Starting ADK agent sessions
    - Bidirectional messaging between client and AI agent
    - Both text and audio communication modes
    
    Args:
        websocket (WebSocket): The WebSocket connection
        user_id (str): Unique identifier for the user/session
        is_audio (bool): Whether to enable audio mode (from query params)
    """
    await websocket.accept()

    # Parse audio mode from query parameters if provided as string
    if isinstance(is_audio, str):
        is_audio = is_audio.lower() == "true"

    # Initialize agent session with appropriate configuration
    live_events, live_request_queue = await adk_service.start_agent_session(user_id, is_audio)

    try:
        # Create concurrent tasks for bidirectional communication
        agent_to_client_task = asyncio.create_task(
            adk_service.agent_to_client_messaging(websocket, live_events)
        )
        client_to_agent_task = asyncio.create_task(
            adk_service.client_to_agent_messaging(websocket, live_request_queue)
        )

        # Wait for either task to complete (usually on client disconnect)
        done, pending = await asyncio.wait(
            {agent_to_client_task, client_to_agent_task},
            return_when=asyncio.FIRST_COMPLETED,
        )

        # Clean up any pending tasks
        for task in pending:
            task.cancel()

        # Handle any exceptions that occurred in completed tasks
        for task in done:
            if task.exception():
                raise task.exception()

    except WebSocketDisconnect:
        # Handle normal client disconnection
        pass
    except Exception as e:
        # Handle unexpected errors gracefully
        pass
    finally:
        # Clean up resources
        if live_request_queue:
            live_request_queue.close()
