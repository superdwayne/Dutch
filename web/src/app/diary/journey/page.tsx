'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DiaryClass, DiaryEntry, LearningJourney } from '@/lib/db';
import { getAllClasses, getAllEntries, getAllJourneys, addJourney, getEntriesByDateRange } from '@/lib/services/diary';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Sparkles, Calendar, BookOpen, TrendingUp, Loader2, RefreshCw } from 'lucide-react';

export default function LearningJourneyPage() {
  const [classes, setClasses] = useState<DiaryClass[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [journeys, setJourneys] = useState<LearningJourney[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [classesData, entriesData, journeysData] = await Promise.all([
        getAllClasses(),
        getAllEntries(),
        getAllJourneys(),
      ]);
      setClasses(classesData);
      setEntries(entriesData);
      setJourneys(journeysData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getWeekStart = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const getWeekEnd = (weekStart: Date) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 6);
    d.setHours(23, 59, 59, 999);
    return d;
  };

  const formatWeekRange = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
    const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
    
    if (startMonth === endMonth) {
      return `${startMonth} ${startDate.getDate()} - ${endDate.getDate()}, ${startDate.getFullYear()}`;
    }
    return `${startMonth} ${startDate.getDate()} - ${endMonth} ${endDate.getDate()}, ${startDate.getFullYear()}`;
  };

  const generateWeeklySummary = async () => {
    setGenerating(true);
    try {
      const today = new Date();
      const weekStart = getWeekStart(today);
      const weekEnd = getWeekEnd(weekStart);
      
      const weekStartStr = weekStart.toISOString().split('T')[0];
      const weekEndStr = weekEnd.toISOString().split('T')[0];
      
      // Get entries for this week
      const weekEntries = await getEntriesByDateRange(weekStartStr, weekEndStr);
      
      if (weekEntries.length === 0) {
        alert('No diary entries this week to summarize.');
        setGenerating(false);
        return;
      }
      
      // Generate summary (local for now - would use AI API in production)
      const classNames = new Set<string>();
      let totalWords = 0;
      const highlights: string[] = [];
      
      for (const entry of weekEntries) {
        const cls = classes.find(c => c.id === entry.classId);
        if (cls) classNames.add(cls.name);
        totalWords += entry.wordsLearned?.length || 0;
        
        // Extract key topics from titles
        if (entry.title && !highlights.includes(entry.title)) {
          highlights.push(entry.title);
        }
      }
      
      // Create summary text
      const classStr = Array.from(classNames).join(', ');
      let summary = `This week you had ${weekEntries.length} learning session${weekEntries.length > 1 ? 's' : ''}`;
      if (classNames.size > 0) {
        summary += ` across ${classNames.size} class${classNames.size > 1 ? 'es' : ''} (${classStr})`;
      }
      summary += '.';
      
      if (totalWords > 0) {
        summary += ` You logged ${totalWords} vocabulary word${totalWords > 1 ? 's' : ''}.`;
      }
      
      // Add insights from entry content
      const allContent = weekEntries.map(e => e.content).join(' ');
      const grammarMentioned = allContent.toLowerCase().includes('grammar') || 
                               allContent.toLowerCase().includes('verb') ||
                               allContent.toLowerCase().includes('conjugat');
      const practiceTime = allContent.toLowerCase().includes('practice') || 
                           allContent.toLowerCase().includes('exercise');
      
      if (grammarMentioned) {
        summary += ' You focused on grammar concepts.';
      }
      if (practiceTime) {
        summary += ' You completed practice exercises.';
      }
      
      // Save the journey
      await addJourney({
        weekStart: weekStartStr,
        weekEnd: weekEndStr,
        summary,
        highlights: highlights.slice(0, 5),
        totalEntriesCount: weekEntries.length,
        totalWordsLearned: totalWords,
      });
      
      await loadData();
    } catch (error) {
      console.error('Failed to generate summary:', error);
    } finally {
      setGenerating(false);
    }
  };

  const isCurrentWeek = (weekStart: string) => {
    const today = new Date();
    const currentWeekStart = getWeekStart(today);
    return new Date(weekStart).toISOString().split('T')[0] === currentWeekStart.toISOString().split('T')[0];
  };

  // Group entries by week for overview
  const entriesByWeek = entries.reduce((acc, entry) => {
    const weekStart = getWeekStart(new Date(entry.date));
    const weekKey = weekStart.toISOString().split('T')[0];
    if (!acc[weekKey]) {
      acc[weekKey] = [];
    }
    acc[weekKey].push(entry);
    return acc;
  }, {} as Record<string, DiaryEntry[]>);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/diary">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            Learning Journey
          </h1>
          <p className="text-muted-foreground">AI-generated summaries of your progress</p>
        </div>
      </div>

      {/* Generate Button */}
      <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Generate Weekly Summary</CardTitle>
              <CardDescription>
                Create an AI summary of this week&apos;s learning
              </CardDescription>
            </div>
            <Button onClick={generateWeeklySummary} disabled={generating}>
              {generating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Journey Summaries */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Weekly Summaries</h2>
        
        {journeys.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <TrendingUp className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="font-medium text-lg mb-2">No summaries yet</h3>
              <p className="text-muted-foreground mb-4">
                Generate your first weekly summary to track your learning journey
              </p>
            </CardContent>
          </Card>
        ) : (
          journeys.map((journey) => (
            <Card key={journey.id} className={isCurrentWeek(journey.weekStart) ? 'border-primary' : ''}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <CardTitle className="text-base">
                      {formatWeekRange(journey.weekStart, journey.weekEnd)}
                    </CardTitle>
                    {isCurrentWeek(journey.weekStart) && (
                      <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">
                        Current Week
                      </span>
                    )}
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="h-8 w-8"
                    onClick={generateWeeklySummary}
                    disabled={generating}
                  >
                    <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-muted-foreground">{journey.summary}</p>
                
                <div className="flex gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <BookOpen className="w-4 h-4 text-primary" />
                    <span>{journey.totalEntriesCount} entries</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-medium text-primary">{journey.totalWordsLearned}</span>
                    <span>words logged</span>
                  </div>
                </div>
                
                {journey.highlights && journey.highlights.length > 0 && (
                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground mb-2">Topics covered:</p>
                    <div className="flex flex-wrap gap-2">
                      {journey.highlights.map((highlight, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-muted rounded-full text-xs"
                        >
                          {highlight}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Weekly Activity Overview */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Weekly Activity</h2>
        
        {Object.keys(entriesByWeek).length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No diary entries yet. Start documenting your learning!
            </CardContent>
          </Card>
        ) : (
          Object.entries(entriesByWeek)
            .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
            .slice(0, 8)
            .map(([weekStart, weekEntries]) => {
              const weekEnd = getWeekEnd(new Date(weekStart));
              const hasSummary = journeys.some(j => j.weekStart === weekStart);
              
              return (
                <Card key={weekStart} className={hasSummary ? 'opacity-50' : ''}>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">
                          {formatWeekRange(weekStart, weekEnd.toISOString())}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {weekEntries.length} entr{weekEntries.length === 1 ? 'y' : 'ies'} • 
                          {weekEntries.reduce((sum, e) => sum + (e.wordsLearned?.length || 0), 0)} words
                        </p>
                      </div>
                      {hasSummary ? (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Summarized
                        </span>
                      ) : (
                        <Button variant="outline" size="sm" disabled>
                          <Sparkles className="mr-2 h-3 w-3" />
                          Generate
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
        )}
      </div>
    </div>
  );
}
