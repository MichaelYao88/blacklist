// @vitest-environment happy-dom
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeSaveCode } from '../src/ui/saveCode';
import { readMeta } from '../src/ui/store';

const META_KEY = 'blacklist.meta.v1';
const RUN_KEY = 'blacklist.run.v1';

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

async function boot(meta?: Record<string, unknown>): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  sessionStorage.clear();
  if (meta) localStorage.setItem(META_KEY, JSON.stringify(meta));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

function sourceCode(meta: Record<string, unknown>): string {
  localStorage.clear();
  localStorage.setItem(META_KEY, JSON.stringify(meta));
  return encodeSaveCode(readMeta());
}

function openSaveCode(root: HTMLElement): void {
  root.querySelector<HTMLElement>('.title-actions [data-action="stats"]')!.click();
  expect(root.querySelector('.save-code-panel')).not.toBeNull();
}

function pasteCode(root: HTMLElement, code: string): void {
  const input = root.querySelector<HTMLTextAreaElement>('[data-save-code-input]')!;
  input.value = code;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

beforeEach(() => {
  stopAppIntervals();
  localStorage.clear();
  sessionStorage.clear();
});

describe('Run History save codes', () => {
  it('lets a fresh player reach Run History and shows both code fields', async () => {
    const root = await boot();
    const stats = root.querySelector<HTMLElement>('.title-actions [data-action="stats"]');
    expect(stats).not.toBeNull();
    expect(stats?.textContent).toContain('STATS');

    openSaveCode(root);
    const exported = root.querySelector<HTMLTextAreaElement>('[data-save-code-export]')!;
    const imported = root.querySelector<HTMLTextAreaElement>('[data-save-code-input]')!;
    expect(exported.readOnly).toBe(true);
    expect(exported.value).toMatch(/^BL1-[A-Za-z0-9_-]+\.[0-9a-f]{8}$/);
    expect(imported.readOnly).toBe(false);
    expect(root.querySelector('[data-action="copy-save-code"]')).not.toBeNull();
    expect(root.querySelector('[data-action="load-save-code"]')).not.toBeNull();
  });

  it('validates before confirmation, preserves pasted text on cancel, and overwrites on accept', async () => {
    const code = sourceCode({
      unlockVersion: 2,
      runs: 9,
      wins: 4,
      ascension: 4,
      sixModeUnlocked: true,
      simpleWordsUnlocked: true,
      cursebladePlayed: true,
      characters: ['runner', 'shotcaller', 'farmer', 'necromancer'],
      victoriousCharacters: ['necromancer'],
      purchases: { necronomicon: 1 },
      purgedCount: 6,
      storyEncounters: ['vignette-runner-gate-count'],
      storyFinaleChoices: { runner: 'carve' },
    });
    const destination = {
      unlockVersion: 2,
      runs: 2,
      wins: 1,
      ascension: 1,
      language: 'de',
      characters: ['runner', 'shotcaller', 'farmer'],
      history: [{
        at: 5,
        result: 'defeat',
        level: 4,
        act: 0,
        curses: ['censor'],
        items: [],
        equippedItems: [],
        goldEarned: 2,
        damageTaken: 3,
        rounds: 1,
        guesses: 2,
        solves: 1,
        solveMs: 50,
        playMs: 100,
      }],
    };
    const root = await boot(destination);
    localStorage.setItem(RUN_KEY, '{"active":true}');
    openSaveCode(root);
    pasteCode(root, code);

    const input = root.querySelector<HTMLTextAreaElement>('[data-save-code-input]')!;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
    expect(root.querySelector('.confirm-modal')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="load-save-code"]')!.click();
    expect(root.querySelector('.confirm-modal')?.textContent).toContain('Active runs, run history and language stay; a mode the code locks is switched off.');
    root.querySelector<HTMLElement>('[data-action="confirm-cancel"]')!.click();
    expect(root.querySelector('.confirm-modal')).toBeNull();
    expect(root.querySelector<HTMLTextAreaElement>('[data-save-code-input]')!.value).toBe(code);
    expect(readMeta().runs).toBe(2);
    expect(localStorage.getItem(RUN_KEY)).toBe('{"active":true}');

    root.querySelector<HTMLElement>('[data-action="load-save-code"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-accept"]')!.click();
    const meta = readMeta();
    expect(meta.runs).toBe(9);
    expect(meta.wins).toBe(4);
    expect(meta.ascension).toBe(4);
    expect(meta.characters).toContain('necromancer');
    expect(meta.sixModeUnlocked).toBe(true);
    expect(meta.simpleWordsUnlocked).toBe(true);
    expect(meta.cursebladePlayed).toBe(true);
    expect(meta.purchases).toEqual({ necronomicon: 1 });
    expect(meta.storyFinaleChoices).toEqual({ runner: 'carve' });
    expect(meta.language).toBe('de');
    expect(meta.history).toHaveLength(1);
    expect(localStorage.getItem(RUN_KEY)).toBe('{"active":true}');
    expect(root.querySelector<HTMLTextAreaElement>('[data-save-code-input]')!.value).toBe('');
    expect(root.querySelector('.save-code-status')?.textContent).toContain('Save code loaded.');
  });

  it('shows a clear error without changing progress or rendering pasted markup', async () => {
    const root = await boot({ runs: 2 });
    openSaveCode(root);
    const bad = '<img src=x onerror="window.__saveCodeXss=1">';
    pasteCode(root, bad);
    root.querySelector<HTMLElement>('[data-action="load-save-code"]')!.click();

    expect(root.querySelector('.confirm-modal')).toBeNull();
    expect(root.querySelector('img[src="x"]')).toBeNull();
    expect(root.querySelector<HTMLTextAreaElement>('[data-save-code-input]')!.value).toBe(bad);
    expect(root.querySelector('.save-code-status')?.textContent).toContain("isn't a valid");
    expect(readMeta().runs).toBe(2);
  });

  it('reports a bad checksum without asking to overwrite', async () => {
    const root = await boot({ runs: 2 });
    openSaveCode(root);
    const code = root.querySelector<HTMLTextAreaElement>('[data-save-code-export]')!.value;
    const damaged = code.slice(0, -1) + (code.endsWith('0') ? '1' : '0');
    pasteCode(root, damaged);
    root.querySelector<HTMLElement>('[data-action="load-save-code"]')!.click();
    expect(root.querySelector('.confirm-modal')).toBeNull();
    expect(root.querySelector('.save-code-status')?.textContent).toContain('damaged or incomplete');
    expect(readMeta().runs).toBe(2);
  });

  it('selects the code when clipboard access is unavailable and reports a successful copy', async () => {
    const root = await boot({ runs: 2 });
    openSaveCode(root);
    const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    try {
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
      root.querySelector<HTMLElement>('[data-action="copy-save-code"]')!.click();
      const exported = root.querySelector<HTMLTextAreaElement>('[data-save-code-export]')!;
      expect(root.querySelector('.save-code-status')?.textContent).toContain('Clipboard access is unavailable');
      expect(document.activeElement).toBe(exported);
      expect(exported.selectionStart).toBe(0);
      expect(exported.selectionEnd).toBe(exported.value.length);

      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      root.querySelector<HTMLElement>('[data-action="copy-save-code"]')!.click();
      await vi.waitFor(() => {
        expect(writeText).toHaveBeenCalledWith(exported.value);
        expect(root.querySelector('.save-code-status')?.textContent).toContain('Save code copied.');
      });
    } finally {
      if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('does not show success when writing the imported progress fails', async () => {
    const code = sourceCode({ runs: 30, wins: 8, characters: ['runner', 'shotcaller', 'farmer', 'phoenix'] });
    const root = await boot({ runs: 2 });
    openSaveCode(root);
    pasteCode(root, code);
    root.querySelector<HTMLElement>('[data-action="load-save-code"]')!.click();

    const setItem = localStorage.setItem.bind(localStorage);
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation((key: string, value: string) => {
      if (key === META_KEY) throw new Error('quota');
      setItem(key, value);
    });
    try {
      root.querySelector<HTMLElement>('[data-action="confirm-accept"]')!.click();
      const status = root.querySelector('.save-code-status')?.textContent ?? '';
      expect(status).toContain('Could not save progress');
      expect(status).not.toContain('Save code loaded.');
      expect(root.querySelector<HTMLTextAreaElement>('[data-save-code-input]')!.value).toBe(code);
      expect(readMeta().runs).toBe(2);
    } finally {
      spy.mockRestore();
    }
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
