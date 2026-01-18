'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookOpen, Brain, List, TrendingUp, Calendar, Target, Flame } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';

interface DashboardStats {
  totalWords: number;
  wordsLearned: number;
  wordsDueForReview: number;
  currentStreak: number;
  overallAccuracy: number;
}

export default function Home() {
  const [stats, setStats] = useState<DashboardStats>({
    totalWords: 0,
    wordsLearned: 0,
    wordsDueForReview: 0,
    currentStreak: 0,
    overallAccuracy: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        // Get total words
        const totalWords = await db.words.count();

        // Get words with progress (learned at least once)
        const progressRecords = await db.progress.toArray();
        const wordsLearned = progressRecords.length;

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
        });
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
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back!
        </h1>
        <p className="text-muted-foreground mt-1">{formattedDate}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Words Learned</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.wordsLearned}</div>
            <p className="text-xs text-muted-foreground">
              of {stats.totalWords} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Due for Review</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.wordsDueForReview}</div>
            <p className="text-xs text-muted-foreground">words today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Flame className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.currentStreak}</div>
            <p className="text-xs text-muted-foreground">
              {stats.currentStreak === 1 ? 'day' : 'days'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accuracy</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.overallAccuracy}%</div>
            <p className="text-xs text-muted-foreground">overall</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Button asChild size="lg" className="w-full">
            <Link href="/learn">
              <Brain className="mr-2 h-5 w-5" />
              Start Learning
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="w-full">
            <Link href="/quiz">
              <TrendingUp className="mr-2 h-5 w-5" />
              Take Quiz
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/words">
              <List className="mr-2 h-5 w-5" />
              Browse Words
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
