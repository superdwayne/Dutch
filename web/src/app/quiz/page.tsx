'use client';

import { useState } from 'react';
import { MultipleChoiceQuiz } from '@/components/MultipleChoiceQuiz';
import { TypeAnswerQuiz } from '@/components/TypeAnswerQuiz';

// Temporary test page for US-011 and US-012 verification
// This will be replaced with full quiz implementation in US-013

const testWord = {
  dutch: 'hallo',
  english: 'hello',
};

const testOptions = ['hello', 'goodbye', 'thank you', 'please'];

export default function QuizPage() {
  const [mcResult, setMcResult] = useState<boolean | null>(null);
  const [typeResult, setTypeResult] = useState<boolean | null>(null);
  const [activeMode, setActiveMode] = useState<'multiple-choice' | 'type-answer'>('multiple-choice');

  const handleMcAnswer = (correct: boolean) => {
    setMcResult(correct);
  };

  const handleTypeAnswer = (correct: boolean) => {
    setTypeResult(correct);
  };

  const resetQuiz = () => {
    setMcResult(null);
    setTypeResult(null);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Quiz (Test Page)</h1>
      <p className="text-gray-600 mb-8">
        This is a temporary test page to verify quiz components.
      </p>

      {/* Mode Toggle */}
      <div className="flex gap-2 mb-8">
        <button
          onClick={() => { setActiveMode('multiple-choice'); resetQuiz(); }}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeMode === 'multiple-choice'
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Multiple Choice
        </button>
        <button
          onClick={() => { setActiveMode('type-answer'); resetQuiz(); }}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeMode === 'type-answer'
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Type Answer
        </button>
      </div>

      {activeMode === 'multiple-choice' ? (
        <>
          <MultipleChoiceQuiz
            word={testWord}
            options={testOptions}
            onAnswer={handleMcAnswer}
          />
          {mcResult !== null && (
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500">
                onAnswer callback received: {mcResult ? 'true (correct)' : 'false (incorrect)'}
              </p>
            </div>
          )}
        </>
      ) : (
        <>
          <TypeAnswerQuiz
            word={testWord}
            onAnswer={handleTypeAnswer}
          />
          {typeResult !== null && (
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500">
                onAnswer callback received: {typeResult ? 'true (correct)' : 'false (incorrect)'}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
