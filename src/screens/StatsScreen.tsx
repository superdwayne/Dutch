import { useCallback, useState } from 'react';
import { ScrollView, Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { BarChart3, BookCheck, Target, Flame, Clock, ChevronRight } from 'lucide-react-native';
import {
  getWordsLearnedCount,
  getOverallAccuracy,
  getDailyStreak,
  getWordsDueForReviewCount,
  getAccuracyByCategory,
  type CategoryAccuracy,
} from '../services/database';
import type { RootStackParamList } from '../navigation/RootNavigator';

const PRIMARY_COLOR = '#4f46e5';
const SUCCESS_COLOR = '#22c55e';
const WARNING_COLOR = '#f97316';
const DANGER_COLOR = '#ef4444';

type StatsNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface StatCardProps {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  sublabel?: string;
}

function StatCard({ icon, value, label, sublabel }: StatCardProps) {
  return (
    <Box
      backgroundColor="$white"
      borderRadius="$xl"
      padding="$5"
      shadowColor="$black"
      shadowOffset={{ width: 0, height: 2 }}
      shadowOpacity={0.1}
      shadowRadius={4}
      sx={{
        elevation: 2,
      }}
    >
      <HStack alignItems="center" space="md">
        <Box
          backgroundColor="$coolGray100"
          borderRadius="$full"
          padding="$3"
        >
          {icon}
        </Box>
        <VStack flex={1}>
          <Text fontSize="$3xl" fontWeight="$bold" color="$coolGray900">
            {value}
          </Text>
          <Text fontSize="$sm" color="$coolGray600" fontWeight="$medium">
            {label}
          </Text>
          {sublabel && (
            <Text fontSize="$xs" color="$coolGray400">
              {sublabel}
            </Text>
          )}
        </VStack>
      </HStack>
    </Box>
  );
}

function StatCardCompact({ icon, value, label }: StatCardProps) {
  return (
    <Box
      backgroundColor="$white"
      borderRadius="$xl"
      padding="$4"
      flex={1}
      shadowColor="$black"
      shadowOffset={{ width: 0, height: 2 }}
      shadowOpacity={0.1}
      shadowRadius={4}
      sx={{
        elevation: 2,
      }}
    >
      <VStack alignItems="center" space="sm">
        <Box
          backgroundColor="$coolGray100"
          borderRadius="$full"
          padding="$3"
        >
          {icon}
        </Box>
        <Text fontSize="$2xl" fontWeight="$bold" color="$coolGray900">
          {value}
        </Text>
        <Text fontSize="$xs" color="$coolGray500" textAlign="center">
          {label}
        </Text>
      </VStack>
    </Box>
  );
}

export function StatsScreen() {
  const navigation = useNavigation<StatsNavigationProp>();
  const [wordsLearned, setWordsLearned] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wordsDue, setWordsDue] = useState(0);
  const [categoryAccuracies, setCategoryAccuracies] = useState<CategoryAccuracy[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      async function loadStats() {
        try {
          setIsLoading(true);
          const [learned, acc, streakCount, dueCount, catAccuracies] = await Promise.all([
            getWordsLearnedCount(),
            getOverallAccuracy(),
            getDailyStreak(),
            getWordsDueForReviewCount(),
            getAccuracyByCategory(),
          ]);
          setWordsLearned(learned);
          setAccuracy(acc);
          setStreak(streakCount);
          setWordsDue(dueCount);
          setCategoryAccuracies(catAccuracies);
        } catch (error) {
          console.error('Failed to load statistics:', error);
        } finally {
          setIsLoading(false);
        }
      }
      loadStats();
    }, [])
  );

  const getAccuracyColor = (acc: number): string => {
    if (acc >= 80) return SUCCESS_COLOR;
    if (acc >= 60) return WARNING_COLOR;
    return '#ef4444';
  };

  const getPerformanceMessage = (acc: number): string => {
    if (acc >= 90) return 'Excellent!';
    if (acc >= 80) return 'Great job!';
    if (acc >= 70) return 'Good progress!';
    if (acc >= 60) return 'Keep practicing!';
    if (acc > 0) return 'Room for improvement';
    return 'Start learning to see your stats!';
  };

  if (isLoading) {
    return (
      <Box flex={1} backgroundColor="$coolGray100" alignItems="center" justifyContent="center">
        <BarChart3 size={48} color={PRIMARY_COLOR} />
        <Text marginTop="$4" color="$coolGray600">Loading statistics...</Text>
      </Box>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f3f4f6' }}>
      <Box flex={1} padding="$4" paddingTop="$12">
        <VStack space="lg">
          {/* Header */}
          <Box alignItems="center" marginBottom="$2">
            <Heading size="xl" color="$coolGray900">
              Your Progress
            </Heading>
            <Text color="$coolGray600" marginTop="$1">
              {getPerformanceMessage(accuracy)}
            </Text>
          </Box>

          {/* Main Stats */}
          <VStack space="md">
            {/* Words Learned */}
            <StatCard
              icon={<BookCheck size={28} color={SUCCESS_COLOR} />}
              value={wordsLearned}
              label="Words Learned"
              sublabel="Reviewed at least once correctly"
            />

            {/* Overall Accuracy */}
            <StatCard
              icon={<Target size={28} color={getAccuracyColor(accuracy)} />}
              value={`${accuracy}%`}
              label="Overall Accuracy"
              sublabel="Based on all quiz and review attempts"
            />
          </VStack>

          {/* Compact Stats Row */}
          <HStack space="md">
            <StatCardCompact
              icon={<Flame size={24} color={WARNING_COLOR} />}
              value={streak}
              label="Day Streak"
            />
            <StatCardCompact
              icon={<Clock size={24} color={PRIMARY_COLOR} />}
              value={wordsDue}
              label="Words Due"
            />
          </HStack>

          {/* Accuracy Progress Bar */}
          <Box
            backgroundColor="$white"
            borderRadius="$xl"
            padding="$4"
            shadowColor="$black"
            shadowOffset={{ width: 0, height: 2 }}
            shadowOpacity={0.1}
            shadowRadius={4}
            sx={{
              elevation: 2,
            }}
          >
            <Text fontSize="$sm" fontWeight="$medium" color="$coolGray700" marginBottom="$2">
              Accuracy Progress
            </Text>
            <Box
              backgroundColor="$coolGray200"
              borderRadius="$full"
              height={12}
              overflow="hidden"
            >
              <Box
                backgroundColor={getAccuracyColor(accuracy)}
                height="100%"
                borderRadius="$full"
                style={{ width: `${accuracy}%` }}
              />
            </Box>
            <HStack justifyContent="space-between" marginTop="$2">
              <Text fontSize="$xs" color="$coolGray400">0%</Text>
              <Text fontSize="$xs" color="$coolGray400">50%</Text>
              <Text fontSize="$xs" color="$coolGray400">100%</Text>
            </HStack>
          </Box>

          {/* Category Accuracy Breakdown */}
          {categoryAccuracies.length > 0 && (
            <Box
              backgroundColor="$white"
              borderRadius="$xl"
              padding="$4"
              shadowColor="$black"
              shadowOffset={{ width: 0, height: 2 }}
              shadowOpacity={0.1}
              shadowRadius={4}
              sx={{
                elevation: 2,
              }}
            >
              <HStack alignItems="center" marginBottom="$3">
                <BarChart3 size={18} color={PRIMARY_COLOR} />
                <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900" marginLeft="$2">
                  Accuracy by Category
                </Text>
              </HStack>
              <Text fontSize="$xs" color="$coolGray500" marginBottom="$4">
                Sorted by weakest areas first. Tap to view words.
              </Text>
              <VStack space="md">
                {categoryAccuracies.map((cat) => (
                  <Pressable
                    key={cat.category}
                    onPress={() => navigation.navigate('WordList', { category: cat.category })}
                  >
                    {({ pressed }) => (
                      <Box
                        backgroundColor={pressed ? '$coolGray50' : '$white'}
                        borderRadius="$lg"
                        padding="$3"
                        borderWidth={1}
                        borderColor="$coolGray100"
                      >
                        <HStack justifyContent="space-between" alignItems="center" marginBottom="$2">
                          <Text fontSize="$sm" fontWeight="$medium" color="$coolGray800">
                            {cat.category}
                          </Text>
                          <HStack alignItems="center" space="sm">
                            <Text
                              fontSize="$sm"
                              fontWeight="$bold"
                              color={getAccuracyColor(cat.accuracy)}
                            >
                              {cat.accuracy}%
                            </Text>
                            <ChevronRight size={16} color="#9ca3af" />
                          </HStack>
                        </HStack>
                        <Box
                          backgroundColor="$coolGray200"
                          borderRadius="$full"
                          height={8}
                          overflow="hidden"
                        >
                          <Box
                            backgroundColor={getAccuracyColor(cat.accuracy)}
                            height="100%"
                            borderRadius="$full"
                            style={{ width: `${cat.accuracy}%` }}
                          />
                        </Box>
                        <Text fontSize="$2xs" color="$coolGray400" marginTop="$1">
                          {cat.correctReviews}/{cat.totalReviews} correct
                        </Text>
                      </Box>
                    )}
                  </Pressable>
                ))}
              </VStack>
            </Box>
          )}

          {/* Empty State Message */}
          {wordsLearned === 0 && (
            <Box
              backgroundColor="$indigo50"
              borderRadius="$xl"
              padding="$4"
              borderWidth={1}
              borderColor="$indigo200"
            >
              <Text fontSize="$sm" color="$indigo700" textAlign="center">
                Start learning with flashcards or quizzes to see your statistics grow!
              </Text>
            </Box>
          )}
        </VStack>
      </Box>
    </ScrollView>
  );
}
