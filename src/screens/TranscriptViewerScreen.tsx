import { Box, Text, VStack, Heading } from '@gluestack-ui/themed';
import { FileText } from 'lucide-react-native';

export function TranscriptViewerScreen() {
  return (
    <Box flex={1} backgroundColor="$coolGray100" padding="$4">
      <VStack flex={1} alignItems="center" justifyContent="center" space="md">
        <Box
          backgroundColor="$purple100"
          padding="$4"
          borderRadius="$full"
        >
          <FileText size={48} color="#7c3aed" />
        </Box>
        <Heading size="lg" color="$coolGray900">
          Transcript Viewer
        </Heading>
        <Text color="$coolGray600" textAlign="center">
          Coming soon: View transcripts with highlighted known/unknown words and audio playback.
        </Text>
      </VStack>
    </Box>
  );
}
