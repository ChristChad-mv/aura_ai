import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { config } from '@/lib/config';

/**
 * Interface for a file in Study mode
 * All files in Study mode have the "study" tag automatically
 */
export interface StudyFile {
  id: string;
  user_id: string;
  original_name: string;
  file_type: string;
  mime_type: string;
  file_size: number;
  gcs_bucket: string;
  gcs_path: string;
  gcs_url: string;
  thumbnail_url?: string;
  created_at: string;
  updated_at: string;
  tags: string[]; // Always includes "study"
  metadata: Record<string, unknown>;
  upload_source: string;
  folder_id?: string;
}

/**
 * Interface for a folder in Study mode
 * These are subfolders under the main "Study" folder
 */
export interface StudyFolder {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  parent_folder_id: string; // Always references the Study folder
  gcs_path: string;
  color: string;
  icon: string;
  created_at: string;
  updated_at: string;
  file_count: number;
  subfolder_count?: number;
}

/**
 * Statistics for Study mode
 */
export interface StudyStats {
  total_files: number;
  total_size: number;
  subjects: {
    name: string;
    file_count: number;
  }[];
  recent_uploads: StudyFile[];
}

/**
 * Return type for the useStudyMode hook
 */
interface UseStudyModeReturn {
  // State
  files: StudyFile[];
  folders: StudyFolder[];
  stats: StudyStats | null;
  loading: boolean;
  error: string | null;
  uploadProgress: number;
  currentFolder: string | null;
  currentFolderInfo: StudyFolder | null;
  studyFolderId: string | null; // ID of the main Study folder
  
  // File operations
  uploadFile: (file: File, tags?: string[], subfolderId?: string) => Promise<boolean>;
  deleteFile: (fileId: string) => Promise<boolean>;
  updateFileTags: (fileId: string, tags: string[]) => Promise<boolean>;
  moveFileToFolder: (fileId: string, subfolderId: string | null) => Promise<boolean>;
  refreshFiles: (subfolderId?: string) => Promise<void>;
  getFileById: (fileId: string) => Promise<StudyFile | null>;
  
  // Folder operations (subfolders in Study)
  createSubfolder: (name: string, description?: string, color?: string, icon?: string) => Promise<boolean>;
  deleteSubfolder: (folderId: string) => Promise<boolean>;
  renameSubfolder: (folderId: string, newName: string) => Promise<boolean>;
  refreshSubfolders: () => Promise<void>;
  navigateToSubfolder: (folderId: string | null) => void;
  getSubfolderById: (folderId: string) => Promise<StudyFolder | null>;
  
  // Stats
  getStats: () => Promise<void>;
}

/**
 * Custom hook for managing Study mode
 * Handles file uploads, folder management specific to Study mode
 * 
 * Features:
 * - Automatic "Study" folder creation on first use
 * - All files get "study" tag automatically
 * - Subfolder management (Maths, Finance, History, etc.)
 * - Specialized upload for study materials
 * - Statistics tracking for study files
 * 
 * @returns Object containing Study mode state and management functions
 * 
 * @example
 * const { uploadFile, createSubfolder, files } = useStudyMode()
 * await createSubfolder('Maths', 'Mathematics materials')
 * await uploadFile(pdfFile, ['calculus'], mathsFolderId)
 */
export const useStudyMode = (): UseStudyModeReturn => {
  const { user } = useAuth();
  const [files, setFiles] = useState<StudyFile[]>([]);
  const [folders, setFolders] = useState<StudyFolder[]>([]);
  const [stats, setStats] = useState<StudyStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [currentFolderInfo, setCurrentFolderInfo] = useState<StudyFolder | null>(null);
  const [studyFolderId, setStudyFolderId] = useState<string | null>(null);
  
  // Use ref to track if initial load is done
  const initialLoadDone = useRef(false);

  const API_BASE = config.apiUrl;

  const getAuthHeaders = useCallback(() => {
    return {
      'Content-Type': 'application/json',
    };
  }, []);

  /**
   * Initialize Study mode by getting or creating the Study folder
   * This runs once when the component mounts
   */
  const initializeStudyFolder = useCallback(async (): Promise<string | null> => {
    if (!user) return null;

    try {
      // Get study folders - this will create the Study folder if it doesn't exist
      const response = await fetch(`${API_BASE}/files/study-folders`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const result = await response.json();
        
        // The API returns subfolders of Study, but we need the Study folder ID
        // We'll get it from the first subfolder's parent_folder_id
        if (result.folders && result.folders.length > 0) {
          const studyId = result.folders[0].parent_folder_id;
          setStudyFolderId(studyId);
          return studyId;
        } else {
          // No subfolders yet, will be created on first file upload
          return null;
        }
      }
      
      return null;
    } catch (err) {
      console.error('❌ Error initializing Study folder:', err);
      return null;
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Fetch files from Study folder
   * 
   * @param subfolderId - Optional subfolder ID (Maths, Finance, etc.)
   */
  const refreshFiles = useCallback(async (subfolderId?: string): Promise<void> => {
    if (!user) {
      setError('Vous devez être connecté');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        limit: '100',
        offset: '0',
      });
      
      // Use explicit subfolderId if provided
      if (subfolderId) {
        params.append('folder_id', subfolderId);
      }

      const response = await fetch(`${API_BASE}/files/study-files?${params}`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la récupération des fichiers');
      }

      const result = await response.json();
      setFiles(result.files || []);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Upload a file to Study mode
   * Automatically places it in the Study folder and adds "study" tag
   * 
   * @param file - File object to upload
   * @param tags - Optional additional tags (study tag is added automatically)
   * @param subfolderId - Optional subfolder ID (Maths, Finance, etc.)
   * @returns True if upload successful, false otherwise
   */
  const uploadFile = useCallback(async (
    file: File, 
    tags: string[] = [], 
    subfolderId?: string
  ): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté pour uploader des fichiers');
      return false;
    }

    try {
      setLoading(true);
      setError(null);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append('file', file);

      const params = new URLSearchParams();
      if (tags.length > 0) {
        // Note: "study" tag is added automatically by the backend
        params.append('tags', tags.join(','));
      }
      if (subfolderId) {
        params.append('folder_id', subfolderId);
      } else if (currentFolder) {
        params.append('folder_id', currentFolder);
      }

      const response = await fetch(`${API_BASE}/files/upload-study?${params}`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de l\'upload');
      }

      setUploadProgress(100);

      await refreshFiles(subfolderId || currentFolder || undefined);
      // Refresh stats after upload - will be called via useEffect
      
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [user, API_BASE, currentFolder, refreshFiles]);

  /**
   * Delete a file from Study mode
   * 
   * @param fileId - Unique identifier of the file to delete
   * @returns True if deletion successful, false otherwise
   */
  const deleteFile = useCallback(async (fileId: string): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE}/files/${fileId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la suppression');
      }

      setFiles(prev => prev.filter(f => f.id !== fileId));
      // Stats will be refreshed via useEffect when files change
      
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Update tags for a file
   * Note: "study" tag is always present and cannot be removed
   * 
   * @param fileId - Unique identifier of the file
   * @param tags - New array of tags (study tag will be preserved)
   * @returns True if update successful, false otherwise
   */
  const updateFileTags = useCallback(async (fileId: string, tags: string[]): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      // Ensure "study" tag is always included
      const tagsWithStudy = tags.includes('study') ? tags : ['study', ...tags];

      const response = await fetch(`${API_BASE}/files/${fileId}/tags`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tags: tagsWithStudy }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la mise à jour');
      }

      const result = await response.json();
      
      setFiles(prev => prev.map(f => 
        f.id === fileId 
          ? { ...f, tags: result.tags, updated_at: result.updated_at }
          : f
      ));

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Move a file to a different subfolder within Study
   * 
   * @param fileId - Unique identifier of the file to move
   * @param subfolderId - Target subfolder ID, or null to move to Study root
   * @returns True if move successful, false otherwise
   */
  const moveFileToFolder = useCallback(async (fileId: string, subfolderId: string | null): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (subfolderId) {
        params.append('folder_id', subfolderId);
      }

      const response = await fetch(`${API_BASE}/files/${fileId}/move?${params}`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors du déplacement');
      }

      await refreshFiles();

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders, refreshFiles]);

  /**
   * Get file details by ID
   * 
   * @param fileId - Unique identifier of the file
   * @returns File object or null if not found
   */
  const getFileById = useCallback(async (fileId: string): Promise<StudyFile | null> => {
    if (!user) return null;

    try {
      const response = await fetch(`${API_BASE}/files/${fileId}`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        return null;
      }

      const file = await response.json();
      return file;
    } catch (err) {
      console.error('Error fetching file:', err);
      return null;
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Fetch subfolders of Study (Maths, Finance, History, etc.)
   */
  const refreshSubfolders = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      const response = await fetch(`${API_BASE}/files/study-folders`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const result = await response.json();
        setFolders(result.folders || []);
        
        // Extract Study folder ID if we don't have it yet
        if (!studyFolderId && result.folders && result.folders.length > 0) {
          const studyId = result.folders[0].parent_folder_id;
          setStudyFolderId(studyId);
        }
      }
    } catch (err) {
      console.warn('Erreur lors de la récupération des sous-dossiers:', err);
    }
  }, [user, API_BASE, getAuthHeaders, studyFolderId]);

  /**
   * Create a new subfolder in Study (e.g., Maths, Finance, History)
   * 
   * @param name - Name of the subfolder
   * @param description - Optional description
   * @param color - Optional color (hex format)
   * @param icon - Optional icon name
   * @returns True if creation successful, false otherwise
   */
  const createSubfolder = useCallback(async (
    name: string,
    description?: string,
    color: string = '#8B5CF6',
    icon: string = 'folder'
  ): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({ name, color, icon });
      if (description) {
        params.append('description', description);
      }

      const response = await fetch(`${API_BASE}/files/study-folders?${params}`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la création du dossier');
      }

      await refreshSubfolders();

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders, refreshSubfolders]);

  /**
   * Delete a subfolder from Study
   * Files inside will be moved to Study root
   * 
   * @param folderId - Unique identifier of the subfolder to delete
   * @returns True if deletion successful, false otherwise
   */
  const deleteSubfolder = useCallback(async (folderId: string): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE}/files/folders/${folderId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la suppression');
      }

      setFolders(prev => prev.filter(f => f.id !== folderId));
      await refreshFiles();

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders, refreshFiles]);

  /**
   * Rename a subfolder
   * 
   * @param folderId - Unique identifier of the subfolder
   * @param newName - New name for the subfolder
   * @returns True if rename successful, false otherwise
   */
  const renameSubfolder = useCallback(async (folderId: string, newName: string): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({ new_name: newName });

      const response = await fetch(`${API_BASE}/files/folders/${folderId}/rename?${params}`, {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors du renommage');
      }

      const result = await response.json();
      
      setFolders(prev => prev.map(f => 
        f.id === folderId 
          ? { ...f, name: result.folder.name, updated_at: result.folder.updated_at }
          : f
      ));

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Get subfolder details by ID
   * 
   * @param folderId - Unique identifier of the subfolder
   * @returns Folder object or null if not found
   */
  const getSubfolderById = useCallback(async (folderId: string): Promise<StudyFolder | null> => {
    if (!user) return null;

    try {
      const response = await fetch(`${API_BASE}/files/folders/${folderId}`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const result = await response.json();
        return result || null;
      } else {
        return null;
      }
    } catch (err) {
      console.warn('Erreur lors de la récupération du sous-dossier:', err);
      return null;
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Navigate to a specific subfolder
   * Updates current folder state and refreshes files
   * 
   * @param folderId - Target subfolder ID, or null for Study root
   */
  const navigateToSubfolder = useCallback(async (folderId: string | null) => {
    setCurrentFolder(folderId);
    // Don't call refresh here - will be handled by useEffect watching currentFolder

    if (folderId) {
      const folderInfo = await getSubfolderById(folderId);
      setCurrentFolderInfo(folderInfo);
    } else {
      setCurrentFolderInfo(null);
    }
  }, [getSubfolderById]);

  /**
   * Get statistics for Study mode
   * Includes total files, size, and breakdown by subject
   */
  const getStats = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      // Get overall stats
      const statsResponse = await fetch(`${API_BASE}/files/stats`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      // Get study files to calculate subjects
      const filesResponse = await fetch(`${API_BASE}/files/study-files?limit=100`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (statsResponse.ok && filesResponse.ok) {
        const overallStats = await statsResponse.json();
        const filesData = await filesResponse.json();
        
        // Calculate subjects from folders
        const subjectCounts = folders.reduce((acc, folder) => {
          acc.push({
            name: folder.name,
            file_count: folder.file_count,
          });
          return acc;
        }, [] as { name: string; file_count: number }[]);

        // Get recent uploads (last 5)
        const recentFiles = (filesData.files || [])
          .sort((a: StudyFile, b: StudyFile) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
          .slice(0, 5);

        setStats({
          total_files: filesData.files?.length || 0,
          total_size: filesData.files?.reduce((sum: number, f: StudyFile) => sum + f.file_size, 0) || 0,
          subjects: subjectCounts,
          recent_uploads: recentFiles,
        });
      }
    } catch (err) {
      console.warn('Erreur lors de la récupération des stats:', err);
    }
  }, [user, API_BASE, getAuthHeaders, folders]);

  // Initialize on mount (only once)
  useEffect(() => {
    if (user && !initialLoadDone.current) {
      initializeStudyFolder();
      refreshFiles(undefined);
      refreshSubfolders();
      initialLoadDone.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Refresh files when currentFolder changes (skip initial mount)
  useEffect(() => {
    if (user && initialLoadDone.current && currentFolder !== null) {
      refreshFiles(currentFolder || undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolder]);

  // Refresh stats when folders change
  useEffect(() => {
    if (user && folders.length > 0) {
      getStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folders.length]); // Only when folder count changes

  return {
    files,
    folders,
    stats,
    loading,
    error,
    uploadProgress,
    currentFolder,
    currentFolderInfo,
    studyFolderId,
    uploadFile,
    deleteFile,
    updateFileTags,
    moveFileToFolder,
    refreshFiles,
    getFileById,
    createSubfolder,
    deleteSubfolder,
    renameSubfolder,
    refreshSubfolders,
    navigateToSubfolder,
    getSubfolderById,
    getStats,
  };
};
