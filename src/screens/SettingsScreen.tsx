import React, { useState, useCallback } from 'react';
import { ScrollView, Switch, Alert, Platform, StyleSheet, Pressable, TextInput } from 'react-native';
import { Box, Text, VStack, HStack, Divider } from '@gluestack-ui/themed';
import { Bell, Clock, ChevronRight, Info, Hash, RotateCcw, Key, Check, X, Languages } from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import {
  getReminderSettings,
  updateReminder,
  formatReminderTime,
  requestNotificationPermissions,
  ReminderSettings,
  DEFAULT_REMINDER_SETTINGS,
} from '../services/notifications';
import {
  getQuizLength,
  saveQuizLength,
  getAppVersion,
  QUIZ_LENGTH_OPTIONS,
  type QuizLength,
} from '../services/settings';
import { resetAllProgress } from '../services/database';
import { hasApiKey, saveApiKey, deleteApiKey } from '../services/speechToText';
import {
  hasTranslationApiKey,
  saveTranslationApiKey,
  deleteTranslationApiKey,
} from '../services/translation';

export function SettingsScreen() {
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(DEFAULT_REMINDER_SETTINGS.hour);
  const [reminderMinute, setReminderMinute] = useState(DEFAULT_REMINDER_SETTINGS.minute);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [quizLength, setQuizLength] = useState<QuizLength>(10);
  const [showQuizLengthPicker, setShowQuizLengthPicker] = useState(false);
  const [loading, setLoading] = useState(true);

  // Speech API Key state
  const [hasStoredApiKey, setHasStoredApiKey] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [savingApiKey, setSavingApiKey] = useState(false);

  // Translation API Key state
  const [hasStoredTranslationKey, setHasStoredTranslationKey] = useState(false);
  const [showTranslationKeyInput, setShowTranslationKeyInput] = useState(false);
  const [translationKeyInput, setTranslationKeyInput] = useState('');
  const [savingTranslationKey, setSavingTranslationKey] = useState(false);

  const appVersion = getAppVersion();

  // Load settings on mount
  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [])
  );

  const loadSettings = async () => {
    try {
      const [reminderSettings, savedQuizLength, apiKeyConfigured, translationKeyConfigured] = await Promise.all([
        getReminderSettings(),
        getQuizLength(),
        hasApiKey(),
        hasTranslationApiKey(),
      ]);

      setReminderEnabled(reminderSettings.enabled);
      setReminderHour(reminderSettings.hour);
      setReminderMinute(reminderSettings.minute);
      setQuizLength(savedQuizLength);
      setHasStoredApiKey(apiKeyConfigured);
      setHasStoredTranslationKey(translationKeyConfigured);
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleReminder = async (value: boolean) => {
    if (value) {
      // Request permissions when enabling
      const hasPermission = await requestNotificationPermissions();
      if (!hasPermission) {
        Alert.alert(
          'Permission Required',
          'Please enable notifications in your device settings to receive daily reminders.',
          [{ text: 'OK' }]
        );
        return;
      }
    }

    setReminderEnabled(value);

    const settings: ReminderSettings = {
      enabled: value,
      hour: reminderHour,
      minute: reminderMinute,
    };

    await updateReminder(settings);
  };

  const handleTimeChange = async (event: DateTimePickerEvent, selectedDate?: Date) => {
    // On Android, dismiss the picker
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }

    if (event.type === 'set' && selectedDate) {
      const hour = selectedDate.getHours();
      const minute = selectedDate.getMinutes();

      setReminderHour(hour);
      setReminderMinute(minute);

      // Update reminder with new time
      const settings: ReminderSettings = {
        enabled: reminderEnabled,
        hour,
        minute,
      };

      await updateReminder(settings);

      // On iOS, keep picker open until dismissed
      if (Platform.OS === 'ios') {
        setShowTimePicker(false);
      }
    } else if (event.type === 'dismissed') {
      setShowTimePicker(false);
    }
  };

  const openTimePicker = () => {
    if (!reminderEnabled) {
      Alert.alert(
        'Enable Reminders First',
        'Please turn on daily reminders before setting the time.',
        [{ text: 'OK' }]
      );
      return;
    }
    setShowTimePicker(true);
  };

  // Create a Date object for the time picker
  const getTimePickerDate = () => {
    const date = new Date();
    date.setHours(reminderHour);
    date.setMinutes(reminderMinute);
    date.setSeconds(0);
    return date;
  };

  const handleQuizLengthSelect = async (length: QuizLength) => {
    setQuizLength(length);
    setShowQuizLengthPicker(false);
    await saveQuizLength(length);
  };

  const handleResetProgress = () => {
    Alert.alert(
      'Reset Progress',
      'Are you sure you want to reset all your learning progress? This will clear all review history and spaced repetition data. Your words will not be deleted.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetAllProgress();
              Alert.alert('Success', 'Your learning progress has been reset.');
            } catch (error) {
              console.error('Failed to reset progress:', error);
              Alert.alert('Error', 'Failed to reset progress. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleSaveApiKey = async () => {
    const trimmedKey = apiKeyInput.trim();
    if (!trimmedKey) {
      Alert.alert('Error', 'Please enter an API key.');
      return;
    }

    setSavingApiKey(true);
    try {
      await saveApiKey(trimmedKey);
      setHasStoredApiKey(true);
      setShowApiKeyInput(false);
      setApiKeyInput('');
      Alert.alert('Success', 'API key saved successfully.');
    } catch (error) {
      console.error('Failed to save API key:', error);
      Alert.alert('Error', 'Failed to save API key. Please try again.');
    } finally {
      setSavingApiKey(false);
    }
  };

  const handleDeleteApiKey = () => {
    Alert.alert(
      'Remove API Key',
      'Are you sure you want to remove your Google Cloud Speech API key? Pronunciation feedback will be disabled.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteApiKey();
              setHasStoredApiKey(false);
              Alert.alert('Success', 'API key removed.');
            } catch (error) {
              console.error('Failed to delete API key:', error);
              Alert.alert('Error', 'Failed to remove API key. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleCancelApiKeyInput = () => {
    setShowApiKeyInput(false);
    setApiKeyInput('');
  };

  const handleSaveTranslationKey = async () => {
    const trimmedKey = translationKeyInput.trim();
    if (!trimmedKey) {
      Alert.alert('Error', 'Please enter an API key.');
      return;
    }

    setSavingTranslationKey(true);
    try {
      await saveTranslationApiKey(trimmedKey);
      setHasStoredTranslationKey(true);
      setShowTranslationKeyInput(false);
      setTranslationKeyInput('');
      Alert.alert('Success', 'Translation API key saved successfully.');
    } catch (error) {
      console.error('Failed to save translation API key:', error);
      Alert.alert('Error', 'Failed to save API key. Please try again.');
    } finally {
      setSavingTranslationKey(false);
    }
  };

  const handleDeleteTranslationKey = () => {
    Alert.alert(
      'Remove API Key',
      'Are you sure you want to remove your Google Cloud Translation API key? Auto-translation of extracted words will be disabled.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTranslationApiKey();
              setHasStoredTranslationKey(false);
              Alert.alert('Success', 'Translation API key removed.');
            } catch (error) {
              console.error('Failed to delete translation API key:', error);
              Alert.alert('Error', 'Failed to remove API key. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleCancelTranslationKeyInput = () => {
    setShowTranslationKeyInput(false);
    setTranslationKeyInput('');
  };

  if (loading) {
    return (
      <Box flex={1} bg="$coolGray50" justifyContent="center" alignItems="center">
        <Text color="$coolGray500">Loading settings...</Text>
      </Box>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Box px="$4" py="$6">
        <Text fontSize="$2xl" fontWeight="$bold" color="$coolGray900" mb="$6">
          Settings
        </Text>

        {/* Notifications Section */}
        <Box bg="$white" borderRadius="$lg" overflow="hidden" mb="$6">
          <Box px="$4" py="$3" bg="$coolGray100">
            <Text fontSize="$sm" fontWeight="$semibold" color="$coolGray600" textTransform="uppercase">
              Notifications
            </Text>
          </Box>

          {/* Daily Reminder Toggle */}
          <Box px="$4" py="$4" borderBottomWidth={1} borderBottomColor="$coolGray100">
            <HStack justifyContent="space-between" alignItems="center">
              <HStack space="md" alignItems="center" flex={1}>
                <Box
                  w="$10"
                  h="$10"
                  borderRadius="$full"
                  bg="$indigo100"
                  justifyContent="center"
                  alignItems="center"
                >
                  <Bell size={20} color="#4f46e5" />
                </Box>
                <VStack flex={1}>
                  <Text fontSize="$md" fontWeight="$medium" color="$coolGray900">
                    Daily Reminder
                  </Text>
                  <Text fontSize="$sm" color="$coolGray500">
                    Get reminded to practice
                  </Text>
                </VStack>
              </HStack>
              <Switch
                value={reminderEnabled}
                onValueChange={handleToggleReminder}
                trackColor={{ false: '#d1d5db', true: '#818cf8' }}
                thumbColor={reminderEnabled ? '#4f46e5' : '#f9fafb'}
              />
            </HStack>
          </Box>

          {/* Reminder Time */}
          <Pressable onPress={openTimePicker}>
            <Box px="$4" py="$4" opacity={reminderEnabled ? 1 : 0.5}>
              <HStack justifyContent="space-between" alignItems="center">
                <HStack space="md" alignItems="center" flex={1}>
                  <Box
                    w="$10"
                    h="$10"
                    borderRadius="$full"
                    bg="$blue100"
                    justifyContent="center"
                    alignItems="center"
                  >
                    <Clock size={20} color="#3b82f6" />
                  </Box>
                  <VStack flex={1}>
                    <Text fontSize="$md" fontWeight="$medium" color="$coolGray900">
                      Reminder Time
                    </Text>
                    <Text fontSize="$sm" color="$coolGray500">
                      {formatReminderTime(reminderHour, reminderMinute)}
                    </Text>
                  </VStack>
                </HStack>
                <ChevronRight size={20} color="#9ca3af" />
              </HStack>
            </Box>
          </Pressable>
        </Box>

        {/* Info Note */}
        <HStack space="sm" alignItems="flex-start" px="$2" mb="$6">
          <Info size={16} color="#6b7280" />
          <Text fontSize="$sm" color="$coolGray500" flex={1}>
            Notifications only appear when you have words due for review.
          </Text>
        </HStack>

        {/* Quiz Settings Section */}
        <Box bg="$white" borderRadius="$lg" overflow="hidden" mb="$6">
          <Box px="$4" py="$3" bg="$coolGray100">
            <Text fontSize="$sm" fontWeight="$semibold" color="$coolGray600" textTransform="uppercase">
              Quiz
            </Text>
          </Box>

          {/* Quiz Length */}
          <Pressable onPress={() => setShowQuizLengthPicker(!showQuizLengthPicker)}>
            <Box px="$4" py="$4">
              <HStack justifyContent="space-between" alignItems="center">
                <HStack space="md" alignItems="center" flex={1}>
                  <Box
                    w="$10"
                    h="$10"
                    borderRadius="$full"
                    bg="$green100"
                    justifyContent="center"
                    alignItems="center"
                  >
                    <Hash size={20} color="#16a34a" />
                  </Box>
                  <VStack flex={1}>
                    <Text fontSize="$md" fontWeight="$medium" color="$coolGray900">
                      Quiz Length
                    </Text>
                    <Text fontSize="$sm" color="$coolGray500">
                      {quizLength} questions per quiz
                    </Text>
                  </VStack>
                </HStack>
                <ChevronRight
                  size={20}
                  color="#9ca3af"
                  style={{ transform: [{ rotate: showQuizLengthPicker ? '90deg' : '0deg' }] }}
                />
              </HStack>
            </Box>
          </Pressable>

          {/* Quiz Length Options */}
          {showQuizLengthPicker && (
            <Box px="$4" pb="$4">
              <HStack space="sm" flexWrap="wrap">
                {QUIZ_LENGTH_OPTIONS.map((length) => (
                  <Pressable
                    key={length}
                    onPress={() => handleQuizLengthSelect(length)}
                  >
                    <Box
                      px="$4"
                      py="$2"
                      borderRadius="$full"
                      bg={quizLength === length ? '$indigo500' : '$coolGray100'}
                      borderWidth={1}
                      borderColor={quizLength === length ? '$indigo500' : '$coolGray200'}
                    >
                      <Text
                        fontSize="$sm"
                        fontWeight="$medium"
                        color={quizLength === length ? '$white' : '$coolGray700'}
                      >
                        {length}
                      </Text>
                    </Box>
                  </Pressable>
                ))}
              </HStack>
            </Box>
          )}
        </Box>

        {/* Speech Recognition Section */}
        <Box bg="$white" borderRadius="$lg" overflow="hidden" mb="$6">
          <Box px="$4" py="$3" bg="$coolGray100">
            <Text fontSize="$sm" fontWeight="$semibold" color="$coolGray600" textTransform="uppercase">
              Pronunciation Feedback
            </Text>
          </Box>

          {/* API Key Status */}
          <Pressable onPress={() => !hasStoredApiKey && setShowApiKeyInput(true)}>
            <Box px="$4" py="$4" borderBottomWidth={showApiKeyInput ? 1 : 0} borderBottomColor="$coolGray100">
              <HStack justifyContent="space-between" alignItems="center">
                <HStack space="md" alignItems="center" flex={1}>
                  <Box
                    w="$10"
                    h="$10"
                    borderRadius="$full"
                    bg={hasStoredApiKey ? '$green100' : '$amber100'}
                    justifyContent="center"
                    alignItems="center"
                  >
                    <Key size={20} color={hasStoredApiKey ? '#16a34a' : '#d97706'} />
                  </Box>
                  <VStack flex={1}>
                    <Text fontSize="$md" fontWeight="$medium" color="$coolGray900">
                      Google Cloud Speech API
                    </Text>
                    <Text fontSize="$sm" color={hasStoredApiKey ? '$green600' : '$amber600'}>
                      {hasStoredApiKey ? 'API key configured' : 'Not configured'}
                    </Text>
                  </VStack>
                </HStack>
                {hasStoredApiKey ? (
                  <Pressable onPress={handleDeleteApiKey}>
                    <Box px="$3" py="$1" borderRadius="$md" bg="$red100">
                      <Text fontSize="$xs" fontWeight="$medium" color="$red600">
                        Remove
                      </Text>
                    </Box>
                  </Pressable>
                ) : (
                  <ChevronRight size={20} color="#9ca3af" />
                )}
              </HStack>
            </Box>
          </Pressable>

          {/* API Key Input */}
          {showApiKeyInput && (
            <Box px="$4" py="$4">
              <VStack space="md">
                <Text fontSize="$sm" color="$coolGray600">
                  Enter your Google Cloud Speech-to-Text API key to enable pronunciation feedback.
                </Text>
                <TextInput
                  style={styles.apiKeyInput}
                  placeholder="Enter API key..."
                  placeholderTextColor="#9ca3af"
                  value={apiKeyInput}
                  onChangeText={setApiKeyInput}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <HStack space="sm" justifyContent="flex-end">
                  <Pressable onPress={handleCancelApiKeyInput} disabled={savingApiKey}>
                    <Box
                      px="$4"
                      py="$2"
                      borderRadius="$md"
                      bg="$coolGray100"
                      flexDirection="row"
                      alignItems="center"
                    >
                      <X size={16} color="#6b7280" />
                      <Text fontSize="$sm" color="$coolGray600" ml="$1">
                        Cancel
                      </Text>
                    </Box>
                  </Pressable>
                  <Pressable onPress={handleSaveApiKey} disabled={savingApiKey || !apiKeyInput.trim()}>
                    <Box
                      px="$4"
                      py="$2"
                      borderRadius="$md"
                      bg={apiKeyInput.trim() ? '$indigo500' : '$coolGray300'}
                      flexDirection="row"
                      alignItems="center"
                      opacity={savingApiKey ? 0.5 : 1}
                    >
                      <Check size={16} color="#ffffff" />
                      <Text fontSize="$sm" color="$white" ml="$1">
                        {savingApiKey ? 'Saving...' : 'Save'}
                      </Text>
                    </Box>
                  </Pressable>
                </HStack>
              </VStack>
            </Box>
          )}
        </Box>

        {/* API Key Info Note */}
        <HStack space="sm" alignItems="flex-start" px="$2" mb="$6">
          <Info size={16} color="#6b7280" />
          <Text fontSize="$sm" color="$coolGray500" flex={1}>
            An API key is required for AI-powered pronunciation feedback. Get one from Google Cloud Console.
          </Text>
        </HStack>

        {/* Translation Section */}
        <Box bg="$white" borderRadius="$lg" overflow="hidden" mb="$6">
          <Box px="$4" py="$3" bg="$coolGray100">
            <Text fontSize="$sm" fontWeight="$semibold" color="$coolGray600" textTransform="uppercase">
              Translation
            </Text>
          </Box>

          {/* Translation API Key Status */}
          <Pressable onPress={() => !hasStoredTranslationKey && setShowTranslationKeyInput(true)}>
            <Box px="$4" py="$4" borderBottomWidth={showTranslationKeyInput ? 1 : 0} borderBottomColor="$coolGray100">
              <HStack justifyContent="space-between" alignItems="center">
                <HStack space="md" alignItems="center" flex={1}>
                  <Box
                    w="$10"
                    h="$10"
                    borderRadius="$full"
                    bg={hasStoredTranslationKey ? '$green100' : '$amber100'}
                    justifyContent="center"
                    alignItems="center"
                  >
                    <Languages size={20} color={hasStoredTranslationKey ? '#16a34a' : '#d97706'} />
                  </Box>
                  <VStack flex={1}>
                    <Text fontSize="$md" fontWeight="$medium" color="$coolGray900">
                      Google Cloud Translation API
                    </Text>
                    <Text fontSize="$sm" color={hasStoredTranslationKey ? '$green600' : '$amber600'}>
                      {hasStoredTranslationKey ? 'API key configured' : 'Not configured'}
                    </Text>
                  </VStack>
                </HStack>
                {hasStoredTranslationKey ? (
                  <Pressable onPress={handleDeleteTranslationKey}>
                    <Box px="$3" py="$1" borderRadius="$md" bg="$red100">
                      <Text fontSize="$xs" fontWeight="$medium" color="$red600">
                        Remove
                      </Text>
                    </Box>
                  </Pressable>
                ) : (
                  <ChevronRight size={20} color="#9ca3af" />
                )}
              </HStack>
            </Box>
          </Pressable>

          {/* Translation API Key Input */}
          {showTranslationKeyInput && (
            <Box px="$4" py="$4">
              <VStack space="md">
                <Text fontSize="$sm" color="$coolGray600">
                  Enter your Google Cloud Translation API key to enable auto-translation of extracted words.
                </Text>
                <TextInput
                  style={styles.apiKeyInput}
                  placeholder="Enter API key..."
                  placeholderTextColor="#9ca3af"
                  value={translationKeyInput}
                  onChangeText={setTranslationKeyInput}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <HStack space="sm" justifyContent="flex-end">
                  <Pressable onPress={handleCancelTranslationKeyInput} disabled={savingTranslationKey}>
                    <Box
                      px="$4"
                      py="$2"
                      borderRadius="$md"
                      bg="$coolGray100"
                      flexDirection="row"
                      alignItems="center"
                    >
                      <X size={16} color="#6b7280" />
                      <Text fontSize="$sm" color="$coolGray600" ml="$1">
                        Cancel
                      </Text>
                    </Box>
                  </Pressable>
                  <Pressable onPress={handleSaveTranslationKey} disabled={savingTranslationKey || !translationKeyInput.trim()}>
                    <Box
                      px="$4"
                      py="$2"
                      borderRadius="$md"
                      bg={translationKeyInput.trim() ? '$indigo500' : '$coolGray300'}
                      flexDirection="row"
                      alignItems="center"
                      opacity={savingTranslationKey ? 0.5 : 1}
                    >
                      <Check size={16} color="#ffffff" />
                      <Text fontSize="$sm" color="$white" ml="$1">
                        {savingTranslationKey ? 'Saving...' : 'Save'}
                      </Text>
                    </Box>
                  </Pressable>
                </HStack>
              </VStack>
            </Box>
          )}
        </Box>

        {/* Translation API Key Info Note */}
        <HStack space="sm" alignItems="flex-start" px="$2" mb="$6">
          <Info size={16} color="#6b7280" />
          <Text fontSize="$sm" color="$coolGray500" flex={1}>
            An API key is required for auto-translating words extracted from audio transcripts. Get one from Google Cloud Console.
          </Text>
        </HStack>

        {/* Data Section */}
        <Box bg="$white" borderRadius="$lg" overflow="hidden" mb="$6">
          <Box px="$4" py="$3" bg="$coolGray100">
            <Text fontSize="$sm" fontWeight="$semibold" color="$coolGray600" textTransform="uppercase">
              Data
            </Text>
          </Box>

          {/* Reset Progress */}
          <Pressable onPress={handleResetProgress}>
            <Box px="$4" py="$4">
              <HStack justifyContent="space-between" alignItems="center">
                <HStack space="md" alignItems="center" flex={1}>
                  <Box
                    w="$10"
                    h="$10"
                    borderRadius="$full"
                    bg="$red100"
                    justifyContent="center"
                    alignItems="center"
                  >
                    <RotateCcw size={20} color="#dc2626" />
                  </Box>
                  <VStack flex={1}>
                    <Text fontSize="$md" fontWeight="$medium" color="$coolGray900">
                      Reset Progress
                    </Text>
                    <Text fontSize="$sm" color="$coolGray500">
                      Clear all learning history
                    </Text>
                  </VStack>
                </HStack>
                <ChevronRight size={20} color="#9ca3af" />
              </HStack>
            </Box>
          </Pressable>
        </Box>

        {/* About Section */}
        <Box bg="$white" borderRadius="$lg" overflow="hidden" mb="$6">
          <Box px="$4" py="$3" bg="$coolGray100">
            <Text fontSize="$sm" fontWeight="$semibold" color="$coolGray600" textTransform="uppercase">
              About
            </Text>
          </Box>

          <Box px="$4" py="$4">
            <HStack justifyContent="space-between" alignItems="center">
              <Text fontSize="$md" color="$coolGray700">
                App Version
              </Text>
              <Text fontSize="$md" color="$coolGray500">
                {appVersion}
              </Text>
            </HStack>
          </Box>
        </Box>

        {/* Time Picker Modal */}
        {showTimePicker && (
          <DateTimePicker
            value={getTimePickerDate()}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleTimeChange}
          />
        )}
      </Box>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  apiKeyInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1f2937',
    backgroundColor: '#ffffff',
  },
});
