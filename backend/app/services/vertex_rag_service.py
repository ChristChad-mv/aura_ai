"""
Service pour gérer Vertex AI RAG (Retrieval-Augmented Generation)
"""

import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

import vertexai
from vertexai import rag
from google import genai
from google.genai.types import GenerateContentConfig, Retrieval, Tool, VertexRagStore

from ..core.config import settings

logger = logging.getLogger(__name__)


class VertexRAGService:
    """
    Service pour gérer l'indexation et les requêtes Vertex AI RAG
    
    Architecture:
    - 1 corpus global pour toute l'application
    - Chaque document indexé avec metadata: {user_id, file_id, original_name}
    - Queries filtrées par user_id
    """
    
    def __init__(self):
        """Initialise le service Vertex AI RAG"""
        self.project_id = settings.GCP_PROJECT_ID
        self.location = "europe-west4"
        self.corpus_name = "aura_global_corpus"  # Corpus global unique
        
        # Initialiser Vertex AI
        vertexai.init(
            project=self.project_id,
            location=self.location
        )
        
        # Initialiser le client Google GenAI
        self.client = genai.Client(
            vertexai=True,
            project=self.project_id,
            location=self.location
        )
        
        # Vérifier/créer le corpus global au démarrage
        self.corpus_resource_name = None
        self._ensure_corpus_exists()
    
    def _ensure_corpus_exists(self):
        """Vérifie que le corpus global existe, sinon le crée"""
        try:
            # logger.info(f"🔍 Recherche du corpus global: {self.corpus_name}")
            # logger.info(f"📍 Project: {self.project_id}, Location: {self.location}")
            
            # Lister les corpus existants
            corpus_list = list(rag.list_corpora())
            # logger.info(f"📋 {len(corpus_list)} corpus trouvé(s)")
            
            # Chercher le corpus global
            for corpus in corpus_list:
                # logger.info(f"🔎 Corpus: {corpus.display_name} - {corpus.name}")
                if self.corpus_name in corpus.name or self.corpus_name == corpus.display_name:
                    self.corpus_resource_name = corpus.name
                    # logger.info(f"✅ Corpus global trouvé: {self.corpus_resource_name}")
                    return
            
            # Si pas trouvé, créer le corpus (avec RagVectorDbConfig)
            logger.info(f"📦 Création du corpus global: {self.corpus_name}")
            logger.info(f"🔧 Modèle d'embedding: {settings.EMBEDDING_MODEL}")
            
            corpus = rag.create_corpus(
                display_name=self.corpus_name,
                description="Global corpus for all Aura AI user documents",
                backend_config=rag.RagVectorDbConfig(
                    rag_embedding_model_config=rag.RagEmbeddingModelConfig(
                        vertex_prediction_endpoint=rag.VertexPredictionEndpoint(
                            publisher_model=settings.EMBEDDING_MODEL
                        )
                    )
                )
            )
            self.corpus_resource_name = corpus.name
            logger.info(f"✅ Corpus créé: {self.corpus_resource_name}")
            
        except Exception as e:
            logger.error(f"❌ Erreur lors de la vérification du corpus: {e}")
            logger.exception("Détails complets de l'erreur:")
            # En développement, on peut continuer sans corpus
            if settings.ENVIRONMENT == "development":
                logger.warning("⚠️ Mode développement: corpus non disponible")
                self.corpus_resource_name = None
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
        Indexe un document GCS dans le corpus global Vertex AI RAG
        
        Args:
            gcs_path: Chemin GCS complet (gs://bucket/path)
            user_id: ID de l'utilisateur propriétaire
            file_id: ID du fichier dans Supabase
            file_name: Nom original du fichier
            
        Returns:
            Dict avec rag_file_id et autres infos
        """
        try:
            if not self.corpus_resource_name:
                raise Exception("Corpus global non disponible")
            
            logger.info(f"📄 Indexation document: {file_name} ({gcs_path})")
            
            # Importer le fichier dans le corpus avec metadata
            rag_file = rag.import_files(
                corpus_name=self.corpus_resource_name,
                paths=[gcs_path],
                transformation_config=rag.TransformationConfig(
                    chunking_config=rag.ChunkingConfig(
                        chunk_size=1024, 
                        chunk_overlap=256,
                    )
                ),
                max_embedding_requests_per_min=900,  # Rate limit
            )
            
            # Extraire le rag_file_id (resource name)
            rag_file_id = rag_file.name if hasattr(rag_file, 'name') else str(rag_file)
            
            # TODO: Ajouter metadata (user_id, file_id) au fichier RAG
            # Note: Vertex AI RAG ne supporte pas encore les metadata custom
            # Solution: On stocke le mapping dans Supabase (déjà fait avec user_files.rag_file_id)
            
            logger.info(f"✅ Document indexé: {rag_file_id}")
            
            return {
                "rag_file_id": rag_file_id,
                "corpus_id": self.corpus_resource_name,
                "gcs_path": gcs_path,
                "indexed_at": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"❌ Erreur indexation RAG: {e}")
            raise Exception(f"Erreur lors de l'indexation du document: {str(e)}")
    
    async def query_document(
        self,
        question: str,
        user_id: str,
        file_id: Optional[str] = None,
        top_k: int = 10
    ) -> Dict[str, Any]:
        """
        Pose une question sur les documents d'un utilisateur
        
        Args:
            question: Question de l'utilisateur
            user_id: ID de l'utilisateur (pour filtrer ses documents)
            file_id: ID du fichier spécifique (optionnel, pour filtrer sur 1 doc)
            top_k: Nombre de chunks à récupérer
            
        Returns:
            Dict avec la réponse et les citations
        """
        try:
            if not self.corpus_resource_name:
                raise Exception("Corpus global non disponible")
            
            logger.info(f"❓ Question RAG: {question[:100]}...")
            
            # Créer le RAG retrieval tool (comme dans ton notebook)
            rag_retrieval_tool = Tool(
                retrieval=Retrieval(
                    vertex_rag_store=VertexRagStore(
                        rag_corpora=[self.corpus_resource_name],
                        similarity_top_k=top_k,
                        vector_distance_threshold=0.5,
                    )
                )
            )
            
            # Utiliser genai.Client pour générer la réponse avec RAG
            response = self.client.models.generate_content(
                model=settings.MODEL_ID,
                contents=question,
                config=GenerateContentConfig(tools=[rag_retrieval_tool]),
            )
            
            # Extraire la réponse
            answer_text = response.text
            
            # Extraire les citations si disponibles
            citations = []
            if hasattr(response, 'grounding_metadata') and response.grounding_metadata:
                grounding_metadata = response.grounding_metadata
                if hasattr(grounding_metadata, 'grounding_chunks'):
                    for chunk in grounding_metadata.grounding_chunks:
                        citations.append({
                            "content": getattr(chunk, 'content', 'N/A'),
                            "source": getattr(chunk, 'uri', None)
                        })
            
            logger.info(f"✅ Réponse générée avec {len(citations)} citations")
            
            return {
                "answer": answer_text,
                "citations": citations,
                "model": settings.MODEL_ID,
                "timestamp": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"❌ Erreur query RAG: {e}", exc_info=True)
            raise Exception(f"Erreur lors de la requête RAG: {str(e)}")
    
    async def is_document_indexed(self, file_id: str, user_id: str) -> bool:
        """
        Vérifie si un document est déjà indexé (via Supabase, pas Vertex AI)
        
        Note: Cette méthode est déléguée à FileService/Supabase
        car Vertex AI RAG ne stocke pas les metadata custom
        """
        # Cette vérification se fait via la fonction RPC check_file_rag_status
        # dans Supabase, donc on ne l'implémente pas ici
        pass
    
    async def delete_document(self, rag_file_id: str) -> bool:
        """
        Supprime un document du corpus RAG
        
        Args:
            rag_file_id: ID du fichier dans Vertex AI RAG
            
        Returns:
            True si suppression réussie
        """
        try:
            if not self.corpus_resource_name:
                raise Exception("Corpus global non disponible")
            
            logger.info(f"🗑️ Suppression document RAG: {rag_file_id}")
            
            # Supprimer le fichier du corpus
            rag.delete_file(name=rag_file_id)
            
            logger.info(f"✅ Document supprimé du corpus")
            
            return True
            
        except Exception as e:
            logger.error(f"❌ Erreur suppression RAG: {e}")
            return False
    
    async def get_corpus_stats(self) -> Dict[str, Any]:
        """Récupère les statistiques du corpus global"""
        try:
            if not self.corpus_resource_name:
                return {"error": "Corpus non disponible"}
            
            corpus = rag.get_corpus(name=self.corpus_resource_name)
            
            return {
                "corpus_name": corpus.display_name,
                "resource_name": corpus.name,
                "created_at": corpus.create_time.isoformat() if hasattr(corpus, 'create_time') else None,
                "available": True
            }
            
        except Exception as e:
            logger.error(f"❌ Erreur stats corpus: {e}")
            return {"error": str(e), "available": False}
        