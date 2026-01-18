'use client';

import { useState, useEffect, useMemo } from 'react';
import { getAllWords, getProgress } from '@/lib/services/database';
import { type Word, type Progress } from '@/lib/db';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Book, Plus, Award, BookOpen, Sparkles, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { WordDetailModal } from '@/components/WordDetailModal';

// Categories available in the app
const CATEGORIES = [
  'All',
  'Common Words',
  'Food & Drink',
  'Travel',
  'Numbers',
  'Greetings & Phrases',
  'Custom',
] as const;

type CategoryFilter = (typeof CATEGORIES)[number];

interface WordWithProgress extends Word {
  progress?: Progress;
  isMastered: boolean;
}

export default function WordsPage() {
  const [words, setWords] = useState<WordWithProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [selectedWord, setSelectedWord] = useState<Word | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Load all words on mount
  const loadWords = async () => {
    const allWords = await getAllWords();
    
    // Load progress for each word
    const wordsWithProgress: WordWithProgress[] = await Promise.all(
      allWords.map(async (word) => {
        const progress = await getProgress(word.id);
        return {
          ...word,
          progress: progress || undefined,
          isMastered: progress ? progress.interval >= 21 : false,
        };
      })
    );
    
    setWords(wordsWithProgress);
    setIsLoading(false);
  };

  useEffect(() => {
    loadWords();
  }, []);

  const handleWordClick = (word: Word) => {
    setSelectedWord(word);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedWord(null);
  };

  const handleWordDeleted = () => {
    loadWords(); // Refresh the list after deletion
  };

  const handleWordUpdated = () => {
    loadWords(); // Refresh the list after update
  };

  // Filter words based on search query and category
  const filteredWords = useMemo(() => {
    let result = words;

    // Apply category filter
    if (categoryFilter !== 'All') {
      result = result.filter((word) => word.category === categoryFilter);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (word) =>
          word.dutch.toLowerCase().includes(query) ||
          word.english.toLowerCase().includes(query)
      );
    }

    // Sort alphabetically by Dutch word
    return result.sort((a, b) => a.dutch.localeCompare(b.dutch));
  }, [words, searchQuery, categoryFilter]);

  // Stats
  const totalWords = words.length;
  const masteredWords = words.filter(w => w.isMastered).length;
  const customWords = words.filter(w => w.isCustom).length;

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading words...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Book className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold dark:text-white">Word List</h1>
            <p className="text-muted-foreground">Browse and manage your vocabulary</p>
          </div>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link href="/words/add">
            <Plus className="h-5 w-5 mr-2" />
            Add Word
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="border-2">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              <span className="text-2xl font-bold">{totalWords}</span>
            </div>
            <p className="text-xs text-muted-foreground">Total Words</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-500" />
              <span className="text-2xl font-bold">{masteredWords}</span>
            </div>
            <p className="text-xs text-muted-foreground">Mastered</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500" />
              <span className="text-2xl font-bold">{customWords}</span>
            </div>
            <p className="text-xs text-muted-foreground">Custom</p>
          </CardContent>
        </Card>
      </div>

      {/* Search Input */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search Dutch or English..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-11 h-12 text-base"
        />
      </div>

      {/* Category Filter Tabs */}
      <Tabs value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as CategoryFilter)} className="mb-4">
        <TabsList className="w-full h-auto flex-wrap justify-start gap-1 bg-transparent p-0">
          {CATEGORIES.map((category) => (
            <TabsTrigger
              key={category}
              value={category}
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-1.5 text-sm"
            >
              {category}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Word Count */}
      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <span>
          {filteredWords.length} {filteredWords.length === 1 ? 'word' : 'words'}
          {categoryFilter !== 'All' && ` in ${categoryFilter}`}
          {searchQuery.trim() && ` matching "${searchQuery.trim()}"`}
        </span>
      </div>

      {/* Word List */}
      {filteredWords.length === 0 ? (
        <Card className="border-2 border-dashed">
          <CardContent className="py-12 text-center">
            <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="text-muted-foreground font-medium">
              {searchQuery.trim() || categoryFilter !== 'All'
                ? 'No words match your search or filter.'
                : 'No words available.'}
            </p>
            {!searchQuery.trim() && categoryFilter === 'All' && (
              <Button asChild className="mt-4">
                <Link href="/words/add">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Word
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredWords.map((word) => (
            <Card
              key={word.id}
              className="border-2 hover:border-primary/50 hover:shadow-md transition-all cursor-pointer group"
              onClick={() => handleWordClick(word)}
            >
              <CardContent className="py-4 flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-bold text-lg dark:text-white">{word.dutch}</span>
                    <span className="text-muted-foreground">—</span>
                    <span className="text-muted-foreground">{word.english}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  {word.isMastered && (
                    <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-0">
                      <Award className="h-3 w-3 mr-1" />
                      Mastered
                    </Badge>
                  )}
                  <Badge variant="outline" className="hidden sm:flex">
                    {word.category}
                  </Badge>
                  {word.isCustom && (
                    <Badge variant="secondary" className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border-0">
                      Custom
                    </Badge>
                  )}
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Word Detail Modal */}
      <WordDetailModal
        word={selectedWord}
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onWordDeleted={handleWordDeleted}
        onWordUpdated={handleWordUpdated}
      />
    </div>
  );
}
