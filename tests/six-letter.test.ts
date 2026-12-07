import { describe, expect, it } from 'vitest';
import { CONTENT, CURSE_BY_ID } from '../src/content';
import { possibleWords } from '../src/core/parrot';
import { scoreGuess } from '../src/core/score';
import { reasonText } from '../src/ui/format';
import type { RunState, ShopState, StepResult } from '../src/game';
import { game } from '../src/game';

function shopState(): ShopState {
  return {
    offers: [],
    rerollCost: 2,
    rerolls: 0,
    purchases: 0,
    visit: 0,
    foodOffers: 0,
    foodsBought: 0,
  };
}

function nextRound(state: RunState): StepResult {
  const index = state.nodeIndex;
  state.nodes[index + 1] = { kind: 'round', level: state.level + 1 };
  state.phase = 'shop';
  state.shop = shopState();
  return game.step(state, { type: 'continue' });
}

function enterMiniboss(state: RunState): StepResult {
  const bossIndex = state.nodes.findIndex((node) => node.kind === 'boss' && node.boss === 'miniboss');
  state.nodeIndex = bossIndex - 1;
  state.phase = 'shop';
  state.shop = shopState();
  let result = game.step(state, { type: 'continue' });
  result = game.step(result.state, { type: 'continue' });
  const curse = result.state.curse;
  if (curse) {
    result = game.step(result.state, { type: 'chooseCurse', curseId: curse.options[0] });
  }
  return result;
}

describe('6-MODE', () => {
  it('starts every new run with six-letter answers, journals and board tiles', () => {
    for (let index = 0; index < 25; index++) {
      const { state } = game.newRun({ seed: `six-mode-${index}`, sixMode: true });
      const round = state.round;
      if (!round) throw new Error('expected a round');
      expect(round.wordLength).toBe(6);
      expect(round.answer).toHaveLength(6);
      expect(CONTENT.answers6).toContain(round.answer);
      expect(CONTENT.answers).not.toContain(round.answer);
      expect(round.journal[0].word).toBe('adieus');
      expect(round.journal.every((row) => row.tiles.length === 6)).toBe(true);

      const view = game.view(state);
      expect(view.wordLength).toBe(6);
      if (view.phase.kind !== 'round') throw new Error('expected a round view');
      expect(view.phase.board.wordLength).toBe(6);
      expect(view.phase.board.guesses.every((guess) => guess.word.length === 6)).toBe(true);
    }
  });

  it('accepts six-letter dictionary words and rejects five-letter guesses', () => {
    const { state } = game.newRun({ seed: 'six-mode-validation', sixMode: true });
    const answer = state.round!.answer;

    const short = game.step(state, { type: 'guess', word: 'adieu' });
    expect(short.events.some((event) => (
      event.type === 'guessRejected' && event.reason === 'wrongLength'
    ))).toBe(true);

    const guess = [...CONTENT.valid6].find((word) => word !== answer);
    if (!guess) throw new Error('no six-letter valid guess');
    const accepted = game.step(state, { type: 'guess', word: guess });
    expect(accepted.events.some((event) => event.type === 'guessScored')).toBe(true);
    expect(accepted.events.some((event) => (
      event.type === 'guessRejected' && event.reason === 'notAWord'
    ))).toBe(false);
  });

  it('localizes the six-letter length rejection', () => {
    expect(reasonText('wrongLength', 'en', 6)).toBe('Guesses must be six letters.');
    expect(reasonText('wrongLength', 'fr', 6)).toBe('Les mots doivent avoir six lettres.');
    expect(reasonText('wrongLength', 'nl', 6)).toBe('Woorden moeten zes letters hebben.');
  });
});

describe('Hexile', () => {
  it('is a normal single-stack draftable curse', () => {
    const def = CURSE_BY_ID.get('hexile');
    expect(def?.maxStacks).toBe(1);
    expect(def?.description).toContain('six-letter');
  });

  it('leaves normal runs at five letters', () => {
    let state = game.newRun({ seed: 'no-hexile' }).state;
    for (let index = 0; index < 25; index++) {
      expect(state.round?.wordLength).toBe(5);
      state = nextRound(state).state;
    }
  });

  it('rolls a six-letter puzzle roughly half the time', () => {
    const state = game.newRun({ seed: 'hexile-rolls' }).state;
    state.curses.push({ id: 'hexile', stacks: 1 });
    const lengths: number[] = [];
    let current = state;
    for (let index = 0; index < 200; index++) {
      current = nextRound(current).state;
      const round = current.round;
      if (!round) throw new Error('expected a round');
      lengths.push(round.wordLength);
      expect(round.answer).toHaveLength(round.wordLength);
      const pool = round.wordLength === 6 ? CONTENT.answers6 : CONTENT.answers;
      expect(pool).toContain(round.answer);
    }
    const sixes = lengths.filter((length) => length === 6).length;
    expect(sixes).toBeGreaterThan(70);
    expect(sixes).toBeLessThan(130);
    expect(lengths).toContain(5);
    expect(lengths).toContain(6);
  });

  it('allows purges that still leave words in both pools', () => {
    const state = game.newRun({ seed: 'hexile-purge' }).state;
    state.curses.push({ id: 'hexile', stacks: 1 });
    state.pendingPurge = 1;
    const answerLetters = new Set(state.round!.answer.split(''));
    const letter = [...'qzjxvk'].find((candidate) => !answerLetters.has(candidate))!;
    const result = game.step(state, { type: 'purgeLetter', letter });
    expect(result.state.purged).toContain(letter);
    expect(result.events.some((event) => (
      event.type === 'letterPurged' && event.letter === letter
    ))).toBe(true);
  });

  it('keeps a gauntlet word internally consistent with its own roll', () => {
    for (let index = 0; index < 15; index++) {
      const state = game.newRun({ seed: `hexile-gauntlet-${index}` }).state;
      state.curses.push({ id: 'hexile', stacks: 1 });
      let result = enterMiniboss(state);
      if (result.state.phase !== 'round') throw new Error('expected miniboss round');
      const first = result.state.round!;
      result = game.step(result.state, { type: 'guess', word: first.answer });
      if (result.state.phase !== 'round') throw new Error('expected second gauntlet word');
      const second = result.state.round!;
      expect(second.gauntletIndex).toBe(1);
      expect([5, 6]).toContain(second.wordLength);
      expect(second.answer).toHaveLength(second.wordLength);
      expect(second.journal.every((row) => row.tiles.length === second.wordLength)).toBe(true);
      expect(second.journal[0].word).toBe(second.wordLength === 6 ? 'adieus' : 'adieu');
    }
  });
});

describe('The six-letter journal', () => {
  it('opens with ADIEUS and falls back to GROWTH only when everything misses', () => {
    for (let index = 0; index < 40; index++) {
      const { state } = game.newRun({ seed: `journal-six-${index}`, sixMode: true });
      const round = state.round!;
      const rows = round.journal;
      expect(rows[0].word).toBe('adieus');
      expect(rows[0].visible).toBe(true);

      const missed = rows[0].tiles.every((tile) => tile === 'absent');
      if (rows.length > 1) {
        expect(rows[1].visible).toBe(missed && rows[1].word === 'growth');
        if (missed) expect(rows[1].word).toBe('growth');
      } else {
        expect(round.answer).toBe('growth');
      }

      for (let rowIndex = 1; rowIndex < rows.length; rowIndex++) {
        const previous = rows[rowIndex - 1];
        const current = rows[rowIndex];
        expect(CONTENT.answers6).toContain(current.word);
        for (let slot = 0; slot < 6; slot++) {
          if (previous.tiles[slot] === 'correct') {
            expect(current.word[slot]).toBe(previous.word[slot]);
          }
          if (previous.tiles[slot] === 'present') {
            expect(current.word[slot]).not.toBe(previous.word[slot]);
          }
        }
        const candidates = possibleWords(CONTENT.answers6, {
          clues: rows.slice(0, rowIndex).map((row) => ({ word: row.word, tiles: row.tiles })),
          presentHints: [],
          absentHints: [],
          purged: [],
          excluded: [],
        });
        expect(candidates).toContain(current.word);
      }
    }
  });
});

describe('Six-letter Bilingualism', () => {
  it('adds the partner six-letter answer and valid pools', () => {
    const state = game.newRun({ seed: 'six-bilingual', sixMode: true }).state;
    state.curses.push({ id: 'bilingualism', stacks: 1, partners: ['nl'] });
    const next = nextRound(state).state;
    const round = next.round!;
    expect([5, 6]).toContain(round.wordLength);
    expect(round.wordLength).toBe(6);

    const view = game.view(next);
    expect(view.answerPool).toContain(CONTENT.answers6[0]);
    expect(view.answerPool).toContain(CONTENT.partnerAnswers6.nl[0]);
    expect(view.answerPool.every((word) => word.length === 6)).toBe(true);

    const partnerGuess = [...CONTENT.partnerValid6.nl]
      .find((word) => word.length === 6 && word !== round.answer && !CONTENT.valid6.has(word));
    if (!partnerGuess) throw new Error('no Dutch-only six-letter guess');
    const accepted = game.step(next, { type: 'guess', word: partnerGuess });
    expect(accepted.events.some((event) => event.type === 'guessScored')).toBe(true);
    expect(accepted.events.some((event) => (
      event.type === 'guessRejected' && event.reason === 'notAWord'
    ))).toBe(false);
  });
});

describe('Six-letter Curseblade', () => {
  it('autoguesses a six-letter unique clue in 6-MODE', () => {
    const { state } = game.newRun({
      seed: 'six-curseblade',
      character: 'shotcaller',
      sixMode: true,
    });
    const round = state.round!;
    expect(round.wordLength).toBe(6);
    const guess = round.guesses[0];
    expect(guess?.by).toBe('friend');
    expect(guess?.word).toHaveLength(6);
    expect(guess?.word).not.toBe(round.answer);
    expect(CONTENT.answers6).toContain(guess.word);

    const matches = CONTENT.answers6.filter((candidate) => {
      const target = round.guesses[0].truth;
      const truth = scoreGuess(candidate, guess.word);
      return truth.every((tile, index) => tile === target[index]);
    });
    expect(matches).toEqual([round.answer]);
  });
});
