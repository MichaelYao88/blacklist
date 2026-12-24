// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function loadHelper() {
  vi.resetModules();
  return import('../src/ui/wavedash');
}

function stubDesktopPointer(): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('pointer: fine') || query.includes('hover: hover'),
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

function stubTouchPointer(): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('pointer: coarse') || query.includes('hover: none'),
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

function stubHostname(hostname: string): void {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...window.location, hostname },
  });
}

describe('notifyWavedashLoaded', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls init exactly once when Wavedash.init exists', async () => {
    const init = vi.fn();
    vi.stubGlobal('Wavedash', { init });

    const { notifyWavedashLoaded } = await loadHelper();

    expect(() => notifyWavedashLoaded()).not.toThrow();
    expect(init).toHaveBeenCalledTimes(1);

    expect(() => notifyWavedashLoaded()).not.toThrow();
    expect(init).toHaveBeenCalledTimes(1);
  });

  it('does not throw when Wavedash is absent', async () => {
    vi.stubGlobal('Wavedash', undefined);

    const { notifyWavedashLoaded } = await loadHelper();

    expect(() => notifyWavedashLoaded()).not.toThrow();
  });

  it('does not throw when Wavedash is malformed', async () => {
    const cases = [{ init: 'not-a-function' }, {}, { init: undefined }];

    for (const value of cases) {
      vi.stubGlobal('Wavedash', value);
      const { notifyWavedashLoaded } = await loadHelper();
      expect(() => notifyWavedashLoaded()).not.toThrow();
    }
  });

  it('does not throw when init throws', async () => {
    vi.stubGlobal('Wavedash', {
      init: () => {
        throw new Error('boom');
      },
    });

    const { notifyWavedashLoaded } = await loadHelper();

    expect(() => notifyWavedashLoaded()).not.toThrow();
  });
});

describe('maybeEnterWavedashFullscreen', () => {
  const originalMatchMedia = window.matchMedia;
  const originalRequestFullscreen = document.documentElement.requestFullscreen;

  beforeEach(() => {
    vi.resetModules();
    stubDesktopPointer();
    stubHostname('localhost');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
    document.documentElement.requestFullscreen = originalRequestFullscreen;
  });

  it('asks the Wavedash SDK to enter fullscreen on desktop', async () => {
    const requestFullscreen = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('Wavedash', { init: vi.fn(), requestFullscreen });
    const native = vi.fn(() => Promise.resolve());
    document.documentElement.requestFullscreen = native;

    const { maybeEnterWavedashFullscreen } = await loadHelper();
    maybeEnterWavedashFullscreen();

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(requestFullscreen).toHaveBeenCalledWith(true);
    expect(native).not.toHaveBeenCalled();
  });

  it('falls back to the native Fullscreen API when the SDK has no method', async () => {
    vi.stubGlobal('Wavedash', { init: vi.fn() });
    const native = vi.fn(() => Promise.resolve());
    document.documentElement.requestFullscreen = native;

    const { maybeEnterWavedashFullscreen } = await loadHelper();
    maybeEnterWavedashFullscreen();

    expect(native).toHaveBeenCalledTimes(1);
  });

  it('falls back to native fullscreen when the SDK method throws', async () => {
    vi.stubGlobal('Wavedash', {
      init: vi.fn(),
      requestFullscreen: () => {
        throw new Error('nope');
      },
    });
    const native = vi.fn(() => Promise.resolve());
    document.documentElement.requestFullscreen = native;

    const { maybeEnterWavedashFullscreen } = await loadHelper();
    expect(() => maybeEnterWavedashFullscreen()).not.toThrow();
    expect(native).toHaveBeenCalledTimes(1);
  });

  it('swallows SDK and native rejections', async () => {
    vi.stubGlobal('Wavedash', {
      init: vi.fn(),
      requestFullscreen: () => Promise.reject(new Error('blocked')),
    });
    const { maybeEnterWavedashFullscreen } = await loadHelper();
    expect(() => maybeEnterWavedashFullscreen()).not.toThrow();

    vi.resetModules();
    vi.stubGlobal('Wavedash', { init: vi.fn() });
    document.documentElement.requestFullscreen = () => Promise.reject(new Error('denied'));
    const helper = await loadHelper();
    expect(() => helper.maybeEnterWavedashFullscreen()).not.toThrow();
  });

  it('runs at most once per session', async () => {
    const requestFullscreen = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('Wavedash', { init: vi.fn(), requestFullscreen });

    const { maybeEnterWavedashFullscreen } = await loadHelper();
    maybeEnterWavedashFullscreen();
    maybeEnterWavedashFullscreen();

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('does nothing without Wavedash', async () => {
    vi.stubGlobal('Wavedash', undefined);
    const native = vi.fn(() => Promise.resolve());
    document.documentElement.requestFullscreen = native;

    const { maybeEnterWavedashFullscreen } = await loadHelper();
    maybeEnterWavedashFullscreen();

    expect(native).not.toHaveBeenCalled();
  });

  it('skips touch and mobile pointers', async () => {
    stubTouchPointer();
    const requestFullscreen = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('Wavedash', { init: vi.fn(), requestFullscreen });

    const { maybeEnterWavedashFullscreen } = await loadHelper();
    maybeEnterWavedashFullscreen();

    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it('does not change itch.io or GitHub Pages even if the SDK is present', async () => {
    const requestFullscreen = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('Wavedash', { init: vi.fn(), requestFullscreen });

    stubHostname('html-classic.itch.zone');
    let helper = await loadHelper();
    helper.maybeEnterWavedashFullscreen();
    expect(requestFullscreen).not.toHaveBeenCalled();

    stubHostname('michaelyao88.github.io');
    helper = await loadHelper();
    helper.maybeEnterWavedashFullscreen();
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it('detects a Wavedash CDN host when the SDK has not injected yet', async () => {
    vi.stubGlobal('Wavedash', undefined);
    stubHostname('game.builds.wavedashcdn.com');
    const native = vi.fn(() => Promise.resolve());
    document.documentElement.requestFullscreen = native;

    const { maybeEnterWavedashFullscreen, isWavedashRuntime } = await loadHelper();
    expect(isWavedashRuntime()).toBe(true);
    maybeEnterWavedashFullscreen();
    expect(native).toHaveBeenCalledTimes(1);
  });
});
