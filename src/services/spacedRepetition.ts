/**
 * SM-2 Spaced Repetition Algorithm Implementation
 *
 * Based on the SuperMemo 2 algorithm by Piotr Wozniak
 * https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
 *
 * Quality rating scale (0-5):
 * 0 - Complete blackout, no memory
 * 1 - Incorrect response, but upon seeing correct answer, it felt familiar
 * 2 - Incorrect response, but it seemed easy to recall once shown
 * 3 - Correct response with serious difficulty
 * 4 - Correct response after hesitation
 * 5 - Perfect response
 *
 * For this app:
 * - "Know It" button = quality 4-5 (correct with good recall)
 * - "Still Learning" button = quality 1-2 (incorrect or poor recall)
 */

import type { Progress } from '../types/database';

export interface SM2Result {
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string;
}

export interface SM2Params {
  quality: number; // 0-5 scale
  currentEaseFactor: number;
  currentInterval: number;
  currentRepetitions: number;
}

/**
 * Default values for new words
 */
export const SM2_DEFAULTS = {
  EASE_FACTOR: 2.5,
  INTERVAL: 1,
  REPETITIONS: 0,
  MIN_EASE_FACTOR: 1.3,
};

/**
 * Calculate the next review parameters using SM-2 algorithm
 *
 * @param params Current learning parameters
 * @returns New parameters for next review
 */
export function calculateSM2(params: SM2Params): SM2Result {
  const { quality, currentEaseFactor, currentInterval, currentRepetitions } = params;

  let newEaseFactor = currentEaseFactor;
  let newInterval: number;
  let newRepetitions: number;

  // Calculate new ease factor using SM-2 formula
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  // where q is the quality of response (0-5)
  newEaseFactor = currentEaseFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  // Ease factor should not fall below minimum
  if (newEaseFactor < SM2_DEFAULTS.MIN_EASE_FACTOR) {
    newEaseFactor = SM2_DEFAULTS.MIN_EASE_FACTOR;
  }

  // If quality < 3, restart repetitions (incorrect response)
  if (quality < 3) {
    newRepetitions = 0;
    newInterval = 1; // Review again in 1 day
  } else {
    // Correct response - increase repetitions and calculate new interval
    newRepetitions = currentRepetitions + 1;

    if (newRepetitions === 1) {
      newInterval = 1; // First correct: review in 1 day
    } else if (newRepetitions === 2) {
      newInterval = 6; // Second correct: review in 6 days
    } else {
      // Subsequent correct: interval = previous interval * ease factor
      newInterval = Math.round(currentInterval * newEaseFactor);
    }
  }

  // Calculate next review date
  const nextReviewDate = calculateNextReviewDate(newInterval);

  return {
    easeFactor: Math.round(newEaseFactor * 100) / 100, // Round to 2 decimal places
    interval: newInterval,
    repetitions: newRepetitions,
    nextReviewDate,
  };
}

/**
 * Calculate the next review date based on interval (in days)
 */
export function calculateNextReviewDate(intervalDays: number): string {
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + intervalDays);
  return nextDate.toISOString().split('T')[0]; // Return as YYYY-MM-DD
}

/**
 * Convert "Know It" / "Still Learning" response to SM-2 quality rating
 *
 * - "Know It" (correct) = quality 4 (good recall with some hesitation)
 * - "Still Learning" (incorrect) = quality 2 (incorrect but seemed easy to recall)
 *
 * Could also factor in response time for more nuanced quality:
 * - Fast "Know It" = quality 5 (perfect)
 * - Slow "Know It" = quality 4 (correct with hesitation)
 * - Fast "Still Learning" = quality 2
 * - Slow "Still Learning" = quality 1
 */
export function convertResponseToQuality(
  correct: boolean,
  responseTimeMs?: number
): number {
  // Define thresholds for response time (in milliseconds)
  const FAST_RESPONSE_THRESHOLD = 3000; // 3 seconds

  if (correct) {
    // "Know It" - quality 4 or 5
    if (responseTimeMs !== undefined && responseTimeMs < FAST_RESPONSE_THRESHOLD) {
      return 5; // Perfect, fast response
    }
    return 4; // Good response with some hesitation
  } else {
    // "Still Learning" - quality 1 or 2
    if (responseTimeMs !== undefined && responseTimeMs < FAST_RESPONSE_THRESHOLD) {
      return 2; // Incorrect but quick recognition
    }
    return 1; // Incorrect with difficulty
  }
}

/**
 * Create initial progress entry for a new word
 */
export function createInitialProgress(wordId: number): Omit<Progress, 'id'> {
  const tomorrow = calculateNextReviewDate(SM2_DEFAULTS.INTERVAL);

  return {
    word_id: wordId,
    ease_factor: SM2_DEFAULTS.EASE_FACTOR,
    interval: SM2_DEFAULTS.INTERVAL,
    next_review_date: tomorrow,
    repetitions: SM2_DEFAULTS.REPETITIONS,
    last_reviewed: null,
  };
}
