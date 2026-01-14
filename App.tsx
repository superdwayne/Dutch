import "./global.css";
import { StatusBar } from 'expo-status-bar';
import { GluestackUIProvider, Text, Box } from '@gluestack-ui/themed';
import { config } from '@gluestack-ui/config';
import { BookOpen } from 'lucide-react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useEffect } from 'react';

export default function App() {
  const scale = useSharedValue(0.5);

  useEffect(() => {
    scale.value = withSpring(1);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <GluestackUIProvider config={config}>
      <Box flex={1} backgroundColor="$white" alignItems="center" justifyContent="center">
        <Animated.View style={animatedStyle}>
          <BookOpen size={48} color="#4f46e5" />
        </Animated.View>
        <Text>Open up App.tsx to start working on your app!</Text>
        <StatusBar style="auto" />
      </Box>
    </GluestackUIProvider>
  );
}
