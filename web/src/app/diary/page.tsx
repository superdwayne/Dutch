'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DiaryClass, DiaryEntry } from '@/lib/db';
import { getAllClasses, getAllEntries, getEntriesByClass, deleteClass, deleteEntry, getDiaryStats, CLASS_COLORS, addClass } from '@/lib/services/diary';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Plus, BookOpen, Calendar, Trash2, Edit2, FolderPlus, X, Sparkles } from 'lucide-react';

export default function DiaryPage() {
  const [classes, setClasses] = useState<DiaryClass[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalEntries: 0, totalClasses: 0, entriesThisWeek: 0, totalWordsLogged: 0 });
  
  // New class form state
  const [showNewClassForm, setShowNewClassForm] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassColor, setNewClassColor] = useState(CLASS_COLORS[0]);

  const loadData = async () => {
    try {
      const [classesData, diaryStats] = await Promise.all([
        getAllClasses(),
        getDiaryStats(),
      ]);
      setClasses(classesData);
      setStats(diaryStats);
      
      // Load entries based on selected class
      const entriesData = selectedClass 
        ? await getEntriesByClass(selectedClass)
        : await getAllEntries();
      setEntries(entriesData);
    } catch (error) {
      console.error('Failed to load diary data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedClass]);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    
    await addClass({
      name: newClassName.trim(),
      color: newClassColor,
    });
    
    setNewClassName('');
    setShowNewClassForm(false);
    loadData();
  };

  const handleDeleteClass = async (classId: string) => {
    if (!confirm('Delete this class and all its entries?')) return;
    await deleteClass(classId);
    if (selectedClass === classId) setSelectedClass(null);
    loadData();
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!confirm('Delete this diary entry?')) return;
    await deleteEntry(entryId);
    loadData();
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      weekday: 'short',
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Learning Diary</h1>
          <p className="text-muted-foreground">Track what you learn in each class</p>
        </div>
        <Link href="/diary/add">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Entry
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.totalEntries}</div>
            <p className="text-xs text-muted-foreground">Total Entries</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.totalClasses}</div>
            <p className="text-xs text-muted-foreground">Classes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.entriesThisWeek}</div>
            <p className="text-xs text-muted-foreground">This Week</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.totalWordsLogged}</div>
            <p className="text-xs text-muted-foreground">Words Logged</p>
          </CardContent>
        </Card>
      </div>

      {/* Classes Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Classes</h2>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowNewClassForm(!showNewClassForm)}
          >
            {showNewClassForm ? (
              <>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </>
            ) : (
              <>
                <FolderPlus className="mr-2 h-4 w-4" />
                Add Class
              </>
            )}
          </Button>
        </div>

        {/* New Class Form */}
        {showNewClassForm && (
          <Card>
            <CardContent className="pt-4">
              <form onSubmit={handleAddClass} className="flex gap-3 items-end">
                <div className="flex-1">
                  <label className="text-sm font-medium mb-1 block">Class Name</label>
                  <Input
                    placeholder="e.g., Dutch Course A1"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Color</label>
                  <div className="flex gap-1">
                    {CLASS_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewClassColor(color)}
                        className={`w-8 h-8 rounded-full border-2 transition-transform ${
                          newClassColor === color ? 'scale-110 border-foreground' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                <Button type="submit">Add</Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Class Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedClass(null)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              selectedClass === null
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted hover:bg-muted/80'
            }`}
          >
            All Entries
          </button>
          {classes.map((cls) => (
            <div key={cls.id} className="group relative">
              <button
                onClick={() => setSelectedClass(cls.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${
                  selectedClass === cls.id
                    ? 'text-white'
                    : 'bg-muted hover:bg-muted/80'
                }`}
                style={selectedClass === cls.id ? { backgroundColor: cls.color } : {}}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cls.color }}
                />
                {cls.name}
              </button>
              <button
                onClick={() => handleDeleteClass(cls.id)}
                className="absolute -top-1 -right-1 hidden group-hover:flex w-5 h-5 items-center justify-center bg-red-500 text-white rounded-full text-xs"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Entries List */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">
          {selectedClass 
            ? `${classes.find(c => c.id === selectedClass)?.name} Entries`
            : 'All Entries'
          }
        </h2>

        {entries.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="font-medium text-lg mb-2">No entries yet</h3>
              <p className="text-muted-foreground mb-4">
                {classes.length === 0 
                  ? 'Create a class first, then add diary entries'
                  : 'Start documenting what you learn in your classes'
                }
              </p>
              <Link href="/diary/add">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Entry
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const entryClass = classes.find(c => c.id === entry.classId);
              return (
                <Card key={entry.id} className="group">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {entryClass && (
                            <span
                              className="px-2 py-0.5 rounded-full text-xs text-white"
                              style={{ backgroundColor: entryClass.color }}
                            >
                              {entryClass.name}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(entry.date)}
                          </span>
                        </div>
                        <CardTitle className="text-lg">{entry.title}</CardTitle>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link href={`/diary/edit/${entry.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-red-500 hover:text-red-600"
                          onClick={() => handleDeleteEntry(entry.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground line-clamp-2">{entry.content}</p>
                    {entry.summary && (
                      <div className="mt-3 p-3 bg-primary/5 rounded-lg border border-primary/10">
                        <div className="flex items-center gap-1 text-xs text-primary mb-1">
                          <Sparkles className="w-3 h-3" />
                          AI Summary
                        </div>
                        <p className="text-sm">{entry.summary}</p>
                      </div>
                    )}
                    {entry.wordsLearned && entry.wordsLearned.length > 0 && (
                      <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="font-medium">{entry.wordsLearned.length}</span> words logged
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Learning Journey Link */}
      <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Learning Journey
              </CardTitle>
              <CardDescription>
                View AI-generated summaries of your learning progress
              </CardDescription>
            </div>
            <Link href="/diary/journey">
              <Button variant="outline">View Journey</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
