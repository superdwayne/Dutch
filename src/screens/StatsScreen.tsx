import { useCallback, useState } from 'react';
import { ScrollView, Pressable, Dimensions, View, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Box, Text, VStack, HStack, Heading } from '@gluestack-ui/themed';
import { BarChart3, BookCheck, Target, Flame, Clock, ChevronRight, Timer, TrendingUp, Mic, TrendingDown, Minus, AlertCircle } from 'lucide-react-native';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import {
  getWordsLearnedCount,
  getOverallAccuracy,
  getDailyStreak,
  getWordsDueForReviewCount,
  getAccuracyByCategory,
  getTimeStats,
  getReviewsPerDay,
  getPronunciationStats,
  getWordsNeedingPronunciationPractice,
  type CategoryAccuracy,
  type TimeStats,
  type DailyReviewCount,
  type PronunciationStats,
  type WordNeedingPractice,
} from '../services/database';
import type { RootStackParamList } from '../navigation/RootNavigator';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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

/**
 * Format milliseconds to a human-readable duration
 */
function formatDuration(ms: number): string {
  if (ms === 0) return '0m';

  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }

  if (minutes > 0) {
    return `${minutes}m`;
  }

  return `${seconds}s`;
}

/**
 * Format date string to short day name (Mon, Tue, etc.)
 */
function formatDayShort(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

/**
 * Simple SVG Line Chart component
 */
interface SimpleLineChartProps {
  data: DailyReviewCount[];
  width: number;
  height: number;
}

function SimpleLineChart({ data, width, height }: SimpleLineChartProps) {
  const padding = { top: 20, right: 20, bottom: 30, left: 35 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Calculate max value for scaling
  const maxValue = Math.max(...data.map(d => d.count), 1);
  const yAxisMax = Math.ceil(maxValue / 5) * 5 || 5; // Round up to nearest 5

  // Calculate points
  const points = data.map((d, i) => {
    const x = padding.left + (i * chartWidth) / (data.length - 1 || 1);
    const y = padding.top + chartHeight - (d.count / yAxisMax) * chartHeight;
    return { x, y, count: d.count, date: d.date };
  });

  // Create smooth curve path (using line segments for simplicity)
  const linePath = points
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(' ');

  // Create area fill path
  const areaPath = `${linePath} L ${points[points.length - 1]?.x || 0} ${padding.top + chartHeight} L ${padding.left} ${padding.top + chartHeight} Z`;

  // Y-axis labels
  const yLabels = [0, yAxisMax / 2, yAxisMax];

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {yLabels.map((value, i) => {
          const y = padding.top + chartHeight - (value / yAxisMax) * chartHeight;
          return (
            <Line
              key={`grid-${i}`}
              x1={padding.left}
              y1={y}
              x2={width - padding.right}
              y2={y}
              stroke="#f3f4f6"
              strokeWidth={1}
              strokeDasharray="3,3"
            />
          );
        })}

        {/* Area fill */}
        <Path d={areaPath} fill="rgba(79, 70, 229, 0.1)" />

        {/* Line */}
        <Path d={linePath} fill="none" stroke={PRIMARY_COLOR} strokeWidth={2} />

        {/* Data points */}
        {points.map((p, i) => (
          <Circle key={`point-${i}`} cx={p.x} cy={p.y} r={4} fill={PRIMARY_COLOR} />
        ))}

        {/* X-axis labels */}
        {points.map((p, i) => (
          <SvgText
            key={`xlabel-${i}`}
            x={p.x}
            y={height - 8}
            fontSize={9}
            fill="#6b7280"
            textAnchor="middle"
          >
            {formatDayShort(p.date)}
          </SvgText>
        ))}

        {/* Y-axis labels */}
        {yLabels.map((value, i) => {
          const y = padding.top + chartHeight - (value / yAxisMax) * chartHeight;
          return (
            <SvgText
              key={`ylabel-${i}`}
              x={padding.left - 8}
              y={y + 4}
              fontSize={9}
              fill="#6b7280"
              textAnchor="end"
            >
              {Math.round(value)}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

export function StatsScreen() {
  const navigation = useNavigation<StatsNavigationProp>();
  const [wordsLearned, setWordsLearned] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wordsDue, setWordsDue] = useState(0);
  const [categoryAccuracies, setCategoryAccuracies] = useState<CategoryAccuracy[]>([]);
  const [timeStats, setTimeStats] = useState<TimeStats | null>(null);
  const [dailyReviews, setDailyReviews] = useState<DailyReviewCount[]>([]);
  const [pronunciationStats, setPronunciationStats] = useState<PronunciationStats | null>(null);
  const [wordsNeedingPractice, setWordsNeedingPractice] = useState<WordNeedingPractice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      async function loadStats() {
        try {
          setIsLoading(true);
          const [learned, acc, streakCount, dueCount, catAccuracies, timeData, reviewsData, pronStats, needsPractice] = await Promise.all([
            getWordsLearnedCount(),
            getOverallAccuracy(),
            getDailyStreak(),
            getWordsDueForReviewCount(),
            getAccuracyByCategory(),
            getTimeStats(),
            getReviewsPerDay(7),
            getPronunciationStats(),
            getWordsNeedingPronunciationPractice(5),
          ]);
          setWordsLearned(learned);
          setAccuracy(acc);
          setStreak(streakCount);
          setWordsDue(dueCount);
          setCategoryAccuracies(catAccuracies);
          setTimeStats(timeData);
          setDailyReviews(reviewsData);
          setPronunciationStats(pronStats);
          setWordsNeedingPractice(needsPractice);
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

  const getTrendInfo = (trend: PronunciationStats['improvementTrend']) => {
    switch (trend) {
      case 'improving':
        return { icon: TrendingUp, color: SUCCESS_COLOR, text: 'Improving' };
      case 'declining':
        return { icon: TrendingDown, color: DANGER_COLOR, text: 'Needs work' };
      case 'stable':
        return { icon: Minus, color: WARNING_COLOR, text: 'Stable' };
      default:
        return { icon: AlertCircle, color: '#9ca3af', text: 'Keep practicing' };
    }
  };

  const getPronunciationScoreColor = (score: number): string => {
    if (score >= 90) return SUCCESS_COLOR;
    if (score >= 70) return '#84cc16'; // lime
    if (score >= 50) return WARNING_COLOR;
    return DANGER_COLOR;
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

          {/* Time-Based Statistics */}
          {timeStats && (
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
                <Timer size={18} color={PRIMARY_COLOR} />
                <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900" marginLeft="$2">
                  Time Statistics
                </Text>
              </HStack>

              <VStack space="md">
                {/* Total Time & Average Session */}
                <HStack space="md">
                  <Box
                    flex={1}
                    backgroundColor="$coolGray50"
                    borderRadius="$lg"
                    padding="$3"
                    alignItems="center"
                  >
                    <Clock size={20} color={PRIMARY_COLOR} />
                    <Text fontSize="$lg" fontWeight="$bold" color="$coolGray900" marginTop="$1">
                      {formatDuration(timeStats.totalTimeMs)}
                    </Text>
                    <Text fontSize="$2xs" color="$coolGray500" textAlign="center">
                      Total Time
                    </Text>
                  </Box>
                  <Box
                    flex={1}
                    backgroundColor="$coolGray50"
                    borderRadius="$lg"
                    padding="$3"
                    alignItems="center"
                  >
                    <Timer size={20} color={SUCCESS_COLOR} />
                    <Text fontSize="$lg" fontWeight="$bold" color="$coolGray900" marginTop="$1">
                      {formatDuration(timeStats.averageSessionDurationMs)}
                    </Text>
                    <Text fontSize="$2xs" color="$coolGray500" textAlign="center">
                      Avg Session
                    </Text>
                  </Box>
                </HStack>

                {/* Words Reviewed Counts */}
                <HStack space="sm">
                  <Box
                    flex={1}
                    backgroundColor="$indigo50"
                    borderRadius="$lg"
                    padding="$3"
                    alignItems="center"
                  >
                    <Text fontSize="$xl" fontWeight="$bold" color="$indigo600">
                      {timeStats.wordsReviewedToday}
                    </Text>
                    <Text fontSize="$2xs" color="$indigo500">
                      Today
                    </Text>
                  </Box>
                  <Box
                    flex={1}
                    backgroundColor="$green50"
                    borderRadius="$lg"
                    padding="$3"
                    alignItems="center"
                  >
                    <Text fontSize="$xl" fontWeight="$bold" color="$green600">
                      {timeStats.wordsReviewedThisWeek}
                    </Text>
                    <Text fontSize="$2xs" color="$green500">
                      This Week
                    </Text>
                  </Box>
                  <Box
                    flex={1}
                    backgroundColor="$orange50"
                    borderRadius="$lg"
                    padding="$3"
                    alignItems="center"
                  >
                    <Text fontSize="$xl" fontWeight="$bold" color="$orange600">
                      {timeStats.wordsReviewedThisMonth}
                    </Text>
                    <Text fontSize="$2xs" color="$orange500">
                      This Month
                    </Text>
                  </Box>
                </HStack>
              </VStack>
            </Box>
          )}

          {/* Daily Reviews Chart */}
          {dailyReviews.length > 0 && dailyReviews.some(d => d.count > 0) && (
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
                <TrendingUp size={18} color={PRIMARY_COLOR} />
                <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900" marginLeft="$2">
                  Reviews Last 7 Days
                </Text>
              </HStack>
              <SimpleLineChart
                data={dailyReviews}
                width={SCREEN_WIDTH - 64}
                height={180}
              />
              <Text fontSize="$xs" color="$coolGray400" textAlign="center" marginTop="$2">
                Daily word reviews
              </Text>
            </Box>
          )}

          {/* Pronunciation Statistics */}
          {pronunciationStats && pronunciationStats.wordsPracticedCount > 0 && (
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
                <Mic size={18} color={PRIMARY_COLOR} />
                <Text fontSize="$md" fontWeight="$semibold" color="$coolGray900" marginLeft="$2">
                  Pronunciation Progress
                </Text>
              </HStack>

              <VStack space="md">
                {/* Average Score and Words Practiced */}
                <HStack space="md">
                  <Box
                    flex={1}
                    backgroundColor="$coolGray50"
                    borderRadius="$lg"
                    padding="$3"
                    alignItems="center"
                  >
                    <Text
                      fontSize="$2xl"
                      fontWeight="$bold"
                      color={pronunciationStats.averageScore !== null
                        ? getPronunciationScoreColor(pronunciationStats.averageScore)
                        : '$coolGray500'}
                    >
                      {pronunciationStats.averageScore !== null ? `${pronunciationStats.averageScore}%` : '-'}
                    </Text>
                    <Text fontSize="$2xs" color="$coolGray500" textAlign="center">
                      Avg Score
                    </Text>
                  </Box>
                  <Box
                    flex={1}
                    backgroundColor="$coolGray50"
                    borderRadius="$lg"
                    padding="$3"
                    alignItems="center"
                  >
                    <Text fontSize="$2xl" fontWeight="$bold" color={PRIMARY_COLOR}>
                      {pronunciationStats.wordsPracticedCount}
                    </Text>
                    <Text fontSize="$2xs" color="$coolGray500" textAlign="center">
                      Words Practiced
                    </Text>
                  </Box>
                </HStack>

                {/* Improvement Trend */}
                {(() => {
                  const trendInfo = getTrendInfo(pronunciationStats.improvementTrend);
                  const TrendIcon = trendInfo.icon;
                  return (
                    <Box
                      backgroundColor="$coolGray50"
                      borderRadius="$lg"
                      padding="$3"
                    >
                      <HStack alignItems="center" justifyContent="space-between">
                        <HStack alignItems="center" space="sm">
                          <TrendIcon size={20} color={trendInfo.color} />
                          <Text fontSize="$sm" fontWeight="$medium" color="$coolGray700">
                            Trend: {trendInfo.text}
                          </Text>
                        </HStack>
                        {pronunciationStats.recentAverageScore !== null && pronunciationStats.olderAverageScore !== null && (
                          <Text fontSize="$xs" color="$coolGray500">
                            {pronunciationStats.olderAverageScore}% → {pronunciationStats.recentAverageScore}%
                          </Text>
                        )}
                      </HStack>
                      {pronunciationStats.improvementTrend === 'insufficient_data' && (
                        <Text fontSize="$2xs" color="$coolGray400" marginTop="$1">
                          Practice more to see your improvement trend
                        </Text>
                      )}
                    </Box>
                  );
                })()}

                {/* Words Needing Practice */}
                {wordsNeedingPractice.length > 0 && (
                  <Box>
                    <Text fontSize="$sm" fontWeight="$medium" color="$coolGray700" marginBottom="$2">
                      Words Needing Practice
                    </Text>
                    <VStack space="sm">
                      {wordsNeedingPractice.map((word) => (
                        <Pressable
                          key={word.wordId}
                          onPress={() => navigation.navigate('WordDetail', { wordId: word.wordId })}
                        >
                          {({ pressed }) => (
                            <Box
                              backgroundColor={pressed ? '$coolGray100' : '$coolGray50'}
                              borderRadius="$lg"
                              padding="$3"
                              flexDirection="row"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <VStack flex={1}>
                                <Text fontSize="$sm" fontWeight="$medium" color="$coolGray800">
                                  {word.dutch}
                                </Text>
                                <Text fontSize="$xs" color="$coolGray500">
                                  {word.english}
                                </Text>
                              </VStack>
                              <HStack alignItems="center" space="sm">
                                <Box
                                  backgroundColor={getPronunciationScoreColor(word.averageScore)}
                                  borderRadius="$full"
                                  paddingHorizontal="$2"
                                  paddingVertical="$1"
                                >
                                  <Text fontSize="$xs" fontWeight="$bold" color="$white">
                                    {word.averageScore}%
                                  </Text>
                                </Box>
                                <ChevronRight size={16} color="#9ca3af" />
                              </HStack>
                            </Box>
                          )}
                        </Pressable>
                      ))}
                    </VStack>
                  </Box>
                )}
              </VStack>
            </Box>
          )}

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
