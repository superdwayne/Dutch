import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ScrollView, Pressable, ActivityIndicator, StyleSheet, View, Modal, FlatList, Alert } from 'react-native';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { Play, Pause, FileText, AlertCircle, BookOpen, Eye, Download, X, Check, Plus } from 'lucide-react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { getRecordingById, getTranscriptByRecordingId, getAllDutchWordsSet, insertWord, wordExists } from '../services/database';
import {
  parseAndClassifyText,
  calculateHighlightStats,
  getTokenColor,
  extractUnknownWords,
  type TextToken,
  type HighlightStats,
  type ExtractedWord,
} from '../services/wordHighlighting';
import {
  translateWords,
  hasTranslationApiKey,
  type BatchTranslationResult,
} from '../services/translation';
import type { Recording, Transcript, TranscriptSegment, NewWord } from '../types/database';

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

  // Word highlighting state
  const [knownWordsSet, setKnownWordsSet] = useState<Set<string>>(new Set());
  const [highlightingEnabled, setHighlightingEnabled] = useState(true);

  // Extract words modal state
  const [extractModalVisible, setExtractModalVisible] = useState(false);
  const [extractedWords, setExtractedWords] = useState<ExtractedWord[]>([]);
  const [selectedWords, setSelectedWords] = useState<Set<string>>(new Set());
  const [addingWords, setAddingWords] = useState(false);
  const [translatingWords, setTranslatingWords] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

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

      // Load known words set for highlighting
      const wordsSet = await getAllDutchWordsSet();
      setKnownWordsSet(wordsSet);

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

  /**
   * Toggle word selection
   */
  const toggleWordSelection = useCallback((normalizedWord: string) => {
    setSelectedWords(prev => {
      const newSet = new Set(prev);
      if (newSet.has(normalizedWord)) {
        newSet.delete(normalizedWord);
      } else {
        newSet.add(normalizedWord);
      }
      return newSet;
    });
  }, []);

  /**
   * Select all words
   */
  const selectAllWords = useCallback(() => {
    setSelectedWords(new Set(extractedWords.map(w => w.normalizedWord)));
  }, [extractedWords]);

  /**
   * Deselect all words
   */
  const deselectAllWords = useCallback(() => {
    setSelectedWords(new Set());
  }, []);

  /**
   * Add selected words to the vocabulary list
   */
  const addSelectedWords = async () => {
    if (selectedWords.size === 0) {
      Alert.alert('No Words Selected', 'Please select at least one word to add.');
      return;
    }

    setAddingWords(true);

    try {
      let addedCount = 0;
      let skippedCount = 0;

      for (const word of extractedWords) {
        if (!selectedWords.has(word.normalizedWord)) continue;

        // Check if word already exists
        const exists = await wordExists(word.normalizedWord);
        if (exists) {
          skippedCount++;
          continue;
        }

        // Add word with translation (or placeholder if not available)
        const newWord: NewWord = {
          dutch: word.normalizedWord,
          english: word.translation || '[no translation]',
          category: 'From Audio',
          is_custom: true,
        };

        await insertWord(newWord);
        addedCount++;
      }

      // Refresh known words set
      const updatedWordsSet = await getAllDutchWordsSet();
      setKnownWordsSet(updatedWordsSet);

      // Close modal and show success message
      setExtractModalVisible(false);

      let message = `Added ${addedCount} word${addedCount !== 1 ? 's' : ''} to your vocabulary.`;
      if (skippedCount > 0) {
        message += ` Skipped ${skippedCount} word${skippedCount !== 1 ? 's' : ''} (already in list).`;
      }

      Alert.alert('Words Added', message);
    } catch (err) {
      console.error('Error adding words:', err);
      Alert.alert('Error', 'Failed to add words. Please try again.');
    } finally {
      setAddingWords(false);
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

  // Memoized word highlighting for full transcript
  const highlightData = useMemo(() => {
    if (!transcript) return null;

    const tokens = parseAndClassifyText(transcript.full_text, knownWordsSet);
    const stats = calculateHighlightStats(tokens);

    return { tokens, stats };
  }, [transcript, knownWordsSet]);

  // Memoized highlighted segments
  const highlightedSegments = useMemo(() => {
    return segments.map(segment => ({
      ...segment,
      tokens: parseAndClassifyText(segment.text, knownWordsSet),
    }));
  }, [segments, knownWordsSet]);

  /**
   * Open the extract words modal and fetch translations
   */
  const openExtractModal = useCallback(async () => {
    if (!highlightData) return;

    const words = extractUnknownWords(highlightData.stats);
    setExtractedWords(words);
    setSelectedWords(new Set()); // Clear previous selections
    setTranslationError(null);
    setExtractModalVisible(true);

    // Check if translation API key is configured
    const hasApiKey = await hasTranslationApiKey();
    if (!hasApiKey) {
      setTranslationError('Translation API key not configured. Add it in Settings to auto-translate words.');
      return;
    }

    // Fetch translations for all unknown words
    setTranslatingWords(true);
    try {
      const wordsToTranslate = words.map(w => w.normalizedWord);
      const result = await translateWords(wordsToTranslate);

      if (result.success || result.translations.size > 0) {
        // Update extracted words with translations
        setExtractedWords(prevWords =>
          prevWords.map(word => ({
            ...word,
            translation: result.translations.get(word.normalizedWord) || word.translation,
          }))
        );
      }

      if (!result.success && result.error) {
        setTranslationError('Some translations failed. Words can still be added without translations.');
      }
    } catch (err) {
      console.error('Translation error:', err);
      setTranslationError('Failed to translate words. You can still add them manually.');
    } finally {
      setTranslatingWords(false);
    }
  }, [highlightData]);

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

      {/* Word Highlighting Stats Bar */}
      {highlightData && (
        <Box
          backgroundColor="$white"
          paddingHorizontal="$4"
          paddingVertical="$3"
          borderBottomWidth={1}
          borderBottomColor="$coolGray200"
        >
          <HStack alignItems="center" justifyContent="space-between">
            {/* Stats */}
            <HStack space="md" alignItems="center">
              <HStack space="xs" alignItems="center">
                <BookOpen size={16} color="#6b7280" />
                <Text fontSize="$sm" color="$coolGray600">
                  {highlightData.stats.knownPercentage}% known
                </Text>
              </HStack>
              <Text fontSize="$xs" color="$coolGray400">|</Text>
              <Text fontSize="$xs" color="$coolGray500">
                {highlightData.stats.knownWords}/{highlightData.stats.totalWords} words
              </Text>
            </HStack>

            {/* Toggle Highlighting Button */}
            <Pressable
              onPress={() => setHighlightingEnabled(!highlightingEnabled)}
              style={({ pressed }) => [
                styles.toggleButton,
                highlightingEnabled && styles.toggleButtonActive,
                pressed && styles.toggleButtonPressed,
              ]}
            >
              <HStack space="xs" alignItems="center">
                <Eye size={14} color={highlightingEnabled ? '#4f46e5' : '#6b7280'} />
                <Text
                  fontSize="$xs"
                  fontWeight="$medium"
                  color={highlightingEnabled ? '$indigo600' : '$coolGray500'}
                >
                  Highlight
                </Text>
              </HStack>
            </Pressable>
          </HStack>

          {/* Progress Bar */}
          <Box
            marginTop="$2"
            height={6}
            backgroundColor="$coolGray200"
            borderRadius="$full"
            overflow="hidden"
          >
            <Box
              height="100%"
              backgroundColor={highlightData.stats.knownPercentage >= 70 ? '$green500' : highlightData.stats.knownPercentage >= 40 ? '$amber500' : '$red500'}
              borderRadius="$full"
              width={`${highlightData.stats.knownPercentage}%`}
            />
          </Box>

          {/* Legend and Extract Button */}
          <HStack justifyContent="space-between" alignItems="center" marginTop="$2">
            <HStack space="md">
              <HStack space="xs" alignItems="center">
                <Box
                  width={12}
                  height={12}
                  borderRadius="$sm"
                  backgroundColor="#dcfce7"
                  borderWidth={1}
                  borderColor="#86efac"
                />
                <Text fontSize="$xs" color="$coolGray500">Known</Text>
              </HStack>
              <HStack space="xs" alignItems="center">
                <Box
                  width={12}
                  height={12}
                  borderRadius="$sm"
                  backgroundColor="#fef3c7"
                  borderWidth={1}
                  borderColor="#fcd34d"
                />
                <Text fontSize="$xs" color="$coolGray500">Unknown</Text>
              </HStack>
            </HStack>

            {/* Extract New Words Button */}
            {highlightData.stats.unknownWords > 0 && (
              <Pressable
                onPress={openExtractModal}
                style={({ pressed }) => [
                  styles.extractButton,
                  pressed && styles.extractButtonPressed,
                ]}
              >
                <HStack space="xs" alignItems="center">
                  <Download size={14} color="#4f46e5" />
                  <Text
                    fontSize="$xs"
                    fontWeight="$semibold"
                    color="$indigo600"
                  >
                    Extract Words
                  </Text>
                </HStack>
              </Pressable>
            )}
          </HStack>
        </Box>
      )}

      {/* Transcript Content */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
      >
        {highlightedSegments.length > 0 ? (
          <VStack space="sm" padding="$4">
            {highlightedSegments.map((segment, index) => (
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

                {/* Segment Text with Word Highlighting */}
                <View style={styles.segmentTextContainer}>
                  {highlightingEnabled ? (
                    // Render highlighted tokens
                    segment.tokens.map((token, tokenIndex) => {
                      if (token.type === 'whitespace') {
                        return <Text key={tokenIndex} style={styles.segmentText}>{token.text}</Text>;
                      }

                      if (token.type === 'punctuation') {
                        return (
                          <Text
                            key={tokenIndex}
                            style={[
                              styles.segmentText,
                              currentSegmentIndex === index && styles.segmentTextHighlighted,
                            ]}
                          >
                            {token.text}
                          </Text>
                        );
                      }

                      const colors = getTokenColor(token.type);
                      return (
                        <Text
                          key={tokenIndex}
                          style={[
                            styles.segmentText,
                            styles.highlightedWord,
                            { backgroundColor: colors.backgroundColor, color: colors.textColor },
                            currentSegmentIndex === index && styles.segmentTextHighlighted,
                          ]}
                        >
                          {token.text}
                        </Text>
                      );
                    })
                  ) : (
                    // Render plain text when highlighting is disabled
                    <Text
                      style={[
                        styles.segmentText,
                        currentSegmentIndex === index && styles.segmentTextHighlighted,
                      ]}
                    >
                      {segment.text}
                    </Text>
                  )}
                </View>
              </Pressable>
            ))}
          </VStack>
        ) : (
          // Fallback: Display full text if no segments
          <Box padding="$4">
            {highlightingEnabled && highlightData ? (
              <View style={styles.segmentTextContainer}>
                {highlightData.tokens.map((token, tokenIndex) => {
                  if (token.type === 'whitespace') {
                    return <Text key={tokenIndex} style={styles.segmentText}>{token.text}</Text>;
                  }

                  if (token.type === 'punctuation') {
                    return (
                      <Text key={tokenIndex} style={styles.segmentText}>
                        {token.text}
                      </Text>
                    );
                  }

                  const colors = getTokenColor(token.type);
                  return (
                    <Text
                      key={tokenIndex}
                      style={[
                        styles.segmentText,
                        styles.highlightedWord,
                        { backgroundColor: colors.backgroundColor, color: colors.textColor },
                      ]}
                    >
                      {token.text}
                    </Text>
                  );
                })}
              </View>
            ) : (
              <Text fontSize="$md" color="$coolGray800" lineHeight={24}>
                {transcript.full_text}
              </Text>
            )}
          </Box>
        )}

        {/* Bottom padding for safe area */}
        <Box height={40} />
      </ScrollView>

      {/* Extract Words Modal */}
      <Modal
        visible={extractModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExtractModalVisible(false)}
      >
        <Box flex={1} backgroundColor="$coolGray100">
          {/* Modal Header */}
          <Box
            backgroundColor="$white"
            paddingHorizontal="$4"
            paddingVertical="$4"
            borderBottomWidth={1}
            borderBottomColor="$coolGray200"
          >
            <HStack justifyContent="space-between" alignItems="center">
              <Pressable
                onPress={() => setExtractModalVisible(false)}
                hitSlop={8}
              >
                <X size={24} color="#6b7280" />
              </Pressable>

              <VStack alignItems="center">
                <Heading size="md" color="$coolGray900">Extract New Words</Heading>
                <Text fontSize="$xs" color="$coolGray500">
                  {extractedWords.length} unique unknown word{extractedWords.length !== 1 ? 's' : ''}
                </Text>
              </VStack>

              <Pressable
                onPress={addSelectedWords}
                disabled={addingWords || selectedWords.size === 0}
                style={({ pressed }) => [
                  styles.addButton,
                  (addingWords || selectedWords.size === 0) && styles.addButtonDisabled,
                  pressed && !addingWords && selectedWords.size > 0 && styles.addButtonPressed,
                ]}
              >
                {addingWords ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <HStack space="xs" alignItems="center">
                    <Plus size={16} color="#ffffff" />
                    <Text fontSize="$sm" fontWeight="$semibold" color="$white">
                      Add ({selectedWords.size})
                    </Text>
                  </HStack>
                )}
              </Pressable>
            </HStack>

            {/* Select All / Deselect All */}
            <HStack justifyContent="space-between" alignItems="center" marginTop="$3">
              {/* Translation status */}
              {translatingWords ? (
                <HStack space="xs" alignItems="center">
                  <ActivityIndicator size="small" color="#4f46e5" />
                  <Text fontSize="$xs" color="$indigo600">Translating...</Text>
                </HStack>
              ) : translationError ? (
                <Text fontSize="$xs" color="$amber600" flex={1} numberOfLines={2}>
                  {translationError}
                </Text>
              ) : (
                <Box />
              )}

              <HStack space="md">
                <Pressable onPress={selectAllWords}>
                  <Text fontSize="$sm" color="$indigo600" fontWeight="$medium">Select All</Text>
                </Pressable>
                <Pressable onPress={deselectAllWords}>
                  <Text fontSize="$sm" color="$coolGray500" fontWeight="$medium">Deselect All</Text>
                </Pressable>
              </HStack>
            </HStack>
          </Box>

          {/* Words List */}
          <FlatList
            data={extractedWords}
            keyExtractor={(item) => item.normalizedWord}
            contentContainerStyle={styles.wordListContent}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => toggleWordSelection(item.normalizedWord)}
                style={({ pressed }) => [
                  styles.wordItem,
                  selectedWords.has(item.normalizedWord) && styles.wordItemSelected,
                  pressed && styles.wordItemPressed,
                ]}
              >
                <HStack alignItems="center" justifyContent="space-between" flex={1}>
                  <HStack alignItems="center" space="md" flex={1}>
                    {/* Checkbox indicator */}
                    <Box
                      width={24}
                      height={24}
                      borderRadius="$md"
                      borderWidth={2}
                      borderColor={selectedWords.has(item.normalizedWord) ? '$indigo600' : '$coolGray300'}
                      backgroundColor={selectedWords.has(item.normalizedWord) ? '$indigo600' : '$white'}
                      alignItems="center"
                      justifyContent="center"
                    >
                      {selectedWords.has(item.normalizedWord) && (
                        <Check size={14} color="#ffffff" strokeWidth={3} />
                      )}
                    </Box>

                    {/* Word info */}
                    <VStack flex={1}>
                      <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900">
                        {item.normalizedWord}
                      </Text>
                      <Text
                        fontSize="$xs"
                        color={item.translation ? '$green600' : '$coolGray400'}
                        fontStyle={item.translation ? 'normal' : 'italic'}
                      >
                        {item.translation || (translatingWords ? 'Translating...' : 'No translation')}
                      </Text>
                    </VStack>
                  </HStack>

                  {/* Frequency badge */}
                  <Box
                    backgroundColor="$amber100"
                    paddingHorizontal="$2"
                    paddingVertical="$1"
                    borderRadius="$full"
                  >
                    <Text fontSize="$xs" fontWeight="$medium" color="$amber800">
                      {item.frequency}x
                    </Text>
                  </Box>
                </HStack>
              </Pressable>
            )}
            ListEmptyComponent={
              <Box padding="$8" alignItems="center">
                <Text color="$coolGray500">No unknown words found.</Text>
              </Box>
            }
          />

          {/* Note about translations */}
          <Box
            backgroundColor="$white"
            paddingHorizontal="$4"
            paddingVertical="$3"
            borderTopWidth={1}
            borderTopColor="$coolGray200"
          >
            <Text fontSize="$xs" color="$coolGray500" textAlign="center">
              Words will be added with category "From Audio".{' '}
              {translationError
                ? 'Configure the Translation API key in Settings for auto-translation.'
                : 'Translations are auto-filled via Google Translate.'}
            </Text>
          </Box>
        </Box>
      </Modal>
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
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  toggleButtonActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#c7d2fe',
  },
  toggleButtonPressed: {
    opacity: 0.7,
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
  segmentTextContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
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
  highlightedWord: {
    borderRadius: 4,
    paddingHorizontal: 2,
    overflow: 'hidden',
  },
  // Extract button styles
  extractButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#eef2ff',
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  extractButtonPressed: {
    opacity: 0.7,
  },
  // Modal styles
  addButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#4f46e5',
    minWidth: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#a5b4fc',
  },
  addButtonPressed: {
    opacity: 0.8,
  },
  wordListContent: {
    padding: 16,
    gap: 8,
  },
  wordItem: {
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
  wordItemSelected: {
    borderColor: '#4f46e5',
    backgroundColor: '#eef2ff',
  },
  wordItemPressed: {
    opacity: 0.7,
  },
});
