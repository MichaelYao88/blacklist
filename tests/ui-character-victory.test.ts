// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';
import { readMeta } from '../src/ui/store';

describe('character unlock on run completion', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner'],
    }));
    const { state } = game.newRun({ seed: 'character-victory', character: 'runner' });
    state.nodes = [{ kind: 'shop', level: 1 }];
    state.nodeIndex = 0;
    state.level = 1;
    state.act = 0;
    state.phase = 'shop';
    state.shop = {
      offers: [],
      rerollCost: 2,
      rerolls: 0,
      purchases: 0,
      visit: 0,
      foodOffers: 0,
      foodsBought: 0,
    };
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('unlocks The Tracer after winning without re-unlocking The Farmer', () => {
    root.querySelector<HTMLElement>('[data-action="continue"]')!.click();
    expect(readMeta().characters).toContain('runner');
    expect(readMeta().characters).toContain('shotcaller');
    expect(readMeta().characters).toContain('farmer');
    expect(readMeta().characters).toContain('tracer');
    expect(readMeta().characters).not.toContain('werewolf');
    expect(readMeta().victoriousCharacters).toEqual(['runner']);

    const overlay = root.querySelector<HTMLElement>('.unlock-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay?.textContent).toContain('NEW CHARACTER UNLOCKED');
    expect(overlay?.textContent).toContain('The Tracer');
    expect(overlay?.textContent).toContain('Someone else already tried.');
  });
});
