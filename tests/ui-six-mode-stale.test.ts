// @vitest-environment happy-dom
import { afterAll, describe, expect, it, vi } from 'vitest';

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

vi.mock('../src/ui/store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/ui/store')>();
  return {
    ...actual,
    readMeta: () => ({
      ...actual.readMeta(),
      sixMode: true,
      sixModeUnlocked: false,
    }),
  };
});

describe('6-MODE start guard', () => {
  it('does not start a run in 6-MODE when the unlock flag is false', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner'],
      sixMode: true,
      sixModeUnlocked: false,
      tutorialsSeen: ['silver', 'shop', 'curse'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;

    expect(root.querySelector('[data-mode="six-mode"]')).toBeNull();
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();

    const saved = JSON.parse(localStorage.getItem('blacklist.run.v1')!);
    expect(saved.sixMode).toBe(false);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
