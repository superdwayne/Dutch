/**
 * Transcription Service
 *
 * Integrates with Google Cloud Speech-to-Text API for transcribing longer audio files.
 * Supports Dutch language transcription and returns timestamped segments.
 * Uses long-running operations API for audio up to 30 minutes.
 */

import * as FileSystem from 'expo-file-system';
import { getApiKey, SpeechToTextError } from './speechToText';
import type { TranscriptSegment } from '../types/database';

// Re-export TranscriptSegment for convenience
export type { TranscriptSegment };

// Constants
const GOOGLE_LONGRUNNING_API_URL = 'https://speech.googleapis.com/v1/speech:longrunningrecognize';
const GOOGLE_OPERATIONS_API_URL = 'https://speech.googleapis.com/v1/operations';
const DUTCH_LANGUAGE_CODE = 'nl-NL';
const POLLING_INTERVAL_MS = 2000; // Poll every 2 seconds
const MAX_POLLING_ATTEMPTS = 450; // 15 minutes max wait (450 * 2s = 900s)

/**
 * Result from long audio transcription
 */
export interface LongTranscriptionResult {
  success: boolean;
  fullText: string;
  segments: TranscriptSegment[];
  language: string;
  error?: string;
  errorType?: SpeechToTextError;
}

/**
 * Callback for transcription progress updates
 */
export type TranscriptionProgressCallback = (progress: TranscriptionProgress) => void;

/**
 * Transcription progress information
 */
export interface TranscriptionProgress {
  status: 'uploading' | 'processing' | 'complete' | 'error';
  message: string;
  percentComplete?: number;
}

/**
 * Google Cloud Speech API response types for long-running operations
 */
interface GoogleLongRunningResponse {
  name?: string;
  done?: boolean;
  error?: {
    code: number;
    message: string;
    status: string;
  };
  response?: {
    results?: Array<{
      alternatives?: Array<{
        transcript: string;
        confidence: number;
        words?: Array<{
          word: string;
          startTime?: string;
          endTime?: string;
          confidence?: number;
        }>;
      }>;
      resultEndTime?: string;
    }>;
  };
}

/**
 * Parse Google's time format (e.g., "1.500s" or "90s") to milliseconds
 */
function parseGoogleTimeToMs(timeString: string | undefined): number {
  if (!timeString) return 0;

  // Remove the 's' suffix and parse as float
  const seconds = parseFloat(timeString.replace('s', ''));
  return Math.round(seconds * 1000);
}

/**
 * Detect audio encoding from file extension
 */
function getEncodingFromUri(uri: string): string {
  const extension = uri.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'mp3':
      return 'MP3';
    case 'm4a':
    case 'aac':
      return 'MP3'; // Google treats AAC/M4A as MP3 for decoding
    case 'wav':
      return 'LINEAR16';
    case 'flac':
      return 'FLAC';
    case 'ogg':
      return 'OGG_OPUS';
    default:
      return 'ENCODING_UNSPECIFIED'; // Let Google auto-detect
  }
}

/**
 * Read audio file and convert to base64
 */
async function readAudioFileAsBase64(fileUri: string): Promise<string> {
  // Check if file exists
  const fileInfo = await FileSystem.getInfoAsync(fileUri);
  if (!fileInfo.exists) {
    throw new Error(SpeechToTextError.FILE_NOT_FOUND);
  }

  // Read file as base64
  try {
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: 'base64',
    });
    return base64;
  } catch {
    throw new Error(SpeechToTextError.FILE_READ_ERROR);
  }
}

/**
 * Start a long-running transcription operation
 */
async function startLongRunningTranscription(
  audioContent: string,
  encoding: string,
  apiKey: string
): Promise<string> {
  const requestBody = {
    config: {
      encoding: encoding,
      languageCode: DUTCH_LANGUAGE_CODE,
      enableAutomaticPunctuation: true,
      enableWordTimeOffsets: true, // Required for timestamps
      model: 'default',
    },
    audio: {
      content: audioContent,
    },
  };

  const response = await fetch(`${GOOGLE_LONGRUNNING_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  const data = await response.json() as GoogleLongRunningResponse;

  if (data.error) {
    if (data.error.code === 400 || data.error.code === 401 || data.error.code === 403) {
      throw new Error(SpeechToTextError.INVALID_API_KEY);
    }
    throw new Error(SpeechToTextError.API_ERROR);
  }

  if (!data.name) {
    throw new Error(SpeechToTextError.API_ERROR);
  }

  return data.name;
}

/**
 * Poll for operation completion
 */
async function pollOperationStatus(
  operationName: string,
  apiKey: string,
  onProgress?: TranscriptionProgressCallback
): Promise<GoogleLongRunningResponse> {
  let attempts = 0;

  while (attempts < MAX_POLLING_ATTEMPTS) {
    attempts++;

    // Update progress
    if (onProgress) {
      const percentComplete = Math.min(95, Math.round((attempts / MAX_POLLING_ATTEMPTS) * 100));
      onProgress({
        status: 'processing',
        message: 'Transcribing audio...',
        percentComplete,
      });
    }

    const response = await fetch(`${GOOGLE_OPERATIONS_API_URL}/${operationName}?key=${apiKey}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json() as GoogleLongRunningResponse;

    if (data.error) {
      throw new Error(SpeechToTextError.API_ERROR);
    }

    if (data.done) {
      return data;
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, POLLING_INTERVAL_MS));
  }

  throw new Error('Transcription timed out');
}

/**
 * Parse the transcription response into segments
 */
function parseTranscriptionResponse(response: GoogleLongRunningResponse): {
  fullText: string;
  segments: TranscriptSegment[];
} {
  const segments: TranscriptSegment[] = [];
  const textParts: string[] = [];

  if (!response.response?.results) {
    return { fullText: '', segments: [] };
  }

  for (const result of response.response.results) {
    if (!result.alternatives || result.alternatives.length === 0) {
      continue;
    }

    const alternative = result.alternatives[0];
    const transcript = alternative.transcript;
    const confidence = alternative.confidence || 0;

    textParts.push(transcript);

    // If we have word-level timestamps, create segments from them
    if (alternative.words && alternative.words.length > 0) {
      const words = alternative.words;

      // Group words into sentence-like segments (based on punctuation or time gaps)
      let segmentWords: typeof words = [];
      let segmentStartMs = 0;

      for (let i = 0; i < words.length; i++) {
        const word = words[i];

        if (segmentWords.length === 0) {
          segmentStartMs = parseGoogleTimeToMs(word.startTime);
        }

        segmentWords.push(word);

        // Check if we should end this segment
        const isPunctuation = /[.!?]$/.test(word.word);
        const isLastWord = i === words.length - 1;
        const hasLongGap = i < words.length - 1 &&
          parseGoogleTimeToMs(words[i + 1].startTime) - parseGoogleTimeToMs(word.endTime) > 1000;

        if (isPunctuation || isLastWord || hasLongGap) {
          // Create segment from accumulated words
          const segmentText = segmentWords.map(w => w.word).join(' ');
          const segmentEndMs = parseGoogleTimeToMs(word.endTime);
          const avgConfidence = segmentWords.reduce(
            (sum, w) => sum + (w.confidence || confidence),
            0
          ) / segmentWords.length;

          segments.push({
            text: segmentText,
            startTimeMs: segmentStartMs,
            endTimeMs: segmentEndMs,
            confidence: avgConfidence,
          });

          segmentWords = [];
        }
      }
    } else {
      // No word-level timestamps, create a single segment for this result
      const endTimeMs = parseGoogleTimeToMs(result.resultEndTime);
      const startTimeMs = segments.length > 0
        ? segments[segments.length - 1].endTimeMs
        : 0;

      segments.push({
        text: transcript,
        startTimeMs,
        endTimeMs,
        confidence,
      });
    }
  }

  return {
    fullText: textParts.join(' '),
    segments,
  };
}

/**
 * Transcribe a long audio file (up to 30 minutes) using Google Cloud Speech-to-Text
 *
 * @param audioUri - URI of the audio file to transcribe
 * @param onProgress - Optional callback for progress updates
 * @returns Transcription result with full text and timestamped segments
 */
export async function transcribeLongAudio(
  audioUri: string,
  onProgress?: TranscriptionProgressCallback
): Promise<LongTranscriptionResult> {
  try {
    // Check for API key
    const apiKey = await getApiKey();
    if (!apiKey) {
      return {
        success: false,
        fullText: '',
        segments: [],
        language: DUTCH_LANGUAGE_CODE,
        error: 'No API key configured. Please add your Google Cloud Speech API key in Settings.',
        errorType: SpeechToTextError.NO_API_KEY,
      };
    }

    // Update progress: uploading
    if (onProgress) {
      onProgress({
        status: 'uploading',
        message: 'Reading audio file...',
        percentComplete: 0,
      });
    }

    // Read audio file
    let audioContent: string;
    try {
      audioContent = await readAudioFileAsBase64(audioUri);
    } catch (error) {
      const errorType = error instanceof Error ? error.message as SpeechToTextError : SpeechToTextError.FILE_READ_ERROR;
      return {
        success: false,
        fullText: '',
        segments: [],
        language: DUTCH_LANGUAGE_CODE,
        error: 'Failed to read audio file.',
        errorType,
      };
    }

    // Detect encoding from file extension
    const encoding = getEncodingFromUri(audioUri);

    // Update progress
    if (onProgress) {
      onProgress({
        status: 'uploading',
        message: 'Uploading audio for transcription...',
        percentComplete: 10,
      });
    }

    // Start long-running transcription
    let operationName: string;
    try {
      operationName = await startLongRunningTranscription(audioContent, encoding, apiKey);
    } catch (error) {
      const errorType = error instanceof Error ? error.message as SpeechToTextError : SpeechToTextError.API_ERROR;

      if (errorType === SpeechToTextError.INVALID_API_KEY) {
        return {
          success: false,
          fullText: '',
          segments: [],
          language: DUTCH_LANGUAGE_CODE,
          error: 'Invalid API key. Please check your Google Cloud Speech API key in Settings.',
          errorType,
        };
      }

      return {
        success: false,
        fullText: '',
        segments: [],
        language: DUTCH_LANGUAGE_CODE,
        error: 'Failed to start transcription. Please try again.',
        errorType: SpeechToTextError.API_ERROR,
      };
    }

    // Poll for completion
    let result: GoogleLongRunningResponse;
    try {
      result = await pollOperationStatus(operationName, apiKey, onProgress);
    } catch (error) {
      return {
        success: false,
        fullText: '',
        segments: [],
        language: DUTCH_LANGUAGE_CODE,
        error: error instanceof Error ? error.message : 'Transcription failed.',
        errorType: SpeechToTextError.API_ERROR,
      };
    }

    // Check for API errors in the result
    if (result.error) {
      return {
        success: false,
        fullText: '',
        segments: [],
        language: DUTCH_LANGUAGE_CODE,
        error: result.error.message || 'Transcription failed.',
        errorType: SpeechToTextError.API_ERROR,
      };
    }

    // Parse the response
    const { fullText, segments } = parseTranscriptionResponse(result);

    // Check if we got any results
    if (!fullText && segments.length === 0) {
      return {
        success: false,
        fullText: '',
        segments: [],
        language: DUTCH_LANGUAGE_CODE,
        error: 'No speech detected in the audio file.',
        errorType: SpeechToTextError.NO_SPEECH_DETECTED,
      };
    }

    // Update progress: complete
    if (onProgress) {
      onProgress({
        status: 'complete',
        message: 'Transcription complete!',
        percentComplete: 100,
      });
    }

    return {
      success: true,
      fullText,
      segments,
      language: DUTCH_LANGUAGE_CODE,
    };
  } catch (error) {
    if (onProgress) {
      onProgress({
        status: 'error',
        message: 'Transcription failed.',
      });
    }

    return {
      success: false,
      fullText: '',
      segments: [],
      language: DUTCH_LANGUAGE_CODE,
      error: error instanceof Error ? error.message : 'An unexpected error occurred.',
      errorType: SpeechToTextError.UNKNOWN_ERROR,
    };
  }
}
