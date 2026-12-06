// @vitest-environment happy-dom
import { afterAll, describe, expect, it, vi } from 'vitest';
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

describe('Simple Words title toggle', () => {
  it('defaults off, toggles on, and starts the next run with it enabled', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ simpleWords: false, simpleWordsUnlocked: true }));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;

    const picker = root.querySelector<HTMLElement>('[data-mode="simple-words"]')!;
    expect(picker.textContent).toContain('OFF');
    const buttons = [...picker.querySelectorAll<HTMLElement>('[data-action="simple-words"]')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['ON', 'OFF']);
    expect(buttons[1].classList.contains('active')).toBe(true);

    buttons[0].click();
    expect(readMeta().simpleWords).toBe(true);
    const updated = [...root.querySelectorAll<HTMLElement>('[data-mode="simple-words"] [data-action="simple-words"]')];
    expect(updated[0].classList.contains('active')).toBe(true);
    expect(updated[1].classList.contains('active')).toBe(false);

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(localStorage.getItem('blacklist.run.v1')).toContain('"simpleWords":true');
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
