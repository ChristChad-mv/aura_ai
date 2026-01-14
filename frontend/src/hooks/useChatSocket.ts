import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Type definition for a single chat message.
 */
export interface ChatMessage {
  id: string; // Unique ID for each message for React keys
  sender: 'user' | 'agent';
  text: string;
}

/**
 * Type definition for messages coming from the WebSocket server.
 */
interface WebSocketMessage {
  mime_type?: 'text/plain' | 'audio/pcm';
  data?: string;
  turn_complete?: boolean;
  interrupted?: boolean;
}

const API_BASE_URL = `http://localhost:8000/api/v1`;
const WEBSOCKET_URL = `ws://localhost:8000/ws/`;

/**
 * A custom hook to manage the chat WebSocket connection and state, including audio playback.
 *
 * @param userId A unique identifier for the user session.
 * @returns An object containing the connection status, messages, and functions to send data.
 */
export const useChatSocket = (userId: string | null) => {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const ws = useRef<WebSocket | null>(null);
  const streamingMessageRef = useRef<ChatMessage | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const agentSpeakingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Refs for audio playback
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioPlayerNodeRef = useRef<AudioWorkletNode | null>(null);
  const audioWorkletLoadedRef = useRef<boolean>(false);

  // Initialize audio player with better error handling and debugging
  const initializeAudioPlayer = useCallback(async () => {
    if (audioContextRef.current && audioPlayerNodeRef.current) {
      console.log('Audio player already initialized');
      
      // Make sure the audio context is resumed
      if (audioContextRef.current.state === 'suspended') {
        try {
          await audioContextRef.current.resume();
          console.log('AudioContext resumed successfully');
        } catch (error) {
          console.error('Failed to resume AudioContext:', error);
        }
      }
      return;
    }
    
    try {
      console.log('Initializing audio player...');
      // Use 24000 Hz sample rate to match the agent's audio generation
      const context = new AudioContext({ sampleRate: 24000 });
      audioContextRef.current = context;
      
      // Only load worklet modules if not already loaded
      if (!audioWorkletLoadedRef.current) {
        console.log('Loading audio worklet modules...');
        // Load only the player processor for audio playback
        await context.audioWorklet.addModule('/pcm-player-processor.js');
        audioWorkletLoadedRef.current = true;
        console.log('Audio worklet modules loaded successfully');
      }
      
      // Create the player node using the pcm-player-processor
      const playerNode = new AudioWorkletNode(context, 'pcm-player-processor');
      audioPlayerNodeRef.current = playerNode;
      
      // Connect the player node to the audio context destination (speakers)
      playerNode.connect(context.destination);
      console.log('Audio player initialized successfully and connected to speakers');
      
      // Skip test tone for cleaner experience
      
    } catch (error) {
      console.error('Failed to initialize audio player:', error);
      setIsAudioEnabled(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;

    // --- Fetch chat history when the session ID is available ---
    const fetchHistory = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/chat/history/${userId}`);
        if (!response.ok) {
          // Don't throw an error for 404, it just means it's a new session
          if (response.status === 404) {
            setMessages([]);
            return;
          }
          throw new Error('Failed to fetch history');
        }
        const history: Omit<ChatMessage, 'id'>[] = await response.json();
        
        // Add unique IDs for React keys
        const messagesWithIds = history.map((msg, index) => ({
          ...msg,
          id: `hist_${index}_${Date.now()}`
        }));
        
        setMessages(messagesWithIds);
      } catch (error) {
        console.error("Could not fetch chat history:", error);
        setMessages([]); // Start with an empty chat on error
      }
    };

    fetchHistory();
    
    // Initialize audio player immediately
    initializeAudioPlayer().catch(err => {
      console.error('Error in audio player initialization:', err);
      setIsAudioEnabled(false);
    });

    // Connect to the WebSocket with audio mode enabled
    const socket = new WebSocket(`${WEBSOCKET_URL}${userId}?is_audio=true`);
    ws.current = socket;

    socket.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    };

    socket.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    };

    socket.onmessage = (event) => {
      const receivedMessage: WebSocketMessage = JSON.parse(event.data);

      if (receivedMessage.turn_complete) {
        streamingMessageRef.current = null;
        // Quand le tour est complet, on arrête l'état "agent speaking" après un court délai
        if (agentSpeakingTimerRef.current) {
          clearTimeout(agentSpeakingTimerRef.current);
        }
        agentSpeakingTimerRef.current = setTimeout(() => {
          setIsAgentSpeaking(false);
        }, 500);
        return;
      }

      // Handle incoming AUDIO stream from the agent
      if (receivedMessage.mime_type === 'audio/pcm' && receivedMessage.data && isAudioEnabled) {
        try {
          // L'agent parle lorsqu'il envoie de l'audio
          setIsAgentSpeaking(true);
          
          // Réinitialiser le timer à chaque réception d'audio
          if (agentSpeakingTimerRef.current) {
            clearTimeout(agentSpeakingTimerRef.current);
          }
          
          // Si pas d'audio pendant 300ms, on considère que l'agent a terminé de parler
          agentSpeakingTimerRef.current = setTimeout(() => {
            setIsAgentSpeaking(false);
          }, 300);
          
          // Ensure AudioContext is in running state
          if (audioContextRef.current?.state === 'suspended') {
            audioContextRef.current.resume().catch(err => 
              console.error('Failed to resume AudioContext:', err)
            );
          }
          
          // Make sure we have an audio player node
          if (!audioPlayerNodeRef.current) {
            console.warn('Audio player node not initialized, reinitializing...');
            initializeAudioPlayer();
            return; // Skip this audio chunk, we'll catch the next one
          }
          
          console.log('Received audio data chunk, length:', receivedMessage.data.length);
          
          // Decode Base64 to Uint8Array
          const audioData = atob(receivedMessage.data);
          const audioBuffer = new Uint8Array(audioData.length);
          for (let i = 0; i < audioData.length; i++) {
            audioBuffer[i] = audioData.charCodeAt(i);
          }
          
          // Send the audio buffer to the player worklet
          audioPlayerNodeRef.current.port.postMessage(audioBuffer.buffer);
          console.log('Audio data sent to player worklet');
        } catch (error) {
          console.error('Error processing audio data:', error);
        }
        return; // Stop processing this message as text
      }

      // Handle incoming TEXT stream from the agent
      if (receivedMessage.mime_type === 'text/plain' && receivedMessage.data) {
        const newTextPart = receivedMessage.data;

        setMessages(prevMessages => {
          if (streamingMessageRef.current) {
            const updatedText = streamingMessageRef.current.text + newTextPart;
            streamingMessageRef.current = { ...streamingMessageRef.current, text: updatedText };
            
            return prevMessages.map(msg => 
              msg.id === streamingMessageRef.current!.id ? streamingMessageRef.current : msg
            );
          } else {
            const newAgentMessage: ChatMessage = {
              id: `agent_${Date.now()}`,
              sender: 'agent',
              text: newTextPart,
            };
            streamingMessageRef.current = newAgentMessage;
            return [...prevMessages, newAgentMessage];
          }
        });
      }
    };

    return () => {
      socket.close();
      // Don't close AudioContext here as it might be used by useAudioStream
      // Just disconnect the player node
      audioPlayerNodeRef.current = null;
      
      // Nettoyage du timer
      if (agentSpeakingTimerRef.current) {
        clearTimeout(agentSpeakingTimerRef.current);
      }
    };
  }, [userId, initializeAudioPlayer, isAudioEnabled]);

  // Generic function to send any data payload to the WebSocket
  const sendData = useCallback((payload: { mime_type: string; data: string }) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(payload));
    } else {
      console.error('WebSocket is not connected.');
    }
  }, []);

  // Specific function for sending a text message
  const sendTextMessage = useCallback((text: string) => {
    if (text.trim().length === 0) return;

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text,
    };
    setMessages(prev => [...prev, userMessage]);
    streamingMessageRef.current = null;

    sendData({
      mime_type: "text/plain",
      data: text,
    });
  }, [sendData]);

  // Function for sending files with optional text
  const sendFileMessage = useCallback((fileData: { mimeType: string; base64Data: string; fileName: string }, text?: string) => {
    // Create user message showing the file and text
    const displayText = text ? `${text}\n📎 ${fileData.fileName}` : `📎 ${fileData.fileName}`;
    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: displayText,
    };
    setMessages(prev => [...prev, userMessage]);
    streamingMessageRef.current = null;

    // Send accompanying text first if provided
    if (text && text.trim()) {
      sendData({
        mime_type: "text/plain",
        data: text,
      });
    }

    // Then send file data to agent
    sendData({
      mime_type: fileData.mimeType,
      data: fileData.base64Data,
    });
  }, [sendData]);

  // Toggle audio playback
  const toggleAudio = useCallback(() => {
    setIsAudioEnabled(prev => !prev);
  }, []);

  return { 
    isConnected, 
    messages, 
    sendTextMessage, 
    sendFileMessage,
    sendData, 
    isAudioEnabled, 
    toggleAudio,
    isAgentSpeaking
  };
};
