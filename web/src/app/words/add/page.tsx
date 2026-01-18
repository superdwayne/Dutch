'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addWord, getWordByDutch } from '@/lib/services/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Plus, CheckCircle, AlertCircle } from 'lucide-react';
import Link from 'next/link';

// Categories available for custom words
const CATEGORIES = [
  'Common Words',
  'Food & Drink',
  'Travel',
  'Numbers',
  'Greetings & Phrases',
] as const;

type Category = (typeof CATEGORIES)[number];

export default function AddWordPage() {
  const router = useRouter();
  const [dutch, setDutch] = useState('');
  const [english, setEnglish] = useState('');
  const [category, setCategory] = useState<Category>('Common Words');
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
      await addWord({
        dutch: trimmedDutch,
        english: trimmedEnglish,
        category,
        isCustom: true,
      });

      // Show success message
      setSuccess(true);

      // Clear form after short delay
      setTimeout(() => {
        setDutch('');
        setEnglish('');
        setCategory('Common Words');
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
        <Link
          href="/words"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Word List
        </Link>
        <h1 className="text-2xl font-bold">Add Custom Word</h1>
        <p className="text-gray-600">Add your own vocabulary to learn</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New Word</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Dutch Word Input */}
            <div className="space-y-2">
              <label
                htmlFor="dutch"
                className="block text-sm font-medium text-gray-700"
              >
                Dutch Word <span className="text-red-500">*</span>
              </label>
              <Input
                id="dutch"
                type="text"
                placeholder="e.g., hond"
                value={dutch}
                onChange={(e) => setDutch(e.target.value)}
                disabled={isSubmitting}
                autoFocus
              />
            </div>

            {/* English Translation Input */}
            <div className="space-y-2">
              <label
                htmlFor="english"
                className="block text-sm font-medium text-gray-700"
              >
                English Translation <span className="text-red-500">*</span>
              </label>
              <Input
                id="english"
                type="text"
                placeholder="e.g., dog"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            {/* Category Dropdown */}
            <div className="space-y-2">
              <label
                htmlFor="category"
                className="block text-sm font-medium text-gray-700"
              >
                Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md text-red-700">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md text-green-700">
                <CheckCircle className="h-4 w-4 flex-shrink-0" />
                <span className="text-sm">Word added successfully!</span>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={isSubmitting || success}
                className="flex-1"
              >
                <Plus className="h-4 w-4 mr-2" />
                {isSubmitting ? 'Adding...' : 'Add Word'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/words')}
                disabled={isSubmitting}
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
