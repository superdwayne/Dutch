import { Box, Text } from '@gluestack-ui/themed';
import { BookOpen } from 'lucide-react-native';

export function LearnScreen() {
  return (
    <Box flex={1} backgroundColor="$white" alignItems="center" justifyContent="center">
      <BookOpen size={48} color="#4f46e5" />
      <Text marginTop="$4">Learn Screen</Text>
    </Box>
  );
}
