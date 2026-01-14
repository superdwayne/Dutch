import { useCallback, useState, useRef, useEffect } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { Box, Text, VStack, HStack, Heading, Divider } from '@gluestack-ui/themed';
import { Star, Edit3, Trash2, Check, X, BarChart2, Clock, Target, Mic, Play, Pause, Volume2 } from 'lucide-react-native';
import { Audio } from 'expo-av';
import {
  getWordById,
  getWordStats,
  updateWord,
  deleteWord,
  getPronunciationHistoryForWord,
  getAveragePronunciationScore,
} from '../services/database';
import type { Word } from '../types/database';
import type { WordStats, PronunciationHistoryEntry } from '../services/database';
import type { RootStackParamList } from '../navigation/RootNavigator';

const PRIMARY_COLOR = '#4f46e5';
const CUSTOM_BADGE_COLOR = '#f59e0b';
const DANGER_COLOR = '#ef4444';
const PRONUNCIATION_COLOR = '#8b5cf6'; // Purple for pronunciation

type WordDetailNavigationProp = NativeStackNavigationProp<RootStackParamList, 'WordDetail'>;
type WordDetailRouteProp = RouteProp<RootStackParamList, 'WordDetail'>;

interface StatItemProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color?: string;
}

function StatItem({ icon, label, value, color = '#6b7280' }: StatItemProps) {
  return (
    <Box
      backgroundColor="$white"
      borderRadius="$lg"
      padding="$4"
      flex={1}
      alignItems="center"
      shadowColor="$black"
      shadowOffset={{ width: 0, height: 1 }}
      shadowOpacity={0.05}
      shadowRadius={2}
      sx={{ elevation: 1 }}
    >
      <Box marginBottom="$2">{icon}</Box>
      <Text fontSize="$xl" fontWeight="$bold" color={color}>
        {value}
      </Text>
      <Text fontSize="$xs" color="$coolGray500" marginTop="$1">
        {label}
      </Text>
    </Box>
  );
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'Never';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateWithTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getScoreColor(score: number): string {
  if (score >= 90) return '#22c55e'; // Green for perfect
  if (score >= 70) return '#84cc16'; // Lime for good
  if (score >= 50) return '#f59e0b'; // Amber for fair
  return '#ef4444'; // Red for needs practice
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${seconds}s`;
}

export function WordDetailScreen() {
  const navigation = useNavigation<WordDetailNavigationProp>();
  const route = useRoute<WordDetailRouteProp>();
  const wordId = route.params?.wordId;

  const [word, setWord] = useState<Word | null>(null);
  const [stats, setStats] = useState<WordStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editDutch, setEditDutch] = useState('');
  const [editEnglish, setEditEnglish] = useState('');

  // Pronunciation state
  const [pronunciationHistory, setPronunciationHistory] = useState<PronunciationHistoryEntry[]>([]);
  const [averagePronunciationScore, setAveragePronunciationScore] = useState<number | null>(null);
  const [playingRecordingId, setPlayingRecordingId] = useState<number | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        if (!wordId) {
          setIsLoading(false);
          return;
        }

        try {
          setIsLoading(true);
          const [loadedWord, loadedStats, history, avgScore] = await Promise.all([
            getWordById(wordId),
            getWordStats(wordId),
            getPronunciationHistoryForWord(wordId),
            getAveragePronunciationScore(wordId),
          ]);
          setWord(loadedWord);
          setStats(loadedStats);
          setPronunciationHistory(history);
          setAveragePronunciationScore(avgScore);
          if (loadedWord) {
            setEditDutch(loadedWord.dutch);
            setEditEnglish(loadedWord.english);
          }
        } catch (error) {
          console.error('Failed to load word:', error);
        } finally {
          setIsLoading(false);
        }
      }
      loadData();

      // Cleanup sound on unmount
      return () => {
        if (soundRef.current) {
          soundRef.current.unloadAsync();
        }
      };
    }, [wordId])
  );

  const handleEdit = () => {
    if (word) {
      setEditDutch(word.dutch);
      setEditEnglish(word.english);
      setIsEditing(true);
    }
  };

  const handleCancelEdit = () => {
    if (word) {
      setEditDutch(word.dutch);
      setEditEnglish(word.english);
    }
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    if (!word) return;

    const trimmedDutch = editDutch.trim();
    const trimmedEnglish = editEnglish.trim();

    if (!trimmedDutch || !trimmedEnglish) {
      Alert.alert('Error', 'Both Dutch and English fields are required');
      return;
    }

    try {
      await updateWord(word.id, {
        dutch: trimmedDutch,
        english: trimmedEnglish,
      });
      setWord({
        ...word,
        dutch: trimmedDutch,
        english: trimmedEnglish,
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update word:', error);
      Alert.alert('Error', 'Failed to update word');
    }
  };

  const handleDelete = () => {
    if (!word) return;

    Alert.alert(
      'Delete Word',
      `Are you sure you want to delete "${word.dutch}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteWord(word.id);
              navigation.goBack();
            } catch (error) {
              console.error('Failed to delete word:', error);
              Alert.alert('Error', 'Failed to delete word');
            }
          },
        },
      ]
    );
  };

  const handlePlayRecording = async (entry: PronunciationHistoryEntry) => {
    try {
      // If already playing this recording, stop it
      if (playingRecordingId === entry.recording_id) {
        if (soundRef.current) {
          await soundRef.current.stopAsync();
          await soundRef.current.unloadAsync();
          soundRef.current = null;
        }
        setPlayingRecordingId(null);
        return;
      }

      // Stop any currently playing sound
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      // Set audio mode for playback
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      // Load and play the recording
      const { sound } = await Audio.Sound.createAsync(
        { uri: entry.file_path },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) {
            setPlayingRecordingId(null);
            sound.unloadAsync();
            soundRef.current = null;
          }
        }
      );

      soundRef.current = sound;
      setPlayingRecordingId(entry.recording_id);
    } catch (error) {
      console.error('Failed to play recording:', error);
      Alert.alert('Error', 'Failed to play recording');
      setPlayingRecordingId(null);
    }
  };

  if (isLoading) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" alignItems="center" justifyContent="center">
        <Text color="$coolGray500">Loading...</Text>
      </Box>
    );
  }

  if (!word) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" alignItems="center" justifyContent="center">
        <Text color="$coolGray500">Word not found</Text>
      </Box>
    );
  }

  const accuracyColor =
    stats && stats.accuracy >= 80
      ? '#22c55e'
      : stats && stats.accuracy >= 60
      ? '#f59e0b'
      : '#ef4444';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Word Card */}
      <Box
        backgroundColor="$white"
        borderRadius="$xl"
        padding="$5"
        marginBottom="$4"
        shadowColor="$black"
        shadowOffset={{ width: 0, height: 2 }}
        shadowOpacity={0.1}
        shadowRadius={4}
        sx={{ elevation: 3 }}
      >
        {/* Custom badge and category */}
        <HStack justifyContent="space-between" alignItems="center" marginBottom="$3">
          <HStack space="sm" alignItems="center">
            <Box
              backgroundColor="$indigo100"
              borderRadius="$full"
              paddingHorizontal="$3"
              paddingVertical="$1"
            >
              <Text fontSize="$xs" color={PRIMARY_COLOR} fontWeight="$medium">
                {word.category}
              </Text>
            </Box>
            {word.is_custom && (
              <Box
                backgroundColor={CUSTOM_BADGE_COLOR}
                borderRadius="$full"
                paddingHorizontal="$2"
                paddingVertical="$0.5"
              >
                <HStack alignItems="center" space="xs">
                  <Star size={10} color="white" fill="white" />
                  <Text fontSize="$2xs" color="$white" fontWeight="$medium">
                    Custom
                  </Text>
                </HStack>
              </Box>
            )}
          </HStack>
        </HStack>

        {/* Word content */}
        {isEditing ? (
          <VStack space="md">
            <VStack space="xs">
              <Text fontSize="$sm" color="$coolGray600" fontWeight="$medium">
                Dutch
              </Text>
              <TextInput
                style={styles.editInput}
                value={editDutch}
                onChangeText={setEditDutch}
                placeholder="Dutch word"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </VStack>
            <VStack space="xs">
              <Text fontSize="$sm" color="$coolGray600" fontWeight="$medium">
                English
              </Text>
              <TextInput
                style={styles.editInput}
                value={editEnglish}
                onChangeText={setEditEnglish}
                placeholder="English translation"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </VStack>
            <HStack space="md" marginTop="$2">
              <Pressable onPress={handleCancelEdit} style={styles.editButton}>
                {({ pressed }) => (
                  <Box
                    flex={1}
                    backgroundColor={pressed ? '$coolGray200' : '$coolGray100'}
                    borderRadius="$lg"
                    padding="$3"
                    flexDirection="row"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <X size={18} color="#6b7280" />
                    <Text color="$coolGray700" marginLeft="$2" fontWeight="$medium">
                      Cancel
                    </Text>
                  </Box>
                )}
              </Pressable>
              <Pressable onPress={handleSaveEdit} style={styles.editButton}>
                {({ pressed }) => (
                  <Box
                    flex={1}
                    backgroundColor={pressed ? '$indigo600' : PRIMARY_COLOR}
                    borderRadius="$lg"
                    padding="$3"
                    flexDirection="row"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Check size={18} color="white" />
                    <Text color="$white" marginLeft="$2" fontWeight="$medium">
                      Save
                    </Text>
                  </Box>
                )}
              </Pressable>
            </HStack>
          </VStack>
        ) : (
          <VStack>
            <Heading size="2xl" color="$coolGray900">
              {word.dutch}
            </Heading>
            <Text fontSize="$xl" color="$coolGray600" marginTop="$2">
              {word.english}
            </Text>
          </VStack>
        )}
      </Box>

      {/* Learning Statistics */}
      <Box marginBottom="$4">
        <HStack alignItems="center" marginBottom="$3">
          <BarChart2 size={20} color={PRIMARY_COLOR} />
          <Text fontSize="$lg" fontWeight="$semibold" color="$coolGray900" marginLeft="$2">
            Learning Statistics
          </Text>
        </HStack>

        <HStack space="md">
          <StatItem
            icon={<Target size={24} color={accuracyColor} />}
            label="Accuracy"
            value={stats ? `${stats.accuracy}%` : '0%'}
            color={accuracyColor}
          />
          <StatItem
            icon={<BarChart2 size={24} color={PRIMARY_COLOR} />}
            label="Times Reviewed"
            value={stats?.timesReviewed ?? 0}
            color={PRIMARY_COLOR}
          />
        </HStack>

        <Box
          backgroundColor="$white"
          borderRadius="$lg"
          padding="$4"
          marginTop="$3"
          shadowColor="$black"
          shadowOffset={{ width: 0, height: 1 }}
          shadowOpacity={0.05}
          shadowRadius={2}
          sx={{ elevation: 1 }}
        >
          <HStack alignItems="center">
            <Clock size={18} color="#6b7280" />
            <Text fontSize="$sm" color="$coolGray600" marginLeft="$2">
              Last reviewed:
            </Text>
            <Text fontSize="$sm" color="$coolGray900" fontWeight="$medium" marginLeft="$1">
              {formatDate(stats?.lastReviewed ?? null)}
            </Text>
          </HStack>
          {stats && stats.timesReviewed > 0 && (
            <HStack alignItems="center" marginTop="$2">
              <Check size={18} color="#22c55e" />
              <Text fontSize="$sm" color="$coolGray600" marginLeft="$2">
                Correct answers:
              </Text>
              <Text fontSize="$sm" color="$coolGray900" fontWeight="$medium" marginLeft="$1">
                {stats.timesCorrect} of {stats.timesReviewed}
              </Text>
            </HStack>
          )}
        </Box>
      </Box>

      {/* Pronunciation History */}
      {pronunciationHistory.length > 0 && (
        <Box marginBottom="$4">
          <HStack alignItems="center" marginBottom="$3">
            <Mic size={20} color={PRONUNCIATION_COLOR} />
            <Text fontSize="$lg" fontWeight="$semibold" color="$coolGray900" marginLeft="$2">
              Pronunciation History
            </Text>
          </HStack>

          {/* Average Score Card */}
          {averagePronunciationScore !== null && (
            <Box
              backgroundColor="$white"
              borderRadius="$lg"
              padding="$4"
              marginBottom="$3"
              shadowColor="$black"
              shadowOffset={{ width: 0, height: 1 }}
              shadowOpacity={0.05}
              shadowRadius={2}
              sx={{ elevation: 1 }}
            >
              <HStack alignItems="center" justifyContent="space-between">
                <HStack alignItems="center">
                  <Volume2 size={18} color={PRONUNCIATION_COLOR} />
                  <Text fontSize="$sm" color="$coolGray600" marginLeft="$2">
                    Average Score
                  </Text>
                </HStack>
                <HStack alignItems="center">
                  <Box
                    width={80}
                    height={6}
                    backgroundColor="$coolGray200"
                    borderRadius="$full"
                    marginRight="$2"
                    overflow="hidden"
                  >
                    <Box
                      width={`${averagePronunciationScore}%`}
                      height="100%"
                      backgroundColor={getScoreColor(averagePronunciationScore)}
                      borderRadius="$full"
                    />
                  </Box>
                  <Text
                    fontSize="$md"
                    fontWeight="$bold"
                    color={getScoreColor(averagePronunciationScore)}
                  >
                    {averagePronunciationScore}%
                  </Text>
                </HStack>
              </HStack>
              <Text fontSize="$xs" color="$coolGray500" marginTop="$2">
                {pronunciationHistory.length} attempt{pronunciationHistory.length !== 1 ? 's' : ''} recorded
              </Text>
            </Box>
          )}

          {/* Pronunciation Attempts List */}
          <VStack space="sm">
            {pronunciationHistory.map((entry) => (
              <Box
                key={entry.id}
                backgroundColor="$white"
                borderRadius="$lg"
                padding="$3"
                shadowColor="$black"
                shadowOffset={{ width: 0, height: 1 }}
                shadowOpacity={0.05}
                shadowRadius={2}
                sx={{ elevation: 1 }}
              >
                <HStack alignItems="center" justifyContent="space-between">
                  {/* Score and Date */}
                  <VStack flex={1}>
                    <HStack alignItems="center">
                      <Box
                        width={40}
                        height={40}
                        borderRadius="$full"
                        backgroundColor={`${getScoreColor(entry.score)}20`}
                        alignItems="center"
                        justifyContent="center"
                      >
                        <Text
                          fontSize="$sm"
                          fontWeight="$bold"
                          color={getScoreColor(entry.score)}
                        >
                          {entry.score}
                        </Text>
                      </Box>
                      <VStack marginLeft="$3">
                        <Text fontSize="$sm" color="$coolGray900" fontWeight="$medium">
                          {formatDateWithTime(entry.created_at)}
                        </Text>
                        <Text fontSize="$xs" color="$coolGray500">
                          Duration: {formatDuration(entry.duration_ms)}
                        </Text>
                      </VStack>
                    </HStack>
                  </VStack>

                  {/* Play Button */}
                  <Pressable onPress={() => handlePlayRecording(entry)}>
                    {({ pressed }) => (
                      <Box
                        width={44}
                        height={44}
                        borderRadius="$full"
                        backgroundColor={
                          playingRecordingId === entry.recording_id
                            ? PRONUNCIATION_COLOR
                            : pressed
                            ? '$coolGray200'
                            : '$coolGray100'
                        }
                        alignItems="center"
                        justifyContent="center"
                      >
                        {playingRecordingId === entry.recording_id ? (
                          <Pause size={20} color="white" />
                        ) : (
                          <Play size={20} color={PRONUNCIATION_COLOR} />
                        )}
                      </Box>
                    )}
                  </Pressable>
                </HStack>
              </Box>
            ))}
          </VStack>
        </Box>
      )}

      {/* Action Buttons - Only for custom words */}
      {word.is_custom && !isEditing && (
        <Box>
          <Divider marginVertical="$4" />
          <HStack space="md">
            <Pressable onPress={handleEdit} style={styles.actionButton}>
              {({ pressed }) => (
                <Box
                  flex={1}
                  backgroundColor={pressed ? '$indigo100' : '$white'}
                  borderRadius="$lg"
                  padding="$4"
                  borderWidth={1}
                  borderColor={PRIMARY_COLOR}
                  flexDirection="row"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Edit3 size={20} color={PRIMARY_COLOR} />
                  <Text color={PRIMARY_COLOR} marginLeft="$2" fontWeight="$semibold">
                    Edit
                  </Text>
                </Box>
              )}
            </Pressable>
            <Pressable onPress={handleDelete} style={styles.actionButton}>
              {({ pressed }) => (
                <Box
                  flex={1}
                  backgroundColor={pressed ? '$red100' : '$white'}
                  borderRadius="$lg"
                  padding="$4"
                  borderWidth={1}
                  borderColor={DANGER_COLOR}
                  flexDirection="row"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Trash2 size={20} color={DANGER_COLOR} />
                  <Text color={DANGER_COLOR} marginLeft="$2" fontWeight="$semibold">
                    Delete
                  </Text>
                </Box>
              )}
            </Pressable>
          </HStack>
        </Box>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  contentContainer: {
    padding: 16,
  },
  editInput: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  editButton: {
    flex: 1,
  },
  actionButton: {
    flex: 1,
  },
});
