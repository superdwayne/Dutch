'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DiaryClass, Word } from '@/lib/db';
import { getAllClasses, addEntry, addClass, CLASS_COLORS } from '@/lib/services/diary';
import { getAllWords } from '@/lib/services/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Calendar, Save, Plus, Sparkles, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function AddDiaryEntryPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<DiaryClass[]>([]);
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  
  // Form state
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [summary, setSummary] = useState('');
  
  // New class inline form
  const [showNewClass, setShowNewClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassColor, setNewClassColor] = useState(CLASS_COLORS[0]);
  
  // Word search
  const [wordSearch, setWordSearch] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [classesData, wordsData] = await Promise.all([
        getAllClasses(),
        getAllWords(),
      ]);
      setClasses(classesData);
      setWords(wordsData);
      if (classesData.length > 0) {
        setSelectedClassId(classesData[0].id);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClass = async () => {
    if (!newClassName.trim()) return;
    
    const id = await addClass({
      name: newClassName.trim(),
      color: newClassColor,
    });
    
    await loadData();
    setSelectedClassId(id);
    setNewClassName('');
    setShowNewClass(false);
  };

  const generateSummary = async () => {
    if (!content.trim()) return;
    
    setSummarizing(true);
    try {
      // For now, create a simple local summary
      // In production, this would call an AI API
      const sentences = content.split(/[.!?]+/).filter(s => s.trim());
      const wordCount = content.split(/\s+/).length;
      
      let summaryText = '';
      
      if (sentences.length > 0) {
        // Extract key points (first sentence and any sentences with key learning words)
        const keyPhrases = ['learned', 'practiced', 'studied', 'discovered', 'understood', 'new'];
        const importantSentences = sentences.filter(s => 
          keyPhrases.some(phrase => s.toLowerCase().includes(phrase))
        );
        
        if (importantSentences.length > 0) {
          summaryText = importantSentences.slice(0, 2).join('. ').trim();
          if (!summaryText.endsWith('.')) summaryText += '.';
        } else {
          summaryText = sentences[0].trim();
          if (!summaryText.endsWith('.')) summaryText += '.';
        }
        
        // Add word count context
        if (selectedWords.length > 0) {
          summaryText += ` Logged ${selectedWords.length} new words.`;
        }
        
        summaryText += ` (${wordCount} words total)`;
      }
      
      setSummary(summaryText);
    } catch (error) {
      console.error('Failed to generate summary:', error);
    } finally {
      setSummarizing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedClassId || !title.trim() || !content.trim()) {
      return;
    }
    
    setSaving(true);
    try {
      await addEntry({
        classId: selectedClassId,
        title: title.trim(),
        content: content.trim(),
        date,
        wordsLearned: selectedWords,
        summary: summary || undefined,
      });
      
      router.push('/diary');
    } catch (error) {
      console.error('Failed to save entry:', error);
    } finally {
      setSaving(false);
    }
  };

  const filteredWords = words.filter(word =>
    word.dutch.toLowerCase().includes(wordSearch.toLowerCase()) ||
    word.english.toLowerCase().includes(wordSearch.toLowerCase())
  );

  const toggleWord = (wordId: string) => {
    setSelectedWords(prev =>
      prev.includes(wordId)
        ? prev.filter(id => id !== wordId)
        : [...prev, wordId]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/diary">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">New Diary Entry</h1>
          <p className="text-muted-foreground">Document what you learned today</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Class Selection */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Class</CardTitle>
            <CardDescription>Which class is this entry for?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {classes.length === 0 && !showNewClass ? (
              <div className="text-center py-4">
                <p className="text-muted-foreground mb-3">No classes yet. Create your first class!</p>
                <Button type="button" onClick={() => setShowNewClass(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Class
                </Button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {classes.map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => setSelectedClassId(cls.id)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${
                        selectedClassId === cls.id
                          ? 'text-white'
                          : 'bg-muted hover:bg-muted/80'
                      }`}
                      style={selectedClassId === cls.id ? { backgroundColor: cls.color } : {}}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: cls.color }}
                      />
                      {cls.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowNewClass(!showNewClass)}
                    className="px-4 py-2 rounded-full text-sm font-medium bg-muted hover:bg-muted/80 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    New Class
                  </button>
                </div>
                
                {showNewClass && (
                  <div className="flex gap-2 items-end pt-2 border-t">
                    <div className="flex-1">
                      <Input
                        placeholder="Class name"
                        value={newClassName}
                        onChange={(e) => setNewClassName(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-1">
                      {CLASS_COLORS.slice(0, 4).map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setNewClassColor(color)}
                          className={`w-8 h-8 rounded-full border-2 ${
                            newClassColor === color ? 'border-foreground' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <Button type="button" onClick={handleAddClass} size="sm">
                      Add
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Date and Title */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Title</label>
                <Input
                  placeholder="e.g., Lesson 5 - Verbs"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Content */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">What did you learn?</CardTitle>
            <CardDescription>Write about topics, grammar, vocabulary, or anything else</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              className="w-full min-h-[200px] p-3 rounded-lg border bg-background resize-y"
              placeholder="Today I learned about Dutch verb conjugation. The present tense follows a pattern where..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
            
            {/* AI Summary */}
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={generateSummary}
                disabled={!content.trim() || summarizing}
              >
                {summarizing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Summarizing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Summary
                  </>
                )}
              </Button>
            </div>
            
            {summary && (
              <div className="p-3 bg-primary/5 rounded-lg border border-primary/10">
                <div className="flex items-center gap-1 text-xs text-primary mb-1">
                  <Sparkles className="w-3 h-3" />
                  AI Summary
                </div>
                <p className="text-sm">{summary}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-2 h-7 text-xs"
                  onClick={() => setSummary('')}
                >
                  Remove
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Words Learned */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Words Learned (Optional)</CardTitle>
            <CardDescription>Link vocabulary words you studied in this session</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Search words..."
              value={wordSearch}
              onChange={(e) => setWordSearch(e.target.value)}
            />
            
            {selectedWords.length > 0 && (
              <div className="flex flex-wrap gap-2 pb-2 border-b">
                {selectedWords.map((wordId) => {
                  const word = words.find(w => w.id === wordId);
                  if (!word) return null;
                  return (
                    <span
                      key={wordId}
                      className="px-2 py-1 bg-primary/10 text-primary rounded-full text-sm flex items-center gap-1"
                    >
                      {word.dutch}
                      <button
                        type="button"
                        onClick={() => toggleWord(wordId)}
                        className="hover:text-primary/70"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
            
            <div className="max-h-40 overflow-y-auto space-y-1">
              {filteredWords.slice(0, 20).map((word) => (
                <button
                  key={word.id}
                  type="button"
                  onClick={() => toggleWord(word.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between ${
                    selectedWords.includes(word.id)
                      ? 'bg-primary/10 text-primary'
                      : 'hover:bg-muted'
                  }`}
                >
                  <span>
                    <strong>{word.dutch}</strong> - {word.english}
                  </span>
                  {selectedWords.includes(word.id) && (
                    <span className="text-primary">✓</span>
                  )}
                </button>
              ))}
              {wordSearch && filteredWords.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No words found matching &quot;{wordSearch}&quot;
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-3">
          <Link href="/diary" className="flex-1">
            <Button type="button" variant="outline" className="w-full">
              Cancel
            </Button>
          </Link>
          <Button 
            type="submit" 
            className="flex-1"
            disabled={saving || !selectedClassId || !title.trim() || !content.trim()}
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Entry
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
