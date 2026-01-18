'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Volume2, VolumeX, Loader2 } from 'lucide-react';
import { speakDutch, stopSpeaking, isSpeechSupported, preloadVoices } from '@/lib/services/textToSpeech';
import { cn } from '@/lib/utils';

interface SpeakButtonProps {
  text: string;
  size?: 'sm' | 'md' | 'lg' | 'icon';
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  className?: string;
  showLabel?: boolean;
}

export function SpeakButton({ 
  text, 
  size = 'md', 
  variant = 'outline',
  className,
  showLabel = false 
}: SpeakButtonProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check support and preload voices
    setIsSupported(isSpeechSupported());
    preloadVoices();
  }, []);

  const handleSpeak = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    setIsLoading(true);
    setIsSpeaking(true);

    speakDutch(text, {
      rate: 0.85,
      onEnd: () => {
        setIsSpeaking(false);
        setIsLoading(false);
      },
      onError: () => {
        setIsSpeaking(false);
        setIsLoading(false);
      }
    });

    // Loading state is brief
    setTimeout(() => setIsLoading(false), 100);
  };

  if (!isSupported) {
    return null;
  }

  const iconSize = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';
  const buttonSize = size === 'icon' ? 'icon' : size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'default';

  return (
    <Button
      type="button"
      variant={variant}
      size={buttonSize}
      onClick={handleSpeak}
      className={cn(
        isSpeaking && 'bg-primary text-primary-foreground',
        className
      )}
      title={isSpeaking ? 'Stop speaking' : 'Speak word'}
    >
      {isLoading ? (
        <Loader2 className={cn(iconSize, 'animate-spin')} />
      ) : isSpeaking ? (
        <VolumeX className={iconSize} />
      ) : (
        <Volume2 className={iconSize} />
      )}
      {showLabel && (
        <span className="ml-2">{isSpeaking ? 'Stop' : 'Speak'}</span>
      )}
    </Button>
  );
}
