import { Send, Volume2, Loader2, Settings, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  type?: 'text' | 'suggestion' | 'insight';
  citations?: Array<{ content: string; source?: string }>;
}

interface ChatTabProps {
  messages: Message[];
  chatInput: string;
  setChatInput: (value: string) => void;
  handleSendMessage: () => void;
  handleKeyPress: (e: React.KeyboardEvent) => void;
  isAsking: boolean;
  isRecording: boolean;
  setIsRecording: (value: boolean) => void;
  chatEndRef: React.RefObject<HTMLDivElement>;
  getMessageIcon: (type?: string) => JSX.Element;
}

export const ChatTab = ({
  messages,
  chatInput,
  setChatInput,
  handleSendMessage,
  handleKeyPress,
  isAsking,
  isRecording,
  setIsRecording,
  chatEndRef,
  getMessageIcon,
}: ChatTabProps) => {
  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="px-4 py-3 border-b border-border bg-muted/30 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm">Study Assistant</h3>
            <p className="text-xs text-muted-foreground">
              Ask me anything about this material
            </p>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Chat Messages */}
      <ScrollArea className="flex-1 px-4 pt-4">
        <div className="space-y-6 pb-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.isUser ? 'flex-row-reverse justify-start' : ''}`}
            >
              <Avatar className="w-8 h-8 shrink-0">
                <AvatarFallback
                  className={
                    message.isUser
                      ? "bg-primary text-primary-foreground"
                      : "bg-gradient-to-br from-purple-500 to-pink-500 text-white"
                  }
                >
                  {message.isUser ? "You" : "AI"}
                </AvatarFallback>
              </Avatar>
              <div className={`flex-1 max-w-[85%]`}>
                <div
                  className={`inline-block rounded-2xl px-4 py-3 ${
                    message.isUser
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-card border border-border rounded-bl-sm"
                  }`}
                >
                  {!message.isUser ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                  )}
                  
                  {/* Citations */}
                  {message.citations && message.citations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Sources:</p>
                      <div className="space-y-1">
                        {message.citations.map((citation, idx) => (
                          <div key={idx} className="text-xs text-muted-foreground">
                            {citation.source ? (
                              <a 
                                href={citation.source} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="hover:text-primary underline"
                              >
                                [{idx + 1}] {citation.content}
                              </a>
                            ) : (
                              <span>[{idx + 1}] {citation.content}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1 px-2">
                  <p className="text-xs text-muted-foreground">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  {message.type === "suggestion" && (
                    <Badge variant="secondary" className="text-xs">
                      Tip
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {/* Thinking Indicator */}
          {isAsking && (
            <div className="flex gap-3">
              <Avatar className="w-8 h-8 shrink-0">
                <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                  AI
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 max-w-[85%]">
                <div className="inline-block rounded-2xl px-4 py-3 bg-card border border-border rounded-bl-sm">
                  <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-500 animate-pulse" />
                    <span className="text-sm text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={chatEndRef} />
        </div>
      </ScrollArea>

      {/* Quick Actions */}
      <div className="px-4 py-1.5 border-t border-border bg-muted/30 shrink-0">
        <div className="flex gap-2 flex-wrap">
          <Button variant="ghost" size="sm" className="text-xs h-7">
            Explain this page
          </Button>
          <Button variant="ghost" size="sm" className="text-xs h-7">
            Create flashcards
          </Button>
          <Button variant="ghost" size="sm" className="text-xs h-7">
            Generate quiz
          </Button>
        </div>
      </div>

      {/* Chat Input - FIXED AT VERY BOTTOM */}
      <div className="p-3 border-t border-border bg-card shrink-0">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => setIsRecording(!isRecording)}
          >
            <Volume2 className={`w-4 h-4 ${isRecording ? 'text-red-500' : ''}`} />
          </Button>
          <div className="flex-1">
            <Input
              placeholder="Ask anything about this material..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={handleKeyPress}
              className="h-9"
            />
          </div>
          <Button
            size="icon"
            onClick={handleSendMessage}
            disabled={!chatInput.trim() || isAsking}
            className="gradient-primary shadow-glow h-9 w-9"
          >
            {isAsking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        {isRecording && (
          <div className="flex items-center gap-2 mt-2 text-red-500">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <p className="text-xs">Recording... Tap to stop</p>
          </div>
        )}
      </div>
    </div>
  );
};

