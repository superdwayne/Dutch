import React, { useState, useCallback, useRef } from 'react';
import { StyleSheet, Pressable } from 'react-native';
import { Box, Text, VStack, HStack } from '@gluestack-ui/themed';
import { useFocusEffect } from '@react-navigation/native';
import { BookOpen, Check, RotateCcw, ArrowRight, RefreshCw } from 'lucide-react-native';
import { Flashcard } from '../components';
import { getWordsForLearningSession, recordReviewWithSM2 } from '../services/database';
import type { Word } from '../types/database';

const SESSION_SIZE = 20;

export function LearnScreen() {
  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const cardShowTimeRef = useRef<number>(Date.now());

  const loadWords = useCallback(async () => {
    setIsLoading(true);
    setSessionComplete(false);
    setCurrentIndex(0);
    setIsFlipped(false);
    setKnownCount(0);
    try {
      const sessionWords = await getWordsForLearningSession(SESSION_SIZE);
      setWords(sessionWords);
    } catch (error) {
      console.error('Failed to load words:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWords();
    }, [loadWords])
  );

  const handleFlip = useCallback(() => {
    setIsFlipped(prev => !prev);
  }, []);

  const handleResponse = useCallback(async (known: boolean) => {
    const currentWord = words[currentIndex];
    if (!currentWord) return;

    // Calculate response time
    const responseTimeMs = Date.now() - cardShowTimeRef.current;

    // Record the review and update spaced repetition progress
    try {
      await recordReviewWithSM2(currentWord.id, known, responseTimeMs);
    } catch (error) {
      console.error('Failed to record review:', error);
    }

    // Update known count
    if (known) {
      setKnownCount(prev => prev + 1);
    }

    // Move to next card or end session
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
      cardShowTimeRef.current = Date.now();
    } else {
      setSessionComplete(true);
    }
  }, [words, currentIndex]);

  const handleStartNewSession = useCallback(() => {
    loadWords();
  }, [loadWords]);

  // Loading state
  if (isLoading) {
    return (
      <Box flex={1} backgroundColor="$coolGray50" alignItems="center" justifyContent="center">
        <BookOpen size={48} color="#4f46e5" />
        <Text marginTop="$4" color="$coolGray600">Loading flashcards...</Text>
      </Box>
    );
  }

  // No words available
  if (words.length === 0) {
    return (
      <Box flex={1} backgroundColor="$coolGray50" alignItems="center" justifyContent="center" paddingHorizontal="$6">
        <BookOpen size={48} color="#9ca3af" />
        <Text marginTop="$4" fontSize="$lg" fontWeight="$semibold" color="$coolGray700">
          No words available
        </Text>
        <Text marginTop="$2" color="$coolGray500" textAlign="center">
          Add some words to start learning!
        </Text>
      </Box>
    );
  }

  // Session complete
  if (sessionComplete) {
    const totalReviewed = words.length;
    const percentage = Math.round((knownCount / totalReviewed) * 100);

    return (
      <Box flex={1} backgroundColor="$coolGray50" paddingHorizontal="$6" paddingTop="$12">
        <VStack space="lg" alignItems="center">
          <Box
            backgroundColor="$green100"
            padding="$6"
            borderRadius="$full"
          >
            <Check size={48} color="#16a34a" />
          </Box>

          <Text fontSize={28} fontWeight="$bold" color="$coolGray900">
            Session Complete!
          </Text>

          <VStack space="sm" alignItems="center">
            <Text fontSize="$lg" color="$coolGray600">
              You reviewed {totalReviewed} cards
            </Text>
            <HStack space="md" alignItems="center">
              <Box backgroundColor="$green100" paddingHorizontal="$4" paddingVertical="$2" borderRadius="$lg">
                <Text fontSize="$lg" fontWeight="$bold" color="$green700">
                  {knownCount} known
                </Text>
              </Box>
              <Box backgroundColor="$amber100" paddingHorizontal="$4" paddingVertical="$2" borderRadius="$lg">
                <Text fontSize="$lg" fontWeight="$bold" color="$amber700">
                  {totalReviewed - knownCount} learning
                </Text>
              </Box>
            </HStack>
            <Text fontSize={32} fontWeight="$bold" color="$indigo600" marginTop="$2">
              {percentage}% accuracy
            </Text>
          </VStack>

          <Pressable style={styles.newSessionButton} onPress={handleStartNewSession}>
            <HStack space="sm" alignItems="center">
              <RefreshCw size={20} color="#ffffff" />
              <Text color="$white" fontWeight="$semibold" fontSize="$lg">
                Start New Session
              </Text>
            </HStack>
          </Pressable>
        </VStack>
      </Box>
    );
  }

  const currentWord = words[currentIndex];

  return (
    <Box flex={1} backgroundColor="$coolGray50">
      {/* Progress indicator */}
      <Box paddingHorizontal="$6" paddingTop="$4" paddingBottom="$2">
        <HStack justifyContent="space-between" alignItems="center" marginBottom="$2">
          <Text fontSize="$sm" color="$coolGray500">
            Card {currentIndex + 1} of {words.length}
          </Text>
          <HStack space="xs" alignItems="center">
            <Check size={16} color="#16a34a" />
            <Text fontSize="$sm" color="$green600" fontWeight="$medium">
              {knownCount} known
            </Text>
          </HStack>
        </HStack>

        {/* Progress bar */}
        <Box height={6} backgroundColor="$coolGray200" borderRadius="$full" overflow="hidden">
          <Box
            height="100%"
            width={`${((currentIndex + 1) / words.length) * 100}%`}
            backgroundColor="$indigo500"
            borderRadius="$full"
          />
        </Box>
      </Box>

      {/* Flashcard */}
      <Box flex={1} justifyContent="center" alignItems="center" paddingHorizontal="$6">
        <Flashcard
          word={currentWord}
          isFlipped={isFlipped}
          onFlip={handleFlip}
        />
      </Box>

      {/* Response buttons - only show after flip */}
      <Box paddingHorizontal="$6" paddingBottom="$8" paddingTop="$4">
        {isFlipped ? (
          <HStack space="md" justifyContent="center">
            <Pressable
              style={[styles.responseButton, styles.stillLearningButton]}
              onPress={() => handleResponse(false)}
            >
              <HStack space="sm" alignItems="center">
                <RotateCcw size={20} color="#d97706" />
                <Text color="$amber700" fontWeight="$semibold">
                  Still Learning
                </Text>
              </HStack>
            </Pressable>

            <Pressable
              style={[styles.responseButton, styles.knowItButton]}
              onPress={() => handleResponse(true)}
            >
              <HStack space="sm" alignItems="center">
                <Check size={20} color="#16a34a" />
                <Text color="$green700" fontWeight="$semibold">
                  Know It
                </Text>
              </HStack>
            </Pressable>
          </HStack>
        ) : (
          <Pressable style={styles.flipPromptButton} onPress={handleFlip}>
            <HStack space="sm" alignItems="center">
              <ArrowRight size={20} color="#4f46e5" />
              <Text color="$indigo600" fontWeight="$semibold">
                Tap card to reveal
              </Text>
            </HStack>
          </Pressable>
        )}
      </Box>
    </Box>
  );
}

const styles = StyleSheet.create({
  responseButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  stillLearningButton: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
  },
  knowItButton: {
    backgroundColor: '#dcfce7',
    borderColor: '#22c55e',
  },
  flipPromptButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e0e7ff',
    borderWidth: 2,
    borderColor: '#6366f1',
  },
  newSessionButton: {
    backgroundColor: '#4f46e5',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginTop: 24,
  },
});
