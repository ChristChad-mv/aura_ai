import { useState, useRef, useEffect } from "react";
import { ChatMessage } from "./ChatMessage";
import { MicrophoneButton } from "./MicrophoneButton";
import { VoiceOverlay } from "./VoiceOverlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, VolumeX, Volume2, RefreshCw } from "lucide-react";
import { useChatSocket } from "@/hooks/useChatSocket";
import { useAudioStream } from "@/hooks/useAudioStream";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

type MicState = "idle" | "listening" | "thinking";

export function ChatContainer() {
  // Get the persistent session ID
  const sessionId = useSession();

  // Pass the session ID to the chat socket hook
  const { messages, sendTextMessage, sendData, isConnected, isAudioEnabled, toggleAudio, isAgentSpeaking } = useChatSocket(sessionId);
  const { isRecording, startRecording, stopRecording } = useAudioStream(sendData);
  
  // État pour contrôler l'affichage de l'overlay vocal
  const [showVoiceOverlay, setShowVoiceOverlay] = useState(false);

  const [inputText, setInputText] = useState("");
  const [micPermissionGranted, setMicPermissionGranted] = useState<boolean | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);
  
  // Auto focus on input when connected
  useEffect(() => {
    if (isConnected && inputRef.current && !isRecording) {
      inputRef.current.focus();
    }
  }, [isConnected, isRecording]);
  
  // Check microphone permissions on component mount
  useEffect(() => {
    const checkMicrophonePermission = async () => {
      try {
        const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        setMicPermissionGranted(result.state === 'granted');
        
        // Listen for permission changes
        result.addEventListener('change', () => {
          setMicPermissionGranted(result.state === 'granted');
        });
      } catch (error) {
        console.error('Error checking microphone permission:', error);
        // If we can't query permissions, we'll try when the user clicks the button
        setMicPermissionGranted(null);
      }
    };
    
    checkMicrophonePermission();
  }, []);

  // Mettre à jour l'état de l'overlay vocal en fonction de l'état d'enregistrement
  useEffect(() => {
    if (isRecording) {
      setShowVoiceOverlay(true);
    }
  }, [isRecording]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    
    sendTextMessage(inputText);
    setInputText("");
    
    // Briefly show thinking state for better feedback
    setIsThinking(true);
    setTimeout(() => setIsThinking(false), 300);
  };

  // Handle microphone toggle with permission checks
  const handleMicToggle = async () => {
    if (isRecording) {
      stopRecording();
      setShowVoiceOverlay(false);
      // Focus on text input after stopping recording
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      try {
        // Request permission if not already granted
        if (micPermissionGranted !== true) {
          await navigator.mediaDevices.getUserMedia({ audio: true });
          setMicPermissionGranted(true);
        }
        
        await startRecording();
        setShowVoiceOverlay(true);
        toast({
          title: "Microphone active",
          description: "Speak now. Tap again to stop recording.",
          duration: 3000,
        });
      } catch (error) {
        console.error('Error starting recording:', error);
        setMicPermissionGranted(false);
        toast({
          title: "Microphone access denied",
          description: "Please allow microphone access to use voice features.",
          variant: "destructive",
        });
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Determine microphone state from the hook
  const getMicState = (): MicState => {
    if (isRecording) return "listening";
    if (isThinking) return "thinking";
    return "idle";
  };

  // Create new chat session
  const handleNewChat = () => {
    // Simply reload the page to start a new session
    window.location.reload();
  };

  // Gérer la fermeture de l'overlay vocal
  const handleCloseVoiceOverlay = () => {
    if (isRecording) {
      stopRecording();
    }
    setShowVoiceOverlay(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Voice Overlay */}
      <AnimatePresence>
        {showVoiceOverlay && (
          <VoiceOverlay 
            isActive={showVoiceOverlay} 
            isAgentSpeaking={isAgentSpeaking} 
            onClose={handleCloseVoiceOverlay} 
          />
        )}
      </AnimatePresence>
      
      {/* Header with controls */}
      <div className="flex justify-between items-center p-4 border-b bg-background/80 backdrop-blur sticky top-0 z-10 shrink-0">
        <h2 className="text-lg font-medium">Chat with Aura</h2>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleNewChat}
            className="flex items-center gap-1 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            New Chat
          </Button>
        </div>
      </div>
      
      {/* Messages Area - Takes available space and scrolls */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 min-h-0">
        <div className="space-y-6 max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[50vh] opacity-70 py-10">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-400 to-blue-500 flex items-center justify-center mb-6">
                <span className="text-4xl">🔮</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Welcome to Aura AI</h3>
              <p className="text-center text-muted-foreground max-w-md">
                Your intelligent assistant for email and calendar management. 
                Ask a question or use the microphone to start a conversation.
              </p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <ChatMessage
                    sender={message.sender}
                    text={message.text}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area - Fixed at bottom */}
      <div className="border-t border-border bg-card/50 backdrop-blur-sm p-4 md:p-6 shrink-0 sticky bottom-0 z-10">
        <div className="flex flex-col items-center gap-4 md:gap-6 max-w-4xl mx-auto">
          {/* Audio Controls Row */}
          <div className="flex items-center gap-4">
            <MicrophoneButton
              state={getMicState()}
              onToggle={handleMicToggle}
              isConnected={isConnected}
            />
            
            {/* Speaker Button - toggle audio playback */}
            <Button
              onClick={toggleAudio}
              className={`w-12 h-12 rounded-full p-0 transition-all duration-300 hover:scale-105 ${
                isAudioEnabled ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
              }`}
              variant="ghost"
              title={isAudioEnabled ? "Mute agent responses" : "Unmute agent responses"}
            >
              {isAudioEnabled ? (
                <Volume2 className="w-5 h-5 text-white" />
              ) : (
                <VolumeX className="w-5 h-5 text-white" />
              )}
            </Button>
          </div>

          {/* Text Input */}
          <div className="w-full flex gap-3">
            <Input
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={isConnected ? "Type your message or use the microphone..." : "Connecting to agent..."}
              className="flex-1 rounded-full px-4 py-3 border-2 focus:border-primary transition-colors"
              disabled={!isConnected || isRecording || !sessionId}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputText.trim() || !isConnected || isRecording || !sessionId}
              className="rounded-full w-12 h-12 p-0 gradient-primary shadow-glow hover:scale-105 transition-transform"
            >
              <Send className="w-4 h-4 text-white" />
            </Button>
          </div>
          
          {/* Connection status indicator */}
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-amber-500 animate-pulse'}`}></div>
            {isConnected ? "Connected to Aura AI" : "Connecting..."}
          </div>
        </div>
      </div>
    </div>
  );
}