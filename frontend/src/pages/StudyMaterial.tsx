import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { config } from "@/lib/config";
import {
  MessageSquare,
  CreditCard,
  BookOpen,
  Podcast,
  FileText,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize,
  Volume2,
  Send,
  Paperclip,
  ArrowLeft,
  RotateCcw,
  Download,
  Share2,
  Bookmark,
  MoreVertical,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Heart,
  Settings,
  Eye,
  Lightbulb,
  Target,
  TrendingUp,
  Plus,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useLibrary, LibraryFile } from "@/hooks/useLibrary";
import { useToast } from "@/hooks/use-toast";
import { PDFViewer } from "@/components/pdf/PDFViewer";

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  type?: "text" | "suggestion" | "insight";
}

interface Flashcard {
  id: string;
  question: string;
  answer: string;
  difficulty: "easy" | "medium" | "hard";
  mastered: boolean;
}

const StudyMaterialContent = () => {
  const { materialId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getFileById } = useLibrary();

  // File state
  const [fileData, setFileData] = useState<LibraryFile | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string>("");
  const [loadingFile, setLoadingFile] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [chatInput, setChatInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [studyMode, setStudyMode] = useState<"read" | "focus" | "review">("read");
  const [isGeneratingPodcast, setIsGeneratingPodcast] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load file data on mount
  useEffect(() => {
    const loadFile = async () => {
      if (!materialId) {
        toast({
          title: "Error",
          description: "No file ID provided",
          variant: "destructive",
        });
        navigate("/study");
        return;
      }

      setLoadingFile(true);

      try {
        const file = await getFileById(materialId);

        if (!file) {
          toast({
            title: "File not found",
            description: "This file does not exist or has been deleted",
            variant: "destructive",
          });
          navigate("/study");
          return;
        }

        setFileData(file);

        // Use proxy for GCS URLs to handle CORS
        // Note: GCS signed URLs are already URL-encoded, so we pass them as-is
        if (file.gcs_url) {
          // Extract just the base URL without any existing query parameters
          const gcsUrl = file.gcs_url;
          // Pass the URL directly without additional encoding since it's already signed and encoded
          const proxyUrl = `${config.apiUrl}/proxy/pdf?url=${gcsUrl}`;
          setPdfUrl(proxyUrl);
        } else {
          toast({
            title: "Error",
            description: "File URL not available",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error loading file:", error);
        toast({
          title: "Error",
          description: "Failed to load file",
          variant: "destructive",
        });
        navigate("/study");
      } finally {
        setLoadingFile(false);
      }
    };

    loadFile();
  }, [materialId, getFileById, navigate, toast]);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content:
        "Hello! I'm ready to help you study this material. I can explain concepts, create flashcards, generate quizzes, or answer any questions you have.",
      isUser: false,
      timestamp: new Date(),
      type: "text",
    },
    {
      id: "2",
      content:
        "💡 **Study Tip**: I recommend starting by reviewing the main sections and asking me to explain any unfamiliar terms.",
      isUser: false,
      timestamp: new Date(),
      type: "suggestion",
    },
  ]);

  const [flashcards] = useState<Flashcard[]>([
    {
      id: "1",
      question: "What is parallel computing?",
      answer:
        "Parallel computing is the simultaneous use of multiple compute resources to solve a computational problem.",
      difficulty: "easy",
      mastered: false,
    },
    {
      id: "2",
      question: "What are the main benefits of parallel computing?",
      answer:
        "Faster execution, better resource utilization, and ability to solve larger problems.",
      difficulty: "medium",
      mastered: true,
    },
  ]);

  const [currentFlashcard, setCurrentFlashcard] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      content: chatInput,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages([...messages, newMessage]);
    setChatInput("");

    // Simulate AI response with more context-aware replies
    setTimeout(() => {
      const responses = [
        "I can help you understand that concept better. Let me break it down step by step...",
        "That's a great question! Based on the content in this document, here's what you need to know...",
        "I notice you're asking about a complex topic. Would you like me to create some flashcards to help you remember this?",
        "Let me find the relevant section in the document and explain it in simpler terms...",
      ];

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          content: responses[Math.floor(Math.random() * responses.length)],
          isUser: false,
          timestamp: new Date(),
          type: "text",
        },
      ]);
    }, 1000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const nextFlashcard = () => {
    setCurrentFlashcard((prev) => (prev + 1) % flashcards.length);
    setShowAnswer(false);
  };

  const prevFlashcard = () => {
    setCurrentFlashcard((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    setShowAnswer(false);
  };

  const toggleAudio = () => {
    setAudioPlaying(!audioPlaying);
  };

  const generatePodcast = () => {
    setIsGeneratingPodcast(true);
    // Simulate podcast generation
    setTimeout(() => {
      setIsGeneratingPodcast(false);
    }, 3000);
  };

  const getMessageIcon = (type?: string) => {
    switch (type) {
      case "suggestion":
        return <Lightbulb className="w-4 h-4 text-yellow-500" />;
      case "insight":
        return <Target className="w-4 h-4 text-blue-500" />;
      default:
        return null;
    }
  };

  const handlePdfLoadSuccess = (numPages: number) => {
    setTotalPages(numPages);
    toast({
      title: "PDF Loaded",
      description: `Successfully loaded ${numPages} pages`,
    });
  };

  const handlePdfLoadError = (error: Error) => {
    toast({
      title: "Error loading PDF",
      description: error.message,
      variant: "destructive",
    });
  };

  // Show loading state while file is being loaded
  if (loadingFile) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Loading study material...</p>
        </div>
      </div>
    );
  }

  // Show error if file data is missing
  if (!fileData) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <FileText className="w-12 h-12 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground">File not found</p>
          <Button onClick={() => navigate("/study")}>
            Back to Study Mode
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Document Viewer - Left Side */}
      <div className="flex-1 flex flex-col border-r border-border bg-muted/20 overflow-hidden">
        {/* Viewer Header */}
        <div className="h-16 border-b border-border bg-card px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/study")}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Study
            </Button>

            <Separator orientation="vertical" className="h-6" />

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <span className="text-sm font-medium min-w-[80px] text-center">
                {currentPage} / {totalPages || '...'}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages}
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>

            <Separator orientation="vertical" className="h-6" />

            {/* Display file name */}
            <div className="flex items-center gap-2 max-w-md">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium truncate">{fileData.original_name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setZoom(Math.max(50, zoom - 10))}>
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium w-16 text-center">{zoom}%</span>
              <Button variant="ghost" size="icon" onClick={() => setZoom(Math.min(200, zoom + 10))}>
                <ZoomIn className="w-4 h-4" />
              </Button>
            </div>

            <Separator orientation="vertical" className="h-6" />

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsBookmarked(!isBookmarked)}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-current text-primary" : ""}`} />
            </Button>
            
            <ThemeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => window.open(fileData.gcs_url, '_blank')}>
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Study Mode Toggle */}
        <div className="h-12 border-b border-border bg-card px-4 flex items-center gap-2">
          <span className="text-sm text-muted-foreground mr-2">Study Mode:</span>
          <div className="flex rounded-lg bg-muted p-1">
            {[
              { key: "read", label: "Read", icon: Eye },
              { key: "focus", label: "Focus", icon: Target },
              { key: "review", label: "Review", icon: RotateCcw },
            ].map(({ key, label, icon: Icon }) => (
              <Button
                key={key}
                variant={studyMode === key ? "default" : "ghost"}
                size="sm"
                onClick={() => setStudyMode(key as "read" | "focus" | "review")}
                className="gap-1 h-8"
              >
                <Icon className="w-3 h-3" />
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Document Display - PDF Viewer with react-pdf */}
        <div className="flex-1 overflow-auto bg-muted/50 flex items-center justify-center p-8">
          {fileData.mime_type.includes('pdf') && pdfUrl ? (
            <PDFViewer
              fileUrl={pdfUrl}
              currentPage={currentPage}
              zoom={zoom}
              onLoadSuccess={handlePdfLoadSuccess}
              onLoadError={handlePdfLoadError}
            />
          ) : (
            <Card className="p-12 text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Preview not available</h3>
              <p className="text-sm text-muted-foreground mb-4">
                This file type cannot be previewed in the browser
              </p>
              <Button onClick={() => window.open(fileData.gcs_url, '_blank')}>
                <Download className="w-4 h-4 mr-2" />
                Download File
              </Button>
            </Card>
          )}
        </div>

        {/* Page Navigation */}
        <div className="h-12 border-t border-border bg-card px-4 flex items-center justify-center gap-4">
          <span className="text-sm text-muted-foreground">Jump to page:</span>
          <Input
            type="number"
            min={1}
            max={totalPages}
            value={currentPage}
            onChange={(e) => {
              const page = Number(e.target.value);
              if (page >= 1 && page <= totalPages) {
                setCurrentPage(page);
              }
            }}
            className="w-20 h-8"
          />
          <Progress value={totalPages > 0 ? (currentPage / totalPages) * 100 : 0} className="w-32 h-2" />
          <span className="text-xs text-muted-foreground">{totalPages > 0 ? `${Math.round((currentPage / totalPages) * 100)}%` : '0%'}</span>
        </div>
      </div>

      {/* Study Tools - Right Side */}
      <div className="w-[480px] flex flex-col bg-background border-l border-border overflow-hidden">
        <Tabs defaultValue="chat" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full justify-start rounded-none border-b h-14 bg-card px-4">
            <TabsTrigger value="chat" className="gap-2">
              <MessageSquare className="w-4 h-4" />
              Chat
            </TabsTrigger>
            <TabsTrigger value="flashcards" className="gap-2">
              <CreditCard className="w-4 h-4" />
              Cards
            </TabsTrigger>
            <TabsTrigger value="quiz" className="gap-2">
              <BookOpen className="w-4 h-4" />
              Quiz
            </TabsTrigger>
            <TabsTrigger value="summary" className="gap-2">
              <FileText className="w-4 h-4" />
              Notes
            </TabsTrigger>
            <TabsTrigger value="podcast" className="gap-2">
              <Podcast className="w-4 h-4" />
              Podcast
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="flex-1 flex flex-col mt-0 p-0 overflow-hidden">
            {/* Chat Header */}
            <div className="px-6 py-4 border-b border-border bg-muted/30 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Study Assistant</h3>
                  <p className="text-sm text-muted-foreground">
                    Ask me anything about this material
                  </p>
                </div>
                <Button variant="ghost" size="icon">
                  <Settings className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Chat Messages */}
            <ScrollArea className="flex-1 p-6">
              <div className="space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.isUser ? "flex-row-reverse" : ""}`}
                  >
                    <Avatar className="w-8 h-8 shrink-0">
                      <AvatarFallback
                        className={
                          message.isUser
                            ? "bg-primary text-primary-foreground"
                            : "bg-accent"
                        }
                      >
                        {message.isUser ? "You" : "AI"}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`flex-1 ${message.isUser ? "text-right" : ""}`}>
                      <div
                        className={`inline-block max-w-[85%] rounded-2xl px-4 py-3 ${
                          message.isUser
                            ? "bg-primary text-primary-foreground rounded-br-sm"
                            : "bg-card border border-border rounded-bl-sm"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {!message.isUser && getMessageIcon(message.type)}
                          <p className="text-sm leading-relaxed">{message.content}</p>
                        </div>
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
                <div ref={chatEndRef} />
              </div>
            </ScrollArea>

            {/* Quick Actions */}
            <div className="px-6 py-2 border-t border-border bg-muted/30 shrink-0">
              <div className="flex gap-2 flex-wrap">
                <Button variant="ghost" size="sm" className="text-xs">
                  Explain this page
                </Button>
                <Button variant="ghost" size="sm" className="text-xs">
                  Create flashcards
                </Button>
                <Button variant="ghost" size="sm" className="text-xs">
                  Generate quiz
                </Button>
              </div>
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-border bg-card shrink-0">
              <div className="flex items-end gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="mb-1"
                  onClick={() => setIsRecording(!isRecording)}
                >
                  <Volume2
                    className={`w-5 h-5 ${isRecording ? "text-red-500" : ""}`}
                  />
                </Button>
                <div className="flex-1">
                  <Input
                    placeholder="Ask anything about this material..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="resize-none"
                  />
                </div>
                <Button
                  size="icon"
                  onClick={handleSendMessage}
                  disabled={!chatInput.trim()}
                  className="gradient-primary shadow-glow"
                >
                  <Send className="w-5 h-5" />
                </Button>
              </div>
              {isRecording && (
                <div className="flex items-center gap-2 mt-2 text-red-500">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <p className="text-xs">Recording... Tap to stop</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="flashcards" className="flex-1 p-6 overflow-hidden">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h3 className="font-semibold text-lg">Flashcards</h3>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {currentFlashcard + 1} of {flashcards.length}
                  </Badge>
                  <Button variant="ghost" size="icon">
                    <Shuffle className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center space-y-6 overflow-hidden">
                <Card
                  className="w-full aspect-[3/2] gradient-primary shadow-glow flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                  onClick={() => setShowAnswer(!showAnswer)}
                >
                  <div className="text-center p-6">
                    <p className="text-xl font-semibold text-white">
                      {showAnswer
                        ? flashcards[currentFlashcard]?.answer
                        : flashcards[currentFlashcard]?.question}
                    </p>
                    <p className="text-sm text-white/80 mt-4">
                      {showAnswer ? "Click to see question" : "Click to reveal answer"}
                    </p>
                  </div>
                </Card>

                <div className="flex items-center gap-4 shrink-0">
                  <Button variant="outline" onClick={prevFlashcard}>
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Previous
                  </Button>
                  <Button
                    variant={flashcards[currentFlashcard]?.mastered ? "default" : "outline"}
                    onClick={() => {
                      // Toggle mastered status
                    }}
                  >
                    <Heart
                      className={`w-4 h-4 mr-1 ${
                        flashcards[currentFlashcard]?.mastered ? "fill-current" : ""
                      }`}
                    />
                    {flashcards[currentFlashcard]?.mastered ? "Mastered" : "Mark as Known"}
                  </Button>
                  <Button onClick={nextFlashcard}>
                    Next
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>

                <div className="w-full shrink-0">
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                    <span>Progress</span>
                    <span>
                      {Math.round(((currentFlashcard + 1) / flashcards.length) * 100)}%
                    </span>
                  </div>
                  <Progress
                    value={((currentFlashcard + 1) / flashcards.length) * 100}
                    className="h-2"
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="quiz" className="flex-1 p-6 overflow-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Quiz Time</h3>
                <Badge variant="secondary">Question 1 of 5</Badge>
              </div>

              <Card className="p-6">
                <h4 className="font-medium mb-4">
                  What is the main benefit of parallel computing?
                </h4>
                <div className="space-y-3">
                  {[
                    "Faster execution of tasks",
                    "Lower hardware costs",
                    "Easier programming",
                    "Better security",
                  ].map((option, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      className="w-full justify-start text-left h-auto p-4 hover:bg-primary/10"
                    >
                      <span className="mr-3 font-medium">{String.fromCharCode(65 + i)}.</span>
                      {option}
                    </Button>
                  ))}
                </div>
              </Card>

              <div className="flex justify-between">
                <Button variant="ghost">
                  <SkipBack className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button>
                  Next
                  <SkipForward className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="summary" className="flex-1 p-6 overflow-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Study Notes</h3>
                <Button variant="ghost" size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Add Note
                </Button>
              </div>

              <div className="space-y-4">
                <Card className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
                  <div className="flex items-start gap-3">
                    <Target className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-medium mb-2">Key Concepts</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Parallel computing enables simultaneous processing</li>
                        <li>Improves performance for large-scale computations</li>
                        <li>Requires understanding of synchronization</li>
                      </ul>
                    </div>
                  </div>
                </Card>

                <Card className="p-4 bg-gradient-to-r from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
                  <div className="flex items-start gap-3">
                    <TrendingUp className="w-5 h-5 text-green-600 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-medium mb-2">Performance Benefits</h4>
                      <p className="text-sm text-muted-foreground">
                        Parallel computing can significantly reduce execution time for
                        computationally intensive tasks.
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="podcast" className="flex-1 p-6 overflow-hidden">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h3 className="font-semibold text-lg">AI Podcast</h3>
                <Badge variant="secondary">12:34</Badge>
              </div>
              
              {isGeneratingPodcast ? (
                <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                  <div className="w-40 h-40 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center relative">
                    <Podcast className="w-20 h-20 text-primary animate-pulse" />
                    <div className="absolute inset-0 rounded-full border-4 border-primary/30 animate-spin" />
                  </div>
                  <div className="text-center space-y-2">
                    <h4 className="font-semibold text-lg">Generating Podcast...</h4>
                    <p className="text-sm text-muted-foreground">
                      Creating an AI-generated discussion about this material
                    </p>
                  </div>
                  <Progress value={60} className="w-64 h-2" />
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center space-y-8 overflow-hidden">
                  <div className="w-40 h-40 rounded-full gradient-primary shadow-glow flex items-center justify-center relative">
                    <Podcast className="w-20 h-20 text-white" />
                    {audioPlaying && (
                      <div className="absolute inset-0 rounded-full border-4 border-white/30 animate-ping" />
                    )}
                  </div>

                  <div className="text-center space-y-2">
                    <h4 className="font-semibold text-lg">Parallel Computing Discussion</h4>
                    <p className="text-sm text-muted-foreground">
                      AI-generated podcast conversation about this material
                    </p>
                  </div>

                  <div className="w-full space-y-4 shrink-0">
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-muted-foreground">2:15</span>
                      <Slider value={[audioProgress]} max={100} className="flex-1" />
                      <span className="text-sm text-muted-foreground">12:34</span>
                    </div>

                    <div className="flex items-center justify-center gap-4">
                      <Button variant="ghost" size="icon">
                        <SkipBack className="w-5 h-5" />
                      </Button>
                      <Button
                        size="lg"
                        className="gradient-primary shadow-glow rounded-full w-16 h-16"
                        onClick={toggleAudio}
                      >
                        {audioPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                      </Button>
                      <Button variant="ghost" size="icon">
                        <SkipForward className="w-5 h-5" />
                      </Button>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={generatePodcast}
                        className="gap-2"
                      >
                        <Podcast className="w-4 h-4" />
                        Generate New Podcast
                      </Button>
                      <Button variant="ghost" size="icon">
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon">
                        <Share2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

const StudyMaterial = () => {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <StudyMaterialContent />
    </ThemeProvider>
  );
};

export default StudyMaterial;