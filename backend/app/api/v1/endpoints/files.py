"""
API endpoints pour la gestion des fichiers utilisateur (Library)
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, Request, Response
from fastapi.security import HTTPBearer
from typing import List, Optional

from ....services.file_service import FileService
from ....schemas.file import (
    UserFile, UserFileList, UserFileStats, FileUploadResponse,
    FileDeleteResponse, FileUrlRefreshResponse,
    FileSearchQuery, UserFileUpdate
)

from ....db.supabase_client import create_supabase_client, get_current_user
from supabase_auth import User

router = APIRouter(prefix="/files", tags=["Library"])
security = HTTPBearer()


@router.post("/upload-study", response_model=FileUploadResponse)
async def upload_study_file(
    file: UploadFile = File(...),
    tags: Optional[str] = Query(None, description="Tags additionnels séparés par des virgules"),
    folder_id: Optional[str] = Query(None, description="ID du sous-dossier dans Study (optionnel)"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Upload un fichier dans StudyMode
    
    - Crée automatiquement le dossier "Study" si nécessaire
    - Place le fichier dans le dossier Study (ou sous-dossier si spécifié)
    - Ajoute automatiquement le tag "study"
    
    - **file**: Fichier à uploader
    - **tags**: Tags additionnels optionnels
    - **folder_id**: ID du sous-dossier dans Study (ex: Maths, Finance)
    """
    # Validation de la taille du fichier (max 50MB)
    max_size = 50 * 1024 * 1024  # 50MB
    if file.size and file.size > max_size:
        raise HTTPException(
            status_code=413, 
            detail=f"Fichier trop volumineux. Taille maximum: {max_size // (1024*1024)}MB"
        )
    
    # Validation du type de fichier
    allowed_types = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf',
        'text/plain', 'text/csv', 'text/markdown',
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ]
    
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Type de fichier non supporté: {file.content_type}"
        )
    
    # ✅ Obtenir ou créer le dossier Study
    study_folder_id = await file_service.get_or_create_study_folder(str(current_user.id))
    
    # Si un folder_id est fourni, vérifier qu'il est bien un sous-dossier de Study
    target_folder_id = study_folder_id
    if folder_id:
        # Vérifier que le dossier existe et appartient à Study
        folder_info = await file_service.get_folder_by_id(folder_id, str(current_user.id))
        if folder_info.get('parent_folder_id') == study_folder_id:
            target_folder_id = folder_id
        else:
            raise HTTPException(
                status_code=400,
                detail="Le dossier spécifié n'est pas un sous-dossier de Study"
            )
    
    # Parser les tags et ajouter automatiquement "study"
    parsed_tags = ['study']  # ✅ Tag "study" toujours présent
    if tags:
        additional_tags = [tag.strip() for tag in tags.split(',') if tag.strip()]
        parsed_tags.extend(additional_tags)
    
    # Upload dans le dossier Study
    return await file_service.upload_file(
        file=file,
        user_id=str(current_user.id),
        tags=parsed_tags,
        folder_id=target_folder_id
    )


@router.post("/upload", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    tags: Optional[str] = Query(None, description="Tags séparés par des virgules"),
    folder_id: Optional[str] = Query(None, description="ID du dossier où placer le fichier"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Upload un fichier dans la Library de l'utilisateur
    
    - **file**: Fichier à uploader (images, PDFs, documents, etc.)
    - **tags**: Tags optionnels séparés par des virgules pour organiser le fichier
    - **folder_id**: ID optionnel du dossier où placer le fichier
    """
    # Validation de la taille du fichier (max 50MB)
    max_size = 50 * 1024 * 1024  # 50MB
    if file.size and file.size > max_size:
        raise HTTPException(
            status_code=413, 
            detail=f"Fichier trop volumineux. Taille maximum: {max_size // (1024*1024)}MB"
        )
    
    # Validation du type de fichier
    allowed_types = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf',
        'text/plain', 'text/csv', 'text/markdown',
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ]
    
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Type de fichier non supporté: {file.content_type}"
        )
    
    # Parser les tags
    parsed_tags = []
    if tags:
        parsed_tags = [tag.strip() for tag in tags.split(',') if tag.strip()]
    
    return await file_service.upload_file(
        file=file,
        user_id=str(current_user.id),
        tags=parsed_tags,
        folder_id=folder_id
    )


@router.get("/", response_model=UserFileList)
async def get_user_files(
    file_type: Optional[str] = Query(None, description="Filtrer par type de fichier"),
    folder_id: Optional[str] = Query(None, description="Filtrer par dossier"),
    limit: int = Query(50, ge=1, le=100, description="Nombre d'éléments par page"),
    offset: int = Query(0, ge=0, description="Décalage pour la pagination"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Récupère la liste des fichiers de l'utilisateur avec pagination et filtres
    
    - **file_type**: Filtrer par type (image, pdf, document, text, etc.)
    - **folder_id**: Filtrer par dossier (null ou 'root' pour la racine)
    - **limit**: Nombre maximum de fichiers à retourner (1-100)
    - **offset**: Nombre de fichiers à ignorer pour la pagination
    """
    return await file_service.get_user_files(
        user_id=str(current_user.id),
        file_type=file_type,
        folder_id=folder_id,
        limit=limit,
        offset=offset
    )


@router.get("/stats", response_model=UserFileStats)
async def get_user_file_stats(
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Récupère les statistiques des fichiers de l'utilisateur
    
    Retourne le nombre total de fichiers, la taille totale utilisée,
    le nombre de fichiers traités par RAG, etc.
    """
    return await file_service.get_user_stats(user_id=str(current_user.id))


@router.get("/study-files", response_model=UserFileList)
async def get_study_files(
    folder_id: Optional[str] = Query(None, description="ID du sous-dossier dans Study (optionnel)"),
    limit: int = Query(50, ge=1, le=100, description="Nombre d'éléments par page"),
    offset: int = Query(0, ge=0, description="Décalage pour la pagination"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Récupère les fichiers du dossier Study pour StudyMode
    
    - Si folder_id est null, retourne les fichiers à la racine du dossier Study
    - Si folder_id est fourni, retourne les fichiers du sous-dossier (Maths, Finance, etc.)
    
    - **folder_id**: ID du sous-dossier (null pour la racine de Study)
    - **limit**: Nombre maximum de fichiers à retourner (1-100)
    - **offset**: Nombre de fichiers à ignorer pour la pagination
    """
    # Obtenir ou créer le dossier Study
    study_folder_id = await file_service.get_or_create_study_folder(str(current_user.id))
    
    # Si un folder_id est fourni, vérifier qu'il appartient à Study
    target_folder_id = study_folder_id
    if folder_id:
        folder_info = await file_service.get_folder_by_id(folder_id, str(current_user.id))
        if folder_info.get('parent_folder_id') == study_folder_id:
            target_folder_id = folder_id
        else:
            raise HTTPException(
                status_code=400,
                detail="Le dossier spécifié n'est pas un sous-dossier de Study"
            )
    
    # Récupérer les fichiers du dossier Study (ou sous-dossier)
    return await file_service.get_user_files(
        user_id=str(current_user.id),
        folder_id=target_folder_id,
        limit=limit,
        offset=offset
    )


@router.get("/study-folders", response_model=dict)
async def get_study_folders(
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Récupère les sous-dossiers du dossier Study (Maths, Finance, etc.)
    
    Utile pour afficher la navigation dans StudyMode
    """
    # Obtenir ou créer le dossier Study
    study_folder_id = await file_service.get_or_create_study_folder(str(current_user.id))
    
    # Récupérer les sous-dossiers de Study
    return await file_service.get_user_folders(
        user_id=str(current_user.id),
        parent_folder_id=study_folder_id
    )


@router.post("/study-folders", response_model=dict)
async def create_study_subfolder(
    name: str = Query(..., description="Nom du sous-dossier (ex: Maths, Finance)"),
    description: Optional[str] = Query(None, description="Description du dossier"),
    color: str = Query('#8B5CF6', description="Couleur du dossier (hex)"),
    icon: str = Query('folder', description="Icône du dossier"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Crée un sous-dossier dans Study (ex: Maths, Finance, History)
    
    - **name**: Nom du sous-dossier (requis)
    - **description**: Description optionnelle
    - **color**: Couleur pour l'UI (hex, par défaut violet)
    - **icon**: Icône pour l'UI (par défaut 'folder')
    """
    # Obtenir ou créer le dossier Study
    study_folder_id = await file_service.get_or_create_study_folder(str(current_user.id))
    
    # Créer le sous-dossier dans Study
    return await file_service.create_folder(
        user_id=str(current_user.id),
        name=name,
        description=description,
        parent_folder_id=study_folder_id,  # ✅ Parent = Study
        color=color,
        icon=icon
    )


# ========================================
# ENDPOINTS POUR LES DOSSIERS
# ========================================

@router.post("/folders", response_model=dict)
async def create_folder(
    name: str = Query(..., description="Nom du dossier"),
    description: Optional[str] = Query(None, description="Description du dossier"),
    parent_folder_id: Optional[str] = Query(None, description="ID du dossier parent"),
    color: str = Query('#3B82F6', description="Couleur du dossier (hex)"),
    icon: str = Query('folder', description="Icône du dossier"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Crée un nouveau dossier dans la Library
    
    - **name**: Nom du dossier (requis)
    - **description**: Description optionnelle
    - **parent_folder_id**: ID du dossier parent pour créer un sous-dossier
    - **color**: Couleur pour l'UI (hex, par défaut #3B82F6)
    - **icon**: Icône pour l'UI (par défaut 'folder')
    """
    return await file_service.create_folder(
        user_id=str(current_user.id),
        name=name,
        description=description,
        parent_folder_id=parent_folder_id,
        color=color,
        icon=icon
    )


@router.get("/folders", response_model=dict)
async def get_user_folders(
    parent_folder_id: Optional[str] = Query(None, description="ID du dossier parent"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Récupère la liste des dossiers de l'utilisateur
    
    - **parent_folder_id**: ID du dossier parent (null pour les dossiers racine)
    """
    return await file_service.get_user_folders(
        user_id=str(current_user.id),
        parent_folder_id=parent_folder_id
    )


@router.get("/folders/{folder_id}", response_model=dict)
async def get_folder(
    folder_id: str,
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Récupère les détails d'un dossier spécifique
    
    - **folder_id**: ID unique du dossier
    """
    return await file_service.get_folder_by_id(
        folder_id=folder_id,
        user_id=str(current_user.id)
    )


@router.put("/folders/{folder_id}/rename", response_model=dict)
async def rename_folder(
    folder_id: str,
    new_name: str = Query(..., description="Nouveau nom du dossier"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Renomme un dossier
    
    - **folder_id**: ID unique du dossier
    - **new_name**: Nouveau nom du dossier
    """
    return await file_service.rename_folder(
        folder_id=folder_id,
        user_id=str(current_user.id),
        new_name=new_name
    )


@router.delete("/folders/{folder_id}", response_model=dict)
async def delete_folder(
    folder_id: str,
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Supprime un dossier
    
    ⚠️ Les fichiers dans le dossier seront déplacés vers la racine.
    Les sous-dossiers seront également déplacés vers la racine.
    
    - **folder_id**: ID unique du dossier à supprimer
    """
    return await file_service.delete_folder(
        folder_id=folder_id,
        user_id=str(current_user.id)
    )


@router.get("/types/supported")
async def get_supported_file_types():
    """
    Retourne la liste des types de fichiers supportés par la Library
    
    Utile pour le frontend pour valider les uploads côté client.
    """
    return {
        "supported_types": {
            "images": ["image/jpeg", "image/png", "image/gif", "image/webp"],
            "documents": [
                "application/pdf",
                "application/msword", 
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            ],
            "spreadsheets": [
                "application/vnd.ms-excel",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            ],
            "presentations": [
                "application/vnd.ms-powerpoint",
                "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            ],
            "text": ["text/plain", "text/csv", "text/markdown"]
        },
        "max_file_size": "50MB",
        "features": {
            "thumbnail_generation": ["images", "pdfs"],
            "folder_organization": True,
            "metadata_extraction": ["images", "pdfs"]
        }
    }


# ========================================
# ROUTES GÉNÉRIQUES (AVEC PATH PARAMS)
# ========================================

@router.get("/{file_id}", response_model=UserFile)
async def get_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Récupère les détails d'un fichier spécifique
    
    - **file_id**: ID unique du fichier
    """
    return await file_service.get_file_by_id(
        file_id=file_id,
        user_id=str(current_user.id)
    )


@router.put("/{file_id}/tags", response_model=UserFile)
async def update_file_tags(
    file_id: str,
    update_data: UserFileUpdate,
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Met à jour les tags d'un fichier
    
    - **file_id**: ID unique du fichier
    - **tags**: Nouveaux tags à assigner au fichier
    """
    if update_data.tags is None:
        raise HTTPException(status_code=400, detail="Les tags sont requis")
    
    result = await file_service.update_file_tags(
        file_id=file_id,
        user_id=str(current_user.id),
        tags=update_data.tags
    )
    
    return result["file"]


@router.post("/{file_id}/move", response_model=dict)
async def move_file_to_folder(
    file_id: str,
    folder_id: Optional[str] = Query(None, description="ID du dossier de destination (null pour racine)"),
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Déplace un fichier vers un dossier
    
    - **file_id**: ID unique du fichier
    - **folder_id**: ID du dossier de destination (null pour déplacer à la racine)
    """
    return await file_service.move_file_to_folder(
        file_id=file_id,
        user_id=str(current_user.id),
        folder_id=folder_id
    )


@router.post("/{file_id}/refresh-url", response_model=FileUrlRefreshResponse)
async def refresh_file_url(
    file_id: str,
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Rafraîchit l'URL signée d'un fichier (pour les URLs expirées)
    
    Les URLs signées GCS expirent après 24h. Cette endpoint permet
    de générer une nouvelle URL valide.
    
    - **file_id**: ID unique du fichier
    """
    return await file_service.refresh_file_url(
        file_id=file_id,
        user_id=str(current_user.id)
    )


@router.delete("/{file_id}", response_model=FileDeleteResponse)
async def delete_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    file_service: FileService = Depends(FileService)
):
    """
    Supprime définitivement un fichier
    
    ⚠️ Cette action est irréversible. Le fichier sera supprimé
    de Google Cloud Storage et de la base de données.
    
    - **file_id**: ID unique du fichier à supprimer
    """
    return await file_service.delete_file(
        file_id=file_id,
        user_id=str(current_user.id)
    )


@router.get("/proxy/pdf")
async def proxy_pdf(request: Request):
    """
    Proxy pour les PDF depuis Google Cloud Storage.
    Gère automatiquement les URLs expirées en régénérant une URL signée.
    
    ⚠️ IMPORTANT: Ne pas décoder l'URL pour préserver la signature base64 de GCS
    
    Query params:
        - url: URL signée GCS du PDF à proxifier
    
    Returns:
        Response: Contenu du PDF avec headers appropriés
    """
    import httpx
    import logging
    from urllib.parse import urlparse, unquote
    from fastapi import Request, Response, HTTPException
    
    logger = logging.getLogger(__name__)
    
    try:
        # Extraire l'URL brute depuis la query string SANS DÉCODAGE
        # FastAPI décode automatiquement, donc on doit récupérer la query string brute
        query_string = str(request.url.query)
        
        # Vérifier que le paramètre url existe
        if not query_string.startswith("url="):
            raise HTTPException(
                status_code=400,
                detail="Paramètre 'url' manquant"
            )
        
        # Récupérer l'URL SANS décoder (garder les %XX intacts pour la signature)
        url_encoded = query_string[4:]
        
        # Décoder UNIQUEMENT pour httpx
        url = unquote(url_encoded)
        
        logger.info(f"PDF Proxy Request: {url[:150]}...")
        
        # Vérifier si c'est une URL Google Cloud Storage
        is_gcs_url = "storage.googleapis.com" in url
        
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            # Essayer de récupérer le PDF
            response = await client.get(url)
            
            logger.info(f"GCS Response Status: {response.status_code}")
            
            # Si l'URL a expiré (403 Forbidden) ou si la signature est invalide (400)
            if (response.status_code in [403, 400]) and is_gcs_url:
                logger.warning(f"URL GCS invalide (status {response.status_code}), tentative de régénération...")
                
                # Extraire le chemin GCS depuis l'URL
                parsed_url = urlparse(url)
                path_parts = parsed_url.path.strip('/').split('/', 1)
                
                if len(path_parts) >= 2:
                    bucket_name = path_parts[0]
                    file_path = path_parts[1]
                    gcs_path = f"gs://{bucket_name}/{file_path}"
                    
                    logger.info(f"Régénération de l'URL pour: {gcs_path}")
                    
                    # Utiliser le service GCS pour régénérer l'URL
                    from ....services.gcs_service import GCSService
                    gcs_service = GCSService()
                    
                    try:
                        new_url = await gcs_service.refresh_signed_url(gcs_path)
                        logger.info(f"Nouvelle URL générée: {new_url[:150]}...")
                        
                        # Réessayer avec la nouvelle URL
                        response = await client.get(new_url)
                        logger.info(f"Nouvelle tentative Status: {response.status_code}")
                        
                    except Exception as refresh_error:
                        logger.error(f"Erreur lors de la régénération de l'URL: {refresh_error}")
                        raise HTTPException(
                            status_code=500,
                            detail=f"Impossible de régénérer l'URL: {str(refresh_error)}"
                        )
            
            # Vérifier si la réponse est valide
            if response.status_code != 200:
                error_body = response.text[:500]
                logger.error(f"Erreur GCS: Status {response.status_code}, Body: {error_body}")
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Erreur lors de la récupération du PDF: {error_body}"
                )
            
            # Vérifier que c'est bien un PDF
            content_type = response.headers.get("content-type", "")
            if "application/pdf" not in content_type.lower():
                logger.warning(f"Content-Type inattendu: {content_type}")
            
            logger.info(f"PDF récupéré avec succès ({len(response.content)} bytes)")
            
            # Retourner le PDF avec les bons headers
            return Response(
                content=response.content,
                media_type="application/pdf",
                headers={
                    "Content-Disposition": "inline",
                    "Cache-Control": "public, max-age=3600",
                    "Access-Control-Allow-Origin": "*",
                }
            )
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erreur proxy PDF: {type(e).__name__}: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Erreur proxy: {str(e)}"
        )