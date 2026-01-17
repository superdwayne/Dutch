// Seed vocabulary data for Dutch learning app
import { db, type Word } from '../db';

// Type for seed word without id and createdAt (generated at insert time)
type SeedWord = Omit<Word, 'id' | 'createdAt'>;

/**
 * 50 most common Dutch words for beginners
 */
export const commonWords: SeedWord[] = [
  { dutch: 'de', english: 'the (common gender)', category: 'Common Words', isCustom: false },
  { dutch: 'het', english: 'the (neuter gender)', category: 'Common Words', isCustom: false },
  { dutch: 'een', english: 'a, an', category: 'Common Words', isCustom: false },
  { dutch: 'en', english: 'and', category: 'Common Words', isCustom: false },
  { dutch: 'van', english: 'of, from', category: 'Common Words', isCustom: false },
  { dutch: 'ik', english: 'I', category: 'Common Words', isCustom: false },
  { dutch: 'te', english: 'to, at', category: 'Common Words', isCustom: false },
  { dutch: 'dat', english: 'that', category: 'Common Words', isCustom: false },
  { dutch: 'die', english: 'that, which, who', category: 'Common Words', isCustom: false },
  { dutch: 'in', english: 'in', category: 'Common Words', isCustom: false },
  { dutch: 'is', english: 'is', category: 'Common Words', isCustom: false },
  { dutch: 'niet', english: 'not', category: 'Common Words', isCustom: false },
  { dutch: 'hij', english: 'he', category: 'Common Words', isCustom: false },
  { dutch: 'zijn', english: 'his, to be', category: 'Common Words', isCustom: false },
  { dutch: 'op', english: 'on, up', category: 'Common Words', isCustom: false },
  { dutch: 'voor', english: 'for, before', category: 'Common Words', isCustom: false },
  { dutch: 'met', english: 'with', category: 'Common Words', isCustom: false },
  { dutch: 'als', english: 'as, if, when', category: 'Common Words', isCustom: false },
  { dutch: 'maar', english: 'but', category: 'Common Words', isCustom: false },
  { dutch: 'om', english: 'around, at, to', category: 'Common Words', isCustom: false },
  { dutch: 'aan', english: 'on, to', category: 'Common Words', isCustom: false },
  { dutch: 'ook', english: 'also, too', category: 'Common Words', isCustom: false },
  { dutch: 'dan', english: 'then, than', category: 'Common Words', isCustom: false },
  { dutch: 'zo', english: 'so, like this', category: 'Common Words', isCustom: false },
  { dutch: 'nog', english: 'still, yet', category: 'Common Words', isCustom: false },
  { dutch: 'wel', english: 'indeed, well', category: 'Common Words', isCustom: false },
  { dutch: 'na', english: 'after', category: 'Common Words', isCustom: false },
  { dutch: 'kunnen', english: 'can, to be able', category: 'Common Words', isCustom: false },
  { dutch: 'hebben', english: 'to have', category: 'Common Words', isCustom: false },
  { dutch: 'worden', english: 'to become', category: 'Common Words', isCustom: false },
  { dutch: 'er', english: 'there', category: 'Common Words', isCustom: false },
  { dutch: 'al', english: 'already, all', category: 'Common Words', isCustom: false },
  { dutch: 'wat', english: 'what', category: 'Common Words', isCustom: false },
  { dutch: 'bij', english: 'at, near, by', category: 'Common Words', isCustom: false },
  { dutch: 'geen', english: 'no, none', category: 'Common Words', isCustom: false },
  { dutch: 'veel', english: 'much, many', category: 'Common Words', isCustom: false },
  { dutch: 'nu', english: 'now', category: 'Common Words', isCustom: false },
  { dutch: 'dit', english: 'this', category: 'Common Words', isCustom: false },
  { dutch: 'wij', english: 'we', category: 'Common Words', isCustom: false },
  { dutch: 'zij', english: 'she, they', category: 'Common Words', isCustom: false },
  { dutch: 'door', english: 'through, by', category: 'Common Words', isCustom: false },
  { dutch: 'over', english: 'over, about', category: 'Common Words', isCustom: false },
  { dutch: 'tot', english: 'to, until', category: 'Common Words', isCustom: false },
  { dutch: 'jaar', english: 'year', category: 'Common Words', isCustom: false },
  { dutch: 'moeten', english: 'must, to have to', category: 'Common Words', isCustom: false },
  { dutch: 'willen', english: 'to want', category: 'Common Words', isCustom: false },
  { dutch: 'gaan', english: 'to go', category: 'Common Words', isCustom: false },
  { dutch: 'komen', english: 'to come', category: 'Common Words', isCustom: false },
  { dutch: 'zien', english: 'to see', category: 'Common Words', isCustom: false },
  { dutch: 'maken', english: 'to make', category: 'Common Words', isCustom: false },
];

/**
 * Food & Drink vocabulary (30 words)
 */
export const foodAndDrinkWords: SeedWord[] = [
  { dutch: 'brood', english: 'bread', category: 'Food & Drink', isCustom: false },
  { dutch: 'kaas', english: 'cheese', category: 'Food & Drink', isCustom: false },
  { dutch: 'melk', english: 'milk', category: 'Food & Drink', isCustom: false },
  { dutch: 'water', english: 'water', category: 'Food & Drink', isCustom: false },
  { dutch: 'koffie', english: 'coffee', category: 'Food & Drink', isCustom: false },
  { dutch: 'thee', english: 'tea', category: 'Food & Drink', isCustom: false },
  { dutch: 'bier', english: 'beer', category: 'Food & Drink', isCustom: false },
  { dutch: 'wijn', english: 'wine', category: 'Food & Drink', isCustom: false },
  { dutch: 'appel', english: 'apple', category: 'Food & Drink', isCustom: false },
  { dutch: 'sinaasappel', english: 'orange', category: 'Food & Drink', isCustom: false },
  { dutch: 'banaan', english: 'banana', category: 'Food & Drink', isCustom: false },
  { dutch: 'vlees', english: 'meat', category: 'Food & Drink', isCustom: false },
  { dutch: 'kip', english: 'chicken', category: 'Food & Drink', isCustom: false },
  { dutch: 'vis', english: 'fish', category: 'Food & Drink', isCustom: false },
  { dutch: 'ei', english: 'egg', category: 'Food & Drink', isCustom: false },
  { dutch: 'groente', english: 'vegetable', category: 'Food & Drink', isCustom: false },
  { dutch: 'fruit', english: 'fruit', category: 'Food & Drink', isCustom: false },
  { dutch: 'aardappel', english: 'potato', category: 'Food & Drink', isCustom: false },
  { dutch: 'rijst', english: 'rice', category: 'Food & Drink', isCustom: false },
  { dutch: 'pasta', english: 'pasta', category: 'Food & Drink', isCustom: false },
  { dutch: 'soep', english: 'soup', category: 'Food & Drink', isCustom: false },
  { dutch: 'salade', english: 'salad', category: 'Food & Drink', isCustom: false },
  { dutch: 'suiker', english: 'sugar', category: 'Food & Drink', isCustom: false },
  { dutch: 'zout', english: 'salt', category: 'Food & Drink', isCustom: false },
  { dutch: 'peper', english: 'pepper', category: 'Food & Drink', isCustom: false },
  { dutch: 'boter', english: 'butter', category: 'Food & Drink', isCustom: false },
  { dutch: 'sap', english: 'juice', category: 'Food & Drink', isCustom: false },
  { dutch: 'ijs', english: 'ice cream', category: 'Food & Drink', isCustom: false },
  { dutch: 'taart', english: 'cake, pie', category: 'Food & Drink', isCustom: false },
  { dutch: 'chocolade', english: 'chocolate', category: 'Food & Drink', isCustom: false },
];

/**
 * Travel vocabulary (30 words)
 */
export const travelWords: SeedWord[] = [
  { dutch: 'station', english: 'train station', category: 'Travel', isCustom: false },
  { dutch: 'trein', english: 'train', category: 'Travel', isCustom: false },
  { dutch: 'bus', english: 'bus', category: 'Travel', isCustom: false },
  { dutch: 'vliegtuig', english: 'airplane', category: 'Travel', isCustom: false },
  { dutch: 'luchthaven', english: 'airport', category: 'Travel', isCustom: false },
  { dutch: 'hotel', english: 'hotel', category: 'Travel', isCustom: false },
  { dutch: 'kamer', english: 'room', category: 'Travel', isCustom: false },
  { dutch: 'straat', english: 'street', category: 'Travel', isCustom: false },
  { dutch: 'kaart', english: 'map, ticket', category: 'Travel', isCustom: false },
  { dutch: 'paspoort', english: 'passport', category: 'Travel', isCustom: false },
  { dutch: 'bagage', english: 'luggage', category: 'Travel', isCustom: false },
  { dutch: 'koffer', english: 'suitcase', category: 'Travel', isCustom: false },
  { dutch: 'reis', english: 'trip, journey', category: 'Travel', isCustom: false },
  { dutch: 'vakantie', english: 'vacation', category: 'Travel', isCustom: false },
  { dutch: 'vertrek', english: 'departure', category: 'Travel', isCustom: false },
  { dutch: 'aankomst', english: 'arrival', category: 'Travel', isCustom: false },
  { dutch: 'links', english: 'left', category: 'Travel', isCustom: false },
  { dutch: 'rechts', english: 'right', category: 'Travel', isCustom: false },
  { dutch: 'rechtdoor', english: 'straight ahead', category: 'Travel', isCustom: false },
  { dutch: 'fiets', english: 'bicycle', category: 'Travel', isCustom: false },
  { dutch: 'auto', english: 'car', category: 'Travel', isCustom: false },
  { dutch: 'taxi', english: 'taxi', category: 'Travel', isCustom: false },
  { dutch: 'tram', english: 'tram', category: 'Travel', isCustom: false },
  { dutch: 'metro', english: 'metro, subway', category: 'Travel', isCustom: false },
  { dutch: 'halte', english: 'stop (bus/tram)', category: 'Travel', isCustom: false },
  { dutch: 'kaartje', english: 'ticket', category: 'Travel', isCustom: false },
  { dutch: 'retour', english: 'return (ticket)', category: 'Travel', isCustom: false },
  { dutch: 'enkele reis', english: 'one-way (ticket)', category: 'Travel', isCustom: false },
  { dutch: 'centrum', english: 'city center', category: 'Travel', isCustom: false },
  { dutch: 'museum', english: 'museum', category: 'Travel', isCustom: false },
];

/**
 * Numbers vocabulary (20 words)
 */
export const numbersWords: SeedWord[] = [
  { dutch: 'nul', english: 'zero', category: 'Numbers', isCustom: false },
  { dutch: 'een', english: 'one', category: 'Numbers', isCustom: false },
  { dutch: 'twee', english: 'two', category: 'Numbers', isCustom: false },
  { dutch: 'drie', english: 'three', category: 'Numbers', isCustom: false },
  { dutch: 'vier', english: 'four', category: 'Numbers', isCustom: false },
  { dutch: 'vijf', english: 'five', category: 'Numbers', isCustom: false },
  { dutch: 'zes', english: 'six', category: 'Numbers', isCustom: false },
  { dutch: 'zeven', english: 'seven', category: 'Numbers', isCustom: false },
  { dutch: 'acht', english: 'eight', category: 'Numbers', isCustom: false },
  { dutch: 'negen', english: 'nine', category: 'Numbers', isCustom: false },
  { dutch: 'tien', english: 'ten', category: 'Numbers', isCustom: false },
  { dutch: 'elf', english: 'eleven', category: 'Numbers', isCustom: false },
  { dutch: 'twaalf', english: 'twelve', category: 'Numbers', isCustom: false },
  { dutch: 'dertien', english: 'thirteen', category: 'Numbers', isCustom: false },
  { dutch: 'veertien', english: 'fourteen', category: 'Numbers', isCustom: false },
  { dutch: 'vijftien', english: 'fifteen', category: 'Numbers', isCustom: false },
  { dutch: 'twintig', english: 'twenty', category: 'Numbers', isCustom: false },
  { dutch: 'dertig', english: 'thirty', category: 'Numbers', isCustom: false },
  { dutch: 'honderd', english: 'hundred', category: 'Numbers', isCustom: false },
  { dutch: 'duizend', english: 'thousand', category: 'Numbers', isCustom: false },
];

/**
 * Greetings & Phrases vocabulary (20 words)
 */
export const greetingsAndPhrasesWords: SeedWord[] = [
  { dutch: 'hallo', english: 'hello', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'dag', english: 'hello, goodbye', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'goedemorgen', english: 'good morning', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'goedemiddag', english: 'good afternoon', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'goedenavond', english: 'good evening', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'goedenacht', english: 'good night', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'tot ziens', english: 'goodbye', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'doei', english: 'bye (informal)', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'ja', english: 'yes', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'nee', english: 'no', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'alstublieft', english: 'please (formal)', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'dank u wel', english: 'thank you (formal)', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'bedankt', english: 'thanks', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'sorry', english: 'sorry', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'pardon', english: 'excuse me', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'hoe gaat het?', english: 'how are you?', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'goed', english: 'good, well', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'prima', english: 'fine, great', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'tot later', english: 'see you later', category: 'Greetings & Phrases', isCustom: false },
  { dutch: 'graag gedaan', english: "you're welcome", category: 'Greetings & Phrases', isCustom: false },
];

/**
 * All seed vocabulary combined
 */
export const allSeedVocabulary: SeedWord[] = [
  ...commonWords,
  ...foodAndDrinkWords,
  ...travelWords,
  ...numbersWords,
  ...greetingsAndPhrasesWords,
];

/**
 * Seeds the database with initial vocabulary if empty.
 * Call this function on app initialization.
 */
export async function seedDatabase(): Promise<void> {
  const existingCount = await db.words.count();

  // Only seed if database is empty
  if (existingCount > 0) {
    console.log(`Database already has ${existingCount} words, skipping seed.`);
    return;
  }

  console.log('Seeding database with initial vocabulary...');

  const now = new Date().toISOString();
  const wordsToAdd: Word[] = allSeedVocabulary.map((word) => ({
    id: crypto.randomUUID(),
    ...word,
    createdAt: now,
  }));

  await db.words.bulkAdd(wordsToAdd);

  console.log(`Seeded database with ${wordsToAdd.length} words.`);
}
