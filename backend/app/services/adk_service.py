import asyncio
import base64
import json
import warnings
import os
from pathlib import Path

from dotenv import load_dotenv
from google.adk.agents import LiveRequestQueue
from google.adk.agents.run_config import RunConfig
from google.adk.runners import InMemoryRunner
from google.adk.sessions import VertexAiSessionService
from google.genai.types import Blob, Content, Part, SessionResumptionConfig, SpeechConfig, VoiceConfig, PrebuiltVoiceConfig
from fastapi import WebSocket
from google import genai

# Import the agent from the correct location
from app.aura_ai_agent.app.aura.agent import root_agent
from app.core.config import settings

# Load environment variables from .env
load_dotenv(dotenv_path=Path(__file__).parent.parent / '.env')

# Configure Google AI with API key
api_key = os.environ.get("GOOGLE_API_KEY")
if api_key:
    genai.configure(api_key=api_key)
    print("Google Generative AI configured with API key")
else:
    print("Warning: GOOGLE_API_KEY not found in environment variables")

warnings.filterwarnings("ignore", category=UserWarning, module="pydantic")


class ADKService:
    """
    Service to manage ADK agent sessions and communication.
    """
    def __init__(self):
        # Initialize the runner with the root agent
        # The before_tool_callback is already set in the agent definition
        self.runner = InMemoryRunner(
            app_name=settings.APP_NAME, 
            agent=root_agent
        )
        
        # Initialize VertexAiSessionService with project and location from settings
        # if settings are configured to use Vertex AI
        if settings.USE_VERTEX_AI and settings.GCP_PROJECT_ID and settings.GCP_LOCATION:
            try:
                self.vertex_session_service = VertexAiSessionService(
                    project=settings.GCP_PROJECT_ID, 
                    location=settings.GCP_LOCATION
                )
                self.use_vertex = True
                print(f"VertexAiSessionService initialized with project: {settings.GCP_PROJECT_ID}")
            except Exception as e:
                print(f"Error initializing VertexAiSessionService: {e}")
                self.use_vertex = False
        else:
            self.use_vertex = False
            print("Using InMemorySessionService for development")

    async def start_agent_session(self, user_id: str, is_audio: bool = False):
        """Starts an agent session and returns the event stream and request queue."""
        if self.use_vertex:
            # Using VertexAiSessionService
            session = await self.vertex_session_service.get_session(
                app_name=settings.REASONING_ENGINE_APP_NAME,
                user_id=user_id,
                session_id=user_id
            )
            
            if not session:
                session = await self.vertex_session_service.create_session(
                    app_name=settings.REASONING_ENGINE_APP_NAME, 
                    user_id=user_id, 
                    session_id=user_id
                )
        else:
            # Using InMemoryRunner
            session = await self.runner.session_service.get_session(
                app_name=settings.APP_NAME,
                user_id=user_id,
                session_id=user_id
            )
            
            if not session:
                session = await self.runner.session_service.create_session(
                    app_name=settings.APP_NAME, 
                    user_id=user_id, 
                    session_id=user_id
                )
        
        # Set response modality
        modality = "AUDIO" if is_audio else "TEXT"
        
        # Create speech config with voice settings
        speech_config = SpeechConfig(
            voice_config=VoiceConfig(
                # Available voices: Puck, Charon, Kore, Fenrir, Aoede, Leda, Orus, and Zephyr
                prebuilt_voice_config=PrebuiltVoiceConfig(voice_name="Puck")
            )
        )
        
        # Create run config with all necessary settings
        config = {
            "response_modalities": [modality],
            "speech_config": speech_config,
            "session_resumption": SessionResumptionConfig(),
        }
        
        # Add output_audio_transcription when audio is enabled to get both audio and text
        if is_audio:
            config["output_audio_transcription"] = {}
            
        run_config = RunConfig(**config)
        
        live_request_queue = LiveRequestQueue()
        live_events = self.runner.run_live(
            session=session,
            live_request_queue=live_request_queue,
            run_config=run_config,
        )
        return live_events, live_request_queue

    async def get_session_history(self, session_id: str):
        """Retrieves the message history for a given session."""
        try:
            session = await self.runner.session_service.get_session(
                app_name=settings.APP_NAME,
                user_id=session_id,
                session_id=session_id
            )
            if not session:
                return []

            history = []
            for turn in session.turns:
                if turn.user_request:
                    user_part = turn.user_request.content.parts[0]
                    if user_part.text:
                        history.append({"sender": "user", "text": user_part.text})
                
                if turn.llm_response:
                    agent_part = turn.llm_response.content.parts[0]
                    if agent_part.text:
                        history.append({"sender": "agent", "text": agent_part.text})
            return history
        except Exception as e:
            print(f"Could not retrieve session history for {session_id}: {e}")
            return []

    async def agent_to_client_messaging(self, websocket: WebSocket, live_events):
        """
        Handles messages from agent to client (responses).
        Processes the events stream from the agent and sends them to the client.
        """
        async for event in live_events:
            # Handle text responses
            if event.content and event.content.parts:
                part = event.content.parts[0]
                if part.text:
                    await websocket.send_text(
                        json.dumps({
                            "mime_type": "text/plain",
                            "data": part.text,
                            "turn_complete": event.is_final_response(),
                        })
                    )
            
            # Handle audio responses
            if event.speech and event.speech.pcm_audio:
                pcm_audio_b64 = base64.b64encode(event.speech.pcm_audio).decode("utf-8")
                await websocket.send_text(
                    json.dumps({
                        "mime_type": "audio/pcm",
                        "data": pcm_audio_b64,
                        "turn_complete": False,
                    })
                )

    async def client_to_agent_messaging(self, websocket: WebSocket, live_request_queue):
        """
        Handles messages from client to agent (requests).
        Receives messages from the client and forwards them to the agent's request queue.
        """
        try:
            while True:
                # Receive message from the WebSocket
                raw_message = await websocket.receive_text()
                message = json.loads(raw_message)
                
                # Handle the message based on its MIME type
                if message["mime_type"] == "text/plain":
                    # Text message
                    text_content = message["data"]
                    content = Content(
                        parts=[Part(text=text_content)],
                        role="user",
                    )
                    await live_request_queue.send_request(content)
                elif message["mime_type"] == "audio/pcm":
                    # Audio message
                    audio_bytes = base64.b64decode(message["data"])
                    
                    content = Content(
                        parts=[Part(blob=Blob(mime_type="audio/pcm", data=audio_bytes))],
                        role="user",
                    )
                    await live_request_queue.send_request(content)
                else:
                    print(f"Unsupported MIME type: {message['mime_type']}")
        except Exception as e:
            print(f"Error in client_to_agent_messaging: {e}")


# Create a singleton instance of the ADKService
adk_service = ADKService()
