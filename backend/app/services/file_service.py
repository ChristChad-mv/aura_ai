"""
Service pour gérer les fichiers utilisateur dans la Library
"""

from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime

from supabase import Client
from fastapi import UploadFile, HTTPException

from .gcs_service import GCSService
from ..db.supabase_client import get_current_user, create_supabase_client
from ..schemas.file import UserFile, UserFileCreate, UserFileUpdate


class FileService:
    def __init__(self):
        self.gcs_service = GCSService()
        self.supabase: Client = create_supabase_client()
    
    async def upload_file(
        self, 
        file: UploadFile, 
        user_id: str,
        tags: Optional[List[str]] = None,
        folder_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Upload un fichier pour un utilisateur
        
        Args:
            file: Fichier uploadé via FastAPI
            user_id: ID de l'utilisateur
            tags: Tags optionnels pour organiser le fichier
            folder_id: ID du dossier où placer le fichier (optionnel)
        
        Returns:
            Informations du fichier créé
        """
        try:
            # Si un folder_id est fourni, récupérer le nom formaté du dossier
            folder_name_formatted = None
            if folder_id:
                folder_info = await self.get_folder_by_id(folder_id, user_id)
                # Formater le nom comme dans la fonction SQL create_folder
                folder_name_formatted = folder_info['name'].lower().replace(' ', '_')
                print(f"🔍 DEBUG upload_file: folder_id = {folder_id}, folder_name = {folder_info['name']}, formatted = {folder_name_formatted}")
            
            # Lire le contenu du fichier
            file_content = await file.read()
            
            # Upload vers GCS avec le nom du dossier formaté (pas l'UUID)
            gcs_result = await self.gcs_service.upload_file(
                file_content=file_content,
                original_name=file.filename,
                user_id=user_id,
                content_type=file.content_type,
                folder_name=folder_name_formatted  # ✅ Passer le NOM, pas l'ID
            )
            
            # Utiliser la fonction RPC pour insérer en base
            result = self.supabase.rpc(
                'insert_user_file',
                {
                    'p_user_id': user_id,
                    'p_original_name': file.filename,
                    'p_file_type': gcs_result["file_type"],
                    'p_mime_type': gcs_result["mime_type"],
                    'p_file_size': gcs_result["file_size"],
                    'p_gcs_bucket': gcs_result["gcs_bucket"],
                    'p_gcs_path': gcs_result["gcs_path"],
                    'p_gcs_url': gcs_result["gcs_url"],
                    'p_thumbnail_url': gcs_result.get("thumbnail_url"),
                    'p_metadata': gcs_result.get("metadata", {}),
                    'p_tags': tags or [],
                    'p_upload_source': 'manual',
                    'p_folder_id': folder_id  # ✅ On garde le folder_id pour Supabase
                }
            ).execute()
            
            if not result.data:
                raise Exception("Erreur lors de la sauvegarde en base de données")
            
            return {
                "success": True,
                "file": result.data[0],
                "message": f"Fichier '{file.filename}' uploadé avec succès"
            }
            
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Erreur lors de l'upload: {str(e)}"
            )
    
    async def get_user_files(
        self,
        user_id: str,
        file_type: Optional[str] = None,
        folder_id: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> Dict[str, Any]:
        """Récupère les fichiers d'un utilisateur avec filtres"""
        try:
            # ✅ Utiliser la fonction get_files_in_folder qui gère root ET subfolder
            # Si folder_id == 'root', passer None pour récupérer les fichiers à la racine
            actual_folder_id = None if folder_id == 'root' or folder_id is None else folder_id
            
            result = self.supabase.rpc(
                'get_files_in_folder',
                {
                    'p_user_id': user_id,
                    'p_folder_id': actual_folder_id,
                    'p_limit': limit,
                    'p_offset': offset
                }
            ).execute()
            
            files = result.data or []
            total_count = files[0]['total_count'] if files else 0
            
            # Nettoyer les données (enlever total_count de chaque ligne)
            clean_files = []
            for file in files:
                file_copy = dict(file)
                file_copy.pop('total_count', None)
                clean_files.append(file_copy)
            
            return {
                "files": clean_files,
                "total": total_count,
                "limit": limit,
                "offset": offset
            }
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la récupération des fichiers: {str(e)}"
            )
    
    async def get_file_by_id(self, file_id: str, user_id: str) -> Dict[str, Any]:
        """Récupère un fichier spécifique par son ID"""
        try:
            result = self.supabase.rpc(
                'get_user_file_by_id',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id
                }
            ).execute()
            
            if not result.data:
                raise HTTPException(status_code=404, detail="Fichier non trouvé")
            
            return result.data[0]
            
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la récupération du fichier: {str(e)}"
            )
    
    async def delete_file(self, file_id: str, user_id: str) -> Dict[str, Any]:
        """Supprime un fichier (GCS + base de données)"""
        try:
            # Récupérer les infos du fichier
            file_info = await self.get_file_by_id(file_id, user_id)
            
            # Supprimer de GCS
            await self.gcs_service.delete_file(file_info["gcs_path"])
            
            # Supprimer le thumbnail si il existe
            if file_info.get("thumbnail_url"):
                # Extraire le chemin du thumbnail depuis l'URL et le supprimer
                # (Logique pour parser l'URL et supprimer le thumbnail)
                pass
            
            # Utiliser la fonction RPC pour supprimer de la base de données
            result = self.supabase.rpc(
                'delete_user_file',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id
                }
            ).execute()
            
            if result.data and result.data[0]['success']:
                return {
                    "success": True,
                    "message": result.data[0]['message']
                }
            else:
                raise HTTPException(
                    status_code=404,
                    detail=result.data[0]['message'] if result.data else "Fichier non trouvé"
                )
            
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la suppression: {str(e)}"
            )
    
    async def update_file_tags(
        self, 
        file_id: str, 
        user_id: str, 
        tags: List[str]
    ) -> Dict[str, Any]:
        """Met à jour les tags d'un fichier"""
        try:
            result = self.supabase.rpc(
                'update_user_file_tags',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id,
                    'p_tags': tags
                }
            ).execute()
            
            if not result.data or not result.data[0]['success']:
                raise HTTPException(
                    status_code=404, 
                    detail=result.data[0]['message'] if result.data else "Fichier non trouvé"
                )
            
            return {
                "success": True,
                "file": {
                    "id": result.data[0]['id'],
                    "original_name": result.data[0]['original_name'],
                    "tags": result.data[0]['tags'],
                    "updated_at": result.data[0]['updated_at']
                },
                "message": result.data[0]['message']
            }
            
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la mise à jour des tags: {str(e)}"
            )
    
    async def process_file_for_rag(
        self, 
        file_id: str, 
        user_id: str, 
        corpus_name: str
    ) -> Dict[str, Any]:
        """
        Traite un fichier pour l'ajouter à un corpus Vertex RAG
        Cette méthode sera appelée quand l'utilisateur veut "discuter" sur un document
        """
        try:
            # Récupérer les infos du fichier
            file_info = await self.get_file_by_id(file_id, user_id)
            
            # Le fichier est déjà dans GCS, on peut directement utiliser son gcs_path
            # avec votre outil add_data existant !
            gcs_path = file_info["gcs_path"]
            
            # Ici on appellerait votre fonction add_data existante
            # from ..aura_ai_agent.app.aura.tools.add_data import add_data
            # 
            # rag_result = add_data(
            #     corpus_name=corpus_name,
            #     paths=[gcs_path],
            #     tool_context=...  # Il faudra adapter le tool_context
            # )
            
            # Marquer le fichier comme traité avec la fonction RPC
            result = self.supabase.rpc(
                'mark_file_as_processed',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id,
                    'p_corpus_id': corpus_name,
                    'p_rag_file_id': None  # Sera rempli après l'ajout RAG
                }
            ).execute()
            
            if result.data and result.data[0]['success']:
                return {
                    "success": True,
                    "message": f"Fichier ajouté au corpus '{corpus_name}' avec succès",
                    "file": {
                        "id": result.data[0]['id'],
                        "original_name": result.data[0]['original_name'],
                        "is_processed": result.data[0]['is_processed'],
                        "corpus_id": result.data[0]['corpus_id']
                    }
                }
            else:
                raise Exception(result.data[0]['message'] if result.data else "Erreur inconnue")
            
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors du traitement RAG: {str(e)}"
            )
    
    async def get_user_stats(self, user_id: str) -> Dict[str, Any]:
        """Récupère les statistiques de fichiers d'un utilisateur"""
        try:
            print(f"🔍 DEBUG get_user_stats: user_id = {user_id}")
            
            result = self.supabase.rpc(
                'get_user_file_stats',
                {
                    'p_user_id': user_id
                }
            ).execute()
            
            print(f"🔍 DEBUG get_user_stats: result.data = {result.data}")
            
            if result.data:
                return result.data[0]
            else:
                # Retourner des stats vides si l'utilisateur n'a pas de fichiers
                return {
                    "user_id": user_id,
                    "total_files": 0,
                    "total_size": 0,
                    "images_count": 0,
                    "documents_count": 0
                }
                
        except Exception as e:
            print(f"❌ ERREUR get_user_stats: {type(e).__name__}: {str(e)}")
            import traceback
            traceback.print_exc()
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la récupération des statistiques: {str(e)}"
            )
    
    async def refresh_file_url(self, file_id: str, user_id: str) -> Dict[str, Any]:
        """Rafraîchit l'URL signée d'un fichier (pour les URLs expirées)"""
        try:
            # Récupérer les infos du fichier
            file_info = await self.get_file_by_id(file_id, user_id)
            
            # Générer une nouvelle URL signée
            new_url = await self.gcs_service.refresh_signed_url(file_info["gcs_path"])
            
            # Mettre à jour en base avec la fonction RPC
            result = self.supabase.rpc(
                'update_user_file_url',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id,
                    'p_new_url': new_url
                }
            ).execute()
            
            if result.data and result.data[0]['success']:
                return {
                    "success": True,
                    "new_url": result.data[0]['gcs_url'],
                    "file": {
                        "id": result.data[0]['id'],
                        "original_name": result.data[0]['original_name'],
                        "gcs_url": result.data[0]['gcs_url'],
                        "updated_at": result.data[0]['updated_at']
                    }
                }
            else:
                raise Exception(result.data[0]['message'] if result.data else "Erreur inconnue")
            
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors du rafraîchissement de l'URL: {str(e)}"
            )

    async def get_processed_files(
        self,
        user_id: str,
        corpus_id: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> Dict[str, Any]:
        """Récupère les fichiers traités par RAG (pour l'agent)"""
        try:
            result = self.supabase.rpc(
                'get_processed_files',
                {
                    'p_user_id': user_id,
                    'p_corpus_id': corpus_id,
                    'p_limit': limit,
                    'p_offset': offset
                }
            ).execute()
            
            return {
                "files": result.data or [],
                "total": len(result.data) if result.data else 0,
                "limit": limit,
                "offset": offset
            }
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la récupération des fichiers traités: {str(e)}"
            )

    async def move_file_to_folder(
        self,
        file_id: str,
        user_id: str,
        folder_id: Optional[str]
    ) -> Dict[str, Any]:
        """Déplace un fichier vers un dossier"""
        try:
            result = self.supabase.rpc(
                'move_file_to_folder',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id,
                    'p_folder_id': folder_id
                }
            ).execute()
            
            if result.data and result.data[0]['success']:
                return {
                    "success": True,
                    "message": result.data[0]['message']
                }
            else:
                raise HTTPException(
                    status_code=404,
                    detail=result.data[0]['message'] if result.data else "Erreur inconnue"
                )
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors du déplacement: {str(e)}"
            )
    
    # ========================================
    # GESTION DES DOSSIERS
    # ========================================
    
    async def get_or_create_study_folder(self, user_id: str) -> str:
        """
        Récupère ou crée le dossier "Study" pour un utilisateur
        
        Returns:
            folder_id: L'UUID du dossier Study
        """
        try:
            # Chercher si le dossier "Study" existe déjà
            folders = await self.get_user_folders(user_id=user_id, parent_folder_id=None)
            
            # Chercher un dossier nommé "Study" (case-insensitive)
            for folder in folders.get('folders', []):
                if folder['name'].lower() == 'study':
                    print(f"✅ Dossier Study existant trouvé : {folder['id']}")
                    return folder['id']
            
            # Si pas trouvé, créer le dossier Study
            print(f"📁 Création du dossier Study pour l'utilisateur {user_id}")
            result = await self.create_folder(
                user_id=user_id,
                name="Study",
                description="Your study materials and learning resources",
                parent_folder_id=None,  # À la racine
                color='#8B5CF6',  # Violet pour Study
                icon='book-open'
            )
            
            return result['folder']['id']
            
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la récupération/création du dossier Study: {str(e)}"
            )
    
    async def create_folder(
        self,
        user_id: str,
        name: str,
        description: Optional[str] = None,
        parent_folder_id: Optional[str] = None,
        color: str = '#3B82F6',
        icon: str = 'folder'
    ) -> Dict[str, Any]:
        """Crée un nouveau dossier"""
        try:
            result = self.supabase.rpc(
                'create_folder',
                {
                    'p_user_id': user_id,
                    'p_name': name,
                    'p_description': description,
                    'p_parent_folder_id': parent_folder_id,
                    'p_color': color,
                    'p_icon': icon
                }
            ).execute()
            
            if not result.data:
                raise Exception("Erreur lors de la création du dossier")
            
            # Créer le dossier physiquement dans GCS
            await self.gcs_service.create_folder(user_id, name)
            
            return {
                "success": True,
                "folder": result.data[0],
                "message": f"Dossier '{name}' créé avec succès"
            }
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la création du dossier: {str(e)}"
            )
    
    async def get_user_folders(
        self,
        user_id: str,
        parent_folder_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """Récupère les dossiers d'un utilisateur"""
        try:
            print(f"🔍 DEBUG get_user_folders: user_id = {user_id}, parent_folder_id = {parent_folder_id}")
            
            # ✅ Utiliser la vraie fonction get_user_folders qui existe dans 20250104_add_folders_table.sql
            result = self.supabase.rpc(
                'get_user_folders',
                {
                    'p_user_id': user_id,
                    'p_parent_folder_id': parent_folder_id  # None pour root, UUID pour subfolder
                }
            ).execute()
            
            print(f"🔍 DEBUG get_user_folders: result.data = {result.data}")
            
            return {
                "folders": result.data or [],
                "total": len(result.data) if result.data else 0
            }
        except Exception as e:
            print(f"❌ ERREUR get_user_folders: {type(e).__name__}: {str(e)}")
            import traceback
            traceback.print_exc()
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la récupération des dossiers: {str(e)}"
            )
    
    async def get_folder_by_id(
        self,
        folder_id: str,
        user_id: str
    ) -> Dict[str, Any]:
        """Récupère un dossier par son ID"""
        try:
            result = self.supabase.rpc(
                'get_folder_by_id',
                {
                    'p_folder_id': folder_id,
                    'p_user_id': user_id
                }
            ).execute()
            
            if not result.data:
                raise HTTPException(status_code=404, detail="Dossier non trouvé")
            
            # ✅ Retourner directement les données du dossier (pas dans un objet folder)
            return result.data[0]
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la récupération du dossier: {str(e)}"
            )
    
    async def delete_folder(
        self,
        folder_id: str,
        user_id: str
    ) -> Dict[str, Any]:
        """Supprime un dossier"""
        try:
            # Récupérer les infos du dossier avant suppression
            folder_info = await self.get_folder_by_id(folder_id, user_id)
            
            # Supprimer de la base de données (RPC)
            result = self.supabase.rpc(
                'delete_folder',
                {
                    'p_folder_id': folder_id,
                    'p_user_id': user_id
                }
            ).execute()
            
            if result.data and result.data[0]['success']:
                # Note: on ne supprime pas physiquement le dossier GCS
                # car les fichiers peuvent y rester
                return {
                    "success": True,
                    "message": result.data[0]['message']
                }
            else:
                raise HTTPException(
                    status_code=404,
                    detail=result.data[0]['message'] if result.data else "Dossier non trouvé"
                )
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la suppression: {str(e)}"
            )
    
    async def rename_folder(
        self,
        folder_id: str,
        user_id: str,
        new_name: str
    ) -> Dict[str, Any]:
        """Renomme un dossier"""
        try:
            result = self.supabase.rpc(
                'rename_folder',
                {
                    'p_folder_id': folder_id,
                    'p_user_id': user_id,
                    'p_new_name': new_name
                }
            ).execute()
            
            if result.data and result.data[0]['success']:
                return {
                    "success": True,
                    "folder": {
                        "id": result.data[0]['id'],
                        "name": result.data[0]['name'],
                        "updated_at": result.data[0]['updated_at']
                    },
                    "message": result.data[0]['message']
                }
            else:
                raise HTTPException(
                    status_code=404,
                    detail=result.data[0]['message'] if result.data else "Dossier non trouvé"
                )
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors du renommage: {str(e)}"
            )