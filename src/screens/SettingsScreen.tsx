import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, Switch, Alert, Platform, StyleSheet, Pressable } from 'react-native';
import { Box, Text, VStack, HStack, Divider } from '@gluestack-ui/themed';
import { Bell, Clock, ChevronRight, Info } from 'lucide-react-native';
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

export function SettingsScreen() {
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(DEFAULT_REMINDER_SETTINGS.hour);
  const [reminderMinute, setReminderMinute] = useState(DEFAULT_REMINDER_SETTINGS.minute);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load settings on mount
  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [])
  );

  const loadSettings = async () => {
    try {
      const settings = await getReminderSettings();
      setReminderEnabled(settings.enabled);
      setReminderHour(settings.hour);
      setReminderMinute(settings.minute);
    } catch (error) {
      console.error('Failed to load reminder settings:', error);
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
        <HStack space="sm" alignItems="flex-start" px="$2">
          <Info size={16} color="#6b7280" />
          <Text fontSize="$sm" color="$coolGray500" flex={1}>
            Notifications only appear when you have words due for review.
          </Text>
        </HStack>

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
});
