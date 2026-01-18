/**
 * Word Highlighting Service
 * Highlights known Dutch words in transcripts and text
 */

export interface HighlightedWord {
  text: string;
  isKnown: boolean;
  originalWord: string;
  startIndex: number;
  endIndex: number;
}

export interface HighlightResult {
  highlightedWords: HighlightedWord[];
  knownCount: number;
  unknownCount: number;
}

/**
 * Normalize a word for comparison
 * Handles Dutch diacritics and case
 */
function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .trim()
    // Normalize Dutch diacritics
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Extract words from text, preserving punctuation info
 */
function extractWords(text: string): { word: string; start: number; end: number }[] {
  const words: { word: string; start: number; end: number }[] = [];
  const regex = /[\w\u00C0-\u024F]+/g; // Match words including accented characters
  let match;
  
  while ((match = regex.exec(text)) !== null) {
    words.push({
      word: match[0],
      start: match.index,
      end: match.index + match[0].length
    });
  }
  
  return words;
}

/**
 * Highlight words in text based on known word list
 * @param text - The text to process
 * @param knownWords - Array of known Dutch words
 * @returns HighlightResult with word analysis
 */
export function highlightWords(text: string, knownWords: string[]): HighlightResult {
  // Create a set of normalized known words for fast lookup
  const knownSet = new Set(knownWords.map(normalizeWord));
  
  // Extract words from text
  const extractedWords = extractWords(text);
  
  // Process each word
  const highlightedWords: HighlightedWord[] = extractedWords.map(({ word, start, end }) => {
    const normalized = normalizeWord(word);
    const isKnown = knownSet.has(normalized);
    
    return {
      text: word,
      isKnown,
      originalWord: word,
      startIndex: start,
      endIndex: end
    };
  });
  
  // Count known and unknown
  const knownCount = highlightedWords.filter(w => w.isKnown).length;
  const unknownCount = highlightedWords.filter(w => !w.isKnown).length;
  
  return {
    highlightedWords,
    knownCount,
    unknownCount
  };
}

/**
 * Generate HTML with highlighted words
 * @param text - Original text
 * @param knownWords - Array of known Dutch words
 * @returns HTML string with highlighted words
 */
export function generateHighlightedHTML(text: string, knownWords: string[]): string {
  const knownSet = new Set(knownWords.map(normalizeWord));
  
  // Replace words with highlighted spans
  return text.replace(/[\w\u00C0-\u024F]+/g, (match) => {
    const normalized = normalizeWord(match);
    if (knownSet.has(normalized)) {
      return `<span class="text-green-600 dark:text-green-400 font-medium" data-known="true">${match}</span>`;
    } else {
      return `<span class="text-orange-600 dark:text-orange-400 cursor-pointer hover:underline" data-known="false" data-word="${match}">${match}</span>`;
    }
  });
}

/**
 * Get unique unknown words from text
 * @param text - Text to analyze
 * @param knownWords - Array of known Dutch words
 * @returns Array of unique unknown words
 */
export function getUnknownWords(text: string, knownWords: string[]): string[] {
  const knownSet = new Set(knownWords.map(normalizeWord));
  const extractedWords = extractWords(text);
  
  // Get unique unknown words
  const unknownSet = new Set<string>();
  
  for (const { word } of extractedWords) {
    const normalized = normalizeWord(word);
    if (!knownSet.has(normalized) && normalized.length > 1) {
      // Store the original capitalization of the first occurrence
      if (!unknownSet.has(normalized)) {
        unknownSet.add(word.toLowerCase());
      }
    }
  }
  
  return Array.from(unknownSet).sort();
}

/**
 * Calculate comprehension percentage
 * @param text - Text to analyze
 * @param knownWords - Array of known Dutch words
 * @returns Percentage of words that are known (0-100)
 */
export function calculateComprehension(text: string, knownWords: string[]): number {
  const result = highlightWords(text, knownWords);
  const total = result.knownCount + result.unknownCount;
  
  if (total === 0) return 100;
  
  return Math.round((result.knownCount / total) * 100);
}
