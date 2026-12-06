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

async function bootBlacklist(words: string[]): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  const { state } = game.newRun({ seed: `blacklist-hover-${words.length}`, character: 'runner' });
  state.curses.push({ id: 'the-list', stacks: 1 });
  state.blacklist = words;
  state.firstGuesses = words;
  localStorage.setItem('blacklist.run.v1', game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

describe('long blacklist hover', () => {
  it('collapses after five words and shows a hover hint', async () => {
    const root = await bootBlacklist(['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot']);
    const panel = root.querySelector<HTMLElement>('.blacklist-panel');
    expect(panel).not.toBeNull();
    expect(panel?.classList.contains('collapsed')).toBe(true);
    expect(panel?.textContent).toContain('6 · HOVER');
    expect(panel?.getAttribute('tabindex')).toBe('0');
    expect(root.querySelectorAll('.blacklist li')).toHaveLength(6);
  });

  it('stays expanded at five words or fewer', async () => {
    const root = await bootBlacklist(['alpha', 'bravo', 'charlie', 'delta', 'echo']);
    const panel = root.querySelector<HTMLElement>('.blacklist-panel');
    expect(panel).not.toBeNull();
    expect(panel?.classList.contains('collapsed')).toBe(false);
    expect(panel?.textContent).not.toContain('HOVER');
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
