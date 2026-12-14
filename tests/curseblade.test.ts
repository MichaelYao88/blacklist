import { describe, expect, it } from 'vitest';
import { CONTENT, ITEM_BY_ID } from '../src/content';
import { chooseCursebladeWord } from '../src/core/curseblade';
import { distanceFromAnswer } from '../src/core/parrot';
import { scoreGuess } from '../src/core/score';
import { createCore, game, type RunState, type StepResult } from '../src/game';

function nextRound(state: RunState): StepResult {
  const index = state.nodeIndex;
  state.nodes[index + 1] = { kind: 'round', level: state.level + 1 };
  state.phase = 'shop';
  state.shop = {
    offers: [],
    rerollCost: 2,
    rerolls: 0,
    purchases: 0,
    visit: 1,
    foodOffers: 0,
    foodsBought: 0,
  };
  return game.step(state, { type: 'continue' });
}

function onlyMatches(answer: string, guess: string): boolean {
  const target = scoreGuess(answer, guess);
  let matches = 0;
  for (const candidate of CONTENT.answers) {
    const truth = scoreGuess(candidate, guess);
    if (truth.every((tile, index) => tile === target[index])) matches++;
    if (matches > 1) return false;
  }
  return matches === 1;
}

function uniqueClues(answer: string, excluded: ReadonlySet<string>): string[] {
  let clues = CONTENT.answers.filter(
    (word) => word !== answer && !excluded.has(word) && onlyMatches(answer, word),
  );
  if (clues.length === 0) {
    clues = [...CONTENT.valid].filter(
      (word) => word !== answer && !excluded.has(word) && onlyMatches(answer, word),
    );
  }
  return clues;
}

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

  it('takes any unique clue on the first ever play instead of the farthest', () => {
    const answers = ['crane', 'slate', 'brick', 'plumb', 'trace'];
    const chosen = chooseCursebladeWord({
      answers,
      valid: new Set(answers),
      answer: 'crane',
      excluded: new Set(),
      order: (items) => Array.from(items),
      pick: (items) => items[0],
      firstEver: true,
    });
    expect(chosen).toBe('slate');
    expect(chosen).not.toBe('brick');
    if (!chosen) throw new Error('expected a clue');

    const target = scoreGuess('crane', chosen);
    const matches = answers.filter((candidate) => {
      const truth = scoreGuess(candidate, chosen);
      return truth.every((tile, index) => tile === target[index]);
    });
    expect(matches).toEqual(['crane']);
  });

  it('still chooses the farthest one-word clue on later plays', () => {
    const answers = ['crane', 'slate', 'brick', 'plumb', 'trace'];
    const chosen = chooseCursebladeWord({
      answers,
      valid: new Set(answers),
      answer: 'crane',
      excluded: new Set(),
      order: (items) => Array.from(items),
      pick: (items) => items[0],
      firstEver: false,
    });
    expect(chosen).toBe('brick');
  });

  it('does not guess on a first-ever play with no unique clue', () => {
    // Duplicate answers make every legal guess's feedback match more than one
    // candidate, forcing the fallback path.
    const answers = ['crane', 'crane', 'slate'];
    const chosen = chooseCursebladeWord({
      answers,
      valid: new Set(['crane', 'slate']),
      answer: 'crane',
      excluded: new Set(),
      pick: (items) => items[0],
      firstEver: true,
    });
    expect(chosen).toBeNull();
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

  it('remembers the first-ever play across rounds in the same run', () => {
    const first = game.newRun({ seed: 'shotcaller-first-ever', character: 'shotcaller' });
    expect(first.events.some((event) => event.type === 'cursebladeFirstPlayed')).toBe(true);
    expect(first.state.cursebladePlayed).toBe(true);

    const second = nextRound(first.state);
    expect(second.events.some((event) => event.type === 'cursebladeFirstPlayed')).toBe(false);
    expect(second.state.cursebladePlayed).toBe(true);

    const round = second.state.round;
    if (!round) throw new Error('expected second round');
    const guess = round.guesses[0];
    expect(guess?.by).toBe('friend');
    expect(uniqueClues(round.answer, new Set(second.state.blacklist))).toContain(guess.word);
  });

  it('uses the farthest clue when the player has already played Curseblade', () => {
    const { state, events } = game.newRun({
      seed: 'shotcaller-first-ever',
      character: 'shotcaller',
      cursebladePlayed: true,
    });
    expect(events.some((event) => event.type === 'cursebladeFirstPlayed')).toBe(false);
    expect(state.cursebladePlayed).toBe(true);

    const round = state.round;
    if (!round) throw new Error('expected round');
    const guess = round.guesses[0];
    expect(guess?.by).toBe('friend');
    expect(uniqueClues(round.answer, new Set(state.blacklist))).toContain(guess.word);
  });
});
