// Seed vocabulary data for Dutch learning app
import type { NewWord } from '../types/database';

/**
 * 50 most common Dutch words for beginners
 */
export const commonWords: NewWord[] = [
  { dutch: 'de', english: 'the (common gender)', category: 'Common Words', is_custom: false },
  { dutch: 'het', english: 'the (neuter gender)', category: 'Common Words', is_custom: false },
  { dutch: 'een', english: 'a, an', category: 'Common Words', is_custom: false },
  { dutch: 'en', english: 'and', category: 'Common Words', is_custom: false },
  { dutch: 'van', english: 'of, from', category: 'Common Words', is_custom: false },
  { dutch: 'ik', english: 'I', category: 'Common Words', is_custom: false },
  { dutch: 'te', english: 'to, at', category: 'Common Words', is_custom: false },
  { dutch: 'dat', english: 'that', category: 'Common Words', is_custom: false },
  { dutch: 'die', english: 'that, which, who', category: 'Common Words', is_custom: false },
  { dutch: 'in', english: 'in', category: 'Common Words', is_custom: false },
  { dutch: 'is', english: 'is', category: 'Common Words', is_custom: false },
  { dutch: 'niet', english: 'not', category: 'Common Words', is_custom: false },
  { dutch: 'hij', english: 'he', category: 'Common Words', is_custom: false },
  { dutch: 'zijn', english: 'his, to be', category: 'Common Words', is_custom: false },
  { dutch: 'op', english: 'on, up', category: 'Common Words', is_custom: false },
  { dutch: 'voor', english: 'for, before', category: 'Common Words', is_custom: false },
  { dutch: 'met', english: 'with', category: 'Common Words', is_custom: false },
  { dutch: 'als', english: 'as, if, when', category: 'Common Words', is_custom: false },
  { dutch: 'maar', english: 'but', category: 'Common Words', is_custom: false },
  { dutch: 'om', english: 'around, at, to', category: 'Common Words', is_custom: false },
  { dutch: 'aan', english: 'on, to', category: 'Common Words', is_custom: false },
  { dutch: 'ook', english: 'also, too', category: 'Common Words', is_custom: false },
  { dutch: 'dan', english: 'then, than', category: 'Common Words', is_custom: false },
  { dutch: 'zo', english: 'so, like this', category: 'Common Words', is_custom: false },
  { dutch: 'nog', english: 'still, yet', category: 'Common Words', is_custom: false },
  { dutch: 'wel', english: 'indeed, well', category: 'Common Words', is_custom: false },
  { dutch: 'na', english: 'after', category: 'Common Words', is_custom: false },
  { dutch: 'kunnen', english: 'can, to be able', category: 'Common Words', is_custom: false },
  { dutch: 'hebben', english: 'to have', category: 'Common Words', is_custom: false },
  { dutch: 'worden', english: 'to become', category: 'Common Words', is_custom: false },
  { dutch: 'er', english: 'there', category: 'Common Words', is_custom: false },
  { dutch: 'al', english: 'already, all', category: 'Common Words', is_custom: false },
  { dutch: 'wat', english: 'what', category: 'Common Words', is_custom: false },
  { dutch: 'bij', english: 'at, near, by', category: 'Common Words', is_custom: false },
  { dutch: 'geen', english: 'no, none', category: 'Common Words', is_custom: false },
  { dutch: 'veel', english: 'much, many', category: 'Common Words', is_custom: false },
  { dutch: 'nu', english: 'now', category: 'Common Words', is_custom: false },
  { dutch: 'dit', english: 'this', category: 'Common Words', is_custom: false },
  { dutch: 'wij', english: 'we', category: 'Common Words', is_custom: false },
  { dutch: 'zij', english: 'she, they', category: 'Common Words', is_custom: false },
  { dutch: 'door', english: 'through, by', category: 'Common Words', is_custom: false },
  { dutch: 'over', english: 'over, about', category: 'Common Words', is_custom: false },
  { dutch: 'tot', english: 'to, until', category: 'Common Words', is_custom: false },
  { dutch: 'jaar', english: 'year', category: 'Common Words', is_custom: false },
  { dutch: 'moeten', english: 'must, to have to', category: 'Common Words', is_custom: false },
  { dutch: 'willen', english: 'to want', category: 'Common Words', is_custom: false },
  { dutch: 'gaan', english: 'to go', category: 'Common Words', is_custom: false },
  { dutch: 'komen', english: 'to come', category: 'Common Words', is_custom: false },
  { dutch: 'zien', english: 'to see', category: 'Common Words', is_custom: false },
  { dutch: 'maken', english: 'to make', category: 'Common Words', is_custom: false },
];

/**
 * Food & Drink vocabulary (30 words)
 */
export const foodAndDrinkWords: NewWord[] = [
  { dutch: 'brood', english: 'bread', category: 'Food & Drink', is_custom: false },
  { dutch: 'kaas', english: 'cheese', category: 'Food & Drink', is_custom: false },
  { dutch: 'melk', english: 'milk', category: 'Food & Drink', is_custom: false },
  { dutch: 'water', english: 'water', category: 'Food & Drink', is_custom: false },
  { dutch: 'koffie', english: 'coffee', category: 'Food & Drink', is_custom: false },
  { dutch: 'thee', english: 'tea', category: 'Food & Drink', is_custom: false },
  { dutch: 'bier', english: 'beer', category: 'Food & Drink', is_custom: false },
  { dutch: 'wijn', english: 'wine', category: 'Food & Drink', is_custom: false },
  { dutch: 'appel', english: 'apple', category: 'Food & Drink', is_custom: false },
  { dutch: 'sinaasappel', english: 'orange', category: 'Food & Drink', is_custom: false },
  { dutch: 'banaan', english: 'banana', category: 'Food & Drink', is_custom: false },
  { dutch: 'vlees', english: 'meat', category: 'Food & Drink', is_custom: false },
  { dutch: 'kip', english: 'chicken', category: 'Food & Drink', is_custom: false },
  { dutch: 'vis', english: 'fish', category: 'Food & Drink', is_custom: false },
  { dutch: 'ei', english: 'egg', category: 'Food & Drink', is_custom: false },
  { dutch: 'groente', english: 'vegetable', category: 'Food & Drink', is_custom: false },
  { dutch: 'fruit', english: 'fruit', category: 'Food & Drink', is_custom: false },
  { dutch: 'aardappel', english: 'potato', category: 'Food & Drink', is_custom: false },
  { dutch: 'rijst', english: 'rice', category: 'Food & Drink', is_custom: false },
  { dutch: 'pasta', english: 'pasta', category: 'Food & Drink', is_custom: false },
  { dutch: 'soep', english: 'soup', category: 'Food & Drink', is_custom: false },
  { dutch: 'salade', english: 'salad', category: 'Food & Drink', is_custom: false },
  { dutch: 'suiker', english: 'sugar', category: 'Food & Drink', is_custom: false },
  { dutch: 'zout', english: 'salt', category: 'Food & Drink', is_custom: false },
  { dutch: 'peper', english: 'pepper', category: 'Food & Drink', is_custom: false },
  { dutch: 'boter', english: 'butter', category: 'Food & Drink', is_custom: false },
  { dutch: 'sap', english: 'juice', category: 'Food & Drink', is_custom: false },
  { dutch: 'ijs', english: 'ice cream', category: 'Food & Drink', is_custom: false },
  { dutch: 'taart', english: 'cake, pie', category: 'Food & Drink', is_custom: false },
  { dutch: 'chocolade', english: 'chocolate', category: 'Food & Drink', is_custom: false },
];

/**
 * Travel vocabulary (30 words)
 */
export const travelWords: NewWord[] = [
  { dutch: 'station', english: 'train station', category: 'Travel', is_custom: false },
  { dutch: 'trein', english: 'train', category: 'Travel', is_custom: false },
  { dutch: 'bus', english: 'bus', category: 'Travel', is_custom: false },
  { dutch: 'vliegtuig', english: 'airplane', category: 'Travel', is_custom: false },
  { dutch: 'luchthaven', english: 'airport', category: 'Travel', is_custom: false },
  { dutch: 'hotel', english: 'hotel', category: 'Travel', is_custom: false },
  { dutch: 'kamer', english: 'room', category: 'Travel', is_custom: false },
  { dutch: 'straat', english: 'street', category: 'Travel', is_custom: false },
  { dutch: 'kaart', english: 'map, ticket', category: 'Travel', is_custom: false },
  { dutch: 'paspoort', english: 'passport', category: 'Travel', is_custom: false },
  { dutch: 'bagage', english: 'luggage', category: 'Travel', is_custom: false },
  { dutch: 'koffer', english: 'suitcase', category: 'Travel', is_custom: false },
  { dutch: 'reis', english: 'trip, journey', category: 'Travel', is_custom: false },
  { dutch: 'vakantie', english: 'vacation', category: 'Travel', is_custom: false },
  { dutch: 'vertrek', english: 'departure', category: 'Travel', is_custom: false },
  { dutch: 'aankomst', english: 'arrival', category: 'Travel', is_custom: false },
  { dutch: 'links', english: 'left', category: 'Travel', is_custom: false },
  { dutch: 'rechts', english: 'right', category: 'Travel', is_custom: false },
  { dutch: 'rechtdoor', english: 'straight ahead', category: 'Travel', is_custom: false },
  { dutch: 'fiets', english: 'bicycle', category: 'Travel', is_custom: false },
  { dutch: 'auto', english: 'car', category: 'Travel', is_custom: false },
  { dutch: 'taxi', english: 'taxi', category: 'Travel', is_custom: false },
  { dutch: 'tram', english: 'tram', category: 'Travel', is_custom: false },
  { dutch: 'metro', english: 'metro, subway', category: 'Travel', is_custom: false },
  { dutch: 'halte', english: 'stop (bus/tram)', category: 'Travel', is_custom: false },
  { dutch: 'kaartje', english: 'ticket', category: 'Travel', is_custom: false },
  { dutch: 'retour', english: 'return (ticket)', category: 'Travel', is_custom: false },
  { dutch: 'enkele reis', english: 'one-way (ticket)', category: 'Travel', is_custom: false },
  { dutch: 'centrum', english: 'city center', category: 'Travel', is_custom: false },
  { dutch: 'museum', english: 'museum', category: 'Travel', is_custom: false },
];

/**
 * Numbers vocabulary (20 words)
 */
export const numbersWords: NewWord[] = [
  { dutch: 'nul', english: 'zero', category: 'Numbers', is_custom: false },
  { dutch: 'een', english: 'one', category: 'Numbers', is_custom: false },
  { dutch: 'twee', english: 'two', category: 'Numbers', is_custom: false },
  { dutch: 'drie', english: 'three', category: 'Numbers', is_custom: false },
  { dutch: 'vier', english: 'four', category: 'Numbers', is_custom: false },
  { dutch: 'vijf', english: 'five', category: 'Numbers', is_custom: false },
  { dutch: 'zes', english: 'six', category: 'Numbers', is_custom: false },
  { dutch: 'zeven', english: 'seven', category: 'Numbers', is_custom: false },
  { dutch: 'acht', english: 'eight', category: 'Numbers', is_custom: false },
  { dutch: 'negen', english: 'nine', category: 'Numbers', is_custom: false },
  { dutch: 'tien', english: 'ten', category: 'Numbers', is_custom: false },
  { dutch: 'elf', english: 'eleven', category: 'Numbers', is_custom: false },
  { dutch: 'twaalf', english: 'twelve', category: 'Numbers', is_custom: false },
  { dutch: 'dertien', english: 'thirteen', category: 'Numbers', is_custom: false },
  { dutch: 'veertien', english: 'fourteen', category: 'Numbers', is_custom: false },
  { dutch: 'vijftien', english: 'fifteen', category: 'Numbers', is_custom: false },
  { dutch: 'twintig', english: 'twenty', category: 'Numbers', is_custom: false },
  { dutch: 'dertig', english: 'thirty', category: 'Numbers', is_custom: false },
  { dutch: 'honderd', english: 'hundred', category: 'Numbers', is_custom: false },
  { dutch: 'duizend', english: 'thousand', category: 'Numbers', is_custom: false },
];

/**
 * Greetings & Phrases vocabulary (20 words)
 */
export const greetingsAndPhrasesWords: NewWord[] = [
  { dutch: 'hallo', english: 'hello', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'dag', english: 'hello, goodbye', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'goedemorgen', english: 'good morning', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'goedemiddag', english: 'good afternoon', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'goedenavond', english: 'good evening', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'goedenacht', english: 'good night', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'tot ziens', english: 'goodbye', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'doei', english: 'bye (informal)', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'ja', english: 'yes', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'nee', english: 'no', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'alstublieft', english: 'please (formal)', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'dank u wel', english: 'thank you (formal)', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'bedankt', english: 'thanks', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'sorry', english: 'sorry', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'pardon', english: 'excuse me', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'hoe gaat het?', english: 'how are you?', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'goed', english: 'good, well', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'prima', english: 'fine, great', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'tot later', english: 'see you later', category: 'Greetings & Phrases', is_custom: false },
  { dutch: 'graag gedaan', english: "you're welcome", category: 'Greetings & Phrases', is_custom: false },
];

/**
 * All seed vocabulary combined
 */
export const allSeedVocabulary: NewWord[] = [
  ...commonWords,
  ...foodAndDrinkWords,
  ...travelWords,
  ...numbersWords,
  ...greetingsAndPhrasesWords,
];
