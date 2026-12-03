import { describe, expect, it } from 'vitest';
import { game } from '../src/game';
import type { RunState } from '../src/core/types';

function hintState(character: string, seed: string): RunState {
  const { state } = game.newRun({ seed, character });
  state.gold = 10;
  state.round!.remainingMs = null;
  state.round!.elapsedMs = 0;
  state.round!.answer = 'crane';
  const item = state.items.find((entry) => entry.id === 'evil-parrot');
  if (!item) throw new Error('expected a parrot');
  item.data.readyAt = 1;
  return state;
}

function suggestion(events: Array<{ type: string; word?: string }>): string | null {
  return events.find((event) => event.type === 'parrotSuggestion')?.word ?? null;
}

describe('Evil Parrot hint costs apply to every owner', () => {
  for (const character of ['runner', 'gourmand']) {
    it(`gives ${character} a free first hint`, () => {
      const state = hintState(character, `parrot-hint-${character}`);
      const ticked = game.step(state, { type: 'tick', dtMs: 2 });
      expect(suggestion(ticked.events)).not.toBeNull();
      expect(ticked.state.gold).toBe(10);
    });
  }

  it('charges the Gourmand the same escalating gold', () => {
    const state = hintState('gourmand', 'parrot-hint-gourmand-cost');
    const first = game.step(state, { type: 'tick', dtMs: 2 });
    expect(first.state.gold).toBe(10);

    const item = first.state.items.find((entry) => entry.id === 'evil-parrot')!;
    item.data.readyAt = 1;
    const second = game.step(first.state, { type: 'tick', dtMs: 2 });
    expect(suggestion(second.events)).not.toBeNull();
    expect(second.state.gold).toBe(9);
    expect(second.events.some(
      (event) => event.type === 'message' && event.text === 'The Evil Parrot swipes 1 gold.',
    )).toBe(true);
  });
});
