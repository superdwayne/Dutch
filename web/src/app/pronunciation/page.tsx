'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronRight, Volume2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AudioRecorder } from '@/components/AudioRecorder';
import { db, type Word, type PronunciationScore } from '@/lib/db';
import { addPronunciationScore, getPronunciationScoresForWord } from '@/lib/services/database';
import {
  isSpeechRecognitionAvailable,
  scoreFromTranscription,
  getFeedbackMessage,
  type FeedbackLevel,
} from '@/lib/services/pronunciationScoring';
import { cn } from '@/lib/utils';

// Categories for filtering
const CATEGORIES = [
  'All',
  'Common Words',
  'Food & Drink',
  'Travel',
  'Numbers',
  'Greetings & Phrases',
];

// Feedback colors
const feedbackColors: Record<FeedbackLevel, string> = {
  excellent: 'text-green-600 bg-green-50 border-green-200',
  good: 'text-blue-600 bg-blue-50 border-blue-200',
  fair: 'text-amber-600 bg-amber-50 border-amber-200',
  poor: 'text-red-600 bg-red-50 border-red-200',
};

const feedbackBgColors: Record<FeedbackLevel, string> = {
  excellent: 'bg-green-500',
  good: 'bg-blue-500',
  fair: 'bg-amber-500',
  poor: 'bg-red-500',
};

// Web Speech API type declarations
interface SpeechRecognitionEvent extends Event {
  readonly results: SpeechRecognitionResultList;
  readonly resultIndex: number;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  readonly isFinal: boolean;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognition;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

interface ScoreResult {
  score: number;
  feedback: FeedbackLevel;
  transcription: string | null;
  errorMessage?: string;
}

export default function PronunciationPage() {
  const [words, setWords] = useState<Word[]>([]);
  const [filteredWords, setFilteredWords] = useState<Word[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isScoring, setIsScoring] = useState(false);
  const [scoreResult, setScoreResult] = useState<ScoreResult | null>(null);
  const [history, setHistory] = useState<PronunciationScore[]>([]);
  const [speechAvailable, setSpeechAvailable] = useState(true);

  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Load words on mount
  useEffect(() => {
    async function loadWords() {
      try {
        const allWords = await db.words.toArray();
        setWords(allWords);
        setFilteredWords(allWords);
      } catch (error) {
        console.error('Error loading words:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadWords();

    // Check speech recognition availability
    setSpeechAvailable(isSpeechRecognitionAvailable());
  }, []);

  // Filter words when category changes
  useEffect(() => {
    if (selectedCategory === 'All') {
      setFilteredWords(words);
    } else {
      setFilteredWords(words.filter(w => w.category === selectedCategory));
    }
    setCurrentIndex(0);
    setScoreResult(null);
  }, [selectedCategory, words]);

  // Load pronunciation history for current word
  useEffect(() => {
    async function loadHistory() {
      if (filteredWords.length > 0 && filteredWords[currentIndex]) {
        const scores = await getPronunciationScoresForWord(filteredWords[currentIndex].id);
        // Sort by most recent first
        scores.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setHistory(scores.slice(0, 5)); // Last 5 attempts
      } else {
        setHistory([]);
      }
    }
    loadHistory();
  }, [filteredWords, currentIndex]);

  const currentWord = filteredWords[currentIndex];

  // Handle recording complete - start speech recognition
  const handleRecordingComplete = useCallback(async (_blob: Blob) => {
    if (!currentWord) return;

    setIsScoring(true);
    setScoreResult(null);

    // Get SpeechRecognition constructor
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setScoreResult({
        score: 0,
        feedback: 'poor',
        transcription: null,
        errorMessage: 'Speech recognition is not supported in this browser. Try using Chrome for best results.',
      });
      setIsScoring(false);
      return;
    }

    // Create and configure speech recognition
    const recognition = new SpeechRecognitionCtor();
    recognitionRef.current = recognition;

    recognition.lang = 'nl-NL'; // Dutch
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let hasResult = false;

    recognition.onresult = async (event: SpeechRecognitionEvent) => {
      hasResult = true;
      if (event.results.length > 0 && event.results[0].length > 0) {
        const transcript = event.results[0][0].transcript.trim().toLowerCase();

        // Score the pronunciation
        const { score, feedback } = scoreFromTranscription(transcript, currentWord.dutch);

        const result: ScoreResult = {
          score,
          feedback,
          transcription: transcript,
        };

        setScoreResult(result);

        // Save to database
        await addPronunciationScore({
          wordId: currentWord.id,
          score,
          feedback,
          createdAt: new Date().toISOString(),
        });

        // Refresh history
        const scores = await getPronunciationScoresForWord(currentWord.id);
        scores.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setHistory(scores.slice(0, 5));
      } else {
        setScoreResult({
          score: 0,
          feedback: 'poor',
          transcription: null,
          errorMessage: 'Could not recognize speech. Please try again and speak clearly.',
        });
      }
      setIsScoring(false);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      hasResult = true;
      let errorMessage = 'Speech recognition error occurred.';

      if (event.error === 'no-speech') {
        errorMessage = 'No speech detected. Please try again and speak clearly.';
      } else if (event.error === 'audio-capture') {
        errorMessage = 'No microphone found. Please check your microphone settings.';
      } else if (event.error === 'not-allowed') {
        errorMessage = 'Microphone access denied. Please allow microphone access and try again.';
      } else if (event.error === 'network') {
        errorMessage = 'Network error. Please check your internet connection.';
      }

      setScoreResult({
        score: 0,
        feedback: 'poor',
        transcription: null,
        errorMessage,
      });
      setIsScoring(false);
    };

    recognition.onend = () => {
      if (!hasResult) {
        setScoreResult({
          score: 0,
          feedback: 'poor',
          transcription: null,
          errorMessage: 'Could not recognize speech. Please try again and speak clearly.',
        });
        setIsScoring(false);
      }
    };

    // Start listening
    try {
      recognition.start();
    } catch (error) {
      setScoreResult({
        score: 0,
        feedback: 'poor',
        transcription: null,
        errorMessage: 'Failed to start speech recognition. Please try again.',
      });
      setIsScoring(false);
    }

    // Set a timeout
    setTimeout(() => {
      if (!hasResult && recognitionRef.current) {
        recognitionRef.current.stop();
      }
    }, 10000);
  }, [currentWord]);

  // Handle next word
  const handleNextWord = useCallback(() => {
    if (currentIndex < filteredWords.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Loop back to beginning
      setCurrentIndex(0);
    }
    setScoreResult(null);
  }, [currentIndex, filteredWords.length]);

  // Format date for history display
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!speechAvailable) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Pronunciation Practice</h1>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3 text-amber-600">
              <AlertCircle className="h-6 w-6" />
              <div>
                <h3 className="font-semibold">Speech Recognition Not Available</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Your browser doesn&apos;t support speech recognition. For the best experience, please use Google Chrome.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Pronunciation Practice</h1>

      {/* Category Filter */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-medium transition-colors',
                selectedCategory === category
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Word count */}
      <p className="text-sm text-muted-foreground mb-6">
        {filteredWords.length} words available • Word {currentIndex + 1} of {filteredWords.length}
      </p>

      {filteredWords.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">No words found in this category.</p>
          </CardContent>
        </Card>
      ) : currentWord ? (
        <>
          {/* Current Word Display */}
          <Card className="mb-6">
            <CardContent className="p-8 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Volume2 className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Say this word:</span>
              </div>
              <p className="text-4xl font-bold text-primary mb-2">{currentWord.dutch}</p>
              <p className="text-lg text-muted-foreground">{currentWord.english}</p>
            </CardContent>
          </Card>

          {/* Audio Recorder */}
          <Card className="mb-6">
            <CardContent className="p-6">
              {isScoring ? (
                <div className="flex flex-col items-center gap-4 py-4">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
                  <p className="text-muted-foreground">Listening and scoring...</p>
                </div>
              ) : (
                <AudioRecorder onRecordingComplete={handleRecordingComplete} />
              )}
            </CardContent>
          </Card>

          {/* Score Result */}
          {scoreResult && (
            <Card className={cn('mb-6 border-2', feedbackColors[scoreResult.feedback])}>
              <CardContent className="p-6">
                {scoreResult.errorMessage ? (
                  <div className="flex items-center gap-3">
                    <AlertCircle className="h-6 w-6 flex-shrink-0" />
                    <p>{scoreResult.errorMessage}</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-lg font-semibold capitalize">{scoreResult.feedback}</span>
                      <span className="text-3xl font-bold">{scoreResult.score}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
                      <div
                        className={cn('h-3 rounded-full transition-all', feedbackBgColors[scoreResult.feedback])}
                        style={{ width: `${scoreResult.score}%` }}
                      />
                    </div>
                    <p className="mb-2">{getFeedbackMessage(scoreResult.feedback)}</p>
                    {scoreResult.transcription && (
                      <p className="text-sm text-muted-foreground">
                        Heard: &quot;{scoreResult.transcription}&quot;
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Next Word Button */}
          <div className="flex justify-center mb-8">
            <Button onClick={handleNextWord} size="lg">
              Next Word
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </div>

          {/* History Section */}
          <div>
            <h2 className="text-lg font-semibold mb-4">Recent Attempts</h2>
            {history.length === 0 ? (
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-muted-foreground">No attempts yet for this word.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {history.map((attempt) => (
                  <Card key={attempt.id}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'w-3 h-3 rounded-full',
                            feedbackBgColors[attempt.feedback as FeedbackLevel]
                          )}
                        />
                        <span className="capitalize font-medium">{attempt.feedback}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-bold">{attempt.score}%</span>
                        <span className="text-sm text-muted-foreground">
                          {formatDate(attempt.createdAt)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
