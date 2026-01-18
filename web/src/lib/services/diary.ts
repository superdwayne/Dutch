import { db, DiaryClass, DiaryEntry, LearningJourney } from '@/lib/db';

// Diary Class functions
export async function getAllClasses(): Promise<DiaryClass[]> {
  return await db.diaryClasses.orderBy('createdAt').toArray();
}

export async function getClassById(id: string): Promise<DiaryClass | undefined> {
  return await db.diaryClasses.get(id);
}

export async function addClass(classData: Omit<DiaryClass, 'id' | 'createdAt'>): Promise<string> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  
  await db.diaryClasses.add({
    id,
    ...classData,
    createdAt: now,
  });
  
  return id;
}

export async function updateClass(id: string, data: Partial<Omit<DiaryClass, 'id' | 'createdAt'>>): Promise<void> {
  await db.diaryClasses.update(id, data);
}

export async function deleteClass(id: string): Promise<void> {
  // Delete all entries in this class
  await db.diaryEntries.where('classId').equals(id).delete();
  // Delete the class
  await db.diaryClasses.delete(id);
}

// Diary Entry functions
export async function getAllEntries(): Promise<DiaryEntry[]> {
  return await db.diaryEntries.orderBy('date').reverse().toArray();
}

export async function getEntriesByClass(classId: string): Promise<DiaryEntry[]> {
  return await db.diaryEntries
    .where('classId')
    .equals(classId)
    .reverse()
    .sortBy('date');
}

export async function getEntryById(id: string): Promise<DiaryEntry | undefined> {
  return await db.diaryEntries.get(id);
}

export async function addEntry(entryData: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  
  await db.diaryEntries.add({
    id,
    ...entryData,
    createdAt: now,
    updatedAt: now,
  });
  
  return id;
}

export async function updateEntry(id: string, data: Partial<Omit<DiaryEntry, 'id' | 'createdAt'>>): Promise<void> {
  await db.diaryEntries.update(id, {
    ...data,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteEntry(id: string): Promise<void> {
  await db.diaryEntries.delete(id);
}

// Get entries for a specific date range
export async function getEntriesByDateRange(startDate: string, endDate: string): Promise<DiaryEntry[]> {
  return await db.diaryEntries
    .where('date')
    .between(startDate, endDate, true, true)
    .reverse()
    .sortBy('date');
}

// Get recent entries for dashboard
export async function getRecentEntries(limit: number = 5): Promise<DiaryEntry[]> {
  return await db.diaryEntries
    .orderBy('createdAt')
    .reverse()
    .limit(limit)
    .toArray();
}

// Learning Journey functions
export async function getAllJourneys(): Promise<LearningJourney[]> {
  return await db.learningJourneys.orderBy('weekStart').reverse().toArray();
}

export async function getJourneyById(id: string): Promise<LearningJourney | undefined> {
  return await db.learningJourneys.get(id);
}

export async function addJourney(journeyData: Omit<LearningJourney, 'id' | 'createdAt'>): Promise<string> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  
  await db.learningJourneys.add({
    id,
    ...journeyData,
    createdAt: now,
  });
  
  return id;
}

export async function getJourneyByWeek(weekStart: string): Promise<LearningJourney | undefined> {
  return await db.learningJourneys
    .where('weekStart')
    .equals(weekStart)
    .first();
}

// Helper to get diary statistics
export async function getDiaryStats(): Promise<{
  totalEntries: number;
  totalClasses: number;
  entriesThisWeek: number;
  totalWordsLogged: number;
}> {
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay());
  weekStart.setHours(0, 0, 0, 0);
  
  const allEntries = await db.diaryEntries.toArray();
  const allClasses = await db.diaryClasses.count();
  
  const entriesThisWeek = allEntries.filter(entry => 
    new Date(entry.date) >= weekStart
  ).length;
  
  const totalWordsLogged = allEntries.reduce((sum, entry) => 
    sum + (entry.wordsLearned?.length || 0), 0
  );
  
  return {
    totalEntries: allEntries.length,
    totalClasses: allClasses,
    entriesThisWeek,
    totalWordsLogged,
  };
}

// Default class colors
export const CLASS_COLORS = [
  '#4f46e5', // Indigo
  '#059669', // Emerald
  '#dc2626', // Red
  '#d97706', // Amber
  '#7c3aed', // Violet
  '#0891b2', // Cyan
  '#be185d', // Pink
  '#65a30d', // Lime
];
