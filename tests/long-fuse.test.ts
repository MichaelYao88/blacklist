import { describe, expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content';
import { game } from '../src/game';
import type { Command, RunState, StepResult } from '../src/game';

function act(state: RunState, cmd: Command): StepResult {
  return game.step(state, cmd);
}

describe('Long Fuse', () => {
  it('is an uncommon character-only item that delays the multiplier', () => {
    const def = ITEM_BY_ID.get('long-fuse');
    expect(def?.name).toBe('Long Fuse');
    expect(def?.rarity).toBe('uncommon');
    expect(def?.unique).toBe(true);
    expect(def?.noSpawn).toBe(true);
    expect(def?.damageRampEarly).toBe(-1);
    expect(def?.description).toContain('1 guess later');
  });

  it('moves the multiplier bar up one guess', () => {
    const { state } = game.newRun({ seed: 'long-fuse-ramp', character: 'runner' });
    state.items.push({ instance: 'i-fuse', id: 'long-fuse', data: {}, equipped: true });
    state.round!.answer = 'crane';
    state.round!.guesses = [];
    state.round!.freeLeft = 0;
    state.round!.baseDamage = 3;
    state.armor = 0;
    state.maxArmor = 0;
    state.hp = 200;
    state.maxHp = 200;

    let current = state;
    const words = ['slate', 'brick', 'plumb', 'chunk', 'vamps', 'fizzy', 'jumpy'];
    const damages: number[] = [];
    for (const word of words) {
      const before = current.hp;
      const result = act(current, { type: 'guess', word });
      damages.push(before - result.state.hp);
      current = result.state;
    }

    expect(damages).toEqual([3, 3, 3, 3, 3, 3, 6]);
  });
});
