/**
 * Text-to-Speech Service
 * Uses Web Speech API to speak Dutch words
 */

let currentUtterance: SpeechSynthesisUtterance | null = null;

/**
 * Check if text-to-speech is supported
 */
export function isSpeechSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'speechSynthesis' in window;
}

/**
 * Get available Dutch voices
 */
export function getDutchVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  
  const voices = window.speechSynthesis.getVoices();
  return voices.filter(voice => 
    voice.lang.startsWith('nl') || 
    voice.lang === 'nl-NL' || 
    voice.lang === 'nl-BE'
  );
}

/**
 * Get the best available Dutch voice
 */
function getBestDutchVoice(): SpeechSynthesisVoice | null {
  const dutchVoices = getDutchVoices();
  
  // Prefer nl-NL (Netherlands Dutch) over nl-BE (Belgian Dutch)
  const nlNL = dutchVoices.find(v => v.lang === 'nl-NL');
  if (nlNL) return nlNL;
  
  // Fall back to any Dutch voice
  if (dutchVoices.length > 0) return dutchVoices[0];
  
  return null;
}

/**
 * Speak a Dutch word or phrase
 */
export function speakDutch(
  text: string, 
  options?: {
    rate?: number;      // 0.1 to 10, default 0.9
    pitch?: number;     // 0 to 2, default 1
    volume?: number;    // 0 to 1, default 1
    onEnd?: () => void;
    onError?: (error: string) => void;
  }
): void {
  if (!isSpeechSupported()) {
    options?.onError?.('Text-to-speech is not supported in this browser');
    return;
  }

  // Cancel any current speech
  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(text);
  currentUtterance = utterance;

  // Set Dutch language
  utterance.lang = 'nl-NL';
  
  // Try to use a Dutch voice
  const dutchVoice = getBestDutchVoice();
  if (dutchVoice) {
    utterance.voice = dutchVoice;
  }

  // Apply options
  utterance.rate = options?.rate ?? 0.9;  // Slightly slower for learning
  utterance.pitch = options?.pitch ?? 1;
  utterance.volume = options?.volume ?? 1;

  // Event handlers
  utterance.onend = () => {
    currentUtterance = null;
    options?.onEnd?.();
  };

  utterance.onerror = (event) => {
    currentUtterance = null;
    options?.onError?.(event.error || 'Speech synthesis failed');
  };

  // Speak!
  window.speechSynthesis.speak(utterance);
}

/**
 * Stop any current speech
 */
export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  
  window.speechSynthesis.cancel();
  currentUtterance = null;
}

/**
 * Check if currently speaking
 */
export function isSpeaking(): boolean {
  if (!isSpeechSupported()) return false;
  return window.speechSynthesis.speaking;
}

/**
 * Preload voices (call on app init for better UX)
 */
export function preloadVoices(): Promise<void> {
  return new Promise((resolve) => {
    if (!isSpeechSupported()) {
      resolve();
      return;
    }

    // Chrome loads voices async
    if (window.speechSynthesis.getVoices().length > 0) {
      resolve();
      return;
    }

    window.speechSynthesis.onvoiceschanged = () => {
      resolve();
    };

    // Timeout fallback
    setTimeout(resolve, 1000);
  });
}
