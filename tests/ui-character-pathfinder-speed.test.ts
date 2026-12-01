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

describe('Pathfinder speed unlock', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner'],
      damageTutorialDismissed: true,
    }));
    const { state } = game.newRun({ seed: 'pathfinder-speed', character: 'runner' });
    state.hp = 1_000;
    state.maxHp = 1_000;
    state.armor = 0;
    state.maxArmor = 0;
    state.round!.answer = 'crane';
    state.round!.guesses = [];
    state.round!.freeLeft = 0;
    state.round!.baseDamage = 1;
    localStorage.setItem('blacklist.run.v1', game.serialize(state));

    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('unlocks after five player guesses inside one minute', () => {
    for (const word of ['slate', 'brick', 'plumb', 'chunk']) type(word);
    expect(readMeta().characters).not.toContain('pathfinder');

    type('vamps');
    expect(readMeta().characters).toContain('pathfinder');
    expect(root.querySelector<HTMLElement>('.unlock-overlay')?.textContent)
      .toContain('The Pathfinder');
  });
});
