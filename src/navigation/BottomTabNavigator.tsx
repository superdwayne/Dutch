import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, BookOpen, HelpCircle, Headphones, BarChart3 } from 'lucide-react-native';
import {
  HomeScreen,
  LearnScreen,
  QuizScreen,
  AudioScreen,
  StatsScreen,
} from '../screens';

export type BottomTabParamList = {
  Home: undefined;
  Learn: undefined;
  Quiz: undefined;
  Audio: undefined;
  Stats: undefined;
};

const Tab = createBottomTabNavigator<BottomTabParamList>();

const TAB_ICON_SIZE = 24;
const ACTIVE_COLOR = '#4f46e5';
const INACTIVE_COLOR = '#9ca3af';

export function BottomTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: ACTIVE_COLOR,
        tabBarInactiveTintColor: INACTIVE_COLOR,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }) => <Home size={TAB_ICON_SIZE} color={color} />,
        }}
      />
      <Tab.Screen
        name="Learn"
        component={LearnScreen}
        options={{
          tabBarIcon: ({ color }) => <BookOpen size={TAB_ICON_SIZE} color={color} />,
        }}
      />
      <Tab.Screen
        name="Quiz"
        component={QuizScreen}
        options={{
          tabBarIcon: ({ color }) => <HelpCircle size={TAB_ICON_SIZE} color={color} />,
        }}
      />
      <Tab.Screen
        name="Audio"
        component={AudioScreen}
        options={{
          tabBarIcon: ({ color }) => <Headphones size={TAB_ICON_SIZE} color={color} />,
        }}
      />
      <Tab.Screen
        name="Stats"
        component={StatsScreen}
        options={{
          tabBarIcon: ({ color }) => <BarChart3 size={TAB_ICON_SIZE} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
