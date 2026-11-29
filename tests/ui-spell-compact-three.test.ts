// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('spell panel with three spells', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    const { state } = game.newRun({ seed: 'spell-compact-three' });
    state.spells = [
      { instance: 's-omen', id: 'omen' },
      { instance: 's-heal', id: 'heal' },
      { instance: 's-restore', id: 'restore' },
    ];
    localStorage.setItem('blacklist.run.v1', game.serialize(state));

    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('keeps full cards with inline descriptions and no compact class', () => {
    const list = root.querySelector<HTMLElement>('.spell-list');
    expect(list).not.toBeNull();
    expect(list?.classList.contains('compact')).toBe(false);
    expect(root.querySelectorAll('.spell-row')).toHaveLength(0);
    const cards = [...root.querySelectorAll<HTMLElement>('.spell-card')];
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.querySelector('p')?.textContent?.trim()).toBeTruthy();
    }
  });
});
