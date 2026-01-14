import React, { useState } from 'react';
import { Pressable, StyleSheet, Dimensions, TextInput } from 'react-native';
import { Box, Text, VStack } from '@gluestack-ui/themed';
import { Check, X } from 'lucide-react-native';
import type { Word } from '../types/database';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;

interface TypeAnswerQuizProps {
  word: Word;
  onAnswer: (isCorrect: boolean, userAnswer: string) => void;
  disabled?: boolean;
}

/**
 * Normalize a string for comparison:
 * - Convert to lowercase
 * - Trim whitespace
 * - Remove extra spaces
 */
function normalizeAnswer(answer: string): string {
  return answer.toLowerCase().trim().replace(/\s+/g, ' ');
}

/**
 * Check if the user's answer matches the correct answer
 * Uses case-insensitive comparison
 */
function checkAnswer(userAnswer: string, correctAnswer: string): boolean {
  return normalizeAnswer(userAnswer) === normalizeAnswer(correctAnswer);
}

export function TypeAnswerQuiz({
  word,
  onAnswer,
  disabled = false,
}: TypeAnswerQuizProps) {
  const [userInput, setUserInput] = useState('');
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const handleSubmit = () => {
    if (hasAnswered || disabled || userInput.trim() === '') return;

    const correct = checkAnswer(userInput, word.english);
    setIsCorrect(correct);
    setHasAnswered(true);

    // Delay the callback to show visual feedback
    setTimeout(() => {
      onAnswer(correct, userInput);
    }, 1500);
  };

  const getInputStyle = () => {
    if (!hasAnswered) {
      return styles.inputDefault;
    }
    return isCorrect ? styles.inputCorrect : styles.inputIncorrect;
  };

  const getButtonStyle = () => {
    if (!hasAnswered) {
      return styles.submitButtonDefault;
    }
    return isCorrect ? styles.submitButtonCorrect : styles.submitButtonIncorrect;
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
            Type the English translation
          </Text>
        </VStack>
      </Box>

      {/* Answer Input Section */}
      <VStack space="md" marginTop="$6">
        {/* Text Input */}
        <Box style={[styles.inputContainer, getInputStyle()]}>
          <TextInput
            style={styles.textInput}
            placeholder="Enter translation..."
            placeholderTextColor="#9ca3af"
            value={userInput}
            onChangeText={setUserInput}
            editable={!hasAnswered && !disabled}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />
          {hasAnswered && (
            <Box style={styles.iconContainer}>
              {isCorrect ? (
                <Check size={24} color="#166534" />
              ) : (
                <X size={24} color="#991b1b" />
              )}
            </Box>
          )}
        </Box>

        {/* Submit Button */}
        <Pressable
          onPress={handleSubmit}
          disabled={hasAnswered || disabled || userInput.trim() === ''}
          style={[styles.submitButton, getButtonStyle()]}
        >
          <Text
            fontSize="$md"
            fontWeight="$semibold"
            color={hasAnswered ? (isCorrect ? '$green800' : '$red800') : '$white'}
          >
            {hasAnswered
              ? isCorrect
                ? 'Correct!'
                : 'Incorrect'
              : 'Check Answer'}
          </Text>
        </Pressable>

        {/* Show correct answer if wrong */}
        {hasAnswered && !isCorrect && (
          <Box style={styles.correctAnswerBox}>
            <Text fontSize="$sm" color="$coolGray600">
              Correct answer:
            </Text>
            <Text fontSize="$lg" fontWeight="$bold" color="$green700" marginTop="$1">
              {word.english}
            </Text>
          </Box>
        )}
      </VStack>
    </Box>
  );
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
  inputContainer: {
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  inputDefault: {
    borderColor: '#e5e7eb',
  },
  inputCorrect: {
    borderColor: '#86efac',
    backgroundColor: '#dcfce7',
  },
  inputIncorrect: {
    borderColor: '#fca5a5',
    backgroundColor: '#fee2e2',
  },
  textInput: {
    flex: 1,
    fontSize: 18,
    paddingVertical: 16,
    color: '#1f2937',
  },
  iconContainer: {
    marginLeft: 8,
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDefault: {
    backgroundColor: '#4f46e5',
  },
  submitButtonCorrect: {
    backgroundColor: '#dcfce7',
    borderWidth: 2,
    borderColor: '#86efac',
  },
  submitButtonIncorrect: {
    backgroundColor: '#fee2e2',
    borderWidth: 2,
    borderColor: '#fca5a5',
  },
  correctAnswerBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
});
