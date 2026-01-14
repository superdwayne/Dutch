import React, { useState, useEffect, useCallback } from 'react';
import { Box, Text, VStack, HStack, Heading, Pressable, ScrollView } from '@gluestack-ui/themed';
import { StyleSheet, ActivityIndicator } from 'react-native';
import { ChevronRight, ChevronDown, Volume2, SkipForward, Shuffle, CheckCircle, AlertCircle, XCircle } from 'lucide-react-native';
import { useFocusEffect, useRoute, RouteProp } from '@react-navigation/native';
import { PronunciationRecorder } from '../components';
import { getWords, getCategories, insertRecording, insertPronunciationScore } from '../services/database';
import {
  scorePronunciation,
  getScoreColor,
  getScoreBackgroundColor,
  feedbackToJson,
  PronunciationScoringResult,
  FeedbackLevel,
} from '../services/pronunciationScoring';
import { hasApiKey } from '../services/speechToText';
import { Word } from '../types/database';
import { RootStackParamList } from '../navigation/RootNavigator';

type PronunciationPracticeRouteProp = RouteProp<RootStackParamList, 'PronunciationPractice'>;

export function PronunciationPracticeScreen() {
  const route = useRoute<PronunciationPracticeRouteProp>();
  const initialWordId = route.params?.wordId;

  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasRecording, setHasRecording] = useState(false);
  const [currentRecordingUri, setCurrentRecordingUri] = useState<string | null>(null);
  const [currentRecordingId, setCurrentRecordingId] = useState<number | null>(null);

  // Scoring state
  const [isScoring, setIsScoring] = useState(false);
  const [scoringResult, setScoringResult] = useState<PronunciationScoringResult | null>(null);
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null);

  const currentWord = words[currentIndex];

  // Check API key configuration
  useEffect(() => {
    const checkApiKey = async () => {
      const configured = await hasApiKey();
      setApiKeyConfigured(configured);
    };
    checkApiKey();
  }, []);

  // Load words and categories
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [fetchedWords, fetchedCategories] = await Promise.all([
        getWords(selectedCategory || undefined),
        getCategories(),
      ]);
      setWords(fetchedWords);
      setCategories(fetchedCategories);

      // If a specific word ID was passed, find its index
      if (initialWordId && fetchedWords.length > 0) {
        const wordIndex = fetchedWords.findIndex((w) => w.id === initialWordId);
        if (wordIndex !== -1) {
          setCurrentIndex(wordIndex);
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, initialWordId]);

  // Reload when screen gains focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Reset recording state when word changes
  useEffect(() => {
    setHasRecording(false);
    setCurrentRecordingUri(null);
    setCurrentRecordingId(null);
    setScoringResult(null);
  }, [currentIndex]);

  // Navigate to next word
  const goToNextWord = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Loop back to first word
      setCurrentIndex(0);
    }
  };

  // Navigate to random word
  const goToRandomWord = () => {
    if (words.length <= 1) return;
    let randomIndex;
    do {
      randomIndex = Math.floor(Math.random() * words.length);
    } while (randomIndex === currentIndex);
    setCurrentIndex(randomIndex);
  };

  // Handle recording completion - save to database and score pronunciation
  const handleRecordingComplete = async (uri: string, durationMs: number) => {
    if (!currentWord) return;

    try {
      // Save recording to database
      const recordingId = await insertRecording({
        file_path: uri,
        duration_ms: durationMs,
        type: 'pronunciation',
        word_id: currentWord.id,
        title: null,
        description: null,
        original_filename: null,
      });

      setHasRecording(true);
      setCurrentRecordingUri(uri);
      setCurrentRecordingId(recordingId);

      // If API key is configured, score the pronunciation
      if (apiKeyConfigured) {
        setIsScoring(true);
        setScoringResult(null);

        try {
          const result = await scorePronunciation(uri, currentWord.dutch);
          setScoringResult(result);

          // Save the score to database if successful
          if (result.success && result.feedback) {
            await insertPronunciationScore({
              recording_id: recordingId,
              word_id: currentWord.id,
              score: result.score,
              feedback_json: feedbackToJson(result.feedback),
            });
          }
        } catch (error) {
          console.error('Error scoring pronunciation:', error);
          setScoringResult({
            success: false,
            score: 0,
            feedback: null,
            error: 'Failed to score pronunciation. Please try again.',
          });
        } finally {
          setIsScoring(false);
        }
      }
    } catch (error) {
      console.error('Error saving recording:', error);
    }
  };

  // Handle recording deletion
  const handleRecordingDeleted = () => {
    setHasRecording(false);
    setCurrentRecordingUri(null);
    setCurrentRecordingId(null);
    setScoringResult(null);
  };

  // Handle category selection
  const selectCategory = (category: string) => {
    setSelectedCategory(category);
    setShowCategoryDropdown(false);
    setCurrentIndex(0);
  };

  // Get icon for feedback level
  const getFeedbackIcon = (level: FeedbackLevel) => {
    switch (level) {
      case 'perfect':
        return <CheckCircle size={24} color="#22c55e" />;
      case 'good':
        return <CheckCircle size={24} color="#84cc16" />;
      case 'fair':
        return <AlertCircle size={24} color="#f59e0b" />;
      case 'needs_practice':
        return <XCircle size={24} color="#ef4444" />;
    }
  };

  if (isLoading) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" alignItems="center" justifyContent="center">
        <Text color="$coolGray500">Loading words...</Text>
      </Box>
    );
  }

  if (words.length === 0) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" padding="$4">
        <VStack flex={1} alignItems="center" justifyContent="center" space="md">
          <Volume2 size={48} color="#9ca3af" />
          <Heading size="lg" color="$coolGray700">
            No Words Available
          </Heading>
          <Text color="$coolGray500" textAlign="center">
            {selectedCategory
              ? `No words found in "${selectedCategory}" category.`
              : 'Add some words to start practicing pronunciation.'}
          </Text>
          {selectedCategory && (
            <Pressable
              onPress={() => selectCategory('')}
              style={({ pressed }) => [styles.clearFilterButton, pressed && { opacity: 0.7 }]}
            >
              <Text color="$indigo600" fontWeight="$medium">
                Clear Category Filter
              </Text>
            </Pressable>
          )}
        </VStack>
      </Box>
    );
  }

  return (
    <Box flex={1} backgroundColor="$coolGray100">
      <ScrollView flex={1} contentContainerStyle={styles.scrollContent}>
        {/* Category Filter */}
        <Box marginBottom="$4" zIndex={100}>
          <Text color="$coolGray600" fontSize="$sm" marginBottom="$1">
            Filter by Category
          </Text>
          <Pressable
            onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}
            style={styles.categorySelector}
          >
            <HStack justifyContent="space-between" alignItems="center">
              <Text color={selectedCategory ? '$coolGray900' : '$coolGray500'}>
                {selectedCategory || 'All Categories'}
              </Text>
              <ChevronDown size={20} color="#6b7280" />
            </HStack>
          </Pressable>

          {showCategoryDropdown && (
            <Box style={styles.dropdownContainer}>
              <Pressable
                onPress={() => selectCategory('')}
                style={styles.dropdownItem}
              >
                <Text color={!selectedCategory ? '$indigo600' : '$coolGray700'} fontWeight={!selectedCategory ? '$medium' : '$normal'}>
                  All Categories
                </Text>
              </Pressable>
              {categories.map((category) => (
                <Pressable
                  key={category}
                  onPress={() => selectCategory(category)}
                  style={styles.dropdownItem}
                >
                  <Text
                    color={selectedCategory === category ? '$indigo600' : '$coolGray700'}
                    fontWeight={selectedCategory === category ? '$medium' : '$normal'}
                  >
                    {category}
                  </Text>
                </Pressable>
              ))}
            </Box>
          )}
        </Box>

        {/* Progress Indicator */}
        <HStack justifyContent="center" marginBottom="$2">
          <Text color="$coolGray500" fontSize="$sm">
            Word {currentIndex + 1} of {words.length}
          </Text>
        </HStack>

        {/* Word Card */}
        <Box
          backgroundColor="$white"
          borderRadius="$xl"
          padding="$6"
          marginBottom="$4"
          style={styles.wordCard}
        >
          {/* Category Label */}
          <Box
            backgroundColor="$indigo100"
            paddingHorizontal="$3"
            paddingVertical="$1"
            borderRadius="$full"
            alignSelf="center"
            marginBottom="$4"
          >
            <Text color="$indigo700" fontSize="$xs" fontWeight="$medium">
              {currentWord.category}
            </Text>
          </Box>

          {/* Dutch Word */}
          <Heading size="2xl" color="$coolGray900" textAlign="center" marginBottom="$2">
            {currentWord.dutch}
          </Heading>

          {/* English Translation */}
          <Text color="$coolGray500" fontSize="$lg" textAlign="center" marginBottom="$6">
            {currentWord.english}
          </Text>

          {/* Pronunciation Recorder */}
          <PronunciationRecorder
            wordId={currentWord.id}
            onRecordingComplete={handleRecordingComplete}
            onRecordingDeleted={handleRecordingDeleted}
          />

          {/* Scoring Section */}
          {hasRecording && apiKeyConfigured && (
            <Box marginTop="$4">
              {isScoring ? (
                <VStack alignItems="center" space="sm">
                  <ActivityIndicator size="large" color="#4f46e5" />
                  <Text color="$coolGray500" fontSize="$sm">
                    Analyzing pronunciation...
                  </Text>
                </VStack>
              ) : scoringResult ? (
                scoringResult.success && scoringResult.feedback ? (
                  <Box
                    borderRadius="$lg"
                    padding="$4"
                    style={[
                      styles.scoreCard,
                      { backgroundColor: getScoreBackgroundColor(scoringResult.score) },
                    ]}
                  >
                    <HStack space="md" alignItems="center" marginBottom="$2">
                      {getFeedbackIcon(scoringResult.feedback.level)}
                      <VStack flex={1}>
                        <Text
                          fontWeight="$bold"
                          fontSize="$lg"
                          style={{ color: getScoreColor(scoringResult.score) }}
                        >
                          Score: {scoringResult.score}/100
                        </Text>
                        <Text color="$coolGray700" fontWeight="$medium">
                          {scoringResult.feedback.message}
                        </Text>
                      </VStack>
                    </HStack>

                    {/* Score Progress Bar */}
                    <Box style={styles.scoreBarContainer}>
                      <Box
                        style={[
                          styles.scoreBar,
                          {
                            width: `${scoringResult.score}%`,
                            backgroundColor: getScoreColor(scoringResult.score),
                          },
                        ]}
                      />
                    </Box>

                    {/* Feedback Details */}
                    {scoringResult.feedback.details && (
                      <Text color="$coolGray600" fontSize="$sm" marginTop="$2">
                        {scoringResult.feedback.details}
                      </Text>
                    )}
                  </Box>
                ) : (
                  <Box
                    backgroundColor="$red100"
                    borderRadius="$lg"
                    padding="$4"
                  >
                    <HStack space="sm" alignItems="center">
                      <XCircle size={20} color="#ef4444" />
                      <Text color="$red700" flex={1}>
                        {scoringResult.error || 'Failed to score pronunciation.'}
                      </Text>
                    </HStack>
                  </Box>
                )
              ) : null}
            </Box>
          )}

          {/* API Key Not Configured Message */}
          {hasRecording && apiKeyConfigured === false && (
            <Box
              backgroundColor="$amber100"
              borderRadius="$lg"
              padding="$4"
              marginTop="$4"
            >
              <HStack space="sm" alignItems="flex-start">
                <AlertCircle size={20} color="#f59e0b" />
                <VStack flex={1}>
                  <Text color="$amber800" fontWeight="$medium">
                    API Key Not Configured
                  </Text>
                  <Text color="$amber700" fontSize="$sm">
                    To get pronunciation feedback, add your Google Cloud Speech API key in Settings.
                  </Text>
                </VStack>
              </HStack>
            </Box>
          )}
        </Box>

        {/* Navigation Buttons */}
        <HStack space="md" justifyContent="center" marginTop="$2">
          {/* Random Word Button */}
          <Pressable
            onPress={goToRandomWord}
            style={({ pressed }) => [styles.navButton, styles.secondaryButton, pressed && { opacity: 0.7 }]}
          >
            <HStack space="xs" alignItems="center">
              <Shuffle size={20} color="#4f46e5" />
              <Text color="$indigo600" fontWeight="$medium">
                Random
              </Text>
            </HStack>
          </Pressable>

          {/* Next Word Button */}
          <Pressable
            onPress={goToNextWord}
            style={({ pressed }) => [styles.navButton, styles.primaryButton, pressed && { opacity: 0.7 }]}
          >
            <HStack space="xs" alignItems="center">
              <Text color="$white" fontWeight="$medium">
                Next Word
              </Text>
              <SkipForward size={20} color="#ffffff" />
            </HStack>
          </Pressable>
        </HStack>

        {/* Encouragement Message (only if no scoring) */}
        {hasRecording && !apiKeyConfigured && (
          <Box marginTop="$4" alignItems="center">
            <Text color="$green600" fontSize="$sm" textAlign="center">
              Recording saved! Try the next word or record again.
            </Text>
          </Box>
        )}
      </ScrollView>
    </Box>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  categorySelector: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  dropdownContainer: {
    position: 'absolute',
    top: 72,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  wordCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  navButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 120,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#4f46e5',
  },
  secondaryButton: {
    backgroundColor: '#e0e7ff',
  },
  clearFilterButton: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  scoreCard: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  scoreBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 8,
  },
  scoreBar: {
    height: '100%',
    borderRadius: 4,
  },
});
