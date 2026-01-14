/**
 * Translation Service
 *
 * Integrates with Google Cloud Translation API for Dutch to English translation.
 * Provides batch translation support and caching to reduce API calls.
 */

import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Constants
const TRANSLATION_API_KEY_STORAGE_KEY = 'google_translate_api_key';
const TRANSLATION_CACHE_KEY = '@dutch_app_translation_cache';
const GOOGLE_TRANSLATE_API_URL = 'https://translation.googleapis.com/language/translate/v2';
const CACHE_EXPIRY_DAYS = 30;

/**
 * Result from a single translation
 */
export interface TranslationResult {
  success: boolean;
  translation: string;
  error?: TranslationError;
}

/**
 * Result from batch translation
 */
export interface BatchTranslationResult {
  success: boolean;
  translations: Map<string, string>;
  failedWords: string[];
  error?: TranslationError;
}

/**
 * Error types for translation operations
 */
export enum TranslationError {
  NO_API_KEY = 'NO_API_KEY',
  INVALID_API_KEY = 'INVALID_API_KEY',
  NETWORK_ERROR = 'NETWORK_ERROR',
  RATE_LIMIT = 'RATE_LIMIT',
  API_ERROR = 'API_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

/**
 * Human-readable error messages
 */
const ERROR_MESSAGES: Record<TranslationError, string> = {
  [TranslationError.NO_API_KEY]: 'No translation API key configured. Please add your Google Cloud Translation API key in Settings.',
  [TranslationError.INVALID_API_KEY]: 'Invalid API key. Please check your Google Cloud Translation API key in Settings.',
  [TranslationError.NETWORK_ERROR]: 'Network error. Please check your internet connection and try again.',
  [TranslationError.RATE_LIMIT]: 'Translation rate limit reached. Please try again later.',
  [TranslationError.API_ERROR]: 'An error occurred with the translation service. Please try again.',
  [TranslationError.UNKNOWN_ERROR]: 'An unexpected error occurred. Please try again.',
};

/**
 * Cached translation entry
 */
interface CachedTranslation {
  translation: string;
  timestamp: number;
}

/**
 * Translation cache structure
 */
interface TranslationCache {
  [dutchWord: string]: CachedTranslation;
}

/**
 * Google Translate API response types
 */
interface GoogleTranslateResponse {
  data?: {
    translations: Array<{
      translatedText: string;
      detectedSourceLanguage?: string;
    }>;
  };
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

/**
 * Get human-readable error message for a given error type
 */
export function getTranslationErrorMessage(errorType: TranslationError): string {
  return ERROR_MESSAGES[errorType] || ERROR_MESSAGES[TranslationError.UNKNOWN_ERROR];
}

/**
 * Save the Google Cloud Translation API key securely
 */
export async function saveTranslationApiKey(apiKey: string): Promise<void> {
  await SecureStore.setItemAsync(TRANSLATION_API_KEY_STORAGE_KEY, apiKey);
}

/**
 * Get the stored translation API key
 */
export async function getTranslationApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(TRANSLATION_API_KEY_STORAGE_KEY);
}

/**
 * Delete the stored translation API key
 */
export async function deleteTranslationApiKey(): Promise<void> {
  await SecureStore.deleteItemAsync(TRANSLATION_API_KEY_STORAGE_KEY);
}

/**
 * Check if a translation API key is configured
 */
export async function hasTranslationApiKey(): Promise<boolean> {
  const key = await getTranslationApiKey();
  return key !== null && key.length > 0;
}

/**
 * Load the translation cache from AsyncStorage
 */
async function loadCache(): Promise<TranslationCache> {
  try {
    const cacheJson = await AsyncStorage.getItem(TRANSLATION_CACHE_KEY);
    if (cacheJson) {
      return JSON.parse(cacheJson) as TranslationCache;
    }
  } catch (error) {
    console.error('Failed to load translation cache:', error);
  }
  return {};
}

/**
 * Save the translation cache to AsyncStorage
 */
async function saveCache(cache: TranslationCache): Promise<void> {
  try {
    await AsyncStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.error('Failed to save translation cache:', error);
  }
}

/**
 * Check if a cached translation is still valid
 */
function isCacheValid(entry: CachedTranslation): boolean {
  const expiryMs = CACHE_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
  return Date.now() - entry.timestamp < expiryMs;
}

/**
 * Get a cached translation if available
 */
export async function getCachedTranslation(dutchWord: string): Promise<string | null> {
  const cache = await loadCache();
  const normalizedWord = dutchWord.toLowerCase().trim();
  const entry = cache[normalizedWord];

  if (entry && isCacheValid(entry)) {
    return entry.translation;
  }

  return null;
}

/**
 * Get multiple cached translations
 */
export async function getCachedTranslations(dutchWords: string[]): Promise<Map<string, string>> {
  const cache = await loadCache();
  const result = new Map<string, string>();

  for (const word of dutchWords) {
    const normalizedWord = word.toLowerCase().trim();
    const entry = cache[normalizedWord];

    if (entry && isCacheValid(entry)) {
      result.set(normalizedWord, entry.translation);
    }
  }

  return result;
}

/**
 * Add translations to the cache
 */
async function addToCache(translations: Map<string, string>): Promise<void> {
  const cache = await loadCache();
  const timestamp = Date.now();

  for (const [word, translation] of translations) {
    const normalizedWord = word.toLowerCase().trim();
    cache[normalizedWord] = {
      translation,
      timestamp,
    };
  }

  // Clean up expired entries
  const cleanedCache: TranslationCache = {};
  for (const [word, entry] of Object.entries(cache)) {
    if (isCacheValid(entry)) {
      cleanedCache[word] = entry;
    }
  }

  await saveCache(cleanedCache);
}

/**
 * Clear the entire translation cache
 */
export async function clearTranslationCache(): Promise<void> {
  await AsyncStorage.removeItem(TRANSLATION_CACHE_KEY);
}

/**
 * Translate a single Dutch word to English
 * Uses cache when available
 */
export async function translateWord(dutchWord: string): Promise<TranslationResult> {
  // Check cache first
  const cached = await getCachedTranslation(dutchWord);
  if (cached) {
    return {
      success: true,
      translation: cached,
    };
  }

  // Get API key
  const apiKey = await getTranslationApiKey();
  if (!apiKey) {
    return {
      success: false,
      translation: '',
      error: TranslationError.NO_API_KEY,
    };
  }

  try {
    const response = await fetch(`${GOOGLE_TRANSLATE_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: dutchWord,
        source: 'nl',
        target: 'en',
        format: 'text',
      }),
    });

    const data = await response.json() as GoogleTranslateResponse;

    // Handle API errors
    if (data.error) {
      if (data.error.code === 400 || data.error.code === 401 || data.error.code === 403) {
        return {
          success: false,
          translation: '',
          error: TranslationError.INVALID_API_KEY,
        };
      }
      if (data.error.code === 429) {
        return {
          success: false,
          translation: '',
          error: TranslationError.RATE_LIMIT,
        };
      }
      return {
        success: false,
        translation: '',
        error: TranslationError.API_ERROR,
      };
    }

    if (!data.data?.translations?.length) {
      return {
        success: false,
        translation: '',
        error: TranslationError.API_ERROR,
      };
    }

    const translation = data.data.translations[0].translatedText;

    // Cache the translation
    await addToCache(new Map([[dutchWord, translation]]));

    return {
      success: true,
      translation,
    };
  } catch {
    return {
      success: false,
      translation: '',
      error: TranslationError.NETWORK_ERROR,
    };
  }
}

/**
 * Translate multiple Dutch words to English in a single API call
 * Uses cache when available, only translates uncached words
 */
export async function translateWords(dutchWords: string[]): Promise<BatchTranslationResult> {
  if (dutchWords.length === 0) {
    return {
      success: true,
      translations: new Map(),
      failedWords: [],
    };
  }

  // Check cache for all words
  const cachedTranslations = await getCachedTranslations(dutchWords);

  // Find words that need translation
  const uncachedWords = dutchWords.filter(word => {
    const normalizedWord = word.toLowerCase().trim();
    return !cachedTranslations.has(normalizedWord);
  });

  // If all words are cached, return immediately
  if (uncachedWords.length === 0) {
    return {
      success: true,
      translations: cachedTranslations,
      failedWords: [],
    };
  }

  // Get API key
  const apiKey = await getTranslationApiKey();
  if (!apiKey) {
    return {
      success: false,
      translations: cachedTranslations,
      failedWords: uncachedWords,
      error: TranslationError.NO_API_KEY,
    };
  }

  try {
    // Google Translate API supports batch translation
    const response = await fetch(`${GOOGLE_TRANSLATE_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: uncachedWords,
        source: 'nl',
        target: 'en',
        format: 'text',
      }),
    });

    const data = await response.json() as GoogleTranslateResponse;

    // Handle API errors
    if (data.error) {
      if (data.error.code === 400 || data.error.code === 401 || data.error.code === 403) {
        return {
          success: false,
          translations: cachedTranslations,
          failedWords: uncachedWords,
          error: TranslationError.INVALID_API_KEY,
        };
      }
      if (data.error.code === 429) {
        return {
          success: false,
          translations: cachedTranslations,
          failedWords: uncachedWords,
          error: TranslationError.RATE_LIMIT,
        };
      }
      return {
        success: false,
        translations: cachedTranslations,
        failedWords: uncachedWords,
        error: TranslationError.API_ERROR,
      };
    }

    if (!data.data?.translations?.length) {
      return {
        success: false,
        translations: cachedTranslations,
        failedWords: uncachedWords,
        error: TranslationError.API_ERROR,
      };
    }

    // Map translations to their original words
    const newTranslations = new Map<string, string>();
    for (let i = 0; i < uncachedWords.length; i++) {
      const word = uncachedWords[i].toLowerCase().trim();
      const translation = data.data.translations[i]?.translatedText || '';
      if (translation) {
        newTranslations.set(word, translation);
      }
    }

    // Cache the new translations
    await addToCache(newTranslations);

    // Combine cached and new translations
    const allTranslations = new Map([...cachedTranslations, ...newTranslations]);

    // Find any words that failed to translate
    const failedWords = uncachedWords.filter(word => {
      const normalizedWord = word.toLowerCase().trim();
      return !newTranslations.has(normalizedWord);
    });

    return {
      success: true,
      translations: allTranslations,
      failedWords,
    };
  } catch {
    return {
      success: false,
      translations: cachedTranslations,
      failedWords: uncachedWords,
      error: TranslationError.NETWORK_ERROR,
    };
  }
}

/**
 * Get cache statistics
 */
export async function getTranslationCacheStats(): Promise<{ count: number; oldestTimestamp: number | null }> {
  const cache = await loadCache();
  const entries = Object.values(cache).filter(isCacheValid);

  if (entries.length === 0) {
    return { count: 0, oldestTimestamp: null };
  }

  const oldestTimestamp = Math.min(...entries.map(e => e.timestamp));

  return {
    count: entries.length,
    oldestTimestamp,
  };
}
