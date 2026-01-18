'use client';

import { useState, FormEvent, KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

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
        <p className="text-sm text-gray-500 mb-2">
          Type the English translation
        </p>
        <h2 className="text-3xl font-bold text-gray-900">{word.dutch}</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={hasAnswered}
            placeholder="Type your answer..."
            autoFocus
            className={cn(
              'w-full p-4 text-lg rounded-lg border-2 transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-offset-2',
              hasAnswered
                ? isCorrect
                  ? 'border-green-500 bg-green-50 text-green-800 focus:ring-green-500'
                  : 'border-red-500 bg-red-50 text-red-800 focus:ring-red-500'
                : 'border-gray-200 bg-white focus:border-primary focus:ring-primary'
            )}
          />
        </div>

        {!hasAnswered && (
          <button
            type="submit"
            disabled={!userAnswer.trim()}
            className={cn(
              'w-full p-4 rounded-lg font-semibold text-white transition-all duration-200',
              userAnswer.trim()
                ? 'bg-primary hover:bg-primary/90 cursor-pointer'
                : 'bg-gray-300 cursor-not-allowed'
            )}
          >
            Submit
          </button>
        )}
      </form>

      {hasAnswered && (
        <div className="mt-6 text-center">
          {isCorrect ? (
            <p className="text-green-600 font-semibold">Correct! 🎉</p>
          ) : (
            <div>
              <p className="text-red-600 font-semibold mb-2">Incorrect</p>
              <p className="text-gray-600">
                The correct answer is:{' '}
                <span className="font-semibold text-gray-900">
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
