// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('character select', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner', 'pathfinder'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
  });

  it('shows all twelve selectable cards once one character is unlocked and marks locked hints', () => {
    const cards = [...root.querySelectorAll<HTMLElement>('.character-card')];
    expect(cards.map((card) => card.querySelector('.character-name')?.textContent))
      .toEqual([
        'The Soldier',
        'The Curseblade',
        'The Pathfinder',
        'The Purgamist',
        'The Tracer',
        'The Gourmand',
        'The Farmer',
        'The Empty Armor',
        'The Werewolf',
        'The Acolyte',
        'The Bilinguist',
        'The Phoenix',
      ]);
    expect(cards[0].classList.contains('active')).toBe(true);
    expect(cards.filter((card) => card.classList.contains('locked'))).toHaveLength(8);
    expect(cards[1].textContent).toContain('Reach the first draft');
    expect(cards[3].textContent).toContain('Purge the vowels!');
    expect(cards[3].textContent).toContain('Purge 6 letters');
    expect(cards[4].textContent).toContain('The Journal');
    expect(cards[6].textContent).toContain('Win a run');
    expect(cards[7].textContent).toContain('Ascension 1');
    expect(cards[8].textContent).toContain('Beat the game with 2 different characters');
    expect(cards[9].textContent).toContain('Buy the Necronomicon');
    expect(cards[10].textContent).toContain('Bilingualism');
    expect(cards[11].textContent).toContain('Die on the final floor');
    expect((cards[3] as HTMLButtonElement).disabled).toBe(true);

    cards[2].click();
    const updated = [...root.querySelectorAll<HTMLElement>('.character-card')];
    expect(updated[2].classList.contains('active')).toBe(true);
  });

  it('starts the run as the selected character', () => {
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const saved = localStorage.getItem('blacklist.run.v1');
    expect(saved).not.toBeNull();
    expect(game.deserialize(saved!)?.character).toBe('pathfinder');
  });
});
