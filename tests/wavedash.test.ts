// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function loadHelper() {
  vi.resetModules();
  return import('../src/ui/wavedash');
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
