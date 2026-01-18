'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookOpen, Brain, List, TrendingUp, Calendar, Target, Flame, Mic, Plus, Award, NotebookPen, Sparkles, Bot } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { db, DiaryEntry } from '@/lib/db';
import { getRecentEntries, getDiaryStats } from '@/lib/services/diary';

interface DashboardStats {
  totalWords: number;
  wordsLearned: number;
  wordsDueForReview: number;
  currentStreak: number;
  overallAccuracy: number;
  masteredWords: number;
}

interface DiaryStats {
  totalEntries: number;
  entriesThisWeek: number;
}

export default function Home() {
  const [stats, setStats] = useState<DashboardStats>({
    totalWords: 0,
    wordsLearned: 0,
    wordsDueForReview: 0,
    currentStreak: 0,
    overallAccuracy: 0,
    masteredWords: 0,
  });
  const [diaryStats, setDiaryStats] = useState<DiaryStats>({ totalEntries: 0, entriesThisWeek: 0 });
  const [recentDiaryEntries, setRecentDiaryEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        // Get total words
        const totalWords = await db.words.count();

        // Get words with progress (learned at least once)
        const progressRecords = await db.progress.toArray();
        const wordsLearned = progressRecords.length;
        const masteredWords = progressRecords.filter(p => p.interval >= 21).length;

        // Get words due for review
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        const todayStr = today.toISOString();
        const wordsDueForReview = progressRecords.filter(
          (p) => p.nextReviewDate <= todayStr
        ).length;

        // Calculate overall accuracy from review history
        const reviewHistory = await db.reviewHistory.toArray();
        let overallAccuracy = 0;
        if (reviewHistory.length > 0) {
          const correctCount = reviewHistory.filter((r) => r.correct).length;
          overallAccuracy = Math.round((correctCount / reviewHistory.length) * 100);
        }

        // Calculate current streak (consecutive days with reviews)
        const currentStreak = calculateStreak(reviewHistory);

        setStats({
          totalWords,
          wordsLearned,
          wordsDueForReview,
          currentStreak,
          overallAccuracy,
          masteredWords,
        });
        
        // Load diary data
        const [diaryStatsData, recentEntries] = await Promise.all([
          getDiaryStats(),
          getRecentEntries(3),
        ]);
        setDiaryStats({
          totalEntries: diaryStatsData.totalEntries,
          entriesThisWeek: diaryStatsData.entriesThisWeek,
        });
        setRecentDiaryEntries(recentEntries);
      } catch (error) {
        console.error('Failed to load dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    }

    loadStats();
  }, []);

  // Calculate consecutive days with reviews ending at today
  function calculateStreak(
    reviewHistory: { reviewedAt: string }[]
  ): number {
    if (reviewHistory.length === 0) return 0;

    // Get unique dates that have reviews (in local date format)
    const reviewDates = new Set(
      reviewHistory.map((r) => {
        const date = new Date(r.reviewedAt);
        return date.toDateString();
      })
    );

    // Start from today and count consecutive days backwards
    let streak = 0;
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    // Check if today has reviews
    if (!reviewDates.has(currentDate.toDateString())) {
      // Check yesterday - if no review yesterday either, streak is 0
      const yesterday = new Date(currentDate);
      yesterday.setDate(yesterday.getDate() - 1);
      if (!reviewDates.has(yesterday.toDateString())) {
        return 0;
      }
      // Start checking from yesterday
      currentDate.setDate(currentDate.getDate() - 1);
    }

    // Count consecutive days
    while (reviewDates.has(currentDate.toDateString())) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    }

    return streak;
  }

  // Format today's date
  const today = new Date();
  const dateOptions: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };
  const formattedDate = today.toLocaleDateString('en-US', dateOptions);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/90 to-primary p-8 text-white">
        <div className="relative z-10">
          <Badge variant="secondary" className="bg-white/20 text-white border-0 mb-3">
            {formattedDate}
          </Badge>
          <h1 className="text-3xl font-bold mb-2">
            Welcome back! 👋
          </h1>
          <p className="text-white/80 text-lg">
            {stats.wordsDueForReview > 0 
              ? `You have ${stats.wordsDueForReview} words to review today`
              : "You're all caught up! Time to learn new words"}
          </p>
        </div>
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="border-2 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Words Learned</CardTitle>
            <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.wordsLearned}</div>
            <p className="text-xs text-muted-foreground">
              of {stats.totalWords} total
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Due Today</CardTitle>
            <div className="h-8 w-8 rounded-lg bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
              <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.wordsDueForReview}</div>
            <p className="text-xs text-muted-foreground">words to review</p>
          </CardContent>
        </Card>

        <Card className="border-2 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Streak</CardTitle>
            <div className="h-8 w-8 rounded-lg bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
              <Flame className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.currentStreak}</div>
            <p className="text-xs text-muted-foreground">
              {stats.currentStreak === 1 ? 'day' : 'days'} in a row
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Accuracy</CardTitle>
            <div className="h-8 w-8 rounded-lg bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <Target className="h-4 w-4 text-green-600 dark:text-green-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.overallAccuracy}%</div>
            <p className="text-xs text-muted-foreground">overall score</p>
          </CardContent>
        </Card>
      </div>

      {/* Mastered Progress */}
      {stats.wordsLearned > 0 && (
        <Card className="border-2">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                <span className="font-semibold">Mastery Progress</span>
              </div>
              <span className="text-sm text-muted-foreground">
                {stats.masteredWords} / {stats.wordsLearned} mastered
              </span>
            </div>
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
                style={{ width: `${stats.wordsLearned > 0 ? (stats.masteredWords / stats.wordsLearned) * 100 : 0}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Separator />

      {/* Daily Practice & AI Tutor CTAs */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-2 border-orange-200 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950/30 dark:to-red-950/30 dark:border-orange-800">
          <CardContent className="py-6">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center flex-shrink-0">
                <Flame className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold">Daily Practice</h2>
                <p className="text-sm text-muted-foreground">30 min focused session</p>
              </div>
              <Button asChild className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600">
                <Link href="/daily">
                  Start
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-violet-200 bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30 dark:border-violet-800">
          <CardContent className="py-6">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                <Bot className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold">AI Tutor</h2>
                <p className="text-sm text-muted-foreground">Get instant help</p>
              </div>
              <Button asChild className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700">
                <Link href="/tutor">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Chat
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Button asChild size="lg" className="h-16 text-base">
            <Link href="/learn">
              <Brain className="mr-3 h-6 w-6" />
              Start Learning
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="h-16 text-base">
            <Link href="/quiz">
              <TrendingUp className="mr-3 h-6 w-6" />
              Take Quiz
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-16 text-base">
            <Link href="/pronunciation">
              <Mic className="mr-3 h-6 w-6" />
              Practice Speaking
            </Link>
          </Button>
        </div>
      </div>

      {/* Learning Diary Section */}
      <Card className="border-2 bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30 border-violet-200 dark:border-violet-800">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-violet-100 dark:bg-violet-900 flex items-center justify-center">
                <NotebookPen className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <CardTitle className="text-lg">Learning Diary</CardTitle>
                <CardDescription>
                  {diaryStats.entriesThisWeek > 0 
                    ? `${diaryStats.entriesThisWeek} entries this week`
                    : 'Track what you learn in class'
                  }
                </CardDescription>
              </div>
            </div>
            <Button asChild size="sm">
              <Link href="/diary/add">
                <Plus className="h-4 w-4 mr-1" />
                Add Entry
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentDiaryEntries.length > 0 ? (
            <div className="space-y-2">
              {recentDiaryEntries.map((entry) => (
                <Link 
                  key={entry.id}
                  href="/diary"
                  className="block p-3 rounded-lg bg-white/50 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium truncate">{entry.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                    {entry.content}
                  </p>
                </Link>
              ))}
              <Link href="/diary">
                <Button variant="ghost" className="w-full mt-2">
                  View All Entries →
                </Button>
              </Link>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-muted-foreground mb-3">
                Start documenting your learning journey
              </p>
              <Button asChild variant="outline">
                <Link href="/diary">
                  Open Diary
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Secondary Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Button asChild variant="ghost" className="h-auto py-4 flex-col gap-2">
          <Link href="/words">
            <List className="h-5 w-5" />
            <span className="text-xs">Browse Words</span>
          </Link>
        </Button>
        <Button asChild variant="ghost" className="h-auto py-4 flex-col gap-2">
          <Link href="/words/add">
            <Plus className="h-5 w-5" />
            <span className="text-xs">Add Word</span>
          </Link>
        </Button>
        <Button asChild variant="ghost" className="h-auto py-4 flex-col gap-2">
          <Link href="/stats">
            <Target className="h-5 w-5" />
            <span className="text-xs">View Stats</span>
          </Link>
        </Button>
        <Button asChild variant="ghost" className="h-auto py-4 flex-col gap-2">
          <Link href="/audio">
            <BookOpen className="h-5 w-5" />
            <span className="text-xs">Audio Library</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
