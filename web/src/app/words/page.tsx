'use client';

import { useState, useEffect, useMemo } from 'react';
import { getAllWords } from '@/lib/services/database';
import { type Word } from '@/lib/db';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Search, Book, Filter, Plus } from 'lucide-react';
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
] as const;

type CategoryFilter = (typeof CATEGORIES)[number];

export default function WordsPage() {
  const [words, setWords] = useState<Word[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [selectedWord, setSelectedWord] = useState<Word | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Load all words on mount
  const loadWords = async () => {
    const allWords = await getAllWords();
    setWords(allWords);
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

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <p className="text-gray-500">Loading words...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2">Word List</h1>
          <p className="text-gray-600">Browse and search all vocabulary</p>
        </div>
        <Button asChild>
          <Link href="/words/add">
            <Plus className="h-4 w-4 mr-2" />
            Add Word
          </Link>
        </Button>
      </div>

      {/* Search and Filter Controls */}
      <div className="mb-6 space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search Dutch or English..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setCategoryFilter(category)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  categoryFilter === category
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Word Count */}
      <div className="mb-4 flex items-center gap-2 text-sm text-gray-600">
        <Book className="h-4 w-4" />
        <span>
          {filteredWords.length} {filteredWords.length === 1 ? 'word' : 'words'}
          {categoryFilter !== 'All' && ` in ${categoryFilter}`}
          {searchQuery.trim() && ` matching "${searchQuery.trim()}"`}
        </span>
      </div>

      {/* Word List */}
      {filteredWords.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500">
              {searchQuery.trim() || categoryFilter !== 'All'
                ? 'No words match your search or filter.'
                : 'No words available.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredWords.map((word) => (
            <Card
              key={word.id}
              className="hover:border-primary/50 transition-colors cursor-pointer"
              onClick={() => handleWordClick(word)}
            >
              <CardContent className="py-4 flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-lg">{word.dutch}</span>
                    <span className="text-gray-400">—</span>
                    <span className="text-gray-600">{word.english}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-gray-600">
                    {word.category}
                  </span>
                  {word.isCustom && (
                    <span className="text-xs px-2 py-1 bg-primary/10 rounded-full text-primary">
                      Custom
                    </span>
                  )}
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
      />
    </div>
  );
}
