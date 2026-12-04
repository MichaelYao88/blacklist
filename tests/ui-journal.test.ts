// @vitest-environment happy-dom
import { afterAll, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';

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

describe('The Journal UI', () => {
  it('opens the previous runner page and keeps the hidden rows colorable', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ characters: ['runner', 'tracer'] }));
    const { state } = game.newRun({ seed: 'journal-ui', character: 'tracer' });
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();

    root.querySelector<HTMLElement>('[data-action="open-journal"]')!.click();
    const modal = root.querySelector<HTMLElement>('.journal-modal');
    expect(modal).not.toBeNull();
    const entries = [...modal!.querySelectorAll<HTMLElement>('.journal-entry')];
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.length).toBeLessThanOrEqual(6);
    expect(entries[0].textContent).toContain('ADIEU');
    expect(entries.some((entry) => entry.textContent?.includes('·'))).toBe(true);

    const firstText = modal!.textContent;
    root.querySelector<HTMLElement>('[data-action="dismiss-journal"]')!.click();
    expect(root.querySelector('.journal-modal')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="open-journal"]')!.click();
    expect(root.querySelector('.journal-modal')?.textContent).toBe(firstText);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
