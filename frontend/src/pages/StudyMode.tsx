import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { 
  Upload, 
  Link2, 
  Mic, 
  Plus, 
  FileText, 
  FolderOpen, 
  ChevronDown,
  X,
  CheckCircle,
  AlertCircle,
  Search,
  Filter,
  Grid3X3,
  List,
  ArrowLeft
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Space {
  id: string;
  name: string;
  contentCount: number;
  color: string;
  lastAccessed: Date;
}

interface Material {
  id: string;
  name: string;
  type: "pdf" | "video" | "audio" | "text";
  uploadedAt: Date;
  progress?: number;
  size?: string;
}

const StudyModeContent = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [spaces] = useState<Space[]>([
    { 
      id: "1", 
      name: "Computer Science", 
      contentCount: 5,
      color: "from-blue-500/20 to-cyan-500/20",
      lastAccessed: new Date()
    },
    { 
      id: "2", 
      name: "Mathematics", 
      contentCount: 3,
      color: "from-purple-500/20 to-pink-500/20",
      lastAccessed: new Date(Date.now() - 86400000)
    },
    { 
      id: "3", 
      name: "Physics", 
      contentCount: 8,
      color: "from-green-500/20 to-emerald-500/20",
      lastAccessed: new Date(Date.now() - 172800000)
    },
  ]);

  const [recentMaterials] = useState<Material[]>([
    { 
      id: "1", 
      name: "Parallel Computing.pdf", 
      type: "pdf", 
      uploadedAt: new Date(),
      progress: 45,
      size: "2.3 MB"
    },
    { 
      id: "2", 
      name: "Data Structures.pdf", 
      type: "pdf", 
      uploadedAt: new Date(),
      progress: 100,
      size: "1.8 MB"
    },
    { 
      id: "3", 
      name: "Algorithms Lecture.pdf", 
      type: "pdf", 
      uploadedAt: new Date(),
      progress: 20,
      size: "3.1 MB"
    },
    { 
      id: "4", 
      name: "Machine Learning.pdf", 
      type: "pdf", 
      uploadedAt: new Date(),
      size: "4.2 MB"
    },
  ]);

  const handleMaterialClick = (materialId: string) => {
    navigate(`/study/${materialId}`);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleFileUpload(files);
  };

  const handleFileUpload = (files: File[]) => {
    setIsUploading(true);
    setUploadProgress(0);
    
    // Simulate upload progress
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const handleUrlSubmit = () => {
    if (urlInput.trim()) {
      // Process URL
      setUrlInput("");
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "pdf": return <FileText className="w-10 h-10 text-red-500" />;
      default: return <FileText className="w-10 h-10 text-gray-500" />;
    }
  };

  const filteredMaterials = recentMaterials.filter(material =>
    material.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSpaces = spaces.filter(space =>
    space.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/10">
      {/* Header with back button and theme toggle */}
      <div className="border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Chat
            </Button>
            <div className="h-6 w-px bg-border" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Study Mode
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search materials and spaces..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
            >
              {viewMode === "grid" ? <List className="w-4 h-4" /> : <Grid3X3 className="w-4 h-4" />}
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-8 space-y-12">
        {/* Upload Progress */}
        {isUploading && (
          <Card className="p-6 border-primary/50 bg-primary/5">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="font-medium mb-2">Uploading files...</p>
                <Progress value={uploadProgress} className="h-2" />
              </div>
              <p className="text-sm text-muted-foreground">{uploadProgress}%</p>
            </div>
          </Card>
        )}

        {/* Upload Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* File Upload */}
          <Card 
            className={`p-6 hover:shadow-lg transition-all duration-300 cursor-pointer group border-2 hover:border-primary/50 bg-card/50 backdrop-blur-sm ${
              isDragging ? "border-primary bg-primary/10" : ""
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Upload Files</h3>
                <p className="text-sm text-muted-foreground">
                  {isDragging ? "Drop files here" : "PDF, videos, audio files"}
                </p>
              </div>
              <Button variant="outline" className="w-full">
                Choose Files
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.mp4,.mp3,.wav"
              className="hidden"
              onChange={(e) => e.target.files && handleFileUpload(Array.from(e.target.files))}
            />
          </Card>

          {/* URL Input */}
          <Card className="p-6 hover:shadow-lg transition-all duration-300 cursor-pointer group border-2 hover:border-primary/50 bg-card/50 backdrop-blur-sm relative">
            <div className="absolute -top-3 right-4">
              <Badge className="bg-primary text-primary-foreground shadow-lg">
                Popular
              </Badge>
            </div>
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent/20 to-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Link2 className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Add Link</h3>
                <p className="text-sm text-muted-foreground">YouTube, articles, docs</p>
              </div>
              <div className="w-full flex gap-2">
                <Input 
                  placeholder="Paste URL here..." 
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleUrlSubmit()}
                  className="flex-1" 
                />
                {urlInput && (
                  <Button size="sm" onClick={handleUrlSubmit}>
                    Add
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Recording */}
          <Card className="p-6 hover:shadow-lg transition-all duration-300 cursor-pointer group border-2 hover:border-primary/50 bg-card/50 backdrop-blur-sm">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/20 to-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Mic className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Record Audio</h3>
                <p className="text-sm text-muted-foreground">Lectures, meetings, notes</p>
              </div>
              <Button variant="outline" className="w-full">
                Start Recording
              </Button>
            </div>
          </Card>
        </div>

        {/* My Spaces Section */}
        {filteredSpaces.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-semibold">My Spaces</h2>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="gap-1">
                      Recent
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>Recent</DropdownMenuItem>
                    <DropdownMenuItem>Name A-Z</DropdownMenuItem>
                    <DropdownMenuItem>Most Content</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className={`grid gap-4 ${viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
              {filteredSpaces.map((space) => (
                <Card
                  key={space.id}
                  className="p-6 hover:shadow-lg transition-all duration-300 cursor-pointer border hover:border-primary/50 bg-gradient-to-br from-card to-secondary/30 group"
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${space.color} flex items-center justify-center group-hover:scale-105 transition-transform`}>
                      <FolderOpen className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">{space.name}</h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        {space.contentCount} item{space.contentCount !== 1 ? "s" : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Last accessed {space.lastAccessed.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}

              <Card className="p-6 hover:shadow-lg transition-all duration-300 cursor-pointer border-2 border-dashed hover:border-primary/50 flex items-center justify-center min-h-[120px] bg-muted/30 group">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-muted flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                    <Plus className="w-6 h-6 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground group-hover:text-primary">
                    Create New Space
                  </p>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Recent Materials Section */}
        {filteredMaterials.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Recent Materials</h2>
              <Button variant="ghost">View all</Button>
            </div>

            <div className={`grid gap-4 ${viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-4" : "grid-cols-1"}`}>
              {filteredMaterials.map((material) => (
                <Card
                  key={material.id}
                  onClick={() => handleMaterialClick(material.id)}
                  className={`hover:shadow-lg transition-all duration-300 cursor-pointer hover:scale-105 border hover:border-primary/50 group ${
                    viewMode === "list" ? "p-4" : "p-6"
                  }`}
                >
                  <div className={`flex ${viewMode === "list" ? "items-center gap-4" : "flex-col items-center text-center space-y-4"}`}>
                    {viewMode === "grid" && (
                      <div className="w-20 h-24 rounded-lg bg-gradient-to-br from-red-500/10 to-red-600/10 flex items-center justify-center group-hover:from-red-500/20 group-hover:to-red-600/20 transition-colors">
                        {getTypeIcon(material.type)}
                      </div>
                    )}
                    
                    <div className={`${viewMode === "list" ? "flex-1" : "w-full"}`}>
                      <div className="flex items-center gap-2 mb-1">
                        {viewMode === "list" && getTypeIcon(material.type)}
                        <h3 className={`font-medium ${viewMode === "list" ? "text-base" : "text-sm"} truncate`}>
                          {material.name}
                        </h3>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                        <span>{material.uploadedAt.toLocaleDateString()}</span>
                        {material.size && <span>{material.size}</span>}
                      </div>
                      
                      {material.progress !== undefined && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span>Progress</span>
                            <span>{material.progress}%</span>
                          </div>
                          <Progress value={material.progress} className="h-1" />
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {filteredMaterials.length === 0 && filteredSpaces.length === 0 && searchTerm && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No results found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search terms or create new content
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const StudyMode = () => {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <StudyModeContent />
    </ThemeProvider>
  );
};

export default StudyMode;