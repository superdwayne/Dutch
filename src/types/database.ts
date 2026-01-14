// Database types for the Dutch vocabulary app

export interface Word {
  id: number;
  dutch: string;
  english: string;
  category: string;
  is_custom: boolean;
  created_at: string;
}

export type NewWord = Omit<Word, 'id' | 'created_at'>;

export type WordCategory =
  | 'Common Words'
  | 'Food & Drink'
  | 'Travel'
  | 'Numbers'
  | 'Greetings & Phrases'
  | 'Custom'
  | 'From Audio';
