import { ChevronLeft, ChevronRight, Shuffle, Loader2, Plus, CreditCard, Sparkles, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Flashcard } from '@/hooks/useStudyMaterial';
import { useEffect } from 'react';

interface FlashcardsTabProps {
  flashcards: Flashcard[];
  currentFlashcard: number;
  showAnswer: boolean;
  setShowAnswer: (value: boolean) => void;
  nextFlashcard: () => void;
  prevFlashcard: () => void;
  isGeneratingFlashcards: boolean;
  onGenerateFlashcards: () => void;
}

export const FlashcardsTab = ({
  flashcards,
  currentFlashcard,
  showAnswer,
  setShowAnswer,
  nextFlashcard,
  prevFlashcard,
  isGeneratingFlashcards,
  onGenerateFlashcards,
}: FlashcardsTabProps) => {
  // Navigation clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (flashcards.length === 0) return;
      
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          prevFlashcard();
          break;
        case 'ArrowRight':
          e.preventDefault();
          nextFlashcard();
          break;
        case ' ':
        case 'Enter':
          e.preventDefault();
          setShowAnswer(!showAnswer);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flashcards.length, showAnswer, nextFlashcard, prevFlashcard, setShowAnswer]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-6 pb-0 shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" />
          <h3 className="font-semibold text-lg">Flashcards</h3>
        </div>
        <div className="flex items-center gap-2">
          {flashcards.length > 0 && (
            <>
              <Badge variant="outline" className="bg-gradient-to-r from-purple-500/10 to-pink-500/10">
                {currentFlashcard + 1} of {flashcards.length}
              </Badge>
              <Button variant="ghost" size="icon">
                <Shuffle className="w-4 h-4" />
              </Button>
            </>
          )}
          <Button
            variant="default"
            size="sm"
            onClick={onGenerateFlashcards}
            disabled={isGeneratingFlashcards}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          >
            {isGeneratingFlashcards ? (
              <>
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-1" />
                Generate
              </>
            )}
          </Button>
        </div>
      </div>

      {flashcards.length > 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-6 overflow-hidden px-6 py-6">
          {/* 3D Flip Card Container */}
          <div className="w-full max-w-2xl h-[400px]" style={{ perspective: '1000px' }}>
            <div
              className="relative w-full h-full cursor-pointer transition-transform duration-700"
              style={{
                transformStyle: 'preserve-3d',
                transform: showAnswer ? 'rotateY(180deg)' : 'rotateY(0deg)',
              }}
              onClick={() => setShowAnswer(!showAnswer)}
            >
              {/* Front Side - Question */}
              <Card
                className="absolute inset-0 flex items-center justify-center p-6 md:p-8 border-2 shadow-xl hover:shadow-2xl transition-shadow overflow-y-auto"
                style={{
                  backfaceVisibility: 'hidden',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                <div className="text-center space-y-3 w-full">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-medium mb-2">
                    <CreditCard className="w-3 h-3" />
                    Question
                  </div>
                  <p className="text-base md:text-lg lg:text-xl font-bold text-white leading-relaxed break-words px-4">
                    {flashcards[currentFlashcard]?.question}
                  </p>
                  <div className="flex items-center justify-center gap-2 text-white/80 text-xs md:text-sm mt-4">
                    <RotateCw className="w-4 h-4" />
                    <span>Click to reveal answer</span>
                  </div>
                </div>
              </Card>

              {/* Back Side - Answer */}
              <Card
                className="absolute inset-0 flex items-center justify-center p-6 md:p-8 border-2 shadow-xl overflow-y-auto"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #d946ef 100%)',
                }}
              >
                <div className="text-center space-y-3 w-full">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-medium mb-2">
                    <Sparkles className="w-3 h-3" />
                    Answer
                  </div>
                  <p className="text-base md:text-lg lg:text-xl font-bold text-white leading-relaxed break-words px-4">
                    {flashcards[currentFlashcard]?.answer}
                  </p>
                  <div className="flex items-center justify-center gap-2 text-white/80 text-xs md:text-sm mt-4">
                    <RotateCw className="w-4 h-4" />
                    <span>Click to see question</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-4 shrink-0">
            <Button 
              variant="outline" 
              onClick={prevFlashcard}
              className="hover:bg-purple-500/10 hover:text-purple-600 hover:border-purple-300"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            <Button 
              onClick={nextFlashcard}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          {/* Progress Bar */}
          <div className="w-full max-w-2xl shrink-0">
            <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
              <span className="font-medium">Progress</span>
              <span className="font-bold text-purple-600">
                {Math.round(((currentFlashcard + 1) / flashcards.length) * 100)}%
              </span>
            </div>
            <Progress
              value={((currentFlashcard + 1) / flashcards.length) * 100}
              className="h-2 bg-purple-100"
            />
            {/* Keyboard shortcuts hint */}
            <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
              <kbd className="px-2 py-1 bg-muted rounded border">←</kbd>
              <span>Previous</span>
              <kbd className="px-2 py-1 bg-muted rounded border">→</kbd>
              <span>Next</span>
              <kbd className="px-2 py-1 bg-muted rounded border">Space</kbd>
              <span>Flip</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 max-w-md text-center border-2 border-dashed border-border bg-muted/30">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <CreditCard className="w-8 h-8 text-white" />
            </div>
            <h4 className="font-bold text-lg mb-2 text-foreground">
              No Flashcards Yet
            </h4>
            <p className="text-sm text-muted-foreground mb-6">
              Generate flashcards to help you memorize key concepts from this document with interactive 3D cards!
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={onGenerateFlashcards}
              disabled={isGeneratingFlashcards}
              className="hover:bg-purple-500/10 hover:text-purple-600 hover:border-purple-300"
            >
              {isGeneratingFlashcards ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Create Flashcards
                </>
              )}
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
};
