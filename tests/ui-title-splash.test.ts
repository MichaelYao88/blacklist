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

describe('title splash', () => {
  it('shows the splash first, then turns it into a backdrop behind the title card', async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      runs: 3,
      ascension: 1,
      selectedAscension: 0,
      characters: ['runner', 'pathfinder'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;

    const screen = root.querySelector<HTMLElement>('.title-screen');
    expect(screen?.classList.contains('splash')).toBe(true);
    expect(screen?.classList.contains('loaded')).toBe(false);
    expect(root.querySelector('.title-splash .logo')?.textContent).toContain('BLACK');
    expect(root.querySelector('.title-splash .tagline')).not.toBeNull();
    expect(root.querySelector('.title-card [data-action="new-run"]')).not.toBeNull();
    expect(root.querySelector('.title-card .character-picker')).not.toBeNull();

    await new Promise((resolve) => setTimeout(resolve, 2_100));

    const loaded = root.querySelector<HTMLElement>('.title-screen');
    expect(loaded?.classList.contains('loaded')).toBe(true);
    expect(loaded?.classList.contains('splash')).toBe(false);
    expect(root.querySelector('.title-splash .logo')).not.toBeNull();
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
