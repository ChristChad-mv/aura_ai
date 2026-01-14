import { useState, useCallback } from 'react';
import { config } from '@/lib/config';
import { useToast } from '@/hooks/use-toast';

/**
 * Types pour le Study Material
 */
export interface StudyStatus {
  file_id: string;
  file_name: string;
  file_type: string;
  is_indexed: boolean;
  corpus_id: string | null;
  can_study: boolean;
}

export interface Citation {
  content: string;
  source: string | null;
}

export interface QuestionResponse {
  success: boolean;
  file_id: string;
  file_name: string;
  question: string;
  answer: string;
  citations: Citation[];
  timestamp: string;
}

export interface NotesResponse {
  success: boolean;
  file_id: string;
  file_name: string;
  notes: string;
  format: string;
  timestamp: string;
}

export interface Flashcard {
  question: string;
  answer: string;
}

export interface FlashcardsResponse {
  success: boolean;
  file_id: string;
  file_name: string;
  flashcards: string; // JSON à parser
  count: number;
  timestamp: string;
}

export interface QuizQuestion {
  question: string;
  choices: string[];
  correct_answer: string;
  explanation: string;
}

export interface QuizResponse {
  success: boolean;
  file_id: string;
  file_name: string;
  quiz: string; // JSON à parser
  question_count: number;
  difficulty: string;
  timestamp: string;
}

/**
 * Hook pour gérer les fonctionnalités Study Material
 */
export const useStudyMaterial = () => {
  const { toast } = useToast();
  
  // États de chargement
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [isGeneratingFlashcards, setIsGeneratingFlashcards] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  
  // États de données
  const [currentAnswer, setCurrentAnswer] = useState<QuestionResponse | null>(null);
  const [currentNotes, setCurrentNotes] = useState<NotesResponse | null>(null);
  const [currentFlashcards, setCurrentFlashcards] = useState<Flashcard[]>([]);
  const [currentQuiz, setCurrentQuiz] = useState<QuizQuestion[]>([]);
  const [studyStatus, setStudyStatus] = useState<StudyStatus | null>(null);

  /**
   * Récupère le statut d'indexation d'un fichier
   */
  const getStudyStatus = useCallback(async (fileId: string): Promise<StudyStatus | null> => {
    setIsLoadingStatus(true);
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/v1/study/status/${fileId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to get study status');
      }

      const data: StudyStatus = await response.json();
      setStudyStatus(data);
      return data;
    } catch (error) {
      console.error('Error getting study status:', error);
      toast({
        title: 'Error',
        description: 'Failed to check study status',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoadingStatus(false);
    }
  }, [toast]);

  /**
   * Pose une question sur un document
   */
  const askQuestion = useCallback(async (
    fileId: string,
    question: string
  ): Promise<QuestionResponse | null> => {
    setIsAsking(true);
    setCurrentAnswer(null);
    
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/v1/study/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          file_id: fileId,
          question: question,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to get answer');
      }

      const data: QuestionResponse = await response.json();
      setCurrentAnswer(data);
      
      toast({
        title: 'Answer received',
        description: 'Your question has been answered',
      });
      
      return data;
    } catch (error) {
      console.error('Error asking question:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to get answer',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsAsking(false);
    }
  }, [toast]);

  /**
   * Génère des notes résumées
   */
  const generateNotes = useCallback(async (
    fileId: string,
    sections?: string[]
  ): Promise<NotesResponse | null> => {
    setIsGeneratingNotes(true);
    setCurrentNotes(null);
    
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/v1/study/generate-notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          file_id: fileId,
          sections: sections || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to generate notes');
      }

      const data: NotesResponse = await response.json();
      setCurrentNotes(data);
      
      toast({
        title: 'Notes generated',
        description: 'Study notes have been created',
      });
      
      return data;
    } catch (error) {
      console.error('Error generating notes:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to generate notes',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsGeneratingNotes(false);
    }
  }, [toast]);

  /**
   * Génère des flashcards
   */
  const generateFlashcards = useCallback(async (
    fileId: string,
    count: number = 10,
    topic?: string
  ): Promise<Flashcard[] | null> => {
    setIsGeneratingFlashcards(true);
    setCurrentFlashcards([]);
    
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/v1/study/generate-flashcards`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          file_id: fileId,
          count: count,
          topic: topic || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to generate flashcards');
      }

      const data: FlashcardsResponse = await response.json();
      
      // Parser le JSON des flashcards
      try {
        // Nettoyer le JSON des backticks markdown et autres caractères
        let cleanedJson = data.flashcards.trim();
        
        // Supprimer les backticks markdown (```json ... ```)
        cleanedJson = cleanedJson.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
        cleanedJson = cleanedJson.replace(/^```\s*/, '').replace(/\s*```$/, '');
        
        // Supprimer les caracteres de controle invisibles (BOM, etc.)
        cleanedJson = cleanedJson.replace(/^\uFEFF/, ''); // BOM
        cleanedJson = cleanedJson.trim();
        
        const flashcards: Flashcard[] = JSON.parse(cleanedJson);
        setCurrentFlashcards(flashcards);
        
        toast({
          title: 'Flashcards generated',
          description: `${flashcards.length} flashcards created`,
        });
        
        console.log('Parsed flashcards:', flashcards);
        return flashcards;
      } catch (parseError) {
        // Si le parsing échoue, retourner la réponse brute pour debug
        console.error('Failed to parse flashcards JSON:', data.flashcards);
        console.error('Parse error:', parseError);
        toast({
          title: 'Warning',
          description: 'Flashcards generated but formatting needs adjustment',
          variant: 'default',
        });
        return null;
      }
    } catch (error) {
      console.error('Error generating flashcards:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to generate flashcards',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsGeneratingFlashcards(false);
    }
  }, [toast]);

  /**
   * Génère un quiz
   */
  const generateQuiz = useCallback(async (
    fileId: string,
    questionCount: number = 10,
    difficulty: 'easy' | 'medium' | 'hard' = 'medium'
  ): Promise<QuizQuestion[] | null> => {
    setIsGeneratingQuiz(true);
    setCurrentQuiz([]);
    
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/v1/study/generate-quiz`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          file_id: fileId,
          question_count: questionCount,
          difficulty: difficulty,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to generate quiz');
      }

      const data: QuizResponse = await response.json();
      
      // Parser le JSON du quiz
      try {
        // Nettoyer le JSON des backticks markdown
        let cleanedJson = data.quiz.trim();
        cleanedJson = cleanedJson.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
        cleanedJson = cleanedJson.replace(/^```\s*/, '').replace(/\s*```$/, '');
        cleanedJson = cleanedJson.replace(/^\uFEFF/, '').trim();
        
        const quiz: QuizQuestion[] = JSON.parse(cleanedJson);
        setCurrentQuiz(quiz);
        
        toast({
          title: 'Quiz generated',
          description: `${quiz.length} questions created`,
        });
        
        console.log('Parsed quiz:', quiz);
        return quiz;
      } catch (parseError) {
        // Si le parsing échoue, retourner la réponse brute pour debug
        console.error('Failed to parse quiz JSON:', data.quiz);
        console.error('Parse error:', parseError);
        toast({
          title: 'Warning',
          description: 'Quiz generated but formatting needs adjustment',
          variant: 'default',
        });
        return null;
      }
    } catch (error) {
      console.error('Error generating quiz:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to generate quiz',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsGeneratingQuiz(false);
    }
  }, [toast]);

  /**
   * Prépare un document pour l'étude (indexation manuelle)
   */
  const prepareDocument = useCallback(async (fileId: string): Promise<boolean> => {
    setIsPreparing(true);
    
    try {
      const response = await fetch(`${config.apiBaseUrl}/api/v1/study/prepare/${fileId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to prepare document');
      }

      const data = await response.json();
      
      toast({
        title: 'Document ready',
        description: data.message || 'Document has been prepared for study',
      });
      
      // Rafraîchir le statut
      await getStudyStatus(fileId);
      
      return true;
    } catch (error) {
      console.error('Error preparing document:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to prepare document',
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsPreparing(false);
    }
  }, [toast, getStudyStatus]);

  /**
   * Réinitialise les données
   */
  const resetData = useCallback(() => {
    setCurrentAnswer(null);
    setCurrentNotes(null);
    setCurrentFlashcards([]);
    setCurrentQuiz([]);
    setStudyStatus(null);
  }, []);

  return {
    // États de chargement
    isLoadingStatus,
    isAsking,
    isGeneratingNotes,
    isGeneratingFlashcards,
    isGeneratingQuiz,
    isPreparing,
    isLoading: isLoadingStatus || isAsking || isGeneratingNotes || isGeneratingFlashcards || isGeneratingQuiz || isPreparing,
    
    // Données
    currentAnswer,
    currentNotes,
    currentFlashcards,
    currentQuiz,
    studyStatus,
    
    // Actions
    getStudyStatus,
    askQuestion,
    generateNotes,
    generateFlashcards,
    generateQuiz,
    prepareDocument,
    resetData,
  };
};
