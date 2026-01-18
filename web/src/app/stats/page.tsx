'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  BookOpen, 
  Target, 
  TrendingUp, 
  Award, 
  Flame,
  BarChart3,
  Mic,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface CategoryStats {
  category: string;
  total: number;
  learned: number;
  accuracy: number;
}

interface PronunciationStats {
  totalAttempts: number;
  averageScore: number;
  excellent: number;
  good: number;
  fair: number;
  poor: number;
}

export default function StatsPage() {
  const [totalWords, setTotalWords] = useState(0);
  const [wordsLearned, setWordsLearned] = useState(0);
  const [wordsInProgress, setWordsInProgress] = useState(0);
  const [masteredWords, setMasteredWords] = useState(0);
  const [overallAccuracy, setOverallAccuracy] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [categoryStats, setCategoryStats] = useState<CategoryStats[]>([]);
  const [pronunciationStats, setPronunciationStats] = useState<PronunciationStats>({
    totalAttempts: 0,
    averageScore: 0,
    excellent: 0,
    good: 0,
    fair: 0,
    poor: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      // Total words
      const allWords = await db.words.toArray();
      setTotalWords(allWords.length);

      // Progress data
      const allProgress = await db.progress.toArray();
      const progressMap = new Map(allProgress.map(p => [p.wordId, p]));

      // Words with any progress = learned
      setWordsLearned(allProgress.length);

      // Words in progress (interval < 21 days = not mastered yet)
      const inProgress = allProgress.filter(p => p.interval < 21);
      setWordsInProgress(inProgress.length);

      // Mastered words (interval >= 21 days, ease factor >= 2.5)
      const mastered = allProgress.filter(p => p.interval >= 21 && p.easeFactor >= 2.5);
      setMasteredWords(mastered.length);

      // Overall accuracy from review history
      const reviewHistory = await db.reviewHistory.toArray();
      if (reviewHistory.length > 0) {
        const correctReviews = reviewHistory.filter(r => r.correct).length;
        setOverallAccuracy(Math.round((correctReviews / reviewHistory.length) * 100));
      }

      // Calculate streak
      const streak = calculateStreak(reviewHistory.map(r => r.reviewedAt));
      setCurrentStreak(streak);

      // Category breakdown
      const categories = [...new Set(allWords.map(w => w.category))];
      const catStats: CategoryStats[] = [];

      for (const category of categories) {
        const categoryWords = allWords.filter(w => w.category === category);
        const categoryLearned = categoryWords.filter(w => progressMap.has(w.id));
        
        // Calculate category accuracy
        const categoryReviews = reviewHistory.filter(r => 
          categoryWords.some(w => w.id === r.wordId)
        );
        const categoryAccuracy = categoryReviews.length > 0
          ? Math.round((categoryReviews.filter(r => r.correct).length / categoryReviews.length) * 100)
          : 0;

        catStats.push({
          category,
          total: categoryWords.length,
          learned: categoryLearned.length,
          accuracy: categoryAccuracy,
        });
      }

      // Sort by total words descending
      catStats.sort((a, b) => b.total - a.total);
      setCategoryStats(catStats);

      // Pronunciation stats
      const pronunciationScores = await db.pronunciationScores.toArray();
      if (pronunciationScores.length > 0) {
        const avgScore = Math.round(
          pronunciationScores.reduce((sum, p) => sum + p.score, 0) / pronunciationScores.length
        );
        
        setPronunciationStats({
          totalAttempts: pronunciationScores.length,
          averageScore: avgScore,
          excellent: pronunciationScores.filter(p => p.feedback === 'excellent').length,
          good: pronunciationScores.filter(p => p.feedback === 'good').length,
          fair: pronunciationScores.filter(p => p.feedback === 'fair').length,
          poor: pronunciationScores.filter(p => p.feedback === 'poor').length,
        });
      }

      setIsLoading(false);
    }

    loadStats();
  }, []);

  // Calculate consecutive days streak
  function calculateStreak(reviewDates: string[]): number {
    if (reviewDates.length === 0) return 0;

    const uniqueDays = [...new Set(
      reviewDates.map(d => new Date(d).toDateString())
    )].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    // Check if there's activity today or yesterday
    if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) {
      return 0;
    }

    let streak = 1;
    for (let i = 1; i < uniqueDays.length; i++) {
      const current = new Date(uniqueDays[i - 1]);
      const previous = new Date(uniqueDays[i]);
      const diffDays = Math.round((current.getTime() - previous.getTime()) / 86400000);
      
      if (diffDays === 1) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <p className="text-gray-500">Loading statistics...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Statistics</h1>
        <p className="text-gray-600">Track your learning progress</p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalWords}</p>
                <p className="text-xs text-gray-500">Total Words</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{wordsLearned}</p>
                <p className="text-xs text-gray-500">Words Learned</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Target className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{wordsInProgress}</p>
                <p className="text-xs text-gray-500">In Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Award className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{masteredWords}</p>
                <p className="text-xs text-gray-500">Mastered</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Accuracy & Streak Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="h-5 w-5" />
              Overall Accuracy
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="text-4xl font-bold text-primary">{overallAccuracy}%</div>
              <div className="flex-1">
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500"
                    style={{ width: `${overallAccuracy}%` }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Flame className="h-5 w-5 text-orange-500" />
              Current Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="text-4xl font-bold text-orange-500">{currentStreak}</div>
              <div className="text-gray-600">
                {currentStreak === 1 ? 'day' : 'days'} in a row
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Progress by Category
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {categoryStats.map((cat) => (
              <div key={cat.category}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium">{cat.category}</span>
                  <span className="text-sm text-gray-500">
                    {cat.learned} / {cat.total} words
                    {cat.accuracy > 0 && (
                      <span className="ml-2 text-primary">({cat.accuracy}% accuracy)</span>
                    )}
                  </span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500"
                    style={{ width: `${(cat.learned / cat.total) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pronunciation Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5" />
            Pronunciation Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pronunciationStats.totalAttempts === 0 ? (
            <p className="text-gray-500 text-center py-4">
              No pronunciation attempts yet. Practice speaking to see your stats!
            </p>
          ) : (
            <div className="space-y-6">
              {/* Average Score */}
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Average Score</span>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold">{pronunciationStats.averageScore}</span>
                  <span className="text-gray-500">/ 100</span>
                </div>
              </div>

              {/* Attempts */}
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Total Attempts</span>
                <span className="text-xl font-semibold">{pronunciationStats.totalAttempts}</span>
              </div>

              {/* Score Distribution */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">Score Distribution</p>
                <div className="grid grid-cols-4 gap-2">
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600 mx-auto mb-1" />
                    <p className="text-lg font-bold text-green-600">{pronunciationStats.excellent}</p>
                    <p className="text-xs text-green-700">Excellent</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-blue-600 mx-auto mb-1" />
                    <p className="text-lg font-bold text-blue-600">{pronunciationStats.good}</p>
                    <p className="text-xs text-blue-700">Good</p>
                  </div>
                  <div className="text-center p-3 bg-amber-50 rounded-lg">
                    <XCircle className="h-5 w-5 text-amber-600 mx-auto mb-1" />
                    <p className="text-lg font-bold text-amber-600">{pronunciationStats.fair}</p>
                    <p className="text-xs text-amber-700">Fair</p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <XCircle className="h-5 w-5 text-red-600 mx-auto mb-1" />
                    <p className="text-lg font-bold text-red-600">{pronunciationStats.poor}</p>
                    <p className="text-xs text-red-700">Poor</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
