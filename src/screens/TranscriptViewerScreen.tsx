import { useState, useEffect, useRef, useCallback } from 'react';
import { ScrollView, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { Play, Pause, FileText, AlertCircle } from 'lucide-react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { getRecordingById, getTranscriptByRecordingId } from '../services/database';
import type { Recording, Transcript, TranscriptSegment } from '../types/database';

type TranscriptViewerRouteProp = RouteProp<RootStackParamList, 'TranscriptViewer'>;

/**
 * Format milliseconds to MM:SS display
 */
function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * TranscriptViewerScreen
 *
 * Displays transcript with timestamps and audio playback controls.
 * Highlights current segment during playback.
 * Tap segment to jump to that point in audio.
 */
export function TranscriptViewerScreen() {
  const route = useRoute<TranscriptViewerRouteProp>();
  const { recordingId } = route.params;

  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);

  // Audio playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(-1);

  // Audio refs
  const soundRef = useRef<Audio.Sound | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const segmentRefs = useRef<Map<number, { y: number }>>(new Map());

  /**
   * Load recording and transcript data
   */
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const recordingData = await getRecordingById(recordingId);
      if (!recordingData) {
        setError('Recording not found');
        return;
      }
      setRecording(recordingData);
      setDuration(recordingData.duration_ms);

      const transcriptData = await getTranscriptByRecordingId(recordingId);
      if (!transcriptData) {
        setError('No transcript found for this recording');
        return;
      }
      setTranscript(transcriptData);

      // Parse segments from JSON
      try {
        const parsedSegments = JSON.parse(transcriptData.segments_json) as TranscriptSegment[];
        setSegments(parsedSegments);
      } catch {
        // If segments fail to parse, create one segment from full text
        setSegments([{
          text: transcriptData.full_text,
          startTimeMs: 0,
          endTimeMs: recordingData.duration_ms,
          confidence: 1,
        }]);
      }
    } catch (err) {
      setError('Failed to load transcript');
      console.error('Error loading transcript:', err);
    } finally {
      setLoading(false);
    }
  }, [recordingId]);

  /**
   * Find the segment index for a given position
   */
  const findCurrentSegment = useCallback((positionMs: number): number => {
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      if (positionMs >= segment.startTimeMs && positionMs < segment.endTimeMs) {
        return i;
      }
    }
    return -1;
  }, [segments]);

  /**
   * Handle playback status update
   */
  const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;

    setCurrentPosition(status.positionMillis);
    setIsPlaying(status.isPlaying);

    // Update current segment
    const segmentIndex = findCurrentSegment(status.positionMillis);
    if (segmentIndex !== currentSegmentIndex) {
      setCurrentSegmentIndex(segmentIndex);
    }

    // Check if playback finished
    if (status.didJustFinish) {
      setIsPlaying(false);
      setCurrentPosition(0);
      setCurrentSegmentIndex(-1);
    }
  }, [findCurrentSegment, currentSegmentIndex]);

  /**
   * Initialize audio player
   */
  const initializeAudio = useCallback(async () => {
    if (!recording) return;

    try {
      // Set audio mode for playback
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      // Unload existing sound if any
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
      }

      // Create new sound
      const { sound } = await Audio.Sound.createAsync(
        { uri: recording.file_path },
        { shouldPlay: false },
        onPlaybackStatusUpdate
      );

      soundRef.current = sound;
    } catch (err) {
      console.error('Error initializing audio:', err);
      setError('Failed to load audio file');
    }
  }, [recording, onPlaybackStatusUpdate]);

  /**
   * Toggle play/pause
   */
  const togglePlayPause = async () => {
    if (!soundRef.current) {
      await initializeAudio();
      if (!soundRef.current) return;
    }

    if (isPlaying) {
      await soundRef.current.pauseAsync();
    } else {
      await soundRef.current.playAsync();
    }
  };

  /**
   * Seek to a specific position
   */
  const seekToPosition = async (positionMs: number) => {
    if (!soundRef.current) {
      await initializeAudio();
      if (!soundRef.current) return;
    }

    await soundRef.current.setPositionAsync(positionMs);
    setCurrentPosition(positionMs);

    // Update current segment
    const segmentIndex = findCurrentSegment(positionMs);
    setCurrentSegmentIndex(segmentIndex);
  };

  /**
   * Handle segment tap - jump to that point in audio
   */
  const handleSegmentTap = async (segment: TranscriptSegment, index: number) => {
    await seekToPosition(segment.startTimeMs);
    setCurrentSegmentIndex(index);

    // Start playing if not already
    if (!isPlaying && soundRef.current) {
      await soundRef.current.playAsync();
    }
  };

  // Load data on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Initialize audio when recording is loaded
  useEffect(() => {
    if (recording) {
      initializeAudio();
    }
  }, [recording, initializeAudio]);

  // Cleanup on unmount or screen blur
  useFocusEffect(
    useCallback(() => {
      return () => {
        if (soundRef.current) {
          soundRef.current.stopAsync();
          soundRef.current.unloadAsync();
          soundRef.current = null;
        }
      };
    }, [])
  );

  // Calculate progress percentage
  const progressPercent = duration > 0 ? (currentPosition / duration) * 100 : 0;

  // Loading state
  if (loading) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" alignItems="center" justifyContent="center">
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text color="$coolGray600" marginTop="$4">Loading transcript...</Text>
      </Box>
    );
  }

  // Error state
  if (error || !transcript) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" padding="$4">
        <VStack flex={1} alignItems="center" justifyContent="center" space="md">
          <Box backgroundColor="$red100" padding="$4" borderRadius="$full">
            <AlertCircle size={48} color="#dc2626" />
          </Box>
          <Heading size="lg" color="$coolGray900">Error</Heading>
          <Text color="$coolGray600" textAlign="center">
            {error || 'No transcript found'}
          </Text>
        </VStack>
      </Box>
    );
  }

  return (
    <Box flex={1} backgroundColor="$coolGray100">
      {/* Audio Player Controls */}
      <Box
        backgroundColor="$white"
        paddingHorizontal="$4"
        paddingVertical="$3"
        borderBottomWidth={1}
        borderBottomColor="$coolGray200"
        shadowColor="$black"
        shadowOffset={{ width: 0, height: 2 }}
        shadowOpacity={0.05}
        shadowRadius={4}
        sx={{ elevation: 2 }}
      >
        {/* Title */}
        {recording?.title && (
          <Text
            fontSize="$md"
            fontWeight="$semibold"
            color="$coolGray900"
            marginBottom="$2"
            numberOfLines={1}
          >
            {recording.title}
          </Text>
        )}

        {/* Progress Bar */}
        <Pressable
          onPress={(e) => {
            // Calculate position based on press location
            const { locationX, target } = e.nativeEvent;
            // @ts-ignore - getting width from native event
            const width = e.nativeEvent.target?.clientWidth || 300;
            const percent = locationX / width;
            const newPosition = percent * duration;
            seekToPosition(Math.max(0, Math.min(newPosition, duration)));
          }}
        >
          <Box
            height={6}
            backgroundColor="$coolGray200"
            borderRadius="$full"
            overflow="hidden"
          >
            <Box
              height="100%"
              backgroundColor="$indigo500"
              borderRadius="$full"
              width={`${progressPercent}%`}
            />
          </Box>
        </Pressable>

        {/* Time Display and Play Button */}
        <HStack alignItems="center" justifyContent="space-between" marginTop="$3">
          <Text fontSize="$sm" color="$coolGray500">
            {formatTime(currentPosition)} / {formatTime(duration)}
          </Text>

          <Pressable
            onPress={togglePlayPause}
            style={({ pressed }) => [
              styles.playButton,
              pressed && styles.playButtonPressed,
            ]}
          >
            {isPlaying ? (
              <Pause size={24} color="#ffffff" />
            ) : (
              <Play size={24} color="#ffffff" style={{ marginLeft: 2 }} />
            )}
          </Pressable>
        </HStack>
      </Box>

      {/* Transcript Content */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
      >
        {segments.length > 0 ? (
          <VStack space="sm" padding="$4">
            {segments.map((segment, index) => (
              <Pressable
                key={index}
                onPress={() => handleSegmentTap(segment, index)}
                style={({ pressed }) => [
                  styles.segmentContainer,
                  currentSegmentIndex === index && styles.segmentHighlighted,
                  pressed && styles.segmentPressed,
                ]}
              >
                {/* Timestamp */}
                <Text style={styles.timestamp}>
                  {formatTime(segment.startTimeMs)}
                </Text>

                {/* Segment Text */}
                <Text
                  style={[
                    styles.segmentText,
                    currentSegmentIndex === index && styles.segmentTextHighlighted,
                  ]}
                >
                  {segment.text}
                </Text>
              </Pressable>
            ))}
          </VStack>
        ) : (
          // Fallback: Display full text if no segments
          <Box padding="$4">
            <Text fontSize="$md" color="$coolGray800" lineHeight={24}>
              {transcript.full_text}
            </Text>
          </Box>
        )}

        {/* Bottom padding for safe area */}
        <Box height={40} />
      </ScrollView>
    </Box>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  playButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  segmentContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentHighlighted: {
    borderColor: '#4f46e5',
    backgroundColor: '#eef2ff',
  },
  segmentPressed: {
    opacity: 0.7,
  },
  timestamp: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 4,
  },
  segmentText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  segmentTextHighlighted: {
    color: '#3730a3',
    fontWeight: '500',
  },
});
