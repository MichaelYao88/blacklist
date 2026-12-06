import { SUPPORTED_LANGUAGES, type Content, type LanguageCode } from '../core/types';
import answers from '../data/answers.json';
import validWords from '../data/valid.json';
import hardAnswers from '../data/hard.json';
import nonnativeWords from '../data/nonnative.json';
import simpleExcludedWords from '../data/simple-excluded.json';
import answers6 from '../data/answers6.json';
import validWords6 from '../data/valid6.json';
import hardAnswers6 from '../data/hard6.json';
import nonnativeWords6 from '../data/nonnative6.json';
import simpleExcludedWords6 from '../data/simple-excluded6.json';
import esAnswers from '../data/es/answers.json';
import esValidWords from '../data/es/valid.json';
import esHardAnswers from '../data/es/hard.json';
import esNonnativeWords from '../data/es/nonnative.json';
import esSimpleExcludedWords from '../data/es/simple-excluded.json';
import esAnswers6 from '../data/es/answers6.json';
import esValidWords6 from '../data/es/valid6.json';
import esHardAnswers6 from '../data/es/hard6.json';
import esNonnativeWords6 from '../data/es/nonnative6.json';
import esSimpleExcludedWords6 from '../data/es/simple-excluded6.json';
import ptAnswers from '../data/pt/answers.json';
import ptValidWords from '../data/pt/valid.json';
import ptHardAnswers from '../data/pt/hard.json';
import ptNonnativeWords from '../data/pt/nonnative.json';
import ptSimpleExcludedWords from '../data/pt/simple-excluded.json';
import ptAnswers6 from '../data/pt/answers6.json';
import ptValidWords6 from '../data/pt/valid6.json';
import ptHardAnswers6 from '../data/pt/hard6.json';
import ptNonnativeWords6 from '../data/pt/nonnative6.json';
import ptSimpleExcludedWords6 from '../data/pt/simple-excluded6.json';
import nlAnswers from '../data/nl/answers.json';
import nlValidWords from '../data/nl/valid.json';
import nlHardAnswers from '../data/nl/hard.json';
import nlNonnativeWords from '../data/nl/nonnative.json';
import nlSimpleExcludedWords from '../data/nl/simple-excluded.json';
import nlAnswers6 from '../data/nl/answers6.json';
import nlValidWords6 from '../data/nl/valid6.json';
import nlHardAnswers6 from '../data/nl/hard6.json';
import nlNonnativeWords6 from '../data/nl/nonnative6.json';
import nlSimpleExcludedWords6 from '../data/nl/simple-excluded6.json';
import deAnswers from '../data/de/answers.json';
import deValidWords from '../data/de/valid.json';
import deHardAnswers from '../data/de/hard.json';
import deNonnativeWords from '../data/de/nonnative.json';
import deSimpleExcludedWords from '../data/de/simple-excluded.json';
import deAnswers6 from '../data/de/answers6.json';
import deValidWords6 from '../data/de/valid6.json';
import deHardAnswers6 from '../data/de/hard6.json';
import deNonnativeWords6 from '../data/de/nonnative6.json';
import deSimpleExcludedWords6 from '../data/de/simple-excluded6.json';
import frAnswers from '../data/fr/answers.json';
import frValidWords from '../data/fr/valid.json';
import frHardAnswers from '../data/fr/hard.json';
import frNonnativeWords from '../data/fr/nonnative.json';
import frSimpleExcludedWords from '../data/fr/simple-excluded.json';
import frAnswers6 from '../data/fr/answers6.json';
import frValidWords6 from '../data/fr/valid6.json';
import frHardAnswers6 from '../data/fr/hard6.json';
import frNonnativeWords6 from '../data/fr/nonnative6.json';
import frSimpleExcludedWords6 from '../data/fr/simple-excluded6.json';
import itAnswers from '../data/it/answers.json';
import itValidWords from '../data/it/valid.json';
import itHardAnswers from '../data/it/hard.json';
import itNonnativeWords from '../data/it/nonnative.json';
import itSimpleExcludedWords from '../data/it/simple-excluded.json';
import itAnswers6 from '../data/it/answers6.json';
import itValidWords6 from '../data/it/valid6.json';
import itHardAnswers6 from '../data/it/hard6.json';
import itNonnativeWords6 from '../data/it/nonnative6.json';
import itSimpleExcludedWords6 from '../data/it/simple-excluded6.json';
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

const PARTNER_ANSWERS6: Record<LanguageCode, readonly string[]> = {
  en: answers6,
  es: esAnswers6,
  pt: ptAnswers6.slice(0, COMMON_PARTNER_COUNT),
  nl: nlAnswers6.slice(0, COMMON_PARTNER_COUNT),
  de: deAnswers6.slice(0, COMMON_PARTNER_COUNT),
  fr: frAnswers6.slice(0, COMMON_PARTNER_COUNT),
  it: itAnswers6.slice(0, COMMON_PARTNER_COUNT),
};

const PARTNER_VALID6: Record<LanguageCode, ReadonlySet<string>> = {
  en: new Set(validWords6 as string[]),
  es: new Set(esValidWords6 as string[]),
  pt: new Set(ptValidWords6 as string[]),
  nl: new Set(nlValidWords6 as string[]),
  de: new Set(deValidWords6 as string[]),
  fr: new Set(frValidWords6 as string[]),
  it: new Set(itValidWords6 as string[]),
};

const SHARED_PARTNERS = {
  languages: SUPPORTED_LANGUAGES,
  partnerAnswers: PARTNER_ANSWERS,
  partnerValid: PARTNER_VALID,
  partnerAnswers6: PARTNER_ANSWERS6,
  partnerValid6: PARTNER_VALID6,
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
  answers6,
  valid6: new Set(validWords6 as string[]),
  hardAnswers6,
  nonnative6: nonnativeWords6,
  simpleExcluded6: new Set(simpleExcludedWords6 as string[]),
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
  answers6: esAnswers6,
  valid6: new Set(esValidWords6 as string[]),
  hardAnswers6: esHardAnswers6,
  nonnative6: esNonnativeWords6,
  simpleExcluded6: new Set(esSimpleExcludedWords6 as string[]),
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
  answers6: ptAnswers6,
  valid6: new Set(ptValidWords6 as string[]),
  hardAnswers6: ptHardAnswers6,
  nonnative6: ptNonnativeWords6,
  simpleExcluded6: new Set(ptSimpleExcludedWords6 as string[]),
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
  answers6: nlAnswers6,
  valid6: new Set(nlValidWords6 as string[]),
  hardAnswers6: nlHardAnswers6,
  nonnative6: nlNonnativeWords6,
  simpleExcluded6: new Set(nlSimpleExcludedWords6 as string[]),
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
  answers6: deAnswers6,
  valid6: new Set(deValidWords6 as string[]),
  hardAnswers6: deHardAnswers6,
  nonnative6: deNonnativeWords6,
  simpleExcluded6: new Set(deSimpleExcludedWords6 as string[]),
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
  answers6: frAnswers6,
  valid6: new Set(frValidWords6 as string[]),
  hardAnswers6: frHardAnswers6,
  nonnative6: frNonnativeWords6,
  simpleExcluded6: new Set(frSimpleExcludedWords6 as string[]),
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
  answers6: itAnswers6,
  valid6: new Set(itValidWords6 as string[]),
  hardAnswers6: itHardAnswers6,
  nonnative6: itNonnativeWords6,
  simpleExcluded6: new Set(itSimpleExcludedWords6 as string[]),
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
