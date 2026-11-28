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

describe('Farmer word charms', () => {
  it('makes Onion, Beets and Chard no-spawn charms with their inn values', () => {
    for (const [id, name, word, gain] of [
      ['onion', 'Onion', 'ONION', 2],
      ['beets', 'Beets', 'BEETS', 1],
      ['chard', 'Chard', 'CHARD', 1],
    ] as const) {
      const def = ITEM_BY_ID.get(id);
      expect(def?.name, id).toBe(name);
      expect(def?.price, id).toBe(0);
      expect(def?.noSpawn, id).toBe(true);
      expect(def?.unique, id).toBe(true);
      expect(def?.description, id)
        .toBe(`Guesses ${word} at round start. Sells for ${gain}g more when the farmer uses the inn.`);
      expect(def?.on?.onRoundStart, id).toBeDefined();
      expect(def?.on?.onInn, id).toBeDefined();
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

  it('increases equipped charm sell values at the inn', () => {
    const { state } = start('farmer-charms-inn');
    state.nodeIndex = 0;
    state.nodes[1] = { kind: 'shop', level: 1 };
    state.phase = 'shop';
    const arrived = act(state, { type: 'continue' });
    arrived.state.rng = 1; // no shop after resting

    const before = game.view(arrived.state).items
      .filter((item) => ['onion', 'beets', 'chard'].includes(item.id));
    expect(before).toHaveLength(3);
    expect(before.every((item) => item.sellValue === 0)).toBe(true);

    const rested = act(arrived.state, { type: 'choose', optionId: 'inn' });
    const after = game.view(rested.state).items
      .filter((item) => ['onion', 'beets', 'chard'].includes(item.id));
    const values = new Map(after.map((item) => [item.id, item.sellValue]));
    expect(values.get('onion')).toBe(2);
    expect(values.get('beets')).toBe(1);
    expect(values.get('chard')).toBe(1);
  });
});
