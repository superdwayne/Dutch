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
import { type Word, type Progress, type ReviewHistory } from '@/lib/db';
import { getProgress, getReviewHistoryForWord, deleteWord } from '@/lib/services/database';
import { BookOpen, Calendar, BarChart3, Trash2, Tag, Clock, CheckCircle, XCircle } from 'lucide-react';

interface WordDetailModalProps {
  word: Word | null;
  isOpen: boolean;
  onClose: () => void;
  onWordDeleted?: () => void;
}

export function WordDetailModal({ word, isOpen, onClose, onWordDeleted }: WordDetailModalProps) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [reviewHistory, setReviewHistory] = useState<ReviewHistory[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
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
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">{word.dutch}</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center text-gray-500">Loading...</div>
        ) : (
          <div className="space-y-6">
            {/* Translation and Category */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-lg">
                <BookOpen className="h-5 w-5 text-primary" />
                <span className="text-gray-600">{word.english}</span>
              </div>
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-gray-400" />
                <span className="text-sm px-2 py-1 bg-gray-100 rounded-full text-gray-600">
                  {word.category}
                </span>
                {word.isCustom && (
                  <span className="text-sm px-2 py-1 bg-primary/10 rounded-full text-primary">
                    Custom
                  </span>
                )}
              </div>
            </div>

            {/* Progress Section */}
            <Card>
              <CardContent className="pt-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Learning Progress
                </h3>

                {progress ? (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Ease Factor</p>
                      <p className="font-medium">{progress.easeFactor.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Interval</p>
                      <p className="font-medium">
                        {progress.interval} {progress.interval === 1 ? 'day' : 'days'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Times Reviewed</p>
                      <p className="font-medium">{progress.repetitions}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Next Review</p>
                      <p className="font-medium">{formatNextReview(progress.nextReviewDate)}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Not yet studied</p>
                )}
              </CardContent>
            </Card>

            {/* Accuracy Section */}
            <Card>
              <CardContent className="pt-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  Review History
                </h3>

                {totalReviews > 0 ? (
                  <div className="space-y-3">
                    {/* Accuracy Display */}
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-gray-500">Accuracy</span>
                          <span className={`font-semibold ${
                            accuracy! >= 80 ? 'text-green-600' :
                            accuracy! >= 60 ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                            {accuracy}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              accuracy! >= 80 ? 'bg-green-500' :
                              accuracy! >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${accuracy}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-gray-600">{correctCount} correct</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="text-gray-600">{totalReviews - correctCount} incorrect</span>
                      </div>
                    </div>

                    {/* Last Review */}
                    {reviewHistory.length > 0 && (
                      <div className="flex items-center gap-2 text-sm text-gray-500">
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
                  <p className="text-gray-500 text-sm">No review history yet</p>
                )}
              </CardContent>
            </Card>

            {/* Delete Button (only for custom words) */}
            {word.isCustom && (
              <div className="pt-2">
                {showDeleteConfirm ? (
                  <div className="space-y-3">
                    <p className="text-sm text-red-600">
                      Are you sure you want to delete this word? This action cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="flex-1"
                      >
                        {isDeleting ? 'Deleting...' : 'Yes, Delete'}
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
                    variant="outline"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="w-full text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Word
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
