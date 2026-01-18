'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Flashcard } from '@/components/Flashcard'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { getLearningSession, calculateNextReview } from '@/lib/services/spacedRepetition'
import { getProgress, updateProgress, addReviewHistory } from '@/lib/services/database'
import type { Word } from '@/lib/db'
import { BookOpen, Home, RefreshCw } from 'lucide-react'

export default function LearnPage() {
  const [words, setWords] = useState<Word[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [responses, setResponses] = useState<{ wordId: string; knew: boolean }[]>([])

  const loadSession = useCallback(async () => {
    setIsLoading(true)
    try {
      const session = await getLearningSession(20, 5)
      setWords(session)
      setCurrentIndex(0)
      setIsFlipped(false)
      setResponses([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  const currentWord = words[currentIndex]
  const isSessionComplete = currentIndex >= words.length && words.length > 0

  const handleFlip = () => {
    setIsFlipped(true)
  }

  const handleResponse = async (knew: boolean) => {
    if (!currentWord) return

    // Determine quality: "Know It" = 4, "Still Learning" = 2
    const quality = knew ? 4 : 2

    // Get current progress for this word (if any)
    const currentProgress = await getProgress(currentWord.id)

    // Calculate new progress using SM-2 algorithm
    const progressUpdate = calculateNextReview(quality, currentProgress)

    // Save progress to database
    await updateProgress(currentWord.id, progressUpdate)

    // Save review history entry
    await addReviewHistory({
      wordId: currentWord.id,
      correct: knew,
      responseTimeMs: 0, // We're not tracking response time in flashcards
      reviewedAt: new Date().toISOString(),
    })

    // Track response in state for summary
    setResponses((prev) => [...prev, { wordId: currentWord.id, knew }])

    // Advance to next card
    setCurrentIndex((prev) => prev + 1)
    setIsFlipped(false)
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading session...</p>
        </div>
      </div>
    )
  }

  if (words.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
        <BookOpen className="h-16 w-16 text-muted-foreground/50" />
        <h2 className="mt-4 text-xl font-semibold">No Words to Learn</h2>
        <p className="mt-2 text-center text-muted-foreground">
          Great job! You have no words due for review and no new words to learn.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">
            <Home className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    )
  }

  if (isSessionComplete) {
    const knewCount = responses.filter((r) => r.knew).length
    const learningCount = responses.filter((r) => !r.knew).length

    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Session Complete!</h2>
          <p className="mt-2 text-muted-foreground">
            You reviewed {responses.length} cards
          </p>
        </div>

        <Card className="mt-6 w-full max-w-sm">
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-3xl font-bold text-green-600">{knewCount}</p>
                <p className="text-sm text-muted-foreground">Know It</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-orange-600">{learningCount}</p>
                <p className="text-sm text-muted-foreground">Still Learning</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 flex gap-3">
          <Button variant="outline" onClick={loadSession}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Learn More
          </Button>
          <Button asChild>
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center px-4 py-6">
      {/* Progress indicator */}
      <div className="mb-6 text-center">
        <p className="text-sm text-muted-foreground">
          Card {currentIndex + 1} of {words.length}
        </p>
        <div className="mt-2 h-2 w-48 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Flashcard */}
      <div className="flex w-full max-w-md flex-col items-center">
        <Flashcard
          dutch={currentWord.dutch}
          english={currentWord.english}
          onFlip={handleFlip}
        />

        {/* Response buttons - shown after flip */}
        {isFlipped && (
          <div className="mt-6 flex gap-3">
            <Button
              variant="outline"
              size="lg"
              className="min-w-[140px] border-orange-300 text-orange-600 hover:bg-orange-50 hover:text-orange-700"
              onClick={() => handleResponse(false)}
            >
              Still Learning
            </Button>
            <Button
              size="lg"
              className="min-w-[140px] bg-green-600 hover:bg-green-700"
              onClick={() => handleResponse(true)}
            >
              Know It
            </Button>
          </div>
        )}

        {/* Hint when card is not flipped */}
        {!isFlipped && (
          <p className="mt-6 text-sm text-muted-foreground">
            Think of the English translation, then tap the card to check
          </p>
        )}
      </div>
    </div>
  )
}
