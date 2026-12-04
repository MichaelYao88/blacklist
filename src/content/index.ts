import type { Content } from '../core/types';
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

export const CONTENT: Content = {
  ...SHARED,
  language: 'en',
  answers,
  valid: new Set(validWords as string[]),
  hardAnswers,
  nonnative: nonnativeWords,
  simpleExcluded: new Set(simpleExcludedWords as string[]),
};

export const CONTENT_ES: Content = {
  ...SHARED,
  language: 'es',
  answers: esAnswers,
  valid: new Set(esValidWords as string[]),
  hardAnswers: esHardAnswers,
  nonnative: esNonnativeWords,
  simpleExcluded: new Set(esSimpleExcludedWords as string[]),
};

export const CONTENT_BY_LANGUAGE: Record<'en' | 'es', Content> = {
  en: CONTENT,
  es: CONTENT_ES,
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
