'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Square, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  className?: string;
}

type RecordingState = 'idle' | 'requesting' | 'recording' | 'error';

export function AudioRecorder({ onRecordingComplete, className }: AudioRecorderProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [duration, setDuration] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = useCallback(async () => {
    setRecordingState('requesting');
    setErrorMessage(null);
    chunksRef.current = [];

    try {
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        }
      });
      streamRef.current = stream;

      // Create MediaRecorder with appropriate MIME type
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/mp4';

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        onRecordingComplete(blob);

        // Clean up stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };

      mediaRecorder.onerror = () => {
        setRecordingState('error');
        setErrorMessage('Recording error occurred. Please try again.');
      };

      // Start recording
      mediaRecorder.start(100); // Collect data every 100ms
      setRecordingState('recording');
      setDuration(0);

      // Start duration timer
      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);

    } catch (error) {
      setRecordingState('error');

      if (error instanceof DOMException) {
        if (error.name === 'NotAllowedError') {
          setErrorMessage('Microphone access denied. Please allow microphone access in your browser settings.');
        } else if (error.name === 'NotFoundError') {
          setErrorMessage('No microphone found. Please connect a microphone and try again.');
        } else if (error.name === 'NotSupportedError') {
          setErrorMessage('Audio recording is not supported in this browser.');
        } else {
          setErrorMessage(`Microphone error: ${error.message}`);
        }
      } else {
        setErrorMessage('Failed to start recording. Please try again.');
      }
    }
  }, [onRecordingComplete]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    setRecordingState('idle');
  }, []);

  const dismissError = useCallback(() => {
    setRecordingState('idle');
    setErrorMessage(null);
  }, []);

  return (
    <div className={cn('flex flex-col items-center gap-4', className)}>
      {/* Recording indicator */}
      {recordingState === 'recording' && (
        <div className="flex items-center gap-2 text-red-500">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500"></span>
          </span>
          <span className="font-mono text-lg font-semibold">{formatDuration(duration)}</span>
        </div>
      )}

      {/* Error message */}
      {recordingState === 'error' && errorMessage && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm">{errorMessage}</p>
          <button
            onClick={dismissError}
            className="ml-2 text-red-500 hover:text-red-700 dark:hover:text-red-200"
          >
            ✕
          </button>
        </div>
      )}

      {/* Record/Stop button */}
      <div className="flex gap-3">
        {recordingState === 'idle' || recordingState === 'error' ? (
          <Button
            onClick={startRecording}
            size="lg"
            className="h-16 w-16 rounded-full bg-red-500 hover:bg-red-600"
          >
            <Mic className="h-8 w-8" />
          </Button>
        ) : recordingState === 'requesting' ? (
          <Button
            disabled
            size="lg"
            className="h-16 w-16 rounded-full"
          >
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
          </Button>
        ) : (
          <Button
            onClick={stopRecording}
            size="lg"
            variant="destructive"
            className="h-16 w-16 rounded-full"
          >
            <Square className="h-6 w-6 fill-current" />
          </Button>
        )}
      </div>

      {/* Helper text */}
      <p className="text-sm text-muted-foreground">
        {recordingState === 'idle' && 'Tap to start recording'}
        {recordingState === 'requesting' && 'Requesting microphone access...'}
        {recordingState === 'recording' && 'Tap to stop recording'}
        {recordingState === 'error' && 'Tap to try again'}
      </p>
    </div>
  );
}
