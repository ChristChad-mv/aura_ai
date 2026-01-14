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
import { useStudyMaterial } from "@/hooks/useStudyMaterial";
import { PDFViewer } from "@/components/pdf/PDFViewer";
import { ChatTab, FlashcardsTab, QuizTab, NotesTab, PodcastTab } from "@/components/study";

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
  type?: "text" | "suggestion" | "insight";
  citations?: Array<{ content: string; source?: string }>;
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
  
  // Study Material hook
  const {
    isAsking,
    isGeneratingNotes,
    isGeneratingFlashcards,
    isGeneratingQuiz,
    isPreparing,
    currentAnswer,
    currentNotes,
    currentFlashcards,
    currentQuiz,
    studyStatus,
    getStudyStatus,
    askQuestion,
    generateNotes,
    generateFlashcards: generateFlashcardsAPI,
    generateQuiz: generateQuizAPI,
    prepareDocument,
  } = useStudyMaterial();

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
          
          // Load study status
          await getStudyStatus(materialId);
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
      } finally {
        setLoadingFile(false);
      }
    };

    loadFile();
  }, [materialId, getFileById, navigate, toast, getStudyStatus]);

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

  const handleSendMessage = async () => {
    if (!chatInput.trim() || !materialId) return;

    const userQuestion = chatInput.trim();
    const newMessage: Message = {
      id: Date.now().toString(),
      content: userQuestion,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages([...messages, newMessage]);
    setChatInput("");

    // Call the API to ask the question
    const response = await askQuestion(materialId, userQuestion);
    
    if (response) {
      // Add the AI response with citations
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: response.answer,
        isUser: false,
        timestamp: new Date(),
        type: "text",
        citations: response.citations || [], // Include citations in the message
      };
      
      setMessages((prev) => [...prev, aiMessage]);
    } else {
      // Error fallback
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "Sorry, I encountered an error while processing your question. Please try again.",
        isUser: false,
        timestamp: new Date(),
        type: "text",
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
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
        <div className="h-12 border-b border-border bg-card px-4 flex items-center gap-2 justify-between">
          <div className="flex items-center gap-2">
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
          
          {/* Study Status Indicator */}
          {studyStatus && (
            <div className="flex items-center gap-2">
              {studyStatus.is_indexed && (
                <Badge variant="default" className="gap-1">
                  <Lightbulb className="w-3 h-3" />
                  Ready for AI Study
                </Badge>
              )}
            </div>
          )}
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
      <div className="w-[480px] flex flex-col bg-background border-l border-border h-screen">
        <Tabs defaultValue="chat" className="flex-1 flex flex-col h-full">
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

          <TabsContent value="chat" className="flex-1 flex flex-col overflow-hidden">
            <ChatTab
              messages={messages}
              chatInput={chatInput}
              setChatInput={setChatInput}
              handleSendMessage={handleSendMessage}
              handleKeyPress={handleKeyPress}
              isAsking={isAsking}
              isRecording={isRecording}
              setIsRecording={setIsRecording}
              chatEndRef={chatEndRef}
              getMessageIcon={getMessageIcon}
            />
          </TabsContent>

          <TabsContent value="flashcards" className="flex-1">
            <FlashcardsTab
              flashcards={currentFlashcards}
              currentFlashcard={currentFlashcard}
              showAnswer={showAnswer}
              setShowAnswer={setShowAnswer}
              prevFlashcard={prevFlashcard}
              nextFlashcard={nextFlashcard}
              onGenerateFlashcards={() => materialId && generateFlashcardsAPI(materialId, 10)}
              isGeneratingFlashcards={isGeneratingFlashcards}
            />
          </TabsContent>

          <TabsContent value="quiz" className="flex-1">
            <QuizTab
              quiz={currentQuiz}
              isGeneratingQuiz={isGeneratingQuiz}
              onGenerateQuiz={() => materialId && generateQuizAPI(materialId, 10, 'medium')}
            />
          </TabsContent>

          <TabsContent value="summary" className="flex-1">
            <NotesTab
              notes={currentNotes?.notes || ''}
              isGeneratingNotes={isGeneratingNotes}
              onGenerateNotes={() => materialId && generateNotes(materialId)}
            />
          </TabsContent>

          <TabsContent value="podcast" className="flex-1">
            <PodcastTab />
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