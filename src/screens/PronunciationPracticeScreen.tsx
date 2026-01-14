import React, { useState, useEffect, useCallback } from 'react';
import { Box, Text, VStack, HStack, Heading, Pressable, ScrollView } from '@gluestack-ui/themed';
import { StyleSheet } from 'react-native';
import { ChevronRight, ChevronDown, Volume2, SkipForward, Shuffle } from 'lucide-react-native';
import { useFocusEffect, useRoute, RouteProp } from '@react-navigation/native';
import { PronunciationRecorder } from '../components';
import { getWords, getCategories, insertRecording } from '../services/database';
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

  const currentWord = words[currentIndex];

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

  // Handle recording completion - save to database
  const handleRecordingComplete = async (uri: string, durationMs: number) => {
    if (!currentWord) return;

    try {
      await insertRecording({
        file_path: uri,
        duration_ms: durationMs,
        type: 'pronunciation',
        word_id: currentWord.id,
      });
      setHasRecording(true);
    } catch (error) {
      console.error('Error saving recording:', error);
    }
  };

  // Handle recording deletion
  const handleRecordingDeleted = () => {
    setHasRecording(false);
  };

  // Handle category selection
  const selectCategory = (category: string) => {
    setSelectedCategory(category);
    setShowCategoryDropdown(false);
    setCurrentIndex(0);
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

        {/* Encouragement Message */}
        {hasRecording && (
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
});
