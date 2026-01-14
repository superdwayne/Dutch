import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Pressable, StyleSheet, Alert } from 'react-native';
import { Box, Text, HStack, VStack } from '@gluestack-ui/themed';
import { Mic, Square, Play, Pause, Trash2 } from 'lucide-react-native';
import { Audio } from 'expo-av';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import * as FileSystem from 'expo-file-system';

const MAX_RECORDING_DURATION_MS = 10000; // 10 seconds max

interface PronunciationRecorderProps {
  onRecordingComplete?: (uri: string, durationMs: number) => void;
  onRecordingDeleted?: () => void;
  wordId?: number;
}

interface RecordingState {
  uri: string;
  durationMs: number;
}

export function PronunciationRecorder({
  onRecordingComplete,
  onRecordingDeleted,
  wordId,
}: PronunciationRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [savedRecording, setSavedRecording] = useState<RecordingState | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [playbackPosition, setPlaybackPosition] = useState(0);

  const soundRef = useRef<Audio.Sound | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStartRef = useRef<number>(0);

  // Animation for pulsing recording indicator
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.6);

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  // Start pulsing animation when recording
  useEffect(() => {
    if (isRecording) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.4, { duration: 600, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.2, { duration: 600, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.6, { duration: 600, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(pulseScale);
      cancelAnimation(pulseOpacity);
      pulseScale.value = withTiming(1, { duration: 200 });
      pulseOpacity.value = withTiming(0.6, { duration: 200 });
    }
  }, [isRecording, pulseScale, pulseOpacity]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
      if (recording) {
        recording.stopAndUnloadAsync();
      }
    };
  }, [recording]);

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant microphone permission to record your pronunciation.',
          [{ text: 'OK' }]
        );
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  };

  const startRecording = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      // Configure audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Create and start recording
      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setIsRecording(true);
      setRecordingDuration(0);
      recordingStartRef.current = Date.now();

      // Update duration timer
      recordingTimerRef.current = setInterval(() => {
        const elapsed = Date.now() - recordingStartRef.current;
        setRecordingDuration(elapsed);

        // Auto-stop at max duration
        if (elapsed >= MAX_RECORDING_DURATION_MS) {
          stopRecording();
        }
      }, 100);
    } catch (error) {
      console.error('Error starting recording:', error);
      Alert.alert('Recording Error', 'Failed to start recording. Please try again.');
    }
  };

  const stopRecording = useCallback(async () => {
    if (!recording) return;

    // Clear timer
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    try {
      setIsRecording(false);

      // Stop recording and get URI
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      const durationMs = Date.now() - recordingStartRef.current;

      setRecording(null);

      if (uri) {
        // Save recording info
        const recordingState: RecordingState = {
          uri,
          durationMs: Math.min(durationMs, MAX_RECORDING_DURATION_MS),
        };
        setSavedRecording(recordingState);

        // Notify parent
        onRecordingComplete?.(uri, recordingState.durationMs);
      }

      // Reset audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });
    } catch (error) {
      console.error('Error stopping recording:', error);
      Alert.alert('Recording Error', 'Failed to save recording. Please try again.');
    }
  }, [recording, onRecordingComplete]);

  // Auto-stop recording when max duration is reached
  useEffect(() => {
    if (recordingDuration >= MAX_RECORDING_DURATION_MS && isRecording) {
      stopRecording();
    }
  }, [recordingDuration, isRecording, stopRecording]);

  const playRecording = async () => {
    if (!savedRecording) return;

    try {
      // Unload previous sound if exists
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }

      // Load and play the recording
      const { sound } = await Audio.Sound.createAsync(
        { uri: savedRecording.uri },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded) {
            setPlaybackPosition(status.positionMillis);
            if (status.didJustFinish) {
              setIsPlaying(false);
              setPlaybackPosition(0);
            }
          }
        }
      );

      soundRef.current = sound;
      setIsPlaying(true);
    } catch (error) {
      console.error('Error playing recording:', error);
      Alert.alert('Playback Error', 'Failed to play recording.');
    }
  };

  const pausePlayback = async () => {
    if (soundRef.current) {
      await soundRef.current.pauseAsync();
      setIsPlaying(false);
    }
  };

  const deleteRecording = async () => {
    Alert.alert(
      'Delete Recording',
      'Are you sure you want to delete this recording?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            // Stop playback if playing
            if (soundRef.current) {
              await soundRef.current.unloadAsync();
              soundRef.current = null;
            }

            // Delete file from storage
            if (savedRecording?.uri) {
              try {
                await FileSystem.deleteAsync(savedRecording.uri, { idempotent: true });
              } catch (error) {
                console.error('Error deleting file:', error);
              }
            }

            setSavedRecording(null);
            setIsPlaying(false);
            setPlaybackPosition(0);
            onRecordingDeleted?.();
          },
        },
      ]
    );
  };

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return `${seconds}.${tenths}s`;
  };

  const remainingTime = MAX_RECORDING_DURATION_MS - recordingDuration;
  const progressPercent = (recordingDuration / MAX_RECORDING_DURATION_MS) * 100;

  return (
    <VStack space="md" alignItems="center">
      {/* Recording Controls */}
      {!savedRecording ? (
        <VStack space="sm" alignItems="center">
          {/* Recording Button with Pulse Animation */}
          <Box alignItems="center" justifyContent="center" style={styles.buttonContainer}>
            {/* Pulse ring (only visible when recording) */}
            {isRecording && (
              <Animated.View style={[styles.pulseRing, pulseAnimatedStyle]} />
            )}

            {/* Main button */}
            <Pressable
              onPress={isRecording ? stopRecording : startRecording}
              style={({ pressed }) => [
                styles.recordButton,
                isRecording ? styles.recordButtonActive : styles.recordButtonInactive,
                pressed && styles.buttonPressed,
              ]}
            >
              {isRecording ? (
                <Square size={32} color="#ffffff" fill="#ffffff" />
              ) : (
                <Mic size={32} color="#ffffff" />
              )}
            </Pressable>
          </Box>

          {/* Recording Status */}
          {isRecording ? (
            <VStack space="xs" alignItems="center">
              <HStack space="sm" alignItems="center">
                <Box style={styles.recordingDot} />
                <Text color="$red500" fontWeight="$semibold">
                  Recording...
                </Text>
              </HStack>

              {/* Duration display */}
              <Text color="$coolGray600" fontSize="$sm">
                {formatDuration(recordingDuration)} / {formatDuration(MAX_RECORDING_DURATION_MS)}
              </Text>

              {/* Progress bar */}
              <Box style={styles.progressBarContainer}>
                <Box
                  style={[
                    styles.progressBar,
                    { width: `${progressPercent}%` },
                  ]}
                />
              </Box>

              {/* Remaining time warning */}
              {remainingTime <= 3000 && (
                <Text color="$orange500" fontSize="$xs">
                  {Math.ceil(remainingTime / 1000)} seconds remaining
                </Text>
              )}
            </VStack>
          ) : (
            <Text color="$coolGray500" fontSize="$sm">
              Tap the microphone to record
            </Text>
          )}
        </VStack>
      ) : (
        /* Playback Controls */
        <VStack space="md" alignItems="center" width="100%">
          <Box
            backgroundColor="$coolGray100"
            borderRadius="$lg"
            padding="$4"
            width="100%"
          >
            <HStack space="md" alignItems="center" justifyContent="center">
              {/* Play/Pause Button */}
              <Pressable
                onPress={isPlaying ? pausePlayback : playRecording}
                style={({ pressed }) => [
                  styles.playButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                {isPlaying ? (
                  <Pause size={28} color="#4f46e5" />
                ) : (
                  <Play size={28} color="#4f46e5" fill="#4f46e5" />
                )}
              </Pressable>

              {/* Duration info */}
              <VStack flex={1}>
                <Text color="$coolGray700" fontWeight="$medium">
                  Your Recording
                </Text>
                <Text color="$coolGray500" fontSize="$sm">
                  Duration: {formatDuration(savedRecording.durationMs)}
                </Text>
              </VStack>

              {/* Delete Button */}
              <Pressable
                onPress={deleteRecording}
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Trash2 size={24} color="#ef4444" />
              </Pressable>
            </HStack>

            {/* Playback progress */}
            {isPlaying && (
              <Box marginTop="$2">
                <Box style={styles.progressBarContainer}>
                  <Box
                    style={[
                      styles.progressBarPlayback,
                      {
                        width: `${(playbackPosition / savedRecording.durationMs) * 100}%`,
                      },
                    ]}
                  />
                </Box>
              </Box>
            )}
          </Box>

          {/* Re-record option */}
          <Pressable
            onPress={() => {
              setSavedRecording(null);
              onRecordingDeleted?.();
            }}
            style={({ pressed }) => [
              styles.reRecordButton,
              pressed && { opacity: 0.7 },
            ]}
          >
            <HStack space="xs" alignItems="center">
              <Mic size={16} color="#4f46e5" />
              <Text color="$indigo600" fontSize="$sm" fontWeight="$medium">
                Record Again
              </Text>
            </HStack>
          </Pressable>
        </VStack>
      )}
    </VStack>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    width: 100,
    height: 100,
    position: 'relative',
  },
  pulseRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#ef4444',
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    left: 10,
    top: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  recordButtonInactive: {
    backgroundColor: '#4f46e5',
  },
  recordButtonActive: {
    backgroundColor: '#ef4444',
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  progressBarContainer: {
    width: 200,
    height: 4,
    backgroundColor: '#e5e5e5',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#ef4444',
    borderRadius: 2,
  },
  progressBarPlayback: {
    height: '100%',
    backgroundColor: '#4f46e5',
    borderRadius: 2,
  },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#e0e7ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reRecordButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
});
