import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

/**
 * Props for the ChatHeader component
 */
interface ChatHeaderProps {
  onNewChat: () => void;
}

/**
 * Chat header component with title and new chat button
 * Displays sticky header at top of chat interface
 * 
 * @param props - Component props
 * @param props.onNewChat - Callback when user clicks "New Chat" button
 * @returns Header with title and action button
 */
export function ChatHeader({ onNewChat }: ChatHeaderProps) {
  return (
    <div className="flex justify-between items-center p-4 border-b bg-background/80 backdrop-blur sticky top-0 z-10 shrink-0">
      <h2 className="text-lg font-medium">Chat with Aura</h2>
      <div className="flex items-center gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onNewChat}
          className="flex items-center gap-1 text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          New Chat
        </Button>
      </div>
    </div>
  );
}
