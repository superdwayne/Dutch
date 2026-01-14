import "./global.css";
import { StatusBar } from 'expo-status-bar';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { config } from '@gluestack-ui/config';
import { NavigationContainer } from '@react-navigation/native';
import { BottomTabNavigator } from './src/navigation';

export default function App() {
  return (
    <GluestackUIProvider config={config}>
      <NavigationContainer>
        <BottomTabNavigator />
        <StatusBar style="auto" />
      </NavigationContainer>
    </GluestackUIProvider>
  );
}
