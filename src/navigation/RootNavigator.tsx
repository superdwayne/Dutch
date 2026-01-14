import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabNavigator } from './BottomTabNavigator';
import { WordListScreen, AddWordScreen, WordDetailScreen, SettingsScreen } from '../screens';
import { PronunciationPracticeScreen, AudioUploadScreen, TranscriptViewerScreen, AudioLibraryScreen } from '../screens';

export type RootStackParamList = {
  MainTabs: undefined;
  WordList: { category?: string } | undefined;
  AddWord: undefined;
  WordDetail: { wordId: number };
  Settings: undefined;
  PronunciationPractice: { wordId?: number } | undefined;
  AudioUpload: undefined;
  TranscriptViewer: { recordingId: number };
  AudioLibrary: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
      <Stack.Screen
        name="WordList"
        component={WordListScreen}
        options={{
          headerShown: true,
          headerTitle: '',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
      <Stack.Screen
        name="AddWord"
        component={AddWordScreen}
        options={{
          headerShown: true,
          headerTitle: '',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
      <Stack.Screen
        name="WordDetail"
        component={WordDetailScreen}
        options={{
          headerShown: true,
          headerTitle: 'Word Details',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerShown: true,
          headerTitle: 'Settings',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
      <Stack.Screen
        name="PronunciationPractice"
        component={PronunciationPracticeScreen}
        options={{
          headerShown: true,
          headerTitle: 'Pronunciation Practice',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
      <Stack.Screen
        name="AudioUpload"
        component={AudioUploadScreen}
        options={{
          headerShown: true,
          headerTitle: 'Upload Audio',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
      <Stack.Screen
        name="TranscriptViewer"
        component={TranscriptViewerScreen}
        options={{
          headerShown: true,
          headerTitle: 'Transcript',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
      <Stack.Screen
        name="AudioLibrary"
        component={AudioLibraryScreen}
        options={{
          headerShown: true,
          headerTitle: 'Audio Library',
          headerBackTitle: 'Back',
          headerTintColor: '#4f46e5',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#ffffff',
          },
        }}
      />
    </Stack.Navigator>
  );
}
