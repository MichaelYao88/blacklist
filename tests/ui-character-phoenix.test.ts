// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';
import { readMeta } from '../src/ui/store';

function type(word: string): void {
  for (const letter of word) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: letter, bubbles: true }));
  }
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
}

describe('Phoenix final-floor unlock', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ characters: ['runner'] }));
    const { state } = game.newRun({ seed: 'phoenix-final-floor', character: 'runner' });
    state.nodes[state.nodeIndex] = { kind: 'round', level: 31 };
    state.level = 31;
    state.act = 4;
    state.phase = 'round';
    state.hp = 1;
    state.armor = 0;
    state.round!.answer = 'crane';
    state.round!.guesses = [];
    state.round!.freeLeft = 0;
    state.round!.baseDamage = 20;
    localStorage.setItem('blacklist.run.v1', game.serialize(state));

    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('unlocks The Phoenix after dying on the final floor', () => {
    type('pious');

    expect(readMeta().characters).toContain('phoenix');
    const overlay = root.querySelector<HTMLElement>('.unlock-overlay');
    expect(overlay?.textContent).toContain('The Phoenix');
    expect(overlay?.textContent).toContain('Rise from the ashes.');
  });
});
