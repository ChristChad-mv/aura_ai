import asyncio
import base64
import json
import os
import warnings
from pathlib import Path
from typing import AsyncIterable

from dotenv import load_dotenv
from fastapi import WebSocket, WebSocketDisconnect
from google.adk.agents import LiveRequestQueue
from google.adk.agents.run_config import RunConfig
from google.adk.events.event import Event
from google.adk.runners import Runner
from google.adk.sessions.in_memory_session_service import InMemorySessionService
from google.genai import types

# Import the agent from the integrated location
from app.aura_agent.agent import root_agent

# Load environment variables from .env
load_dotenv(dotenv_path=Path(__file__).parent.parent / '.env')

# Configure Google AI with API key
api_key = os.environ.get("GOOGLE_API_KEY")

warnings.filterwarnings("ignore", category=UserWarning, module="pydantic")


class ADKService:
    """
    Service to manage ADK (Agent Development Kit) agent sessions and communication.
    
    This service handles:
    - Creating and managing agent sessions using InMemorySessionService
    - Bidirectional WebSocket communication between clients and AI agents
    - Text and audio message processing
    - Session history retrieval
    """
    
    def __init__(self):
        """Initialize the ADK service with session management."""
        self.app_name = "Aura AI Assistant"
        self.session_service = InMemorySessionService()

    async def handle_websocket(self, websocket: WebSocket, user_id: str, is_audio: bool = False):
        """
        Gère la connexion WebSocket pour un utilisateur.
        
        Cette méthode:
        1. Accepte la connexion WebSocket
        2. Démarre une session agent EN MODE AUDIO (qui inclut texte + audio)
        3. Configure la communication bidirectionnelle
        4. Gère la déconnexion et le nettoyage des ressources
        
        Le frontend décide s'il veut jouer l'audio ou juste afficher le texte.
        
        Args:
            websocket (WebSocket): La connexion WebSocket
            user_id (str): L'identifiant de l'utilisateur
            is_audio (bool): Paramètre ignoré, on démarre toujours en mode AUDIO
        """
        await websocket.accept()

        # TOUJOURS démarrer en mode AUDIO (qui envoie audio + texte)
        # Le frontend choisit ce qu'il veut utiliser
        # print(f"🎙️ Starting session in AUDIO mode (sends both audio and text)")
        live_events, live_request_queue = await self.start_agent_session(user_id, is_audio=True)

        try:
            # Créer les tâches pour la communication bidirectionnelle
            agent_to_client_task = asyncio.create_task(
                self.agent_to_client_messaging(websocket, live_events)
            )
            client_to_agent_task = asyncio.create_task(
                self.client_to_agent_messaging(websocket, live_request_queue)
            )

            # Attendre qu'une des tâches se termine (généralement lors de la déconnexion)
            done, pending = await asyncio.wait(
                {agent_to_client_task, client_to_agent_task},
                return_when=asyncio.FIRST_COMPLETED,
            )

            # Nettoyer les tâches en attente
            for task in pending:
                task.cancel()

            # Gérer les exceptions des tâches terminées
            for task in done:
                if task.exception():
                    raise task.exception()

        except WebSocketDisconnect:
            # Gérer la déconnexion normale du client
            print(f"WebSocket disconnected for user {user_id}")
        except Exception as e:
            # Gérer les erreurs inattendues
            print(f"❌ Error in websocket handling for user {user_id}: {str(e)}")
            import traceback
            traceback.print_exc()
        finally:
            # Nettoyer les ressources
            if live_request_queue:
                live_request_queue.close()

    async def start_agent_session(self, user_id: str, is_audio: bool = False):
        """
        Start an agent session and return the event stream and request queue.
        
        Args:
            user_id (str): Unique identifier for the user/session
            is_audio (bool): Whether to enable audio mode
            
        Returns:
            tuple: (live_events, live_request_queue) for bidirectional communication
        """
        
        session = await self.session_service.create_session(
            app_name=self.app_name,
            user_id=user_id,
            session_id=user_id
        )

        # Store user_id in session state so it's available in callbacks
        session.state["user_id"] = user_id

        # Initialize the runner with the root agent
        runner = Runner(
            app_name=self.app_name,
            agent=root_agent,
            session_service=self.session_service,
        )

        # Configure response modality based on audio preference
        modality = "AUDIO" if is_audio else "TEXT"

        # Set up speech configuration with voice settings
        speech_config = types.SpeechConfig(
            voice_config=types.VoiceConfig(
                # Available voices: Puck, Charon, Kore, Fenrir, Aoede, Leda, Orus, Zephyr
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Puck")
            )
        )

        # Build run configuration
        config = {"response_modalities": [modality], "speech_config": speech_config}

        # Enable audio transcription when audio mode is active
        if is_audio:
            config["output_audio_transcription"] = {}

        run_config = RunConfig(**config)

        # Create request queue for live communication
        live_request_queue = LiveRequestQueue()

        # Start the live agent session
        live_events = runner.run_live(
            session=session,
            live_request_queue=live_request_queue,
            run_config=run_config,
        )
        
        return live_events, live_request_queue

    async def agent_to_client_messaging(
        self, websocket: WebSocket, live_events: AsyncIterable[Event | None]
    ):
        """
        Handle agent-to-client communication.
        
        Processes events from the agent and sends them to the client via WebSocket.
        Sends both text and audio as JSON with Base64 encoding for audio.
        
        Args:
            websocket (WebSocket): The WebSocket connection to the client
            live_events (AsyncIterable[Event]): Stream of events from the agent
        """
        try:
            async for event in live_events:
                if event is None:
                    continue

                # Handle turn completion or interruption signals
                if event.turn_complete or event.interrupted:
                    message = {
                        "turn_complete": event.turn_complete,
                        "interrupted": event.interrupted,
                    }
                    await websocket.send_text(json.dumps(message))
                    continue

                # Extract the content part from the event
                part = event.content and event.content.parts and event.content.parts[0]
                if not part or not isinstance(part, types.Part):
                    continue

                # Send streaming text content to client
                # ADK sends separate text chunks - send them as-is like in the old project
                if part.text and event.partial:
                    print(f"📤 Sending text chunk: '{part.text}'")
                    message = {
                        "mime_type": "text/plain",
                        "data": part.text,
                        "role": "model",
                    }
                    print(f"FROM THE AGENTTT{message}")
                    await websocket.send_text(json.dumps(message))

                # Send audio content as Base64 encoded JSON
                is_audio = (
                    part.inline_data
                    and part.inline_data.mime_type
                    and part.inline_data.mime_type.startswith("audio/pcm")
                )
                if is_audio:
                    audio_data = part.inline_data and part.inline_data.data
                    if audio_data:
                        message = {
                            "mime_type": "audio/pcm",
                            "data": base64.b64encode(audio_data).decode("ascii"),
                            "role": "model",
                        }
                        await websocket.send_text(json.dumps(message))
        except Exception as e:
            print(f"❌ Error in agent_to_client_messaging: {e}")
            import traceback
            traceback.print_exc()

    async def client_to_agent_messaging(
        self, websocket: WebSocket, live_request_queue: LiveRequestQueue
    ):
        """
        Handle client-to-agent communication.
        
        Receives messages from the client and forwards them to the agent.
        Supports text and Base64 audio in JSON format.
        
        Args:
            websocket (WebSocket): The WebSocket connection to the client
            live_request_queue (LiveRequestQueue): Queue for sending requests to the agent
        """
        while True:
            try:
                # Receive and parse JSON message
                message_json = await websocket.receive_text()
                message = json.loads(message_json)
                
                # Ignore mode switch messages - we always stay in AUDIO mode
                # The frontend decides what to do with the audio/text it receives
                if message.get("action") == "switch_mode":
                    # print(f"📱 Frontend switched to: {'AUDIO' if message.get('is_audio') else 'TEXT'} mode")
                    continue
                
                mime_type = message.get("mime_type")
                data = message.get("data")
                role = message.get("role", "user")

                # Process text messages
                if mime_type == "text/plain":
                    content = types.Content(
                        role=role, 
                        parts=[types.Part.from_text(text=data)]
                    )
                    live_request_queue.send_content(content=content)
                    print(f"@@DATA... {data}")
                
                # Process audio messages (Base64 encoded)
                elif mime_type == "audio/pcm":
                    decoded_data = base64.b64decode(data)
                    live_request_queue.send_realtime(
                        types.Blob(data=decoded_data, mime_type=mime_type)
                    )
                
                # Process file uploads (images, documents)
                elif mime_type and (mime_type.startswith("image/") or mime_type.startswith("application/")):
                    try:
                        # Decode base64 file data
                        file_data = base64.b64decode(data)
                        
                        # Create content with file as inline data
                        file_part = types.Part(
                            inline_data=types.Blob(
                                mime_type=mime_type,
                                data=file_data
                            )
                        )
                        
                        # If there's accompanying text, include both
                        text_data = message.get("text", "")
                        parts = []
                        if text_data:
                            parts.append(types.Part.from_text(text=text_data))
                        parts.append(file_part)
                        
                        content = types.Content(role=role, parts=parts)
                        live_request_queue.send_content(content=content)
                        
                        print(f"📤 File processed: {mime_type}, size: {len(file_data)} bytes")
                        
                    except Exception as e:
                        print(f"❌ Error processing file: {e}")
                        import traceback
                        traceback.print_exc()

                elif mime_type:
                    print(f"⚠️ Unknown MIME type: {mime_type}")
                     
            except Exception as e:
                print(f"❌ Error in client_to_agent_messaging: {e}")
                import traceback
                traceback.print_exc()
                break

    async def get_session_history(self, session_id: str):
        """
        Retrieve message history for a given session.
        
        Args:
            session_id (str): The ID of the session to retrieve history for
            
        Returns:
            list: List of message dictionaries with sender and text keys
        """
        try:
            session = await self.session_service.get_session(
                app_name=self.app_name,
                user_id=session_id,
                session_id=session_id
            )
            
            if not session:
                return []

            history = []
            
            # Extract messages from session turns
            for turn in session.turns:
                # Add user messages
                if turn.user_request:
                    user_part = turn.user_request.content.parts[0]
                    if user_part.text:
                        history.append({"sender": "user", "text": user_part.text})
                
                # Add agent responses
                if turn.llm_response:
                    agent_part = turn.llm_response.content.parts[0]
                    if agent_part.text:
                        history.append({"sender": "agent", "text": agent_part.text})
                        
            return history
            
        except Exception as e:
            # Return empty history on error to prevent crashes
            return []


# Create a singleton instance for use across the application
adk_service = ADKService()