import { describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { chooseCursebladeWord } from '../src/core/curseblade';
import { scoreGuess } from '../src/core/score';
import { game } from '../src/game';

describe('Curseblade', () => {
  it('chooses the farthest one-word clue', () => {
    const answers = ['crane', 'slate', 'brick', 'plumb', 'trace'];
    const chosen = chooseCursebladeWord({
      answers,
      valid: new Set(answers),
      answer: 'crane',
      excluded: new Set(),
      pick: (items) => items[0],
    });
    expect(chosen).toBe('brick');
  });

  it('falls back to the lowest score above one when no one-word clue exists', () => {
    // Duplicate answers make every legal guess's feedback match more than one
    // candidate, forcing the fallback path.
    const answers = ['crane', 'crane', 'slate'];
    const chosen = chooseCursebladeWord({
      answers,
      valid: new Set(['crane', 'slate']),
      answer: 'crane',
      excluded: new Set(),
      pick: (items) => items[0],
    });
    expect(chosen).toBe('slate');
  });

  it('autoguesses a unique clue at the start of the Shotcaller round', () => {
    const { state } = game.newRun({ seed: 'shotcaller-curseblade', character: 'shotcaller' });
    const round = state.round;
    if (!round) throw new Error('expected round');
    const guess = round.guesses[0];
    expect(guess?.by).toBe('friend');
    expect(guess?.word).not.toBe(round.answer);

    const target = scoreGuess(round.answer, guess.word);
    const matches = CONTENT.answers.filter((candidate) => {
      const truth = scoreGuess(candidate, guess.word);
      return truth.every((tile, index) => tile === target[index]);
    });
    expect(matches).toEqual([round.answer]);
  });
});
