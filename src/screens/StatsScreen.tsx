import { Box, Text } from '@gluestack-ui/themed';
import { BarChart3 } from 'lucide-react-native';

export function StatsScreen() {
  return (
    <Box flex={1} backgroundColor="$white" alignItems="center" justifyContent="center">
      <BarChart3 size={48} color="#4f46e5" />
      <Text marginTop="$4">Statistics Screen</Text>
    </Box>
  );
}
