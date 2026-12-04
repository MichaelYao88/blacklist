import type { Content, LanguageCode } from '../core/types';
import answers from '../data/answers.json';
import validWords from '../data/valid.json';
import hardAnswers from '../data/hard.json';
import nonnativeWords from '../data/nonnative.json';
import simpleExcludedWords from '../data/simple-excluded.json';
import esAnswers from '../data/es/answers.json';
import esValidWords from '../data/es/valid.json';
import esHardAnswers from '../data/es/hard.json';
import esNonnativeWords from '../data/es/nonnative.json';
import esSimpleExcludedWords from '../data/es/simple-excluded.json';
import ptAnswers from '../data/pt/answers.json';
import ptValidWords from '../data/pt/valid.json';
import ptHardAnswers from '../data/pt/hard.json';
import ptNonnativeWords from '../data/pt/nonnative.json';
import ptSimpleExcludedWords from '../data/pt/simple-excluded.json';
import { FRIEND_PHRASES, FRIEND_WORDS } from '../data/friends';
import { ITEMS, ITEM_BY_ID } from './items';
import { SPELLS, SPELL_BY_ID } from './spells';
import { BOSSES, BOSS_BY_ID } from './bosses';
import { CURSES, CURSE_BY_ID } from './curses';
import { FOODS, FOOD_BY_ID } from './foods';
import { HAPPENINGS, HAPPENING_BY_ID } from './happenings';
import { CHARACTERS, CHARACTER_BY_ID } from './characters';

const SHARED = {
  items: ITEMS,
  spells: SPELLS,
  bosses: BOSSES,
  curses: CURSES,
  foods: FOODS,
  happenings: HAPPENINGS,
  characters: CHARACTERS,
  friendWords: FRIEND_WORDS,
  friendPhrases: FRIEND_PHRASES,
};

/**
 * Bilingualism draws Portuguese secrets only from the most common answers so a
 * foreign PT word is not an obscure conjugation-adjacent headword. Normal PT
 * runs still use the full answer list.
 */
const PT_COMMON_COUNT = 1000;
export const PORTUGUESE_COMMON_ANSWERS: readonly string[] = ptAnswers.slice(0, PT_COMMON_COUNT);

function uniqueWords(...lists: readonly (readonly string[])[]): readonly string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const list of lists) {
    for (const word of list) {
      if (seen.has(word)) continue;
      seen.add(word);
      result.push(word);
    }
  }
  return result;
}

const BILINGUAL_VALID = new Set<string>([
  ...(validWords as string[]),
  ...(esValidWords as string[]),
  ...(ptValidWords as string[]),
]);

const bilingualAnswers = {
  en: uniqueWords(answers, esAnswers, PORTUGUESE_COMMON_ANSWERS),
  es: uniqueWords(esAnswers, answers, PORTUGUESE_COMMON_ANSWERS),
  pt: uniqueWords(PORTUGUESE_COMMON_ANSWERS, answers, esAnswers),
} as const;

export const CONTENT: Content = {
  ...SHARED,
  language: 'en',
  answers,
  valid: new Set(validWords as string[]),
  hardAnswers,
  nonnative: nonnativeWords,
  simpleExcluded: new Set(simpleExcludedWords as string[]),
  bilingualAnswers: bilingualAnswers.en,
  bilingualValid: BILINGUAL_VALID,
  portugueseCommonAnswers: PORTUGUESE_COMMON_ANSWERS,
};

export const CONTENT_ES: Content = {
  ...SHARED,
  language: 'es',
  answers: esAnswers,
  valid: new Set(esValidWords as string[]),
  hardAnswers: esHardAnswers,
  nonnative: esNonnativeWords,
  simpleExcluded: new Set(esSimpleExcludedWords as string[]),
  bilingualAnswers: bilingualAnswers.es,
  bilingualValid: BILINGUAL_VALID,
  portugueseCommonAnswers: PORTUGUESE_COMMON_ANSWERS,
};

export const CONTENT_PT: Content = {
  ...SHARED,
  language: 'pt',
  answers: ptAnswers,
  valid: new Set(ptValidWords as string[]),
  hardAnswers: ptHardAnswers,
  nonnative: ptNonnativeWords,
  simpleExcluded: new Set(ptSimpleExcludedWords as string[]),
  bilingualAnswers: bilingualAnswers.pt,
  bilingualValid: BILINGUAL_VALID,
  portugueseCommonAnswers: PORTUGUESE_COMMON_ANSWERS,
};

export const CONTENT_BY_LANGUAGE: Record<LanguageCode, Content> = {
  en: CONTENT,
  es: CONTENT_ES,
  pt: CONTENT_PT,
};

export {
  ITEMS,
  ITEM_BY_ID,
  SPELLS,
  SPELL_BY_ID,
  BOSSES,
  BOSS_BY_ID,
  CURSES,
  CURSE_BY_ID,
  FOODS,
  FOOD_BY_ID,
  HAPPENINGS,
  HAPPENING_BY_ID,
  CHARACTERS,
  CHARACTER_BY_ID,
};
