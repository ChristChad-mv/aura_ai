"""
Schemas Pydantic pour les fichiers utilisateur (Library)
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from uuid import UUID


class UserFileBase(BaseModel):
    """Schema de base pour les fichiers utilisateur"""
    original_name: str = Field(..., description="Nom original du fichier")
    tags: List[str] = Field(default=[], description="Tags pour organiser le fichier")


class UserFileCreate(UserFileBase):
    """Schema pour créer un fichier (via upload)"""
    pass


class UserFileUpdate(BaseModel):
    """Schema pour mettre à jour un fichier"""
    tags: Optional[List[str]] = Field(None, description="Nouveaux tags")


class UserFile(UserFileBase):
    """Schema complet d'un fichier utilisateur"""
    id: UUID
    user_id: UUID
    file_type: str = Field(..., description="Type de fichier (image, pdf, document, etc.)")
    mime_type: str = Field(..., description="Type MIME du fichier")
    file_size: int = Field(..., description="Taille du fichier en bytes")
    gcs_bucket: str = Field(..., description="Nom du bucket GCS")
    gcs_path: str = Field(..., description="Chemin complet GCS (gs://bucket/path)")
    gcs_url: str = Field(..., description="URL signée pour accéder au fichier")
    thumbnail_url: Optional[str] = Field(None, description="URL du thumbnail (images/PDFs)")
    created_at: datetime = Field(..., description="Date de création")
    updated_at: datetime = Field(..., description="Date de dernière modification")
    metadata: Dict[str, Any] = Field(default={}, description="Métadonnées extraites du fichier")
    upload_source: str = Field(default="manual", description="Source de l'upload")
    folder_id: Optional[UUID] = Field(None, description="ID du dossier parent")

    class Config:
        from_attributes = True


class UserFileList(BaseModel):
    """Schema pour la liste paginée des fichiers"""
    files: List[UserFile]
    total: int = Field(..., description="Nombre total de fichiers")
    limit: int = Field(..., description="Limite par page")
    offset: int = Field(..., description="Décalage pour la pagination")


class UserFileStats(BaseModel):
    """Schema pour les statistiques des fichiers d'un utilisateur"""
    user_id: UUID
    total_files: int = Field(default=0, description="Nombre total de fichiers")
    total_size: int = Field(default=0, description="Taille totale en bytes")
    images_count: int = Field(default=0, description="Nombre d'images")
    documents_count: int = Field(default=0, description="Nombre de documents")


class FileUploadResponse(BaseModel):
    """Schema de réponse pour l'upload de fichier"""
    success: bool
    file: UserFile
    message: str


class FileDeleteResponse(BaseModel):
    """Schema de réponse pour la suppression de fichier"""
    success: bool
    message: str


class FileUrlRefreshResponse(BaseModel):
    """Schema de réponse pour le rafraîchissement d'URL"""
    success: bool
    new_url: str
    file: Optional[UserFile] = None


# Schemas pour les filtres et requêtes

class FileTypeFilter(BaseModel):
    """Filtres disponibles pour les types de fichiers"""
    file_type: Optional[str] = Field(None, description="Filtrer par type (image, pdf, document, etc.)")


class FilePaginationQuery(BaseModel):
    """Paramètres de pagination pour les listes de fichiers"""
    limit: int = Field(default=50, ge=1, le=100, description="Nombre d'éléments par page")
    offset: int = Field(default=0, ge=0, description="Décalage pour la pagination")


class FileSearchQuery(FilePaginationQuery, FileTypeFilter):
    """Paramètres de recherche combinés"""
    pass


# Enums pour les types de fichiers supportés

from enum import Enum

class SupportedFileType(str, Enum):
    """Types de fichiers supportés par la Library"""
    IMAGE = "image"
    PDF = "pdf" 
    DOCUMENT = "document"
    TEXT = "text"
    SPREADSHEET = "spreadsheet"
    PRESENTATION = "presentation"
    OTHER = "other"


class UploadSource(str, Enum):
    """Sources d'upload possibles"""
    MANUAL = "manual"          # Upload manuel par l'utilisateur
    AGENT_GENERATED = "agent_generated"  # Généré par l'agent
    INTEGRATION = "integration"  # Via une intégration (Drive, etc.)


# Schemas pour les réponses d'erreur

class FileErrorResponse(BaseModel):
    """Schema pour les erreurs liées aux fichiers"""
    success: bool = False
    error: str = Field(..., description="Message d'erreur")
    error_code: Optional[str] = Field(None, description="Code d'erreur spécifique")
    details: Optional[Dict[str, Any]] = Field(None, description="Détails supplémentaires")