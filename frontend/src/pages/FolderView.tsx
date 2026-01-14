import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  Upload, 
  FileText, 
  Image, 
  Film, 
  Music, 
  File, 
  Trash2, 
  Download, 
  Search,
  SortAsc,
  SortDesc,
  Grid,
  List,
  Plus,
  Calendar,
  Tag,
  Folder,
  FolderOpen,
  Home,
  ChevronRight,
  Edit2,
  FolderPlus,
  ArrowLeft,
  BarChart3
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLibrary, LibraryFile, LibraryFolder } from '@/hooks/useLibrary';
import { useAuth } from '@/context/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';

type SortOption = 'name' | 'date' | 'size' | 'type';
type SortDirection = 'asc' | 'desc';
type ViewMode = 'grid' | 'list';

const FolderView: React.FC = () => {
  const { folderId } = useParams<{ folderId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const {
    files,
    folders,
    loading,
    error,
    uploadProgress,
    uploadFile,
    deleteFile,
    updateFileTags,
    refreshFiles,
    createFolder,
    deleteFolder,
    renameFolder,
    refreshFolders,
    navigateToFolder,
    currentFolderInfo // ✅ Récupérer directement du hook
  } = useLibrary();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFileType, setSelectedFileType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isDragOver, setIsDragOver] = useState(false);
  const [editingTags, setEditingTags] = useState<string | null>(null);
  const [newTag, setNewTag] = useState('');
  
  // États pour la gestion des dossiers
  const [isCreateFolderDialogOpen, setIsCreateFolderDialogOpen] = useState(false);
  const [isRenameFolderDialogOpen, setIsRenameFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDescription, setNewFolderDescription] = useState('');
  const [folderToRename, setFolderToRename] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  // ❌ SUPPRIMER currentFolderInfo local car il vient du hook maintenant

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ✅ Calculer les stats locales du dossier
  const folderStats = useMemo(() => {
    const totalFiles = files.length;
    const totalSubfolders = folders.filter(f => f.id !== folderId).length; // ✅ Exclure le dossier actuel
    const totalSize = files.reduce((sum, file) => sum + file.file_size, 0);
    const imagesCount = files.filter(f => f.mime_type.startsWith('image/')).length;
    
    return {
      totalFiles,
      totalSubfolders,
      totalSize,
      imagesCount
    };
  }, [files, folders, folderId]);

  // Charger les données du dossier au montage
  useEffect(() => {
    if (folderId) {
      navigateToFolder(folderId);
    }
  }, [folderId, navigateToFolder]);

  // ❌ SUPPRIMER l'useEffect qui cherchait currentFolderInfo localement

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <Image className="w-5 h-5" />;
    if (mimeType.startsWith('video/')) return <Film className="w-5 h-5" />;
    if (mimeType.startsWith('audio/')) return <Music className="w-5 h-5" />;
    if (mimeType.includes('pdf') || mimeType.includes('document')) return <FileText className="w-5 h-5" />;
    return <File className="w-5 h-5" />;
  };

  const getFileTypeColor = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return 'bg-green-100 text-green-800';
    if (mimeType.startsWith('video/')) return 'bg-purple-100 text-purple-800';
    if (mimeType.startsWith('audio/')) return 'bg-blue-100 text-blue-800';
    if (mimeType.includes('pdf') || mimeType.includes('document')) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  const filteredAndSortedFiles = useMemo(() => {
    const filtered = files.filter(file => {
      const matchesSearch = file.original_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           file.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesType = selectedFileType === 'all' || 
                         (selectedFileType === 'images' && file.mime_type.startsWith('image/')) ||
                         (selectedFileType === 'documents' && (file.mime_type.includes('pdf') || file.mime_type.includes('document'))) ||
                         (selectedFileType === 'videos' && file.mime_type.startsWith('video/')) ||
                         (selectedFileType === 'audio' && file.mime_type.startsWith('audio/'));

      return matchesSearch && matchesType;
    });

    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.original_name.localeCompare(b.original_name);
          break;
        case 'date':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'size':
          comparison = a.file_size - b.file_size;
          break;
        case 'type':
          comparison = a.mime_type.localeCompare(b.mime_type);
          break;
        default:
          comparison = 0;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [files, searchTerm, selectedFileType, sortBy, sortDirection]);

  const handleFileUpload = async (uploadedFiles: FileList | null) => {
    if (!uploadedFiles || uploadedFiles.length === 0) return;

    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i];
      await uploadFile(file, [], folderId);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleUpdateTags = async (fileId: string, tags: string[]) => {
    await updateFileTags(fileId, tags);
    setEditingTags(null);
  };

  const addTag = (fileId: string, tag: string) => {
    const file = files.find(f => f.id === fileId);
    if (file && !file.tags.includes(tag)) {
      handleUpdateTags(fileId, [...file.tags, tag]);
    }
  };

  const removeTag = (fileId: string, tagToRemove: string) => {
    const file = files.find(f => f.id === fileId);
    if (file) {
      handleUpdateTags(fileId, file.tags.filter(tag => tag !== tagToRemove));
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    const success = await createFolder(
      newFolderName.trim(),
      newFolderDescription.trim() || undefined,
      folderId
    );

    if (success) {
      setNewFolderName('');
      setNewFolderDescription('');
      setIsCreateFolderDialogOpen(false);
      // Rafraîchir les sous-dossiers
      await refreshFolders(folderId);
    }
  };

  const handleRenameFolder = async () => {
    if (!folderToRename || !renameValue.trim()) return;

    const success = await renameFolder(folderToRename, renameValue.trim());

    if (success) {
      setFolderToRename(null);
      setRenameValue('');
      setIsRenameFolderDialogOpen(false);
    }
  };

  const handleDeleteFolder = async (subFolderId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce dossier ? Les fichiers seront déplacés vers la racine.')) {
      return;
    }

    await deleteFolder(subFolderId);
    await refreshFolders(folderId);
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce fichier ? Cette action est irréversible.')) {
      return;
    }

    await deleteFile(fileId);
  };

  const handleNavigateToSubfolder = (subFolderId: string) => {
    navigate(`/library/folder/${subFolderId}`);
  };

  const handleBackToLibrary = () => {
    navigate('/library');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert>
          <AlertDescription>
            Vous devez être connecté pour accéder à votre bibliothèque.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header avec breadcrumb et stats */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBackToLibrary}
            className="flex items-center gap-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FolderOpen className="w-6 h-6" style={{ color: currentFolderInfo?.color || '#3B82F6' }} />
            {currentFolderInfo?.name || 'Dossier'}
          </h1>
        </div>

        {/* ✅ Stats du dossier */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <Folder className="w-4 h-4 text-yellow-600" />
              <div>
                <p className="text-sm font-medium">{folderStats.totalSubfolders}</p>
                <p className="text-xs text-muted-foreground">Sous-dossiers</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <File className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-sm font-medium">{folderStats.totalFiles}</p>
                <p className="text-xs text-muted-foreground">Fichiers</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium">{formatFileSize(folderStats.totalSize)}</p>
                <p className="text-xs text-muted-foreground">Taille totale</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <Image className="w-4 h-4 text-orange-600" />
              <div>
                <p className="text-sm font-medium">{folderStats.imagesCount}</p>
                <p className="text-xs text-muted-foreground">Images</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Bannière contextuelle */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm">
            <Home className="w-4 h-4" />
            <Button
              variant="link"
              size="sm"
              onClick={handleBackToLibrary}
              className="p-0 h-auto"
            >
              Mon Drive
            </Button>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4" style={{ color: currentFolderInfo?.color }} />
              <span className="font-medium text-blue-900 dark:text-blue-100">
                {currentFolderInfo?.name}
              </span>
            </div>
          </div>
          
          {currentFolderInfo?.description && (
            <p className="text-sm text-blue-800 dark:text-blue-200 mt-2">
              {currentFolderInfo.description}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Zone d'upload */}
      <Card 
        className={cn(
          "border-2 border-dashed transition-colors",
          isDragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <CardContent className="p-8 text-center">
          <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">
            Glissez-déposez vos fichiers dans "{currentFolderInfo?.name || 'ce dossier'}"
          </h3>
          <p className="text-muted-foreground mb-4">
            ou cliquez pour sélectionner des fichiers
          </p>
          <div className="flex gap-2 justify-center">
            <Button 
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              <Plus className="w-4 h-4 mr-2" />
              Sélectionner des fichiers
            </Button>
            <Button 
              onClick={() => setIsCreateFolderDialogOpen(true)}
              disabled={loading}
              variant="outline"
            >
              <FolderPlus className="w-4 h-4 mr-2" />
              Nouveau sous-dossier
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files)}
          />
          {uploadProgress > 0 && (
            <div className="mt-4">
              <Progress value={uploadProgress} className="w-full" />
              <p className="text-sm text-muted-foreground mt-2">
                Upload en cours... {uploadProgress}%
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filtres et recherche */}
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher des fichiers ou tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Tabs value={selectedFileType} onValueChange={setSelectedFileType}>
          <TabsList>
            <TabsTrigger value="all">Tous</TabsTrigger>
            <TabsTrigger value="images">Images</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="videos">Vidéos</TabsTrigger>
            <TabsTrigger value="audio">Audio</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
          >
            {sortDirection === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
          >
            {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && files.length === 0 && folders.length === 0 ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Chargement...</p>
        </div>
      ) : (
        <>
          {/* Liste des sous-dossiers */}
          {folders.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Folder className="w-4 h-4" />
                  Sous-dossiers
                </h3>
                <Badge variant="secondary">{folders.length}</Badge>
              </div>
              <div className={cn(
                "grid gap-4",
                viewMode === 'grid' 
                  ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  : "grid-cols-1"
              )}>
                {folders.map((folder) => (
                  <Card 
                    key={folder.id} 
                    className="group hover:shadow-md transition-all cursor-pointer hover:border-blue-500"
                    onClick={() => handleNavigateToSubfolder(folder.id)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <FolderOpen 
                            className="w-5 h-5" 
                            style={{ color: folder.color }} 
                          />
                          <div>
                            <h3 className="font-medium">{folder.name}</h3>
                            <p className="text-xs text-muted-foreground">
                              {folder.file_count} fichier{folder.file_count > 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFolderToRename(folder.id);
                              setRenameValue(folder.name);
                              setIsRenameFolderDialogOpen(true);
                            }}
                            title="Renommer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFolder(folder.id);
                            }}
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Liste des fichiers */}
          {filteredAndSortedFiles.length === 0 && folders.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <File className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Ce dossier est vide</h3>
                <p className="text-muted-foreground">
                  Commencez par uploader des fichiers ou créer des sous-dossiers.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {filteredAndSortedFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Fichiers
                    </h3>
                    <Badge variant="secondary">{filteredAndSortedFiles.length}</Badge>
                  </div>
                  <div className={cn(
                    "grid gap-4",
                    viewMode === 'grid' 
                      ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                      : "grid-cols-1"
                  )}>
                    {filteredAndSortedFiles.map((file) => (
                      <Card key={file.id} className="group hover:shadow-md transition-shadow">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              {getFileIcon(file.mime_type)}
                              <div className="flex-1 min-w-0">
                                <h3 className="font-medium truncate" title={file.original_name}>
                                  {file.original_name}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                  {formatFileSize(file.file_size)}
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => window.open(file.gcs_url, '_blank')}
                                title="Télécharger"
                              >
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteFile(file.id)}
                                title="Supprimer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>

                        <CardContent className="pt-0">
                          <div className="space-y-2">
                            <Badge className={getFileTypeColor(file.mime_type)}>
                              {file.mime_type.split('/')[0]}
                            </Badge>

                            <div className="flex flex-wrap gap-1 mt-2">
                              {file.tags.map((tag, index) => (
                                <Badge
                                  key={index}
                                  variant="outline"
                                  className="text-xs cursor-pointer"
                                  onClick={() => removeTag(file.id, tag)}
                                >
                                  <Tag className="w-2 h-2 mr-1" />
                                  {tag}
                                </Badge>
                              ))}
                              
                              {editingTags === file.id ? (
                                <div className="flex gap-1 mt-1">
                                  <Input
                                    size="sm"
                                    placeholder="Nouveau tag"
                                    value={newTag}
                                    onChange={(e) => setNewTag(e.target.value)}
                                    onKeyPress={(e) => {
                                      if (e.key === 'Enter' && newTag.trim()) {
                                        addTag(file.id, newTag.trim());
                                        setNewTag('');
                                      }
                                    }}
                                  />
                                  <Button
                                    size="sm"
                                    onClick={() => setEditingTags(null)}
                                  >
                                    OK
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingTags(file.id)}
                                  className="text-xs"
                                >
                                  <Plus className="w-3 h-3 mr-1" />
                                  Tag
                                </Button>
                              )}
                            </div>

                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              {formatDate(file.created_at)}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Dialog pour créer un sous-dossier */}
      <Dialog open={isCreateFolderDialogOpen} onOpenChange={setIsCreateFolderDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un nouveau sous-dossier</DialogTitle>
            <DialogDescription>
              Créer un sous-dossier dans "{currentFolderInfo?.name}".
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="folder-name">Nom du sous-dossier</Label>
              <Input
                id="folder-name"
                placeholder="Ex: Documents importants"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleCreateFolder();
                  }
                }}
              />
            </div>
            <div>
              <Label htmlFor="folder-description">Description (optionnel)</Label>
              <Input
                id="folder-description"
                placeholder="Ex: Documents à conserver"
                value={newFolderDescription}
                onChange={(e) => setNewFolderDescription(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateFolderDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateFolder} disabled={!newFolderName.trim()}>
              Créer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog pour renommer un sous-dossier */}
      <Dialog open={isRenameFolderDialogOpen} onOpenChange={setIsRenameFolderDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renommer le sous-dossier</DialogTitle>
            <DialogDescription>
              Choisissez un nouveau nom pour ce sous-dossier.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="rename-folder">Nouveau nom</Label>
            <Input
              id="rename-folder"
              placeholder="Nouveau nom"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleRenameFolder();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRenameFolderDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleRenameFolder} disabled={!renameValue.trim()}>
              Renommer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FolderView;
