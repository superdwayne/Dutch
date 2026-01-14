import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Dimensions } from 'react-native';
import { Box, Text, VStack } from '@gluestack-ui/themed';
import { Check, X } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { Word } from '../types/database';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;

export interface MultipleChoiceOption {
  id: number;
  english: string;
  isCorrect: boolean;
}

interface MultipleChoiceQuizProps {
  word: Word;
  options: MultipleChoiceOption[];
  onAnswer: (selectedOption: MultipleChoiceOption) => void;
  disabled?: boolean;
}

export function MultipleChoiceQuiz({
  word,
  options,
  onAnswer,
  disabled = false,
}: MultipleChoiceQuizProps) {
  const [selectedOption, setSelectedOption] = useState<MultipleChoiceOption | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);

  const handleOptionPress = (option: MultipleChoiceOption) => {
    if (hasAnswered || disabled) return;

    setSelectedOption(option);
    setHasAnswered(true);

    // Delay the onAnswer callback slightly to show the visual feedback
    setTimeout(() => {
      onAnswer(option);
    }, 1000);
  };

  const getOptionStyle = (option: MultipleChoiceOption) => {
    if (!hasAnswered) {
      return styles.optionDefault;
    }

    if (option.isCorrect) {
      return styles.optionCorrect;
    }

    if (selectedOption?.id === option.id && !option.isCorrect) {
      return styles.optionIncorrect;
    }

    return styles.optionDefault;
  };

  const getOptionTextColor = (option: MultipleChoiceOption) => {
    if (!hasAnswered) {
      return '$coolGray700';
    }

    if (option.isCorrect) {
      return '$green800';
    }

    if (selectedOption?.id === option.id && !option.isCorrect) {
      return '$red800';
    }

    return '$coolGray400';
  };

  const renderIcon = (option: MultipleChoiceOption) => {
    if (!hasAnswered) return null;

    if (option.isCorrect) {
      return <Check size={20} color="#166534" />;
    }

    if (selectedOption?.id === option.id && !option.isCorrect) {
      return <X size={20} color="#991b1b" />;
    }

    return null;
  };

  return (
    <Box style={styles.container}>
      {/* Question Card */}
      <Box style={styles.questionCard}>
        <VStack space="sm" alignItems="center">
          {/* Category label */}
          <Box
            backgroundColor="$indigo100"
            paddingHorizontal="$3"
            paddingVertical="$1.5"
            borderRadius="$full"
          >
            <Text fontSize="$sm" color="$indigo700" fontWeight="$medium">
              {word.category}
            </Text>
          </Box>

          {/* Dutch word */}
          <Text
            fontSize={32}
            fontWeight="$bold"
            color="$coolGray900"
            textAlign="center"
            marginTop="$4"
          >
            {word.dutch}
          </Text>

          {/* Instruction */}
          <Text fontSize="$sm" color="$coolGray500" marginTop="$2">
            Select the correct translation
          </Text>
        </VStack>
      </Box>

      {/* Answer Options */}
      <VStack space="md" marginTop="$6">
        {options.map((option, index) => (
          <Pressable
            key={option.id}
            onPress={() => handleOptionPress(option)}
            disabled={hasAnswered || disabled}
            style={[styles.optionButton, getOptionStyle(option)]}
          >
            <Box
              flexDirection="row"
              alignItems="center"
              justifyContent="space-between"
              paddingHorizontal="$4"
              paddingVertical="$4"
            >
              <Box flexDirection="row" alignItems="center" flex={1}>
                <Box
                  width={28}
                  height={28}
                  borderRadius={14}
                  backgroundColor={hasAnswered && option.isCorrect ? '$green100' : '$coolGray100'}
                  alignItems="center"
                  justifyContent="center"
                  marginRight="$3"
                >
                  <Text
                    fontSize="$sm"
                    fontWeight="$semibold"
                    color={hasAnswered && option.isCorrect ? '$green700' : '$coolGray600'}
                  >
                    {String.fromCharCode(65 + index)}
                  </Text>
                </Box>
                <Text
                  fontSize="$md"
                  fontWeight="$medium"
                  color={getOptionTextColor(option)}
                  flex={1}
                >
                  {option.english}
                </Text>
              </Box>
              {renderIcon(option)}
            </Box>
          </Pressable>
        ))}
      </VStack>
    </Box>
  );
}

/**
 * Shuffle an array using Fisher-Yates algorithm
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Create multiple choice options from a target word and distractor words
 */
export function createMultipleChoiceOptions(
  targetWord: Word,
  distractorWords: Word[]
): MultipleChoiceOption[] {
  const correctOption: MultipleChoiceOption = {
    id: targetWord.id,
    english: targetWord.english,
    isCorrect: true,
  };

  const distractorOptions: MultipleChoiceOption[] = distractorWords
    .filter(w => w.id !== targetWord.id)
    .slice(0, 3)
    .map(w => ({
      id: w.id,
      english: w.english,
      isCorrect: false,
    }));

  return shuffleArray([correctOption, ...distractorOptions]);
}

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    alignSelf: 'center',
  },
  questionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 2,
    borderColor: '#e0e7ff',
  },
  optionButton: {
    borderRadius: 12,
    borderWidth: 2,
    overflow: 'hidden',
  },
  optionDefault: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
  },
  optionCorrect: {
    backgroundColor: '#dcfce7',
    borderColor: '#86efac',
  },
  optionIncorrect: {
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
  },
});
