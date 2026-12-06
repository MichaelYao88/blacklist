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

describe('6-MODE UI', () => {
  it('exposes the title toggle and renders six-letter boards and journals', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner', 'tracer'],
      sixMode: false,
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
    expect(root.textContent).toContain('6-MODE');
    expect(root.textContent).toContain('ON');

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
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
