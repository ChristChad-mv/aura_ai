"""
Service pour gérer File Search (Gemini Developer API)

File Search permet l'indexation et la recherche sémantique de documents.
Utilise l'API Gemini Developer (pas Vertex AI) avec File Search Stores.
"""

import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
import time

from google import genai
from google.genai import types
from ..core.config import settings

logger = logging.getLogger(__name__)


class VertexRAGService:
    """
    Service pour gérer File Search (Gemini Developer API)
    
    Architecture:
    - 1 File Search Store global pour toute l'application
    - Chaque document indexé avec metadata: {user_id, file_id, original_name}
    - Queries filtrées par user_id via metadata_filter
    """
    
    def __init__(self):
        """Initialise le service File Search (sans bloquer)"""
        self.store_display_name = "aura_global_stores"  # Store global unique
        
        # Initialiser le client Google GenAI en mode Developer API (pas Vertex AI)
        # File Search n'est supporté QUE sur l'API Developer, pas sur Vertex AI
        # IMPORTANT: Passer vertexai=False explicitement pour forcer le mode Developer
        self.client = genai.Client(
            api_key=settings.GOOGLE_API_KEY,  # Clé API Gemini Developer
            vertexai=False  # Force le mode Gemini Developer API
        )
        
        # Ne pas vérifier/créer le store au démarrage (lazy loading)
        # Cela évite de bloquer l'initialisation du WebSocket
        self.file_search_store_name = None
        self._store_initialized = False
    
    def _ensure_store_exists(self) -> None:
        """Vérifie que le File Search Store existe, sinon le crée (lazy loading)"""
        # Si déjà initialisé, ne rien faire
        if self._store_initialized:
            return
            
        try:
            # Lister les stores existants pour vérifier si le nôtre existe
            logger.info(f"🔍 Recherche du File Search Store: {self.store_display_name}")
            
            found_store = None
            for store in self.client.file_search_stores.list():
                if store.display_name == self.store_display_name:
                    found_store = store
                    break
            
            if found_store:
                self.file_search_store_name = found_store.name
                logger.info(f"✅ File Search Store trouvé: {self.file_search_store_name}")
            else:
                # Créer le store s'il n'existe pas
                logger.info(f"📦 Création du File Search Store: {self.store_display_name}")
                file_search_store = self.client.file_search_stores.create(
                    config=types.CreateFileSearchStoreConfig(
                        display_name=self.store_display_name
                    )
                )
                self.file_search_store_name = file_search_store.name
                logger.info(f"✅ File Search Store créé: {self.file_search_store_name}")
            
            self._store_initialized = True
                        
        except Exception as e:
            logger.error(f"❌ Erreur lors de la vérification/création du File Search Store: {e}")
            logger.exception("Détails complets de l'erreur:")
            # En développement, on peut continuer sans store
            if settings.ENVIRONMENT == "development":
                logger.warning("⚠️ Mode développement: File Search Store non disponible")
                self.file_search_store_name = None
                self._store_initialized = True  # Marquer comme initialisé pour éviter de réessayer
            else:
                raise
    
    async def index_document(
        self,
        gcs_path: str,
        user_id: str,
        file_id: str,
        file_name: str
    ) -> Dict[str, Any]:
        """
        Indexe un document depuis GCS dans le File Search Store
        
        Args:
            gcs_path: Chemin GCS du fichier (gs://bucket/path/file.pdf)
            user_id: ID de l'utilisateur propriétaire
            file_id: ID du fichier dans Supabase
            file_name: Nom original du fichier
            
        Returns:
            Dict avec document_id et autres infos
        """
        import tempfile
        import os
        from google.cloud import storage
        
        # Vérifier que le store existe (lazy loading)
        self._ensure_store_exists()
        
        try:
            if not self.file_search_store_name:
                raise Exception("File Search Store non disponible")
            
            logger.info(f"📄 Téléchargement depuis GCS: {gcs_path}")
            
            # Parser le GCS path
            if not gcs_path.startswith("gs://"):
                raise ValueError(f"GCS path invalide: {gcs_path}")
            
            path_parts = gcs_path[5:].split("/", 1)
            bucket_name = path_parts[0]
            blob_path = path_parts[1]
            
            # Télécharger depuis GCS vers un fichier temporaire
            storage_client = storage.Client()
            bucket = storage_client.bucket(bucket_name)
            blob = bucket.blob(blob_path)
            
            # Créer un fichier temporaire
            with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file_name)[1]) as tmp_file:
                temp_path = tmp_file.name
                blob.download_to_filename(temp_path)
                logger.info(f"✅ Fichier téléchargé localement: {temp_path}")
            
            try:
                # Upload dans le File Search Store avec metadata
                logger.info(f"📤 Upload vers File Search Store: {file_name}")
                operation = self.client.file_search_stores.upload_to_file_search_store(
                    file=temp_path,
                    file_search_store_name=self.file_search_store_name,
                    config=types.UploadToFileSearchStoreConfig(
                        display_name=file_name,
                        custom_metadata=[
                            types.CustomMetadata(key="user_id", string_value=user_id),
                            types.CustomMetadata(key="file_id", string_value=file_id),
                            types.CustomMetadata(key="original_name", string_value=file_name)
                        ],
                        chunking_config=types.ChunkingConfig(
                            white_space_config=types.WhiteSpaceConfig(
                                max_tokens_per_chunk=200,
                                max_overlap_tokens=20
                            )
                        )
                    )
                )
                
                # Attendre que l'import soit terminé
                logger.info(f"⏳ Attente de la fin de l'import (operation: {operation.name})...")
                while not operation.done:
                    time.sleep(2)
                    operation = self.client.operations.get(operation)
                
                # Extraire le document_id du résultat
                document_id = operation.name if hasattr(operation, 'name') else str(operation)
                
                logger.info(f"✅ Document indexé: {document_id}")
                
                return {
                    "document_id": document_id,
                    "file_search_store": self.file_search_store_name,
                    "file_name": file_name,
                    "indexed_at": datetime.utcnow().isoformat(),
                    # Garder la compatibilité avec l'ancien format
                    "corpus_id": self.file_search_store_name,
                    "rag_file_id": document_id
                }
                
            finally:
                # Nettoyer le fichier temporaire
                try:
                    os.unlink(temp_path)
                    logger.info(f"🗑️ Fichier temporaire supprimé: {temp_path}")
                except Exception as cleanup_error:
                    logger.warning(f"⚠️ Erreur nettoyage fichier temporaire: {cleanup_error}")
            
        except Exception as e:
            logger.error(f"❌ Erreur indexation File Search: {e}")
            logger.exception("Détails:")
            raise Exception(f"Erreur lors de l'indexation du document: {str(e)}")
    
    async def query_document(
        self,
        question: str,
        user_id: str,
        file_id: Optional[str] = None,
        top_k: int = 10,
        max_retries: int = 3
    ) -> Dict[str, Any]:
        """
        Pose une question sur les documents d'un utilisateur via File Search
        
        Args:
            question: Question de l'utilisateur
            user_id: ID de l'utilisateur (pour filtrer ses documents)
            file_id: ID du fichier spécifique (optionnel, pour filtrer sur 1 doc)
            top_k: Nombre de chunks à récupérer
            max_retries: Nombre de tentatives en cas d'erreur 503
            
        Returns:
            Dict avec la réponse et les citations
        """
        # Vérifier que le store existe (lazy loading)
        self._ensure_store_exists()
        
        try:
            if not self.file_search_store_name:
                raise Exception("File Search Store non disponible")
            
            logger.info(f"❓ Question File Search: {question[:100]}...")
            
            # Construire le metadata filter pour filtrer par user_id
            metadata_filter = f'user_id="{user_id}"'
            if file_id:
                metadata_filter += f' AND file_id="{file_id}"'
            
            logger.info(f"🔍 Filtre metadata: {metadata_filter}")
            
            # Retry avec backoff exponentiel en cas d'erreur 503
            last_error = None
            for attempt in range(max_retries):
                try:
                    # Utiliser File Search avec le File Search Store
                    response = self.client.models.generate_content(
                        model="gemini-2.5-flash",
                        contents=question,
                        config=types.GenerateContentConfig(
                            temperature=0.1,
                            tools=[
                                types.Tool(
                                    file_search=types.FileSearch(
                                        file_search_store_names=[self.file_search_store_name],
                                        metadata_filter=metadata_filter
                                    )
                                )
                            ]
                        )
                    )
                    # Si succès, sortir de la boucle
                    break
                    
                except Exception as e:
                    last_error = e
                    error_msg = str(e)
                    
                    # Si erreur 503 (UNAVAILABLE), retry avec backoff
                    if "503" in error_msg or "UNAVAILABLE" in error_msg or "overloaded" in error_msg.lower():
                        if attempt < max_retries - 1:
                            wait_time = (2 ** attempt) * 2  # 2s, 4s, 8s
                            logger.warning(f"⚠️ Modèle surchargé (tentative {attempt + 1}/{max_retries}). Nouvelle tentative dans {wait_time}s...")
                            time.sleep(wait_time)
                            continue
                        else:
                            logger.error(f"❌ Modèle surchargé après {max_retries} tentatives")
                            raise Exception(f"Le modèle {settings.MODEL_ID} est surchargé. Essayez de changer de modèle (ex: gemini-2.0-flash-exp) ou réessayez plus tard.")
                    else:
                        # Autre erreur, ne pas retry
                        raise
            
            # Extraire la réponse
            answer_text = response.text if hasattr(response, 'text') else str(response)
            
            # Extraire les citations depuis grounding_metadata
            citations = []
            if hasattr(response, 'candidates') and response.candidates:
                candidate = response.candidates[0]
                if hasattr(candidate, 'grounding_metadata') and candidate.grounding_metadata:
                    # On récupère les chunks qui contiennent les sources
                    if hasattr(candidate.grounding_metadata, 'grounding_chunks'):
                        for chunk in candidate.grounding_metadata.grounding_chunks:
                            # Pour File Search, les sources sont dans retrieved_context
                            if hasattr(chunk, 'retrieved_context') and chunk.retrieved_context:
                                citations.append({
                                    "source": chunk.retrieved_context.uri,
                                    "content": chunk.retrieved_context.title or "Document",
                                })
                            # Fallback pour Web Search si jamais utilisé
                            elif hasattr(chunk, 'web') and chunk.web:
                                citations.append({
                                    "source": chunk.web.uri,
                                    "content": chunk.web.title or "Web Source",
                                })
                    
            
            logger.info(f"✅ Réponse générée avec {len(citations)} citations")
            print(citations)
            return {
                "answer": answer_text,
                "citations": citations,
                "model": settings.MODEL_ID,
                "user_id": user_id,
                "timestamp": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"❌ Erreur query File Search: {e}", exc_info=True)
            raise Exception(f"Erreur lors de la requête File Search: {str(e)}")
    
    async def is_document_indexed(self, file_id: str, user_id: str) -> bool:
        """
        Vérifie si un document est déjà indexé (via Supabase, pas Vertex AI)
        
        Note: Cette méthode est déléguée à FileService/Supabase
        car Vertex AI RAG ne stocke pas les metadata custom
        """
        # Cette vérification se fait via la fonction RPC check_file_rag_status
        # dans Supabase, donc on ne l'implémente pas ici
        pass
    
    async def delete_document(self, document_id: str) -> bool:
        """
        Supprime un document du File Search Store
        
        Args:
            document_id: ID du document (resource name complet)
                        Format: fileSearchStores/{store_id}/documents/{doc_id}
            
        Returns:
            True si suppression réussie
        """
        try:
            if not self.file_search_store_name:
                raise Exception("File Search Store non disponible")
            
            logger.info(f"🗑️ Suppression document: {document_id}")
            
            # Utiliser l'API documents pour supprimer
            self.client.file_search_stores.documents.delete(name=document_id)
            
            logger.info(f"✅ Document supprimé du File Search Store")
            
            return True
            
        except Exception as e:
            logger.error(f"❌ Erreur suppression document: {e}")
            logger.exception("Détails:")
            return False
    
    async def get_store_stats(self) -> Dict[str, Any]:
        """Récupère les statistiques du File Search Store"""
        try:
            if not self.file_search_store_name:
                return {"error": "File Search Store non disponible", "available": False}
            
            # Récupérer les infos du file search store
            store_info = self.client.file_search_stores.get(
                name=self.file_search_store_name
            )
            
            # Compter les documents dans le store
            document_count = 0
            try:
                for _ in self.client.file_search_stores.documents.list(
                    file_search_store_name=self.file_search_store_name
                ):
                    document_count += 1
            except Exception as e:
                logger.warning(f"⚠️ Impossible de compter les documents: {e}")
            
            return {
                "store_name": store_info.display_name if hasattr(store_info, 'display_name') else None,
                "resource_name": store_info.name if hasattr(store_info, 'name') else None,
                "document_count": document_count,
                "created_at": store_info.create_time if hasattr(store_info, 'create_time') else None,
                "available": True
            }
            
        except Exception as e:
            logger.error(f"❌ Erreur stats File Search Store: {e}")
            logger.exception("Détails:")
            return {"error": str(e), "available": False}
        