// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('spell cap shop', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    const { state } = game.newRun({ seed: 'spell-cap-ui' });
    state.phase = 'shop';
    state.gold = 100;
    state.spells = Array.from({ length: 6 }, (_, index) => ({
      instance: `s-ui-${index}`,
      id: 'heal',
    }));
    state.shop = {
      offers: [
        { id: 'o0', kind: 'spell', def: 'heal', price: 4 },
        { id: 'o1', kind: 'spell', def: 'restore', price: 4 },
        { id: 'o2', kind: 'item', def: 'bloom', price: 7 },
      ],
      rerollCost: 2,
      rerolls: 0,
      purchases: 0,
      visit: 1,
      foodOffers: 0,
      foodsBought: 0,
    };
    localStorage.setItem('blacklist.run.v1', game.serialize(state));

    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('grays out and disables spell offers while spell slots are full', () => {
    const spellCards = [...root.querySelectorAll<HTMLElement>('.offer-card.spell')];
    expect(spellCards).toHaveLength(2);
    for (const card of spellCards) {
      expect(card.classList.contains('unavailable')).toBe(true);
      const button = card.querySelector<HTMLButtonElement>('button[data-action="buy"]');
      expect(button?.disabled).toBe(true);
      expect(button?.title).toBe('Spell slots full (6/6).');
    }

    const itemCard = [...root.querySelectorAll<HTMLElement>('.offer-card.item')]
      .find((card) => card.textContent?.includes('Bloom'));
    expect(itemCard?.classList.contains('unavailable')).toBe(false);
    expect(itemCard?.querySelector<HTMLButtonElement>('button[data-action="buy"]')?.disabled)
      .toBe(false);
  });
});
