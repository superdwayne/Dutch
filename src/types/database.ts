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

/**
 * Audio recording types
 */
export type RecordingType = 'pronunciation' | 'external';

/**
 * Audio recording entry for pronunciation practice or external audio
 */
export interface Recording {
  id: number;
  file_path: string;
  duration_ms: number;
  type: RecordingType; // 'pronunciation' for word practice, 'external' for uploaded files
  word_id: number | null; // Only set for pronunciation recordings
  title: string | null; // Optional title for external audio
  description: string | null; // Optional description for external audio
  original_filename: string | null; // Original filename from upload
  created_at: string; // ISO datetime string
}

export type NewRecording = Omit<Recording, 'id' | 'created_at'>;

/**
 * A timestamped segment of a transcript
 */
export interface TranscriptSegment {
  text: string;
  startTimeMs: number;
  endTimeMs: number;
  confidence: number;
}

/**
 * Transcript of an audio recording
 */
export interface Transcript {
  id: number;
  recording_id: number;
  full_text: string;
  segments_json: string; // JSON array of TranscriptSegment
  language: string; // e.g., 'nl' for Dutch
  created_at: string; // ISO datetime string
}

export type NewTranscript = Omit<Transcript, 'id' | 'created_at'>;

/**
 * Pronunciation score for a word
 */
export interface PronunciationScore {
  id: number;
  recording_id: number;
  word_id: number;
  score: number; // 0-100 accuracy score
  feedback_json: string; // JSON string with detailed feedback
  created_at: string; // ISO datetime string
}

export type NewPronunciationScore = Omit<PronunciationScore, 'id' | 'created_at'>;
