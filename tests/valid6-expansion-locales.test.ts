import { describe, expect, it } from 'vitest';
import { CONTENT_BY_LANGUAGE, CORES } from '../src/game';
import type { LanguageCode } from '../src/core/types';

type Locale = Exclude<LanguageCode, 'en'>;

// giocato, parlato, mangiato (Italian), gemacht (German) and gelopen, gemaakt
// (Dutch) are seven or eight letters, so a 6-letter round rejects them for
// length before the dictionary is checked. The tests use six-letter forms of
// common verbs that the old frequency-slice lists rejected instead.
const CASES: Record<Locale, string[]> = {
  it: ['giocai', 'giocar', 'dormii', 'dormir', 'cantai'],
  de: ['badete', 'eilten', 'kennte', 'hiesst', 'verbog'],
  nl: ['aardde', 'bromde', 'galmde'],
  es: ['comise', 'jugase'],
  pt: ['faleis', 'comeis', 'jogais', 'comais'],
  fr: ['mangea', 'parlai', 'parlas', 'jouira'],
};

const SCREENED: Record<Locale, string[]> = {
  es: ['cagaba', 'chinga', 'jodais', 'puneta'],
  pt: ['cagais', 'peidai', 'putega'],
  nl: ['naziet', 'geneuk', 'sletig'],
  de: ['kanake', 'ficket', 'judeln', 'negers'],
  fr: ['nazies', 'baisai', 'niquai'],
  it: ['inculo', 'merdai', 'troiai'],
};

function play(language: Locale, word: string) {
  const { state } = CORES[language].newRun({
    seed: `valid6-locale-${language}-${word}`,
    sixMode: true,
  });
  return CORES[language].step(state, { type: 'guess', word });
}

describe('non-English six-letter accepted guesses', () => {
  for (const language of Object.keys(CASES) as Locale[]) {
    it(`accepts the expanded ${language} dictionary forms`, () => {
      const content = CONTENT_BY_LANGUAGE[language];
      for (const word of CASES[language]) {
        expect(word, `${word} should be six letters`).toMatch(/^[a-z]{6}$/);
        expect(content.valid6.has(word), `${word} should be in ${language} valid6`).toBe(true);

        const result = play(language, word);
        expect(
          result.events.some((event) => event.type === 'guessScored' && event.word === word),
          `${word} should be scored in ${language}`,
        ).toBe(true);
        expect(
          result.events.some((event) => (
            event.type === 'guessRejected' && event.word === word && event.reason === 'notAWord'
          )),
          `${word} should not be rejected as notAWord in ${language}`,
        ).toBe(false);
      }
    });

    it(`keeps the ${language} answer pool unchanged and inside valid6`, () => {
      const content = CONTENT_BY_LANGUAGE[language];
      expect(content.answers6).toHaveLength(2304);
      for (const word of content.answers6) {
        expect(content.valid6.has(word), `${language} answer ${word} should stay valid`).toBe(true);
      }
    });

    it(`screens six-letter slurs and profanity from the ${language} additions`, () => {
      const content = CONTENT_BY_LANGUAGE[language];
      for (const word of SCREENED[language]) {
        expect(content.valid6.has(word), `${word} should be screened from ${language}`).toBe(false);
      }
    });
  }
});
