import { describe, expect, it } from 'vitest';
import {
  CONTENT,
  CONTENT_ES,
  CONTENT_PT,
  CURSE_BY_ID,
} from '../src/content';
import {
  createCore,
  game,
  gameEs,
  gamePt,
} from '../src/game';
import type { Command, RunState, ShopState, StepResult } from '../src/game';
import { scoreGuess } from '../src/core/score';
import { localizedCurse } from '../src/core/types';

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

function nextBattle(core: ReturnType<typeof createCore>, state: RunState): StepResult {
  const index = state.nodeIndex;
  state.nodeIndex = index;
  state.nodes[index + 1] = { kind: 'round', level: state.level + 1 };
  state.phase = 'shop';
  state.shop = shopState();
  return core.step(state, { type: 'continue' } as Command);
}

function withBilingualism(state: RunState): void {
  state.curses.push({ id: 'bilingualism', stacks: 1 });
}

function foreignValidWord(): string {
  const word = [...CONTENT_ES.valid]
    .find((entry) => !CONTENT.valid.has(entry) && !CONTENT_PT.valid.has(entry));
  if (!word) throw new Error('expected a Spanish-only valid word');
  return word;
}

describe('Bilingualism curse', () => {
  it('has localized English, Spanish and Portuguese text', () => {
    const def = CURSE_BY_ID.get('bilingualism');
    expect(def).toBeDefined();
    expect(def?.maxStacks).toBe(1);
    expect(localizedCurse(def!, 'en').name).toBe('Bilingualism');
    expect(localizedCurse(def!, 'es').name).toBe('Bilingüismo');
    expect(localizedCurse(def!, 'pt').name).toBe('Bilinguismo');
    expect(localizedCurse(def!, 'pt').rules[0]).toContain('dicionários');
  });

  it('localizes the curse name and rules in the engine view', () => {
    const ptRun = gamePt.newRun({ seed: 'bilingual-view-pt', character: 'runner' });
    withBilingualism(ptRun.state);
    const ptView = gamePt.view(ptRun.state);
    expect(ptView.curses[0]?.name).toBe('Bilinguismo');
    expect(ptView.curses[0]?.description).toBe('As respostas podem vir de qualquer idioma compatível.');
    expect(ptView.curses[0]?.rules[0]).toContain('dicionários');

    const esRun = gameEs.newRun({ seed: 'bilingual-view-es', character: 'runner' });
    withBilingualism(esRun.state);
    const esView = gameEs.view(esRun.state);
    expect(esView.curses[0]?.name).toBe('Bilingüismo');

    const enRun = game.newRun({ seed: 'bilingual-view-en', character: 'runner' });
    withBilingualism(enRun.state);
    expect(game.view(enRun.state).curses[0]?.name).toBe('Bilingualism');
  });

  it('rejects a foreign valid word without the curse', () => {
    const word = foreignValidWord();
    const run = game.newRun({ seed: 'bilingual-without', character: 'runner' });
    const result = game.step(run.state, { type: 'guess', word });
    const rejected = result.events.find((event) => event.type === 'guessRejected');
    expect(rejected?.type).toBe('guessRejected');
    if (rejected?.type === 'guessRejected') expect(rejected.reason).toBe('notAWord');
  });

  it('accepts foreign valid words and still rejects words in no dictionary', () => {
    const word = foreignValidWord();
    const run = game.newRun({ seed: 'bilingual-foreign', character: 'runner' });
    withBilingualism(run.state);
    const accepted = game.step(run.state, { type: 'guess', word });
    expect(accepted.events.some((event) => event.type === 'guessScored')).toBe(true);

    const missing = game.newRun({ seed: 'bilingual-missing', character: 'runner' });
    withBilingualism(missing.state);
    const rejected = game.step(missing.state, { type: 'guess', word: 'qqqqq' });
    const event = rejected.events.find((entry) => entry.type === 'guessRejected');
    expect(event?.type).toBe('guessRejected');
    if (event?.type === 'guessRejected') expect(event.reason).toBe('notAWord');
  });

  it('can draw a foreign secret and solves only on the exact string', () => {
    let state = game.newRun({ seed: 'bilingual-secret', character: 'runner' }).state;
    withBilingualism(state);
    let foreign: string | undefined;
    for (let index = 0; index < 30 && !foreign; index++) {
      state = nextBattle(game, state).state;
      const answer = state.round?.answer;
      if (answer && !CONTENT.answers.includes(answer)) foreign = answer;
    }
    expect(foreign).toBeDefined();
    const solved = game.step(state, { type: 'guess', word: foreign! });
    const scored = solved.events.find((event) => event.type === 'guessScored');
    expect(scored?.type).toBe('guessScored');
    if (scored?.type === 'guessScored') {
      expect(scored.solved).toBe(true);
      expect(scored.guess.tiles).toEqual(['correct', 'correct', 'correct', 'correct', 'correct']);
    }
  });

  it('keeps ordinary Wordle tile scoring against the actual secret', () => {
    const run = game.newRun({ seed: 'bilingual-scoring', character: 'runner' });
    withBilingualism(run.state);
    run.state.round!.answer = 'crane';
    const result = game.step(run.state, { type: 'guess', word: 'slate' });
    const scored = result.events.find((event) => event.type === 'guessScored');
    expect(scored?.type).toBe('guessScored');
    if (scored?.type === 'guessScored') {
      expect(scored.solved).toBe(false);
      expect(scored.guess.tiles).toEqual(scoreGuess('crane', 'slate'));
    }
  });

  it('still applies blacklist and purged-letter checks to foreign words', () => {
    const word = foreignValidWord();

    const blacklisted = game.newRun({ seed: 'bilingual-blacklist', character: 'runner' });
    withBilingualism(blacklisted.state);
    blacklisted.state.blacklist.push(word);
    const blacklistedResult = game.step(blacklisted.state, { type: 'guess', word });
    const blacklistEvent = blacklistedResult.events.find((event) => event.type === 'guessRejected');
    expect(blacklistEvent?.type).toBe('guessRejected');
    if (blacklistEvent?.type === 'guessRejected') expect(blacklistEvent.reason).toBe('blacklisted');

    const purgedLetter = word[0];
    const purged = game.newRun({ seed: 'bilingual-purged', character: 'runner' });
    withBilingualism(purged.state);
    purged.state.purged.push(purgedLetter);
    const purgedResult = game.step(purged.state, { type: 'guess', word });
    const purgedEvent = purgedResult.events.find((event) => event.type === 'guessRejected');
    expect(purgedEvent?.type).toBe('guessRejected');
    if (purgedEvent?.type === 'guessRejected') expect(purgedEvent.reason).toBe('purgedLetter');
  });

  it('keeps boss hard answers local-first', () => {
    const bossSource = CONTENT.bosses[0];
    const core = createCore({
      ...CONTENT,
      answers: ['crane', 'slate', 'brick'],
      hardAnswers: ['brick'],
      bilingualAnswers: ['crane', 'slate', 'brick', 'avion', 'hasta'],
      bilingualValid: new Set([...CONTENT.valid, ...CONTENT_ES.valid, ...CONTENT_PT.valid]),
      bosses: [
        { ...bossSource, id: 'bilingual-test-boss', name: 'Test Boss', acts: [0], answerPool: 'hard' as const },
        ...CONTENT.bosses,
      ],
    });
    let state = core.newRun({ seed: 'bilingual-boss', character: 'runner' }).state;
    withBilingualism(state);
    const index = state.nodeIndex;
    state.nodeIndex = index;
    state.nodes[index + 1] = {
      kind: 'round',
      boss: 'bilingual-test-boss',
      level: state.level + 1,
    };
    state.phase = 'shop';
    state.shop = shopState();
    state = core.step(state, { type: 'continue' }).state;
    expect(state.round?.answer).toBe('brick');
  });

  it('restricts Portuguese secrets to the common subset only while the curse is active', () => {
    const common = new Set(CONTENT_PT.portugueseCommonAnswers);
    const rare = CONTENT_PT.answers.slice(1000);
    const rareOnly = rare.filter((word) => (
      !CONTENT.answers.includes(word) && !CONTENT_ES.answers.includes(word)
    ));

    // A normal Portuguese run still draws from the full 1,600-word list.
    let normal = gamePt.newRun({ seed: 'pt-normal-answers', character: 'runner' }).state;
    let sawRareOutsideCommon = !common.has(normal.round!.answer);
    for (let index = 0; index < 40 && !sawRareOutsideCommon; index++) {
      normal = nextBattle(gamePt, normal).state;
      if (!common.has(normal.round!.answer)) sawRareOutsideCommon = true;
    }
    expect(sawRareOutsideCommon).toBe(true);

    // Under Bilingualism, any PT-only rare answer is removed from the pool.
    const cursedCore = createCore({
      ...CONTENT_PT,
      bilingualAnswers: CONTENT_PT.portugueseCommonAnswers,
    });
    let cursed = cursedCore.newRun({ seed: 'pt-cursed-answers', character: 'runner' }).state;
    withBilingualism(cursed);
    let sawCommon = false;
    for (let index = 0; index < 40; index++) {
      cursed = nextBattle(cursedCore, cursed).state;
      const answer = cursed.round!.answer;
      expect(common.has(answer), answer).toBe(true);
      expect(rareOnly.includes(answer), answer).toBe(false);
      if (common.has(answer)) sawCommon = true;
    }
    expect(sawCommon).toBe(true);
  });

  it('never uses a Portuguese-only rare answer across real bilingual draws', () => {
    const common = new Set(CONTENT_PT.portugueseCommonAnswers);
    const rareOnly = CONTENT_PT.answers
      .slice(1000)
      .filter((word) => !CONTENT.answers.includes(word) && !CONTENT_ES.answers.includes(word));
    let state = gamePt.newRun({ seed: 'pt-bilingual-real', character: 'runner' }).state;
    withBilingualism(state);
    let sawPortuguese = false;
    for (let index = 0; index < 60; index++) {
      state = nextBattle(gamePt, state).state;
      const answer = state.round!.answer;
      if (CONTENT_PT.answers.includes(answer)) {
        sawPortuguese = true;
        const fromEnglishOrSpanish = CONTENT.answers.includes(answer)
          || CONTENT_ES.answers.includes(answer);
        if (!fromEnglishOrSpanish) expect(common.has(answer), answer).toBe(true);
        expect(rareOnly.includes(answer), answer).toBe(false);
      }
    }
    expect(sawPortuguese).toBe(true);
  });

  it('leaves Spanish and English bilingual pools on their full answer lists', () => {
    expect(CONTENT_ES.bilingualAnswers).toEqual(expect.arrayContaining([...CONTENT_ES.answers]));
    expect(CONTENT.bilingualAnswers).toEqual(expect.arrayContaining([...CONTENT.answers]));
    expect(CONTENT_ES.bilingualAnswers).toEqual(expect.arrayContaining([...CONTENT.answers]));
    expect(CONTENT.bilingualAnswers).toEqual(expect.arrayContaining([...CONTENT_ES.answers]));
    // The Portuguese portion is the common subset, not the full 1,600.
    expect(CONTENT.bilingualAnswers).toEqual(
      expect.arrayContaining([...CONTENT_PT.portugueseCommonAnswers]),
    );
  });
});
