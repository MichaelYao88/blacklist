import { describe, expect, it } from 'vitest';
import { CONTENT, ITEM_BY_ID } from '../src/content';
import { chooseCursebladeWord } from '../src/core/curseblade';
import { scoreGuess } from '../src/core/score';
import { createCore, game } from '../src/game';

describe('Curseblade', () => {
  it('starts the damage multiplier three guesses earlier', () => {
    const def = ITEM_BY_ID.get('curseblade');
    expect(def?.damageRampEarly).toBe(3);
    expect(def?.description).toContain('3 guesses earlier');

    const { state } = game.newRun({ seed: 'curseblade-ramp', character: 'shotcaller' });
    const phase = game.view(state).phase;
    if (phase.kind !== 'round') throw new Error('expected round');
    expect(phase.board.damageRampEarly).toBe(3);
  });

  it('stops at the first one-word clue worth 2 points or less', () => {
    const answers = ['crane', 'slate', 'brick', 'plumb'];
    const chosen = chooseCursebladeWord({
      answers,
      order: (items) => Array.from(items),
      valid: new Set(answers),
      answer: 'crane',
      excluded: new Set(),
      pick: (items) => items[0],
    });
    expect(chosen).toBe('plumb');
  });

  it('relaxes to a 3-point clue when no 2-point clue exists', () => {
    const answers = ['crane', 'slate', 'brick', 'plumb', 'trace'];
    const chosen = chooseCursebladeWord({
      answers,
      order: (items) => Array.from(items),
      valid: new Set(answers),
      answer: 'crane',
      excluded: new Set(),
      pick: (items) => items[0],
    });
    expect(chosen).toBe('brick');
  });

  it('relaxes to a 4-point clue when no 3-point clue exists', () => {
    const answers = ['crane', 'slate', 'plumb', 'trace'];
    const chosen = chooseCursebladeWord({
      answers,
      order: (items) => Array.from(items),
      valid: new Set(answers),
      answer: 'crane',
      excluded: new Set(),
      pick: (items) => items[0],
    });
    expect(chosen).toBe('slate');
  });

  it('does not guess when no unique one-word clue exists', () => {
    // Duplicate answers make every legal guess's feedback match more than one
    // candidate. The blade should stay still rather than give a bad clue.
    const answers = ['crane', 'crane', 'slate'];
    const chosen = chooseCursebladeWord({
      answers,
      order: (items) => Array.from(items),
      valid: new Set(['crane', 'slate']),
      answer: 'crane',
      excluded: new Set(),
      pick: (items) => items[0],
    });
    expect(chosen).toBeNull();
  });

  it('does not use a clue that leaves other answers, such as STANK for ABBOT', () => {
    const chosen = chooseCursebladeWord({
      answers: CONTENT.answers,
      valid: new Set(CONTENT.answers),
      answer: 'abbot',
      excluded: new Set(),
      pick: (items) => items[0],
    });
    expect(chosen).not.toBe('stank');
    if (chosen) {
      const target = scoreGuess('abbot', chosen);
      const matches = CONTENT.answers.filter((word) => {
        const truth = scoreGuess(word, chosen);
        return truth.every((tile, index) => tile === target[index]);
      });
      expect(matches).toEqual(['abbot']);
    }
  });

  it('rerolls to a word with a unique clue across many rounds', () => {
    let seen = 0;
    for (let index = 0; index < 40; index++) {
      const { state } = game.newRun({
        seed: `curseblade-reroll-${index}`,
        character: 'shotcaller',
      });
      const round = state.round;
      if (!round) continue;
      const guess = round.guesses[0];
      if (!guess) continue;
      seen++;
      const target = scoreGuess(round.answer, guess.word);
      const matches = CONTENT.answers.filter((word) => {
        const truth = scoreGuess(word, guess.word);
        return truth.every((tile, i) => tile === target[i]);
      });
      expect(matches, `${index}: ${guess.word}`).toEqual([round.answer]);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('autoguesses a unique clue at the start of The Curseblade round', () => {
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

  it('never autoguesses from the valid-only dictionary', () => {
    const core = createCore({
      ...CONTENT,
      answers: ['crane'],
      valid: new Set(['crane', 'slate']),
    });
    const run = core.newRun({ seed: 'curseblade-valid-only', character: 'shotcaller' });
    expect(run.state.round?.answer).toBe('crane');
    expect(run.state.round?.guesses).toHaveLength(0);
  });
});
