import { Box, Text } from '@gluestack-ui/themed';
import { Home } from 'lucide-react-native';

export function HomeScreen() {
  return (
    <Box flex={1} backgroundColor="$white" alignItems="center" justifyContent="center">
      <Home size={48} color="#4f46e5" />
      <Text marginTop="$4">Home Screen</Text>
    </Box>
  );
}
