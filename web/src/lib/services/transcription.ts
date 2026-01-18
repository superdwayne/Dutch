/**
 * Audio Transcription Service
 * Uses Web Speech API for browser-based speech recognition
 */

export interface TranscriptionResult {
  fullText: string;
  segments: TranscriptionSegment[];
  confidence: number;
}

export interface TranscriptionSegment {
  text: string;
  startTime?: number;
  endTime?: number;
  confidence: number;
}

/**
 * Check if Web Speech API is available
 */
export function isTranscriptionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
}

/**
 * Transcribe audio blob using Web Speech API
 * Note: Web Speech API works with live audio, so for pre-recorded audio
 * we need to play it and capture via microphone or use an external service.
 * This implementation provides the interface for future API integration.
 */
export async function transcribeAudio(audioBlob: Blob): Promise<TranscriptionResult> {
  if (!isTranscriptionSupported()) {
    throw new Error('Speech recognition is not supported in this browser. Please use Chrome for best results.');
  }

  // For pre-recorded audio, Web Speech API has limitations
  // We provide a mock implementation that can be replaced with Google Cloud Speech API
  // or similar service for production use
  
  return new Promise((resolve, reject) => {
    // Create audio element to get duration
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);
    
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      URL.revokeObjectURL(audioUrl);
      
      // For now, return a placeholder result
      // In production, this would call Google Cloud Speech API or similar
      resolve({
        fullText: '',
        segments: [],
        confidence: 0
      });
    };
    
    audio.onerror = () => {
      URL.revokeObjectURL(audioUrl);
      reject(new Error('Failed to load audio file for transcription.'));
    };
  });
}

/**
 * Transcribe audio using live speech recognition
 * This is more reliable than pre-recorded audio transcription
 */
export function createLiveTranscriber(options: {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (text: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}): {
  start: () => void;
  stop: () => void;
  isListening: () => boolean;
} {
  const {
    language = 'nl-NL', // Dutch
    continuous = true,
    interimResults = true,
    onResult,
    onError,
    onEnd
  } = options;

  // Get the appropriate SpeechRecognition constructor
  const SpeechRecognition = (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition; webkitSpeechRecognition?: typeof window.SpeechRecognition }).SpeechRecognition || 
    (window as unknown as { webkitSpeechRecognition?: typeof window.SpeechRecognition }).webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    return {
      start: () => onError?.('Speech recognition not supported'),
      stop: () => {},
      isListening: () => false
    };
  }

  const recognition = new SpeechRecognition();
  recognition.lang = language;
  recognition.continuous = continuous;
  recognition.interimResults = interimResults;
  
  let listening = false;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onresult = (event: any) => {
    let transcript = '';
    let isFinal = false;
    
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      transcript += result[0].transcript;
      if (result.isFinal) {
        isFinal = true;
      }
    }
    
    onResult?.(transcript, isFinal);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onerror = (event: any) => {
    listening = false;
    const errorMessages: Record<string, string> = {
      'no-speech': 'No speech was detected. Please try again.',
      'aborted': 'Speech recognition was aborted.',
      'audio-capture': 'No microphone was found. Please ensure a microphone is connected.',
      'not-allowed': 'Microphone permission was denied. Please allow microphone access.',
      'network': 'Network error occurred. Please check your connection.',
      'service-not-allowed': 'Speech recognition service is not allowed.',
    };
    onError?.(errorMessages[event.error] || `Speech recognition error: ${event.error}`);
  };

  recognition.onend = () => {
    listening = false;
    onEnd?.();
  };

  return {
    start: () => {
      if (!listening) {
        listening = true;
        recognition.start();
      }
    },
    stop: () => {
      if (listening) {
        listening = false;
        recognition.stop();
      }
    },
    isListening: () => listening
  };
}

/**
 * Parse segments JSON from database
 */
export function parseSegments(segmentsJson: string): TranscriptionSegment[] {
  try {
    return JSON.parse(segmentsJson);
  } catch {
    return [];
  }
}

/**
 * Format segments for display with timestamps
 */
export function formatSegmentsWithTimestamps(segments: TranscriptionSegment[]): string {
  return segments
    .map((segment) => {
      if (segment.startTime !== undefined) {
        const minutes = Math.floor(segment.startTime / 60);
        const seconds = Math.floor(segment.startTime % 60);
        const timestamp = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        return `[${timestamp}] ${segment.text}`;
      }
      return segment.text;
    })
    .join('\n');
}
