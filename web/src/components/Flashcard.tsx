'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { SpeakButton } from './SpeakButton'

interface FlashcardProps {
  dutch: string
  english: string
  onFlip?: () => void
}

export function Flashcard({ dutch, english, onFlip }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false)

  const handleFlip = () => {
    setIsFlipped(!isFlipped)
    onFlip?.()
  }

  const handleSpeakClick = (e: React.MouseEvent) => {
    e.stopPropagation() // Prevent card flip when clicking speak
  }

  return (
    <div
      className="perspective-1000 w-full max-w-md cursor-pointer"
      onClick={handleFlip}
    >
      <div
        className={cn(
          'relative h-72 w-full transition-transform duration-500',
          'transform-style-3d',
          isFlipped && 'rotate-y-180'
        )}
        style={{
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front - Dutch word */}
        <div
          className={cn(
            'absolute inset-0 flex flex-col items-center justify-center',
            'rounded-xl border-2 border-primary/20 bg-card shadow-lg',
            'backface-hidden'
          )}
          style={{ backfaceVisibility: 'hidden' }}
        >
          <span className="mb-2 text-sm font-medium text-muted-foreground">
            Dutch
          </span>
          <span className="text-3xl font-bold text-foreground mb-4">{dutch}</span>
          
          {/* Speak Button */}
          <div onClick={handleSpeakClick} className="mb-4">
            <SpeakButton text={dutch} size="lg" variant="secondary" showLabel />
          </div>
          
          <span className="text-xs text-muted-foreground">
            Tap card to reveal translation
          </span>
        </div>

        {/* Back - English translation */}
        <div
          className={cn(
            'absolute inset-0 flex flex-col items-center justify-center',
            'rounded-xl border-2 border-primary bg-primary/5 shadow-lg',
            'backface-hidden rotate-y-180'
          )}
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <span className="mb-2 text-sm font-medium text-muted-foreground">
            English
          </span>
          <span className="text-3xl font-bold text-primary mb-4">{english}</span>
          
          {/* Speak Button (Dutch word) */}
          <div onClick={handleSpeakClick} className="mb-4">
            <SpeakButton text={dutch} size="lg" variant="default" showLabel />
          </div>
          
          <span className="text-xs text-muted-foreground">
            Tap card to flip back
          </span>
        </div>
      </div>
    </div>
  )
}
