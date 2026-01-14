import { Box, Text, VStack, Heading } from '@gluestack-ui/themed';
import { Mic } from 'lucide-react-native';

export function PronunciationPracticeScreen() {
  return (
    <Box flex={1} backgroundColor="$coolGray100" padding="$4">
      <VStack flex={1} alignItems="center" justifyContent="center" space="md">
        <Box
          backgroundColor="$indigo100"
          padding="$4"
          borderRadius="$full"
        >
          <Mic size={48} color="#4f46e5" />
        </Box>
        <Heading size="lg" color="$coolGray900">
          Pronunciation Practice
        </Heading>
        <Text color="$coolGray600" textAlign="center">
          Coming soon: Record yourself saying Dutch words and get AI feedback on your pronunciation.
        </Text>
      </VStack>
    </Box>
  );
}
