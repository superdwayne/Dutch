import { Box, Text, VStack, Heading } from '@gluestack-ui/themed';
import { Upload } from 'lucide-react-native';

export function AudioUploadScreen() {
  return (
    <Box flex={1} backgroundColor="$coolGray100" padding="$4">
      <VStack flex={1} alignItems="center" justifyContent="center" space="md">
        <Box
          backgroundColor="$indigo100"
          padding="$4"
          borderRadius="$full"
        >
          <Upload size={48} color="#4f46e5" />
        </Box>
        <Heading size="lg" color="$coolGray900">
          Upload Audio
        </Heading>
        <Text color="$coolGray600" textAlign="center">
          Coming soon: Upload podcasts or audio lessons and get them transcribed with vocabulary extraction.
        </Text>
      </VStack>
    </Box>
  );
}
