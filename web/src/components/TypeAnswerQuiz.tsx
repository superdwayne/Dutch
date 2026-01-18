'use client';

import { useState, FormEvent, KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import { SpeakButton } from './SpeakButton';
import { Button } from './ui/button';
import { Input } from './ui/input';

interface TypeAnswerQuizProps {
  word: {
    dutch: string;
    english: string;
  };
  onAnswer: (correct: boolean) => void;
}

export function TypeAnswerQuiz({ word, onAnswer }: TypeAnswerQuizProps) {
  const [userAnswer, setUserAnswer] = useState('');
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const checkAnswer = () => {
    if (hasAnswered || !userAnswer.trim()) return;

    // Case-insensitive comparison with trimmed whitespace
    const normalizedUserAnswer = userAnswer.trim().toLowerCase();
    const normalizedCorrectAnswer = word.english.trim().toLowerCase();

    const correct = normalizedUserAnswer === normalizedCorrectAnswer;
    setIsCorrect(correct);
    setHasAnswered(true);
    onAnswer(correct);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    checkAnswer();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      checkAnswer();
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="mb-8 text-center">
        <p className="text-sm text-muted-foreground mb-2">
          Type the English translation
        </p>
        <div className="flex items-center justify-center gap-3">
          <h2 className="text-3xl font-bold">{word.dutch}</h2>
          <SpeakButton text={word.dutch} size="icon" variant="ghost" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Input
            type="text"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={hasAnswered}
            placeholder="Type your answer..."
            autoFocus
            className={cn(
              'h-14 text-lg',
              hasAnswered && isCorrect && 'border-green-500 bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200',
              hasAnswered && !isCorrect && 'border-red-500 bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200'
            )}
          />
        </div>

        {!hasAnswered && (
          <Button
            type="submit"
            disabled={!userAnswer.trim()}
            size="lg"
            className="w-full h-14 text-base"
          >
            Submit
          </Button>
        )}
      </form>

      {hasAnswered && (
        <div className="mt-6 text-center">
          {isCorrect ? (
            <p className="text-green-600 dark:text-green-400 font-semibold">Correct! 🎉</p>
          ) : (
            <div>
              <p className="text-red-600 dark:text-red-400 font-semibold mb-2">Incorrect</p>
              <p className="text-muted-foreground">
                The correct answer is:{' '}
                <span className="font-semibold text-foreground">
                  {word.english}
                </span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
