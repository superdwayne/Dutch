'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addWord, getWordByDutch } from '@/lib/services/database';
import { updateProgress } from '@/lib/services/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Plus, CheckCircle, AlertCircle, Sparkles, BookOpen } from 'lucide-react';
import Link from 'next/link';

// Categories available for custom words
const CATEGORIES = [
  'Common Words',
  'Food & Drink',
  'Travel',
  'Numbers',
  'Greetings & Phrases',
  'Custom',
] as const;

type Category = (typeof CATEGORIES)[number];

export default function AddWordPage() {
  const router = useRouter();
  const [dutch, setDutch] = useState('');
  const [english, setEnglish] = useState('');
  const [category, setCategory] = useState<Category>('Common Words');
  const [alreadyKnown, setAlreadyKnown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate required fields
    const trimmedDutch = dutch.trim();
    const trimmedEnglish = english.trim();

    if (!trimmedDutch) {
      setError('Dutch word is required');
      return;
    }

    if (!trimmedEnglish) {
      setError('English translation is required');
      return;
    }

    setIsSubmitting(true);

    try {
      // Check for duplicate Dutch word
      const existingWord = await getWordByDutch(trimmedDutch);
      if (existingWord) {
        setError(`The word "${trimmedDutch}" already exists in the vocabulary`);
        setIsSubmitting(false);
        return;
      }

      // Add the new word
      const wordId = await addWord({
        dutch: trimmedDutch,
        english: trimmedEnglish,
        category,
        isCustom: true,
      });

      // If marked as already known, set progress to mastered level
      if (alreadyKnown) {
        await updateProgress(wordId, {
          easeFactor: 2.5,
          interval: 30, // 30 days - mastered
          repetitions: 5,
          nextReviewDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          lastReviewDate: new Date().toISOString(),
        });
      }

      // Show success message
      setSuccess(true);

      // Clear form after short delay
      setTimeout(() => {
        setDutch('');
        setEnglish('');
        setCategory('Common Words');
        setAlreadyKnown(false);
        setSuccess(false);
      }, 2000);
    } catch (err) {
      setError('Failed to add word. Please try again.');
      console.error('Error adding word:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Header with back button */}
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
          <Link href="/words">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Word List
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Plus className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold dark:text-white">Add Custom Word</h1>
            <p className="text-muted-foreground">Add your own vocabulary to learn</p>
          </div>
        </div>
      </div>

      <Card className="border-2 dark:bg-gray-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            New Word
          </CardTitle>
          <CardDescription>
            Fill in the Dutch word and its English translation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Dutch Word Input */}
            <div className="space-y-2">
              <Label htmlFor="dutch" className="text-base">
                Dutch Word <span className="text-destructive">*</span>
              </Label>
              <Input
                id="dutch"
                type="text"
                placeholder="e.g., hond"
                value={dutch}
                onChange={(e) => setDutch(e.target.value)}
                disabled={isSubmitting}
                className="text-lg h-12"
                autoFocus
              />
            </div>

            {/* English Translation Input */}
            <div className="space-y-2">
              <Label htmlFor="english" className="text-base">
                English Translation <span className="text-destructive">*</span>
              </Label>
              <Input
                id="english"
                type="text"
                placeholder="e.g., dog"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
                disabled={isSubmitting}
                className="text-lg h-12"
              />
            </div>

            {/* Category Select */}
            <div className="space-y-2">
              <Label htmlFor="category" className="text-base">Category</Label>
              <Select
                value={category}
                onValueChange={(value) => setCategory(value as Category)}
                disabled={isSubmitting}
              >
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Already Known Toggle */}
            <div className="flex items-center justify-between rounded-lg border-2 p-4 bg-muted/50">
              <div className="space-y-0.5">
                <Label htmlFor="already-known" className="text-base font-medium flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  I already know this word
                </Label>
                <p className="text-sm text-muted-foreground">
                  Skip the learning phase and mark as mastered
                </p>
              </div>
              <Switch
                id="already-known"
                checked={alreadyKnown}
                onCheckedChange={setAlreadyKnown}
                disabled={isSubmitting}
              />
            </div>

            {alreadyKnown && (
              <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                  Mastered
                </Badge>
                <span className="text-sm text-amber-700 dark:text-amber-300">
                  This word will be marked as mastered with a 30-day review interval
                </span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
                <AlertCircle className="h-5 w-5 flex-shrink-0" />
                <span className="text-sm font-medium">{error}</span>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="flex items-center gap-2 p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-300">
                <CheckCircle className="h-5 w-5 flex-shrink-0" />
                <span className="text-sm font-medium">
                  Word added successfully! {alreadyKnown && '(Marked as mastered)'}
                </span>
              </div>
            )}

            <Separator />

            {/* Submit Buttons */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={isSubmitting || success}
                className="flex-1 h-12 text-base"
                size="lg"
              >
                <Plus className="h-5 w-5 mr-2" />
                {isSubmitting ? 'Adding...' : 'Add Word'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/words')}
                disabled={isSubmitting}
                className="h-12"
                size="lg"
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
