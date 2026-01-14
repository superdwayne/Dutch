import React, { useState, useCallback, useRef } from 'react';
import { StyleSheet, Pressable, ScrollView } from 'react-native';
import { Box, Text, VStack, HStack } from '@gluestack-ui/themed';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { HelpCircle, Check, RefreshCw, ListChecks, Keyboard, Home } from 'lucide-react-native';
import type { BottomTabParamList } from '../navigation/BottomTabNavigator';
import {
  MultipleChoiceQuiz,
  TypeAnswerQuiz,
  createMultipleChoiceOptions,
} from '../components';
import type { MultipleChoiceOption } from '../components/MultipleChoiceQuiz';
import {
  getWordsForLearningSession,
  getDistractorWords,
  recordReviewWithSM2,
} from '../services/database';
import { getQuizLength, DEFAULT_QUIZ_LENGTH } from '../services/settings';
import type { Word } from '../types/database';

type QuizMode = 'multiple-choice' | 'type-answer';
type QuizScreenNavigationProp = BottomTabNavigationProp<BottomTabParamList, 'Quiz'>;

interface QuizAnswer {
  word: Word;
  correct: boolean;
  userAnswer?: string;
}

export function QuizScreen() {
  const navigation = useNavigation<QuizScreenNavigationProp>();
  const [mode, setMode] = useState<QuizMode>('multiple-choice');
  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [currentOptions, setCurrentOptions] = useState<MultipleChoiceOption[]>([]);
  const [waitingForNext, setWaitingForNext] = useState(false);
  const questionStartTimeRef = useRef<number>(Date.now());

  const loadWords = useCallback(async () => {
    setIsLoading(true);
    setSessionComplete(false);
    setCurrentIndex(0);
    setCorrectCount(0);
    setAnswers([]);
    setWaitingForNext(false);
    try {
      // Get quiz length from settings
      const quizLength = await getQuizLength();
      const sessionWords = await getWordsForLearningSession(quizLength);
      setWords(sessionWords);

      // Load options for first word if multiple choice mode
      if (sessionWords.length > 0 && mode === 'multiple-choice') {
        const distractors = await getDistractorWords(
          sessionWords[0].id,
          sessionWords[0].category
        );
        setCurrentOptions(createMultipleChoiceOptions(sessionWords[0], distractors));
      }
    } catch (error) {
      console.error('Failed to load quiz words:', error);
    } finally {
      setIsLoading(false);
      questionStartTimeRef.current = Date.now();
    }
  }, [mode]);

  useFocusEffect(
    useCallback(() => {
      loadWords();
    }, [loadWords])
  );

  const loadOptionsForIndex = useCallback(async (index: number) => {
    if (mode !== 'multiple-choice' || index >= words.length) return;

    const word = words[index];
    const distractors = await getDistractorWords(word.id, word.category);
    setCurrentOptions(createMultipleChoiceOptions(word, distractors));
  }, [mode, words]);

  const handleMultipleChoiceAnswer = useCallback(async (selectedOption: MultipleChoiceOption) => {
    const currentWord = words[currentIndex];
    if (!currentWord) return;

    setWaitingForNext(true);
    const responseTimeMs = Date.now() - questionStartTimeRef.current;
    const isCorrect = selectedOption.isCorrect;

    // Record the review with SM-2
    try {
      await recordReviewWithSM2(currentWord.id, isCorrect, responseTimeMs);
    } catch (error) {
      console.error('Failed to record review:', error);
    }

    // Update state
    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
    }
    setAnswers(prev => [...prev, {
      word: currentWord,
      correct: isCorrect,
      userAnswer: selectedOption.english,
    }]);

    // Move to next question or end session
    if (currentIndex < words.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      await loadOptionsForIndex(nextIndex);
      questionStartTimeRef.current = Date.now();
    } else {
      setSessionComplete(true);
    }
    setWaitingForNext(false);
  }, [words, currentIndex, loadOptionsForIndex]);

  const handleTypeAnswer = useCallback(async (isCorrect: boolean, userAnswer: string) => {
    const currentWord = words[currentIndex];
    if (!currentWord) return;

    setWaitingForNext(true);
    const responseTimeMs = Date.now() - questionStartTimeRef.current;

    // Record the review with SM-2
    try {
      await recordReviewWithSM2(currentWord.id, isCorrect, responseTimeMs);
    } catch (error) {
      console.error('Failed to record review:', error);
    }

    // Update state
    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
    }
    setAnswers(prev => [...prev, {
      word: currentWord,
      correct: isCorrect,
      userAnswer,
    }]);

    // Move to next question or end session
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
      questionStartTimeRef.current = Date.now();
    } else {
      setSessionComplete(true);
    }
    setWaitingForNext(false);
  }, [words, currentIndex]);

  const handleModeChange = useCallback((newMode: QuizMode) => {
    if (newMode !== mode) {
      setMode(newMode);
      // Reset and reload with new mode
      loadWords();
    }
  }, [mode, loadWords]);

  const handleStartNewSession = useCallback(() => {
    loadWords();
  }, [loadWords]);

  // Loading state
  if (isLoading) {
    return (
      <Box flex={1} backgroundColor="$coolGray50" alignItems="center" justifyContent="center">
        <HelpCircle size={48} color="#4f46e5" />
        <Text marginTop="$4" color="$coolGray600">Loading quiz...</Text>
      </Box>
    );
  }

  // No words available
  if (words.length === 0) {
    return (
      <Box flex={1} backgroundColor="$coolGray50" alignItems="center" justifyContent="center" paddingHorizontal="$6">
        <HelpCircle size={48} color="#9ca3af" />
        <Text marginTop="$4" fontSize="$lg" fontWeight="$semibold" color="$coolGray700">
          No words available
        </Text>
        <Text marginTop="$2" color="$coolGray500" textAlign="center">
          Add some words to start the quiz!
        </Text>
      </Box>
    );
  }

  // Session complete - show results
  if (sessionComplete) {
    const totalQuestions = words.length;
    const percentage = Math.round((correctCount / totalQuestions) * 100);
    const incorrectAnswers = answers.filter(a => !a.correct);

    let performanceMessage = '';
    if (percentage >= 90) {
      performanceMessage = 'Excellent work!';
    } else if (percentage >= 70) {
      performanceMessage = 'Good job!';
    } else if (percentage >= 50) {
      performanceMessage = 'Keep practicing!';
    } else {
      performanceMessage = 'More practice needed';
    }

    return (
      <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.scrollContent}>
        <VStack space="lg" alignItems="center" paddingTop="$8">
          <Box
            backgroundColor={percentage >= 70 ? '$green100' : '$amber100'}
            padding="$6"
            borderRadius="$full"
          >
            <Check size={48} color={percentage >= 70 ? '#16a34a' : '#d97706'} />
          </Box>

          <Text fontSize={28} fontWeight="$bold" color="$coolGray900">
            Quiz Complete!
          </Text>

          <VStack space="md" alignItems="center">
            <Text fontSize={48} fontWeight="$bold" color="$indigo600">
              {correctCount}/{totalQuestions}
            </Text>
            <Text fontSize="$xl" color="$coolGray600">
              {percentage}% correct
            </Text>
            <Text fontSize="$lg" fontWeight="$medium" color={percentage >= 70 ? '$green600' : '$amber600'}>
              {performanceMessage}
            </Text>
          </VStack>

          {/* Incorrect answers section */}
          {incorrectAnswers.length > 0 && (
            <VStack space="md" width="100%" paddingHorizontal="$6" marginTop="$4">
              <Text fontSize="$lg" fontWeight="$semibold" color="$coolGray700">
                Review these words:
              </Text>
              {incorrectAnswers.map((answer, index) => (
                <Box
                  key={`${answer.word.id}-${index}`}
                  backgroundColor="$white"
                  padding="$4"
                  borderRadius="$lg"
                  borderWidth={1}
                  borderColor="$coolGray200"
                >
                  <HStack justifyContent="space-between" alignItems="center">
                    <VStack>
                      <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900">
                        {answer.word.dutch}
                      </Text>
                      <Text fontSize="$sm" color="$green600">
                        Correct: {answer.word.english}
                      </Text>
                      {answer.userAnswer && answer.userAnswer !== answer.word.english && (
                        <Text fontSize="$sm" color="$red500">
                          Your answer: {answer.userAnswer}
                        </Text>
                      )}
                    </VStack>
                  </HStack>
                </Box>
              ))}
            </VStack>
          )}

          {/* Action buttons */}
          <HStack space="md" marginTop="$6" paddingHorizontal="$6">
            <Pressable style={styles.tryAgainButton} onPress={handleStartNewSession}>
              <HStack space="sm" alignItems="center">
                <RefreshCw size={20} color="#ffffff" />
                <Text color="$white" fontWeight="$semibold">
                  Try Again
                </Text>
              </HStack>
            </Pressable>

            <Pressable style={styles.homeButton} onPress={() => navigation.navigate('Home')}>
              <HStack space="sm" alignItems="center">
                <Home size={20} color="#4f46e5" />
                <Text color="$indigo600" fontWeight="$semibold">
                  Back to Home
                </Text>
              </HStack>
            </Pressable>
          </HStack>
        </VStack>
      </ScrollView>
    );
  }

  const currentWord = words[currentIndex];

  return (
    <Box flex={1} backgroundColor="$coolGray50">
      {/* Mode toggle */}
      <Box paddingHorizontal="$6" paddingTop="$4">
        <HStack space="md" justifyContent="center" marginBottom="$4">
          <Pressable
            style={[
              styles.modeButton,
              mode === 'multiple-choice' && styles.modeButtonActive,
            ]}
            onPress={() => handleModeChange('multiple-choice')}
          >
            <HStack space="xs" alignItems="center">
              <ListChecks size={18} color={mode === 'multiple-choice' ? '#ffffff' : '#4f46e5'} />
              <Text
                fontSize="$sm"
                fontWeight="$semibold"
                color={mode === 'multiple-choice' ? '$white' : '$indigo600'}
              >
                Multiple Choice
              </Text>
            </HStack>
          </Pressable>

          <Pressable
            style={[
              styles.modeButton,
              mode === 'type-answer' && styles.modeButtonActive,
            ]}
            onPress={() => handleModeChange('type-answer')}
          >
            <HStack space="xs" alignItems="center">
              <Keyboard size={18} color={mode === 'type-answer' ? '#ffffff' : '#4f46e5'} />
              <Text
                fontSize="$sm"
                fontWeight="$semibold"
                color={mode === 'type-answer' ? '$white' : '$indigo600'}
              >
                Type Answer
              </Text>
            </HStack>
          </Pressable>
        </HStack>
      </Box>

      {/* Progress bar */}
      <Box paddingHorizontal="$6" paddingBottom="$2">
        <HStack justifyContent="space-between" alignItems="center" marginBottom="$2">
          <Text fontSize="$sm" color="$coolGray500">
            Question {currentIndex + 1} of {words.length}
          </Text>
          <HStack space="xs" alignItems="center">
            <Check size={16} color="#16a34a" />
            <Text fontSize="$sm" color="$green600" fontWeight="$medium">
              {correctCount} correct
            </Text>
          </HStack>
        </HStack>

        <Box height={6} backgroundColor="$coolGray200" borderRadius="$full" overflow="hidden">
          <Box
            height="100%"
            width={`${((currentIndex + 1) / words.length) * 100}%`}
            backgroundColor="$indigo500"
            borderRadius="$full"
          />
        </Box>
      </Box>

      {/* Quiz component */}
      <Box flex={1} justifyContent="center" paddingHorizontal="$6" paddingBottom="$6">
        {mode === 'multiple-choice' ? (
          <MultipleChoiceQuiz
            key={`mc-${currentWord.id}-${currentIndex}`}
            word={currentWord}
            options={currentOptions}
            onAnswer={handleMultipleChoiceAnswer}
            disabled={waitingForNext}
          />
        ) : (
          <TypeAnswerQuiz
            key={`ta-${currentWord.id}-${currentIndex}`}
            word={currentWord}
            onAnswer={handleTypeAnswer}
            disabled={waitingForNext}
          />
        )}
      </Box>
    </Box>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  modeButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#e0e7ff',
    borderWidth: 2,
    borderColor: '#6366f1',
  },
  modeButtonActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  tryAgainButton: {
    backgroundColor: '#4f46e5',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  homeButton: {
    backgroundColor: '#e0e7ff',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4f46e5',
  },
});
