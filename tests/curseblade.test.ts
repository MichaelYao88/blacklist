import { describe, expect, it } from 'vitest';
import { CONTENT, ITEM_BY_ID } from '../src/content';
import { chooseCursebladeWord } from '../src/core/curseblade';
import { distanceFromAnswer } from '../src/core/parrot';
import { scoreGuess } from '../src/core/score';
import { game, type RunState, type StepResult } from '../src/game';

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

function farthestUniqueClues(answer: string, excluded: ReadonlySet<string>): string[] {
  let clues = CONTENT.answers.filter(
    (word) => word !== answer && !excluded.has(word) && onlyMatches(answer, word),
  );
  if (clues.length === 0) {
    clues = [...CONTENT.valid].filter(
      (word) => word !== answer && !excluded.has(word) && onlyMatches(answer, word),
    );
  }
  let bestShared = Number.POSITIVE_INFINITY;
  let bestGreens = Number.POSITIVE_INFINITY;
  let best: string[] = [];
  for (const word of clues) {
    const { shared, greens } = distanceFromAnswer(word, answer);
    if (shared < bestShared || (shared === bestShared && greens < bestGreens)) {
      bestShared = shared;
      bestGreens = greens;
      best = [word];
    } else if (shared === bestShared && greens === bestGreens) {
      best.push(word);
    }
  }
  return best;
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

  it('takes any unique clue on the first ever play instead of the farthest', () => {
    const answers = ['crane', 'slate', 'brick', 'plumb', 'trace'];
    const chosen = chooseCursebladeWord({
      answers,
      valid: new Set(answers),
      answer: 'crane',
      excluded: new Set(),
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
      pick: (items) => items[0],
      firstEver: false,
    });
    expect(chosen).toBe('brick');
  });

  it('falls back to the lowest score above one on a first-ever play with no unique clue', () => {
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
    expect(chosen).toBe('slate');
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
    expect(farthestUniqueClues(round.answer, new Set(second.state.blacklist))).toContain(guess.word);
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
    expect(farthestUniqueClues(round.answer, new Set(state.blacklist))).toContain(guess.word);
  });
});
