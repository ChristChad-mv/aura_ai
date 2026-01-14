"""
Endpoints API pour les fonctionnalités d'étude (Study Material)
"""

from fastapi import APIRouter, HTTPException, Depends, Body
from typing import Optional, List

from app.schemas.study import AskQuestionRequest, GenerateFlashcardsRequest, GenerateNotesRequest, GenerateQuizRequest

from ....services.study_service import StudyService
from ....db.supabase_client import get_current_user

router = APIRouter()

@router.post("/ask")
async def ask_question(
    request: AskQuestionRequest,
    user = Depends(get_current_user)
):
    """
    Pose une question sur un document
    
    - Indexe automatiquement le document si nécessaire (première question)
    - Utilise Vertex AI RAG pour générer la réponse
    - Retourne la réponse avec citations
    """
    study_service = StudyService()
    
    result = await study_service.ask_question(
        file_id=request.file_id,
        question=request.question,
        user_id=user.id
    )
    
    return result


@router.post("/generate-notes")
async def generate_notes(
    request: GenerateNotesRequest,
    user = Depends(get_current_user)
):
    """
    Génère des notes résumées à partir d'un document
    
    - Indexe automatiquement le document si nécessaire
    - Utilise Vertex AI RAG + Gemini pour générer des notes structurées
    - Retourne les notes au format Markdown
    """
    study_service = StudyService()
    
    result = await study_service.generate_notes(
        file_id=request.file_id,
        user_id=user.id,
        sections=request.sections
    )
    
    return result


@router.post("/generate-flashcards")
async def generate_flashcards(
    request: GenerateFlashcardsRequest,
    user = Depends(get_current_user)
):
    """
    Génère des flashcards à partir d'un document
    
    - Indexe automatiquement le document si nécessaire
    - Utilise Vertex AI RAG + Gemini pour extraire concepts clés
    - Retourne des paires question/réponse
    """
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"🃏 [FLASHCARDS] Request received - file_id: {request.file_id}, user_id: {user.id}, count: {request.count}")
    
    study_service = StudyService()
    
    result = await study_service.generate_flashcards(
        file_id=request.file_id,
        user_id=user.id,
        count=request.count,
        topic=request.topic
    )
    
    logger.info(f"🃏 [FLASHCARDS] Result - file processed: {result.get('file_name', 'N/A')}, file_id: {result.get('file_id', 'N/A')}")
    
    return result


@router.post("/generate-quiz")
async def generate_quiz(
    request: GenerateQuizRequest,
    user = Depends(get_current_user)
):
    """
    Génère un quiz QCM à partir d'un document
    
    - Indexe automatiquement le document si nécessaire
    - Utilise Vertex AI RAG + Gemini pour créer des questions
    - Retourne un quiz avec choix multiples et corrections
    """
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"📋 [QUIZ] Request received - file_id: {request.file_id}, user_id: {user.id}, question_count: {request.question_count}, difficulty: {request.difficulty}")
    
    study_service = StudyService()
    
    # Valider la difficulté
    if request.difficulty not in ["easy", "medium", "hard"]:
        raise HTTPException(
            status_code=400,
            detail="Difficulty must be: easy, medium, or hard"
        )
    
    result = await study_service.generate_quiz(
        file_id=request.file_id,
        user_id=user.id,
        question_count=request.question_count,
        difficulty=request.difficulty
    )
    
    logger.info(f"📋 [QUIZ] Result - file processed: {result.get('file_name', 'N/A')}, file_id: {result.get('file_id', 'N/A')}")
    
    return result


@router.get("/status/{file_id}")
async def get_study_status(
    file_id: str,
    user = Depends(get_current_user)
):
    """
    Récupère le statut d'étude d'un fichier
    
    - Vérifie si le fichier est déjà indexé
    - Retourne les informations du fichier
    - Indique si le fichier peut être étudié (PDF uniquement)
    """
    study_service = StudyService()
    
    result = await study_service.get_study_status(
        file_id=file_id,
        user_id=user.id
    )
    
    return result


@router.post("/prepare/{file_id}")
async def prepare_document(
    file_id: str,
    user = Depends(get_current_user)
):
    """
    Prépare un document pour l'étude (indexation manuelle)
    
    - Indexe le document dans Vertex AI RAG
    - Utile pour pré-indexer avant de poser des questions
    - Évite le délai lors de la première question
    """
    study_service = StudyService()
    
    result = await study_service.prepare_document_for_study(
        file_id=file_id,
        user_id=user.id
    )
    
    return result
