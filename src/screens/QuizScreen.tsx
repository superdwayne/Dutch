import { Box, Text } from '@gluestack-ui/themed';
import { HelpCircle } from 'lucide-react-native';

export function QuizScreen() {
  return (
    <Box flex={1} backgroundColor="$white" alignItems="center" justifyContent="center">
      <HelpCircle size={48} color="#4f46e5" />
      <Text marginTop="$4">Quiz Screen</Text>
    </Box>
  );
}
