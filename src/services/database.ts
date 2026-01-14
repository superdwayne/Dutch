import * as SQLite from 'expo-sqlite';
import type {
  Word,
  NewWord,
  Progress,
  NewProgress,
  ReviewHistory,
  NewReviewHistory,
  Recording,
  NewRecording,
  Transcript,
  NewTranscript,
  PronunciationScore,
  NewPronunciationScore,
  RecordingType,
} from '../types/database';
import { allSeedVocabulary } from '../data/seedVocabulary';
import {
  calculateSM2,
  convertResponseToQuality,
  createInitialProgress,
  SM2_DEFAULTS,
} from './spacedRepetition';

const DATABASE_NAME = 'dutch_vocabulary.db';

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Get or create the database instance
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) {
    return db;
  }
  db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  return db;
}

/**
 * Initialize the database and create tables
 */
export async function initializeDatabase(): Promise<void> {
  const database = await getDatabase();

  // Create words table
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dutch TEXT NOT NULL,
      english TEXT NOT NULL,
      category TEXT NOT NULL,
      is_custom INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Create index on category for faster filtering
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_words_category ON words(category);
  `);

  // Create index on dutch for duplicate checking
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_words_dutch ON words(dutch);
  `);

  // Create progress table for spaced repetition tracking
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word_id INTEGER NOT NULL UNIQUE,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      interval INTEGER NOT NULL DEFAULT 1,
      next_review_date TEXT NOT NULL,
      repetitions INTEGER NOT NULL DEFAULT 0,
      last_reviewed TEXT,
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
    );
  `);

  // Create index on word_id for progress lookups
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_progress_word_id ON progress(word_id);
  `);

  // Create index on next_review_date for getting words due for review
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_progress_next_review ON progress(next_review_date);
  `);

  // Create review_history table for tracking individual reviews
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS review_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word_id INTEGER NOT NULL,
      correct INTEGER NOT NULL,
      response_time_ms INTEGER NOT NULL,
      reviewed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
    );
  `);

  // Create index on word_id for review history lookups
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_review_history_word_id ON review_history(word_id);
  `);

  // Create index on reviewed_at for time-based statistics
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_review_history_reviewed_at ON review_history(reviewed_at);
  `);

  // Create recordings table for audio recordings (pronunciation practice and external uploads)
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS recordings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_path TEXT NOT NULL,
      duration_ms INTEGER NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('pronunciation', 'external')),
      word_id INTEGER,
      title TEXT,
      description TEXT,
      original_filename TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE SET NULL
    );
  `);

  // Add new columns to existing recordings table if they don't exist (migration for existing databases)
  try {
    await database.execAsync(`ALTER TABLE recordings ADD COLUMN title TEXT`);
  } catch {
    // Column already exists, ignore
  }
  try {
    await database.execAsync(`ALTER TABLE recordings ADD COLUMN description TEXT`);
  } catch {
    // Column already exists, ignore
  }
  try {
    await database.execAsync(`ALTER TABLE recordings ADD COLUMN original_filename TEXT`);
  } catch {
    // Column already exists, ignore
  }

  // Create index on type for filtering by recording type
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_recordings_type ON recordings(type);
  `);

  // Create index on word_id for pronunciation recordings lookup
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_recordings_word_id ON recordings(word_id);
  `);

  // Create transcripts table for storing transcribed text from recordings
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS transcripts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recording_id INTEGER NOT NULL UNIQUE,
      full_text TEXT NOT NULL,
      segments_json TEXT NOT NULL DEFAULT '[]',
      language TEXT NOT NULL DEFAULT 'nl',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (recording_id) REFERENCES recordings(id) ON DELETE CASCADE
    );
  `);

  // Add segments_json column if it doesn't exist (migration for existing databases)
  try {
    await database.execAsync(`ALTER TABLE transcripts ADD COLUMN segments_json TEXT NOT NULL DEFAULT '[]'`);
  } catch {
    // Column already exists, ignore
  }

  // Create index on recording_id for transcript lookups
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_transcripts_recording_id ON transcripts(recording_id);
  `);

  // Create pronunciation_scores table for AI pronunciation feedback
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS pronunciation_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recording_id INTEGER NOT NULL,
      word_id INTEGER NOT NULL,
      score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
      feedback_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (recording_id) REFERENCES recordings(id) ON DELETE CASCADE,
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
    );
  `);

  // Create index on word_id for pronunciation score lookups by word
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_pronunciation_scores_word_id ON pronunciation_scores(word_id);
  `);

  // Create index on recording_id for pronunciation score lookups by recording
  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_pronunciation_scores_recording_id ON pronunciation_scores(recording_id);
  `);
}

/**
 * Insert a new word into the database
 */
export async function insertWord(word: NewWord): Promise<number> {
  const database = await getDatabase();
  const result = await database.runAsync(
    'INSERT INTO words (dutch, english, category, is_custom) VALUES (?, ?, ?, ?)',
    [word.dutch, word.english, word.category, word.is_custom ? 1 : 0]
  );
  return result.lastInsertRowId;
}

/**
 * Insert multiple words into the database
 */
export async function insertWords(words: NewWord[]): Promise<void> {
  const database = await getDatabase();

  for (const word of words) {
    await database.runAsync(
      'INSERT INTO words (dutch, english, category, is_custom) VALUES (?, ?, ?, ?)',
      [word.dutch, word.english, word.category, word.is_custom ? 1 : 0]
    );
  }
}

/**
 * Get all words, optionally filtered by category
 */
export async function getWords(category?: string): Promise<Word[]> {
  const database = await getDatabase();

  if (category) {
    const rows = await database.getAllAsync<Word>(
      'SELECT id, dutch, english, category, is_custom, created_at FROM words WHERE category = ? ORDER BY dutch',
      [category]
    );
    return rows.map(row => ({ ...row, is_custom: Boolean(row.is_custom) }));
  }

  const rows = await database.getAllAsync<Word>(
    'SELECT id, dutch, english, category, is_custom, created_at FROM words ORDER BY dutch'
  );
  return rows.map(row => ({ ...row, is_custom: Boolean(row.is_custom) }));
}

/**
 * Get a single word by ID
 */
export async function getWordById(id: number): Promise<Word | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<Word>(
    'SELECT id, dutch, english, category, is_custom, created_at FROM words WHERE id = ?',
    [id]
  );
  if (row) {
    return { ...row, is_custom: Boolean(row.is_custom) };
  }
  return null;
}

/**
 * Check if a Dutch word already exists in the database
 */
export async function wordExists(dutch: string): Promise<boolean> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM words WHERE dutch = ?',
    [dutch]
  );
  return row ? row.count > 0 : false;
}

/**
 * Update an existing word
 */
export async function updateWord(id: number, word: Partial<NewWord>): Promise<void> {
  const database = await getDatabase();
  const fields: string[] = [];
  const values: (string | number)[] = [];

  if (word.dutch !== undefined) {
    fields.push('dutch = ?');
    values.push(word.dutch);
  }
  if (word.english !== undefined) {
    fields.push('english = ?');
    values.push(word.english);
  }
  if (word.category !== undefined) {
    fields.push('category = ?');
    values.push(word.category);
  }
  if (word.is_custom !== undefined) {
    fields.push('is_custom = ?');
    values.push(word.is_custom ? 1 : 0);
  }

  if (fields.length > 0) {
    values.push(id);
    await database.runAsync(
      `UPDATE words SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  }
}

/**
 * Delete a word by ID
 */
export async function deleteWord(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM words WHERE id = ?', [id]);
}

/**
 * Get all unique categories
 */
export async function getCategories(): Promise<string[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ category: string }>(
    'SELECT DISTINCT category FROM words ORDER BY category'
  );
  return rows.map(row => row.category);
}

/**
 * Get word count, optionally filtered by category
 */
export async function getWordCount(category?: string): Promise<number> {
  const database = await getDatabase();

  if (category) {
    const row = await database.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM words WHERE category = ?',
      [category]
    );
    return row?.count ?? 0;
  }

  const row = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM words'
  );
  return row?.count ?? 0;
}

/**
 * Seed the database with preset vocabulary on first launch.
 * Only seeds if no preset (non-custom) words exist.
 */
export async function seedVocabularyIfNeeded(): Promise<boolean> {
  const database = await getDatabase();

  // Check if we already have preset words (non-custom words)
  const row = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM words WHERE is_custom = 0'
  );

  const presetCount = row?.count ?? 0;

  // Only seed if no preset words exist
  if (presetCount === 0) {
    await insertWords(allSeedVocabulary);
    return true; // Seeding was performed
  }

  return false; // No seeding needed
}

/**
 * Initialize database and seed vocabulary on first launch.
 * This is the main entry point for app startup.
 */
export async function initializeDatabaseAndSeed(): Promise<{ seeded: boolean }> {
  await initializeDatabase();
  const seeded = await seedVocabularyIfNeeded();
  return { seeded };
}

/**
 * Get count of words due for review today
 */
export async function getWordsDueForReviewCount(): Promise<number> {
  const database = await getDatabase();
  const today = new Date().toISOString().split('T')[0];

  // Words that have never been reviewed (no progress entry) are always due
  const neverReviewedRow = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM words w
     WHERE NOT EXISTS (SELECT 1 FROM progress p WHERE p.word_id = w.id)`
  );
  const neverReviewed = neverReviewedRow?.count ?? 0;

  // Words that are due based on next_review_date
  const dueRow = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM progress
     WHERE next_review_date <= ?`,
    [today]
  );
  const dueForReview = dueRow?.count ?? 0;

  return neverReviewed + dueForReview;
}

/**
 * Get words for a learning session.
 * Prioritizes words due for review, then adds random words.
 * @param limit Maximum number of words to return
 */
export async function getWordsForLearningSession(limit: number = 20): Promise<Word[]> {
  const database = await getDatabase();
  const today = new Date().toISOString().split('T')[0];

  // Get words due for review (have progress entry and are due)
  const dueWords = await database.getAllAsync<Word>(
    `SELECT w.id, w.dutch, w.english, w.category, w.is_custom, w.created_at
     FROM words w
     INNER JOIN progress p ON w.id = p.word_id
     WHERE p.next_review_date <= ?
     ORDER BY p.next_review_date ASC
     LIMIT ?`,
    [today, limit]
  );

  const dueWithBool = dueWords.map(row => ({ ...row, is_custom: Boolean(row.is_custom) }));

  // If we have enough due words, return them
  if (dueWithBool.length >= limit) {
    return dueWithBool.slice(0, limit);
  }

  // Get word IDs already selected
  const selectedIds = new Set(dueWithBool.map(w => w.id));
  const remainingCount = limit - dueWithBool.length;

  // Get words that have never been reviewed (no progress entry)
  const neverReviewedWords = await database.getAllAsync<Word>(
    `SELECT w.id, w.dutch, w.english, w.category, w.is_custom, w.created_at
     FROM words w
     WHERE NOT EXISTS (SELECT 1 FROM progress p WHERE p.word_id = w.id)
     ORDER BY RANDOM()
     LIMIT ?`,
    [remainingCount]
  );

  const neverReviewedWithBool = neverReviewedWords.map(row => ({ ...row, is_custom: Boolean(row.is_custom) }));

  // Add never-reviewed words
  for (const word of neverReviewedWithBool) {
    if (!selectedIds.has(word.id)) {
      dueWithBool.push(word);
      selectedIds.add(word.id);
    }
  }

  // If still need more words, get random words not yet selected
  if (dueWithBool.length < limit) {
    const stillNeeded = limit - dueWithBool.length;
    const excludeIds = Array.from(selectedIds);
    const placeholders = excludeIds.map(() => '?').join(',');

    const randomWords = await database.getAllAsync<Word>(
      `SELECT id, dutch, english, category, is_custom, created_at
       FROM words
       WHERE id NOT IN (${placeholders || '-1'})
       ORDER BY RANDOM()
       LIMIT ?`,
      [...excludeIds, stillNeeded]
    );

    const randomWithBool = randomWords.map(row => ({ ...row, is_custom: Boolean(row.is_custom) }));
    dueWithBool.push(...randomWithBool);
  }

  return dueWithBool;
}

/**
 * Record a review in the review_history table
 */
export async function recordReview(
  wordId: number,
  correct: boolean,
  responseTimeMs: number
): Promise<number> {
  const database = await getDatabase();
  const result = await database.runAsync(
    'INSERT INTO review_history (word_id, correct, response_time_ms) VALUES (?, ?, ?)',
    [wordId, correct ? 1 : 0, responseTimeMs]
  );
  return result.lastInsertRowId;
}

/**
 * Calculate the current daily streak (consecutive days with reviews)
 */
export async function getDailyStreak(): Promise<number> {
  const database = await getDatabase();

  // Get distinct review dates in descending order
  const rows = await database.getAllAsync<{ review_date: string }>(
    `SELECT DISTINCT date(reviewed_at) as review_date
     FROM review_history
     ORDER BY review_date DESC`
  );

  if (rows.length === 0) {
    return 0;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let currentDate = new Date(today);

  for (const row of rows) {
    const reviewDate = new Date(row.review_date);
    reviewDate.setHours(0, 0, 0, 0);

    // Check if the review date matches the current expected date
    if (reviewDate.getTime() === currentDate.getTime()) {
      streak++;
      // Move to previous day
      currentDate.setDate(currentDate.getDate() - 1);
    } else if (reviewDate.getTime() < currentDate.getTime()) {
      // If there's a gap, streak is broken
      // But if we haven't counted today yet and it's yesterday, continue from there
      if (streak === 0) {
        // Check if the most recent review was yesterday
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        if (reviewDate.getTime() === yesterday.getTime()) {
          streak++;
          currentDate = new Date(reviewDate);
          currentDate.setDate(currentDate.getDate() - 1);
        } else {
          // Last review was more than a day ago, streak is 0
          break;
        }
      } else {
        // Gap in the streak, stop counting
        break;
      }
    }
  }

  return streak;
}

/**
 * Get progress entry for a word
 */
export async function getProgress(wordId: number): Promise<Progress | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<Progress>(
    `SELECT id, word_id, ease_factor, interval, next_review_date, repetitions, last_reviewed
     FROM progress WHERE word_id = ?`,
    [wordId]
  );
  return row || null;
}

/**
 * Create or update progress entry for a word using SM-2 algorithm
 * This is the main function called after a flashcard review
 */
export async function updateProgressWithSM2(
  wordId: number,
  correct: boolean,
  responseTimeMs: number
): Promise<void> {
  const database = await getDatabase();
  const now = new Date().toISOString();

  // Get existing progress or use defaults
  const existingProgress = await getProgress(wordId);

  // Convert user response to SM-2 quality rating (0-5)
  const quality = convertResponseToQuality(correct, responseTimeMs);

  // Calculate new SM-2 parameters
  const sm2Result = calculateSM2({
    quality,
    currentEaseFactor: existingProgress?.ease_factor ?? SM2_DEFAULTS.EASE_FACTOR,
    currentInterval: existingProgress?.interval ?? SM2_DEFAULTS.INTERVAL,
    currentRepetitions: existingProgress?.repetitions ?? SM2_DEFAULTS.REPETITIONS,
  });

  if (existingProgress) {
    // Update existing progress entry
    await database.runAsync(
      `UPDATE progress SET
        ease_factor = ?,
        interval = ?,
        next_review_date = ?,
        repetitions = ?,
        last_reviewed = ?
       WHERE word_id = ?`,
      [
        sm2Result.easeFactor,
        sm2Result.interval,
        sm2Result.nextReviewDate,
        sm2Result.repetitions,
        now,
        wordId,
      ]
    );
  } else {
    // Create new progress entry
    await database.runAsync(
      `INSERT INTO progress (word_id, ease_factor, interval, next_review_date, repetitions, last_reviewed)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        wordId,
        sm2Result.easeFactor,
        sm2Result.interval,
        sm2Result.nextReviewDate,
        sm2Result.repetitions,
        now,
      ]
    );
  }
}

/**
 * Record a review and update spaced repetition data
 * This combines recordReview and updateProgressWithSM2 into one transaction
 */
export async function recordReviewWithSM2(
  wordId: number,
  correct: boolean,
  responseTimeMs: number
): Promise<number> {
  // Record the review in history
  const reviewId = await recordReview(wordId, correct, responseTimeMs);

  // Update progress using SM-2 algorithm
  await updateProgressWithSM2(wordId, correct, responseTimeMs);

  return reviewId;
}

/**
 * Get distractor words for multiple choice quiz
 * Prioritizes words from the same category, then fills with random words
 * @param excludeWordId The word ID to exclude (the correct answer)
 * @param category The category to prefer for distractors
 * @param count Number of distractors to return (default 3)
 */
export async function getDistractorWords(
  excludeWordId: number,
  category: string,
  count: number = 3
): Promise<Word[]> {
  const database = await getDatabase();

  // First, try to get distractors from the same category
  const sameCategoryWords = await database.getAllAsync<Word>(
    `SELECT id, dutch, english, category, is_custom, created_at
     FROM words
     WHERE id != ? AND category = ?
     ORDER BY RANDOM()
     LIMIT ?`,
    [excludeWordId, category, count]
  );

  const distractors = sameCategoryWords.map(row => ({
    ...row,
    is_custom: Boolean(row.is_custom),
  }));

  // If we don't have enough from the same category, fill with random words
  if (distractors.length < count) {
    const remaining = count - distractors.length;
    const excludeIds = [excludeWordId, ...distractors.map(w => w.id)];
    const placeholders = excludeIds.map(() => '?').join(',');

    const randomWords = await database.getAllAsync<Word>(
      `SELECT id, dutch, english, category, is_custom, created_at
       FROM words
       WHERE id NOT IN (${placeholders})
       ORDER BY RANDOM()
       LIMIT ?`,
      [...excludeIds, remaining]
    );

    const randomWithBool = randomWords.map(row => ({
      ...row,
      is_custom: Boolean(row.is_custom),
    }));

    distractors.push(...randomWithBool);
  }

  return distractors;
}

/**
 * Get count of words learned (reviewed at least once with at least one correct answer)
 */
export async function getWordsLearnedCount(): Promise<number> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(DISTINCT word_id) as count
     FROM review_history
     WHERE correct = 1`
  );
  return row?.count ?? 0;
}

/**
 * Get overall accuracy percentage across all reviews
 */
export async function getOverallAccuracy(): Promise<number> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ total: number; correct: number }>(
    `SELECT COUNT(*) as total, SUM(correct) as correct FROM review_history`
  );

  if (!row || row.total === 0) {
    return 0;
  }

  return Math.round((row.correct / row.total) * 100);
}

/**
 * Category accuracy data
 */
export interface CategoryAccuracy {
  category: string;
  accuracy: number;
  totalReviews: number;
  correctReviews: number;
}

/**
 * Get accuracy breakdown by category
 * Returns categories sorted by accuracy (lowest first - weak areas)
 */
export async function getAccuracyByCategory(): Promise<CategoryAccuracy[]> {
  const database = await getDatabase();

  const rows = await database.getAllAsync<{
    category: string;
    total: number;
    correct: number;
  }>(
    `SELECT w.category, COUNT(rh.id) as total, SUM(rh.correct) as correct
     FROM words w
     INNER JOIN review_history rh ON w.id = rh.word_id
     GROUP BY w.category
     ORDER BY (CAST(SUM(rh.correct) AS REAL) / COUNT(rh.id)) ASC`
  );

  return rows.map(row => ({
    category: row.category,
    accuracy: row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0,
    totalReviews: row.total,
    correctReviews: row.correct ?? 0,
  }));
}

/**
 * Time statistics data
 */
export interface TimeStats {
  totalTimeMs: number;
  averageSessionDurationMs: number;
  wordsReviewedToday: number;
  wordsReviewedThisWeek: number;
  wordsReviewedThisMonth: number;
}

/**
 * Daily review count for chart data
 */
export interface DailyReviewCount {
  date: string;
  count: number;
}

/**
 * Get total time spent in the app (sum of response times from review_history)
 */
export async function getTotalTimeSpent(): Promise<number> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ total: number }>(
    `SELECT SUM(response_time_ms) as total FROM review_history`
  );
  return row?.total ?? 0;
}

/**
 * Get average session duration (estimated by grouping reviews within 30-minute windows)
 * A "session" is defined as reviews within 30 minutes of each other
 */
export async function getAverageSessionDuration(): Promise<number> {
  const database = await getDatabase();

  // Get all reviews ordered by time
  const reviews = await database.getAllAsync<{ reviewed_at: string; response_time_ms: number }>(
    `SELECT reviewed_at, response_time_ms FROM review_history ORDER BY reviewed_at`
  );

  if (reviews.length === 0) {
    return 0;
  }

  // Group reviews into sessions (30-minute gap defines new session)
  const SESSION_GAP_MS = 30 * 60 * 1000; // 30 minutes
  const sessions: number[] = [];
  let currentSessionDuration = 0;
  let lastReviewTime: Date | null = null;

  for (const review of reviews) {
    const reviewTime = new Date(review.reviewed_at);

    if (lastReviewTime === null) {
      // First review, start new session
      currentSessionDuration = review.response_time_ms;
    } else {
      const gap = reviewTime.getTime() - lastReviewTime.getTime();

      if (gap > SESSION_GAP_MS) {
        // Gap too large, save current session and start new one
        sessions.push(currentSessionDuration);
        currentSessionDuration = review.response_time_ms;
      } else {
        // Continue current session
        currentSessionDuration += review.response_time_ms + gap;
      }
    }

    lastReviewTime = reviewTime;
  }

  // Don't forget the last session
  if (currentSessionDuration > 0) {
    sessions.push(currentSessionDuration);
  }

  if (sessions.length === 0) {
    return 0;
  }

  // Calculate average session duration
  const totalDuration = sessions.reduce((acc, dur) => acc + dur, 0);
  return Math.round(totalDuration / sessions.length);
}

/**
 * Get words reviewed count for a specific time period
 * @param period 'today' | 'week' | 'month'
 */
export async function getWordsReviewedCount(period: 'today' | 'week' | 'month'): Promise<number> {
  const database = await getDatabase();
  const now = new Date();
  let startDate: string;

  switch (period) {
    case 'today':
      startDate = now.toISOString().split('T')[0];
      break;
    case 'week':
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      startDate = weekAgo.toISOString().split('T')[0];
      break;
    case 'month':
      const monthAgo = new Date(now);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      startDate = monthAgo.toISOString().split('T')[0];
      break;
  }

  const row = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM review_history
     WHERE date(reviewed_at) >= ?`,
    [startDate]
  );

  return row?.count ?? 0;
}

/**
 * Get all time-based statistics at once
 */
export async function getTimeStats(): Promise<TimeStats> {
  const [
    totalTimeMs,
    averageSessionDurationMs,
    wordsReviewedToday,
    wordsReviewedThisWeek,
    wordsReviewedThisMonth,
  ] = await Promise.all([
    getTotalTimeSpent(),
    getAverageSessionDuration(),
    getWordsReviewedCount('today'),
    getWordsReviewedCount('week'),
    getWordsReviewedCount('month'),
  ]);

  return {
    totalTimeMs,
    averageSessionDurationMs,
    wordsReviewedToday,
    wordsReviewedThisWeek,
    wordsReviewedThisMonth,
  };
}

/**
 * Word learning statistics
 */
export interface WordStats {
  timesReviewed: number;
  timesCorrect: number;
  accuracy: number;
  lastReviewed: string | null;
}

/**
 * Get learning statistics for a specific word
 */
export async function getWordStats(wordId: number): Promise<WordStats> {
  const database = await getDatabase();

  const row = await database.getFirstAsync<{
    total: number;
    correct: number;
    last_reviewed: string | null;
  }>(
    `SELECT
       COUNT(*) as total,
       SUM(correct) as correct,
       MAX(reviewed_at) as last_reviewed
     FROM review_history
     WHERE word_id = ?`,
    [wordId]
  );

  const timesReviewed = row?.total ?? 0;
  const timesCorrect = row?.correct ?? 0;
  const accuracy = timesReviewed > 0 ? Math.round((timesCorrect / timesReviewed) * 100) : 0;
  const lastReviewed = row?.last_reviewed ?? null;

  return {
    timesReviewed,
    timesCorrect,
    accuracy,
    lastReviewed,
  };
}

/**
 * Get review counts per day for the last 7 days (for line chart)
 */
export async function getReviewsPerDay(days: number = 7): Promise<DailyReviewCount[]> {
  const database = await getDatabase();
  const now = new Date();

  // Generate array of dates for the last N days
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    dates.push(date.toISOString().split('T')[0]);
  }

  // Get counts for these dates
  const startDate = dates[0];
  const rows = await database.getAllAsync<{ review_date: string; count: number }>(
    `SELECT date(reviewed_at) as review_date, COUNT(*) as count
     FROM review_history
     WHERE date(reviewed_at) >= ?
     GROUP BY date(reviewed_at)
     ORDER BY review_date`,
    [startDate]
  );

  // Create a map of date -> count
  const countMap = new Map<string, number>();
  for (const row of rows) {
    countMap.set(row.review_date, row.count);
  }

  // Return array with all dates (0 for days with no reviews)
  return dates.map(date => ({
    date,
    count: countMap.get(date) ?? 0,
  }));
}

/**
 * Reset all learning progress.
 * Deletes all entries from progress and review_history tables.
 * Keeps all words (both preset and custom).
 */
export async function resetAllProgress(): Promise<void> {
  const database = await getDatabase();

  // Delete all review history
  await database.runAsync('DELETE FROM review_history');

  // Delete all progress entries
  await database.runAsync('DELETE FROM progress');
}

/**
 * Insert a new audio recording
 * @param recording Recording data to insert
 * @returns The ID of the inserted recording
 */
export async function insertRecording(recording: NewRecording): Promise<number> {
  const database = await getDatabase();

  const result = await database.runAsync(
    `INSERT INTO recordings (file_path, duration_ms, type, word_id, title, description, original_filename)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      recording.file_path,
      recording.duration_ms,
      recording.type,
      recording.word_id,
      recording.title,
      recording.description,
      recording.original_filename,
    ]
  );

  return result.lastInsertRowId;
}

/**
 * Get recordings, optionally filtered by type
 * @param type Optional recording type filter ('pronunciation' | 'external')
 */
export async function getRecordings(type?: RecordingType): Promise<Recording[]> {
  const database = await getDatabase();

  if (type) {
    const rows = await database.getAllAsync<Recording>(
      `SELECT id, file_path, duration_ms, type, word_id, title, description, original_filename, created_at
       FROM recordings
       WHERE type = ?
       ORDER BY created_at DESC`,
      [type]
    );
    return rows;
  }

  const rows = await database.getAllAsync<Recording>(
    `SELECT id, file_path, duration_ms, type, word_id, title, description, original_filename, created_at
     FROM recordings
     ORDER BY created_at DESC`
  );
  return rows;
}

/**
 * Insert a pronunciation score
 * @param score Score data to insert
 * @returns The ID of the inserted score
 */
export async function insertPronunciationScore(score: NewPronunciationScore): Promise<number> {
  const database = await getDatabase();

  const result = await database.runAsync(
    `INSERT INTO pronunciation_scores (recording_id, word_id, score, feedback_json)
     VALUES (?, ?, ?, ?)`,
    [score.recording_id, score.word_id, score.score, score.feedback_json]
  );

  return result.lastInsertRowId;
}

/**
 * Get pronunciation scores for a word
 * @param wordId The word ID to get scores for
 * @returns Array of pronunciation scores for the word
 */
export async function getPronunciationScoresByWord(wordId: number): Promise<PronunciationScore[]> {
  const database = await getDatabase();

  const rows = await database.getAllAsync<PronunciationScore>(
    `SELECT id, recording_id, word_id, score, feedback_json, created_at
     FROM pronunciation_scores
     WHERE word_id = ?
     ORDER BY created_at DESC`,
    [wordId]
  );

  return rows;
}

/**
 * Get the latest pronunciation score for a word
 * @param wordId The word ID to get the score for
 * @returns The most recent pronunciation score, or null if none exists
 */
export async function getLatestPronunciationScore(wordId: number): Promise<PronunciationScore | null> {
  const database = await getDatabase();

  const row = await database.getFirstAsync<PronunciationScore>(
    `SELECT id, recording_id, word_id, score, feedback_json, created_at
     FROM pronunciation_scores
     WHERE word_id = ?
     ORDER BY created_at DESC
     LIMIT 1`,
    [wordId]
  );

  return row || null;
}

/**
 * Pronunciation history entry with recording data for playback
 */
export interface PronunciationHistoryEntry {
  id: number;
  recording_id: number;
  word_id: number;
  score: number;
  feedback_json: string;
  created_at: string;
  file_path: string;
  duration_ms: number;
}

/**
 * Get pronunciation history for a word with recording file paths
 * @param wordId The word ID to get history for
 * @returns Array of pronunciation attempts with scores and recording info
 */
export async function getPronunciationHistoryForWord(wordId: number): Promise<PronunciationHistoryEntry[]> {
  const database = await getDatabase();

  const rows = await database.getAllAsync<PronunciationHistoryEntry>(
    `SELECT
       ps.id, ps.recording_id, ps.word_id, ps.score, ps.feedback_json, ps.created_at,
       r.file_path, r.duration_ms
     FROM pronunciation_scores ps
     INNER JOIN recordings r ON ps.recording_id = r.id
     WHERE ps.word_id = ?
     ORDER BY ps.created_at DESC`,
    [wordId]
  );

  return rows;
}

/**
 * Get average pronunciation score for a word
 * @param wordId The word ID to get the average score for
 * @returns Average score (0-100) or null if no attempts
 */
export async function getAveragePronunciationScore(wordId: number): Promise<number | null> {
  const database = await getDatabase();

  const row = await database.getFirstAsync<{ avg_score: number | null }>(
    `SELECT AVG(score) as avg_score
     FROM pronunciation_scores
     WHERE word_id = ?`,
    [wordId]
  );

  if (row?.avg_score === null || row?.avg_score === undefined) {
    return null;
  }

  return Math.round(row.avg_score);
}

/**
 * Insert a new transcript for a recording
 * @param transcript Transcript data to insert
 * @returns The ID of the inserted transcript
 */
export async function insertTranscript(transcript: NewTranscript): Promise<number> {
  const database = await getDatabase();

  const result = await database.runAsync(
    `INSERT INTO transcripts (recording_id, full_text, segments_json, language)
     VALUES (?, ?, ?, ?)`,
    [transcript.recording_id, transcript.full_text, transcript.segments_json, transcript.language]
  );

  return result.lastInsertRowId;
}

/**
 * Get transcript for a recording
 * @param recordingId The recording ID to get the transcript for
 * @returns The transcript, or null if none exists
 */
export async function getTranscriptByRecordingId(recordingId: number): Promise<Transcript | null> {
  const database = await getDatabase();

  const row = await database.getFirstAsync<Transcript>(
    `SELECT id, recording_id, full_text, segments_json, language, created_at
     FROM transcripts
     WHERE recording_id = ?`,
    [recordingId]
  );

  return row || null;
}

/**
 * Update an existing transcript
 * @param transcriptId The transcript ID to update
 * @param fullText The new full text
 */
export async function updateTranscript(transcriptId: number, fullText: string): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE transcripts SET full_text = ? WHERE id = ?`,
    [fullText, transcriptId]
  );
}

/**
 * Delete a transcript by ID
 * @param transcriptId The transcript ID to delete
 */
export async function deleteTranscript(transcriptId: number): Promise<void> {
  const database = await getDatabase();

  await database.runAsync('DELETE FROM transcripts WHERE id = ?', [transcriptId]);
}

/**
 * Get a recording by ID
 * @param recordingId The recording ID to get
 * @returns The recording, or null if not found
 */
export async function getRecordingById(recordingId: number): Promise<Recording | null> {
  const database = await getDatabase();

  const row = await database.getFirstAsync<Recording>(
    `SELECT id, file_path, duration_ms, type, word_id, title, description, original_filename, created_at
     FROM recordings
     WHERE id = ?`,
    [recordingId]
  );

  return row || null;
}

/**
 * Delete a recording by ID
 * @param recordingId The recording ID to delete
 */
export async function deleteRecording(recordingId: number): Promise<void> {
  const database = await getDatabase();

  await database.runAsync('DELETE FROM recordings WHERE id = ?', [recordingId]);
}

/**
 * Recording with transcript status
 */
export interface RecordingWithTranscriptStatus extends Recording {
  hasTranscript: boolean;
  transcriptId: number | null;
}

/**
 * Get all Dutch words as a Set for fast lookup (used for transcript highlighting)
 * @returns Set of lowercase Dutch words from the user's word list
 */
export async function getAllDutchWordsSet(): Promise<Set<string>> {
  const database = await getDatabase();

  const rows = await database.getAllAsync<{ dutch: string }>(
    `SELECT dutch FROM words`
  );

  const wordSet = new Set<string>();
  for (const row of rows) {
    // Add lowercase version for case-insensitive matching
    wordSet.add(row.dutch.toLowerCase());
  }

  return wordSet;
}

/**
 * Get external recordings with transcript status
 * @returns Array of external recordings with their transcript status
 */
export async function getExternalRecordingsWithStatus(): Promise<RecordingWithTranscriptStatus[]> {
  const database = await getDatabase();

  const rows = await database.getAllAsync<RecordingWithTranscriptStatus & { transcript_id: number | null }>(
    `SELECT
       r.id, r.file_path, r.duration_ms, r.type, r.word_id, r.title, r.description, r.original_filename, r.created_at,
       CASE WHEN t.id IS NOT NULL THEN 1 ELSE 0 END as hasTranscript,
       t.id as transcript_id
     FROM recordings r
     LEFT JOIN transcripts t ON r.id = t.recording_id
     WHERE r.type = 'external'
     ORDER BY r.created_at DESC`
  );

  return rows.map(row => ({
    ...row,
    hasTranscript: Boolean(row.hasTranscript),
    transcriptId: row.transcript_id,
  }));
}

/**
 * Pronunciation statistics data
 */
export interface PronunciationStats {
  averageScore: number | null;
  wordsPracticedCount: number;
  improvementTrend: 'improving' | 'declining' | 'stable' | 'insufficient_data';
  recentAverageScore: number | null;
  olderAverageScore: number | null;
}

/**
 * Word needing pronunciation practice (low score)
 */
export interface WordNeedingPractice {
  wordId: number;
  dutch: string;
  english: string;
  averageScore: number;
  attemptCount: number;
}

/**
 * Get overall pronunciation statistics
 * @returns Pronunciation stats including average score, count, and improvement trend
 */
export async function getPronunciationStats(): Promise<PronunciationStats> {
  const database = await getDatabase();

  // Get overall average score and count of words practiced
  const overallRow = await database.getFirstAsync<{ avg_score: number | null; word_count: number }>(
    `SELECT AVG(ps.score) as avg_score, COUNT(DISTINCT ps.word_id) as word_count
     FROM pronunciation_scores ps`
  );

  const averageScore = overallRow?.avg_score !== null && overallRow?.avg_score !== undefined
    ? Math.round(overallRow.avg_score)
    : null;
  const wordsPracticedCount = overallRow?.word_count ?? 0;

  // Get recent scores (last 7 days) vs older scores for trend
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString();

  const recentRow = await database.getFirstAsync<{ avg_score: number | null; count: number }>(
    `SELECT AVG(score) as avg_score, COUNT(*) as count
     FROM pronunciation_scores
     WHERE created_at >= ?`,
    [sevenDaysAgoStr]
  );

  const olderRow = await database.getFirstAsync<{ avg_score: number | null; count: number }>(
    `SELECT AVG(score) as avg_score, COUNT(*) as count
     FROM pronunciation_scores
     WHERE created_at < ?`,
    [sevenDaysAgoStr]
  );

  const recentAverageScore = recentRow?.avg_score !== null && recentRow?.avg_score !== undefined
    ? Math.round(recentRow.avg_score)
    : null;
  const olderAverageScore = olderRow?.avg_score !== null && olderRow?.avg_score !== undefined
    ? Math.round(olderRow.avg_score)
    : null;

  // Determine improvement trend
  let improvementTrend: PronunciationStats['improvementTrend'] = 'insufficient_data';
  const recentCount = recentRow?.count ?? 0;
  const olderCount = olderRow?.count ?? 0;

  if (recentCount >= 3 && olderCount >= 3 && recentAverageScore !== null && olderAverageScore !== null) {
    const diff = recentAverageScore - olderAverageScore;
    if (diff >= 5) {
      improvementTrend = 'improving';
    } else if (diff <= -5) {
      improvementTrend = 'declining';
    } else {
      improvementTrend = 'stable';
    }
  }

  return {
    averageScore,
    wordsPracticedCount,
    improvementTrend,
    recentAverageScore,
    olderAverageScore,
  };
}

/**
 * Get words that need pronunciation practice (lowest average scores)
 * @param limit Maximum number of words to return (default 5)
 * @returns Array of words with low pronunciation scores
 */
export async function getWordsNeedingPronunciationPractice(limit: number = 5): Promise<WordNeedingPractice[]> {
  const database = await getDatabase();

  const rows = await database.getAllAsync<{
    word_id: number;
    dutch: string;
    english: string;
    avg_score: number;
    attempt_count: number;
  }>(
    `SELECT
       ps.word_id,
       w.dutch,
       w.english,
       AVG(ps.score) as avg_score,
       COUNT(ps.id) as attempt_count
     FROM pronunciation_scores ps
     INNER JOIN words w ON ps.word_id = w.id
     GROUP BY ps.word_id
     HAVING avg_score < 70
     ORDER BY avg_score ASC
     LIMIT ?`,
    [limit]
  );

  return rows.map(row => ({
    wordId: row.word_id,
    dutch: row.dutch,
    english: row.english,
    averageScore: Math.round(row.avg_score),
    attemptCount: row.attempt_count,
  }));
}
