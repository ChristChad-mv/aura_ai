import { useState, useEffect, useRef, useCallback } from 'react';
import { config } from '@/lib/config';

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

const API_BASE_URL = config.apiUrl;
const WEBSOCKET_URL = config.wsUrl;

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
  const [isAgentTyping, setIsAgentTyping] = useState(false); // For showing typing indicator
  const [isAudioMode, setIsAudioMode] = useState(false); // Track if we're in audio mode
  const ws = useRef<WebSocket | null>(null);
  const streamingMessageRef = useRef<ChatMessage | null>(null);
  const accumulatedTextRef = useRef<string>(''); // Accumulate text chunks before displaying
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const agentSpeakingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const historyFetchedRef = useRef(false); // Prevent multiple history fetches
  const lastProcessedChunkRef = useRef<string>(''); // Track last processed chunk to avoid duplicates
  const messageTimeoutRef = useRef<NodeJS.Timeout | null>(null); // Timeout to finalize streaming message

  // Refs for audio playback
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioPlayerNodeRef = useRef<AudioWorkletNode | null>(null);
  const audioWorkletLoadedRef = useRef<boolean>(false);

  // Initialize audio player (only called when entering audio mode)
  const initializeAudioPlayer = useCallback(async () => {
    if (audioContextRef.current && audioPlayerNodeRef.current) {
      // Make sure the audio context is resumed
      if (audioContextRef.current.state === 'suspended') {
        try {
          await audioContextRef.current.resume();
        } catch (error) {
          console.error('Failed to resume AudioContext:', error);
        }
      }
      return;
    }
    
    try {
      // Use 24000 Hz sample rate to match the agent's audio generation
      const context = new AudioContext({ sampleRate: 24000 });
      audioContextRef.current = context;
      
      // Only load worklet modules if not already loaded
      if (!audioWorkletLoadedRef.current) {
        // Load only the player processor for audio playback
        await context.audioWorklet.addModule('/pcm-player-processor.js');
        audioWorkletLoadedRef.current = true;
      }
      
      // Create the player node using the pcm-player-processor
      const playerNode = new AudioWorkletNode(context, 'pcm-player-processor');
      audioPlayerNodeRef.current = playerNode;
      
      // Connect the player node to the audio context destination (speakers)
      playerNode.connect(context.destination);
      
    } catch (error) {
      console.error('Failed to initialize audio player:', error);
      setIsAudioEnabled(false);
    }
  }, []);

  // Fetch chat history once
  useEffect(() => {
    if (!userId || historyFetchedRef.current) return;

    const fetchHistory = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/chat/history/${userId}`);
        if (!response.ok) {
          if (response.status === 404) {
            setMessages([]);
            return;
          }
          throw new Error('Failed to fetch history');
        }
        const history: Omit<ChatMessage, 'id'>[] = await response.json();
        
        const messagesWithIds = history.map((msg, index) => ({
          ...msg,
          id: `hist_${index}_${Date.now()}`
        }));
        
        setMessages(messagesWithIds);
        historyFetchedRef.current = true;
      } catch (error) {
        console.error("Could not fetch chat history:", error);
        setMessages([]);
      }
    };

    fetchHistory();
  }, [userId]);

  // WebSocket connection effect - SINGLE CONNECTION, no reconnection on mode change
  useEffect(() => {
    if (!userId) return;

    // Connect to the WebSocket ONCE in text mode (we'll switch modes via messages)
    const socket = new WebSocket(`${WEBSOCKET_URL}${userId}?is_audio=false`);
    ws.current = socket;

    socket.onopen = () => {
      setIsConnected(true);
    };

    socket.onclose = () => {
      setIsConnected(false);
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    socket.onmessage = (event) => {
      const receivedMessage: WebSocketMessage = JSON.parse(event.data);

      if (receivedMessage.turn_complete) {
        // Clear the message finalization timeout
        if (messageTimeoutRef.current) {
          clearTimeout(messageTimeoutRef.current);
          messageTimeoutRef.current = null;
        }
        
        // Hide typing indicator first
        setIsAgentTyping(false);
        
        // Finalize any accumulated text as a complete message after indicator fades
        if (accumulatedTextRef.current) {
          const finalText = accumulatedTextRef.current;
          setTimeout(() => {
            setMessages(prev => [...prev, {
              id: `agent_${Date.now()}`,
              sender: 'agent',
              text: finalText
            }]);
            accumulatedTextRef.current = '';
          }, 300); // Wait for typing indicator to fade out
        }
        
        streamingMessageRef.current = null;
        lastProcessedChunkRef.current = ''; // Reset for next turn
        // Quand le tour est complet, on arrête l'état "agent speaking" après un court délai
        if (agentSpeakingTimerRef.current) {
          clearTimeout(agentSpeakingTimerRef.current);
        }
        agentSpeakingTimerRef.current = setTimeout(() => {
          setIsAgentSpeaking(false);
        }, 500);
        return;
      }

      // Handle incoming AUDIO stream from the agent (only in audio mode)
      if (receivedMessage.mime_type === 'audio/pcm' && receivedMessage.data && isAudioMode && isAudioEnabled) {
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
          
          // Decode Base64 to Uint8Array
          const audioData = atob(receivedMessage.data);
          const audioBuffer = new Uint8Array(audioData.length);
          for (let i = 0; i < audioData.length; i++) {
            audioBuffer[i] = audioData.charCodeAt(i);
          }
          
          // Send the audio buffer to the player worklet
          audioPlayerNodeRef.current.port.postMessage(audioBuffer.buffer);
        } catch (error) {
          console.error('Error processing audio data:', error);
        }
        return; // Stop processing this message as text
      }

      // Handle incoming TEXT stream from the agent
      if (receivedMessage.mime_type === 'text/plain' && receivedMessage.data) {
        const newTextPart = receivedMessage.data;
        console.log('📥 Received text chunk:', newTextPart);
        
        // Skip if this is the exact same chunk we just processed
        if (newTextPart === lastProcessedChunkRef.current) {
          console.log('⚠️ Duplicate chunk detected, skipping!');
          return;
        }
        
        lastProcessedChunkRef.current = newTextPart;

        // Show "thinking/typing" indicator when receiving chunks
        setIsAgentSpeaking(true);
        setIsAgentTyping(true); // Show typing indicator

        // Clear any existing timeout - we got a new chunk
        if (messageTimeoutRef.current) {
          clearTimeout(messageTimeoutRef.current);
        }

        // Just accumulate the text, don't display yet
        accumulatedTextRef.current += newTextPart;
        console.log('📝 Accumulated text so far:', accumulatedTextRef.current);

        // Set timeout to finalize message after 1.5 seconds of no new chunks
        // When timeout triggers, we display the complete accumulated message
        messageTimeoutRef.current = setTimeout(() => {
          console.log('✅ Message complete, preparing to display:', accumulatedTextRef.current);
          
          const finalText = accumulatedTextRef.current;
          
          // First, hide the typing indicator
          setIsAgentTyping(false);
          
          // Then, after a short delay, display the message for smooth transition
          setTimeout(() => {
            if (finalText) {
              setMessages(prev => [...prev, {
                id: `agent_${Date.now()}`,
                sender: 'agent',
                text: finalText
              }]);
            }
            
            // Hide agent speaking state
            setIsAgentSpeaking(false);
            
            // Reset for next message
            accumulatedTextRef.current = '';
            streamingMessageRef.current = null;
            lastProcessedChunkRef.current = '';
          }, 300); // 300ms delay for smooth fade out of typing indicator
        }, 1500);
      }
    };

    return () => {
      socket.close();
      
      // Nettoyage du timer
      if (agentSpeakingTimerRef.current) {
        clearTimeout(agentSpeakingTimerRef.current);
      }
      
      // Nettoyage du timeout de message
      if (messageTimeoutRef.current) {
        clearTimeout(messageTimeoutRef.current);
      }
    };
  }, [userId, isAudioEnabled, initializeAudioPlayer, isAudioMode]);

  // Generic function to send any data payload to the WebSocket
  const sendData = useCallback((payload: { mime_type: string; data: string }) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(payload));
    } else {
      console.error('WebSocket is not connected.');
    }
  }, []);

  // Send mode switch control message to backend
  const switchMode = useCallback((audioMode: boolean) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      const controlMessage = {
        action: 'switch_mode',
        is_audio: audioMode
      };
      ws.current.send(JSON.stringify(controlMessage));
    }
  }, []);

  // Enable audio mode - initializes audio player and tells backend to switch
  const enableAudioMode = useCallback(async () => {
    try {
      // Initialize audio player first
      await initializeAudioPlayer();
      // Switch to audio mode locally
      setIsAudioMode(true);
      // Tell backend to switch to audio mode
      switchMode(true);
    } catch (error) {
      console.error('Failed to enable audio mode:', error);
      throw error;
    }
  }, [initializeAudioPlayer, switchMode]);

  // Disable audio mode - tells backend to switch back to text mode
  const disableAudioMode = useCallback(() => {
    setIsAudioMode(false);
    setIsAgentSpeaking(false);
    
    // Clear any pending timers
    if (agentSpeakingTimerRef.current) {
      clearTimeout(agentSpeakingTimerRef.current);
    }
    
    // Tell backend to switch to text mode
    switchMode(false);
  }, [switchMode]);

  // Specific function for sending a text message
  const sendTextMessage = useCallback((text: string, displayText?: string) => {
    if (text.trim().length === 0) return;

    // ✅ Utiliser displayText pour l'UI si fourni, sinon utiliser text
    const messageToDisplay = displayText || text;

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: messageToDisplay, // ✅ Afficher la version "propre" à l'utilisateur
    };
    setMessages(prev => [...prev, userMessage]);
    streamingMessageRef.current = null;

    // ✅ Envoyer la version avec gcs_path au WebSocket
    sendData({
      mime_type: "text/plain",
      data: text, // ✅ Version complète avec gcs_path pour l'agent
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

  // Cleanup audio resources on unmount
  useEffect(() => {
    return () => {
      if (audioPlayerNodeRef.current) {
        audioPlayerNodeRef.current.disconnect();
        audioPlayerNodeRef.current = null;
      }
      // Don't close AudioContext as it might be shared with useAudioStream
    };
  }, []);

  return { 
    isConnected, 
    messages, 
    sendTextMessage, 
    sendFileMessage,
    sendData, 
    isAgentSpeaking,
    isAgentTyping, // Export the typing indicator state
    isAudioMode,
    enableAudioMode,
    disableAudioMode,
  };
};
