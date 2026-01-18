'use client';

import { useState } from 'react';
import { MultipleChoiceQuiz } from '@/components/MultipleChoiceQuiz';

// Temporary test page for US-011 verification
// This will be replaced with full quiz implementation in US-013

const testWord = {
  dutch: 'hallo',
  english: 'hello',
};

const testOptions = ['hello', 'goodbye', 'thank you', 'please'];

export default function QuizPage() {
  const [result, setResult] = useState<boolean | null>(null);

  const handleAnswer = (correct: boolean) => {
    setResult(correct);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Quiz (Test Page)</h1>
      <p className="text-gray-600 mb-8">
        This is a temporary test page to verify the MultipleChoiceQuiz component.
      </p>

      <MultipleChoiceQuiz
        word={testWord}
        options={testOptions}
        onAnswer={handleAnswer}
      />

      {result !== null && (
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500">
            onAnswer callback received: {result ? 'true (correct)' : 'false (incorrect)'}
          </p>
        </div>
      )}
    </div>
  );
}
