// @vitest-environment happy-dom
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';

const originalMatchMedia = window.matchMedia;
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

type Screen = 'phone' | 'desktop';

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

function saved(): ReturnType<typeof game.deserialize> {
  const json = localStorage.getItem('blacklist.run.v1');
  return json ? game.deserialize(json) : null;
}

async function boot(
  screen: Screen,
  seed: string,
  seedRun: (state: ReturnType<typeof game.newRun>['state']) => void = () => undefined,
): Promise<HTMLElement> {
  stopAppIntervals();
  setScreenMatchMedia(screen);
  localStorage.clear();
  const { state } = game.newRun({ seed, character: 'runner' });
  state.round!.answer = 'crane';
  state.round!.guesses = [];
  state.round!.remainingMs = 300_000;
  state.round!.timerStartMs = 300_000;
  seedRun(state);
  localStorage.setItem('blacklist.run.v1', game.serialize(state));

  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

function typeWord(word: string): void {
  for (const letter of word) {
    window.dispatchEvent(new KeyboardEvent('keydown', {
      key: letter,
      code: `Key${letter.toUpperCase()}`,
      bubbles: true,
    }));
  }
}

function pressEnter(): void {
  window.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    bubbles: true,
  }));
}

afterEach(() => {
  stopAppIntervals();
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
  window.matchMedia = originalMatchMedia;
});

describe('phone fight layout', () => {
  it('renders the compact HUD rows, board, and keyboard without the old rails', async () => {
    const root = await boot('phone', 'phone-fight-hud');
    const hud = root.querySelector<HTMLElement>('.phone-fight-hud');
    expect(hud).not.toBeNull();

    expect(root.querySelector('.phone-hud-map-row .rail-map')).not.toBeNull();
    expect(root.querySelector('.phone-hud-map-row .phone-hud-gold')?.textContent).toContain('🪙');

    const arena = root.querySelector<HTMLElement>('.phone-arena-row .phone-arena-strip');
    expect(arena).not.toBeNull();
    expect(arena?.querySelector('.phone-hud-timer')).not.toBeNull();
    expect(arena?.querySelector('.phone-hud-damage')).not.toBeNull();
    expect(arena?.querySelector('.player-actor .character-sprite')).not.toBeNull();
    expect(arena?.querySelector('.enemy-actor .character-sprite.orc')).not.toBeNull();
    expect(arena?.querySelector('.phone-arena-enemy-text .fighter-name')?.textContent).toContain('The Orc');
    expect(arena?.querySelector('.phone-arena-enemy-text .threat-tag')?.textContent).toContain('HOSTILE');

    const controls = root.querySelector<HTMLElement>('.phone-hud-controls');
    expect(controls?.querySelector('[data-action="toggle-phone-items"]')).not.toBeNull();
    expect(controls?.querySelector('[data-action="toggle-phone-spells"]')).not.toBeNull();
    expect(controls?.querySelector('.mini-player')).not.toBeNull();

    expect(root.querySelector('.center-column .board')).not.toBeNull();
    expect(root.querySelector('.center-column .keyboard')).not.toBeNull();

    expect(root.querySelector('.battle-rail')).toBeNull();
    expect(root.querySelector('.side-panel')).toBeNull();
    expect(root.querySelector('.side-panel .spells-section')).toBeNull();
    expect(root.querySelector('.items-panel')).toBeNull();
    expect(root.querySelector('.mobile-spells-tab')).toBeNull();
    expect(root.querySelector('.mobile-item-tab')).toBeNull();

    for (const id of ['mobile-timer-root', 'mobile-damage-root', 'mobile-vitals-root']) {
      expect(document.getElementById(id)?.classList.contains('is-visible')).toBe(false);
    }
  });

  it('opens the items dropdown, closes it on an outside tap, and closes after a selection', async () => {
    const root = await boot('phone', 'phone-items-menu', (state) => {
      state.items = [{
        instance: 'i-phone-parrot',
        id: 'evil-parrot',
        data: { readyAt: 0, _suggestions: 0, _roundHints: 0 },
        equipped: true,
      }];
      state.gold = 10;
    });

    root.querySelector<HTMLElement>('[data-action="toggle-phone-items"]')!.click();
    expect(root.querySelector('.phone-items-menu')).not.toBeNull();
    expect(root.querySelector('button[data-action="toggle-phone-items"]')?.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('.phone-items-menu')?.textContent).toContain('Evil Parrot');

    root.querySelector<HTMLElement>('.phone-arena-row')!.click();
    expect(root.querySelector('.phone-items-menu')).toBeNull();
    expect(root.querySelector('button[data-action="toggle-phone-items"]')?.getAttribute('aria-expanded')).toBe('false');

    root.querySelector<HTMLElement>('[data-action="toggle-phone-items"]')!.click();
    expect(root.querySelector('.phone-items-menu')).not.toBeNull();
    const goldBefore = saved()?.gold ?? 0;
    root.querySelector<HTMLElement>('.phone-items-menu [data-action="use"]')!.click();
    expect(root.querySelector('.phone-items-menu')).toBeNull();
    expect(saved()?.gold).toBe(goldBefore - 1);
  });

  it('opens the spells dropdown, lists spells, casts, and closes on select and outside tap', async () => {
    const root = await boot('phone', 'phone-spells-menu', (state) => {
      state.hp = 1;
      state.maxHp = 50;
      state.spells = [
        { instance: 's-phone-heal', id: 'heal' },
        { instance: 's-phone-omen', id: 'omen' },
      ];
    });

    root.querySelector<HTMLElement>('[data-action="toggle-phone-spells"]')!.click();
    const menu = root.querySelector<HTMLElement>('.phone-spells-menu');
    expect(menu).not.toBeNull();
    expect(menu?.querySelectorAll('.spell-card')).toHaveLength(2);

    root.querySelector<HTMLElement>('.phone-spells-menu [data-action="cast"][data-id="s-phone-heal"]')!.click();
    expect(saved()?.hp).toBeGreaterThan(1);
    expect(root.querySelector('.phone-spells-menu')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="toggle-phone-spells"]')!.click();
    expect(root.querySelector('.phone-spells-menu')).not.toBeNull();
    root.querySelector<HTMLElement>('.phone-arena-row')!.click();
    expect(root.querySelector('.phone-spells-menu')).toBeNull();
  });
});

describe('phone top-bar menu', () => {
  it('collapses PAUSE, RULES, and ABANDON behind one accessible menu trigger', async () => {
    const root = await boot('phone', 'phone-top-menu-open');
    const topbar = root.querySelector<HTMLElement>('.topbar')!;
    expect(topbar.querySelector('[data-action="pause"]')).toBeNull();
    expect(topbar.querySelector('[data-action="help"]')).toBeNull();
    expect(topbar.querySelector('[data-action="abandon"]')).toBeNull();

    const trigger = topbar.querySelector<HTMLButtonElement>('[data-action="toggle-phone-top-menu"]')!;
    expect(trigger).not.toBeNull();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe('phone-top-menu');

    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menu = topbar.querySelector<HTMLElement>('.phone-top-menu');
    expect(menu).not.toBeNull();
    expect(menu?.getAttribute('role')).toBe('menu');
    const items = [...menu!.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    expect(items.map((item) => item.dataset.action)).toEqual(['pause', 'help', 'abandon']);
    expect(items.every((item) => item.textContent?.trim().length)).toBe(true);

    root.querySelector<HTMLElement>('.phone-arena-row')!.click();
    expect(topbar.querySelector('.phone-top-menu')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps Pause, Rules, and Abandon behavior working from the menu', async () => {
    const pausedRoot = await boot('phone', 'phone-top-menu-pause');
    pausedRoot.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')!.click();
    pausedRoot.querySelector<HTMLElement>('.phone-top-menu [data-action="pause"]')!.click();
    expect(pausedRoot.querySelector('.pause-overlay')).not.toBeNull();
    expect(pausedRoot.querySelector('.phone-top-menu')).toBeNull();

    const helpRoot = await boot('phone', 'phone-top-menu-rules');
    helpRoot.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')!.click();
    helpRoot.querySelector<HTMLElement>('.phone-top-menu [data-action="help"]')!.click();
    expect(helpRoot.querySelector('.help-screen')).not.toBeNull();

    const abandonRoot = await boot('phone', 'phone-top-menu-abandon');
    abandonRoot.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')!.click();
    abandonRoot.querySelector<HTMLElement>('.phone-top-menu [data-action="abandon"]')!.click();
    const confirm = abandonRoot.querySelector<HTMLElement>('.confirm-modal');
    expect(confirm).not.toBeNull();
    expect(confirm?.textContent).toContain('Abandon this run?');
  });

  it('closes on Escape without pausing and returns focus to the menu trigger', async () => {
    const root = await boot('phone', 'phone-top-menu-escape');
    const trigger = root.querySelector<HTMLButtonElement>('[data-action="toggle-phone-top-menu"]')!;
    trigger.click();
    expect(root.querySelector('.phone-top-menu')).not.toBeNull();
    trigger.focus();

    window.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape',
      code: 'Escape',
      bubbles: true,
    }));
    expect(root.querySelector('.phone-top-menu')).toBeNull();
    expect(root.querySelector('.pause-overlay')).toBeNull();
    expect(root.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')).toBe(document.activeElement);
  });

  it('closes the items and spells dropdowns when the top menu opens', async () => {
    const root = await boot('phone', 'phone-top-menu-exclusive');
    root.querySelector<HTMLElement>('[data-action="toggle-phone-items"]')!.click();
    expect(root.querySelector('.phone-items-menu')).not.toBeNull();
    root.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')!.click();
    expect(root.querySelector('.phone-items-menu')).toBeNull();
    expect(root.querySelector('.phone-top-menu')).not.toBeNull();

    root.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')!.click();
    root.querySelector<HTMLElement>('[data-action="toggle-phone-spells"]')!.click();
    expect(root.querySelector('.phone-spells-menu')).not.toBeNull();
    expect(root.querySelector('.phone-top-menu')).toBeNull();
  });
});

describe('phone bottom item bar', () => {
  it('shows a tappable use button for an equipped onUse item', async () => {
    const root = await boot('phone', 'phone-item-bar-use', (state) => {
      state.items = [{
        instance: 'i-phone-parrot-bar',
        id: 'evil-parrot',
        data: { readyAt: 0, _suggestions: 0, _roundHints: 0 },
        equipped: true,
      }];
      state.gold = 10;
    });

    const bar = root.querySelector<HTMLElement>('.phone-item-bar');
    expect(bar).not.toBeNull();
    const use = bar?.querySelector<HTMLButtonElement>('[data-action="use"]');
    expect(use).not.toBeNull();
    expect(use?.disabled).toBe(false);

    const goldBefore = saved()?.gold ?? 0;
    use!.click();
    expect(saved()?.gold).toBe(goldBefore - 1);
  });

  it('reserves an empty black bar when no equipped item has onUse', async () => {
    const root = await boot('phone', 'phone-item-bar-empty', (state) => {
      state.items = [];
    });

    const bar = root.querySelector<HTMLElement>('.phone-item-bar');
    expect(bar).not.toBeNull();
    expect(bar?.querySelector('[data-action="use"]')).toBeNull();
  });
});

describe('phone attack popup', () => {
  it('appears after a scored word while there is plenty of time, and typing still works', async () => {
    const root = await boot('phone', 'phone-attack-popup');
    typeWord('adieu');
    pressEnter();

    const popup = root.querySelector<HTMLElement>('.fight-attack-popup');
    expect(popup).not.toBeNull();
    expect(popup?.querySelector('.fight-attack-card')).not.toBeNull();

    // The popup never takes over the keyboard: the next letter lands in the board.
    typeWord('c');
    const typed = [...root.querySelectorAll<HTMLElement>('.tile.input .tile-letter')]
      .map((tile) => tile.textContent ?? '')
      .join('');
    expect(typed).toBe('c');

    // Tapping the card dismisses it immediately.
    root.querySelector<HTMLElement>('.fight-attack-card')!.click();
    expect(root.querySelector('.fight-attack-popup')).toBeNull();
  });

  it('only appears for the first two guesses of each round', async () => {
    const root = await boot('phone', 'phone-attack-two-guesses');
    const dismiss = () => root.querySelector<HTMLElement>('.fight-attack-card')!.click();

    typeWord('adieu');
    pressEnter();
    expect(root.querySelector('.fight-attack-popup')).not.toBeNull();
    dismiss();

    typeWord('stony');
    pressEnter();
    expect(root.querySelector('.fight-attack-popup')).not.toBeNull();
    dismiss();

    typeWord('brick');
    pressEnter();
    expect(root.querySelector('.fight-attack-popup')).toBeNull();
  });

  it('does not appear with less than 20 seconds left, and at exactly 20 seconds it still shows', async () => {
    const low = await boot('phone', 'phone-attack-suppressed', (state) => {
      state.round!.remainingMs = 19_000;
    });
    typeWord('adieu');
    pressEnter();
    expect(low.querySelector('.fight-attack-popup')).toBeNull();

    typeWord('c');
    const typed = [...low.querySelectorAll<HTMLElement>('.tile.input .tile-letter')]
      .map((tile) => tile.textContent ?? '')
      .join('');
    expect(typed).toBe('c');

    const edge = await boot('phone', 'phone-attack-edge', (state) => {
      state.round!.remainingMs = 20_000;
    });
    typeWord('adieu');
    pressEnter();
    expect(edge.querySelector('.fight-attack-popup')).not.toBeNull();
    edge.querySelector<HTMLElement>('.fight-attack-card')!.click();
  });
});

describe('phone pause menu letters', () => {
  it('shows collected and purged letters instead of the chronicle', async () => {
    const root = await boot('phone', 'phone-pause-letters', (state) => {
      state.purged = ['e'];
      state.permanentReveals = ['a'];
    });
    root.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')!.click();
    root.querySelector<HTMLElement>('.phone-top-menu [data-action="pause"]')!.click();
    const card = root.querySelector('.pause-card')!;
    expect(card.querySelector('.chronicle')).toBeNull();
    const letters = card.querySelector('.pause-letters');
    expect(letters).not.toBeNull();
    expect(letters?.textContent).toContain('COLLECTED & PURGED');
    expect(letters?.textContent).toContain('A');
    expect(letters?.textContent).toContain('E');
    root.querySelector<HTMLElement>('[data-action="unpause"]')!.click();
  });
});

describe('desktop stays free of the phone fight HUD', () => {
  it('does not render the phone HUD, bottom bar, or attack popup', async () => {
    const root = await boot('desktop', 'phone-desktop', (state) => {
      state.items = [{
        instance: 'i-desktop-parrot',
        id: 'evil-parrot',
        data: { readyAt: 0, _suggestions: 0, _roundHints: 0 },
        equipped: true,
      }];
    });

    expect(root.querySelector('.phone-fight-hud')).toBeNull();
    expect(root.querySelector('.phone-item-bar')).toBeNull();
    expect(root.querySelector('.fight-attack-popup')).toBeNull();
    expect(root.querySelector('.side-panel')).not.toBeNull();
    expect(root.querySelector('.battle-rail')).not.toBeNull();
    expect(root.querySelector('.topbar [data-action="pause"]')).not.toBeNull();
    expect(root.querySelector('.topbar [data-action="help"]')).not.toBeNull();
    expect(root.querySelector('.topbar [data-action="abandon"]')).not.toBeNull();
    expect(root.querySelector('.phone-top-menu-toggle')).toBeNull();

    typeWord('adieu');
    pressEnter();
    expect(root.querySelector('.fight-attack-popup')).toBeNull();
  });
});
