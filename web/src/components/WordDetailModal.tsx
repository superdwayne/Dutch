'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { type Word, type Progress, type ReviewHistory } from '@/lib/db';
import { getProgress, getReviewHistoryForWord, deleteWord, updateProgress } from '@/lib/services/database';
import { 
  BookOpen, Calendar, BarChart3, Trash2, Tag, Clock, 
  CheckCircle, XCircle, Sparkles, Award, Loader2
} from 'lucide-react';
import { SpeakButton } from './SpeakButton';

interface WordDetailModalProps {
  word: Word | null;
  isOpen: boolean;
  onClose: () => void;
  onWordDeleted?: () => void;
  onWordUpdated?: () => void;
}

export function WordDetailModal({ word, isOpen, onClose, onWordDeleted, onWordUpdated }: WordDetailModalProps) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [reviewHistory, setReviewHistory] = useState<ReviewHistory[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMarkingKnown, setIsMarkingKnown] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (word && isOpen) {
      loadWordData();
    } else {
      // Reset state when modal closes
      setProgress(null);
      setReviewHistory([]);
      setShowDeleteConfirm(false);
    }
  }, [word, isOpen]);

  const loadWordData = async () => {
    if (!word) return;
    setIsLoading(true);

    const [progressData, historyData] = await Promise.all([
      getProgress(word.id),
      getReviewHistoryForWord(word.id),
    ]);

    setProgress(progressData || null);
    setReviewHistory(historyData);
    setIsLoading(false);
  };

  const handleMarkAsKnown = async () => {
    if (!word) return;
    setIsMarkingKnown(true);

    await updateProgress(word.id, {
      easeFactor: 2.5,
      interval: 30, // 30 days - mastered level
      repetitions: 5,
      nextReviewDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      lastReviewDate: new Date().toISOString(),
    });

    await loadWordData();
    setIsMarkingKnown(false);
    onWordUpdated?.();
  };

  const handleDelete = async () => {
    if (!word) return;
    setIsDeleting(true);

    await deleteWord(word.id);
    setIsDeleting(false);
    setShowDeleteConfirm(false);
    onClose();
    onWordDeleted?.();
  };

  if (!word) return null;

  // Calculate accuracy from review history
  const correctCount = reviewHistory.filter((r) => r.correct).length;
  const totalReviews = reviewHistory.length;
  const accuracy = totalReviews > 0 ? Math.round((correctCount / totalReviews) * 100) : null;

  // Check if word is mastered (interval >= 21 days)
  const isMastered = progress && progress.interval >= 21;

  // Format next review date
  const formatNextReview = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} days`;
  };

  // Format date for display
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <DialogTitle className="text-3xl font-bold">{word.dutch}</DialogTitle>
              <SpeakButton text={word.dutch} size="icon" variant="ghost" />
            </div>
            <div className="flex gap-1.5">
              {isMastered && (
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-0">
                  <Award className="h-3 w-3 mr-1" />
                  Mastered
                </Badge>
              )}
              {word.isCustom && (
                <Badge variant="secondary">
                  Custom
                </Badge>
              )}
            </div>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Translation and Category */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
                <span className="text-xl text-muted-foreground">{word.english}</span>
              </div>
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-muted-foreground" />
                <Badge variant="outline">{word.category}</Badge>
              </div>
            </div>

            <Separator />

            {/* Mark as Known Button (if not already mastered) */}
            {!isMastered && (
              <Button
                onClick={handleMarkAsKnown}
                disabled={isMarkingKnown}
                className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                size="lg"
              >
                {isMarkingKnown ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-2" />
                )}
                I Already Know This Word
              </Button>
            )}

            {/* Progress Section */}
            <Card className="border-2">
              <CardContent className="pt-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Learning Progress
                </h3>

                {progress ? (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1">
                      <p className="text-muted-foreground">Ease Factor</p>
                      <p className="font-semibold text-lg">{progress.easeFactor.toFixed(2)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-muted-foreground">Interval</p>
                      <p className="font-semibold text-lg">
                        {progress.interval} {progress.interval === 1 ? 'day' : 'days'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-muted-foreground">Times Reviewed</p>
                      <p className="font-semibold text-lg">{progress.repetitions}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-muted-foreground">Next Review</p>
                      <p className="font-semibold text-lg">{formatNextReview(progress.nextReviewDate)}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">Not yet studied</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Start a learning session to begin tracking progress
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Accuracy Section */}
            <Card className="border-2">
              <CardContent className="pt-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  Review History
                </h3>

                {totalReviews > 0 ? (
                  <div className="space-y-4">
                    {/* Accuracy Display */}
                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-muted-foreground">Accuracy</span>
                        <span className={`font-bold text-lg ${
                          accuracy! >= 80 ? 'text-green-600' :
                          accuracy! >= 60 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {accuracy}%
                        </span>
                      </div>
                      <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            accuracy! >= 80 ? 'bg-green-500' :
                            accuracy! >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${accuracy}%` }}
                        />
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                        <div>
                          <p className="font-semibold text-green-700 dark:text-green-300">{correctCount}</p>
                          <p className="text-xs text-green-600 dark:text-green-400">Correct</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950 rounded-lg">
                        <XCircle className="h-5 w-5 text-red-600" />
                        <div>
                          <p className="font-semibold text-red-700 dark:text-red-300">{totalReviews - correctCount}</p>
                          <p className="text-xs text-red-600 dark:text-red-400">Incorrect</p>
                        </div>
                      </div>
                    </div>

                    {/* Last Review */}
                    {reviewHistory.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>
                          Last reviewed: {formatDate(
                            reviewHistory.sort((a, b) =>
                              new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime()
                            )[0].reviewedAt
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">No review history yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Delete Button (only for custom words) */}
            {word.isCustom && (
              <>
                <Separator />
                <div>
                  {showDeleteConfirm ? (
                    <div className="space-y-3 p-4 bg-destructive/5 border border-destructive/20 rounded-lg">
                      <p className="text-sm text-destructive font-medium">
                        Are you sure you want to delete this word? This action cannot be undone.
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="destructive"
                          onClick={handleDelete}
                          disabled={isDeleting}
                          className="flex-1"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4 mr-2" />
                          )}
                          Yes, Delete
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowDeleteConfirm(false)}
                          disabled={isDeleting}
                          className="flex-1"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Word
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
