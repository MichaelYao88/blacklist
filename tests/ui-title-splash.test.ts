// @vitest-environment happy-dom
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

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

function tap(root: HTMLElement): void {
  root.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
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

describe('cinematic title splash', () => {
  afterEach(async () => {
    const intro = await import('../src/ui/introSplash');
    intro.dismissIntroSplash();
    stopAppIntervals();
    vi.restoreAllMocks();
    analyticsMocks.trackGameLoaded.mockClear();
  });

  it('plays before the menu, skips to Tap to begin, then reveals the loaded title card', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.2);
    const root = await loadTitle({
      runs: 3,
      ascension: 1,
      selectedAscension: 0,
      characters: ['runner', 'pathfinder'],
    });

    expect(analyticsMocks.trackGameLoaded).toHaveBeenCalledWith(false, 3);

    const screen = root.querySelector<HTMLElement>('.title-screen');
    expect(screen?.classList.contains('splash')).toBe(true);
    expect(screen?.classList.contains('loaded')).toBe(false);
    expect(root.querySelector('.title-card [data-action="new-run"]')).not.toBeNull();

    const intro = document.querySelector<HTMLElement>('.intro-splash');
    expect(intro).not.toBeNull();
    expect(intro?.dataset.character).toBe('curseblade');
    const hero = intro?.querySelector<HTMLImageElement>('[data-intro-hero]');
    expect(hero?.alt).toContain('Curseblade');
    expect(hero?.getAttribute('src')).toContain('scene-curseblade');
    const wind = intro?.querySelector<HTMLElement>('[data-intro-wind]');
    expect(wind?.style.getPropertyValue('mask-image')).toContain('wind-curseblade');
    expect(random).toHaveBeenCalled();

    pressSkip();
    expect(intro?.dataset.introState).toBe('ended');
    expect(intro?.querySelector<HTMLElement>('[data-intro-tap]')?.textContent).toBe('Tap to begin');
    expect(root.querySelector('.title-screen.loaded')).toBeNull();

    tap(intro as HTMLElement);
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(root.querySelector('.title-screen')?.classList.contains('loaded')).toBe(true);
    expect(root.querySelector('.title-screen')?.classList.contains('splash')).toBe(false);
    expect(root.querySelector('.title-card [data-action="new-run"]')).not.toBeNull();
  });

  it('jumps straight to the end for reduced motion and still waits for a tap', async () => {
    setReducedMotion(true);
    vi.spyOn(Math, 'random').mockReturnValue(0.8);
    const root = await loadTitle({
      runs: 1,
      ascension: 0,
      selectedAscension: 0,
      characters: ['runner'],
    });

    expect(analyticsMocks.trackGameLoaded).toHaveBeenCalledWith(false, 1);

    const intro = document.querySelector<HTMLElement>('.intro-splash');
    expect(intro).not.toBeNull();
    expect(intro?.classList.contains('intro-splash--reduced')).toBe(true);
    expect(intro?.dataset.character).toBe('soldier');
    expect(intro?.dataset.introState).toBe('ended');
    expect(intro?.querySelector<HTMLImageElement>('[data-intro-hero]')?.alt).toContain('Soldier');
    expect(intro?.querySelector<HTMLElement>('[data-intro-tap]')?.style.opacity).toBe('1');
    expect(root.querySelector('.title-screen')?.classList.contains('loaded')).toBe(false);

    tap(intro as HTMLElement);
    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(root.querySelector('.title-screen')?.classList.contains('loaded')).toBe(true);
  });

  it('does not replay the cinematic when returning to the title from another screen', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2);
    const root = await loadTitle({
      runs: 2,
      ascension: 0,
      selectedAscension: 0,
      characters: ['runner'],
    });

    const intro = document.querySelector<HTMLElement>('.intro-splash');
    pressSkip();
    tap(intro as HTMLElement);
    expect(document.querySelector('.intro-splash')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="help"]')?.click();
    root.querySelector<HTMLElement>('[data-action="back"]')?.click();

    expect(document.querySelector('.intro-splash')).toBeNull();
    expect(root.querySelector('.title-screen')?.classList.contains('loaded')).toBe(true);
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
    expect(root.querySelector('.title-screen')?.classList.contains('loaded')).toBe(false);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
