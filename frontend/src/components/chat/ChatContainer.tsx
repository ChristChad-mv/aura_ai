import { useState, useRef, useEffect } from "react";
import { ChatMessage } from "./ChatMessage";
import { ChatHeader } from "./ChatHeader";
import { ChatWelcome } from "./ChatWelcome";
import { ChatInput } from "./ChatInput";
import { VoiceOverlay } from "./VoiceOverlay";
import { TypingIndicator } from "./TypingIndicator";
import { MentionDropdown } from "./MentionDropdown";
import { MentionOption, defaultMentionOptions, createFileOptions } from "./mentionHelpers";
import { useChatSocket } from "@/hooks/useChatSocket";
import { useAudioStream } from "@/hooks/useAudioStream";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useLibrary, SimpleLibraryFile } from "@/hooks/useLibrary";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";

/**
 * Interface for mapping mentioned files
 * Stores both display name (shown to user) and GCS path (sent to agent)
 */
interface MentionedFileMapping {
  displayName: string;
  gcsPath: string;
}

/**
 * Main chat container component
 * Handles text and voice conversations with the AI agent
 * 
 * Features:
 * - Text chat with streaming responses
 * - Voice recording and playback
 * - File attachments
 * - @mentions system for referencing documents, Gmail, Calendar
 * - Dual message rendering (user sees file names, agent receives GCS paths)
 * 
 * @returns Chat interface with input, messages, and voice overlay
 */
export function ChatContainer() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { 
    messages, 
    sendTextMessage, 
    sendFileMessage,
    sendData, 
    isConnected, 
    isAgentSpeaking,
    isAgentTyping,
    enableAudioMode,
    disableAudioMode,
  } = useChatSocket(user.id);

  const { isRecording, startRecording, stopRecording } = useAudioStream(sendData);
  const { selectedFile, handleFileSelect, clearFile } = useFileUpload();
  const { getAllUserFiles } = useLibrary();
  
  const [showVoiceOverlay, setShowVoiceOverlay] = useState(false);
  const [inputText, setInputText] = useState("");
  const [micPermissionGranted, setMicPermissionGranted] = useState<boolean | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionOptions, setMentionOptions] = useState<MentionOption[]>([]);
  const [selectedMentionIndex, setSelectedMentionIndex] = useState(0);
  const [mentionTriggerPos, setMentionTriggerPos] = useState({ top: 0, left: 0 });
  const [currentMentionType, setCurrentMentionType] = useState<"initial" | "doc" | null>(null);
  const [mentionSearchQuery, setMentionSearchQuery] = useState("");
  const [loadedFiles, setLoadedFiles] = useState<SimpleLibraryFile[]>([]);
  const [mentionedFiles, setMentionedFiles] = useState<MentionedFileMapping[]>([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);
  
  useEffect(() => {
    if (isConnected && inputRef.current && !isRecording) {
      inputRef.current.focus();
    }
  }, [isConnected, isRecording]);
  
  useEffect(() => {
    const checkMicrophonePermission = async () => {
      try {
        const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        setMicPermissionGranted(result.state === 'granted');
        
        result.addEventListener('change', () => {
          setMicPermissionGranted(result.state === 'granted');
        });
      } catch (error) {
        console.error('Error checking microphone permission:', error);
        setMicPermissionGranted(null);
      }
    };
    
    checkMicrophonePermission();
  }, []);

  useEffect(() => {
    if (isRecording) {
      setShowVoiceOverlay(true);
    }
  }, [isRecording]);

  /**
   * Detect @ mentions in input text
   * Triggers dropdown for @search, @doc, @gmail, @calendar
   * Supports file search when in @doc mode
   */
  useEffect(() => {
    if (!inputRef.current) return;

    const cursorPosition = inputRef.current.selectionStart || 0;
    const textBeforeCursor = inputText.slice(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf("@");
    
    if (lastAtIndex === -1) {
      setShowMentionDropdown(false);
      setCurrentMentionType(null);
      return;
    }

    const charBeforeAt = lastAtIndex > 0 ? textBeforeCursor[lastAtIndex - 1] : " ";
    if (charBeforeAt !== " " && lastAtIndex > 0) {
      setShowMentionDropdown(false);
      setCurrentMentionType(null);
      return;
    }

    const textAfterAt = textBeforeCursor.slice(lastAtIndex + 1);
    
    if (currentMentionType === "doc") {
      if (textAfterAt.startsWith("doc ")) {
        const searchQuery = textAfterAt.slice(4);
        
        setMentionSearchQuery(searchQuery);
        const fileOptions = createFileOptions(loadedFiles, searchQuery);
        
        setMentionOptions(fileOptions);
        setSelectedMentionIndex(0);
        setShowMentionDropdown(fileOptions.length > 0);
        
        const rect = inputRef.current.getBoundingClientRect();
        const dropdownHeight = 200;
        setMentionTriggerPos({
          top: rect.top - dropdownHeight,
          left: rect.left + 5,
        });
        return;
      }
    }

    if (textAfterAt.includes(" ") && currentMentionType !== "doc") {
      setShowMentionDropdown(false);
      setCurrentMentionType(null);
      return;
    }

    const rect = inputRef.current.getBoundingClientRect();
    const dropdownHeight = 200;
    setMentionTriggerPos({
      top: rect.top - dropdownHeight,
      left: rect.left + 5,
    });

    if (textAfterAt === "") {
      setShowMentionDropdown(true);
      setCurrentMentionType("initial");
      setMentionOptions(defaultMentionOptions);
      setSelectedMentionIndex(0);
      setMentionSearchQuery("");
      return;
    }

    const filtered = defaultMentionOptions.filter((opt) =>
      opt.label.toLowerCase().includes(textAfterAt.toLowerCase()) ||
      opt.value.toLowerCase().includes(textAfterAt.toLowerCase())
    );

    if (filtered.length > 0) {
      setShowMentionDropdown(true);
      setCurrentMentionType("initial");
      setMentionOptions(filtered);
      setSelectedMentionIndex(0);
      setMentionSearchQuery(textAfterAt);
    } else {
      setShowMentionDropdown(false);
      setCurrentMentionType(null);
    }
  }, [inputText, loadedFiles, currentMentionType]);

  /**
   * Handle mention option selection
   */
  const handleMentionSelect = async (option: MentionOption) => {
    if (!inputRef.current) return;

    const cursorPosition = inputRef.current.selectionStart || 0;
    const textBeforeCursor = inputText.slice(0, cursorPosition);
    const textAfterCursor = inputText.slice(cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf("@");
    
    if (option.value === "@doc") {
      const newText = textBeforeCursor.slice(0, lastAtIndex) + "@doc " + textAfterCursor;
      setInputText(newText);
      setCurrentMentionType("doc");
      
      const allFiles = await getAllUserFiles();
      setLoadedFiles(allFiles);
      
      const fileOptions = createFileOptions(allFiles, "");
      setMentionOptions(fileOptions);
      setSelectedMentionIndex(0);
      setMentionSearchQuery("");
      setShowMentionDropdown(fileOptions.length > 0);
      
      setTimeout(() => {
        if (inputRef.current) {
          const newCursorPos = lastAtIndex + 5;
          inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
          inputRef.current.focus();
        }
      }, 0);
      
      return;
    }

    if (option.type === "file") {
      const newFileMapping: MentionedFileMapping = {
        displayName: option.label,
        gcsPath: option.value,
      };
      
      setMentionedFiles((prev) => [...prev, newFileMapping]);
      
      const newText = textBeforeCursor.slice(0, lastAtIndex) + textAfterCursor;
      setInputText(newText);
      setShowMentionDropdown(false);
      setCurrentMentionType(null);
      
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.setSelectionRange(lastAtIndex, lastAtIndex);
          inputRef.current.focus();
        }
      }, 0);
      
      return;
    }

    const newText = textBeforeCursor.slice(0, lastAtIndex) + option.value + " " + textAfterCursor;
    setInputText(newText);
    setShowMentionDropdown(false);
    setCurrentMentionType(null);
    
    setTimeout(() => {
      if (inputRef.current) {
        const newCursorPos = lastAtIndex + option.value.length + 1;
        inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
        inputRef.current.focus();
      }
    }, 0);
  };

  const handleRemoveMentionedFile = (index: number) => {
    setMentionedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  /**
   * Build display message with file names for UI
   */
  const buildDisplayMessage = (): string => {
    let displayMessage = inputText.trim();
    
    if (mentionedFiles.length > 0) {
      const fileNames = mentionedFiles.map(f => `📄 ${f.displayName}`).join(" ");
      displayMessage = `${displayMessage} ${fileNames}`.trim();
    }
    
    return displayMessage;
  };

  /**
   * Build WebSocket message with GCS paths for agent
   */
  const buildWebSocketMessage = (): string => {
    let finalMessage = inputText.trim();
    
    if (mentionedFiles.length > 0) {
      const gcsPathsString = mentionedFiles.map(f => f.gcsPath).join(" ");
      finalMessage = `${finalMessage} ${gcsPathsString}`.trim();
    }
    
    return finalMessage;
  };

  /**
   * Handle keyboard navigation in mention dropdown
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showMentionDropdown) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedMentionIndex((prev) => 
          prev < mentionOptions.length - 1 ? prev + 1 : prev
        );
        return;
      }
      
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedMentionIndex((prev) => (prev > 0 ? prev - 1 : 0));
        return;
      }
      
      if ((e.key === "Enter" || e.key === "Tab") && mentionOptions.length > 0) {
        e.preventDefault();
        handleMentionSelect(mentionOptions[selectedMentionIndex]);
        return;
      }
      
      if (e.key === "Escape") {
        e.preventDefault();
        setShowMentionDropdown(false);
        setCurrentMentionType(null);
        return;
      }
    }
    
    if (e.key === "Enter" && !e.shiftKey && !showMentionDropdown) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  /**
   * Send message to AI agent
   */
  const handleSendMessage = () => {
    if (!inputText.trim() && !selectedFile && mentionedFiles.length === 0) return;
    
    const displayMessage = buildDisplayMessage();
    const websocketMessage = buildWebSocketMessage();
    
    if (selectedFile) {
      sendFileMessage({
        mimeType: selectedFile.mimeType,
        base64Data: selectedFile.base64Data,
        fileName: selectedFile.file.name,
      }, websocketMessage || undefined);
    } else {
      sendTextMessage(websocketMessage, displayMessage);
    }
     
    setInputText("");
    clearFile();
    setMentionedFiles([]);
    setShowMentionDropdown(false);
    setCurrentMentionType(null);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    e.target.value = '';
  };

  const handleAttachFile = () => {
    fileInputRef.current?.click();
  };

  /**
   * Toggle microphone recording
   */
  const handleMicToggle = async () => {
    if (isRecording) {
      stopRecording();
      setShowVoiceOverlay(false);
      disableAudioMode();
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      try {
        if (micPermissionGranted !== true) {
          await navigator.mediaDevices.getUserMedia({ audio: true });
          setMicPermissionGranted(true);
        }
        
        await enableAudioMode();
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

  const handleNewChat = () => {
    window.location.reload();
  };

  const handleCloseVoiceOverlay = () => {
    if (isRecording) {
      stopRecording();
      disableAudioMode();
    }
    setShowVoiceOverlay(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  /**
   * Handle suggestion click from welcome screen
   * Loads the suggested text into the input field and focuses it
   * 
   * @param text - Suggested text to load into input
   */
  const handleSuggestionClick = (text: string) => {
    setInputText(text);
    setTimeout(() => {
      inputRef.current?.focus();
      if (inputRef.current) {
        const length = text.length;
        inputRef.current.setSelectionRange(length, length);
      }
    }, 100);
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

      {/* Mention Dropdown */}
      <AnimatePresence>
        {showMentionDropdown && (
          <MentionDropdown
            position={mentionTriggerPos}
            options={mentionOptions}
            selectedIndex={selectedMentionIndex}
            onSelect={handleMentionSelect}
            searchQuery={mentionSearchQuery}
          />
        )}
      </AnimatePresence>
      
      {/* Header */}
      <ChatHeader onNewChat={handleNewChat} />
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 min-h-0">
        <div className="space-y-6 max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <ChatWelcome onSuggestionClick={handleSuggestionClick} />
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
              
              {/* Show typing indicator when agent is thinking/processing */}
              {isAgentTyping && !showVoiceOverlay && (
                <TypingIndicator />
              )}
            </AnimatePresence>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <ChatInput
        inputText={inputText}
        setInputText={setInputText}
        inputRef={inputRef}
        fileInputRef={fileInputRef}
        isConnected={isConnected}
        isRecording={isRecording}
        userId={user.id}
        selectedFile={selectedFile}
        mentionedFiles={mentionedFiles}
        onKeyDown={handleKeyDown}
        onSendMessage={handleSendMessage}
        onAttachFile={handleAttachFile}
        onFileInputChange={handleFileInputChange}
        onClearFile={clearFile}
        onRemoveMentionedFile={handleRemoveMentionedFile}
        onMicToggle={handleMicToggle}
      />
    </div>
  );
}