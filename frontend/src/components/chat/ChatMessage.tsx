import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { User, Sparkles } from "lucide-react";

interface ChatMessageProps {
  sender: "user" | "agent";
  text: string;
}

export function ChatMessage({ sender, text }: ChatMessageProps) {
  return (
    <div className={cn(
      "flex gap-3 group",
      sender === "user" ? "flex-row-reverse" : "flex-row"
    )}>
      {/* Avatar */}
      <div className={cn(
        "w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0",
        sender === "user" 
          ? "bg-gradient-to-br from-indigo-400 to-purple-500" 
          : "bg-gradient-to-br from-blue-400 to-cyan-500"
      )}>
        {sender === "user" ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Sparkles className="w-4 h-4 text-white" />
        )}
      </div>
      
      {/* Message bubble */}
      <div className={cn(
        "rounded-2xl py-3 px-4 max-w-[80%] shadow-sm transition-all",
        sender === "user" 
          ? "bg-primary/10 rounded-tr-none text-right" 
          : "bg-card rounded-tl-none border border-border"
      )}>
        <p className="text-sm whitespace-pre-wrap">{text}</p>
      </div>
    </div>
  );
}