// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stopAppIntervals } from './helpers/appIntervals';

function stubDesktopPointer(): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('pointer: fine')
        || query.includes('hover: hover')
        || query.includes('prefers-reduced-motion'),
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

async function bootTitle(): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({
    runs: 2,
    characters: ['runner'],
  }));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('.title-screen')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  return root;
}

describe('Wavedash desktop fullscreen on Play', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    stubDesktopPointer();
  });

  afterEach(() => {
    stopAppIntervals();
    vi.unstubAllGlobals();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
    document.body.innerHTML = '';
  });

  it('requests fullscreen on the first NEW RUN click and not again after Escape-style exit', async () => {
    const requestFullscreen = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('Wavedash', { init: vi.fn(() => true), requestFullscreen });

    const root = await bootTitle();
    const newRun = root.querySelector<HTMLElement>('[data-action="new-run"]');
    expect(newRun).not.toBeNull();
    newRun!.click();

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(requestFullscreen).toHaveBeenCalledWith(true);
    expect(root.querySelector('.board, .happening, .path, .intro-splash')).toBeTruthy();

    document.dispatchEvent(new Event('fullscreenchange'));
    expect(root.querySelector('[data-action="pause"], .happening, .board')).toBeTruthy();
    expect(root.querySelector('.pause-overlay')).toBeNull();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', bubbles: true }));
    root.querySelector<HTMLElement>('[data-action="new-run"]')?.click();
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('does not request fullscreen on itch-style boots without Wavedash', async () => {
    vi.stubGlobal('Wavedash', undefined);
    const native = vi.fn(() => Promise.resolve());
    document.documentElement.requestFullscreen = native;

    const root = await bootTitle();
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();

    expect(native).not.toHaveBeenCalled();
    expect(root.querySelector('.board, .happening, .path, .intro-splash')).toBeTruthy();
  });
});
