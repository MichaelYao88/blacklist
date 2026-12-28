// @vitest-environment happy-dom
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';
import { restoreAppIntervals, stopAppIntervals } from './helpers/appIntervals';

const originalMatchMedia = window.matchMedia;

type Screen = 'phone' | 'desktop';
type RunState = ReturnType<typeof game.newRun>['state'];

function setScreenMatchMedia(screen: Screen): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: screen === 'phone'
        && (query === '(max-width: 860px)' || query === '(max-width: 620px)'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

function prepareState(seed: string, seedRun: (state: RunState) => void = () => undefined): RunState {
  const { state } = game.newRun({ seed, character: 'runner' });
  state.round!.answer = 'crane';
  state.round!.guesses = [];
  state.round!.freeLeft = 0;
  state.round!.paidGuesses = 0;
  state.round!.baseDamage = 5;
  state.round!.remainingMs = 60_000;
  state.round!.timerStartMs = 0;
  state.armor = 0;
  state.maxArmor = 0;
  state.hp = 40;
  state.maxHp = 40;
  seedRun(state);
  return state;
}

async function boot(
  screen: Screen,
  seed: string,
  seedRun: (state: RunState) => void = () => undefined,
): Promise<HTMLElement> {
  stopAppIntervals();
  setScreenMatchMedia(screen);
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({
    characters: ['runner'],
    damageTutorialDismissed: true,
    tutorialsSeen: ['shop', 'curse', 'silver', 'journal', 'menus'],
  }));
  const state = prepareState(seed, seedRun);
  localStorage.setItem('blacklist.run.v1', game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

function submitWord(root: HTMLElement, word: string): void {
  for (const letter of word) {
    root.querySelector<HTMLElement>(`[data-action="key"][data-letter="${letter}"]`)!.click();
  }
  root.querySelector<HTMLElement>('[data-action="submit"]')!.click();
}

afterEach(() => {
  stopAppIntervals();
});

afterAll(() => {
  restoreAppIntervals();
  window.matchMedia = originalMatchMedia;
});

describe('desktop arena hit feedback', () => {
  it('shows an enemy lunge, target flash, HP shake, and -N pop on a paid wrong guess', async () => {
    const root = await boot('desktop', 'arena-hit-hp');
    submitWord(root, 'slate');

    const arena = root.querySelector<HTMLElement>('.mini-arena[data-arena-hit]');
    expect(arena).not.toBeNull();
    expect(arena?.dataset.hitAttacker).toBe('enemy');
    expect(arena?.dataset.hitTarget).toBe('player');
    expect(arena?.querySelector('.enemy-side.arena-hit-attacker')).not.toBeNull();
    expect(arena?.querySelector('.player-side.arena-hit-target')).not.toBeNull();
    expect(arena?.querySelector('.player-side .arena-pop')?.textContent).toBe('-5');
    expect(arena?.querySelector('.mini-player.vitals-hit.hp-hit')).not.toBeNull();
    expect(document.querySelector('#fx-root .damage-overlay')).not.toBeNull();
  });

  it('shows BLOCKED and an armor-bar shake when armor absorbs the hit', async () => {
    const root = await boot('desktop', 'arena-hit-blocked', (state) => {
      state.armor = 10;
      state.maxArmor = 10;
    });
    submitWord(root, 'slate');

    const arena = root.querySelector<HTMLElement>('.mini-arena[data-arena-hit]')!;
    expect(arena.querySelector('.player-side .arena-pop.blocked')?.textContent).toBe('BLOCKED');
    const vitals = arena.querySelector<HTMLElement>('.mini-player.vitals-hit');
    expect(vitals).not.toBeNull();
    expect(vitals?.classList.contains('armor-hit')).toBe(true);
    expect(vitals?.classList.contains('hp-hit')).toBe(false);
  });

  it('shows a player lunge and enemy flash with no damage pop on a correct guess', async () => {
    const root = await boot('desktop', 'arena-hit-solve');
    submitWord(root, 'crane');

    expect(root.textContent).toContain('SOLVED');
    const arena = root.querySelector<HTMLElement>('.mini-arena[data-arena-hit]')!;
    expect(arena).not.toBeNull();
    expect(arena.dataset.hitAttacker).toBe('player');
    expect(arena.dataset.hitTarget).toBe('enemy');
    expect(arena.querySelector('.player-side.arena-hit-attacker')).not.toBeNull();
    expect(arena.querySelector('.enemy-side.arena-hit-target')).not.toBeNull();
    expect(arena.querySelector('.arena-pop')).toBeNull();
    expect(arena.querySelector('.vitals-hit')).toBeNull();
  });

  it('assigns a fresh hit id and morph key on each hit so the animation can replay', async () => {
    const root = await boot('desktop', 'arena-hit-replay', (state) => {
      state.hp = 100;
      state.maxHp = 100;
    });
    submitWord(root, 'slate');
    const first = root.querySelector<HTMLElement>('.mini-arena[data-arena-hit]')!;
    const firstId = first.dataset.arenaHit;
    expect(first.getAttribute('data-morph-key')).toBe(`arena-hit-${firstId}`);

    submitWord(root, 'adieu');
    const second = root.querySelector<HTMLElement>('.mini-arena[data-arena-hit]')!;
    expect(second.dataset.arenaHit).not.toBe(firstId);
    expect(second.getAttribute('data-morph-key')).toBe(`arena-hit-${second.dataset.arenaHit}`);
  });
});

describe('phone arena hit feedback', () => {
  it('shows the same hit state inside the slim arena strip and the vitals row', async () => {
    const root = await boot('phone', 'arena-hit-phone');
    submitWord(root, 'slate');

    const strip = root.querySelector<HTMLElement>('.phone-arena-strip[data-arena-hit]')!;
    expect(strip).not.toBeNull();
    expect(strip.dataset.hitAttacker).toBe('enemy');
    expect(strip.dataset.hitTarget).toBe('player');
    expect(strip.querySelector('.enemy-actor.arena-hit-attacker')).not.toBeNull();
    expect(strip.querySelector('.player-actor.arena-hit-target')).not.toBeNull();
    expect(strip.querySelector('.player-actor .arena-pop')?.textContent).toBe('-5');
    expect(root.querySelector('.phone-hud-vitals .mini-player.vitals-hit.hp-hit')).not.toBeNull();
  });

  it('keeps the player strike visible above the phone summary after solving', async () => {
    const root = await boot('phone', 'arena-hit-phone-solve');
    submitWord(root, 'crane');

    const summary = root.querySelector<HTMLElement>('.phone-visit-hud');
    expect(summary).not.toBeNull();
    const strip = summary?.querySelector<HTMLElement>('.phone-arena-strip[data-arena-hit]');
    expect(strip).not.toBeNull();
    expect(strip?.dataset.hitAttacker).toBe('player');
    expect(strip?.dataset.hitTarget).toBe('enemy');
    expect(strip?.querySelector('.player-actor.arena-hit-attacker')).not.toBeNull();
    expect(strip?.querySelector('.enemy-actor.arena-hit-target')).not.toBeNull();
    expect(strip?.querySelector('.arena-pop')).toBeNull();
    expect(summary?.querySelector('.vitals-hit')).toBeNull();
  });
});
