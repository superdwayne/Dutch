'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { MultipleChoiceQuiz } from '@/components/MultipleChoiceQuiz';
import { TypeAnswerQuiz } from '@/components/TypeAnswerQuiz';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAllWords, addQuizHistory } from '@/lib/services/database';
import { type Word } from '@/lib/db';
import { ListChecks, Keyboard, Play, Trophy, Home, RotateCcw, CheckCircle, XCircle, Clock } from 'lucide-react';

type QuizMode = 'multiple-choice' | 'type-answer';
type QuizLength = 5 | 10 | 15 | 20;
type QuizState = 'setup' | 'playing' | 'completed';

// Shuffle array utility
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Generate distractor options for multiple choice
function generateOptions(correctWord: Word, allWords: Word[]): string[] {
  const correctAnswer = correctWord.english;
  const otherWords = allWords.filter(w => w.id !== correctWord.id);
  const shuffledOthers = shuffleArray(otherWords);

  // Get 3 random distractors
  const distractors = shuffledOthers.slice(0, 3).map(w => w.english);

  // Combine correct answer with distractors and shuffle
  const options = shuffleArray([correctAnswer, ...distractors]);
  return options;
}

// Format time duration
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) {
    return `${secs}s`;
  }
  return `${mins}m ${secs}s`;
}

export default function QuizPage() {
  const [quizState, setQuizState] = useState<QuizState>('setup');
  const [selectedMode, setSelectedMode] = useState<QuizMode>('multiple-choice');
  const [selectedLength, setSelectedLength] = useState<QuizLength>(10);
  const [allWords, setAllWords] = useState<Word[]>([]);
  const [quizWords, setQuizWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentOptions, setCurrentOptions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [score, setScore] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [timeTaken, setTimeTaken] = useState<number>(0);
  const hasSavedResult = useRef(false);

  // Load all words on mount
  useEffect(() => {
    const loadWords = async () => {
      const words = await getAllWords();
      setAllWords(words);
      setIsLoading(false);
    };
    loadWords();
  }, []);

  // Generate options when quiz word changes (for multiple choice)
  useEffect(() => {
    if (quizState === 'playing' && selectedMode === 'multiple-choice' && quizWords[currentIndex]) {
      const options = generateOptions(quizWords[currentIndex], allWords);
      setCurrentOptions(options);
    }
  }, [quizState, currentIndex, quizWords, allWords, selectedMode]);

  // Save quiz result when completed
  useEffect(() => {
    if (quizState === 'completed' && !hasSavedResult.current) {
      hasSavedResult.current = true;
      addQuizHistory({
        score,
        totalQuestions: quizWords.length,
        mode: selectedMode,
        completedAt: new Date().toISOString(),
      });
    }
  }, [quizState, score, quizWords.length, selectedMode]);

  const startQuiz = () => {
    if (allWords.length === 0) return;

    // Select random words for the quiz
    const shuffled = shuffleArray(allWords);
    const selected = shuffled.slice(0, Math.min(selectedLength, shuffled.length));
    setQuizWords(selected);
    setCurrentIndex(0);
    setScore(0);
    setStartTime(Date.now());
    hasSavedResult.current = false;
    setQuizState('playing');
  };

  const handleAnswer = (correct: boolean) => {
    // Track the score
    if (correct) {
      setScore(prev => prev + 1);
    }

    // Move to next question after a short delay
    setTimeout(() => {
      if (currentIndex < quizWords.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        // Quiz complete - calculate time and show results
        const endTime = Date.now();
        const seconds = Math.round((endTime - startTime) / 1000);
        setTimeTaken(seconds);
        setQuizState('completed');
      }
    }, 1000);
  };

  const tryAgain = () => {
    startQuiz();
  };

  const lengthOptions: QuizLength[] = [5, 10, 15, 20];

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  // Completed Screen
  if (quizState === 'completed') {
    const percentage = Math.round((score / quizWords.length) * 100);
    const incorrectCount = quizWords.length - score;

    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-4">
            <Trophy className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Quiz Complete!</h1>
          <p className="text-gray-600">
            {selectedMode === 'multiple-choice' ? 'Multiple Choice' : 'Type Answer'} Quiz
          </p>
        </div>

        {/* Score Display */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="text-center mb-6">
              <div className="text-6xl font-bold text-primary mb-2">
                {percentage}%
              </div>
              <p className="text-gray-600">
                {score} of {quizWords.length} correct
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-green-50 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-600">{score}</div>
                <div className="text-sm text-green-700">Correct</div>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <XCircle className="h-6 w-6 text-red-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-red-600">{incorrectCount}</div>
                <div className="text-sm text-red-700">Incorrect</div>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <Clock className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-600">{formatTime(timeTaken)}</div>
                <div className="text-sm text-blue-700">Time</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Message */}
        <Card className="mb-8">
          <CardContent className="pt-6 text-center">
            {percentage >= 90 && (
              <p className="text-lg text-green-600 font-medium">
                Excellent! You've mastered these words!
              </p>
            )}
            {percentage >= 70 && percentage < 90 && (
              <p className="text-lg text-blue-600 font-medium">
                Great job! Keep practicing to improve even more.
              </p>
            )}
            {percentage >= 50 && percentage < 70 && (
              <p className="text-lg text-amber-600 font-medium">
                Good effort! A bit more practice will help.
              </p>
            )}
            {percentage < 50 && (
              <p className="text-lg text-red-600 font-medium">
                Keep studying! Review the flashcards and try again.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Button
            size="lg"
            className="flex-1"
            onClick={tryAgain}
          >
            <RotateCcw className="mr-2 h-5 w-5" />
            Try Again
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            asChild
          >
            <Link href="/">
              <Home className="mr-2 h-5 w-5" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // Setup Screen
  if (quizState === 'setup') {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-2">Quiz</h1>
        <p className="text-gray-600 mb-8">Test your Dutch vocabulary knowledge</p>

        {/* Mode Selection */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Select Quiz Mode</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card
              className={`cursor-pointer transition-all hover:border-primary ${
                selectedMode === 'multiple-choice' ? 'border-primary border-2 bg-primary/5' : ''
              }`}
              onClick={() => setSelectedMode('multiple-choice')}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${selectedMode === 'multiple-choice' ? 'bg-primary text-white' : 'bg-gray-100'}`}>
                    <ListChecks className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">Multiple Choice</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Choose the correct translation from 4 options
                </CardDescription>
              </CardContent>
            </Card>

            <Card
              className={`cursor-pointer transition-all hover:border-primary ${
                selectedMode === 'type-answer' ? 'border-primary border-2 bg-primary/5' : ''
              }`}
              onClick={() => setSelectedMode('type-answer')}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${selectedMode === 'type-answer' ? 'bg-primary text-white' : 'bg-gray-100'}`}>
                    <Keyboard className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">Type Answer</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Type the English translation yourself
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quiz Length Selection */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Number of Questions</h2>
          <div className="flex flex-wrap gap-3">
            {lengthOptions.map((length) => (
              <button
                key={length}
                onClick={() => setSelectedLength(length)}
                className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                  selectedLength === length
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {length}
              </button>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <Button
          size="lg"
          className="w-full sm:w-auto"
          onClick={startQuiz}
          disabled={allWords.length === 0}
        >
          <Play className="mr-2 h-5 w-5" />
          Start Quiz
        </Button>

        {allWords.length === 0 && (
          <p className="text-red-500 mt-4 text-sm">
            No words available. Please add some vocabulary first.
          </p>
        )}

        {allWords.length > 0 && allWords.length < selectedLength && (
          <p className="text-amber-600 mt-4 text-sm">
            Only {allWords.length} words available. Quiz will use all available words.
          </p>
        )}
      </div>
    );
  }

  // Playing Screen
  const currentWord = quizWords[currentIndex];

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Progress Indicator */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">
            Question {currentIndex + 1} of {quizWords.length}
          </span>
          <span className="text-sm font-medium text-primary">
            Score: {score}/{currentIndex + 1}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / quizWords.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Quiz Component */}
      {selectedMode === 'multiple-choice' ? (
        <MultipleChoiceQuiz
          key={currentIndex}
          word={currentWord}
          options={currentOptions}
          onAnswer={handleAnswer}
        />
      ) : (
        <TypeAnswerQuiz
          key={currentIndex}
          word={currentWord}
          onAnswer={handleAnswer}
        />
      )}
    </div>
  );
}
