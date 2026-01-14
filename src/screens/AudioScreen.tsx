import { useCallback, useState } from 'react';
import { ScrollView, Pressable, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation, CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { Mic, Upload, ChevronRight, Headphones, FileAudio, Clock, FolderOpen } from 'lucide-react-native';
import { getWords, getRecordings } from '../services/database';
import type { Word, Recording } from '../types/database';
import type { BottomTabParamList } from '../navigation/BottomTabNavigator';
import type { RootStackParamList } from '../navigation/RootNavigator';

type AudioScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<BottomTabParamList, 'Audio'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const PRIMARY_COLOR = '#4f46e5';
const SECONDARY_COLOR = '#6b7280';

interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

function SectionHeader({ icon, title, actionLabel, onActionPress }: SectionHeaderProps) {
  return (
    <HStack justifyContent="space-between" alignItems="center" marginBottom="$3">
      <HStack alignItems="center" space="sm">
        {icon}
        <Heading size="md" color="$coolGray900">
          {title}
        </Heading>
      </HStack>
      {actionLabel && onActionPress && (
        <Pressable onPress={onActionPress}>
          <Text color={PRIMARY_COLOR} fontSize="$sm" fontWeight="$medium">
            {actionLabel}
          </Text>
        </Pressable>
      )}
    </HStack>
  );
}

interface WordItemProps {
  word: Word;
  onPress: () => void;
}

function WordItem({ word, onPress }: WordItemProps) {
  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <Box
          backgroundColor={pressed ? '$coolGray100' : '$white'}
          borderRadius="$lg"
          padding="$3"
          marginBottom="$2"
          shadowColor="$black"
          shadowOffset={{ width: 0, height: 1 }}
          shadowOpacity={0.05}
          shadowRadius={2}
          sx={{ elevation: 1 }}
        >
          <HStack justifyContent="space-between" alignItems="center">
            <VStack flex={1}>
              <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900">
                {word.dutch}
              </Text>
              <Text fontSize="$sm" color="$coolGray500">
                {word.english}
              </Text>
            </VStack>
            <HStack alignItems="center" space="xs">
              <Box
                backgroundColor="$indigo100"
                paddingHorizontal="$2"
                paddingVertical="$1"
                borderRadius="$full"
              >
                <Mic size={14} color={PRIMARY_COLOR} />
              </Box>
              <ChevronRight size={20} color={SECONDARY_COLOR} />
            </HStack>
          </HStack>
        </Box>
      )}
    </Pressable>
  );
}

interface AudioFileItemProps {
  recording: Recording;
  onPress: () => void;
}

function AudioFileItem({ recording, onPress }: AudioFileItemProps) {
  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  // Extract filename from path
  const fileName = recording.file_path.split('/').pop() || 'Audio file';

  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <Box
          backgroundColor={pressed ? '$coolGray100' : '$white'}
          borderRadius="$lg"
          padding="$3"
          marginBottom="$2"
          shadowColor="$black"
          shadowOffset={{ width: 0, height: 1 }}
          shadowOpacity={0.05}
          shadowRadius={2}
          sx={{ elevation: 1 }}
        >
          <HStack justifyContent="space-between" alignItems="center">
            <HStack flex={1} alignItems="center" space="sm">
              <Box
                backgroundColor="$purple100"
                padding="$2"
                borderRadius="$lg"
              >
                <FileAudio size={20} color="#7c3aed" />
              </Box>
              <VStack flex={1}>
                <Text
                  fontSize="$md"
                  fontWeight="$medium"
                  color="$coolGray900"
                  numberOfLines={1}
                >
                  {fileName}
                </Text>
                <HStack alignItems="center" space="xs">
                  <Clock size={12} color={SECONDARY_COLOR} />
                  <Text fontSize="$xs" color="$coolGray500">
                    {formatDuration(recording.duration_ms)} • {formatDate(recording.created_at)}
                  </Text>
                </HStack>
              </VStack>
            </HStack>
            <ChevronRight size={20} color={SECONDARY_COLOR} />
          </HStack>
        </Box>
      )}
    </Pressable>
  );
}

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  onPress: () => void;
}

function ActionButton({ icon, label, description, onPress }: ActionButtonProps) {
  return (
    <Pressable onPress={onPress} style={styles.actionButton}>
      {({ pressed }) => (
        <Box
          backgroundColor={pressed ? '$indigo100' : '$white'}
          borderRadius="$xl"
          padding="$4"
          borderWidth={1}
          borderColor="$indigo200"
          flex={1}
        >
          <VStack alignItems="center" space="sm">
            <Box
              backgroundColor="$indigo100"
              padding="$3"
              borderRadius="$full"
            >
              {icon}
            </Box>
            <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900" textAlign="center">
              {label}
            </Text>
            <Text fontSize="$xs" color="$coolGray500" textAlign="center">
              {description}
            </Text>
          </VStack>
        </Box>
      )}
    </Pressable>
  );
}

export function AudioScreen() {
  const navigation = useNavigation<AudioScreenNavigationProp>();
  const [words, setWords] = useState<Word[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          setLoading(true);
          const [allWords, allRecordings] = await Promise.all([
            getWords(),
            getRecordings('external'),
          ]);
          // Show only first 5 words for the preview
          setWords(allWords.slice(0, 5));
          setRecordings(allRecordings);
        } catch (error) {
          console.error('Failed to load audio data:', error);
        } finally {
          setLoading(false);
        }
      }
      loadData();
    }, [])
  );

  const handlePronunciationPractice = () => {
    navigation.navigate('PronunciationPractice');
  };

  const handleAudioUpload = () => {
    navigation.navigate('AudioUpload');
  };

  const handleWordPress = (wordId: number) => {
    navigation.navigate('PronunciationPractice', { wordId });
  };

  const handleRecordingPress = (recordingId: number) => {
    navigation.navigate('TranscriptViewer', { recordingId });
  };

  const handleSeeAllWords = () => {
    navigation.navigate('PronunciationPractice');
  };

  const handleSeeAllRecordings = () => {
    navigation.navigate('AudioLibrary');
  };

  return (
    <ScrollView style={styles.container}>
      <Box flex={1} padding="$4" paddingTop="$12">
        <VStack space="xl">
          {/* Header */}
          <Box alignItems="center" marginBottom="$2">
            <Heading size="xl" color="$coolGray900">
              Audio Hub
            </Heading>
            <Text color="$coolGray600" marginTop="$1">
              Practice pronunciation & learn from audio
            </Text>
          </Box>

          {/* Quick Actions */}
          <HStack space="md">
            <ActionButton
              icon={<Mic size={24} color={PRIMARY_COLOR} />}
              label="Practice"
              description="Record your pronunciation"
              onPress={handlePronunciationPractice}
            />
            <ActionButton
              icon={<Upload size={24} color={PRIMARY_COLOR} />}
              label="Upload"
              description="Add audio files"
              onPress={handleAudioUpload}
            />
          </HStack>

          {/* Pronunciation Practice Section */}
          <Box>
            <SectionHeader
              icon={<Mic size={20} color={PRIMARY_COLOR} />}
              title="Pronunciation Practice"
              actionLabel="See All"
              onActionPress={handleSeeAllWords}
            />
            {loading ? (
              <Box
                backgroundColor="$white"
                borderRadius="$lg"
                padding="$6"
                alignItems="center"
              >
                <Text color="$coolGray500">Loading words...</Text>
              </Box>
            ) : words.length === 0 ? (
              <Box
                backgroundColor="$white"
                borderRadius="$lg"
                padding="$6"
                alignItems="center"
              >
                <Headphones size={32} color={SECONDARY_COLOR} />
                <Text color="$coolGray500" marginTop="$2">
                  No words available for practice
                </Text>
              </Box>
            ) : (
              <VStack>
                {words.map((word) => (
                  <WordItem
                    key={word.id}
                    word={word}
                    onPress={() => handleWordPress(word.id)}
                  />
                ))}
              </VStack>
            )}
          </Box>

          {/* Audio Library Section */}
          <Box marginTop="$2">
            <SectionHeader
              icon={<FolderOpen size={20} color="#7c3aed" />}
              title="Audio Library"
              actionLabel={recordings.length > 0 ? "See All" : undefined}
              onActionPress={recordings.length > 0 ? handleSeeAllRecordings : undefined}
            />
            {loading ? (
              <Box
                backgroundColor="$white"
                borderRadius="$lg"
                padding="$6"
                alignItems="center"
              >
                <Text color="$coolGray500">Loading audio files...</Text>
              </Box>
            ) : recordings.length === 0 ? (
              <Box
                backgroundColor="$white"
                borderRadius="$lg"
                padding="$6"
                alignItems="center"
              >
                <FileAudio size={32} color={SECONDARY_COLOR} />
                <Text color="$coolGray500" marginTop="$2" textAlign="center">
                  No audio files uploaded yet
                </Text>
                <Pressable onPress={handleAudioUpload} style={styles.uploadLink}>
                  <Text color={PRIMARY_COLOR} marginTop="$2" fontWeight="$medium">
                    Upload your first audio file
                  </Text>
                </Pressable>
              </Box>
            ) : (
              <VStack>
                {recordings.slice(0, 3).map((recording) => (
                  <AudioFileItem
                    key={recording.id}
                    recording={recording}
                    onPress={() => handleRecordingPress(recording.id)}
                  />
                ))}
              </VStack>
            )}
          </Box>
        </VStack>
      </Box>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  actionButton: {
    flex: 1,
  },
  uploadLink: {
    marginTop: 8,
  },
});
