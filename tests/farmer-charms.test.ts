import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content';
import { game } from '../src/game';
import type { Command, RunState, StepResult } from '../src/game';

function start(seed: string, character = 'farmer'): StepResult {
  return game.newRun({ seed, character });
}

function act(state: RunState, cmd: Command): StepResult {
  return game.step(state, cmd);
}

function nextRound(state: RunState): StepResult {
  const index = state.nodeIndex;
  state.nodeIndex = index;
  state.nodes[index + 1] = { kind: 'round', level: state.level + 1 };
  state.phase = 'shop';
  state.shop = {
    offers: [],
    rerollCost: 2,
    rerolls: 0,
    purchases: 0,
    visit: 1,
    foodOffers: 0,
    foodsBought: 0,
  };
  return act(state, { type: 'continue' });
}

function visitShop(state: RunState): StepResult {
  state.nodeIndex = 0;
  state.nodes[1] = { kind: 'shop', level: 1 };
  state.phase = 'shop';
  const arrived = act(state, { type: 'continue' });
  return act(arrived.state, { type: 'choose', optionId: 'shop' });
}

describe('Farmer word charms', () => {
  it('makes Onion, Beets and Chard no-spawn charms that grow at shops', () => {
    for (const [id, name, word] of [
      ['onion', 'Onion', 'ONION'],
      ['beets', 'Beets', 'BEETS'],
      ['chard', 'Chard', 'CHARD'],
    ] as const) {
      const def = ITEM_BY_ID.get(id);
      expect(def?.name, id).toBe(name);
      expect(def?.price, id).toBe(0);
      expect(def?.noSpawn, id).toBe(true);
      expect(def?.unique, id).toBe(true);
      expect(def?.initial, id).toEqual({ shops: 0 });
      expect(def?.description, id)
        .toBe(`Guesses ${word} at round start (fits the row: short pads, long cuts). Starts at 3g sell value; +1g per shop visit.`);
      expect(def?.on?.onRoundStart, id).toBeDefined();
      expect(def?.on?.onShopOpen, id).toBeDefined();
      expect(def?.on?.onInn, id).toBeUndefined();
    }
  });

  it('starts the Farmer with all three charms equipped', () => {
    const { state } = start('farmer-charms');
    for (const id of ['onion', 'beets', 'chard']) {
      expect(state.items.some((item) => item.id === id && item.equipped), id).toBe(true);
    }
  });

  it('autoguesses each charm word at round start', () => {
    for (const word of ['onion', 'beets', 'chard']) {
      const { state } = start(`farmer-charm-${word}`, 'runner');
      state.spells = [];
      state.items.push({ instance: `i-${word}`, id: word, data: {}, equipped: true });
      const next = nextRound(state);
      expect(
        next.state.round?.guesses.some((guess) => guess.by === 'friend' && guess.word === word),
        word,
      ).toBe(true);
    }
  });

  it('starts equipped charms at 3g and adds 1g per shop visit', () => {
    const { state } = start('farmer-charms-shop');
    const valuesFor = (run: RunState) => game.view(run).items
      .filter((item) => ['onion', 'beets', 'chard'].includes(item.id))
      .map((item) => item.sellValue);

    expect(valuesFor(state)).toEqual([3, 3, 3]);

    const first = visitShop(state);
    expect(valuesFor(first.state)).toEqual([4, 4, 4]);

    const second = visitShop(first.state);
    expect(valuesFor(second.state)).toEqual([5, 5, 5]);
  });
});
