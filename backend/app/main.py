from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
import asyncio
from fastapi import WebSocket, WebSocketDisconnect

from app.api.v1.api import api_router
from app.core.config import settings
from app.services.adk_service import adk_service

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
    )

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def read_root():
    return {"Welcome to": settings.APP_NAME}

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket, user_id: str, is_audio: bool = False
):
    """
    Main WebSocket endpoint at the root level for chat communication.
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
        # Fix: Remove the is_closed check since LiveRequestQueue doesn't have this method
        if live_request_queue:
            live_request_queue.close()
