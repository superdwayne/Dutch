/**
 * Word Highlighting Service
 *
 * Parses transcript text into words and determines which are known/unknown
 * based on the user's word list.
 */

/**
 * Token types for parsed text
 */
export type TokenType = 'known' | 'unknown' | 'punctuation' | 'whitespace';

/**
 * A single token from parsed text
 */
export interface TextToken {
  text: string;
  type: TokenType;
  /** Normalized lowercase version for comparison */
  normalizedWord?: string;
}

/**
 * Statistics about word highlighting in a transcript
 */
export interface HighlightStats {
  totalWords: number;
  knownWords: number;
  unknownWords: number;
  knownPercentage: number;
  /** Unique unknown words with their frequency */
  uniqueUnknownWords: Map<string, number>;
}

/**
 * Normalize a Dutch word for comparison
 * Handles common Dutch diacritics and converts to lowercase
 */
function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .trim()
    // Handle common Dutch diacritics for comparison
    .replace(/[éèëê]/g, 'e')
    .replace(/[íìïî]/g, 'i')
    .replace(/[óòöô]/g, 'o')
    .replace(/[úùüû]/g, 'u')
    .replace(/[áàäâ]/g, 'a')
    .replace(/ñ/g, 'n')
    .replace(/ç/g, 'c');
}

/**
 * Check if a string is a word (contains letters)
 */
function isWord(str: string): boolean {
  return /[a-zA-ZÀ-ÿ]/.test(str);
}

/**
 * Check if a string is purely whitespace
 */
function isWhitespace(str: string): boolean {
  return /^\s+$/.test(str);
}

/**
 * Parse text into tokens (words, punctuation, whitespace)
 * Preserves original formatting for display
 */
export function parseTextIntoTokens(text: string): TextToken[] {
  const tokens: TextToken[] = [];

  // Regex to split text while preserving separators
  // Matches: words (letters + apostrophes), punctuation, or whitespace
  const regex = /([a-zA-ZÀ-ÿ']+)|([^\s\w]+)|(\s+)/g;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const [fullMatch, word, punctuation, whitespace] = match;

    if (word) {
      // It's a word - we'll determine known/unknown later
      tokens.push({
        text: fullMatch,
        type: 'unknown', // Default, will be updated
        normalizedWord: normalizeWord(fullMatch),
      });
    } else if (punctuation) {
      tokens.push({
        text: fullMatch,
        type: 'punctuation',
      });
    } else if (whitespace) {
      tokens.push({
        text: fullMatch,
        type: 'whitespace',
      });
    }
  }

  return tokens;
}

/**
 * Classify tokens as known or unknown based on user's word list
 * @param tokens Array of text tokens
 * @param knownWordsSet Set of known Dutch words (lowercase)
 * @returns Tokens with updated types
 */
export function classifyTokens(
  tokens: TextToken[],
  knownWordsSet: Set<string>
): TextToken[] {
  return tokens.map(token => {
    if (token.type === 'punctuation' || token.type === 'whitespace') {
      return token;
    }

    // Check if the word is known (using normalized version)
    const normalizedWord = token.normalizedWord || normalizeWord(token.text);

    // Also check without diacritic normalization for exact matches
    const exactLower = token.text.toLowerCase();

    const isKnown = knownWordsSet.has(normalizedWord) || knownWordsSet.has(exactLower);

    return {
      ...token,
      type: isKnown ? 'known' : 'unknown',
    };
  });
}

/**
 * Parse and classify text in one step
 * @param text The transcript text to parse
 * @param knownWordsSet Set of known Dutch words (lowercase)
 * @returns Array of classified tokens
 */
export function parseAndClassifyText(
  text: string,
  knownWordsSet: Set<string>
): TextToken[] {
  const tokens = parseTextIntoTokens(text);
  return classifyTokens(tokens, knownWordsSet);
}

/**
 * Calculate highlight statistics from classified tokens
 */
export function calculateHighlightStats(tokens: TextToken[]): HighlightStats {
  let totalWords = 0;
  let knownWords = 0;
  let unknownWords = 0;
  const uniqueUnknownWords = new Map<string, number>();

  for (const token of tokens) {
    if (token.type === 'known') {
      totalWords++;
      knownWords++;
    } else if (token.type === 'unknown' && token.normalizedWord) {
      totalWords++;
      unknownWords++;

      // Track unique unknown words with frequency
      const word = token.normalizedWord;
      uniqueUnknownWords.set(word, (uniqueUnknownWords.get(word) || 0) + 1);
    }
  }

  const knownPercentage = totalWords > 0 ? Math.round((knownWords / totalWords) * 100) : 0;

  return {
    totalWords,
    knownWords,
    unknownWords,
    knownPercentage,
    uniqueUnknownWords,
  };
}

/**
 * An unknown word extracted from a transcript with frequency info
 */
export interface ExtractedWord {
  /** The original word as it appears in text */
  originalWord: string;
  /** Normalized lowercase version */
  normalizedWord: string;
  /** How many times it appears in the transcript */
  frequency: number;
  /** Optional translation (to be filled by translation API) */
  translation?: string;
}

/**
 * Extract unique unknown words from highlight stats
 * Returns sorted by frequency (most frequent first)
 */
export function extractUnknownWords(stats: HighlightStats): ExtractedWord[] {
  const words: ExtractedWord[] = [];

  for (const [normalizedWord, frequency] of stats.uniqueUnknownWords) {
    words.push({
      originalWord: normalizedWord, // Using normalized as original for now
      normalizedWord,
      frequency,
    });
  }

  // Sort by frequency descending
  return words.sort((a, b) => b.frequency - a.frequency);
}

/**
 * Get token styling colors
 */
export function getTokenColor(type: TokenType): {
  backgroundColor: string;
  textColor: string;
} {
  switch (type) {
    case 'known':
      return {
        backgroundColor: '#dcfce7', // Light green (green-100)
        textColor: '#166534', // Dark green (green-800)
      };
    case 'unknown':
      return {
        backgroundColor: '#fef3c7', // Light amber/yellow (amber-100)
        textColor: '#92400e', // Dark amber (amber-800)
      };
    case 'punctuation':
    case 'whitespace':
    default:
      return {
        backgroundColor: 'transparent',
        textColor: '#374151', // Gray-700
      };
  }
}
