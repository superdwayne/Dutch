import "./global.css";
import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { View, Text } from 'react-native';
import { RootNavigator } from './src/navigation';
import { ThemeProvider } from './src/components';
import { initializeDatabaseAndSeed, configureNotifications, initializeReminders } from './src/services';

export default function App() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function initialize() {
      try {
        // Configure notification handler
        configureNotifications();

        // Initialize database and seed data
        await initializeDatabaseAndSeed();

        // Initialize reminders based on saved settings
        await initializeReminders();
      } catch (error) {
        console.error('Failed to initialize app:', error);
      } finally {
        setIsReady(true);
      }
    }
    initialize();
  }, []);

  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <ThemeProvider>
      <NavigationContainer>
        <RootNavigator />
        <StatusBar style="auto" />
      </NavigationContainer>
    </ThemeProvider>
  );
}
