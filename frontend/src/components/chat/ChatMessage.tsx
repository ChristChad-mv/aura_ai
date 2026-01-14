import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { User, Sparkles } from "lucide-react";

/**
 * Props for the ChatMessage component
 */
interface ChatMessageProps {
  sender: "user" | "agent";
  text: string;
}

/**
 * Chat message component with sender avatar and message bubble
 * Displays messages differently based on sender (user vs agent)
 * 
 * User messages:
 * - Aligned to the right with gradient background
 * - Purple/indigo color scheme
 * - Avatar on the right side
 * 
 * Agent messages:
 * - Aligned to the left with bordered card
 * - Blue/cyan color scheme
 * - Avatar on the left side
 * 
 * @param props - Component props
 * @param props.sender - Message sender type ("user" or "agent")
 * @param props.text - Message text content (supports line breaks)
 * @returns Formatted message with avatar and bubble
 */
export function ChatMessage({ sender, text }: ChatMessageProps) {
  const isUser = sender === "user";
  
  return (
    <div className={cn(
      "flex gap-3 items-start",
      isUser ? "flex-row-reverse" : "flex-row"
    )}>
      {/* Avatar */}
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-md",
        isUser 
          ? "bg-gradient-to-br from-indigo-500 to-purple-600" 
          : "bg-gradient-to-br from-blue-500 to-cyan-600"
      )}>
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Sparkles className="w-4 h-4 text-white" />
        )}
      </div>
      
      {/* Message bubble */}
      <div className={cn(
        "rounded-2xl py-2.5 px-4 max-w-[75%] shadow-sm",
        isUser 
          ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-tr-md" 
          : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-tl-md"
      )}>
        <p className={cn(
          "text-sm leading-relaxed whitespace-pre-wrap break-words",
          isUser ? "text-white" : "text-gray-900 dark:text-gray-100"
        )}>
          {text}
        </p>
      </div>
    </div>
  );
}