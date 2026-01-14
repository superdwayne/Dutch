/**
 * Speech-to-Text Service
 *
 * Integrates with Google Cloud Speech-to-Text API for Dutch pronunciation recognition.
 * Provides functions to transcribe audio recordings and manage API credentials.
 */

import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system';

// Constants
const API_KEY_STORAGE_KEY = 'google_speech_api_key';
const GOOGLE_SPEECH_API_URL = 'https://speech.googleapis.com/v1/speech:recognize';
const DUTCH_LANGUAGE_CODE = 'nl-NL';

/**
 * Result from speech-to-text transcription
 */
export interface TranscriptionResult {
  success: boolean;
  transcription: string;
  confidence: number;
  error?: string;
}

/**
 * Configuration for transcription request
 */
export interface TranscriptionConfig {
  languageCode?: string;
  sampleRateHertz?: number;
  encoding?: 'LINEAR16' | 'FLAC' | 'MULAW' | 'AMR' | 'AMR_WB' | 'OGG_OPUS' | 'WEBM_OPUS';
}

/**
 * Google Cloud Speech API response types
 */
interface GoogleSpeechResponse {
  results?: Array<{
    alternatives?: Array<{
      transcript: string;
      confidence: number;
    }>;
  }>;
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

/**
 * Error types for speech-to-text operations
 */
export enum SpeechToTextError {
  NO_API_KEY = 'NO_API_KEY',
  INVALID_API_KEY = 'INVALID_API_KEY',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  FILE_READ_ERROR = 'FILE_READ_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  NO_SPEECH_DETECTED = 'NO_SPEECH_DETECTED',
  API_ERROR = 'API_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

/**
 * Human-readable error messages
 */
const ERROR_MESSAGES: Record<SpeechToTextError, string> = {
  [SpeechToTextError.NO_API_KEY]: 'No API key configured. Please add your Google Cloud Speech API key in Settings.',
  [SpeechToTextError.INVALID_API_KEY]: 'Invalid API key. Please check your Google Cloud Speech API key in Settings.',
  [SpeechToTextError.FILE_NOT_FOUND]: 'Recording file not found. Please try recording again.',
  [SpeechToTextError.FILE_READ_ERROR]: 'Unable to read the recording file. Please try recording again.',
  [SpeechToTextError.NETWORK_ERROR]: 'Network error. Please check your internet connection and try again.',
  [SpeechToTextError.NO_SPEECH_DETECTED]: 'No speech detected in the recording. Please try speaking more clearly.',
  [SpeechToTextError.API_ERROR]: 'An error occurred with the speech recognition service. Please try again.',
  [SpeechToTextError.UNKNOWN_ERROR]: 'An unexpected error occurred. Please try again.',
};

/**
 * Get human-readable error message for a given error type
 */
export function getErrorMessage(errorType: SpeechToTextError): string {
  return ERROR_MESSAGES[errorType] || ERROR_MESSAGES[SpeechToTextError.UNKNOWN_ERROR];
}

/**
 * Save the Google Cloud Speech API key securely
 */
export async function saveApiKey(apiKey: string): Promise<void> {
  await SecureStore.setItemAsync(API_KEY_STORAGE_KEY, apiKey);
}

/**
 * Get the stored API key
 */
export async function getApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(API_KEY_STORAGE_KEY);
}

/**
 * Delete the stored API key
 */
export async function deleteApiKey(): Promise<void> {
  await SecureStore.deleteItemAsync(API_KEY_STORAGE_KEY);
}

/**
 * Check if an API key is configured
 */
export async function hasApiKey(): Promise<boolean> {
  const key = await getApiKey();
  return key !== null && key.length > 0;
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
 * Transcribe an audio file using Google Cloud Speech-to-Text API
 *
 * @param audioUri - URI of the audio file to transcribe
 * @param config - Optional transcription configuration
 * @returns Transcription result with success status, text, and confidence
 */
export async function transcribeAudio(
  audioUri: string,
  config: TranscriptionConfig = {}
): Promise<TranscriptionResult> {
  try {
    // Get API key
    const apiKey = await getApiKey();
    if (!apiKey) {
      return {
        success: false,
        transcription: '',
        confidence: 0,
        error: SpeechToTextError.NO_API_KEY,
      };
    }

    // Read audio file as base64
    let audioContent: string;
    try {
      audioContent = await readAudioFileAsBase64(audioUri);
    } catch (error) {
      const errorType = error instanceof Error ? error.message : SpeechToTextError.FILE_READ_ERROR;
      return {
        success: false,
        transcription: '',
        confidence: 0,
        error: errorType as SpeechToTextError,
      };
    }

    // Prepare request body
    const requestBody = {
      config: {
        encoding: config.encoding || 'LINEAR16',
        sampleRateHertz: config.sampleRateHertz || 44100, // expo-av default sample rate
        languageCode: config.languageCode || DUTCH_LANGUAGE_CODE,
        enableAutomaticPunctuation: true,
      },
      audio: {
        content: audioContent,
      },
    };

    // Make API request
    let response: Response;
    try {
      response = await fetch(`${GOOGLE_SPEECH_API_URL}?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
    } catch {
      return {
        success: false,
        transcription: '',
        confidence: 0,
        error: SpeechToTextError.NETWORK_ERROR,
      };
    }

    // Parse response
    const data = await response.json() as GoogleSpeechResponse;

    // Handle API errors
    if (data.error) {
      if (data.error.code === 400 || data.error.code === 401 || data.error.code === 403) {
        return {
          success: false,
          transcription: '',
          confidence: 0,
          error: SpeechToTextError.INVALID_API_KEY,
        };
      }
      return {
        success: false,
        transcription: '',
        confidence: 0,
        error: SpeechToTextError.API_ERROR,
      };
    }

    // Check for results
    if (!data.results || data.results.length === 0) {
      return {
        success: false,
        transcription: '',
        confidence: 0,
        error: SpeechToTextError.NO_SPEECH_DETECTED,
      };
    }

    // Extract transcription from the first result
    const firstResult = data.results[0];
    if (!firstResult.alternatives || firstResult.alternatives.length === 0) {
      return {
        success: false,
        transcription: '',
        confidence: 0,
        error: SpeechToTextError.NO_SPEECH_DETECTED,
      };
    }

    const bestAlternative = firstResult.alternatives[0];
    return {
      success: true,
      transcription: bestAlternative.transcript,
      confidence: bestAlternative.confidence || 0,
    };
  } catch {
    return {
      success: false,
      transcription: '',
      confidence: 0,
      error: SpeechToTextError.UNKNOWN_ERROR,
    };
  }
}

/**
 * Transcribe audio specifically for pronunciation comparison
 * Configured for single Dutch words
 */
export async function transcribeForPronunciation(audioUri: string): Promise<TranscriptionResult> {
  return transcribeAudio(audioUri, {
    languageCode: DUTCH_LANGUAGE_CODE,
    // expo-av records in LINEAR16 format
    encoding: 'LINEAR16',
    sampleRateHertz: 44100,
  });
}
