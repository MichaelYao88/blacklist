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

async function bootDefeat(): Promise<HTMLElement> {
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({ simpleWords: false }));
  const { state } = game.newRun({ seed: 'simple-defeat-prompt', character: 'runner' });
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

describe('Simple Words defeat prompt', () => {
  it('asks after a loss and enables the mode when accepted', async () => {
    const root = await bootDefeat();
    expect(root.querySelector('.over-screen.defeat')).not.toBeNull();
    const yes = root.querySelector<HTMLElement>('[data-action="simple-words-yes"]');
    expect(yes).not.toBeNull();
    expect(root.querySelector('.simple-words-ask')?.textContent).toContain('Want easier words');

    yes!.click();
    expect(readMeta().simpleWords).toBe(true);
    expect(root.querySelector('.simple-words-ask')).toBeNull();
    expect(root.querySelector('.simple-words-on')?.textContent).toContain('SIMPLE WORDS IS ON');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(localStorage.getItem('blacklist.run.v1')).toContain('"simpleWords":true');
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
