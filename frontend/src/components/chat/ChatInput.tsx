import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Paperclip, Mic, MicOff, X, FileImage } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { MentionedFileBadge } from "./MentionedFileBadge";

/**
 * Interface for mentioned file mapping
 */
interface MentionedFileMapping {
  displayName: string;
  gcsPath: string;
}

/**
 * Interface for selected file data
 */
interface SelectedFile {
  file: File;
  preview?: string;
  mimeType: string;
  base64Data: string;
}

/**
 * Props for the ChatInput component
 */
interface ChatInputProps {
  inputText: string;
  setInputText: (text: string) => void;
  inputRef: React.RefObject<HTMLInputElement>;
  fileInputRef: React.RefObject<HTMLInputElement>;
  isConnected: boolean;
  isRecording: boolean;
  userId: string;
  selectedFile: SelectedFile | null;
  mentionedFiles: MentionedFileMapping[];
  onKeyDown: (e: React.KeyboardEvent) => void;
  onSendMessage: () => void;
  onAttachFile: () => void;
  onFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearFile: () => void;
  onRemoveMentionedFile: (index: number) => void;
  onMicToggle: () => void;
}

/**
 * Chat input area component
 * Contains all input controls: text input, file attachment, voice recording, send button
 * Also displays badges for mentioned files
 * 
 * Features:
 * - Text input with @ mentions support
 * - File attachment preview
 * - Voice recording toggle
 * - Send button (shown when content is available)
 * - Mentioned files badges with remove buttons
 * 
 * @param props - Component props
 * @returns Input area with all controls
 */
export function ChatInput({
  inputText,
  setInputText,
  inputRef,
  fileInputRef,
  isConnected,
  isRecording,
  userId,
  selectedFile,
  mentionedFiles,
  onKeyDown,
  onSendMessage,
  onAttachFile,
  onFileInputChange,
  onClearFile,
  onRemoveMentionedFile,
  onMicToggle,
}: ChatInputProps) {
  const hasContent = inputText.trim() || selectedFile || mentionedFiles.length > 0;

  return (
    <div className="border-t border-border bg-card/50 backdrop-blur-sm p-4 md:p-6 shrink-0 sticky bottom-0 z-10">
      <div className="max-w-4xl mx-auto">
        {/* Display badges for mentioned files */}
        {mentionedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            <AnimatePresence>
              {mentionedFiles.map((file, index) => (
                <MentionedFileBadge
                  key={`${file.gcsPath}-${index}`}
                  fileName={file.displayName}
                  onRemove={() => onRemoveMentionedFile(index)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Input row */}
        <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 px-4 py-2 shadow-sm">
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            onChange={onFileInputChange}
            className="hidden"
            accept="image/*,.pdf,.doc,.docx,.txt"
          />
          
          {/* Attach file button */}
          <Button
            onClick={onAttachFile}
            disabled={!isConnected || isRecording || !userId}
            variant="ghost"
            size="sm"
            className="rounded-full w-8 h-8 p-0 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
            title="Attach file"
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          
          {/* File preview */}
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
                onClick={onClearFile}
                variant="ghost"
                size="sm"
                className="w-4 h-4 p-0 text-gray-400 hover:text-gray-600"
                title="Remove file"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}
          
          {/* Multiline text input */}
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            value={inputText}
            onChange={e => {
              setInputText(e.target.value);
              // Auto-resize
              const el = e.target as HTMLTextAreaElement;
              el.style.height = 'auto';
              el.style.height = Math.min(el.scrollHeight, 3 * 24) + 'px'; // 3 lignes max (24px env. par ligne)
            }}
            onKeyDown={e => {
              // Tab+Entrée = retour à la ligne
              if (e.key === 'Enter' && e.shiftKey) {
                e.preventDefault();
                const target = e.target as HTMLTextAreaElement;
                const start = target.selectionStart;
                const end = target.selectionEnd;
                setInputText(
                  inputText.substring(0, start) + '\n' + inputText.substring(end)
                );
                // Remettre le curseur après le saut de ligne
                setTimeout(() => {
                  target.selectionStart = target.selectionEnd = start + 1;
                }, 0);
              } else if (e.key === 'Enter' && !e.shiftKey) {
                // Entrée simple = envoyer
                e.preventDefault();
                onSendMessage();
              } else if (e.key === 'Tab') {
                // Tab = insérer tabulation
                e.preventDefault();
                const target = e.target as HTMLTextAreaElement;
                const start = target.selectionStart;
                const end = target.selectionEnd;
                setInputText(
                  inputText.substring(0, start) + '\t' + inputText.substring(end)
                );
                setTimeout(() => {
                  target.selectionStart = target.selectionEnd = start + 1;
                }, 0);
              }
              // Autres touches: rien de spécial
            }}
            placeholder={selectedFile ? `File: ${selectedFile.file.name} - Type message...` : "Ask anything (@ for mentions)"}
            className="flex-1 border-0 bg-transparent focus:ring-0 focus:outline-none text-gray-900 dark:text-gray-100 placeholder:text-gray-500 resize-none min-h-[24px] max-h-[72px] py-1 overflow-hidden"
            disabled={!isConnected || isRecording || !userId}
            rows={1}
            style={{ minHeight: 24, maxHeight: 72, overflow: 'hidden' }}
            spellCheck={true}
            autoComplete="off"
          />
          
          {/* Voice recording button */}
          <Button
            onClick={onMicToggle}
            disabled={!isConnected || !userId}
            variant="ghost"
            size="sm"
            className={`rounded-full w-8 h-8 p-0 transition-all ${
              isRecording ? 'text-red-500 animate-pulse' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
            title={isRecording ? "Stop voice recording" : "Start voice recording"}
          >
            {isRecording ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </Button>
          
          {/* Send button - shown when content is available */}
          {hasContent && (
            <Button
              onClick={onSendMessage}
              disabled={!hasContent || !isConnected || isRecording}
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
  );
}
