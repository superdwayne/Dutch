import { db, type Word, type Progress, type ReviewHistory, type Settings, type QuizHistory, type PronunciationScore, type Recording, type Transcript } from '../db';

// Generate UUID for new records
function generateId(): string {
  return crypto.randomUUID();
}

// ============ Word Operations ============

export async function getAllWords(): Promise<Word[]> {
  return db.words.toArray();
}

export async function getWordById(id: string): Promise<Word | undefined> {
  return db.words.get(id);
}

export async function addWord(word: Omit<Word, 'id' | 'createdAt'>): Promise<string> {
  const id = generateId();
  const newWord: Word = {
    ...word,
    id,
    createdAt: new Date().toISOString(),
  };
  await db.words.add(newWord);
  return id;
}

export async function deleteWord(id: string): Promise<void> {
  // Delete associated progress and review history
  await db.progress.where('wordId').equals(id).delete();
  await db.reviewHistory.where('wordId').equals(id).delete();
  await db.pronunciationScores.where('wordId').equals(id).delete();
  await db.words.delete(id);
}

export async function getWordsByCategory(category: string): Promise<Word[]> {
  return db.words.where('category').equals(category).toArray();
}

export async function getWordByDutch(dutch: string): Promise<Word | undefined> {
  return db.words.where('dutch').equalsIgnoreCase(dutch).first();
}

// ============ Progress Operations ============

export async function getProgress(wordId: string): Promise<Progress | undefined> {
  return db.progress.where('wordId').equals(wordId).first();
}

export async function updateProgress(
  wordId: string,
  data: Omit<Progress, 'id' | 'wordId'>
): Promise<void> {
  const existing = await getProgress(wordId);

  if (existing) {
    await db.progress.update(existing.id, data);
  } else {
    const newProgress: Progress = {
      id: generateId(),
      wordId,
      ...data,
    };
    await db.progress.add(newProgress);
  }
}

// ============ Review History Operations ============

export async function addReviewHistory(
  entry: Omit<ReviewHistory, 'id'>
): Promise<string> {
  const id = generateId();
  const newEntry: ReviewHistory = {
    ...entry,
    id,
  };
  await db.reviewHistory.add(newEntry);
  return id;
}

export async function getReviewHistoryForWord(wordId: string): Promise<ReviewHistory[]> {
  return db.reviewHistory.where('wordId').equals(wordId).toArray();
}

// ============ Settings Operations ============

const DEFAULT_SETTINGS: Settings = {
  id: 'default',
  defaultQuizLength: 10,
  dailyReminderEnabled: false,
  theme: 'light',
};

export async function getSettings(): Promise<Settings> {
  const settings = await db.settings.get('default');
  if (!settings) {
    // Initialize with default settings
    await db.settings.add(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
  return settings;
}

export async function updateSettings(
  updates: Partial<Omit<Settings, 'id'>>
): Promise<void> {
  const existing = await db.settings.get('default');
  if (existing) {
    await db.settings.update('default', updates);
  } else {
    const newSettings: Settings = {
      ...DEFAULT_SETTINGS,
      ...updates,
    };
    await db.settings.add(newSettings);
  }
}

// ============ Quiz History Operations ============

export async function addQuizHistory(
  entry: Omit<QuizHistory, 'id'>
): Promise<string> {
  const id = generateId();
  const newEntry: QuizHistory = {
    ...entry,
    id,
  };
  await db.quizHistory.add(newEntry);
  return id;
}

// ============ Pronunciation Score Operations ============

export async function addPronunciationScore(
  entry: Omit<PronunciationScore, 'id'>
): Promise<string> {
  const id = generateId();
  const newEntry: PronunciationScore = {
    ...entry,
    id,
  };
  await db.pronunciationScores.add(newEntry);
  return id;
}

export async function getPronunciationScoresForWord(wordId: string): Promise<PronunciationScore[]> {
  return db.pronunciationScores.where('wordId').equals(wordId).toArray();
}

// ============ Recording Operations ============

export async function getAllRecordings(): Promise<Recording[]> {
  return db.recordings.toArray();
}

export async function getRecordingById(id: string): Promise<Recording | undefined> {
  return db.recordings.get(id);
}

export async function addRecording(
  recording: Omit<Recording, 'id' | 'createdAt'>
): Promise<string> {
  const id = generateId();
  const newRecording: Recording = {
    ...recording,
    id,
    createdAt: new Date().toISOString(),
  };
  await db.recordings.add(newRecording);
  return id;
}

export async function deleteRecording(id: string): Promise<void> {
  // Delete associated transcripts
  await db.transcripts.where('recordingId').equals(id).delete();
  await db.recordings.delete(id);
}

// ============ Transcript Operations ============

export async function getTranscriptForRecording(recordingId: string): Promise<Transcript | undefined> {
  return db.transcripts.where('recordingId').equals(recordingId).first();
}

export async function addTranscript(
  transcript: Omit<Transcript, 'id' | 'createdAt'>
): Promise<string> {
  const id = generateId();
  const newTranscript: Transcript = {
    ...transcript,
    id,
    createdAt: new Date().toISOString(),
  };
  await db.transcripts.add(newTranscript);
  return id;
}
