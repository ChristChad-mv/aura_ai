import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import supabase from '../../supabaseClient';
import { config } from '@/lib/config';

/**
 * Interface for a file in the user's library
 * Represents a file stored in Google Cloud Storage with metadata in Supabase
 */
export interface LibraryFile {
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
  tags: string[];
  metadata: Record<string, unknown>;
  upload_source: string;
  folder_id?: string;
}

/**
 * Simplified interface for file mentions in chat
 * Contains only essential fields needed for @doc mentions
 */
export interface SimpleLibraryFile {
  original_name: string;
  gcs_path: string;
}

/**
 * Interface for a folder in the user's library
 */
export interface LibraryFolder {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  parent_folder_id?: string;
  gcs_path: string;
  color: string;
  icon: string;
  created_at: string;
  updated_at: string;
  file_count: number;
  subfolder_count?: number;
}

/**
 * Interface for library statistics
 */
export interface LibraryStats {
  user_id: string;
  total_files: number;
  total_size: number;
  images_count: number;
  documents_count: number;
}

/**
 * Return type for the useLibrary hook
 */
interface UseLibraryReturn {
  files: LibraryFile[];
  folders: LibraryFolder[];
  stats: LibraryStats | null;
  loading: boolean;
  error: string | null;
  uploadProgress: number;
  currentFolder: string | null;
  currentFolderInfo: LibraryFolder | null;
  
  uploadFile: (file: File, tags?: string[], folderId?: string) => Promise<boolean>;
  deleteFile: (fileId: string) => Promise<boolean>;
  updateFileTags: (fileId: string, tags: string[]) => Promise<boolean>;
  moveFileToFolder: (fileId: string, folderId: string | null) => Promise<boolean>;
  refreshFiles: (fileType?: string, folderId?: string) => Promise<void>;
  getAllUserFiles: () => Promise<SimpleLibraryFile[]>;
  getFileById: (fileId: string) => Promise<LibraryFile | null>;
  
  createFolder: (name: string, description?: string, parentFolderId?: string) => Promise<boolean>;
  deleteFolder: (folderId: string) => Promise<boolean>;
  renameFolder: (folderId: string, newName: string) => Promise<boolean>;
  refreshFolders: (parentFolderId?: string) => Promise<void>;
  navigateToFolder: (folderId: string | null) => void;
  getFolderById: (folderId: string) => Promise<LibraryFolder | null>;
  
  getStats: () => Promise<void>;
}

/**
 * Custom hook for managing user's file library
 * Handles file uploads, folder management, and interaction with GCS and Supabase
 * 
 * Features:
 * - File upload to GCS with metadata storage in Supabase
 * - Folder hierarchy management
 * - File tagging and search
 * - Statistics tracking
 * - RPC function for fast file retrieval (used in @doc mentions)
 * 
 * @returns Object containing library state and management functions
 * 
 * @example
 * const { files, uploadFile, getAllUserFiles } = useLibrary()
 * await uploadFile(file, ['important'], folderId)
 * const allFiles = await getAllUserFiles()
 */
export const useLibrary = (): UseLibraryReturn => {
  const { user } = useAuth();
  const [files, setFiles] = useState<LibraryFile[]>([]);
  const [folders, setFolders] = useState<LibraryFolder[]>([]);
  const [stats, setStats] = useState<LibraryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [currentFolderInfo, setCurrentFolderInfo] = useState<LibraryFolder | null>(null);
  
  // Use ref to track if initial load is done
  const initialLoadDone = useRef(false);

  const API_BASE = config.apiUrl;

  const getAuthHeaders = useCallback(() => {
    return {
      'Content-Type': 'application/json',
    };
  }, []);

  /**
   * Fetch library statistics for the current user
   * Updates stats state with total files, size, and file type counts
   */
  const getStats = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      const response = await fetch(`${API_BASE}/files/stats`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const result = await response.json();
        setStats(result);
      }
    } catch (err) {
      console.warn('Erreur lors de la récupération des stats:', err);
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Fetch all user files via Supabase RPC function
   * Used for @doc mentions to get all files across all folders
   * This is faster than querying through the REST API with folder filters
   * 
   * @returns Array of simplified file objects with only name and gcs_path
   * 
   * @example
   * const files = await getAllUserFiles()
   * console.log(files) // [{ original_name: "doc.pdf", gcs_path: "gs://..." }]
   */
  const getAllUserFiles = useCallback(async (): Promise<SimpleLibraryFile[]> => {
    if (!user) {
      return [];
    }

    try {
      const { data, error } = await supabase.rpc('get_all_user_files', {
        p_user_id: user.id
      });

      if (error) {
        console.error('❌ getAllUserFiles: Erreur RPC:', error);
        throw error;
      }
      
      return data || [];
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error('❌ getAllUserFiles: Erreur:', errorMessage);
      setError(errorMessage);
      return [];
    }
  }, [user]);

  /**
   * Fetch files with optional filters
   * 
   * @param fileType - Optional file type filter (image, pdf, etc.)
   * @param folderId - Optional folder ID filter, or 'root' for root files
   */
  const refreshFiles = useCallback(async (fileType?: string, folderId?: string): Promise<void> => {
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
      
      if (fileType) {
        params.append('file_type', fileType);
      }

      // Use explicit folderId if provided, otherwise 'root'
      const targetFolder = folderId !== undefined ? (folderId === 'root' ? 'root' : folderId) : 'root';
      params.append('folder_id', targetFolder);

      const response = await fetch(`${API_BASE}/files?${params}`, {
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
   * Upload a file to Google Cloud Storage
   * 
   * @param file - File object to upload
   * @param tags - Optional array of tags for organization
   * @param folderId - Optional folder ID where to place the file
   * @returns True if upload successful, false otherwise
   */
  const uploadFile = useCallback(async (file: File, tags: string[] = [], folderId?: string): Promise<boolean> => {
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
        params.append('tags', tags.join(','));
      }
      if (folderId) {
        params.append('folder_id', folderId);
      } else if (currentFolder) {
        params.append('folder_id', currentFolder);
      }

      const response = await fetch(`${API_BASE}/files/upload?${params}`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de l\'upload');
      }

      setUploadProgress(100);

      await refreshFiles();
      await getStats();

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [user, API_BASE, currentFolder, refreshFiles, getStats]);

  /**
   * Delete a file from the library
   * Removes file from both GCS and Supabase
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
      await getStats();

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, getAuthHeaders, getStats]);

  /**
   * Update tags for a file
   * 
   * @param fileId - Unique identifier of the file
   * @param tags - New array of tags to assign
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

      const response = await fetch(`${API_BASE}/files/${fileId}/tags`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tags }),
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
   * Move a file to a different folder
   * 
   * @param fileId - Unique identifier of the file to move
   * @param folderId - Target folder ID, or null to move to root
   * @returns True if move successful, false otherwise
   */
  const moveFileToFolder = useCallback(async (fileId: string, folderId: string | null): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (folderId) {
        params.append('folder_id', folderId);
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
   * Fetch folders with optional parent filter
   * 
   * @param parentFolderId - Optional parent folder ID to filter by
   */
  const refreshFolders = useCallback(async (parentFolderId?: string): Promise<void> => {
    if (!user) return;

    try {
      const params = new URLSearchParams();
      if (parentFolderId) {
        params.append('parent_folder_id', parentFolderId);
      }

      const response = await fetch(`${API_BASE}/files/folders?${params}`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const result = await response.json();
        setFolders(result.folders || []);
      }
    } catch (err) {
      console.warn('Erreur lors de la récupération des dossiers:', err);
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Create a new folder in the library
   * 
   * @param name - Name of the new folder
   * @param description - Optional description
   * @param parentFolderId - Optional parent folder for nested structure
   * @returns True if creation successful, false otherwise
   */
  const createFolder = useCallback(async (
    name: string, 
    description?: string, 
    parentFolderId?: string
  ): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({ name });
      if (description) {
        params.append('description', description);
      }
      if (parentFolderId) {
        params.append('parent_folder_id', parentFolderId);
      } else if (currentFolder) {
        params.append('parent_folder_id', currentFolder);
      }

      const response = await fetch(`${API_BASE}/files/folders?${params}`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la création du dossier');
      }

      await refreshFolders(parentFolderId || currentFolder || undefined);

      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE, currentFolder, getAuthHeaders, refreshFolders]);

  /**
   * Delete a folder
   * Files inside will be moved to root
   * 
   * @param folderId - Unique identifier of the folder to delete
   * @returns True if deletion successful, false otherwise
   */
  const deleteFolder = useCallback(async (folderId: string): Promise<boolean> => {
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
   * Rename a folder
   * 
   * @param folderId - Unique identifier of the folder
   * @param newName - New name for the folder
   * @returns True if rename successful, false otherwise
   */
  const renameFolder = useCallback(async (folderId: string, newName: string): Promise<boolean> => {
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
   * Get folder details by ID
   * 
   * @param folderId - Unique identifier of the folder
   * @returns Folder object or null if not found
   */
  const getFolderById = useCallback(async (folderId: string): Promise<LibraryFolder | null> => {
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
      console.warn('Erreur lors de la récupération du dossier:', err);
      return null;
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Get file details by ID
   * Retrieves full metadata for a specific file
   * 
   * @param fileId - Unique identifier of the file
   * @returns File object with all metadata, or null if not found
   * 
   * @example
   * const file = await getFileById('123-456-789')
   * if (file) {
   *   console.log(file.original_name, file.gcs_url)
   * }
   */
  const getFileById = useCallback(async (fileId: string): Promise<LibraryFile | null> => {
    if (!user) {
      console.warn('getFileById: User not authenticated');
      return null;
    }

    try {
      const response = await fetch(`${API_BASE}/files/${fileId}`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        console.error(`getFileById: Failed to fetch file ${fileId}`);
        return null;
      }

      const file = await response.json();
      return file;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error('getFileById: Error:', errorMessage);
      return null;
    }
  }, [user, API_BASE, getAuthHeaders]);

  /**
   * Navigate to a specific folder
   * Updates current folder state and refreshes files/folders
   * 
   * @param folderId - Target folder ID, or null for root
   */
  const navigateToFolder = useCallback(async (folderId: string | null) => {
    setCurrentFolder(folderId);
    // Don't call refresh here - will be handled by useEffect watching currentFolder
    
    if (folderId) {
      const folderInfo = await getFolderById(folderId);
      setCurrentFolderInfo(folderInfo);
    } else {
      setCurrentFolderInfo(null);
    }
  }, [getFolderById]);

  // Initial load when user is available
  useEffect(() => {
    if (user && !initialLoadDone.current) {
      refreshFiles('', 'root');
      refreshFolders();
      getStats();
      initialLoadDone.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]); // Only run when user changes

  // Refresh files and folders when currentFolder changes (skip initial mount)
  useEffect(() => {
    if (user && initialLoadDone.current && currentFolder !== null) {
      refreshFiles(undefined, currentFolder || 'root');
      refreshFolders(currentFolder || undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolder]); // Only run when currentFolder changes

  return {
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
    updateFileTags,
    moveFileToFolder,
    refreshFiles,
    getAllUserFiles,
    getFileById,
    createFolder,
    deleteFolder,
    renameFolder,
    refreshFolders,
    navigateToFolder,
    getFolderById,
    getStats,
  };
};