import { Box, Text } from '@gluestack-ui/themed';
import { Headphones } from 'lucide-react-native';

export function AudioScreen() {
  return (
    <Box flex={1} backgroundColor="$white" alignItems="center" justifyContent="center">
      <Headphones size={48} color="#4f46e5" />
      <Text marginTop="$4">Audio Screen</Text>
    </Box>
  );
}
