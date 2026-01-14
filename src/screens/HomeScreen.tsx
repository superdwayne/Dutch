import { useCallback, useState } from 'react';
import { ScrollView, Pressable } from 'react-native';
import { useFocusEffect, useNavigation, CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { BookOpen, HelpCircle, List, Headphones, BarChart3, Flame, Clock, Settings } from 'lucide-react-native';
import { getWordsDueForReviewCount, getDailyStreak } from '../services/database';
import type { BottomTabParamList } from '../navigation/BottomTabNavigator';
import type { RootStackParamList } from '../navigation/RootNavigator';

type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<BottomTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const ICON_SIZE = 28;
const PRIMARY_COLOR = '#4f46e5';
const SECONDARY_COLOR = '#6b7280';

interface NavButtonProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}

function NavButton({ icon, label, onPress }: NavButtonProps) {
  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <Box
          backgroundColor={pressed ? '$coolGray100' : '$white'}
          borderRadius="$xl"
          padding="$4"
          width="$40"
          alignItems="center"
          shadowColor="$black"
          shadowOffset={{ width: 0, height: 2 }}
          shadowOpacity={0.1}
          shadowRadius={4}
          sx={{
            elevation: 2,
          }}
        >
          <Box marginBottom="$2">{icon}</Box>
          <Text fontSize="$sm" fontWeight="$medium" color="$coolGray700">
            {label}
          </Text>
        </Box>
      )}
    </Pressable>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  value: number;
  label: string;
}

function StatCard({ icon, value, label }: StatCardProps) {
  return (
    <Box
      backgroundColor="$white"
      borderRadius="$xl"
      padding="$4"
      flex={1}
      marginHorizontal="$1"
      shadowColor="$black"
      shadowOffset={{ width: 0, height: 2 }}
      shadowOpacity={0.1}
      shadowRadius={4}
      sx={{
        elevation: 2,
      }}
    >
      <HStack alignItems="center" space="sm">
        {icon}
        <VStack>
          <Text fontSize="$2xl" fontWeight="$bold" color="$coolGray900">
            {value}
          </Text>
          <Text fontSize="$xs" color="$coolGray500">
            {label}
          </Text>
        </VStack>
      </HStack>
    </Box>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const [wordsDue, setWordsDue] = useState(0);
  const [streak, setStreak] = useState(0);

  useFocusEffect(
    useCallback(() => {
      async function loadStats() {
        try {
          const [dueCount, streakCount] = await Promise.all([
            getWordsDueForReviewCount(),
            getDailyStreak(),
          ]);
          setWordsDue(dueCount);
          setStreak(streakCount);
        } catch (error) {
          console.error('Failed to load home stats:', error);
        }
      }
      loadStats();
    }, [])
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f3f4f6' }}>
      <Box flex={1} padding="$4" paddingTop="$12">
        <VStack space="lg">
          {/* Header */}
          <Box alignItems="center" marginBottom="$2">
            <Heading size="2xl" color="$coolGray900">
              Dutch
            </Heading>
            <Text color="$coolGray600" marginTop="$1">
              Welcome back! Ready to learn?
            </Text>
          </Box>

          {/* Stats Row */}
          <HStack space="sm" marginBottom="$2">
            <StatCard
              icon={<Flame size={24} color="#f97316" />}
              value={streak}
              label="Day Streak"
            />
            <StatCard
              icon={<Clock size={24} color={PRIMARY_COLOR} />}
              value={wordsDue}
              label="Words Due"
            />
          </HStack>

          {/* Navigation Buttons */}
          <VStack space="md" alignItems="center">
            <HStack space="md">
              <NavButton
                icon={<BookOpen size={ICON_SIZE} color={PRIMARY_COLOR} />}
                label="Learn"
                onPress={() => navigation.navigate('Learn')}
              />
              <NavButton
                icon={<HelpCircle size={ICON_SIZE} color={PRIMARY_COLOR} />}
                label="Quiz"
                onPress={() => navigation.navigate('Quiz')}
              />
            </HStack>
            <HStack space="md">
              <NavButton
                icon={<List size={ICON_SIZE} color={PRIMARY_COLOR} />}
                label="Word List"
                onPress={() => navigation.navigate('WordList')}
              />
              <NavButton
                icon={<Headphones size={ICON_SIZE} color={PRIMARY_COLOR} />}
                label="Audio"
                onPress={() => navigation.navigate('Audio')}
              />
            </HStack>
            <HStack space="md">
              <NavButton
                icon={<BarChart3 size={ICON_SIZE} color={PRIMARY_COLOR} />}
                label="Statistics"
                onPress={() => navigation.navigate('Stats')}
              />
              <NavButton
                icon={<Settings size={ICON_SIZE} color={SECONDARY_COLOR} />}
                label="Settings"
                onPress={() => navigation.navigate('Settings')}
              />
            </HStack>
          </VStack>
        </VStack>
      </Box>
    </ScrollView>
  );
}
