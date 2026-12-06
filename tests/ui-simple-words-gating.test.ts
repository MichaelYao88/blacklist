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

function type(word: string): void {
  for (const letter of word) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: letter, bubbles: true }));
  }
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
}

async function bootDefeat(meta: Record<string, unknown>, level: number): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify(meta));
  const { state } = game.newRun({ seed: `simple-gating-${level}`, character: 'runner' });
  state.level = level;
  state.hp = 1;
  state.maxHp = 1;
  state.armor = 0;
  state.maxArmor = 0;
  state.round!.answer = 'crane';
  state.round!.freeLeft = 0;
  state.round!.baseDamage = 3;
  localStorage.setItem('blacklist.run.v1', game.serialize(state));

  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  root.querySelector<HTMLElement>('[data-action="dismiss-damage-tutorial"]')?.click();
  type('slate');
  return root;
}

describe('Simple Words gating', () => {
  it('hides the title selector until the player has seen the option', async () => {
    stopAppIntervals();
    localStorage.clear();
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;
    expect(root.querySelector('[data-mode="simple-words"]')).toBeNull();
  });

  it('shows the title selector once it is unlocked', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ simpleWordsUnlocked: true }));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;
    expect(root.querySelector('[data-mode="simple-words"]')).not.toBeNull();
  });

  it('does not ask after a death at level 8 or later', async () => {
    const root = await bootDefeat({ simpleWords: false, runs: 4 }, 8);
    expect(root.querySelector('.over-screen.defeat')).not.toBeNull();
    expect(root.querySelector('.simple-words-ask')).toBeNull();
  });

  it('does not ask again within 20 runs', async () => {
    const root = await bootDefeat({ simpleWords: false, runs: 30, simpleWordsUnlocked: true, simpleWordsAskedRun: 15 }, 1);
    expect(root.querySelector('.over-screen.defeat')).not.toBeNull();
    expect(root.querySelector('.simple-words-ask')).toBeNull();
    expect(readMeta().simpleWordsAskedRun).toBe(15);
  });

  it('introduces the option on an early death after the cooldown', async () => {
    const root = await bootDefeat({ simpleWords: false, runs: 30, simpleWordsUnlocked: true, simpleWordsAskedRun: 10 }, 1);
    expect(root.querySelector('.over-screen.defeat')).not.toBeNull();
    expect(root.querySelector('.simple-words-ask')).not.toBeNull();
    expect(readMeta().simpleWordsUnlocked).toBe(true);
    expect(readMeta().simpleWordsAskedRun).toBe(30);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
