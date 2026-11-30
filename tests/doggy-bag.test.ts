import { describe, expect, it } from 'vitest';
import { game } from '../src/game';
import type { Command, RunState, StepResult } from '../src/game';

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

function absentHints(state: RunState): number {
  return Object.values(state.round?.hints ?? {}).filter((status) => status === 'absent').length;
}

describe('Doggy Bag and the Werewolf kit', () => {
  it('keeps each food reveal for the next two rounds', () => {
    const { state } = game.newRun({ seed: 'doggy-bag-two-rounds', character: 'runner' });
    state.items.push({ instance: 'i-dog', id: 'doggy-bag', data: {}, equipped: true });
    state.phase = 'shop';
    state.gold = 50;
    state.shop = {
      offers: [{ id: 'o0', kind: 'eat', def: 'snack', price: 3 }],
      rerollCost: 2,
      rerolls: 0,
      purchases: 0,
      visit: 0,
      foodOffers: 1,
      foodsBought: 0,
    };

    const eaten = act(state, { type: 'buy', offerId: 'o0' });
    expect(eaten.state.pendingAbsent).toBe(1);
    expect(eaten.state.pendingAbsentLater).toBe(1);

    const first = nextRound(eaten.state);
    expect(absentHints(first.state)).toBe(3); // 2 from Doggy Bag + 1 from the food
    expect(first.state.pendingAbsent).toBe(1);
    expect(first.state.pendingAbsentLater).toBe(0);

    const second = nextRound(first.state);
    expect(absentHints(second.state)).toBe(3);
    expect(second.state.pendingAbsent).toBe(0);
    expect(second.state.pendingAbsentLater).toBe(0);

    const third = nextRound(second.state);
    expect(absentHints(third.state)).toBe(2); // Doggy Bag's normal round-start reveals only
  });

  it('starts the Werewolf with Doggy Bag instead of Thorn Crown', () => {
    const { state } = game.newRun({ seed: 'werewolf-doggy-bag', character: 'werewolf' });
    expect(state.items.some((item) => item.id === 'doggy-bag' && item.equipped)).toBe(true);
    expect(state.items.some((item) => item.id === 'thorn-crown')).toBe(false);
  });
});
