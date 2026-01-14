import { Box, Text, VStack, Heading } from '@gluestack-ui/themed';
import { FolderOpen } from 'lucide-react-native';

export function AudioLibraryScreen() {
  return (
    <Box flex={1} backgroundColor="$coolGray100" padding="$4">
      <VStack flex={1} alignItems="center" justifyContent="center" space="md">
        <Box
          backgroundColor="$purple100"
          padding="$4"
          borderRadius="$full"
        >
          <FolderOpen size={48} color="#7c3aed" />
        </Box>
        <Heading size="lg" color="$coolGray900">
          Audio Library
        </Heading>
        <Text color="$coolGray600" textAlign="center">
          Coming soon: Manage your uploaded audio files and view their transcripts.
        </Text>
      </VStack>
    </Box>
  );
}
