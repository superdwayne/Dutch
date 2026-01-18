'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { db, Word, Progress } from '@/lib/db';
import { calculateNextReview, getWordsDueForReview, getNewWordsToLearn } from '@/lib/services/spacedRepetition';
import { updateProgress, addReviewHistory } from '@/lib/services/database';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Flashcard } from '@/components/Flashcard';
import { MultipleChoiceQuiz } from '@/components/MultipleChoiceQuiz';
import { TypeAnswerQuiz } from '@/components/TypeAnswerQuiz';
import { 
  Play, Pause, RotateCcw, Trophy, Clock, Target, Flame, 
  CheckCircle, XCircle, Brain, HelpCircle, Keyboard, ArrowRight,
  Home, Calendar
} from 'lucide-react';

type ExerciseType = 'flashcard' | 'multiple-choice' | 'type-answer';
type SessionState = 'setup' | 'active' | 'paused' | 'completed';

interface ExerciseItem {
  word: Word;
  type: ExerciseType;
}

interface SessionStats {
  totalExercises: number;
  correctAnswers: number;
  incorrectAnswers: number;
  wordsReviewed: Set<string>;
}

const DAILY_PRACTICE_DURATION = 30 * 60; // 30 minutes in seconds

export default function DailyPracticePage() {
  const [sessionState, setSessionState] = useState<SessionState>('setup');
  const [timeRemaining, setTimeRemaining] = useState(DAILY_PRACTICE_DURATION);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stats, setStats] = useState<SessionStats>({
    totalExercises: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    wordsReviewed: new Set(),
  });
  const [isFlipped, setIsFlipped] = useState(false);
  const [showNextButton, setShowNextButton] = useState(false);
  const [allWords, setAllWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayCompleted, setTodayCompleted] = useState(false);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Check if daily practice was already completed today
  useEffect(() => {
    const checkTodayCompletion = () => {
      const lastCompleted = localStorage.getItem('dailyPracticeLastCompleted');
      if (lastCompleted) {
        const lastDate = new Date(lastCompleted).toDateString();
        const today = new Date().toDateString();
        setTodayCompleted(lastDate === today);
      }
    };
    checkTodayCompletion();
  }, []);

  // Load words on mount
  useEffect(() => {
    async function loadWords() {
      try {
        const words = await db.words.toArray();
        setAllWords(words);
      } catch (error) {
        console.error('Failed to load words:', error);
      } finally {
        setLoading(false);
      }
    }
    loadWords();
  }, []);

  // Timer logic
  useEffect(() => {
    if (sessionState === 'active' && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setSessionState('completed');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [sessionState, timeRemaining]);

  // Generate exercise queue
  const generateExercises = useCallback(async () => {
    const dueWords = await getWordsDueForReview();
    const newWords = await getNewWordsToLearn(10);
    
    // Combine due words and new words
    const wordsToStudy = [...dueWords, ...newWords];
    
    // If not enough words, add random words
    if (wordsToStudy.length < 20) {
      const existingIds = new Set(wordsToStudy.map(w => w.id));
      const additionalWords = allWords
        .filter(w => !existingIds.has(w.id))
        .sort(() => Math.random() - 0.5)
        .slice(0, 20 - wordsToStudy.length);
      wordsToStudy.push(...additionalWords);
    }

    // Create exercises with varied types
    const exerciseTypes: ExerciseType[] = ['flashcard', 'multiple-choice', 'type-answer'];
    const exerciseList: ExerciseItem[] = [];

    // Shuffle words and assign exercise types
    const shuffledWords = wordsToStudy.sort(() => Math.random() - 0.5);
    
    shuffledWords.forEach((word, index) => {
      // Rotate through exercise types
      const type = exerciseTypes[index % exerciseTypes.length];
      exerciseList.push({ word, type });
    });

    // Shuffle the exercise list
    return exerciseList.sort(() => Math.random() - 0.5);
  }, [allWords]);

  const startSession = async () => {
    const exerciseList = await generateExercises();
    setExercises(exerciseList);
    setCurrentIndex(0);
    setTimeRemaining(DAILY_PRACTICE_DURATION);
    setStats({
      totalExercises: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
      wordsReviewed: new Set(),
    });
    setIsFlipped(false);
    setShowNextButton(false);
    setSessionState('active');
  };

  const pauseSession = () => {
    setSessionState('paused');
  };

  const resumeSession = () => {
    setSessionState('active');
  };

  const completeSession = () => {
    setSessionState('completed');
    // Mark today as completed
    localStorage.setItem('dailyPracticeLastCompleted', new Date().toISOString());
    setTodayCompleted(true);
  };

  const handleFlashcardResponse = async (knew: boolean) => {
    const currentExercise = exercises[currentIndex];
    const quality = knew ? 4 : 2;

    // Get current progress
    const progress = await db.progress.where('wordId').equals(currentExercise.word.id).first();
    
    // Calculate new progress
    const newProgress = calculateNextReview(quality, progress || undefined);
    
    // Save progress
    await updateProgress(currentExercise.word.id, newProgress);
    
    // Add to review history
    await addReviewHistory({
      wordId: currentExercise.word.id,
      correct: knew,
      responseTimeMs: 0,
      reviewedAt: new Date().toISOString(),
    });

    // Update stats
    setStats(prev => ({
      totalExercises: prev.totalExercises + 1,
      correctAnswers: knew ? prev.correctAnswers + 1 : prev.correctAnswers,
      incorrectAnswers: knew ? prev.incorrectAnswers : prev.incorrectAnswers + 1,
      wordsReviewed: new Set([...prev.wordsReviewed, currentExercise.word.id]),
    }));

    moveToNext();
  };

  const handleQuizAnswer = async (correct: boolean) => {
    const currentExercise = exercises[currentIndex];
    const quality = correct ? 4 : 2;

    // Get current progress
    const progress = await db.progress.where('wordId').equals(currentExercise.word.id).first();
    
    // Calculate new progress
    const newProgress = calculateNextReview(quality, progress || undefined);
    
    // Save progress
    await updateProgress(currentExercise.word.id, newProgress);
    
    // Add to review history
    await addReviewHistory({
      wordId: currentExercise.word.id,
      correct,
      responseTimeMs: 0,
      reviewedAt: new Date().toISOString(),
    });

    // Update stats
    setStats(prev => ({
      totalExercises: prev.totalExercises + 1,
      correctAnswers: correct ? prev.correctAnswers + 1 : prev.correctAnswers,
      incorrectAnswers: correct ? prev.incorrectAnswers : prev.incorrectAnswers + 1,
      wordsReviewed: new Set([...prev.wordsReviewed, currentExercise.word.id]),
    }));

    setShowNextButton(true);
  };

  const moveToNext = () => {
    setIsFlipped(false);
    setShowNextButton(false);
    
    if (currentIndex + 1 >= exercises.length) {
      // Generate more exercises if time remains
      if (timeRemaining > 60) {
        generateExercises().then(newExercises => {
          setExercises(newExercises);
          setCurrentIndex(0);
        });
      } else {
        completeSession();
      }
    } else {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const generateOptions = (correctAnswer: string): string[] => {
    const options = [correctAnswer];
    const otherWords = allWords.filter(w => w.english !== correctAnswer);
    const shuffled = otherWords.sort(() => Math.random() - 0.5);
    
    for (let i = 0; i < 3 && i < shuffled.length; i++) {
      options.push(shuffled[i].english);
    }
    
    return options.sort(() => Math.random() - 0.5);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getAccuracy = (): number => {
    if (stats.totalExercises === 0) return 0;
    return Math.round((stats.correctAnswers / stats.totalExercises) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Setup Screen
  if (sessionState === 'setup') {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
            <Flame className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold">Daily Practice</h1>
          <p className="text-muted-foreground">
            30 minutes of focused Dutch learning
          </p>
        </div>

        {todayCompleted && (
          <Card className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30">
            <CardContent className="py-4 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <div>
                <p className="font-medium text-green-800 dark:text-green-200">
                  You&apos;ve completed today&apos;s practice!
                </p>
                <p className="text-sm text-green-600 dark:text-green-400">
                  Great job keeping your streak going
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              What to Expect
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 rounded-lg bg-muted">
                <Brain className="w-6 h-6 mx-auto mb-2 text-blue-500" />
                <p className="text-sm font-medium">Flashcards</p>
              </div>
              <div className="p-3 rounded-lg bg-muted">
                <HelpCircle className="w-6 h-6 mx-auto mb-2 text-green-500" />
                <p className="text-sm font-medium">Quizzes</p>
              </div>
              <div className="p-3 rounded-lg bg-muted">
                <Keyboard className="w-6 h-6 mx-auto mb-2 text-purple-500" />
                <p className="text-sm font-medium">Typing</p>
              </div>
            </div>
            
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                Mixed exercises to keep you engaged
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                Priority given to words due for review
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                Progress saved with spaced repetition
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                Pause anytime and resume later
              </li>
            </ul>
          </CardContent>
        </Card>

        <Button onClick={startSession} size="lg" className="w-full h-14 text-lg">
          <Play className="mr-2 h-5 w-5" />
          {todayCompleted ? 'Practice Again' : 'Start 30-Minute Practice'}
        </Button>

        <div className="text-center">
          <Link href="/">
            <Button variant="ghost">Back to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Completed Screen
  if (sessionState === 'completed') {
    const timeSpent = DAILY_PRACTICE_DURATION - timeRemaining;
    const minutesSpent = Math.floor(timeSpent / 60);

    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold">Practice Complete!</h1>
          <p className="text-muted-foreground">
            Great work on your daily practice session
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <Clock className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <div className="text-3xl font-bold">{minutesSpent}</div>
              <p className="text-sm text-muted-foreground">minutes practiced</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Target className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <div className="text-3xl font-bold">{getAccuracy()}%</div>
              <p className="text-sm text-muted-foreground">accuracy</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
              <div className="text-3xl font-bold">{stats.correctAnswers}</div>
              <p className="text-sm text-muted-foreground">correct</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Brain className="w-8 h-8 mx-auto mb-2 text-purple-500" />
              <div className="text-3xl font-bold">{stats.wordsReviewed.size}</div>
              <p className="text-sm text-muted-foreground">words practiced</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-3">
          <Button onClick={startSession} variant="outline" className="flex-1">
            <RotateCcw className="mr-2 h-4 w-4" />
            Practice Again
          </Button>
          <Link href="/" className="flex-1">
            <Button className="w-full">
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Active/Paused Session
  const currentExercise = exercises[currentIndex];

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4">
      {/* Header with timer and stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`text-2xl font-mono font-bold ${timeRemaining < 300 ? 'text-red-500' : ''}`}>
            {formatTime(timeRemaining)}
          </div>
          {sessionState === 'paused' && (
            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 rounded text-sm">
              Paused
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {stats.correctAnswers}/{stats.totalExercises}
          </span>
          {sessionState === 'active' ? (
            <Button variant="outline" size="sm" onClick={pauseSession}>
              <Pause className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={resumeSession}>
              <Play className="h-4 w-4" />
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={completeSession}>
            Finish
          </Button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary transition-all duration-1000"
          style={{ width: `${((DAILY_PRACTICE_DURATION - timeRemaining) / DAILY_PRACTICE_DURATION) * 100}%` }}
        />
      </div>

      {/* Paused overlay */}
      {sessionState === 'paused' && (
        <Card className="border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950/30">
          <CardContent className="py-8 text-center">
            <Pause className="w-12 h-12 mx-auto mb-4 text-yellow-600" />
            <h2 className="text-xl font-bold mb-2">Session Paused</h2>
            <p className="text-muted-foreground mb-4">Take a break, your progress is saved</p>
            <Button onClick={resumeSession} size="lg">
              <Play className="mr-2 h-4 w-4" />
              Resume Practice
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Exercise content */}
      {sessionState === 'active' && currentExercise && (
        <>
          {/* Exercise type indicator */}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            {currentExercise.type === 'flashcard' && (
              <>
                <Brain className="w-4 h-4" />
                <span>Flashcard</span>
              </>
            )}
            {currentExercise.type === 'multiple-choice' && (
              <>
                <HelpCircle className="w-4 h-4" />
                <span>Multiple Choice</span>
              </>
            )}
            {currentExercise.type === 'type-answer' && (
              <>
                <Keyboard className="w-4 h-4" />
                <span>Type the Answer</span>
              </>
            )}
          </div>

          {/* Flashcard Exercise */}
          {currentExercise.type === 'flashcard' && (
            <div className="space-y-4">
              <Flashcard
                dutch={currentExercise.word.dutch}
                english={currentExercise.word.english}
                onFlip={() => setIsFlipped(true)}
              />
              
              {isFlipped && (
                <div className="flex gap-3">
                  <Button 
                    onClick={() => handleFlashcardResponse(false)}
                    variant="outline"
                    className="flex-1 h-12 border-orange-300 text-orange-600 hover:bg-orange-50 dark:border-orange-700 dark:text-orange-400"
                  >
                    <XCircle className="mr-2 h-5 w-5" />
                    Still Learning
                  </Button>
                  <Button 
                    onClick={() => handleFlashcardResponse(true)}
                    className="flex-1 h-12 bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="mr-2 h-5 w-5" />
                    Know It
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Multiple Choice Exercise */}
          {currentExercise.type === 'multiple-choice' && (
            <div className="space-y-4">
              <MultipleChoiceQuiz
                key={currentIndex}
                word={currentExercise.word}
                options={generateOptions(currentExercise.word.english)}
                onAnswer={handleQuizAnswer}
              />
              
              {showNextButton && (
                <Button onClick={moveToNext} className="w-full h-12">
                  Next Exercise
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              )}
            </div>
          )}

          {/* Type Answer Exercise */}
          {currentExercise.type === 'type-answer' && (
            <div className="space-y-4">
              <TypeAnswerQuiz
                key={currentIndex}
                word={currentExercise.word}
                onAnswer={handleQuizAnswer}
              />
              
              {showNextButton && (
                <Button onClick={moveToNext} className="w-full h-12">
                  Next Exercise
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
