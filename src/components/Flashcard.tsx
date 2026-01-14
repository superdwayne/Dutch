import React from 'react';
import { Pressable, StyleSheet, Dimensions } from 'react-native';
import { Box, Text, VStack } from '@gluestack-ui/themed';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import type { Word } from '../types/database';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;
const CARD_HEIGHT = 280;

interface FlashcardProps {
  word: Word;
  isFlipped: boolean;
  onFlip: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Flashcard({ word, isFlipped, onFlip }: FlashcardProps) {
  const rotation = useSharedValue(0);

  React.useEffect(() => {
    rotation.value = withSpring(isFlipped ? 180 : 0, {
      damping: 15,
      stiffness: 100,
    });
  }, [isFlipped, rotation]);

  const frontAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(
      rotation.value,
      [0, 180],
      [0, 180],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden' as const,
      opacity: interpolate(rotation.value, [0, 90], [1, 0], Extrapolation.CLAMP),
    };
  });

  const backAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(
      rotation.value,
      [0, 180],
      [180, 360],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ perspective: 1000 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden' as const,
      opacity: interpolate(rotation.value, [90, 180], [0, 1], Extrapolation.CLAMP),
    };
  });

  return (
    <Pressable onPress={onFlip} style={styles.container}>
      {/* Front of card - Dutch word */}
      <Animated.View style={[styles.card, styles.cardFront, frontAnimatedStyle]}>
        <Box flex={1} padding="$6" justifyContent="center" alignItems="center">
          <VStack space="md" alignItems="center">
            {/* Category label at top */}
            <Box
              backgroundColor="$indigo100"
              paddingHorizontal="$3"
              paddingVertical="$1.5"
              borderRadius="$full"
              position="absolute"
              top={0}
              alignSelf="center"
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
            >
              {word.dutch}
            </Text>

            {/* Tap to flip hint */}
            <Text
              fontSize="$sm"
              color="$coolGray400"
              position="absolute"
              bottom={0}
            >
              Tap to reveal translation
            </Text>
          </VStack>
        </Box>
      </Animated.View>

      {/* Back of card - English translation */}
      <Animated.View style={[styles.card, styles.cardBack, backAnimatedStyle]}>
        <Box flex={1} padding="$6" justifyContent="center" alignItems="center">
          <VStack space="md" alignItems="center">
            {/* Category label at top */}
            <Box
              backgroundColor="$green100"
              paddingHorizontal="$3"
              paddingVertical="$1.5"
              borderRadius="$full"
              position="absolute"
              top={0}
              alignSelf="center"
            >
              <Text fontSize="$sm" color="$green700" fontWeight="$medium">
                {word.category}
              </Text>
            </Box>

            {/* Dutch word (smaller) */}
            <Text
              fontSize="$lg"
              color="$coolGray500"
              textAlign="center"
              marginBottom="$2"
            >
              {word.dutch}
            </Text>

            {/* English translation */}
            <Text
              fontSize={32}
              fontWeight="$bold"
              color="$green700"
              textAlign="center"
            >
              {word.english}
            </Text>

            {/* Tap to flip hint */}
            <Text
              fontSize="$sm"
              color="$coolGray400"
              position="absolute"
              bottom={0}
            >
              Tap to flip back
            </Text>
          </VStack>
        </Box>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    alignSelf: 'center',
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 16,
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  cardFront: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e0e7ff',
  },
  cardBack: {
    backgroundColor: '#f0fdf4',
    borderWidth: 2,
    borderColor: '#bbf7d0',
  },
});
