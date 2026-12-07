// @vitest-environment happy-dom
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';
import { readMeta } from '../src/ui/store';

const liveIntervals = new Set<number>();
const realSetInterval = window.setInterval;
window.setInterval = ((handler: () => void, timeout?: number) => {
  const id = realSetInterval(handler, timeout);
  liveIntervals.add(id);
  return id;
}) as typeof window.setInterval;

const realMatchMedia = window.matchMedia;

function setMobileMatchMedia(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: matches && query !== '(max-width: 620px)',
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

function stopAppIntervals(): void {
  for (const id of liveIntervals) window.clearInterval(id);
  liveIntervals.clear();
}

function shopState(seed: string): string {
  const { state } = game.newRun({ seed, character: 'runner' });
  const shopIndex = state.nodes.findIndex((node) => node.kind === 'shop');
  state.nodeIndex = shopIndex;
  state.level = state.nodes[shopIndex]?.level ?? 2;
  state.phase = 'shop';
  state.shop = {
    offers: [],
    rerollCost: 2,
    rerolls: 0,
    purchases: 0,
    visit: 0,
    foodOffers: 0,
    foodsBought: 0,
  };
  return game.serialize(state);
}

function curseState(seed: string): string {
  const { state } = game.newRun({ seed, character: 'runner' });
  const curseIndex = state.nodes.findIndex((node) => node.kind === 'curse');
  state.nodeIndex = curseIndex;
  state.level = state.nodes[curseIndex]?.level ?? 4;
  state.phase = 'curse';
  state.curse = { options: ['censor', 'clock'], starting: false };
  return game.serialize(state);
}

function silverState(seed: string): string {
  const { state } = game.newRun({ seed, character: 'runner' });
  state.curses.push({ id: 'vowel-fog', stacks: 1 });
  state.round!.guesses.push({
    word: 'crane',
    truth: ['absent', 'absent', 'correct', 'absent', 'absent'],
    index: 0,
    free: true,
    by: 'player',
  });
  return game.serialize(state);
}

function silverListState(seed: string): string {
  const { state } = game.newRun({ seed, character: 'runner' });
  state.items.push({ instance: 'i-list', id: 'the-list-glossary', data: {}, equipped: true });
  state.curses.push({ id: 'vowel-fog', stacks: 1 });
  state.round!.guesses.push({
    word: 'crane',
    truth: ['absent', 'absent', 'correct', 'absent', 'absent'],
    index: 0,
    free: true,
    by: 'player',
  });
  return game.serialize(state);
}

async function bootRun(
  save: string,
  mobile = false,
  seen: string[] = [],
): Promise<HTMLElement> {
  stopAppIntervals();
  setMobileMatchMedia(mobile);
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({
    characters: ['runner', 'shotcaller'],
    tutorialsSeen: seen,
  }));
  localStorage.setItem('blacklist.run.v1', save);
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

describe('first-run tutorials', () => {
  beforeAll(() => {
    setMobileMatchMedia(false);
  });

  it('shows the shop tutorial once and marks it seen when skipped', async () => {
    const save = shopState('tutorial-shop');
    const root = await bootRun(save);
    expect(root.querySelector('.tutorial-layer')).not.toBeNull();
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('THE SHOP');
    expect((root.querySelector('.tutorial-card') as HTMLElement).textContent)
      .toContain('1 / 6');

    root.querySelector<HTMLElement>('[data-action="tutorial-skip"]')!.click();
    expect(root.querySelector('.tutorial-layer')).toBeNull();
    expect(readMeta().tutorialsSeen).toContain('shop');

    root.querySelector<HTMLElement>('[data-action="leave"]')?.click();
    const again = await bootRun(save, false, readMeta().tutorialsSeen);
    expect(again.querySelector('.tutorial-layer')).toBeNull();
  });

  it('shows the curse tutorial once and advances through its steps', async () => {
    const root = await bootRun(curseState('tutorial-curse'));
    expect(root.querySelector('.tutorial-layer')).not.toBeNull();
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('CURSE DRAFT');

    root.querySelector<HTMLElement>('[data-action="tutorial-next"]')!.click();
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('WHAT CURSES DO');
    root.querySelector<HTMLElement>('[data-action="tutorial-next"]')!.click();
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('CONFIRM');
    root.querySelector<HTMLElement>('[data-action="tutorial-next"]')!.click();

    expect(root.querySelector('.tutorial-layer')).toBeNull();
    expect(readMeta().tutorialsSeen).toContain('curse');
  });

  it('explains silver tiles the first time they appear', async () => {
    const root = await bootRun(silverState('tutorial-silver'));
    expect(root.querySelector('.tutorial-layer')).not.toBeNull();
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('SILVER TILES');
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('In the word');
    expect(root.querySelector('[data-tutorial="silver-tile"]')).not.toBeNull();

    root.querySelector<HTMLElement>('[data-action="tutorial-next"]')!.click();
    expect(root.querySelector('.tutorial-layer')).toBeNull();
    expect(readMeta().tutorialsSeen).toContain('silver');

    const again = await bootRun(
      silverState('tutorial-silver-again'),
      false,
      readMeta().tutorialsSeen,
    );
    expect(again.querySelector('.tutorial-layer')).toBeNull();
  });

  it('waits for the list modal to close before showing the silver tutorial', async () => {
    const root = await bootRun(silverListState('tutorial-silver-list'), false, ['silver']);
    expect(root.querySelector('.tutorial-layer')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="open-list"]')!.click();
    expect(root.querySelector('.list-modal')).not.toBeNull();

    const meta = JSON.parse(localStorage.getItem('blacklist.meta.v1')!);
    meta.tutorialsSeen = meta.tutorialsSeen.filter((kind: string) => kind !== 'silver');
    localStorage.setItem('blacklist.meta.v1', JSON.stringify(meta));

    root.querySelector<HTMLElement>('[data-action="list-reset"]')!.click();
    expect(root.querySelector('.list-modal')).not.toBeNull();
    expect(root.querySelector('.tutorial-layer')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="dismiss-list"]')!.click();
    expect(root.querySelector('.tutorial-layer')?.textContent).toContain('SILVER TILES');
  });

  it('uses the static illustrated card on mobile', async () => {
    const root = await bootRun(shopState('tutorial-shop-mobile'), true);
    const layer = root.querySelector<HTMLElement>('.tutorial-layer');
    expect(layer?.classList.contains('static')).toBe(true);
    expect(root.querySelector('.tutorial-art')).not.toBeNull();
    expect(root.querySelector('.tutorial-spotlight')).toBeNull();
  });

  it('can replay a tutorial from the help screen', async () => {
    stopAppIntervals();
    setMobileMatchMedia(false);
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ tutorialsSeen: ['shop', 'curse', 'silver'] }));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="help"]')!.click();
    root.querySelector<HTMLElement>('[data-action="replay-tutorial"][data-kind="shop"]')!.click();
    expect(root.querySelector('.tutorial-layer')?.classList.contains('static')).toBe(true);
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('THE SHOP');
  });

  it('can replay the silver tutorial from the help screen', async () => {
    stopAppIntervals();
    setMobileMatchMedia(false);
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ tutorialsSeen: ['shop', 'curse', 'silver'] }));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="help"]')!.click();
    root.querySelector<HTMLElement>('[data-action="replay-tutorial"][data-kind="silver"]')!.click();
    expect(root.querySelector('.tutorial-layer')?.classList.contains('static')).toBe(true);
    expect(root.querySelector('.tutorial-card')?.textContent).toContain('SILVER TILES');
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
  window.matchMedia = realMatchMedia;
});
