/**
 * Pronunciation Scoring Service
 *
 * Compares transcribed text with target Dutch words and provides
 * pronunciation scores and feedback.
 */

import { transcribeForPronunciation, hasApiKey, getErrorMessage, SpeechToTextError } from './speechToText';

/**
 * Feedback level for pronunciation score
 */
export type FeedbackLevel = 'perfect' | 'good' | 'fair' | 'needs_practice';

/**
 * Detailed feedback for pronunciation
 */
export interface PronunciationFeedback {
  level: FeedbackLevel;
  message: string;
  transcribedText: string;
  targetWord: string;
  details?: string;
}

/**
 * Result from pronunciation scoring
 */
export interface PronunciationScoringResult {
  success: boolean;
  score: number; // 0-100
  feedback: PronunciationFeedback | null;
  error?: string;
}

/**
 * Calculate similarity between two strings using Levenshtein distance
 * Returns a value from 0 (completely different) to 1 (identical)
 */
function calculateStringSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;

  // Create matrix for Levenshtein distance
  const matrix: number[][] = [];

  for (let i = 0; i <= s1.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= s2.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  const distance = matrix[s1.length][s2.length];
  const maxLength = Math.max(s1.length, s2.length);

  return 1 - distance / maxLength;
}

/**
 * Normalize Dutch text for comparison
 * Handles common Dutch phonetic variations and punctuation
 */
function normalizeForComparison(text: string): string {
  return text
    .toLowerCase()
    .trim()
    // Remove punctuation
    .replace(/[.,!?'"]/g, '')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    // Handle common Dutch character variations
    .replace(/ij/g, 'ij') // Keep ij as is (it's a digraph in Dutch)
    .replace(/é/g, 'e')
    .replace(/è/g, 'e')
    .replace(/ë/g, 'e')
    .replace(/ï/g, 'i')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ä/g, 'a');
}

/**
 * Calculate pronunciation score based on similarity between transcription and target
 */
function calculateScore(transcribedText: string, targetWord: string): number {
  const normalizedTranscription = normalizeForComparison(transcribedText);
  const normalizedTarget = normalizeForComparison(targetWord);

  // Get base similarity
  const similarity = calculateStringSimilarity(normalizedTranscription, normalizedTarget);

  // Convert to 0-100 score
  const rawScore = Math.round(similarity * 100);

  // Apply slight curve to make scoring more forgiving for minor errors
  // Perfect match = 100, small errors still score reasonably high
  if (rawScore >= 95) return 100;
  if (rawScore >= 85) return Math.round(85 + (rawScore - 85) * 1.5);
  if (rawScore >= 70) return Math.round(70 + (rawScore - 70) * 1.2);

  return rawScore;
}

/**
 * Get feedback level based on score
 */
function getFeedbackLevel(score: number): FeedbackLevel {
  if (score >= 90) return 'perfect';
  if (score >= 70) return 'good';
  if (score >= 50) return 'fair';
  return 'needs_practice';
}

/**
 * Generate feedback message based on score and comparison
 */
function generateFeedback(
  score: number,
  transcribedText: string,
  targetWord: string
): PronunciationFeedback {
  const level = getFeedbackLevel(score);
  const normalizedTranscription = normalizeForComparison(transcribedText);
  const normalizedTarget = normalizeForComparison(targetWord);

  let message: string;
  let details: string | undefined;

  switch (level) {
    case 'perfect':
      message = 'Perfect! Excellent pronunciation!';
      break;
    case 'good':
      message = 'Good job! Minor pronunciation differences detected.';
      if (normalizedTranscription !== normalizedTarget) {
        details = `Heard: "${transcribedText}"`;
      }
      break;
    case 'fair':
      message = 'Not bad! Keep practicing this word.';
      details = `Heard: "${transcribedText}" - Try to match: "${targetWord}"`;
      break;
    case 'needs_practice':
      message = 'Keep trying! Practice makes perfect.';
      details = `Heard: "${transcribedText}" - Target: "${targetWord}"`;
      break;
  }

  return {
    level,
    message,
    transcribedText,
    targetWord,
    details,
  };
}

/**
 * Convert feedback to JSON for storage
 */
export function feedbackToJson(feedback: PronunciationFeedback): string {
  return JSON.stringify(feedback);
}

/**
 * Parse feedback from JSON string
 */
export function feedbackFromJson(json: string): PronunciationFeedback | null {
  try {
    return JSON.parse(json) as PronunciationFeedback;
  } catch {
    return null;
  }
}

/**
 * Score pronunciation by transcribing audio and comparing to target word
 *
 * @param audioUri - URI of the audio recording
 * @param targetWord - The Dutch word that should have been pronounced
 * @returns Scoring result with score, feedback, and any errors
 */
export async function scorePronunciation(
  audioUri: string,
  targetWord: string
): Promise<PronunciationScoringResult> {
  // Check if API key is configured
  const apiKeyConfigured = await hasApiKey();
  if (!apiKeyConfigured) {
    return {
      success: false,
      score: 0,
      feedback: null,
      error: getErrorMessage(SpeechToTextError.NO_API_KEY),
    };
  }

  // Transcribe the audio
  const transcriptionResult = await transcribeForPronunciation(audioUri);

  if (!transcriptionResult.success) {
    return {
      success: false,
      score: 0,
      feedback: null,
      error: transcriptionResult.error
        ? getErrorMessage(transcriptionResult.error as SpeechToTextError)
        : 'Transcription failed',
    };
  }

  const transcribedText = transcriptionResult.transcription;

  // Calculate score
  const score = calculateScore(transcribedText, targetWord);

  // Generate feedback
  const feedback = generateFeedback(score, transcribedText, targetWord);

  return {
    success: true,
    score,
    feedback,
  };
}

/**
 * Get color for score display
 * @param score - The pronunciation score (0-100)
 * @returns Hex color code
 */
export function getScoreColor(score: number): string {
  if (score >= 90) return '#22c55e'; // green-500
  if (score >= 70) return '#84cc16'; // lime-500
  if (score >= 50) return '#f59e0b'; // amber-500
  return '#ef4444'; // red-500
}

/**
 * Get background color for score display (lighter version)
 * @param score - The pronunciation score (0-100)
 * @returns Hex color code
 */
export function getScoreBackgroundColor(score: number): string {
  if (score >= 90) return '#dcfce7'; // green-100
  if (score >= 70) return '#ecfccb'; // lime-100
  if (score >= 50) return '#fef3c7'; // amber-100
  return '#fee2e2'; // red-100
}
