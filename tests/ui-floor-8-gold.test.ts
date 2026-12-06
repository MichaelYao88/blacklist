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

async function bootAtLevel(seed: string, level: number): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({ characters: ['runner'] }));
  const { state } = game.newRun({ seed, character: 'runner' });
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
  return root;
}

describe('eighth-floor gold bonus', () => {
  it('promises and grants +7 gold for the next run after a level-8 death', async () => {
    const root = await bootAtLevel('floor-eight-gold', 8);
    type('slate');

    expect(root.querySelector('.over-screen.defeat')).not.toBeNull();
    expect(root.querySelector('.over-gold-bonus')?.textContent).toContain('+7 GOLD');
    expect(readMeta().nextRunGold).toBe(7);

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(readMeta().nextRunGold).toBe(0);
    const saved = JSON.parse(localStorage.getItem('blacklist.run.v1')!);
    expect(saved.gold).toBe(19); // Soldier starts with 12
  });

  it('does not grant anything for a death before level 8', async () => {
    const root = await bootAtLevel('floor-seven-no-gold', 7);
    type('slate');

    expect(root.querySelector('.over-screen.defeat')).not.toBeNull();
    expect(root.querySelector('.over-gold-bonus')).toBeNull();
    expect(readMeta().nextRunGold).toBe(0);
  });

  it('does not grant the bonus when the run is abandoned', async () => {
    const root = await bootAtLevel('floor-eight-abandon', 8);
    root.querySelector<HTMLElement>('[data-action="abandon"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-accept"]')!.click();
    expect(readMeta().nextRunGold).toBe(0);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
