'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { SpeakButton } from './SpeakButton';

interface MultipleChoiceQuizProps {
  word: {
    dutch: string;
    english: string;
  };
  options: string[];
  onAnswer: (correct: boolean) => void;
}

export function MultipleChoiceQuiz({
  word,
  options,
  onAnswer,
}: MultipleChoiceQuizProps) {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);

  const handleOptionClick = (option: string) => {
    if (hasAnswered) return;

    setSelectedAnswer(option);
    setHasAnswered(true);

    const isCorrect = option === word.english;
    onAnswer(isCorrect);
  };

  const getOptionStyle = (option: string) => {
    if (!hasAnswered) {
      return 'bg-card hover:bg-muted border-border hover:border-primary/50';
    }

    if (option === word.english) {
      return 'bg-green-100 dark:bg-green-950 border-green-500 text-green-800 dark:text-green-200';
    }

    if (option === selectedAnswer && option !== word.english) {
      return 'bg-red-100 dark:bg-red-950 border-red-500 text-red-800 dark:text-red-200';
    }

    return 'bg-muted border-border text-muted-foreground';
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="mb-8 text-center">
        <p className="text-sm text-muted-foreground mb-2">What does this word mean?</p>
        <div className="flex items-center justify-center gap-3">
          <h2 className="text-3xl font-bold">{word.dutch}</h2>
          <SpeakButton text={word.dutch} size="icon" variant="ghost" />
        </div>
      </div>

      <div className="space-y-3">
        {options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleOptionClick(option)}
            disabled={hasAnswered}
            className={cn(
              'w-full p-4 text-left rounded-xl border-2 transition-all duration-200',
              'font-medium text-base',
              hasAnswered ? 'cursor-default' : 'cursor-pointer',
              getOptionStyle(option)
            )}
          >
            <span className="flex items-center gap-3">
              <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-muted text-muted-foreground text-sm font-semibold">
                {String.fromCharCode(65 + index)}
              </span>
              <span>{option}</span>
            </span>
          </button>
        ))}
      </div>

      {hasAnswered && (
        <div className="mt-6 text-center">
          {selectedAnswer === word.english ? (
            <p className="text-green-600 dark:text-green-400 font-semibold">Correct! 🎉</p>
          ) : (
            <p className="text-red-600 dark:text-red-400 font-semibold">
              Incorrect. The answer is &quot;{word.english}&quot;
            </p>
          )}
        </div>
      )}
    </div>
  );
}
