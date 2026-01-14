import { useState, useRef, useEffect } from "react";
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
  ArrowLeft,
  Trash2,
  Edit2,
  MoreVertical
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStudyMode } from "@/hooks/useStudyMode";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from '@/context/AuthContext';

interface Space {
  id: string;
  name: string;
  contentCount: number;
  color: string;
  lastAccessed: Date;
}

/**
 * Convert bytes to human-readable file size
 * @param bytes - File size in bytes
 * @returns Formatted string (e.g., "2.3 MB")
 */
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

/**
 * Get file type icon based on MIME type
 * @param mimeType - MIME type of the file
 * @returns Icon component and color
 */
const getFileTypeInfo = (mimeType: string) => {
  if (mimeType.includes('pdf')) {
    return { icon: FileText, color: 'text-red-500' };
  }
  if (mimeType.includes('image')) {
    return { icon: FileText, color: 'text-blue-500' };
  }
  if (mimeType.includes('video')) {
    return { icon: FileText, color: 'text-purple-500' };
  }
  if (mimeType.includes('audio')) {
    return { icon: FileText, color: 'text-green-500' };
  }
  return { icon: FileText, color: 'text-gray-500' };
};

const StudyModeContent = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  
  // ✅ Use Study Mode hook instead of Library
  const { 
    files,
    folders,
    stats,
    loading,
    error,
    uploadProgress,
    currentFolder,
    currentFolderInfo,
    uploadFile,
    deleteFile,
    createSubfolder,
    deleteSubfolder,
    renameSubfolder,
    navigateToSubfolder,
    refreshFiles,
    refreshSubfolders,
  } = useStudyMode();

  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"recent" | "name" | "count">("recent");
  
  // Dialog states
  const [showCreateSpace, setShowCreateSpace] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState("");
  const [newSpaceDescription, setNewSpaceDescription] = useState("");
  const [newSpaceColor, setNewSpaceColor] = useState("#8B5CF6");

  /**
   * Handle material click - navigate to study view
   */
  const handleMaterialClick = (fileId: string) => {
    navigate(`/study/${fileId}`);
  };

  /**
   * Handle space (subfolder) click - navigate into it
   */
  const handleSpaceClick = (folderId: string) => {
    navigateToSubfolder(folderId);
  };

  /**
   * Handle back to root
   */
  const handleBackToRoot = () => {
    navigateToSubfolder(null);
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
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFileUpload(droppedFiles);
  };

  /**
   * Handle file upload with 'study' tag
   */
  const handleFileUpload = async (uploadedFiles: File[]) => {
    for (const file of uploadedFiles) {
      const success = await uploadFile(file, [], currentFolder || undefined);
      
      if (success) {
        toast({
          title: "File uploaded",
          description: `${file.name} uploaded successfully`,
        });
      } else {
        toast({
          title: "Upload failed",
          description: `Failed to upload ${file.name}`,
          variant: "destructive",
        });
      }
    }
  };

  /**
   * Create a new space (subfolder)
   */
  const handleCreateSpace = async () => {
    if (!newSpaceName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a space name",
        variant: "destructive",
      });
      return;
    }

    const success = await createSubfolder(
      newSpaceName,
      newSpaceDescription || undefined,
      newSpaceColor,
      '📁'
    );

    if (success) {
      toast({
        title: "Space created",
        description: `${newSpaceName} created successfully`,
      });
      setShowCreateSpace(false);
      setNewSpaceName("");
      setNewSpaceDescription("");
      setNewSpaceColor("#8B5CF6");
    } else {
      toast({
        title: "Creation failed",
        description: error || "Failed to create space",
        variant: "destructive",
      });
    }
  };

  /**
   * Delete a space
   */
  const handleDeleteSpace = async (folderId: string, folderName: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${folderName}"? Files will be moved to Study root.`
    );
    
    if (!confirmed) return;

    const success = await deleteSubfolder(folderId);

    if (success) {
      toast({
        title: "Space deleted",
        description: `${folderName} deleted successfully`,
      });
    } else {
      toast({
        title: "Deletion failed",
        description: error || "Failed to delete space",
        variant: "destructive",
      });
    }
  };

  const handleUrlSubmit = () => {
    if (urlInput.trim()) {
      toast({
        title: "URL feature coming soon",
        description: "Link import is not yet available",
      });
      setUrlInput("");
    }
  };

  const getTypeIcon = (mimeType: string) => {
    const { icon: Icon, color } = getFileTypeInfo(mimeType);
    return <Icon className={`w-10 h-10 ${color}`} />;
  };

  // ✅ Sort and filter spaces (subfolders)
  const sortedSpaces = [...folders].sort((a, b) => {
    switch (sortBy) {
      case "name":
        return a.name.localeCompare(b.name);
      case "count":
        return b.file_count - a.file_count;
      case "recent":
      default:
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    }
  });

  const filteredSpaces = sortedSpaces.filter(space =>
    space.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter files based on search
  const filteredMaterials = files.filter(file =>
    file.original_name.toLowerCase().includes(searchTerm.toLowerCase())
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
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                Study Mode
              </h1>
              {currentFolderInfo && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-xl font-semibold">{currentFolderInfo.name}</span>
                </>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {currentFolder && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleBackToRoot}
                className="gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Spaces
              </Button>
            )}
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
        {loading && uploadProgress > 0 && (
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

        {/* Stats Section */}
        {stats && !currentFolder && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.total_files}</p>
                  <p className="text-sm text-muted-foreground">Total Files</p>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <FolderOpen className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{folders.length}</p>
                  <p className="text-sm text-muted-foreground">Subjects</p>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                  <Upload className="w-6 h-6 text-purple-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{formatFileSize(stats.total_size)}</p>
                  <p className="text-sm text-muted-foreground">Storage Used</p>
                </div>
              </div>
            </Card>
          </div>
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
                  {isDragging ? "Drop files here" : currentFolderInfo ? `To ${currentFolderInfo.name}` : "PDF, videos, audio files"}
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
                Coming Soon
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
              <Button variant="outline" className="w-full" disabled>
                Coming Soon
              </Button>
            </div>
          </Card>
        </div>

        {/* My Spaces Section - Real Subfolders */}
        {!currentFolder && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-semibold">My Spaces</h2>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="gap-1">
                      {sortBy === "recent" ? "Recent" : sortBy === "name" ? "Name A-Z" : "Most Content"}
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => setSortBy("recent")}>Recent</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSortBy("name")}>Name A-Z</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSortBy("count")}>Most Content</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className={`grid gap-4 ${viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
              {filteredSpaces.map((space) => (
                <Card
                  key={space.id}
                  className="p-6 hover:shadow-lg transition-all duration-300 cursor-pointer border hover:border-primary/50 bg-gradient-to-br from-card to-secondary/30 group relative"
                >
                  <div 
                    className="flex items-start gap-4"
                    onClick={() => handleSpaceClick(space.id)}
                  >
                    <div 
                      className="w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform"
                      style={{ backgroundColor: `${space.color}20` }}
                    >
                      <FolderOpen className="w-6 h-6" style={{ color: space.color }} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">{space.name}</h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        {space.file_count} file{space.file_count !== 1 ? "s" : ""}
                      </p>
                      {space.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {space.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleSpaceClick(space.id)}>
                        <FolderOpen className="w-4 h-4 mr-2" />
                        Open
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="text-destructive"
                        onClick={() => handleDeleteSpace(space.id, space.name)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Card>
              ))}

              {/* Create New Space Card */}
              <Card 
                className="p-6 hover:shadow-lg transition-all duration-300 cursor-pointer border-2 border-dashed hover:border-primary/50 flex items-center justify-center min-h-[120px] bg-muted/30 group"
                onClick={() => setShowCreateSpace(true)}
              >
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

        {/* Recent Materials Section - Real Files */}
        {filteredMaterials.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">
                {currentFolderInfo ? `Files in ${currentFolderInfo.name}` : "Your Study Materials"}
              </h2>
              {!currentFolder && (
                <Button variant="ghost" onClick={() => navigate('/library')}>
                  View all in Library
                </Button>
              )}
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
                      <div className="w-20 h-24 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center group-hover:from-primary/20 group-hover:to-accent/20 transition-colors">
                        {getTypeIcon(material.mime_type)}
                      </div>
                    )}
                    
                    <div className={`${viewMode === "list" ? "flex-1" : "w-full"}`}>
                      <div className="flex items-center gap-2 mb-1">
                        {viewMode === "list" && getTypeIcon(material.mime_type)}
                        <h3 className={`font-medium ${viewMode === "list" ? "text-base" : "text-sm"} truncate`}>
                          {material.original_name}
                        </h3>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                        <span>{new Date(material.created_at).toLocaleDateString()}</span>
                        <span>{formatFileSize(material.file_size)}</span>
                      </div>
                      
                      {material.tags && material.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {material.tags.filter(tag => tag !== 'study').slice(0, 2).map((tag, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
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
              Try adjusting your search terms or upload new content
            </p>
          </div>
        )}

        {/* Empty state when no files and in a folder */}
        {filteredMaterials.length === 0 && currentFolder && !searchTerm && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No files in this space yet</h3>
            <p className="text-muted-foreground mb-4">
              Upload documents to get started
            </p>
            <Button onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4 mr-2" />
              Upload Files
            </Button>
          </div>
        )}

        {/* Empty state when no files at root */}
        {filteredMaterials.length === 0 && !currentFolder && !searchTerm && folders.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No study materials yet</h3>
            <p className="text-muted-foreground mb-4">
              Create a space and upload your first document
            </p>
            <Button onClick={() => setShowCreateSpace(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Space
            </Button>
          </div>
        )}
      </div>

      {/* Create Space Dialog */}
      <Dialog open={showCreateSpace} onOpenChange={setShowCreateSpace}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Space</DialogTitle>
            <DialogDescription>
              Create a subject space to organize your study materials
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Space Name</label>
              <Input
                placeholder="e.g., Mathematics, Computer Science..."
                value={newSpaceName}
                onChange={(e) => setNewSpaceName(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Description (optional)</label>
              <Input
                placeholder="Brief description of this space"
                value={newSpaceDescription}
                onChange={(e) => setNewSpaceDescription(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Color</label>
              <div className="flex gap-2">
                {['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899'].map((color) => (
                  <button
                    key={color}
                    className={`w-10 h-10 rounded-lg transition-all ${
                      newSpaceColor === color ? 'ring-2 ring-offset-2 ring-primary' : ''
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setNewSpaceColor(color)}
                  />
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateSpace(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateSpace} disabled={loading}>
              Create Space
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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