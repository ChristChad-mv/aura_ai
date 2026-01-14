import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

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

export interface LibraryStats {
  user_id: string;
  total_files: number;
  total_size: number;
  images_count: number;
  documents_count: number;
}

interface UseLibraryReturn {
  files: LibraryFile[];
  folders: LibraryFolder[];
  stats: LibraryStats | null;
  loading: boolean;
  error: string | null;
  uploadProgress: number;
  currentFolder: string | null;
  currentFolderInfo: LibraryFolder | null; // ✅ AJOUT
  
  // File actions
  uploadFile: (file: File, tags?: string[], folderId?: string) => Promise<boolean>;
  deleteFile: (fileId: string) => Promise<boolean>;
  updateFileTags: (fileId: string, tags: string[]) => Promise<boolean>;
  moveFileToFolder: (fileId: string, folderId: string | null) => Promise<boolean>;
  refreshFiles: (fileType?: string, folderId?: string) => Promise<void>;
  
  // Folder actions
  createFolder: (name: string, description?: string, parentFolderId?: string) => Promise<boolean>;
  deleteFolder: (folderId: string) => Promise<boolean>;
  renameFolder: (folderId: string, newName: string) => Promise<boolean>;
  refreshFolders: (parentFolderId?: string) => Promise<void>;
  navigateToFolder: (folderId: string | null) => void;
  getFolderById: (folderId: string) => Promise<LibraryFolder | null>; // ✅ AJOUT
  
  // Stats
  getStats: () => Promise<void>;
}

export const useLibrary = (): UseLibraryReturn => {
  const { user } = useAuth();
  const [files, setFiles] = useState<LibraryFile[]>([]);
  const [folders, setFolders] = useState<LibraryFolder[]>([]);
  const [stats, setStats] = useState<LibraryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [currentFolderInfo, setCurrentFolderInfo] = useState<LibraryFolder | null>(null); // ✅ AJOUT

  const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

  // Helper pour les headers avec auth (utilisation des cookies)
  const getAuthHeaders = useCallback(() => {
    return {
      'Content-Type': 'application/json',
    };
  }, []);

  // Récupérer les statistiques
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
      // Les stats ne sont pas critiques, on ne bloque pas l'interface
      console.warn('Erreur lors de la récupération des stats:', err);
    }
  }, [user, API_BASE, getAuthHeaders]);

  // Récupérer les fichiers avec filtres optionnels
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

      // ✅ AMÉLIORATION : Gérer proprement root vs subfolder
      if (folderId !== undefined) {
        // Si folderId est explicitement passé, l'utiliser
        params.append('folder_id', folderId === 'root' ? 'root' : folderId);
      } else if (currentFolder) {
        // Sinon utiliser currentFolder
        params.append('folder_id', currentFolder);
      } else {
        // Par défaut : root
        params.append('folder_id', 'root');
      }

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
  }, [user, API_BASE, getAuthHeaders, currentFolder]);

  // Upload d'un fichier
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

      // Construire l'URL avec les query params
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

      // Rafraîchir la liste des fichiers et stats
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

  // Supprimer un fichier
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

      // Retirer le fichier de la liste locale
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

  // Mettre à jour les tags d'un fichier (CORRECTION: PUT au lieu de PATCH)
  const updateFileTags = useCallback(async (fileId: string, tags: string[]): Promise<boolean> => {
    if (!user) {
      setError('Vous devez être connecté');
      return false;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE}/files/${fileId}/tags`, {
        method: 'PUT', // CORRECTION: PUT au lieu de PATCH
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
      
      // Mettre à jour le fichier dans la liste locale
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

  // Déplacer un fichier vers un dossier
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

      // Rafraîchir la liste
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

  // ========================================
  // GESTION DES DOSSIERS
  // ========================================

  // Récupérer les dossiers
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

  // Créer un dossier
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

      // Rafraîchir la liste des dossiers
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

  // Supprimer un dossier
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

      // Retirer le dossier de la liste locale
      setFolders(prev => prev.filter(f => f.id !== folderId));
      
      // Rafraîchir les fichiers car ils ont été déplacés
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

  // Renommer un dossier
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
      
      // Mettre à jour le dossier dans la liste locale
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

  // Récupérer les infos d'un dossier spécifique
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
        // ✅ Le backend retourne directement les données du dossier
        return result || null;
      } else {
        return null;
      }
    } catch (err) {
      console.warn('Erreur lors de la récupération du dossier:', err);
      return null;
    }
  }, [user, API_BASE, getAuthHeaders]);

  // Naviguer vers un dossier
  const navigateToFolder = useCallback(async (folderId: string | null) => {
    setCurrentFolder(folderId);
    refreshFiles(undefined, folderId || 'root');
    refreshFolders(folderId || undefined);

    if (folderId) {
      const folderInfo = await getFolderById(folderId);
      setCurrentFolderInfo(folderInfo);
    } else {
      setCurrentFolderInfo(null);
    }
  }, [refreshFiles, refreshFolders, getFolderById]);

  // Charger les données au montage du composant
  useEffect(() => {
    if (user) {
      refreshFiles();
      refreshFolders();
      getStats();
    }
  }, [user, refreshFiles, refreshFolders, getStats]);

  return {
    files,
    folders,
    stats,
    loading,
    error,
    uploadProgress,
    currentFolder,
    currentFolderInfo, // ✅ AJOUT
    uploadFile,
    deleteFile,
    updateFileTags,
    moveFileToFolder,
    refreshFiles,
    createFolder,
    deleteFolder,
    renameFolder,
    refreshFolders,
    navigateToFolder,
    getFolderById, // ✅ AJOUT
    getStats,
  };
};