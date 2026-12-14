import { describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { game } from '../src/game';

const ADDED_INFLECTIONS = [
  'parsed', 'tinier', 'parses', 'parser',
  'boomed', 'braked', 'bulged', 'evened', 'heaved', 'limped',
  'nudged', 'nudges', 'petted', 'pities', 'railed', 'ramped',
  'reused', 'rioted', 'sobbed', 'soured', 'sulked', 'surged',
  'tugged', 'veined', 'voided', 'wagged', 'warded', 'warred',
  'weaved', 'welled', 'wetted', 'whined', 'winced', 'yapped',
];

const SCREENED = `
  bohunk chinky cholos dagoes darkey dicked dildoe fagots gypped gypper honkey
  honkie jewing kaffir lezzie lezzes limeys pommie rapers sambos sheeny slants
  spicks squaws tittie whored
`.trim().split(/\s+/);

function play(word: string) {
  const { state } = game.newRun({ seed: `valid6-expansion-${word}`, sixMode: true });
  return game.step(state, { type: 'guess', word });
}

describe('English six-letter accepted guesses', () => {
  it('accepts ENABLE inflections that the frequency slice missed', () => {
    for (const word of ADDED_INFLECTIONS) {
      expect(CONTENT.valid6.has(word), `${word} should be in valid6`).toBe(true);
      expect(CONTENT.answers6, `${word} must not enter answers6`).not.toContain(word);

      const result = play(word);
      expect(
        result.events.some((event) => event.type === 'guessScored' && event.word === word),
        `${word} should be scored`,
      ).toBe(true);
      expect(
        result.events.some((event) => (
          event.type === 'guessRejected' && event.word === word && event.reason === 'notAWord'
        )),
        `${word} should not be rejected as notAWord`,
      ).toBe(false);
    }
  });

  it('keeps guesses that were already accepted', () => {
    for (const word of ['played', 'walked', 'jumped', 'talked']) {
      expect(CONTENT.valid6.has(word)).toBe(true);
      const result = play(word);
      expect(result.events.some((event) => event.type === 'guessScored' && event.word === word)).toBe(true);
      expect(result.events.some((event) => (
        event.type === 'guessRejected' && event.word === word && event.reason === 'notAWord'
      ))).toBe(false);
    }
  });

  it('leaves the answer pool unchanged and inside the valid list', () => {
    expect(CONTENT.answers6).toHaveLength(2304);
    for (const word of CONTENT.answers6) {
      expect(CONTENT.valid6.has(word), `${word} should still be a valid guess`).toBe(true);
    }
  });

  it('screens slurs and offensive words from the additions', () => {
    for (const word of SCREENED) {
      expect(CONTENT.valid6.has(word), `${word} should be screened`).toBe(false);
    }
  });
});
