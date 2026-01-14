// Database types for the Dutch vocabulary app

export interface Word {
  id: number;
  dutch: string;
  english: string;
  category: string;
  is_custom: boolean;
  created_at: string;
}

export type NewWord = Omit<Word, 'id' | 'created_at'>;

export type WordCategory =
  | 'Common Words'
  | 'Food & Drink'
  | 'Travel'
  | 'Numbers'
  | 'Greetings & Phrases'
  | 'Custom'
  | 'From Audio';

/**
 * Progress tracking for spaced repetition (SM-2 algorithm)
 */
export interface Progress {
  id: number;
  word_id: number;
  ease_factor: number; // Default 2.5, adjusted based on performance
  interval: number; // Days until next review
  next_review_date: string; // ISO date string
  repetitions: number; // Consecutive correct answers
  last_reviewed: string | null; // ISO datetime string
}

export type NewProgress = Omit<Progress, 'id'>;

/**
 * Individual review history entry for statistics
 */
export interface ReviewHistory {
  id: number;
  word_id: number;
  correct: boolean;
  response_time_ms: number;
  reviewed_at: string; // ISO datetime string
}

export type NewReviewHistory = Omit<ReviewHistory, 'id'>;
