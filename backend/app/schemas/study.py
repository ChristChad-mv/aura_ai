"""
Endpoints API pour les fonctionnalités d'étude (Study Material)
"""
from typing import Optional, List
from pydantic import BaseModel, Field

class AskQuestionRequest(BaseModel):
    """Schéma pour poser une question"""
    file_id: str = Field(..., description="ID du fichier")
    question: str = Field(..., description="Question de l'utilisateur")


class GenerateNotesRequest(BaseModel):
    """Schéma pour générer des notes"""
    file_id: str = Field(..., description="ID du fichier")
    sections: Optional[List[str]] = Field(None, description="Sections spécifiques (optionnel)")


class GenerateFlashcardsRequest(BaseModel):
    """Schéma pour générer des flashcards"""
    file_id: str = Field(..., description="ID du fichier")
    count: int = Field(10, description="Nombre de flashcards", ge=1, le=50)
    topic: Optional[str] = Field(None, description="Sujet spécifique (optionnel)")


class GenerateQuizRequest(BaseModel):
    """Schéma pour générer un quiz"""
    file_id: str = Field(..., description="ID du fichier")
    question_count: int = Field(10, description="Nombre de questions", ge=1, le=30)
    difficulty: str = Field("medium", description="Difficulté (easy, medium, hard)")
