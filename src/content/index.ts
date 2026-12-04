import { SUPPORTED_LANGUAGES, type Content, type LanguageCode } from '../core/types';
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
import nlAnswers from '../data/nl/answers.json';
import nlValidWords from '../data/nl/valid.json';
import nlHardAnswers from '../data/nl/hard.json';
import nlNonnativeWords from '../data/nl/nonnative.json';
import nlSimpleExcludedWords from '../data/nl/simple-excluded.json';
import deAnswers from '../data/de/answers.json';
import deValidWords from '../data/de/valid.json';
import deHardAnswers from '../data/de/hard.json';
import deNonnativeWords from '../data/de/nonnative.json';
import deSimpleExcludedWords from '../data/de/simple-excluded.json';
import frAnswers from '../data/fr/answers.json';
import frValidWords from '../data/fr/valid.json';
import frHardAnswers from '../data/fr/hard.json';
import frNonnativeWords from '../data/fr/nonnative.json';
import frSimpleExcludedWords from '../data/fr/simple-excluded.json';
import itAnswers from '../data/it/answers.json';
import itValidWords from '../data/it/valid.json';
import itHardAnswers from '../data/it/hard.json';
import itNonnativeWords from '../data/it/nonnative.json';
import itSimpleExcludedWords from '../data/it/simple-excluded.json';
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
 * Non-English partners contribute their most common answers so a foreign secret
 * is not an obscure conjugation-adjacent headword. Normal runs still use that
 * language's full answer list.
 */
export const COMMON_PARTNER_COUNT = 1000;
export const PORTUGUESE_COMMON_ANSWERS: readonly string[] = ptAnswers.slice(0, COMMON_PARTNER_COUNT);
export const DUTCH_COMMON_ANSWERS: readonly string[] = nlAnswers.slice(0, COMMON_PARTNER_COUNT);
export const NL_COMMON_ANSWERS: readonly string[] = DUTCH_COMMON_ANSWERS;
export const GERMAN_COMMON_ANSWERS: readonly string[] = deAnswers.slice(0, COMMON_PARTNER_COUNT);
export const FRENCH_COMMON_ANSWERS: readonly string[] = frAnswers.slice(0, COMMON_PARTNER_COUNT);
export const ITALIAN_COMMON_ANSWERS: readonly string[] = itAnswers.slice(0, COMMON_PARTNER_COUNT);

/**
 * English partners keep the full English answer list: the shipped English pack
 * is alphabetical, not frequency-ranked, so slicing off a top 1,000 would be
 * arbitrary.
 */
const PARTNER_ANSWERS: Record<LanguageCode, readonly string[]> = {
  en: answers,
  es: esAnswers,
  pt: PORTUGUESE_COMMON_ANSWERS,
  nl: DUTCH_COMMON_ANSWERS,
  de: GERMAN_COMMON_ANSWERS,
  fr: FRENCH_COMMON_ANSWERS,
  it: ITALIAN_COMMON_ANSWERS,
};

const PARTNER_VALID: Record<LanguageCode, ReadonlySet<string>> = {
  en: new Set(validWords as string[]),
  es: new Set(esValidWords as string[]),
  pt: new Set(ptValidWords as string[]),
  nl: new Set(nlValidWords as string[]),
  de: new Set(deValidWords as string[]),
  fr: new Set(frValidWords as string[]),
  it: new Set(itValidWords as string[]),
};

const SHARED_PARTNERS = {
  languages: SUPPORTED_LANGUAGES,
  partnerAnswers: PARTNER_ANSWERS,
  partnerValid: PARTNER_VALID,
};

export const CONTENT: Content = {
  ...SHARED,
  ...SHARED_PARTNERS,
  language: 'en',
  answers,
  valid: new Set(validWords as string[]),
  hardAnswers,
  nonnative: nonnativeWords,
  simpleExcluded: new Set(simpleExcludedWords as string[]),
};

export const CONTENT_ES: Content = {
  ...SHARED,
  ...SHARED_PARTNERS,
  language: 'es',
  answers: esAnswers,
  valid: new Set(esValidWords as string[]),
  hardAnswers: esHardAnswers,
  nonnative: esNonnativeWords,
  simpleExcluded: new Set(esSimpleExcludedWords as string[]),
};

export const CONTENT_PT: Content = {
  ...SHARED,
  ...SHARED_PARTNERS,
  language: 'pt',
  answers: ptAnswers,
  valid: new Set(ptValidWords as string[]),
  hardAnswers: ptHardAnswers,
  nonnative: ptNonnativeWords,
  simpleExcluded: new Set(ptSimpleExcludedWords as string[]),
};

export const CONTENT_NL: Content = {
  ...SHARED,
  ...SHARED_PARTNERS,
  language: 'nl',
  answers: nlAnswers,
  valid: new Set(nlValidWords as string[]),
  hardAnswers: nlHardAnswers,
  nonnative: nlNonnativeWords,
  simpleExcluded: new Set(nlSimpleExcludedWords as string[]),
};

export const CONTENT_DE: Content = {
  ...SHARED,
  ...SHARED_PARTNERS,
  language: 'de',
  answers: deAnswers,
  valid: new Set(deValidWords as string[]),
  hardAnswers: deHardAnswers,
  nonnative: deNonnativeWords,
  simpleExcluded: new Set(deSimpleExcludedWords as string[]),
};

export const CONTENT_FR: Content = {
  ...SHARED,
  ...SHARED_PARTNERS,
  language: 'fr',
  answers: frAnswers,
  valid: new Set(frValidWords as string[]),
  hardAnswers: frHardAnswers,
  nonnative: frNonnativeWords,
  simpleExcluded: new Set(frSimpleExcludedWords as string[]),
};

export const CONTENT_IT: Content = {
  ...SHARED,
  ...SHARED_PARTNERS,
  language: 'it',
  answers: itAnswers,
  valid: new Set(itValidWords as string[]),
  hardAnswers: itHardAnswers,
  nonnative: itNonnativeWords,
  simpleExcluded: new Set(itSimpleExcludedWords as string[]),
};

export const CONTENT_BY_LANGUAGE: Record<LanguageCode, Content> = {
  en: CONTENT,
  es: CONTENT_ES,
  pt: CONTENT_PT,
  nl: CONTENT_NL,
  de: CONTENT_DE,
  fr: CONTENT_FR,
  it: CONTENT_IT,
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
