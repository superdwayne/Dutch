import { useState, useCallback } from 'react';
import { Box, Text, VStack, HStack, Heading, Pressable } from '@gluestack-ui/themed';
import { FlatList, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FolderOpen, FileAudio, Clock, Trash2, FileText, AlertCircle, ChevronRight } from 'lucide-react-native';
import { getExternalRecordingsWithStatus, deleteRecording, type RecordingWithTranscriptStatus } from '../services/database';
import type { RootStackParamList } from '../navigation/RootNavigator';
import * as FileSystem from 'expo-file-system';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'AudioLibrary'>;

/**
 * Transcription status indicator
 */
type TranscriptionStatus = 'complete' | 'pending' | 'failed';

/**
 * Format duration in milliseconds to human-readable string
 */
function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes === 0) {
    return `${seconds}s`;
  }

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Format date to readable string
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}

/**
 * Get transcription status for a recording
 */
function getTranscriptionStatus(recording: RecordingWithTranscriptStatus): TranscriptionStatus {
  if (recording.hasTranscript) {
    return 'complete';
  }
  // For now, we treat non-transcribed as pending
  // A 'failed' status would require tracking transcription attempts
  return 'pending';
}

/**
 * Status badge component
 */
function StatusBadge({ status }: { status: TranscriptionStatus }) {
  const config = {
    complete: { bg: '$green100', color: '#16a34a', text: 'Transcribed', icon: FileText },
    pending: { bg: '$amber100', color: '#d97706', text: 'Pending', icon: Clock },
    failed: { bg: '$red100', color: '#dc2626', text: 'Failed', icon: AlertCircle },
  };

  const { bg, color, text, icon: Icon } = config[status];

  return (
    <HStack
      backgroundColor={bg}
      paddingHorizontal="$2"
      paddingVertical="$1"
      borderRadius="$full"
      alignItems="center"
      space="xs"
    >
      <Icon size={12} color={color} />
      <Text fontSize="$xs" color={color} fontWeight="$medium">
        {text}
      </Text>
    </HStack>
  );
}

/**
 * Audio file item component
 */
function AudioFileItem({
  recording,
  onPress,
  onDelete,
}: {
  recording: RecordingWithTranscriptStatus;
  onPress: () => void;
  onDelete: () => void;
}) {
  const status = getTranscriptionStatus(recording);
  const title = recording.title || recording.original_filename || `Audio ${recording.id}`;
  const canNavigate = status === 'complete';

  return (
    <Pressable onPress={canNavigate ? onPress : undefined}>
      {({ pressed }) => (
        <Box
          backgroundColor={pressed && canNavigate ? '$coolGray50' : 'white'}
          borderRadius="$lg"
          padding="$4"
          marginBottom="$3"
          shadowColor="$black"
          shadowOffset={{ width: 0, height: 1 }}
          shadowOpacity={0.05}
          shadowRadius={2}
          sx={{ elevation: 1 }}
        >
          <HStack alignItems="center" space="md">
            {/* Audio icon */}
            <Box
              backgroundColor="$purple100"
              padding="$3"
              borderRadius="$lg"
            >
              <FileAudio size={24} color="#7c3aed" />
            </Box>

            {/* File info */}
            <VStack flex={1} space="xs">
              <Text
                fontSize="$md"
                fontWeight="$semibold"
                color="$coolGray900"
                numberOfLines={1}
              >
                {title}
              </Text>

              <HStack alignItems="center" space="sm">
                <HStack alignItems="center" space="xs">
                  <Clock size={12} color="#6b7280" />
                  <Text fontSize="$xs" color="$coolGray500">
                    {formatDuration(recording.duration_ms)}
                  </Text>
                </HStack>

                <Text fontSize="$xs" color="$coolGray400">•</Text>

                <Text fontSize="$xs" color="$coolGray500">
                  {formatDate(recording.created_at)}
                </Text>
              </HStack>

              {recording.description && (
                <Text
                  fontSize="$xs"
                  color="$coolGray500"
                  numberOfLines={1}
                  marginTop="$1"
                >
                  {recording.description}
                </Text>
              )}
            </VStack>

            {/* Status and actions */}
            <VStack alignItems="flex-end" space="sm">
              <StatusBadge status={status} />

              <HStack alignItems="center" space="sm">
                {/* Delete button */}
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation?.();
                    onDelete();
                  }}
                  hitSlop={8}
                >
                  {({ pressed: deletePressed }) => (
                    <Box
                      padding="$2"
                      borderRadius="$full"
                      backgroundColor={deletePressed ? '$red100' : 'transparent'}
                    >
                      <Trash2 size={18} color={deletePressed ? '#dc2626' : '#9ca3af'} />
                    </Box>
                  )}
                </Pressable>

                {/* Navigate arrow (only if transcribed) */}
                {canNavigate && (
                  <ChevronRight size={20} color="#9ca3af" />
                )}
              </HStack>
            </VStack>
          </HStack>
        </Box>
      )}
    </Pressable>
  );
}

/**
 * Empty state component
 */
function EmptyState() {
  return (
    <VStack flex={1} alignItems="center" justifyContent="center" padding="$8">
      <Box
        backgroundColor="$purple100"
        padding="$6"
        borderRadius="$full"
        marginBottom="$4"
      >
        <FolderOpen size={48} color="#7c3aed" />
      </Box>

      <Heading size="lg" color="$coolGray900" marginBottom="$2">
        No Audio Files
      </Heading>

      <Text
        color="$coolGray600"
        textAlign="center"
        fontSize="$sm"
        maxWidth={280}
      >
        Upload audio files like podcasts or lessons to transcribe them and extract vocabulary.
      </Text>
    </VStack>
  );
}

/**
 * Audio Library Screen - Manage uploaded audio files
 */
export function AudioLibraryScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [recordings, setRecordings] = useState<RecordingWithTranscriptStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);

  /**
   * Load recordings from database
   */
  const loadRecordings = useCallback(async () => {
    try {
      // getExternalRecordingsWithStatus already sorts by created_at DESC (newest first)
      const data = await getExternalRecordingsWithStatus();
      setRecordings(data);
    } catch (error) {
      console.error('Error loading recordings:', error);
      Alert.alert('Error', 'Failed to load audio files.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload when screen gains focus
  useFocusEffect(
    useCallback(() => {
      loadRecordings();
    }, [loadRecordings])
  );

  /**
   * Handle delete recording
   */
  const handleDelete = useCallback(async (recording: RecordingWithTranscriptStatus) => {
    Alert.alert(
      'Delete Audio',
      `Are you sure you want to delete "${recording.title || recording.original_filename || 'this audio file'}"? This will also delete the transcript if one exists.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(recording.id);
            try {
              // Delete the actual audio file
              try {
                await FileSystem.deleteAsync(recording.file_path, { idempotent: true });
              } catch (fileError) {
                // File may not exist, continue with database deletion
                console.warn('Could not delete audio file:', fileError);
              }

              // Delete from database (cascades to transcript via foreign key)
              await deleteRecording(recording.id);

              // Update local state
              setRecordings(prev => prev.filter(r => r.id !== recording.id));
            } catch (error) {
              console.error('Error deleting recording:', error);
              Alert.alert('Error', 'Failed to delete the audio file.');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  }, []);

  /**
   * Handle navigate to transcript viewer
   */
  const handleNavigateToTranscript = useCallback((recording: RecordingWithTranscriptStatus) => {
    if (recording.hasTranscript) {
      navigation.navigate('TranscriptViewer', { recordingId: recording.id });
    }
  }, [navigation]);

  /**
   * Render audio file item
   */
  const renderItem = useCallback(({ item }: { item: RecordingWithTranscriptStatus }) => {
    const isDeleting = deleting === item.id;

    if (isDeleting) {
      return (
        <Box
          backgroundColor="white"
          borderRadius="$lg"
          padding="$4"
          marginBottom="$3"
          alignItems="center"
          justifyContent="center"
          height={80}
        >
          <ActivityIndicator size="small" color="#7c3aed" />
        </Box>
      );
    }

    return (
      <AudioFileItem
        recording={item}
        onPress={() => handleNavigateToTranscript(item)}
        onDelete={() => handleDelete(item)}
      />
    );
  }, [deleting, handleNavigateToTranscript, handleDelete]);

  if (loading) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" alignItems="center" justifyContent="center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </Box>
    );
  }

  if (recordings.length === 0) {
    return (
      <Box flex={1} backgroundColor="$coolGray100">
        <EmptyState />
      </Box>
    );
  }

  return (
    <Box flex={1} backgroundColor="$coolGray100">
      {/* Header with count */}
      <Box paddingHorizontal="$4" paddingTop="$4" paddingBottom="$2">
        <Text fontSize="$sm" color="$coolGray500">
          {recordings.length} {recordings.length === 1 ? 'audio file' : 'audio files'}
        </Text>
      </Box>

      {/* Audio files list */}
      <FlatList
        data={recordings}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </Box>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
});
