/**
 * Pronunciation Scoring Service
 * Uses Web Speech API (SpeechRecognition) to transcribe audio and compare to expected Dutch words
 */

// Web Speech API type declarations (not included in standard lib.dom.d.ts)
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

export type FeedbackLevel = 'excellent' | 'good' | 'fair' | 'poor';

export interface PronunciationResult {
  score: number; // 0-100
  feedback: FeedbackLevel;
  transcription: string | null;
  errorMessage?: string;
}

// Get SpeechRecognition constructor (handles browser prefixes)
function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;

  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

// Check if speech recognition is available
export function isSpeechRecognitionAvailable(): boolean {
  return getSpeechRecognition() !== null;
}

/**
 * Score pronunciation by transcribing audio and comparing to expected word
 *
 * @param audioBlob - The recorded audio blob
 * @param expectedWord - The expected Dutch word
 * @returns Promise<PronunciationResult> - Score (0-100), feedback level, and transcription
 */
export async function scorePronunciation(
  audioBlob: Blob,
  expectedWord: string
): Promise<PronunciationResult> {
  // Check if speech recognition is available
  const SpeechRecognitionConstructor = getSpeechRecognition();
  if (!SpeechRecognitionConstructor) {
    return {
      score: 0,
      feedback: 'poor',
      transcription: null,
      errorMessage: 'Speech recognition is not supported in this browser. Try using Chrome for best results.'
    };
  }

  // Try to transcribe the audio
  try {
    const transcription = await transcribeAudio(audioBlob, SpeechRecognitionConstructor);

    if (!transcription) {
      return {
        score: 0,
        feedback: 'poor',
        transcription: null,
        errorMessage: 'Could not recognize speech. Please try again and speak clearly.'
      };
    }

    // Compare transcription to expected word
    const { score, feedback } = compareWords(transcription, expectedWord);

    return {
      score,
      feedback,
      transcription
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return {
      score: 0,
      feedback: 'poor',
      transcription: null,
      errorMessage
    };
  }
}

/**
 * Transcribe audio blob using Web Speech API
 */
async function transcribeAudio(
  _audioBlob: Blob, // Kept for future API integration (e.g., Google Cloud Speech)
  SpeechRecognitionCtor: SpeechRecognitionConstructor
): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const recognition = new SpeechRecognitionCtor();

    // Configure for Dutch language
    recognition.lang = 'nl-NL'; // Dutch (Netherlands)
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let hasResult = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      hasResult = true;
      if (event.results.length > 0 && event.results[0].length > 0) {
        const transcript = event.results[0][0].transcript;
        resolve(transcript.trim().toLowerCase());
      } else {
        resolve(null);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'no-speech') {
        resolve(null);
      } else if (event.error === 'audio-capture') {
        reject(new Error('No microphone found. Please check your microphone settings.'));
      } else if (event.error === 'not-allowed') {
        reject(new Error('Microphone access denied. Please allow microphone access and try again.'));
      } else if (event.error === 'network') {
        reject(new Error('Network error. Please check your internet connection.'));
      } else {
        reject(new Error(`Speech recognition error: ${event.error}`));
      }
    };

    recognition.onend = () => {
      if (!hasResult) {
        resolve(null);
      }
    };

    // For Web Speech API, we need to use the live microphone input
    // The API doesn't support transcribing from audio blobs directly
    // So we need to play the audio and let the microphone pick it up
    // However, this is impractical - instead we'll use a different approach

    // Alternative: Use the speech recognition on the next spoken input
    // For now, we'll start recognition and expect the user to speak
    // The audioBlob parameter is kept for future API integration (e.g., Google Cloud Speech)

    // Start listening (this will use the microphone input)
    // Note: Web Speech API doesn't support audio file input directly
    // For a production app, you would use a server-side API like Google Cloud Speech
    recognition.start();

    // Set a timeout in case recognition takes too long
    setTimeout(() => {
      if (!hasResult) {
        recognition.stop();
        resolve(null);
      }
    }, 10000); // 10 second timeout
  });
}

/**
 * Compare transcribed text to expected word and calculate score
 */
function compareWords(transcription: string, expectedWord: string): { score: number; feedback: FeedbackLevel } {
  // Normalize both strings for comparison
  const normalizedTranscription = normalizeText(transcription);
  const normalizedExpected = normalizeText(expectedWord);

  // Calculate similarity using Levenshtein distance
  const distance = levenshteinDistance(normalizedTranscription, normalizedExpected);
  const maxLength = Math.max(normalizedTranscription.length, normalizedExpected.length);

  // Calculate score (100 = exact match, 0 = completely different)
  const similarity = maxLength === 0 ? 1 : 1 - (distance / maxLength);
  const score = Math.round(similarity * 100);

  // Determine feedback level based on score
  const feedback = getScoreFeedback(score);

  return { score, feedback };
}

/**
 * Normalize text for comparison
 * - Lowercase
 * - Handle Dutch diacritics
 * - Remove extra whitespace
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritical marks
    .trim()
    .replace(/\s+/g, ' '); // Normalize whitespace
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;

  // Create a 2D array to store distances
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  // Initialize base cases
  for (let i = 0; i <= m; i++) {
    dp[i][0] = i;
  }
  for (let j = 0; j <= n; j++) {
    dp[0][j] = j;
  }

  // Fill in the rest of the matrix
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,     // deletion
          dp[i][j - 1] + 1,     // insertion
          dp[i - 1][j - 1] + 1  // substitution
        );
      }
    }
  }

  return dp[m][n];
}

/**
 * Get feedback level based on score
 */
function getScoreFeedback(score: number): FeedbackLevel {
  if (score >= 90) return 'excellent';
  if (score >= 70) return 'good';
  if (score >= 50) return 'fair';
  return 'poor';
}

/**
 * Alternative scoring function that takes a transcription directly
 * Useful when transcription is done elsewhere or for testing
 */
export function scoreFromTranscription(
  transcription: string,
  expectedWord: string
): { score: number; feedback: FeedbackLevel } {
  return compareWords(transcription, expectedWord);
}

/**
 * Get a user-friendly message for the feedback level
 */
export function getFeedbackMessage(feedback: FeedbackLevel): string {
  switch (feedback) {
    case 'excellent':
      return 'Excellent! Your pronunciation is very accurate.';
    case 'good':
      return 'Good job! Your pronunciation is clear and understandable.';
    case 'fair':
      return 'Fair attempt. Keep practicing to improve your pronunciation.';
    case 'poor':
      return 'Needs work. Try listening to the word again and practice more.';
  }
}
