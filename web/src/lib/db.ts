import Dexie, { type EntityTable } from 'dexie';

// Type definitions for database tables

export interface Word {
  id: string;
  dutch: string;
  english: string;
  category: string;
  isCustom: boolean;
  createdAt: string;
}

export interface Progress {
  id: string;
  wordId: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewDate: string;
}

export interface ReviewHistory {
  id: string;
  wordId: string;
  correct: boolean;
  responseTimeMs: number;
  reviewedAt: string;
}

export interface Recording {
  id: string;
  wordId?: string;
  filePath: string;
  audioBlob?: Blob;
  durationMs: number;
  type: 'pronunciation' | 'upload';
  title: string;
  description?: string;
  createdAt: string;
}

export interface Transcript {
  id: string;
  recordingId: string;
  fullText: string;
  segmentsJson: string;
  createdAt: string;
}

export interface PronunciationScore {
  id: string;
  wordId: string;
  score: number;
  feedback: 'excellent' | 'good' | 'fair' | 'poor';
  recordingPath?: string;
  createdAt: string;
}

export interface QuizHistory {
  id: string;
  score: number;
  totalQuestions: number;
  mode: 'multiple-choice' | 'type-answer';
  completedAt: string;
}

export interface Settings {
  id: string;
  defaultQuizLength: number;
  dailyReminderEnabled: boolean;
  theme: 'light' | 'dark';
}

export interface DiaryClass {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
}

export interface DiaryEntry {
  id: string;
  classId: string;
  title: string;
  content: string;
  wordsLearned?: string[]; // Array of word IDs learned in this session
  summary?: string; // AI-generated summary
  date: string; // Date of the class/learning session
  createdAt: string;
  updatedAt: string;
}

export interface LearningJourney {
  id: string;
  weekStart: string;
  weekEnd: string;
  summary: string; // AI-generated weekly summary
  highlights: string[];
  totalEntriesCount: number;
  totalWordsLearned: number;
  createdAt: string;
}

// Database class with typed tables
class DutchLearningDB extends Dexie {
  words!: EntityTable<Word, 'id'>;
  progress!: EntityTable<Progress, 'id'>;
  reviewHistory!: EntityTable<ReviewHistory, 'id'>;
  recordings!: EntityTable<Recording, 'id'>;
  transcripts!: EntityTable<Transcript, 'id'>;
  pronunciationScores!: EntityTable<PronunciationScore, 'id'>;
  quizHistory!: EntityTable<QuizHistory, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  diaryClasses!: EntityTable<DiaryClass, 'id'>;
  diaryEntries!: EntityTable<DiaryEntry, 'id'>;
  learningJourneys!: EntityTable<LearningJourney, 'id'>;

  constructor() {
    super('DutchLearningDB');

    this.version(1).stores({
      words: 'id, dutch, english, category, isCustom, createdAt',
      progress: 'id, wordId, nextReviewDate, lastReviewDate',
      reviewHistory: 'id, wordId, reviewedAt',
      recordings: 'id, wordId, type, createdAt',
      transcripts: 'id, recordingId, createdAt',
      pronunciationScores: 'id, wordId, createdAt',
      quizHistory: 'id, mode, completedAt',
      settings: 'id'
    });

    // Version 2 adds diary functionality
    this.version(2).stores({
      words: 'id, dutch, english, category, isCustom, createdAt',
      progress: 'id, wordId, nextReviewDate, lastReviewDate',
      reviewHistory: 'id, wordId, reviewedAt',
      recordings: 'id, wordId, type, createdAt',
      transcripts: 'id, recordingId, createdAt',
      pronunciationScores: 'id, wordId, createdAt',
      quizHistory: 'id, mode, completedAt',
      settings: 'id',
      diaryClasses: 'id, name, createdAt',
      diaryEntries: 'id, classId, date, createdAt, updatedAt',
      learningJourneys: 'id, weekStart, weekEnd, createdAt'
    });
  }
}

// Export typed database instance
export const db = new DutchLearningDB();
