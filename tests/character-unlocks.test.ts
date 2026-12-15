// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { game, type ShopState } from '../src/game';
import { CHARACTERS } from '../src/content/characters';
import { readMeta, setLanguage, unlockCharacter } from '../src/ui/store';

const liveIntervals = new Set<number>();
const realSetInterval = window.setInterval;
window.setInterval = ((handler: () => void, timeout?: number) => {
  const id = realSetInterval(handler, timeout);
  liveIntervals.add(id);
  return id;
}) as typeof window.setInterval;

function stopAppIntervals(): void {
  for (const id of liveIntervals) window.clearInterval(id);
  liveIntervals.clear();
}

const META_KEY = 'blacklist.meta.v1';
const RUN_KEY = 'blacklist.run.v1';
const STARTERS = ['runner', 'shotcaller', 'farmer'];
const ALL_IDS = CHARACTERS.map((character) => character.id);

const HINTS: Record<string, string> = {
  pathfinder: 'Make 5 guesses in under a minute.',
  purgamist: 'Purge 6 letters across any runs.',
  necromancer: 'Buy the Necronomicon once from a shop.',
  gourmand: 'Eat 3 Double Cheeseburgers across any runs.',
  'empty-armor': 'Win a run on Ascension 1.',
  werewolf: 'Beat the game with 2 different characters.',
  phoenix: 'Die on the final floor.',
  tracer: 'Finish a run, win or lose.',
  bilinguist: 'Take the Bilingualism curse.',
};

const metaV2 = (extra: Record<string, unknown> = {}) => ({
  unlockVersion: 2,
  characters: [...STARTERS],
  ...extra,
});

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

function shopRun(character = 'runner', ascension = 0, seed = 'shop') {
  const { state } = game.newRun({ seed, character, ascension });
  state.pendingStartingCurses = 0;
  state.nodes = [{ kind: 'shop', level: 1 }];
  state.nodeIndex = 0;
  state.level = 1;
  state.act = 0;
  state.phase = 'shop';
  state.shop = shopState();
  return state;
}

function typeWord(word: string): void {
  for (const letter of word) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: letter, bubbles: true }));
  }
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
}

async function boot(meta: Record<string, unknown> | null, state?: ReturnType<typeof shopRun>): Promise<HTMLElement> {
  localStorage.clear();
  if (meta) localStorage.setItem(META_KEY, JSON.stringify(meta));
  if (state) localStorage.setItem(RUN_KEY, game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

async function bootRun(meta: Record<string, unknown> | null, state: ReturnType<typeof shopRun>): Promise<HTMLElement> {
  const root = await boot(meta, state);
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

beforeEach(() => {
  stopAppIntervals();
  localStorage.clear();
  document.body.innerHTML = '';
  vi.resetModules();
});

afterEach(() => {
  stopAppIntervals();
});

describe('fresh character roster', () => {
  it('starts with exactly the three starters at unlock version 2', () => {
    const meta = readMeta();
    expect(meta.unlockVersion).toBe(2);
    expect(meta.characters).toHaveLength(3);
    expect(new Set(meta.characters)).toEqual(new Set(STARTERS));
  });

  it('shows the other seven regular characters locked with short hints on a fresh title screen', async () => {
    const root = await boot(null);
    expect(root.querySelector('.character-picker')).not.toBeNull();
    const cards = [...root.querySelectorAll<HTMLElement>('.character-card')];
    expect(cards).toHaveLength(10);

    const hidden = ['gourmand', 'phoenix'];
    const visibleHints = Object.fromEntries(
      Object.entries(HINTS).filter(([id]) => !hidden.includes(id)),
    );
    const locked = cards.filter((card) => card.classList.contains('locked'));
    expect(new Set(locked.map((card) => card.dataset.id))).toEqual(new Set(Object.keys(visibleHints)));
    expect(locked).toHaveLength(7);

    for (const card of locked) {
      const id = card.dataset.id!;
      expect((card as HTMLButtonElement).disabled).toBe(true);
      expect(card.querySelector('.character-lock')?.textContent).toBe(visibleHints[id]);
      expect(card.textContent).toContain(visibleHints[id]);
    }
    for (const id of hidden) {
      expect(root.querySelector(`.character-card[data-id="${id}"]`)).toBeNull();
      expect(root.querySelector(`.character-strip-thumb[data-id="${id}"]`)).toBeNull();
    }

    const tracerThumb = root.querySelector<HTMLElement>('.character-strip-thumb[data-id="tracer"]')!;
    tracerThumb.click();
    expect(root.querySelector('.character-hero')?.classList.contains('locked')).toBe(true);
    expect(root.querySelector('.character-lock-badge')?.textContent).toBe('LOCKED');
    expect(root.querySelector('.character-hero-kit.locked')?.textContent).toContain(HINTS.tracer);
  });
});

describe('unlock conditions', () => {
  it('unlocks The Purgamist after six lifetime purges', async () => {
    const state = shopRun();
    state.gold = 50;
    state.shop = {
      ...shopState(),
      offers: [
        { id: 'o0', kind: 'eat', def: 'snack', price: 3 },
        { id: 'o1', kind: 'eat', def: 'without-u', price: 7 },
      ],
    };
    const root = await bootRun(metaV2({ purgedCount: 5 }), state);
    root.querySelector<HTMLElement>('[data-action="buy"][data-id="o1"]')!.click();
    expect(readMeta().purgedCount).toBe(6);
    expect(readMeta().characters).toContain('purgamist');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Purgamist');
  });

  it('unlocks The Pathfinder after five guesses inside one minute', async () => {
    const { state } = game.newRun({ seed: 'pathfinder-unlock', character: 'runner' });
    state.hp = 1_000;
    state.maxHp = 1_000;
    state.armor = 0;
    state.maxArmor = 0;
    state.round!.answer = 'crane';
    state.round!.guesses = [];
    state.round!.freeLeft = 0;
    state.round!.baseDamage = 1;
    const root = await bootRun(metaV2({ damageTutorialDismissed: true }), state);
    for (const word of ['slate', 'brick', 'plumb', 'chunk']) typeWord(word);
    expect(readMeta().characters).not.toContain('pathfinder');
    typeWord('vamps');
    expect(readMeta().characters).toContain('pathfinder');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Pathfinder');
  });

  it('unlocks The Acolyte after buying the Necronomicon', async () => {
    const state = shopRun();
    state.gold = 50;
    state.shop = {
      ...shopState(),
      offers: [{ id: 'o0', kind: 'item', def: 'necronomicon', price: 13 }],
    };
    const root = await bootRun(metaV2(), state);
    root.querySelector<HTMLElement>('[data-action="buy"][data-id="o0"]')!.click();
    expect(readMeta().characters).toContain('necromancer');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Acolyte');
  });

  it('unlocks The Gourmand after eating three Double Cheeseburgers', async () => {
    const { state } = game.newRun({ seed: 'gourmand-unlock', character: 'runner' });
    state.phase = 'reward';
    state.reward = {
      options: [{
        id: 'eat:double-cheeseburger',
        kind: 'eat',
        def: 'double-cheeseburger',
        label: 'Double Cheeseburger',
        description: '+6 max HP, lose 2 HP. No slot.',
      }],
      boss: false,
    };
    const root = await bootRun(metaV2({ foodCounts: { 'double-cheeseburger': 2 } }), state);
    root.querySelector<HTMLElement>('[data-action="select-reward"][data-id="eat:double-cheeseburger"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-reward"]')!.click();
    expect(readMeta().foodCounts['double-cheeseburger']).toBe(3);
    expect(readMeta().characters).toContain('gourmand');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Gourmand');
  });

  it('unlocks The Empty Armor after winning on Ascension 1', async () => {
    const root = await bootRun(metaV2(), shopRun('runner', 1, 'empty-armor-unlock'));
    root.querySelector<HTMLElement>('[data-action="continue"]')!.click();
    expect(readMeta().characters).toContain('empty-armor');
    expect(readMeta().characters).not.toContain('werewolf');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Empty Armor');
  });

  it('unlocks The Werewolf after wins with two different characters', async () => {
    const root = await bootRun(metaV2({ victoriousCharacters: ['runner'] }), shopRun('farmer', 0, 'werewolf-unlock'));
    root.querySelector<HTMLElement>('[data-action="continue"]')!.click();
    expect(readMeta().victoriousCharacters).toEqual(['runner', 'farmer']);
    expect(readMeta().characters).toContain('werewolf');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Werewolf');
  });

  it('unlocks The Phoenix after dying on the final floor', async () => {
    const { state } = game.newRun({ seed: 'phoenix-unlock', character: 'runner' });
    state.nodes[state.nodeIndex] = { kind: 'round', level: 23 };
    state.level = 23;
    state.act = 4;
    state.phase = 'round';
    state.hp = 1;
    state.armor = 0;
    state.round!.answer = 'crane';
    state.round!.guesses = [];
    state.round!.freeLeft = 0;
    state.round!.baseDamage = 20;
    const root = await bootRun(metaV2(), state);
    typeWord('pious');
    expect(readMeta().characters).toContain('phoenix');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Phoenix');
  });

  it('unlocks The Tracer on a win without reviving the old Farmer unlock', async () => {
    const root = await bootRun(metaV2(), shopRun('runner', 0, 'tracer-win-unlock'));
    root.querySelector<HTMLElement>('[data-action="continue"]')!.click();
    const unlocked = readMeta().characters;
    expect(new Set(unlocked)).toEqual(new Set([...STARTERS, 'tracer']));
    const overlay = root.querySelector<HTMLElement>('.unlock-overlay');
    expect(overlay?.textContent).toContain('NEW CHARACTER UNLOCKED');
    expect(overlay?.textContent).toContain('The Tracer');
  });

  it('unlocks The Tracer on a loss', async () => {
    const { state } = game.newRun({ seed: 'tracer-loss-unlock', character: 'runner' });
    state.nodes[state.nodeIndex] = { kind: 'round', level: 1 };
    state.level = 1;
    state.act = 0;
    state.phase = 'round';
    state.hp = 1;
    state.armor = 0;
    state.round!.answer = 'crane';
    state.round!.guesses = [];
    state.round!.freeLeft = 0;
    state.round!.baseDamage = 20;
    const root = await bootRun(metaV2(), state);
    typeWord('pious');
    expect(readMeta().characters).toContain('tracer');
    expect(root.querySelector('.unlock-overlay')?.textContent).toContain('The Tracer');
  });

  it('unlocks The Bilinguist when the Bilingualism curse is taken', async () => {
    const { state } = game.newRun({ seed: 'bilinguist-unlock', character: 'runner' });
    state.phase = 'curse';
    state.curse = { options: ['bilingualism'], starting: false };
    const root = await bootRun(metaV2(), state);
    root.querySelector<HTMLElement>('[data-action="select-curse"][data-id="bilingualism"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-curse"]')!.click();
    expect(readMeta().characters).toContain('bilinguist');
    const overlay = root.querySelector<HTMLElement>('.unlock-overlay');
    expect(overlay?.textContent).toContain('NEW CHARACTER UNLOCKED');
    expect(overlay?.textContent).toContain('The Bilinguist');
  });

  it('does not unlock The Curseblade from a curse draft', async () => {
    const { state } = game.newRun({ seed: 'curseblade-not-unlocked', character: 'runner' });
    state.phase = 'curse';
    state.curse = { options: ['censor'], starting: false };
    const root = await bootRun(metaV2(), state);
    root.querySelector<HTMLElement>('[data-action="select-curse"][data-id="censor"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-curse"]')!.click();
    expect(new Set(readMeta().characters)).toEqual(new Set(STARTERS));
    expect(root.querySelector('.unlock-overlay')).toBeNull();
  });
});

describe('legacy character grandfathering', () => {
  it('grandfathers a legacy save with progress to the full roster and persists it', () => {
    localStorage.setItem(META_KEY, JSON.stringify({
      runs: 3,
      characters: ['runner', 'tracer', 'bilinguist'],
    }));
    const meta = readMeta();
    expect(meta.unlockVersion).toBe(2);
    expect(new Set(meta.characters)).toEqual(new Set(ALL_IDS));

    setLanguage('en');
    const stored = JSON.parse(localStorage.getItem(META_KEY)!) as { unlockVersion: number; characters: string[] };
    expect(stored.unlockVersion).toBe(2);
    expect(new Set(stored.characters)).toEqual(new Set(ALL_IDS));
    expect(new Set(readMeta().characters)).toEqual(new Set(ALL_IDS));
  });

  it('does not grandfather a missing meta key just because a run save exists', () => {
    localStorage.setItem(RUN_KEY, JSON.stringify({ language: 'en' }));
    const meta = readMeta();
    expect(meta.unlockVersion).toBe(2);
    expect(new Set(meta.characters)).toEqual(new Set(STARTERS));
  });

  it('does not grandfather a no-progress legacy meta and normalizes it to starters', () => {
    localStorage.setItem(META_KEY, JSON.stringify({ characters: ['runner'] }));
    const meta = readMeta();
    expect(meta.unlockVersion).toBe(2);
    expect(new Set(meta.characters)).toEqual(new Set(STARTERS));
    expect(meta.characters).toHaveLength(3);

    setLanguage('en');
    const stored = JSON.parse(localStorage.getItem(META_KEY)!) as { unlockVersion: number; characters: string[] };
    expect(stored.unlockVersion).toBe(2);
    expect(new Set(stored.characters)).toEqual(new Set(STARTERS));
  });

  it('never grandfathers a fresh player after their first write, even with a run save', () => {
    setLanguage('en');
    const stored = JSON.parse(localStorage.getItem(META_KEY)!) as { unlockVersion: number };
    expect(stored.unlockVersion).toBe(2);

    localStorage.setItem(RUN_KEY, JSON.stringify({ language: 'en' }));
    expect(new Set(readMeta().characters)).toEqual(new Set(STARTERS));
  });

  it('never grandfathers stored version 2 saves even with progress and a run save', () => {
    localStorage.setItem(META_KEY, JSON.stringify({
      unlockVersion: 2,
      runs: 5,
      wins: 2,
      characters: ['runner', 'tracer', 'bilinguist'],
    }));
    localStorage.setItem(RUN_KEY, JSON.stringify({ language: 'en' }));
    const meta = readMeta();
    expect(new Set(meta.characters)).toEqual(new Set([...STARTERS, 'tracer', 'bilinguist']));
    expect(meta.characters).not.toHaveLength(ALL_IDS.length);
  });

  it('persists character unlocks across reads', () => {
    expect(unlockCharacter('tracer')).toBe(true);
    expect(readMeta().characters).toContain('tracer');
    expect(readMeta().characters).toContain('tracer');
    expect(readMeta().unlockVersion).toBe(2);
  });
});
