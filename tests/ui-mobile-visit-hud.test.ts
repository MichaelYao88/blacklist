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

function shopState() {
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

function enterShop(state: RunState): RunState {
  state.nodeIndex = 0;
  state.nodes[1] = { kind: 'shop', level: 1 };
  state.phase = 'shop';
  const arrived = game.step(state, { type: 'continue' });
  if (arrived.state.phase === 'shopChoice') {
    return game.step(arrived.state, { type: 'choose', optionId: 'shop' }).state;
  }
  return arrived.state;
}

function forceHappening(state: RunState): RunState {
  state.nodeIndex = 0;
  state.nodes[1] = { kind: 'happening', level: 1 };
  state.phase = 'shop';
  state.shop = shopState();
  return game.step(state, { type: 'continue' }).state;
}

function enterFirstCurse(state: RunState): RunState {
  const curseIndex = state.nodes.findIndex((node) => node.kind === 'curse');
  state.nodeIndex = curseIndex - 1;
  state.phase = 'shop';
  state.shop = shopState();
  return game.step(state, { type: 'continue' }).state;
}

async function boot(
  screen: Screen,
  state: RunState,
  meta?: Record<string, unknown>,
): Promise<HTMLElement> {
  stopAppIntervals();
  setScreenMatchMedia(screen);
  localStorage.clear();
  if (meta) localStorage.setItem('blacklist.meta.v1', JSON.stringify(meta));
  localStorage.setItem('blacklist.run.v1', game.serialize(state));

  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

function expectVisitHud(root: HTMLElement): void {
  expect(root.querySelector('.phone-visit-hud')).not.toBeNull();
  expect(root.querySelector('.phone-hud-map-row .rail-map')).not.toBeNull();
  expect(root.querySelector('.phone-hud-map-row .phone-hud-gold')?.textContent).toContain('🪙');

  const controls = root.querySelector<HTMLElement>('.phone-hud-controls');
  expect(controls?.querySelector('[data-action="toggle-phone-items"]')).not.toBeNull();
  expect(controls?.querySelector('.phone-hud-vitals')).not.toBeNull();
  expect(controls?.querySelector('[data-action="toggle-phone-spells"]')).not.toBeNull();

  expect(root.querySelector('.phone-hud-timer-row')).toBeNull();
  expect(root.querySelector('.phone-item-bar')).toBeNull();
  expect(root.querySelector('.mobile-spells-tab')).toBeNull();
  expect(root.querySelector('.mobile-item-tab')).toBeNull();
}

afterEach(() => {
  stopAppIntervals();
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
  window.matchMedia = originalMatchMedia;
});

describe('phone visit layout', () => {
  it('shows the shared visit HUD on the shop and hides the old rails and tabs', async () => {
    const { state } = game.newRun({ seed: 'phone-visit-shop', character: 'runner' });
    const shop = enterShop(state);
    const root = await boot('phone', shop);

    expectVisitHud(root);
    expect(root.querySelector('.shop-rail')).toBeNull();
    expect(root.querySelector('.side-panel')).toBeNull();
    expect(root.querySelector('.items-panel')).toBeNull();
    expect(root.querySelector('.battle-rail')).toBeNull();

    expect(root.querySelector('.phase-card.shop')).not.toBeNull();
    expect(root.querySelectorAll('.offer-card').length).toBeGreaterThan(0);

    root.querySelector<HTMLElement>('[data-action="toggle-phone-spells"]')!.click();
    expect(root.querySelector('.phone-spells-menu')).not.toBeNull();
    root.querySelector<HTMLElement>('[data-action="toggle-phone-spells"]')!.click();
    expect(root.querySelector('.phone-spells-menu')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="toggle-phone-items"]')!.click();
    expect(root.querySelector('.phone-items-menu')).not.toBeNull();
  });

  it('shows the shared visit HUD on a happening without the battle rail', async () => {
    const { state } = game.newRun({ seed: 'phone-visit-happening', character: 'runner' });
    const happening = forceHappening(state);
    const root = await boot('phone', happening);

    expectVisitHud(root);
    expect(happening.phase).toBe('happening');
    expect(root.querySelector('.battle-rail')).toBeNull();
    expect(root.querySelector('.phase-card.happening')).not.toBeNull();
    expect(root.querySelectorAll('.happening-option').length).toBeGreaterThan(0);
  });

  it('shows the shared visit HUD on the reward picker', async () => {
    const { state } = game.newRun({ seed: 'phone-visit-reward', character: 'runner' });
    state.phase = 'reward';
    state.reward = {
      options: [
        {
          id: 'gold',
          kind: 'gold',
          amount: 5,
          label: '5 gold',
          description: 'A handful of coins.',
        },
        {
          id: 'spell:heal',
          kind: 'spell',
          def: 'heal',
          label: 'Heal',
          description: 'Gain +1 max HP, then heal half of your max HP.',
        },
      ],
      boss: false,
    };
    const root = await boot('phone', state);

    expectVisitHud(root);
    expect(root.querySelector('.battle-rail')).toBeNull();
    expect(root.querySelector('.side-panel')).toBeNull();
    expect(root.querySelector('.phase-card.reward')).not.toBeNull();
    expect(root.querySelectorAll('.reward-card')).toHaveLength(2);
    expect(root.querySelector('.reward .choice-confirm')).not.toBeNull();
  });

  it('shows the shared visit HUD on the post-fight summary with no side cards', async () => {
    const { state } = game.newRun({ seed: 'phone-visit-summary', character: 'runner' });
    state.phase = 'summary';
    state.summary = {
      outcome: 'solved',
      answer: 'crane',
      guesses: 3,
      elapsedMs: 42_000,
      rewardPending: true,
      gold: 7,
    };
    const root = await boot('phone', state);

    expectVisitHud(root);
    expect(root.querySelector('.phone-visit-hud .phone-arena-strip')).not.toBeNull();
    expect(root.querySelector('.battle-rail')).toBeNull();
    expect(root.querySelector('.side-panel')).toBeNull();
    expect(root.querySelector('.items-panel')).toBeNull();
    expect(root.querySelector('.letter-ledger')).toBeNull();

    const card = root.querySelector<HTMLElement>('.phase-card.summary');
    expect(card).not.toBeNull();
    expect(card?.querySelector('.answer-reveal')?.textContent).toContain('CRANE');
    expect(card?.querySelector('.summary-facts')?.textContent).toContain('7');
    expect(card?.querySelector('[data-action="continue"]')?.textContent).toContain('CLAIM REWARD');
  });

  it('shows the shared visit HUD on the shop-or-rest choice', async () => {
    const { state } = game.newRun({ seed: 'phone-visit-shop-choice', character: 'runner' });
    state.phase = 'shopChoice';
    const root = await boot('phone', state);

    expectVisitHud(root);
    expect(root.querySelector('.battle-rail')).toBeNull();
    expect(root.querySelector('.side-panel')).toBeNull();
    expect(root.querySelector('.phase-card.shop-choice')).not.toBeNull();
    expect(root.querySelectorAll('.shop-choice-card')).toHaveLength(2);
  });

  it('shows the shared visit HUD on a curse draft with two cards and a static confirm below', async () => {
    const { state } = game.newRun({ seed: 'phone-visit-curse', character: 'runner' });
    const curse = enterFirstCurse(state);
    const root = await boot('phone', curse, {
      characters: ['runner', 'tracer', 'bilinguist', 'shotcaller'],
      tutorialsSeen: ['shop', 'curse', 'silver', 'journal'],
    });

    expectVisitHud(root);
    expect(curse.phase).toBe('curse');
    expect(root.querySelector('.curse-rail')).toBeNull();
    expect(root.querySelector('.phase-card.curse-draft')).not.toBeNull();
    expect(root.querySelectorAll('.curse-card')).toHaveLength(2);
    expect(root.querySelector('.unlock-overlay')).toBeNull();

    const grid = root.querySelector<HTMLElement>('.curse-draft .curse-grid');
    const confirm = root.querySelector<HTMLElement>('.curse-draft .choice-confirm');
    expect(grid).not.toBeNull();
    expect(confirm).not.toBeNull();
    expect(confirm?.querySelector('[data-action="confirm-curse"]')).not.toBeNull();
    expect(grid!.compareDocumentPosition(confirm!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the shared visit HUD on a boss intro card', async () => {
    const { state } = game.newRun({ seed: 'phone-visit-boss-intro', character: 'runner' });
    state.phase = 'bossIntro';
    state.bossIntro = { boss: 'miniboss' };
    const root = await boot('phone', state, {
      characters: ['runner', 'tracer', 'bilinguist', 'shotcaller'],
      tutorialsSeen: ['shop', 'curse', 'silver', 'journal', 'menus'],
    });

    expectVisitHud(root);
    expect(root.querySelector('.battle-rail')).toBeNull();
    expect(root.querySelector('.side-panel')).toBeNull();
    const card = root.querySelector<HTMLElement>('.phase-card.boss-intro');
    expect(card).not.toBeNull();
    expect(card?.querySelector('.boss-intro-art')).not.toBeNull();
    expect(card?.querySelector('[data-action="continue"]')?.textContent).toContain('FACE IT');
  });
});

describe('phone menus tutorial', () => {
  it('starts on the second fight and explains the item and spell menus', async () => {
    const { state } = game.newRun({ seed: 'phone-menus-tutorial', character: 'runner' });
    state.stats.rounds = 1;
    const root = await boot('phone', state, {
      characters: ['runner', 'tracer', 'bilinguist', 'shotcaller'],
      tutorialsSeen: ['shop', 'curse', 'silver', 'journal'],
    });

    const layer = root.querySelector<HTMLElement>('.tutorial-layer');
    expect(layer).not.toBeNull();
    expect(layer?.textContent).toContain('Your gear is in the top row');
    expect(layer?.textContent).toContain('1 / 2');

    layer?.querySelector<HTMLElement>('[data-action="tutorial-next"]')!.click();
    expect(root.querySelector('.tutorial-layer')?.textContent).toContain('Spells are your actions');
  });

  it('stays away on the first fight and on desktop', async () => {
    const { state: first } = game.newRun({ seed: 'phone-menus-first-fight', character: 'runner' });
    const phone = await boot('phone', first, {
      characters: ['runner', 'tracer', 'bilinguist', 'shotcaller'],
      tutorialsSeen: ['shop', 'curse', 'silver', 'journal'],
    });
    expect(phone.querySelector('.tutorial-layer')).toBeNull();

    const { state: second } = game.newRun({ seed: 'desktop-menus-tutorial', character: 'runner' });
    second.stats.rounds = 1;
    const desktop = await boot('desktop', second, {
      characters: ['runner', 'tracer', 'bilinguist', 'shotcaller'],
      tutorialsSeen: ['shop', 'curse', 'silver', 'journal'],
    });
    expect(desktop.querySelector('.tutorial-layer')).toBeNull();
  });
});

describe('desktop keeps the existing rails instead of the visit HUD', () => {
  it('renders the shop rail and side panel without a phone visit HUD', async () => {
    const { state } = game.newRun({ seed: 'desktop-visit-shop', character: 'runner' });
    const shop = enterShop(state);
    const root = await boot('desktop', shop);

    expect(root.querySelector('.phone-visit-hud')).toBeNull();
    expect(root.querySelector('.phone-hud-map-row')).toBeNull();
    expect(root.querySelector('.shop-rail')).not.toBeNull();
    expect(root.querySelector('.side-panel')).not.toBeNull();
    expect(root.querySelector('.phase-card.shop')).not.toBeNull();
  });

  it('renders the curse rail and side panel without a phone visit HUD', async () => {
    const { state } = game.newRun({ seed: 'desktop-visit-curse', character: 'runner' });
    const curse = enterFirstCurse(state);
    const root = await boot('desktop', curse, {
      characters: ['runner', 'tracer', 'bilinguist', 'shotcaller'],
      tutorialsSeen: ['shop', 'curse', 'silver', 'journal'],
    });

    expect(root.querySelector('.phone-visit-hud')).toBeNull();
    expect(root.querySelector('.curse-rail')).not.toBeNull();
    expect(root.querySelector('.side-panel')).not.toBeNull();
    expect(root.querySelector('.phase-card.curse-draft')).not.toBeNull();
  });
});
