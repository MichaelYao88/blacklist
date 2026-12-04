// @vitest-environment happy-dom
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';

const liveIntervals = new Set<number>();
const realSetInterval = window.setInterval;
window.setInterval = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
  const id = realSetInterval(handler, timeout, ...args);
  liveIntervals.add(id);
  return id;
}) as typeof window.setInterval;

function stopAppIntervals(): void {
  for (const id of liveIntervals) window.clearInterval(id);
  liveIntervals.clear();
}

async function renderRun(
  state: ReturnType<typeof game.newRun>['state'],
): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({ runs: 2 }));
  localStorage.setItem('blacklist.run.v1', game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

function expectGenericEnemySvg(root: HTMLElement): void {
  const rail = root.querySelector('.enemy-sprite');
  const svg = rail?.querySelector('svg');
  expect(svg, rail?.innerHTML ?? root.querySelector('.mini-arena')?.outerHTML ?? root.innerHTML.slice(0, 800)).not.toBeNull();
  expect(root.querySelector('img.enemy-still')).toBeNull();
  expect(root.querySelector('.character-sprite.orc')).toBeNull();
}

function stillSrc(root: HTMLElement): string {
  return root.querySelector<HTMLImageElement>('img.enemy-still')?.getAttribute('src') ?? '';
}

describe('enemy stills in the battle rail', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('keeps the animated orc for Act I with no boss', async () => {
    const { state } = game.newRun({ seed: 'still-act-0', character: 'runner' });
    state.act = 0;
    state.phase = 'round';
    state.round!.boss = undefined;

    const root = await renderRun(state);

    expect(root.querySelector('.character-sprite.orc')).not.toBeNull();
    expect(root.querySelector('img.enemy-still')).toBeNull();
  });

  it.each([
    [2, 'ash-revenant', 'The Ash Revenant'],
    [4, 'last-word', 'The Last Word'],
  ])('renders the Act %i still for the %s enemy', async (act, file, label) => {
    const { state } = game.newRun({ seed: `still-act-${act}`, character: 'runner' });
    state.act = act;
    state.phase = 'round';
    state.round!.boss = undefined;

    const root = await renderRun(state);

    const img = root.querySelector<HTMLImageElement>('img.enemy-still');
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toContain(file);
    expect(img!.getAttribute('aria-label')).toBe(label);
    expect(root.querySelector('.character-sprite.orc')).toBeNull();
  });

  it('flips only the Last Word still', async () => {
    const { state } = game.newRun({ seed: 'still-flip', character: 'runner' });
    state.act = 4;
    state.phase = 'round';
    state.round!.boss = undefined;

    const root = await renderRun(state);
    const img = root.querySelector<HTMLImageElement>('img.enemy-still')!;

    expect(img.classList.contains('last-word')).toBe(true);
    expect(img.classList.contains('ash-revenant')).toBe(false);
  });

  it('uses the transparent combat still for a floor-boss round', async () => {
    const { state } = game.newRun({ seed: 'still-floor-boss', character: 'runner' });
    state.phase = 'round';
    state.round!.boss = 'floor-boss';

    const root = await renderRun(state);

    const img = root.querySelector<HTMLImageElement>('img.enemy-still.floor-boss');
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toContain('enemies/floor-boss.png');
    expect(img!.getAttribute('src')).not.toContain('/cards/');
  });

  it('uses the 96x96 card art for the floor-boss intro', async () => {
    const { state } = game.newRun({ seed: 'still-floor-boss-intro', character: 'runner' });
    state.phase = 'bossIntro';
    state.bossIntro = { boss: 'floor-boss' };

    const root = await renderRun(state);

    const introArt = root.querySelector<HTMLImageElement>('.boss-intro-art img.enemy-art-still');
    expect(introArt).not.toBeNull();
    expect(introArt!.getAttribute('src')).toContain('cards/floor-boss');

    const railStill = root.querySelector<HTMLImageElement>('img.enemy-still.floor-boss');
    expect(railStill).not.toBeNull();
    expect(railStill!.getAttribute('src')).toContain('enemies/floor-boss.png');
  });

  it('uses card stills for a curse draft, keeping gauntlet shared for clock', async () => {
    const { state } = game.newRun({ seed: 'still-curse', character: 'runner' });
    state.phase = 'curse';
    state.curse = { options: ['censor', 'clock'], starting: false };

    const root = await renderRun(state);

    const censorArt = root.querySelector<HTMLImageElement>(
      '[data-action="select-curse"][data-id="censor"] .curse-card-art img.enemy-art-still',
    );
    expect(censorArt).not.toBeNull();
    expect(censorArt!.getAttribute('src')).toContain('cards/censor');

    const clockArt = root.querySelector<HTMLImageElement>(
      '[data-action="select-curse"][data-id="clock"] .curse-card-art img.enemy-art-still',
    );
    expect(clockArt).not.toBeNull();
    expect(clockArt!.getAttribute('src')).toContain('cards/gauntlet');
  });

  it('leaves the Hollow Choir on the generic SVG', async () => {
    const { state } = game.newRun({ seed: 'still-choir', character: 'runner' });
    state.act = 1;
    state.level = 9;
    state.phase = 'round';
    state.round!.boss = undefined;

    const root = await renderRun(state);
    expectGenericEnemySvg(root);
  });

  it('leaves the Pale Auditor on the generic SVG', async () => {
    const { state } = game.newRun({ seed: 'still-auditor', character: 'runner' });
    state.act = 3;
    state.phase = 'round';
    state.round!.boss = undefined;

    const root = await renderRun(state);
    expectGenericEnemySvg(root);
  });

  it('leaves the miniboss on the generic SVG', async () => {
    const { state } = game.newRun({ seed: 'still-miniboss', character: 'runner' });
    state.phase = 'round';
    state.round!.boss = 'miniboss';

    const root = await renderRun(state);
    expectGenericEnemySvg(root);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
