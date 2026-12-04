// @vitest-environment happy-dom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const analyticsMocks = vi.hoisted(() => ({
  trackGameLoaded: vi.fn(),
}));

vi.mock('../src/ui/analytics', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/ui/analytics')>();
  return { ...actual, trackGameLoaded: analyticsMocks.trackGameLoaded };
});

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

function pressSkip(key = 'Enter'): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
}

function setReducedMotion(reduced: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

async function loadTitle(meta: Record<string, unknown>): Promise<HTMLElement> {
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify(meta));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

function titleScreen(root: HTMLElement): HTMLElement {
  return root.querySelector<HTMLElement>('.title-screen') as HTMLElement;
}

describe('cinematic title splash', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(async () => {
    const intro = await import('../src/ui/introSplash');
    intro.dismissIntroSplash();
    stopAppIntervals();
    vi.useRealTimers();
    vi.restoreAllMocks();
    setReducedMotion(false);
    analyticsMocks.trackGameLoaded.mockClear();
  });

  it('has no tap gate and skips the pan into the title fade, not the menu', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    const root = await loadTitle({
      runs: 3,
      ascension: 1,
      selectedAscension: 0,
      characters: ['runner', 'pathfinder'],
    });

    expect(analyticsMocks.trackGameLoaded).toHaveBeenCalledWith(false, 3);
    expect(titleScreen(root).classList.contains('splash')).toBe(false);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);
    expect(root.querySelector('.title-card [data-action="new-run"]')).not.toBeNull();

    const intro = document.querySelector<HTMLElement>('.intro-splash');
    expect(intro).not.toBeNull();
    expect(intro?.dataset.character).toBe('curseblade');
    expect(intro?.textContent).not.toContain('Tap to begin');
    expect(intro?.querySelector('[data-intro-tap]')).toBeNull();
    expect(intro?.querySelector('[data-intro-title]')).toBeNull();
    const hero = intro?.querySelector<HTMLImageElement>('[data-intro-hero]');
    expect(hero?.alt).toContain('Curseblade');
    expect(hero?.getAttribute('src')).toContain('scene-curseblade');
    const wind = intro?.querySelector<HTMLElement>('[data-intro-wind]');
    expect(wind?.style.getPropertyValue('mask-image')).toContain('wind-curseblade');

    pressSkip();
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(titleScreen(root).classList.contains('splash')).toBe(true);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);

    vi.advanceTimersByTime(2000);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);

    pressSkip();
    expect(titleScreen(root).classList.contains('loaded')).toBe(true);
    expect(titleScreen(root).classList.contains('splash')).toBe(false);
    expect(document.querySelector('.intro-splash')).toBeNull();
  });

  it('can choose the Pathfinder hero and its splash assets', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.8);
    await loadTitle({
      runs: 3,
      ascension: 1,
      selectedAscension: 0,
      characters: ['runner', 'pathfinder'],
    });

    const intro = document.querySelector<HTMLElement>('.intro-splash');
    expect(intro).not.toBeNull();
    expect(intro?.dataset.character).toBe('pathfinder');
    const hero = intro?.querySelector<HTMLImageElement>('[data-intro-hero]');
    expect(hero?.alt).toContain('Pathfinder');
    expect(hero?.getAttribute('src')).toContain('scene-pathfinder');
    const wind = intro?.querySelector<HTMLElement>('[data-intro-wind]');
    expect(wind?.style.getPropertyValue('mask-image')).toContain('wind-pathfinder');
  });

  it('auto-advances to the menu only after 2400ms from the title fade', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    const root = await loadTitle({
      runs: 1,
      ascension: 0,
      selectedAscension: 0,
      characters: ['runner'],
    });

    pressSkip();
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(titleScreen(root).classList.contains('splash')).toBe(true);

    vi.advanceTimersByTime(2000);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);
    expect(document.querySelector('.intro-splash')).toBeNull();

    vi.advanceTimersByTime(400);
    expect(titleScreen(root).classList.contains('loaded')).toBe(true);
    expect(titleScreen(root).classList.contains('splash')).toBe(false);
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(root.querySelector('.title-card [data-action="new-run"]')).not.toBeNull();
  });

  it('starts reduced motion at the title fade and still auto-advances after 2400ms', async () => {
    setReducedMotion(true);
    vi.spyOn(Math, 'random').mockReturnValue(0.8);
    const root = await loadTitle({
      runs: 1,
      ascension: 0,
      selectedAscension: 0,
      characters: ['runner'],
    });

    expect(analyticsMocks.trackGameLoaded).toHaveBeenCalledWith(false, 1);
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(titleScreen(root).classList.contains('splash')).toBe(true);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);

    vi.advanceTimersByTime(2000);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);

    vi.advanceTimersByTime(400);
    expect(titleScreen(root).classList.contains('loaded')).toBe(true);
    expect(document.querySelector('.intro-splash')).toBeNull();
  });

  it('does not replay the cinematic when returning to the title from another screen', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    const root = await loadTitle({
      runs: 2,
      ascension: 0,
      selectedAscension: 0,
      characters: ['runner'],
    });

    pressSkip();
    pressSkip();
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(titleScreen(root).classList.contains('loaded')).toBe(true);

    root.querySelector<HTMLElement>('[data-action="help"]')?.click();
    root.querySelector<HTMLElement>('[data-action="back"]')?.click();

    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(titleScreen(root).classList.contains('loaded')).toBe(true);
  });

  it('drops skip listeners when dismissed without entering the menu', async () => {
    const root = await loadTitle({
      runs: 1,
      ascension: 0,
      selectedAscension: 0,
      characters: ['runner'],
    });

    expect(document.querySelector('.intro-splash')).not.toBeNull();
    const intro = await import('../src/ui/introSplash');
    expect(intro.dismissIntroSplash()).toBe(true);
    expect(document.querySelector('.intro-splash')).toBeNull();

    pressSkip();
    vi.advanceTimersByTime(2400);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);
  });

  it('can seek the intro to mid-pan and to the post-flash title fade', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    const root = await loadTitle({
      runs: 1,
      ascension: 0,
      selectedAscension: 0,
      characters: ['runner'],
    });

    const intro = await import('../src/ui/introSplash');
    const overlay = document.querySelector<HTMLElement>('.intro-splash');
    const scene = overlay?.querySelector<HTMLElement>('[data-intro-scene]');
    intro.seekIntroSplash(4);
    expect(document.querySelector('.intro-splash')).not.toBeNull();
    expect(scene?.style.transform).toContain('scale');

    intro.seekIntroSplash(9.08);
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(titleScreen(root).classList.contains('splash')).toBe(true);
    expect(titleScreen(root).classList.contains('loaded')).toBe(false);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
