import "./global.css";
import { StatusBar } from 'expo-status-bar';
import { GluestackUIProvider, Text, Box } from '@gluestack-ui/themed';
import { config } from '@gluestack-ui/config';
import { BookOpen } from 'lucide-react-native';

export default function App() {
  return (
    <GluestackUIProvider config={config}>
      <Box flex={1} backgroundColor="$white" alignItems="center" justifyContent="center">
        <BookOpen size={48} color="#4f46e5" />
        <Text>Open up App.tsx to start working on your app!</Text>
        <StatusBar style="auto" />
      </Box>
    </GluestackUIProvider>
  );
}
