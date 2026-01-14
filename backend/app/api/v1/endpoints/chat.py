import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import List

from app.services.adk_service import adk_service
from app.schemas.message import ChatMessage

router = APIRouter()

@router.get("/history/{user_id}", response_model=List[ChatMessage])
async def get_history(user_id: str):
    """
    Retrieves the chat history for a given user/session ID.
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
    Main WebSocket endpoint for chat communication.
    - Handles client connection and disconnection.
    - Starts an ADK agent session via the ADKService.
    - Manages bidirectional messaging between the client and the agent.
    """
    await websocket.accept()
    print(f"Client #{user_id} connected, audio mode: {is_audio}")

    # Parse is_audio from query param if provided as string
    if isinstance(is_audio, str):
        is_audio = is_audio.lower() == "true"

    live_events, live_request_queue = await adk_service.start_agent_session(
        user_id, is_audio
    )

    try:
        # Start tasks for bidirectional communication
        agent_to_client_task = asyncio.create_task(
            adk_service.agent_to_client_messaging(websocket, live_events)
        )
        client_to_agent_task = asyncio.create_task(
            adk_service.client_to_agent_messaging(websocket, live_request_queue)
        )

        # Wait for either task to complete (e.g., on disconnect)
        done, pending = await asyncio.wait(
            {agent_to_client_task, client_to_agent_task},
            return_when=asyncio.FIRST_COMPLETED,
        )

        # Cancel any pending tasks to ensure a clean exit
        for task in pending:
            task.cancel()

        # Raise any exceptions that might have occurred in the completed tasks
        for task in done:
            if task.exception():
                raise task.exception()

    except WebSocketDisconnect:
        print(f"Client #{user_id} disconnected.")
    except Exception as e:
        print(f"An error occurred for client #{user_id}: {e}")
    finally:
        print(f"Closing connection and resources for client #{user_id}.")
        if live_request_queue and not live_request_queue.is_closed():
            live_request_queue.close()
        # FastAPI handles closing the websocket connection automatically
