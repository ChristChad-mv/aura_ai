import { SkipBack, SkipForward, Loader2, Plus, BookOpen, CheckCircle2, XCircle, Lightbulb, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { QuizQuestion } from '@/hooks/useStudyMaterial';
import { useState, useEffect, useCallback } from 'react';

interface QuizTabProps {
  quiz: QuizQuestion[];
  isGeneratingQuiz: boolean;
  onGenerateQuiz: () => void;
}

export const QuizTab = ({
  quiz,
  isGeneratingQuiz,
  onGenerateQuiz,
}: QuizTabProps) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<number>>(new Set());

  const handleAnswerSelect = useCallback((index: number) => {
    if (selectedAnswer !== null) return; // Already answered
    
    setSelectedAnswer(index);
    setShowExplanation(true);
    
    const currentQuiz = quiz[currentQuestion];
    const isCorrect = currentQuiz?.choices[index] === currentQuiz?.correct_answer;
    
    if (isCorrect && !answeredQuestions.has(currentQuestion)) {
      setScore(prev => prev + 1);
      setAnsweredQuestions(prev => new Set([...prev, currentQuestion]));
    }
  }, [selectedAnswer, quiz, currentQuestion, answeredQuestions]);

  const handleNext = useCallback(() => {
    if (currentQuestion < quiz.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    }
  }, [currentQuestion, quiz.length]);

  const handlePrevious = useCallback(() => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    }
  }, [currentQuestion]);

  const handleReset = () => {
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setAnsweredQuestions(new Set());
  };

  // Navigation clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (quiz.length === 0) return;
      
      // Navigation avec flèches
      if (e.key === 'ArrowLeft' && currentQuestion > 0) {
        e.preventDefault();
        handlePrevious();
      } else if (e.key === 'ArrowRight' && selectedAnswer !== null) {
        e.preventDefault();
        handleNext();
      }
      
      // Sélection de réponse avec touches 1-4 ou A-D
      if (selectedAnswer === null && quiz[currentQuestion]?.choices) {
        const choices = quiz[currentQuestion].choices;
        if (e.key >= '1' && e.key <= '4') {
          const index = parseInt(e.key) - 1;
          if (index < choices.length) {
            e.preventDefault();
            handleAnswerSelect(index);
          }
        } else if (['a', 'b', 'c', 'd'].includes(e.key.toLowerCase())) {
          const index = e.key.toLowerCase().charCodeAt(0) - 'a'.charCodeAt(0);
          if (index < choices.length) {
            e.preventDefault();
            handleAnswerSelect(index);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quiz, currentQuestion, selectedAnswer, handleAnswerSelect, handleNext, handlePrevious]);

  const getChoiceStyle = (index: number) => {
    if (selectedAnswer === null) {
      return "w-full justify-start text-left h-auto p-3 md:p-4 hover:bg-blue-500/10 hover:border-blue-400 transition-all duration-200 text-foreground bg-background border-border";
    }
    
    const currentQuiz = quiz[currentQuestion];
    const isCorrect = currentQuiz?.choices[index] === currentQuiz?.correct_answer;
    const isSelected = selectedAnswer === index;
    
    if (isSelected && isCorrect) {
      return "w-full justify-start text-left h-auto p-3 md:p-4 bg-green-100 dark:bg-green-950/50 border-green-500 dark:border-green-600 text-green-900 dark:text-green-100";
    }
    if (isSelected && !isCorrect) {
      return "w-full justify-start text-left h-auto p-3 md:p-4 bg-red-100 dark:bg-red-950/50 border-red-500 dark:border-red-600 text-red-900 dark:text-red-100";
    }
    if (isCorrect) {
      return "w-full justify-start text-left h-auto p-3 md:p-4 bg-green-50 dark:bg-green-950/30 border-green-400 dark:border-green-700 text-green-900 dark:text-green-100";
    }
    
    return "w-full justify-start text-left h-auto p-3 md:p-4 opacity-50 text-muted-foreground bg-muted/50";
  };

  const getChoiceIcon = (index: number) => {
    if (selectedAnswer === null) return null;
    
    const currentQuiz = quiz[currentQuestion];
    const isCorrect = currentQuiz?.choices[index] === currentQuiz?.correct_answer;
    const isSelected = selectedAnswer === index;
    
    if (isCorrect) {
      return <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />;
    }
    if (isSelected && !isCorrect) {
      return <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />;
    }
    
    return null;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-6 pb-0 shrink-0">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-blue-500" />
          <h3 className="font-semibold text-lg">Quiz Time</h3>
        </div>
        <div className="flex items-center gap-2">
          {quiz.length > 0 && (
            <Badge variant="secondary" className="bg-gradient-to-r from-blue-500/10 to-purple-500/10">
              Question {currentQuestion + 1} of {quiz.length}
            </Badge>
          )}
          <Button
            variant="default"
            size="sm"
            onClick={onGenerateQuiz}
            disabled={isGeneratingQuiz}
            className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
          >
            {isGeneratingQuiz ? (
              <>
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-1" />
                Generate Quiz
              </>
            )}
          </Button>
        </div>
      </div>

      {quiz.length > 0 ? (
        <div className="flex-1 flex flex-col space-y-4 overflow-hidden p-6 pt-4">
          {/* Progress Bar */}
          <div className="space-y-2 shrink-0">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span className="font-medium">Quiz Progress</span>
              <span className="font-bold text-blue-600">
                {Math.round(((currentQuestion + 1) / quiz.length) * 100)}%
              </span>
            </div>
            <Progress
              value={((currentQuestion + 1) / quiz.length) * 100}
              className="h-2 bg-blue-100"
            />
          </div>

          {/* Question Card - Scrollable */}
          <div className="flex-1 overflow-y-auto">
            <Card className="p-4 md:p-6 border-2 shadow-lg bg-card dark:bg-card h-full">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-7 h-7 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {currentQuestion + 1}
                </div>
                <h4 className="font-semibold text-base md:text-lg leading-snug text-foreground">
                  {quiz[currentQuestion]?.question}
                </h4>
              </div>
              
              {/* Answer Choices */}
              <div className="space-y-2">
                {quiz[currentQuestion]?.choices?.map((option, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    className={getChoiceStyle(i)}
                    onClick={() => handleAnswerSelect(i)}
                    disabled={selectedAnswer !== null}
                  >
                    <div className="flex text-sm items-start justify-between w-full gap-2 min-w-0">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="text-sm md:text-base text-left leading-snug break-words text-foreground min-w-0 flex-1 whitespace-pre-wrap">{option}</span>
                      </div>
                      <div className="shrink-0">
                        {getChoiceIcon(i)}
                      </div>
                    </div>
                  </Button>
                ))}
              </div>

              {/* Explanation - Espace réservé */}
              <div className="mt-4 min-h-[60px]">
                {showExplanation && quiz[currentQuestion]?.explanation && (
                  <Card className="p-3 md:p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
                    <div className="flex items-start gap-2.5">
                      <Lightbulb className="w-4 h-4 md:w-5 md:h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="font-semibold text-amber-900 dark:text-amber-100 mb-1 text-sm md:text-base">Explanation</h5>
                        <p className="text-xs md:text-sm text-amber-800 dark:text-amber-200 leading-relaxed">
                          {quiz[currentQuestion]?.explanation}
                        </p>
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            </Card>
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center shrink-0">
            <Button 
              variant="outline" 
              onClick={handlePrevious}
              disabled={currentQuestion === 0}
              className="hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-300"
            >
              <SkipBack className="w-4 h-4 mr-1" />
              Previous
            </Button>

            {currentQuestion === quiz.length - 1 ? (
              <Button
                onClick={handleReset}
                className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
              >
                <Award className="w-4 h-4 mr-2" />
                Restart Quiz
              </Button>
            ) : (
              <Button 
                onClick={handleNext}
                disabled={selectedAnswer === null}
                className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
              >
                Next
                <SkipForward className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>

          {/* Keyboard shortcuts hint - Compact */}
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground shrink-0 mt-2">
            <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">←→</kbd>
            <span>Navigate</span>
            <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">1-4</kbd>
            <span>Answer</span>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center border-2 border-dashed border-border bg-muted/30">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
            <BookOpen className="w-8 h-8 text-white" />
          </div>
          <h4 className="font-bold text-lg mb-2 text-foreground">
            No Quiz Yet
          </h4>
          <p className="text-sm text-muted-foreground mb-6">
            Generate a quiz to test your knowledge of this document with interactive questions!
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onGenerateQuiz}
            disabled={isGeneratingQuiz}
            className="hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-300"
          >
            {isGeneratingQuiz ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Award className="w-4 h-4 mr-2" />
                Create Quiz
              </>
            )}
          </Button>
        </Card>
        </div>
      )}
    </div>
  );
};
