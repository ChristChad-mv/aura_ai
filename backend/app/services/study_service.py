"""
Service pour gérer les fonctionnalités d'étude (Study Material)
"""

import logging
from typing import Dict, Any, List, Optional

from fastapi import HTTPException
from supabase import Client

from .vertex_rag_service import VertexRAGService
from .file_service import FileService
from .gcs_service import GCSService
from ..db.supabase_client import create_supabase_client
from ..core.config import settings

logger = logging.getLogger(__name__)


class StudyService:
    """
    Service pour gérer l'étude de documents avec Vertex AI RAG
    
    Fonctionnalités:
    - Indexation intelligente (à la première question)
    - Questions/Réponses sur documents
    - Génération de notes
    - Génération de flashcards
    - Génération de quiz
    """
    
    def __init__(self):
        self.rag_service = VertexRAGService()
        self.file_service = FileService()
        self.gcs_service = GCSService()
        self.supabase: Client = create_supabase_client()
    
    async def prepare_document_for_study(
        self,
        file_id: str,
        user_id: str
    ) -> Dict[str, Any]:
        """
        Vérifie si un document est indexé, sinon l'indexe automatiquement
        
        Args:
            file_id: ID du fichier
            user_id: ID de l'utilisateur
            
        Returns:
            Informations sur le statut du document
        """
        try:
            logger.info(f"🔍 Préparation document pour étude: {file_id}")
            
            # 1. Vérifier le statut RAG du fichier
            status_result = self.supabase.rpc(
                'check_file_rag_status',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id
                }
            ).execute()
            
            if not status_result.data or len(status_result.data) == 0:
                raise HTTPException(
                    status_code=404,
                    detail="Fichier non trouvé ou accès refusé"
                )
            
            file_info = status_result.data[0]
            
            # 2. Si déjà indexé, retourner directement
            if file_info['is_indexed']:
                logger.info(f"✅ Document déjà indexé: {file_info['original_name']}")
                return {
                    "indexed": True,
                    "file_id": file_id,
                    "file_name": file_info['original_name'],
                    "corpus_id": file_info['rag_corpus_id'],
                    "rag_file_id": file_info['rag_file_id'],
                    "message": "Document prêt pour l'étude"
                }
            
            # 3. Si pas indexé, procéder à l'indexation
            logger.info(f"📦 Indexation nécessaire pour: {file_info['original_name']}")
            
            # Vérifier que c'est un PDF
            if file_info['file_type'] != 'pdf':
                raise HTTPException(
                    status_code=400,
                    detail="Seuls les fichiers PDF peuvent être indexés pour l'étude"
                )
            
            # Indexer dans Vertex AI RAG
            rag_result = await self.rag_service.index_document(
                gcs_path=file_info['gcs_path'],
                user_id=user_id,
                file_id=file_id,
                file_name=file_info['original_name']
            )
            
            # Marquer comme processed dans Supabase
            mark_result = self.supabase.rpc(
                'mark_file_as_processed',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id,
                    'p_corpus_id': rag_result['corpus_id'],
                    'p_rag_file_id': rag_result['rag_file_id']
                }
            ).execute()
            
            if not mark_result.data or not mark_result.data[0]['success']:
                raise Exception("Erreur lors du marquage du fichier comme indexé")
            
            logger.info(f"✅ Document indexé avec succès: {file_info['original_name']}")
            
            return {
                "indexed": True,
                "file_id": file_id,
                "file_name": file_info['original_name'],
                "corpus_id": rag_result['corpus_id'],
                "rag_file_id": rag_result['rag_file_id'],
                "message": "Document indexé et prêt pour l'étude"
            }
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"❌ Erreur préparation document: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la préparation du document: {str(e)}"
            )
    
    async def ask_question(
        self,
        file_id: str,
        question: str,
        user_id: str
    ) -> Dict[str, Any]:
        """
        Pose une question sur un document
        
        Args:
            file_id: ID du fichier
            question: Question de l'utilisateur
            user_id: ID de l'utilisateur
            
        Returns:
            Réponse avec citations
        """
        try:
            logger.info(f"❓ Question sur fichier {file_id}: {question[:100]}...")
            
            # 1. Préparer le document (auto-index si nécessaire)
            prep_result = await self.prepare_document_for_study(file_id, user_id)
            
            # 2. Créer un prompt enrichi avec le nom du document
            enriched_question = f"""Document: "{prep_result['file_name']}"

            {question}

            Note: This question specifically concerns the document "{prep_result['file_name']}" which is already indexed in the system. Use the information from this document to answer."""
            
            # 3. Poser la question via RAG avec le prompt enrichi
            rag_response = await self.rag_service.query_document(
                question=enriched_question,
                user_id=user_id,
                file_id=file_id,
                top_k=5
            )
            
            return {
                "success": True,
                "file_id": file_id,
                "file_name": prep_result['file_name'],
                "question": question,
                "answer": rag_response['answer'],
                "citations": rag_response['citations'],
                "timestamp": rag_response['timestamp']
            }
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"❌ Erreur lors de la question: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la réponse à la question: {str(e)}"
            )
    
    async def generate_notes(
        self,
        file_id: str,
        user_id: str,
        sections: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Génère des notes résumées à partir d'un document
        
        Args:
            file_id: ID du fichier
            user_id: ID de l'utilisateur
            sections: Sections spécifiques à résumer (optionnel)
            
        Returns:
            Notes formatées en Markdown
        """
        try:
            logger.info(f"📝 Génération de notes pour fichier: {file_id}")
            
            # 1. Préparer le document
            prep_result = await self.prepare_document_for_study(file_id, user_id)
            
            # 2. Créer le prompt enrichi pour générer les notes
            if sections:
                base_prompt = f"Generate summarized and structured notes for the following sections: {', '.join(sections)}. Use Markdown format with headings, bullet points, and key concepts."
            else:
                base_prompt = "Generate summarized and structured notes from this document. Include key concepts, important definitions, and main points. Use Markdown format with headings and bullet points."
            
            enriched_prompt = f"""Document: "{prep_result['file_name']}"

{base_prompt}

Note: This prompt specifically concerns the document "{prep_result['file_name']}" which is indexed in the system. Generate notes based on the content of this document."""
            
            # 3. Utiliser RAG pour générer les notes
            rag_response = await self.rag_service.query_document(
                question=enriched_prompt,
                user_id=user_id,
                file_id=file_id,
                top_k=10  # Plus de chunks pour des notes complètes
            )
            
            return {
                "success": True,
                "file_id": file_id,
                "file_name": prep_result['file_name'],
                "notes": rag_response['answer'],
                "format": "markdown",
                "timestamp": rag_response['timestamp']
            }
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"❌ Erreur génération notes: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la génération des notes: {str(e)}"
            )
    
    async def generate_flashcards(
        self,
        file_id: str,
        user_id: str,
        count: int = 10,
        topic: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Génère des flashcards à partir d'un document
        
        Args:
            file_id: ID du fichier
            user_id: ID de l'utilisateur
            count: Nombre de flashcards à générer
            topic: Sujet spécifique (optionnel)
            
        Returns:
            Liste de flashcards {question, answer}
        """
        try:
            logger.info(f"🃏 Génération de {count} flashcards pour fichier: {file_id}")
            
            # 1. Préparer le document
            prep_result = await self.prepare_document_for_study(file_id, user_id)
            
            # 2. Créer le prompt enrichi pour générer les flashcards
            if topic:
                base_prompt = f"Generate exactly {count} flashcards on the topic '{topic}' based on this document. Each flashcard should have a clear question and a concise answer. JSON format: [{{'question': '...', 'answer': '...'}}]"
            else:
                base_prompt = f"Generate exactly {count} flashcards covering the key concepts of this document. Each flashcard should have a clear question and a concise answer. JSON format: [{{'question': '...', 'answer': '...'}}]"
            
            enriched_prompt = f"""Document: "{prep_result['file_name']}"

{base_prompt}

Note: These flashcards should be based on the specific content of the document "{prep_result['file_name']}" which is indexed in the system."""
            
            # 3. Utiliser RAG pour générer les flashcards
            rag_response = await self.rag_service.query_document(
                question=enriched_prompt,
                user_id=user_id,
                file_id=file_id,
                top_k=15
            )
            
            # TODO: Parser le JSON de la réponse
            # Pour l'instant, retourner la réponse brute
            
            return {
                "success": True,
                "file_id": file_id,
                "file_name": prep_result['file_name'],
                "flashcards": rag_response['answer'],  # À parser en JSON
                "count": count,
                "timestamp": rag_response['timestamp']
            }
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"❌ Erreur génération flashcards: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la génération des flashcards: {str(e)}"
            )
    
    async def generate_quiz(
        self,
        file_id: str,
        user_id: str,
        question_count: int = 10,
        difficulty: str = "medium"
    ) -> Dict[str, Any]:
        """
        Génère un quiz QCM à partir d'un document
        
        Args:
            file_id: ID du fichier
            user_id: ID de l'utilisateur
            question_count: Nombre de questions
            difficulty: Difficulté (easy, medium, hard)
            
        Returns:
            Quiz avec questions, choix et réponses
        """
        try:
            logger.info(f"📋 Génération quiz ({difficulty}) avec {question_count} questions pour fichier: {file_id}")
            
            # 1. Préparer le document
            prep_result = await self.prepare_document_for_study(file_id, user_id)
            
            # 2. Créer le prompt enrichi pour générer le quiz
            base_prompt = f"""Generate a multiple-choice quiz with {question_count} questions of {difficulty} difficulty based on this document.
                For each question:
                - A clear question
                - 4 answer choices (A, B, C, D)
                - The correct answer
                - A brief explanation

                JSON format:
                [{{
                    "question": "...",
                    "choices": ["A. ...", "B. ...", "C. ...", "D. ..."],
                    "correct_answer": "A",
                    "explanation": "..."
                }}]"""
            
            enriched_prompt = f"""Document: "{prep_result['file_name']}"

{base_prompt}

Note: This quiz should be based on the specific content of the document "{prep_result['file_name']}" which is indexed in the system."""
            
            # 3. Utiliser RAG pour générer le quiz
            rag_response = await self.rag_service.query_document(
                question=enriched_prompt,
                user_id=user_id,
                file_id=file_id,
                top_k=20
            )
            
            # TODO: Parser le JSON de la réponse
            
            return {
                "success": True,
                "file_id": file_id,
                "file_name": prep_result['file_name'],
                "quiz": rag_response['answer'],  # À parser en JSON
                "question_count": question_count,
                "difficulty": difficulty,
                "timestamp": rag_response['timestamp']
            }
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"❌ Erreur génération quiz: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la génération du quiz: {str(e)}"
            )
    
    async def get_study_status(
        self,
        file_id: str,
        user_id: str
    ) -> Dict[str, Any]:
        """
        Récupère le statut d'étude d'un fichier
        
        Args:
            file_id: ID du fichier
            user_id: ID de l'utilisateur
            
        Returns:
            Statut d'indexation et informations du fichier
        """
        try:
            status_result = self.supabase.rpc(
                'check_file_rag_status',
                {
                    'p_file_id': file_id,
                    'p_user_id': user_id
                }
            ).execute()
            
            if not status_result.data or len(status_result.data) == 0:
                raise HTTPException(
                    status_code=404,
                    detail="Fichier non trouvé"
                )
            
            file_info = status_result.data[0]
            
            return {
                "file_id": file_id,
                "file_name": file_info['original_name'],
                "file_type": file_info['file_type'],
                "is_indexed": file_info['is_indexed'],
                "corpus_id": file_info['rag_corpus_id'],
                "can_study": file_info['file_type'] == 'pdf'
            }
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"❌ Erreur vérification statut: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Erreur lors de la vérification du statut: {str(e)}"
            )
