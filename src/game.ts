import {
  CONTENT,
  CONTENT_BY_LANGUAGE,
  CONTENT_DE,
  CONTENT_ES,
  CONTENT_FR,
  CONTENT_NL,
  CONTENT_PT,
} from './content';
import { createCore } from './core/engine';
import type { LanguageCode } from './core/types';

/** The playable game. A React or Unity client can consume the same instance. */
export const game = createCore(CONTENT);
export const gameEs = createCore(CONTENT_ES);
export const gamePt = createCore(CONTENT_PT);
export const gameNl = createCore(CONTENT_NL);
export const gameDe = createCore(CONTENT_DE);
export const gameFr = createCore(CONTENT_FR);

export const CORES: Record<LanguageCode, ReturnType<typeof createCore>> = {
  en: game,
  es: gameEs,
  pt: gamePt,
  nl: gameNl,
  de: gameDe,
  fr: gameFr,
};

export {
  createCore,
  CONTENT,
  CONTENT_ES,
  CONTENT_PT,
  CONTENT_NL,
  CONTENT_DE,
  CONTENT_FR,
  CONTENT_BY_LANGUAGE,
};
export * from './core/types';
export { CoreHost, MemoryStore } from './core/host';
export type { SaveStore, CoreHostOptions } from './core/host';
