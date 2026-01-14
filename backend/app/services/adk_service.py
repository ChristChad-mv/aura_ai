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

warnings.filterwarnings("ignore", category=UserWarning, module="pydantic")


class ADKService:
    """
    Service to manage ADK agent sessions and communication.
    """
    def __init__(self):
        self.runner = InMemoryRunner(app_name=settings.APP_NAME, agent=root_agent)

    async def start_agent_session(self, user_id: str, is_audio: bool = False):
        """Starts an agent session and returns the event stream and request queue."""
        # Fix the get_session call to include all required parameters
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
        """Listens to agent events and sends them to the client via WebSocket."""
        async for event in live_events:
            if event.turn_complete or event.interrupted:
                message = {
                    "turn_complete": event.turn_complete,
                    "interrupted": event.interrupted,
                }
                await websocket.send_text(json.dumps(message))
                print(f"[AGENT TO CLIENT]: {message}")
                continue

            part: Part = event.content and event.content.parts and event.content.parts[0]
            if not part:
                continue

            is_audio = part.inline_data and part.inline_data.mime_type.startswith("audio/pcm")
            if is_audio:
                audio_data = part.inline_data.data
                if audio_data:
                    message = {
                        "mime_type": "audio/pcm",
                        "data": base64.b64encode(audio_data).decode("ascii"),
                    }
                    await websocket.send_text(json.dumps(message))
                    print(f"[AGENT TO CLIENT]: audio/pcm: {len(audio_data)} bytes.")
                    continue

            if part.text and event.partial:
                message = {"mime_type": "text/plain", "data": part.text}
                await websocket.send_text(json.dumps(message))
                print(f"[AGENT TO CLIENT]: text/plain: {message}")

    async def client_to_agent_messaging(self, websocket: WebSocket, live_request_queue: LiveRequestQueue):
        """Listens to client messages and sends them to the agent."""
        try:
            while True:
                message_json = await websocket.receive_text()
                message = json.loads(message_json)
                mime_type = message["mime_type"]
                data = message["data"]

                if mime_type == "text/plain":
                    content = Content(role="user", parts=[Part.from_text(text=data)])
                    live_request_queue.send_content(content=content)
                    print(f"[CLIENT TO AGENT]: {data}")
                elif mime_type == "audio/pcm":
                    decoded_data = base64.b64decode(data)
                    live_request_queue.send_realtime(
                        Blob(data=decoded_data, mime_type=mime_type)
                    )
                else:
                    warnings.warn(f"Mime type not supported: {mime_type}")
        except Exception as e:
            print(f"Error in client_to_agent_messaging: {e}")
        finally:
            live_request_queue.close()


adk_service = ADKService()
