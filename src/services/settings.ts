import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Storage keys
const QUIZ_LENGTH_KEY = '@dutch_app_quiz_length';

/**
 * Available quiz length options
 */
export const QUIZ_LENGTH_OPTIONS = [5, 10, 15, 20] as const;
export type QuizLength = (typeof QUIZ_LENGTH_OPTIONS)[number];

/**
 * Default quiz length
 */
export const DEFAULT_QUIZ_LENGTH: QuizLength = 10;

/**
 * Get saved quiz length setting from AsyncStorage
 */
export async function getQuizLength(): Promise<QuizLength> {
  try {
    const value = await AsyncStorage.getItem(QUIZ_LENGTH_KEY);
    if (value) {
      const parsed = parseInt(value, 10);
      if (QUIZ_LENGTH_OPTIONS.includes(parsed as QuizLength)) {
        return parsed as QuizLength;
      }
    }
    return DEFAULT_QUIZ_LENGTH;
  } catch {
    return DEFAULT_QUIZ_LENGTH;
  }
}

/**
 * Save quiz length setting to AsyncStorage
 */
export async function saveQuizLength(length: QuizLength): Promise<void> {
  await AsyncStorage.setItem(QUIZ_LENGTH_KEY, length.toString());
}

/**
 * Get app version from expo-constants
 */
export function getAppVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}
