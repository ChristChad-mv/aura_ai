import { useState, useRef, useEffect } from "react";
import { ChatMessage } from "./ChatMessage";
import { MicrophoneButton } from "./MicrophoneButton";
import { VoiceOverlay } from "./VoiceOverlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, VolumeX, Volume2, RefreshCw, Paperclip, Mic, MicOff, X, FileImage } from "lucide-react";
import { useChatSocket } from "@/hooks/useChatSocket";
import { useAudioStream } from "@/hooks/useAudioStream";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";

type MicState = "idle" | "listening" | "thinking";

export function ChatContainer() {
  const { user } = useAuth();

  // Pass the session ID to the chat socket hook
  const { 
    messages, 
    sendTextMessage, 
    sendFileMessage,
    sendData, 
    isConnected, 
    isAudioEnabled, 
    toggleAudio, 
    isAgentSpeaking 
  } = useChatSocket(user.id);

  const { isRecording, startRecording, stopRecording } = useAudioStream(sendData);
  const { selectedFile, isProcessing, handleFileSelect, clearFile } = useFileUpload();
  
  // État pour contrôler l'affichage de l'overlay vocal
  const [showVoiceOverlay, setShowVoiceOverlay] = useState(false);

  const [inputText, setInputText] = useState("");
  const [micPermissionGranted, setMicPermissionGranted] = useState<boolean | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
    // Check if we have text or file to send
    if (!inputText.trim() && !selectedFile) return;
    
    if (selectedFile) {
      // Send file with optional text
      sendFileMessage({
        mimeType: selectedFile.mimeType,
        base64Data: selectedFile.base64Data,
        fileName: selectedFile.file.name,
      }, inputText.trim() || undefined);
    } else {
      // Send text only
      sendTextMessage(inputText);
    }
     
    setInputText("");
    clearFile();
  };

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    // Clear the file input value to allow selecting the same file again
    e.target.value = '';
  };

  // Handle file attachment button click
  const handleAttachFile = () => {
    fileInputRef.current?.click();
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
          title: "Voice recording started",
          description: "Speak now. Click again to stop.",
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
        <div className="max-w-4xl mx-auto">
          {/* Simple input row like the example */}
          <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 px-4 py-2 shadow-sm">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileInputChange}
              className="hidden"
              accept="image/*,.pdf,.doc,.docx,.txt"
            />
            
            {/* Add button (like + in the example) */}
            <Button
              onClick={handleAttachFile}
              disabled={!isConnected || isRecording || !user.id}
              variant="ghost"
              size="sm"
              className="rounded-full w-8 h-8 p-0 text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              title="Attach file"
            >
              <Paperclip className="w-4 h-4" />
            </Button>
            
            {/* File preview (if file selected) */}
            {selectedFile && (
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-full">
                {selectedFile.preview ? (
                  <img 
                    src={selectedFile.preview} 
                    alt={selectedFile.file.name}
                    className="w-6 h-6 rounded object-cover"
                  />
                ) : (
                  <FileImage className="w-4 h-4 text-gray-500" />
                )}
                <span className="text-sm text-gray-600 dark:text-gray-300 max-w-32 truncate">
                  {selectedFile.file.name}
                </span>
                <Button
                  onClick={clearFile}
                  variant="ghost"
                  size="sm"
                  className="w-4 h-4 p-0 text-gray-400 hover:text-gray-600"
                  title="Remove file"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            )}
            
            <Input
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={selectedFile ? `File: ${selectedFile.file.name} - Type message...` : "Ask anything"}
              className="flex-1 border-0 bg-transparent focus:ring-0 focus:outline-none text-gray-900 dark:text-gray-100 placeholder:text-gray-500"
              disabled={!isConnected || isRecording || !user.id}
            />
            
            {/* Voice Recording Button */}
            <Button
              onClick={handleMicToggle}
              disabled={!isConnected || !user.id}
              variant="ghost"
              size="sm"
              className={`rounded-full w-8 h-8 p-0 transition-all ${
                isRecording ? 'text-red-500 animate-pulse' : 'text-gray-500 hover:text-gray-700'
              }`}
              title={isRecording ? "Stop voice recording" : "Start voice recording"}
            >
              {isRecording ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </Button>

            {/* Audio waves button (like in example) */}
            <Button
              onClick={toggleAudio}
              disabled={!isConnected}
              variant="ghost"
              size="sm"
              className={`rounded-full w-8 h-8 p-0 transition-all ${
                isAudioEnabled ? 'text-gray-700' : 'text-gray-400'
              }`}
              title={isAudioEnabled ? "Audio enabled" : "Audio disabled"}
            >
              {/* Audio waves icon like in the example */}
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 12h3l3-9 6 18 3-9h3"/>
              </svg>
            </Button>
            
            {/* Show send button when we have text OR file */}
            {(inputText.trim() || selectedFile) && (
              <Button
                onClick={handleSendMessage}
                disabled={(!inputText.trim() && !selectedFile) || !isConnected || isRecording}
                variant="ghost"
                size="sm"
                className="rounded-full w-8 h-8 p-0 text-blue-500 hover:text-blue-600 transition-all"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}