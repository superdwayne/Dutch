import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getWordsDueForReviewCount } from './database';

// Storage keys
const REMINDER_ENABLED_KEY = '@dutch_app_reminder_enabled';
const REMINDER_TIME_KEY = '@dutch_app_reminder_time';

// Notification identifier
const DAILY_REMINDER_ID = 'daily-review-reminder';

/**
 * Reminder settings interface
 */
export interface ReminderSettings {
  enabled: boolean;
  hour: number;
  minute: number;
}

/**
 * Default reminder settings
 */
export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  hour: 9, // 9:00 AM default
  minute: 0,
};

/**
 * Configure notification handler for the app
 * Should be called once at app startup
 */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Request notification permissions
 * @returns true if permissions granted, false otherwise
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  if (existingStatus === 'granted') {
    return true;
  }

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Get saved reminder settings from AsyncStorage
 */
export async function getReminderSettings(): Promise<ReminderSettings> {
  try {
    const [enabledStr, timeStr] = await Promise.all([
      AsyncStorage.getItem(REMINDER_ENABLED_KEY),
      AsyncStorage.getItem(REMINDER_TIME_KEY),
    ]);

    const enabled = enabledStr === 'true';

    if (timeStr) {
      const [hour, minute] = timeStr.split(':').map(Number);
      return { enabled, hour, minute };
    }

    return { ...DEFAULT_REMINDER_SETTINGS, enabled };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

/**
 * Save reminder settings to AsyncStorage
 */
export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(REMINDER_ENABLED_KEY, settings.enabled.toString()),
    AsyncStorage.setItem(REMINDER_TIME_KEY, `${settings.hour}:${settings.minute}`),
  ]);
}

/**
 * Schedule the daily reminder notification
 * Notification only fires if there are words due for review
 */
export async function scheduleDailyReminder(settings: ReminderSettings): Promise<void> {
  // Cancel any existing reminder first
  await cancelDailyReminder();

  if (!settings.enabled) {
    return;
  }

  // Check if we have permission
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    return;
  }

  // Get words due count for the notification content
  const wordsDue = await getWordsDueForReviewCount();

  // Only schedule if there are words to review
  if (wordsDue === 0) {
    return;
  }

  // Create the trigger for daily notification at specified time
  const trigger: Notifications.DailyTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.DAILY,
    hour: settings.hour,
    minute: settings.minute,
  };

  // Schedule the notification
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_ID,
    content: {
      title: 'Time to Practice Dutch! 🇳🇱',
      body: `You have ${wordsDue} word${wordsDue !== 1 ? 's' : ''} to review today!`,
      sound: true,
    },
    trigger,
  });
}

/**
 * Cancel the daily reminder notification
 */
export async function cancelDailyReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
}

/**
 * Update reminder settings and reschedule notification
 */
export async function updateReminder(settings: ReminderSettings): Promise<void> {
  await saveReminderSettings(settings);
  await scheduleDailyReminder(settings);
}

/**
 * Initialize reminders on app startup
 * Reschedules reminder based on saved settings
 */
export async function initializeReminders(): Promise<void> {
  const settings = await getReminderSettings();
  if (settings.enabled) {
    await scheduleDailyReminder(settings);
  }
}

/**
 * Format time for display (12-hour format)
 */
export function formatReminderTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  const displayMinute = minute.toString().padStart(2, '0');
  return `${displayHour}:${displayMinute} ${period}`;
}
