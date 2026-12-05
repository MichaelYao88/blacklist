import { describe, expect, it } from 'vitest';
import {
  CONTENT,
  CONTENT_DE,
  CONTENT_ES,
  CONTENT_FR,
  CONTENT_IT,
  CONTENT_NL,
  CONTENT_PT,
  CURSE_BY_ID,
} from '../src/content';
import {
  createCore,
  game,
  gameDe,
  gameEs,
  gameFr,
  gameIt,
  gameNl,
  gamePt,
} from '../src/game';
import type { Command, RunState, ShopState, StepResult } from '../src/game';
import { localizedCurse, localizedCurseAtStacks } from '../src/core/types';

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

function withPartners(state: RunState, partners: RunState['curses'][number]['partners']): void {
  state.curses.push({ id: 'bilingualism', stacks: partners?.length ?? 0, partners });
}

function foreignValidWord(chosen: string, others: string[]): string {
  const chosenSet = chosen === 'es' ? CONTENT_ES : chosen === 'pt' ? CONTENT_PT : CONTENT_NL;
  const word = [...chosenSet.valid].find((entry) => (
    !CONTENT.valid.has(entry)
    && others.every((language) => {
      const other = language === 'es' ? CONTENT_ES : language === 'pt' ? CONTENT_PT : CONTENT_NL;
      return !other.valid.has(entry);
    })
  ));
  if (!word) throw new Error(`expected a ${chosen}-only valid word`);
  return word;
}

describe('Bilingualism / Trilingualism curse', () => {
  it('has localized English, Spanish, Portuguese, Dutch, German, French and Italian text at both stacks', () => {
    const def = CURSE_BY_ID.get('bilingualism');
    expect(def).toBeDefined();
    expect(def?.maxStacks).toBe(2);
    expect(localizedCurse(def!, 'en').name).toBe('Bilingualism');
    expect(localizedCurseAtStacks(def!, 1, 'en').name).toBe('Bilingualism');
    expect(localizedCurseAtStacks(def!, 2, 'en').name).toBe('Trilingualism');
    expect(localizedCurseAtStacks(def!, 1, 'es').name).toBe('Bilingüismo');
    expect(localizedCurseAtStacks(def!, 2, 'es').name).toBe('Trilingüismo');
    expect(localizedCurseAtStacks(def!, 1, 'pt').name).toBe('Bilinguismo');
    expect(localizedCurseAtStacks(def!, 2, 'pt').name).toBe('Trilinguismo');
    expect(localizedCurseAtStacks(def!, 1, 'nl').name).toBe('Tweetaligheid');
    expect(localizedCurseAtStacks(def!, 2, 'nl').name).toBe('Drietaligheid');
    expect(localizedCurseAtStacks(def!, 2, 'nl').rules[0]).toContain('partnertalen');
    expect(localizedCurseAtStacks(def!, 1, 'de').name).toBe('Zweisprachigkeit');
    expect(localizedCurseAtStacks(def!, 2, 'de').name).toBe('Dreisprachigkeit');
    expect(localizedCurseAtStacks(def!, 2, 'de').rules[0]).toContain('Partnersprachen');
    expect(localizedCurseAtStacks(def!, 1, 'fr').name).toBe('Bilinguisme');
    expect(localizedCurseAtStacks(def!, 2, 'fr').name).toBe('Trilinguisme');
    expect(localizedCurseAtStacks(def!, 2, 'fr').rules[0]).toContain('langues partenaires');
    expect(localizedCurseAtStacks(def!, 1, 'it').name).toBe('Bilinguismo');
    expect(localizedCurseAtStacks(def!, 2, 'it').name).toBe('Trilinguismo');
    expect(localizedCurseAtStacks(def!, 2, 'it').rules[0]).toContain('lingue partner');
  });

  it('localizes the stack-aware name in the engine view', () => {
    const ptRun = gamePt.newRun({ seed: 'bilingual-view-pt', character: 'runner' });
    withPartners(ptRun.state, ['es']);
    expect(gamePt.view(ptRun.state).curses[0]?.name).toBe('Bilinguismo');

    ptRun.state.curses[0] = { id: 'bilingualism', stacks: 2, partners: ['es', 'nl'] };
    expect(gamePt.view(ptRun.state).curses[0]?.name).toBe('Trilinguismo');

    const nlRun = gameNl.newRun({ seed: 'bilingual-view-nl', character: 'runner' });
    withPartners(nlRun.state, ['es', 'pt']);
    nlRun.state.curses[0].stacks = 2;
    expect(gameNl.view(nlRun.state).curses[0]?.name).toBe('Drietaligheid');

    const deRun = gameDe.newRun({ seed: 'bilingual-view-de', character: 'runner' });
    withPartners(deRun.state, ['es', 'pt']);
    deRun.state.curses[0].stacks = 2;
    expect(gameDe.view(deRun.state).curses[0]?.name).toBe('Dreisprachigkeit');

    const frRun = gameFr.newRun({ seed: 'bilingual-view-fr', character: 'runner' });
    withPartners(frRun.state, ['es', 'pt']);
    frRun.state.curses[0].stacks = 2;
    expect(gameFr.view(frRun.state).curses[0]?.name).toBe('Trilinguisme');

    const itRun = gameIt.newRun({ seed: 'bilingual-view-it', character: 'runner' });
    withPartners(itRun.state, ['es', 'pt']);
    itRun.state.curses[0].stacks = 2;
    expect(gameIt.view(itRun.state).curses[0]?.name).toBe('Trilinguismo');
  });

  it('opens a mandatory partner pick before a drafted curse resolves', () => {
    const def = CURSE_BY_ID.get('bilingualism')!;
    const core = createCore({ ...CONTENT, curses: [def] });
    const run = core.newRun({ seed: 'bilingual-picker', ascension: 1, character: 'runner' });
    expect(run.state.phase).toBe('curse');

    const chosen = core.step(run.state, { type: 'chooseCurse', curseId: 'bilingualism' });
    expect(chosen.state.partnerPick?.curse).toBe('bilingualism');
    expect(chosen.state.partnerPick?.options).toEqual(['es', 'pt', 'nl', 'de', 'fr', 'it']);
    expect(chosen.events.some((event) => event.type === 'partnerPickRequested')).toBe(true);
    // The draft is frozen until a partner is picked.
    expect(chosen.state.phase).toBe('curse');
    expect(chosen.state.pendingStartingCurses).toBe(1);

    const blocked = core.step(chosen.state, { type: 'tick', dtMs: 1000 });
    expect(blocked.state).toEqual(chosen.state);

    const picked = core.step(chosen.state, { type: 'choosePartner', language: 'es' });
    expect(picked.state.partnerPick).toBeUndefined();
    expect(picked.state.curses[0].partners).toEqual(['es']);
    expect(picked.events.some((event) => event.type === 'partnerChosen')).toBe(true);
    // With one queued starting curse the run begins after the pick.
    expect(picked.state.phase).toBe('round');
  });

  it('rejects words valid only in a non-chosen language and accepts the chosen one', () => {
    const esWord = foreignValidWord('es', ['pt', 'nl']);
    const run = game.newRun({ seed: 'bilingual-partner-valid', character: 'runner' });
    withPartners(run.state, ['es']);
    const accepted = game.step(run.state, { type: 'guess', word: esWord });
    expect(accepted.events.some((event) => event.type === 'guessScored')).toBe(true);

    const ptWord = foreignValidWord('pt', ['es', 'nl']);
    const other = game.newRun({ seed: 'bilingual-other-valid', character: 'runner' });
    withPartners(other.state, ['es']);
    const rejected = game.step(other.state, { type: 'guess', word: ptWord });
    const event = rejected.events.find((entry) => entry.type === 'guessRejected');
    expect(event?.type).toBe('guessRejected');
    if (event?.type === 'guessRejected') expect(event.reason).toBe('notAWord');
  });

  it('draws secrets only from the run language and the chosen partner', () => {
    const core = createCore({
      ...CONTENT,
      answers: ['crane', 'slate'],
      partnerAnswers: {
        ...CONTENT.partnerAnswers,
        es: ['avion'],
      },
      hardAnswers: ['crane'],
    });
    let state = core.newRun({ seed: 'bilingual-secrets', character: 'runner' }).state;
    withPartners(state, ['es']);
    const allowed = new Set(['crane', 'slate', 'avion']);
    let sawPartner = false;
    for (let index = 0; index < 40; index++) {
      state = nextBattle(core, state).state;
      const answer = state.round!.answer;
      expect(allowed.has(answer), answer).toBe(true);
      if (answer === 'avion') sawPartner = true;
    }
    expect(sawPartner).toBe(true);
  });

  it('uses the full English pool and the top-1,000 pools for ES/PT/NL/DE/FR/IT partners', () => {
    expect(CONTENT.partnerAnswers.en).toEqual(CONTENT.answers);
    expect(CONTENT.partnerAnswers.es).toEqual(CONTENT_ES.answers);
    expect(CONTENT.partnerAnswers.pt).toHaveLength(1000);
    expect(CONTENT.partnerAnswers.nl).toHaveLength(1000);
    expect(CONTENT.partnerAnswers.de).toHaveLength(1000);
    expect(CONTENT.partnerAnswers.fr).toHaveLength(1000);
    expect(CONTENT.partnerAnswers.it).toHaveLength(1000);
    expect(CONTENT.partnerAnswers.pt).toEqual(CONTENT_PT.answers.slice(0, 1000));
    expect(CONTENT.partnerAnswers.nl).toEqual(CONTENT_NL.answers.slice(0, 1000));
    expect(CONTENT.partnerAnswers.de).toEqual(CONTENT_DE.answers.slice(0, 1000));
    expect(CONTENT.partnerAnswers.fr).toEqual(CONTENT_FR.answers.slice(0, 1000));
    expect(CONTENT.partnerAnswers.it).toEqual(CONTENT_IT.answers.slice(0, 1000));
  });

  it('exposes the run-plus-partner answer pool for the Purgamanual', () => {
    const run = game.newRun({ seed: 'bilingual-purgamanual', character: 'runner' });
    withPartners(run.state, ['nl']);
    const view = game.view(run.state);
    expect(view.answerPool.length).toBeGreaterThan(CONTENT.answers.length);
    expect(view.answerPool).toContain(CONTENT.partnerAnswers.nl[0]);
    const ptOnly = CONTENT_PT.answers.slice(0, 1000).find(
      (word) => !CONTENT.answers.includes(word)
        && !CONTENT.partnerAnswers.nl.includes(word),
    );
    if (ptOnly) {
      expect(view.answerPool).not.toContain(ptOnly);
    }
  });

  it('accepts Dutch-only words such as bloem through the Dutch partner', () => {
    const run = game.newRun({ seed: 'bilingual-dutch-bloem', character: 'runner' });
    withPartners(run.state, ['nl']);
    run.state.round!.answer = 'water';
    const guessed = game.step(run.state, { type: 'guess', word: 'bloem' });
    expect(guessed.events.some((event) => event.type === 'guessRejected')).toBe(false);
    expect(guessed.state.round?.guesses[0]?.word).toBe('bloem');
  });

  it('lets the Curseblade use partner answers but not valid-only words', () => {
    const core = createCore({
      ...CONTENT,
      answers: ['crane'],
      partnerAnswers: { ...CONTENT.partnerAnswers, es: ['avion'] },
      valid: new Set(['crane', 'avion', 'slate']),
    });
    let run = core.newRun({ seed: 'bilingual-curseblade', character: 'shotcaller' });
    withPartners(run.state, ['es']);
    run = nextBattle(core, run.state);
    const word = run.state.round?.guesses[0]?.word;
    expect(['crane', 'avion']).toContain(word);
    expect(word).not.toBe('slate');
  });

  it('takes a second stack into Trilingualism and never offers a third', () => {
    const def = CURSE_BY_ID.get('bilingualism')!;
    const core = createCore({ ...CONTENT, curses: [def] });
    let state = core.newRun({ seed: 'bilingual-second', ascension: 2, character: 'runner' }).state;

    state = core.step(state, { type: 'chooseCurse', curseId: 'bilingualism' }).state;
    state = core.step(state, { type: 'choosePartner', language: 'es' }).state;
    expect(state.phase).toBe('curse');
    expect(state.partnerPick).toBeUndefined();

    state = core.step(state, { type: 'chooseCurse', curseId: 'bilingualism' }).state;
    expect(state.partnerPick?.options).toEqual(['pt', 'nl', 'de', 'fr', 'it']);
    state = core.step(state, { type: 'choosePartner', language: 'nl' }).state;
    expect(state.curses[0].stacks).toBe(2);
    expect(state.curses[0].partners).toEqual(['es', 'nl']);
    expect(core.view(state).curses[0]?.name).toBe('Trilingualism');

    // A third starting draft is skipped because the curse is at max stacks.
    const third = core.newRun({ seed: 'bilingual-third', ascension: 3, character: 'runner' }).state;
    expect(third.partnerPick).toBeUndefined();
  });

  it('removes one stack at a time and drops the last-added partner', () => {
    const run = game.newRun({ seed: 'bilingual-removal', character: 'runner' });
    run.state.curses.push({ id: 'bilingualism', stacks: 2, partners: ['es', 'nl'] });
    run.state.pendingCurseRemoval = 2;

    const first = game.step(run.state, { type: 'removeCurse', curseId: 'bilingualism' });
    expect(first.state.curses[0].stacks).toBe(1);
    expect(first.state.curses[0].partners).toEqual(['es']);
    expect(game.view(first.state).curses[0]?.name).toBe('Bilingualism');

    const second = game.step(first.state, { type: 'removeCurse', curseId: 'bilingualism' });
    expect(second.state.curses).toHaveLength(0);
  });

  it('keeps boss hard answers local-first and only includes chosen partners', () => {
    const bossSource = CONTENT.bosses[0];
    const core = createCore({
      ...CONTENT,
      answers: ['crane', 'slate', 'brick'],
      hardAnswers: ['brick'],
      partnerAnswers: {
        ...CONTENT.partnerAnswers,
        es: ['avion'],
        pt: ['hasta'],
      },
      bosses: [
        { ...bossSource, id: 'bilingual-test-boss', name: 'Test Boss', acts: [0], answerPool: 'hard' as const },
        ...CONTENT.bosses,
      ],
    });
    let state = core.newRun({ seed: 'bilingual-boss', character: 'runner' }).state;
    withPartners(state, ['es']);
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

    // Non-selected PT answers never leak into the boss pool.
    const allowed = new Set(['crane', 'slate', 'brick', 'avion']);
    for (let draw = 0; draw < 20; draw++) {
      state = nextBattle(core, state).state;
      expect(allowed.has(state.round!.answer), state.round!.answer).toBe(true);
    }
  });

  it('persists partners through save and resume', () => {
    const run = game.newRun({ seed: 'bilingual-save', character: 'runner' });
    run.state.curses.push({ id: 'bilingualism', stacks: 2, partners: ['es', 'nl'] });
    const restored = game.deserialize(game.serialize(run.state));
    expect(restored?.curses[0].partners).toEqual(['es', 'nl']);
    expect(restored?.curses[0].stacks).toBe(2);
    expect(game.view(restored!).curses[0]?.name).toBe('Trilingualism');
  });

  it('migrates an old Bilingualism save to a deterministic partner', () => {
    const run = gamePt.newRun({ seed: 'bilingual-migrate', character: 'runner' });
    run.state.curses.push({ id: 'bilingualism', stacks: 1 });
    const restored = gamePt.deserialize(gamePt.serialize(run.state));
    expect(restored?.curses[0].partners).toEqual(['es']);
    expect(restored?.resumeNotes?.[0]).toContain('ES');
  });

  it('uses the run language full list while the curse is active', () => {
    // A Portuguese run keeps all 1,600 PT answers rather than shrinking to the
    // common partner subset.
    const rareOnly = CONTENT_PT.answers
      .slice(1000)
      .filter((word) => !CONTENT.answers.includes(word) && !CONTENT_ES.answers.includes(word));
    const core = createCore({
      ...CONTENT_PT,
      answers: rareOnly.slice(0, 2),
      partnerAnswers: { ...CONTENT_PT.partnerAnswers, es: ['avion'] },
    });
    let state = core.newRun({ seed: 'pt-cursed-full', character: 'runner' }).state;
    withPartners(state, ['es']);
    let sawRunLanguage = false;
    for (let index = 0; index < 20; index++) {
      state = nextBattle(core, state).state;
      const answer = state.round!.answer;
      expect(rareOnly.includes(answer) || answer === 'avion', answer).toBe(true);
      if (rareOnly.includes(answer)) sawRunLanguage = true;
    }
    expect(sawRunLanguage).toBe(true);
  });

  it('localizes the second stack name for Spanish engine views', () => {
    const run = gameEs.newRun({ seed: 'bilingual-es-stacks', character: 'runner' });
    run.state.curses.push({ id: 'bilingualism', stacks: 2, partners: ['en', 'pt'] });
    expect(gameEs.view(run.state).curses[0]?.name).toBe('Trilingüismo');
  });

  it('shows the picker for random curse acquisition and freezes other commands', () => {
    const def = CURSE_BY_ID.get('bilingualism')!;
    const testItem = {
      ...CONTENT.items[0],
      id: 'test-random-curse',
      name: 'Test Curse Snack',
      description: '',
      price: 0,
      kind: 'consumable' as const,
      onUse: () => [{ type: 'addRandomCurse' as const }],
    };
    const core = createCore({
      ...CONTENT,
      curses: [def],
      items: [...CONTENT.items, testItem],
    });
    const state = core.newRun({ seed: 'bilingual-random', character: 'runner' }).state;
    state.items.push({ instance: 'test-curse-item', id: testItem.id, data: {}, equipped: true });
    const used = core.step(state, { type: 'useItem', instance: 'test-curse-item' });
    expect(used.state.partnerPick?.curse).toBe('bilingualism');
    expect(used.state.partnerPick?.then).toBe('none');
    expect(used.events.some((event) => event.type === 'partnerPickRequested')).toBe(true);

    const blocked = core.step(used.state, { type: 'guess', word: 'crane' });
    expect(blocked.events).toHaveLength(0);
    expect(blocked.state.partnerPick).toBeDefined();

    const picked = core.step(used.state, { type: 'choosePartner', language: 'es' });
    expect(picked.state.partnerPick).toBeUndefined();
    expect(picked.state.curses[0].partners).toEqual(['es']);
    expect(picked.state.phase).toBe('round');
  });

  it('returns to an unresolved happening after a partner pick', () => {
    const run = game.newRun({ seed: 'bilingual-happening', character: 'runner' });
    run.state.phase = 'curse';
    run.state.curse = {
      options: ['bilingualism'],
      starting: false,
      returnToHappening: true,
    };
    const chosen = game.step(run.state, { type: 'chooseCurse', curseId: 'bilingualism' });
    expect(chosen.state.partnerPick).toBeDefined();
    const picked = game.step(chosen.state, { type: 'choosePartner', language: 'es' });
    expect(picked.state.partnerPick).toBeUndefined();
    expect(picked.state.phase).toBe('happening');
  });
});
