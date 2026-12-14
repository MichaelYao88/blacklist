import { describe, expect, it } from 'vitest';
import { CONTENT, ITEM_BY_ID } from '../src/content';
import { fitAutoguess } from '../src/core/autoguess';
import { possibleWords } from '../src/core/parrot';
import { game } from '../src/game';
import type { RunState, ShopState, StepResult } from '../src/game';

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

function forceAnswer(state: RunState, wordLength: 5 | 6, answer: string): void {
  const pool = wordLength === 6 ? CONTENT.answers6 : CONTENT.answers;
  if (!pool.includes(answer)) throw new Error(`${answer} is not a ${wordLength}-letter answer`);
  state.usedAnswers = pool.filter((word) => word !== answer);
}

function isValid5(word: string): boolean {
  return CONTENT.valid.has(word) || CONTENT.answers.includes(word);
}

function isValid6(word: string): boolean {
  return CONTENT.valid6.has(word) || CONTENT.answers6.includes(word);
}

function addItem(state: RunState, id: string, instance = `i-${id}`): void {
  state.items.push({ instance, id, data: {}, equipped: true });
}

describe('fitAutoguess', () => {
  it('handles same-length, padded, last-cut and first-cut rows generically', () => {
    expect(fitAutoguess('chard', 5, () => true)).toEqual({
      row: 'chard',
      sourceWord: 'chard',
      blanks: [],
      cut: 'none',
    });
    expect(fitAutoguess('chard', 6, () => true)).toEqual({
      row: ' chard',
      sourceWord: 'chard',
      blanks: [0],
      cut: 'pad',
    });
    expect(fitAutoguess('abc', 6, () => true)).toEqual({
      row: '   abc',
      sourceWord: 'abc',
      blanks: [0, 1, 2],
      cut: 'pad',
    });
    expect(fitAutoguess('please', 5, () => true)).toEqual({
      row: 'pleas',
      sourceWord: 'please',
      blanks: [],
      cut: 'last',
    });
    expect(fitAutoguess('abcdefg', 5, (word) => word === 'cdefg')).toEqual({
      row: 'cdefg',
      sourceWord: 'abcdefg',
      blanks: [],
      cut: 'first',
    });
    expect(fitAutoguess('abcdefg', 5, () => false)).toEqual({
      row: 'abcde',
      sourceWord: 'abcdefg',
      blanks: [],
      cut: 'last',
    });
  });

  it('uses real dictionary words for the fallback cases', () => {
    expect(isValid6('around')).toBe(true);
    expect(isValid5('aroun')).toBe(false);
    expect(isValid5('round')).toBe(true);

    expect(isValid6('really')).toBe(true);
    expect(isValid5('reall')).toBe(false);
    expect(isValid5('eally')).toBe(false);
  });
});

describe('autoguess fitting in rounds', () => {
  it('pads a 5-letter charm right-aligned on a 6-letter round', () => {
    const { state } = game.newRun({ seed: 'fit-chard-six', sixMode: true });
    addItem(state, 'chard');
    forceAnswer(state, 6, 'things');
    const hp = state.hp;
    const next = nextRound(state);
    const round = next.state.round!;
    expect(round.wordLength).toBe(6);

    const guess = round.guesses.find((entry) => entry.by === 'friend' && entry.sourceWord === 'chard');
    expect(guess).toBeDefined();
    expect(guess!.word).toBe(' chard');
    expect(guess!.sourceWord).toBe('chard');
    expect(guess!.blanks).toEqual([0]);
    expect(guess!.free).toBe(true);
    expect(guess!.by).toBe('friend');
    expect(next.state.hp).toBe(hp);
    expect(next.events.some((event) => event.type === 'damageTaken')).toBe(false);

    const view = game.view(next.state);
    if (view.phase.kind !== 'round') throw new Error('expected round');
    expect(view.phase.board.guesses[0].word).toBe(' chard');
    expect(view.phase.board.guesses[0].tiles[0]).toBe('blank');
  });

  it('pads Onion and nextRoundWord eieio on a 6-letter round', () => {
    const onionRun = game.newRun({ seed: 'fit-onion-six', sixMode: true });
    addItem(onionRun.state, 'onion');
    forceAnswer(onionRun.state, 6, 'things');
    const onionNext = nextRound(onionRun.state);
    const onionGuess = onionNext.state.round!.guesses.find(
      (guess) => guess.by === 'friend' && guess.sourceWord === 'onion',
    );
    expect(onionGuess?.word).toBe(' onion');
    expect(onionGuess?.blanks).toEqual([0]);

    const eieioRun = game.newRun({ seed: 'fit-eieio-six', sixMode: true });
    eieioRun.state.nextRoundWord = 'eieio';
    forceAnswer(eieioRun.state, 6, 'things');
    const eieioNext = nextRound(eieioRun.state);
    const eieioGuess = eieioNext.state.round!.guesses.find(
      (guess) => guess.by === 'friend' && guess.sourceWord === 'eieio',
    );
    expect(eieioGuess?.word).toBe(' eieio');
    expect(eieioGuess?.blanks).toEqual([0]);
    expect(eieioGuess?.free).toBe(true);
  });

  it('pads nextRoundGuess on a 6-letter round', () => {
    const { state } = game.newRun({ seed: 'fit-double-dip-six', sixMode: true });
    state.nextRoundGuess = 'crane';
    forceAnswer(state, 6, 'things');
    const next = nextRound(state);
    const guess = next.state.round!.guesses.find(
      (entry) => entry.by === 'friend' && entry.sourceWord === 'crane',
    );
    expect(guess?.word).toBe(' crane');
    expect(guess?.blanks).toEqual([0]);
  });

  it('cuts the last letter by default on a 5-letter round', () => {
    const { state } = game.newRun({ seed: 'fit-last-cut' });
    state.nextRoundWord = 'please';
    forceAnswer(state, 5, 'crane');
    const next = nextRound(state);
    const guess = next.state.round!.guesses.find((entry) => entry.by === 'friend');
    expect(guess?.word).toBe('pleas');
    expect(guess?.sourceWord).toBe('please');
    expect(guess?.blanks).toEqual([]);
  });

  it('cuts the first letter when only the first-cut result is valid', () => {
    expect(isValid5('aroun')).toBe(false);
    expect(isValid5('round')).toBe(true);
    const { state } = game.newRun({ seed: 'fit-first-cut' });
    state.nextRoundWord = 'around';
    forceAnswer(state, 5, 'crane');
    const next = nextRound(state);
    const guess = next.state.round!.guesses.find((entry) => entry.by === 'friend');
    expect(guess?.word).toBe('round');
    expect(guess?.sourceWord).toBe('around');
    expect(guess?.blanks).toEqual([]);
  });

  it('cuts the last letter when neither cut is valid', () => {
    expect(isValid5('reall')).toBe(false);
    expect(isValid5('eally')).toBe(false);
    const { state } = game.newRun({ seed: 'fit-neither-valid' });
    state.nextRoundWord = 'really';
    forceAnswer(state, 5, 'crane');
    const next = nextRound(state);
    const guess = next.state.round!.guesses.find((entry) => entry.by === 'friend');
    expect(guess?.word).toBe('reall');
    expect(guess?.sourceWord).toBe('really');
  });

  it('routes permanentRoundStartWord through fitting too', () => {
    const { state } = game.newRun({ seed: 'fit-permanent-six', sixMode: true });
    state.permanentRoundStartWord = 'dagon';
    forceAnswer(state, 6, 'things');
    const next = nextRound(state);
    const guess = next.state.round!.guesses.find(
      (entry) => entry.by === 'friend' && entry.sourceWord === 'dagon',
    );
    expect(guess?.word).toBe(' dagon');
    expect(guess?.blanks).toEqual([0]);
  });
});

describe('autoguess solving and duplicate checks', () => {
  it('a cut row equal to the answer solves the round', () => {
    const { state } = game.newRun({ seed: 'fit-cut-solve' });
    state.nextRoundWord = 'around';
    forceAnswer(state, 5, 'round');
    const next = nextRound(state);
    const scored = next.events.find((event) => event.type === 'guessScored');
    expect(scored?.type === 'guessScored' && scored.word).toBe('round');
    expect(scored?.type === 'guessScored' && scored.solved).toBe(true);
    expect(next.state.phase).toBe('summary');
    expect(next.state.summary?.outcome).toBe('solved');
  });

  it('a padded row never solves the round', () => {
    const { state } = game.newRun({ seed: 'fit-pad-no-solve', sixMode: true });
    addItem(state, 'chard');
    forceAnswer(state, 6, 'things');
    const next = nextRound(state);
    const scored = next.events.find((event) => event.type === 'guessScored');
    expect(scored?.type === 'guessScored' && scored.word).toBe(' chard');
    expect(scored?.type === 'guessScored' && scored.solved).toBe(false);
    expect(next.state.phase).toBe('round');
  });

  it('skips a second identical autoguess by its original word', () => {
    const { state } = game.newRun({ seed: 'fit-duplicate', sixMode: true });
    addItem(state, 'onion', 'i-onion-a');
    addItem(state, 'onion', 'i-onion-b');
    forceAnswer(state, 6, 'things');
    const next = nextRound(state);
    const onionGuesses = next.state.round!.guesses.filter(
      (guess) => (guess.sourceWord ?? guess.word) === 'onion',
    );
    expect(onionGuesses).toHaveLength(1);
    expect(onionGuesses[0].word).toBe(' onion');
  });

  it('skips a blacklisted original word even when the fitted row differs', () => {
    const { state } = game.newRun({ seed: 'fit-blacklisted', sixMode: true });
    addItem(state, 'chard');
    state.blacklist = ['chard'];
    forceAnswer(state, 6, 'things');
    const next = nextRound(state);
    expect(next.state.round!.guesses.some(
      (guess) => (guess.sourceWord ?? guess.word) === 'chard',
    )).toBe(false);
  });

  it('does not seed The List from a fitted guess but does from a same-length one', () => {
    const fitted = game.newRun({ seed: 'fit-list-fitted', sixMode: true });
    fitted.state.curses.push({ id: 'the-list', stacks: 1 });
    addItem(fitted.state, 'chard');
    forceAnswer(fitted.state, 6, 'things');
    const fittedNext = nextRound(fitted.state);
    expect(fittedNext.state.firstGuesses).not.toContain('chard');
    expect(fittedNext.state.blacklist).not.toContain('chard');

    const same = game.newRun({ seed: 'fit-list-same' });
    same.state.curses.push({ id: 'the-list', stacks: 1 });
    addItem(same.state, 'onion');
    forceAnswer(same.state, 5, 'crane');
    const sameNext = nextRound(same.state);
    expect(sameNext.state.round!.guesses.some((guess) => guess.word === 'onion')).toBe(true);
    expect(sameNext.state.firstGuesses).toContain('onion');
    expect(sameNext.state.blacklist).toContain('onion');
  });
});

describe('blanks and cut letters reveal nothing', () => {
  it('keeps blanks and cut letters off the keyboard and out of ruled-out counts', () => {
    const padded = game.newRun({ seed: 'fit-keyboard-blank', sixMode: true });
    addItem(padded.state, 'chard');
    forceAnswer(padded.state, 6, 'things');
    const paddedNext = nextRound(padded.state);
    const paddedView = game.view(paddedNext.state);
    if (paddedView.phase.kind !== 'round') throw new Error('expected round');
    const paddedBoard = paddedView.phase.board;
    expect(paddedBoard.guesses[0].tiles[0]).toBe('blank');
    expect(paddedBoard.keyboard[' ']).toBeUndefined();
    expect(paddedBoard.keyboard.t).toBeUndefined();
    expect(paddedBoard.ruledOut).toBe(4);

    const cut = game.newRun({ seed: 'fit-keyboard-cut' });
    cut.state.nextRoundWord = 'around';
    forceAnswer(cut.state, 5, 'crane');
    const cutNext = nextRound(cut.state);
    const cutView = game.view(cutNext.state);
    if (cutView.phase.kind !== 'round') throw new Error('expected round');
    const cutBoard = cutView.phase.board;
    expect(cutBoard.guesses[0].word).toBe('round');
    expect(cutBoard.keyboard.a).toBeUndefined();
    expect(cutBoard.ruledOut).toBe(3);
  });

  it('makes possibleWords ignore blank cells', () => {
    const candidates = possibleWords(['plucky', 'browse', 'slate'], {
      clues: [{
        word: ' thing',
        tiles: ['blank', 'absent', 'absent', 'absent', 'absent', 'absent'],
      }],
      presentHints: [],
      absentHints: [],
      purged: [],
      excluded: [],
    });
    expect(candidates).toEqual(['plucky', 'browse']);
  });
});

describe('placed-letter item hooks', () => {
  it('Bookend compares the first and last placed letters of a padded row', () => {
    const { state } = game.newRun({ seed: 'fit-bookend-blank', sixMode: true });
    addItem(state, 'bookend');
    state.nextRoundWord = 'level';
    forceAnswer(state, 6, 'things');
    const gold = state.gold;
    const next = nextRound(state);
    expect(next.state.round!.guesses[0].word).toBe(' level');
    expect(next.state.gold).toBe(gold + 2);
  });

  it('Palindrome compares the first and last placed letters', () => {
    const handler = ITEM_BY_ID.get('palindrome')?.on?.onGuessScored;
    expect(handler).toBeTypeOf('function');
    const trigger = (word: string) => handler!(
      {
        state: { round: { answer: 'crane' } },
        self: { instance: 'i-pal', id: 'palindrome', data: { used: 0 } },
      } as never,
      {
        guess: {
          word,
          sourceWord: word.trim(),
          blanks: word.startsWith(' ') ? [0] : [],
          truth: Array.from({ length: word.length }, () => 'absent'),
          index: 0,
          free: false,
          by: 'player',
        },
        elapsedMs: 0,
        remainingMs: null,
        paidIndex: 0,
      } as never,
    );
    expect(trigger(' level').length).toBeGreaterThan(0);
    expect(trigger(' chard')).toHaveLength(0);
    expect(trigger('civic').length).toBeGreaterThan(0);
  });
});

describe('unchanged player and save behavior', () => {
  it('leaves a same-length autoguess unchanged', () => {
    const { state } = game.newRun({ seed: 'fit-same-length' });
    state.nextRoundWord = 'eieio';
    forceAnswer(state, 5, 'crane');
    const next = nextRound(state);
    const guess = next.state.round!.guesses.find((entry) => entry.by === 'friend');
    expect(guess?.word).toBe('eieio');
    expect(guess?.blanks).toBeUndefined();
    expect(guess?.sourceWord).toBeUndefined();
    expect(guess?.free).toBe(true);
  });

  it('rejects wrong-length and non-letter player guesses', () => {
    const six = game.newRun({ seed: 'fit-player-reject-six', sixMode: true });
    addItem(six.state, 'loose-tongue');
    const short = game.step(six.state, { type: 'guess', word: 'adieu' });
    expect(short.events).toContainEqual(expect.objectContaining({
      type: 'guessRejected',
      reason: 'wrongLength',
    }));
    const spaced = game.step(six.state, { type: 'guess', word: 'ab cde' });
    expect(spaced.events).toContainEqual(expect.objectContaining({
      type: 'guessRejected',
      reason: 'notAWord',
    }));
    expect(spaced.state.round!.guesses).toHaveLength(0);

    const spacedSix = game.step(six.state, { type: 'guess', word: 'c hard' });
    expect(spacedSix.events).toContainEqual(expect.objectContaining({
      type: 'guessRejected',
      reason: 'notAWord',
    }));
    expect(spacedSix.state.round!.guesses).toHaveLength(0);
  });

  it('loads and renders an old save guess without sourceWord or blanks', () => {
    const { state } = game.newRun({ seed: 'fit-old-save' });
    state.round!.answer = 'crane';
    const guessed = game.step(state, { type: 'guess', word: 'slate' });
    const guess = guessed.state.round!.guesses[0];
    delete guess.sourceWord;
    delete guess.blanks;
    const loaded = game.deserialize(game.serialize(guessed.state));
    expect(loaded).not.toBeNull();
    const restored = loaded!.round!.guesses[0];
    expect(restored.word).toBe('slate');
    expect(restored.sourceWord).toBeUndefined();
    expect(restored.blanks).toBeUndefined();
    const view = game.view(loaded!);
    if (view.phase.kind !== 'round') throw new Error('expected round');
    expect(view.phase.board.guesses[0].word).toBe('slate');
    expect(view.phase.board.guesses[0].tiles).toEqual(guess.truth);
  });
});
