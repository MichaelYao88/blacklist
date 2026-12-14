// @vitest-environment happy-dom
import { afterAll, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';
import { readMeta } from '../src/ui/store';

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

async function bootTitle(meta: Record<string, unknown> | null): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  if (meta) localStorage.setItem('blacklist.meta.v1', JSON.stringify(meta));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

describe('6-MODE UI', () => {
  it('hides the 6-MODE row and its note text on a fresh profile', async () => {
    const root = await bootTitle(null);
    expect(root.querySelector('[data-mode="six-mode"]')).toBeNull();
    expect(root.querySelector('[data-action="six-mode"]')).toBeNull();
    expect(root.querySelector('.mode-picker')).toBeNull();
    expect(root.querySelector('.title-options')).toBeNull();
    expect(root.textContent).not.toContain('6-MODE');
    expect(root.textContent?.toLowerCase()).not.toContain('hexile');
    expect(root.textContent?.toLowerCase()).not.toContain('six-letter');
  });

  it('keeps Simple Words visible and working while 6-MODE is locked', async () => {
    const root = await bootTitle({
      simpleWords: false,
      simpleWordsUnlocked: true,
      characters: ['runner'],
    });
    expect(root.querySelector('[data-mode="simple-words"]')).not.toBeNull();
    expect(root.querySelector('[data-mode="six-mode"]')).toBeNull();
    expect(root.textContent).toContain('Simple Words skips');
    expect(root.textContent).not.toContain('6-MODE');
    expect(root.textContent?.toLowerCase()).not.toContain('hexile');
    expect(root.textContent?.toLowerCase()).not.toContain('six-letter');

    root.querySelector<HTMLElement>('[data-action="simple-words"][data-value="on"]')!.click();
    expect(readMeta().simpleWords).toBe(true);
    expect(root.querySelector('[data-mode="simple-words"]')?.textContent).toContain('ON');
  });

  it('exposes the title toggle and renders six-letter boards and journals', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner', 'tracer'],
      sixMode: false,
      sixModeUnlocked: true,
      tutorialsSeen: ['silver', 'shop', 'curse'],
    }));
    const { state } = game.newRun({ seed: 'six-mode-ui', character: 'tracer', sixMode: true });
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;

    const picker = root.querySelector<HTMLElement>('[data-action="six-mode"][data-value="on"]');
    expect(picker).not.toBeNull();
    picker!.click();
    expect(readMeta().sixMode).toBe(true);
    expect(root.querySelector('[data-mode="six-mode"]')?.textContent).toContain('6-MODE');
    expect(root.querySelector('[data-mode="six-mode"]')?.textContent).toContain('ON');

    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();

    const rows = [...root.querySelectorAll<HTMLElement>('.board-row')];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].querySelectorAll('.tile')).toHaveLength(6);

    root.querySelector<HTMLElement>('[data-action="open-journal"]')!.click();
    const modal = root.querySelector<HTMLElement>('.journal-modal');
    expect(modal?.textContent).toContain('ADIEUS');
    expect(modal?.querySelector('.journal-entry')?.querySelectorAll('.journal-tile')).toHaveLength(6);
    expect(root.querySelector('.tutorial-layer')?.textContent)
      .toContain('Page 01 is always ADIEUS');

    root.querySelector<HTMLElement>('[data-action="tutorial-next"]')!.click();
    const sample = root.querySelector<HTMLElement>('.tutorial-sample');
    expect(sample).not.toBeNull();
    expect(sample?.querySelectorAll('.tutorial-sample-row')).toHaveLength(3);
    expect(sample?.querySelectorAll('.tutorial-sample-tile')).toHaveLength(18);
    expect(sample?.querySelectorAll('.tutorial-sample-tile.present').length).toBeGreaterThan(0);
    expect(sample?.querySelectorAll('.tutorial-sample-tile.correct').length).toBeGreaterThan(0);
  });

  it('unlocks 6-MODE when Hexile is taken and persists across reloads', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner', 'shotcaller'],
      tutorialsSeen: ['silver', 'shop', 'curse'],
      sixMode: false,
    }));
    const { state } = game.newRun({ seed: 'hexile-ui-unlock', character: 'runner' });
    state.phase = 'curse';
    state.curse = { options: ['hexile', 'censor'], starting: false };
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;

    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
    root.querySelector<HTMLElement>('[data-action="select-curse"][data-id="hexile"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-curse"]')!.click();

    expect(readMeta().sixModeUnlocked).toBe(true);
    expect(JSON.parse(localStorage.getItem('blacklist.meta.v1')!).sixModeUnlocked).toBe(true);

    stopAppIntervals();
    vi.resetModules();
    const reloaded = await import('../src/ui/store');
    expect(reloaded.readMeta().sixModeUnlocked).toBe(true);
  });

  it('shows the unlocked row and starts a new run in 6-MODE when toggled on', async () => {
    const root = await bootTitle({
      characters: ['runner', 'tracer'],
      sixMode: false,
      sixModeUnlocked: true,
      tutorialsSeen: ['silver', 'shop', 'curse'],
    });
    const picker = root.querySelector<HTMLElement>('[data-action="six-mode"][data-value="on"]');
    expect(picker).not.toBeNull();
    picker!.click();
    expect(readMeta().sixMode).toBe(true);
    expect(root.querySelector('[data-mode="six-mode"]')?.textContent).toContain('ON');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const saved = JSON.parse(localStorage.getItem('blacklist.run.v1')!);
    expect(saved.sixMode).toBe(true);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
