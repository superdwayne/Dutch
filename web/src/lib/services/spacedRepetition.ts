import { db, type Progress, type Word } from '../db';
import { getProgress } from './database';

/**
 * SM-2 Spaced Repetition Algorithm Service
 *
 * Quality scale: 0-5
 * - 0-2: Incorrect response (needs more review)
 * - 3-5: Correct response with varying ease
 *   - 3: Correct but difficult
 *   - 4: Correct with some hesitation
 *   - 5: Perfect recall
 */

export interface ProgressUpdate {
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
  lastReviewDate: string;
}

export interface CurrentProgress {
  easeFactor: number;
  interval: number;
  repetitions: number;
}

// Default values for new words
const DEFAULT_EASE_FACTOR = 2.5;
const MIN_EASE_FACTOR = 1.3;

/**
 * Calculate the next review parameters using the SM-2 algorithm
 *
 * @param quality - Response quality (0-5)
 * @param currentProgress - Current progress state (or undefined for new words)
 * @returns Updated progress parameters
 */
export function calculateNextReview(
  quality: number,
  currentProgress?: CurrentProgress | null
): ProgressUpdate {
  // Clamp quality to valid range
  quality = Math.max(0, Math.min(5, Math.round(quality)));

  // Initialize defaults for new words
  const easeFactor = currentProgress?.easeFactor ?? DEFAULT_EASE_FACTOR;
  const interval = currentProgress?.interval ?? 0;
  const repetitions = currentProgress?.repetitions ?? 0;

  let newEaseFactor: number;
  let newInterval: number;
  let newRepetitions: number;

  if (quality < 3) {
    // Incorrect response - reset repetitions, start over
    newRepetitions = 0;
    newInterval = 1;
    newEaseFactor = easeFactor; // Keep same ease factor
  } else {
    // Correct response - advance in the algorithm
    newRepetitions = repetitions + 1;

    // Calculate new interval based on repetition number
    if (newRepetitions === 1) {
      newInterval = 1;
    } else if (newRepetitions === 2) {
      newInterval = 6;
    } else {
      newInterval = Math.round(interval * easeFactor);
    }

    // Calculate new ease factor using SM-2 formula
    // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    newEaseFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

    // Ensure ease factor doesn't go below minimum
    newEaseFactor = Math.max(MIN_EASE_FACTOR, newEaseFactor);
  }

  // Calculate next review date
  const now = new Date();
  const nextReviewDate = new Date(now);
  nextReviewDate.setDate(nextReviewDate.getDate() + newInterval);

  return {
    easeFactor: newEaseFactor,
    interval: newInterval,
    repetitions: newRepetitions,
    nextReviewDate: nextReviewDate.toISOString(),
    lastReviewDate: now.toISOString(),
  };
}

/**
 * Get words that are due for review (nextReviewDate <= today)
 *
 * @returns Array of words due for review
 */
export async function getWordsDueForReview(): Promise<Word[]> {
  const today = new Date();
  today.setHours(23, 59, 59, 999); // End of today
  const todayStr = today.toISOString();

  // Get all progress records where nextReviewDate is today or earlier
  const dueProgress = await db.progress
    .filter((p: Progress) => p.nextReviewDate <= todayStr)
    .toArray();

  // Get the corresponding words
  const wordIds = dueProgress.map((p: Progress) => p.wordId);
  const words = await Promise.all(
    wordIds.map((id: string) => db.words.get(id))
  );

  // Filter out any undefined values (in case word was deleted)
  return words.filter((w): w is Word => w !== undefined);
}

/**
 * Get new words that haven't been learned yet (no progress record)
 *
 * @param limit - Maximum number of words to return
 * @returns Array of new words to learn
 */
export async function getNewWordsToLearn(limit: number): Promise<Word[]> {
  // Get all word IDs that have progress records
  const progressRecords = await db.progress.toArray();
  const learnedWordIds = new Set(progressRecords.map((p: Progress) => p.wordId));

  // Get words that don't have progress records
  const allWords = await db.words.toArray();
  const newWords = allWords.filter((w: Word) => !learnedWordIds.has(w.id));

  // Return up to the limit
  return newWords.slice(0, limit);
}

/**
 * Get a combined session of due reviews and new words
 *
 * @param maxTotal - Maximum total words to return
 * @param maxNew - Maximum new words to include
 * @returns Array of words for learning session
 */
export async function getLearningSession(
  maxTotal: number = 20,
  maxNew: number = 5
): Promise<Word[]> {
  // Get words due for review first (priority)
  const dueWords = await getWordsDueForReview();

  // Calculate how many new words we can add
  const slotsForNew = Math.min(maxNew, maxTotal - dueWords.length);
  const newWords = slotsForNew > 0 ? await getNewWordsToLearn(slotsForNew) : [];

  // Combine: due words first, then new words
  const session = [...dueWords.slice(0, maxTotal), ...newWords];

  return session.slice(0, maxTotal);
}
