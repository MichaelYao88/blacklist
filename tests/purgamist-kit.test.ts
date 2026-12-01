import { describe, expect, it } from 'vitest';
import { CHARACTERS, ITEM_BY_ID } from '../src/content';
import { game } from '../src/game';
import type { Command, RunState, StepResult } from '../src/game';

function start(seed: string): StepResult {
  return game.newRun({ seed, character: 'purgamist' });
}

function act(state: RunState, cmd: Command): StepResult {
  return game.step(state, cmd);
}

function setAnswer(state: RunState, word: string): void {
  if (!state.round) throw new Error('not in a round');
  state.round.answer = word;
  state.round.guesses = [];
}

describe('Purgamist kit', () => {
  it('adds one merged Soapstone as a free, no-spawn, unique two-use item', () => {
    const soapstone = ITEM_BY_ID.get('soapstone');
    expect(soapstone?.name).toBe('Soapstone');
    expect(soapstone?.price).toBe(0);
    expect(soapstone?.kind).toBe('consumable');
    expect(soapstone?.noSpawn).toBe(true);
    expect(soapstone?.unique).toBe(true);
    expect(soapstone?.useLabel).toBe('PURGE');
    expect(soapstone?.onUse).toBeDefined();
    expect(soapstone?.on?.onInn).toBeDefined();
    expect(soapstone?.uses).toBe(2);
    expect(soapstone?.description).toContain('consumed');
    expect(ITEM_BY_ID.get('travel-inkwell')).toBeUndefined();
  });

  it('starts with the Soapstone, no free purges, and a live round', () => {
    const { state } = start('purgamist-kit-start');
    expect(state.phase).toBe('round');
    expect(state.level).toBe(1);
    expect(state.pendingPurge).toBe(0);
    expect(state.round).toBeDefined();
    expect(state.items.some((item) => item.id === 'soapstone' && item.equipped)).toBe(true);
  });

  it('consumes the Soapstone after two chosen purges', () => {
    const { state } = start('purgamist-soapstone');
    setAnswer(state, 'crane');
    const stone = state.items.find((item) => item.id === 'soapstone');
    expect(stone).toBeDefined();

    const first = act(state, { type: 'useItem', instance: stone!.instance });
    expect(first.state.items.some((item) => item.id === 'soapstone')).toBe(true);
    expect(first.state.items.find((item) => item.id === 'soapstone')?.data.uses).toBe(1);
    expect(first.state.pendingPurge).toBe(1);

    const firstPurge = act(first.state, { type: 'purgeLetter', letter: 'z' });
    expect(firstPurge.state.pendingPurge).toBe(0);
    expect(firstPurge.state.purged).toContain('z');

    const second = act(firstPurge.state, { type: 'useItem', instance: stone!.instance });
    expect(second.state.items.some((item) => item.id === 'soapstone')).toBe(false);
    expect(second.state.pendingPurge).toBe(1);

    const secondPurge = act(second.state, { type: 'purgeLetter', letter: 'q' });
    expect(secondPurge.state.pendingPurge).toBe(0);
    expect(secondPurge.state.purged).toContain('q');
  });

  it('purges a random letter when resting at an inn with the Soapstone', () => {
    const { state } = start('purgamist-inn');
    state.nodeIndex = 0;
    state.nodes[1] = { kind: 'shop', level: 1 };
    state.phase = 'shop';
    const arrived = act(state, { type: 'continue' });
    expect(arrived.state.phase).toBe('shopChoice');
    arrived.state.rng = 1; // no shop after resting

    const before = arrived.state.purged.length;
    const rested = act(arrived.state, { type: 'choose', optionId: 'inn' });
    expect(rested.state.purged.length).toBe(before + 1);
    expect(rested.events.some(
      (event) => event.type === 'itemProc'
        && event.item === 'soapstone'
        && event.text.includes('purged'),
    )).toBe(true);
  });

  it('keeps the Soapstone exclusive to the Purgamist', () => {
    for (const character of CHARACTERS) {
      const { state } = game.newRun({ seed: `purgamist-kit-${character.id}`, character: character.id });
      expect(state.items.some((item) => item.id === 'soapstone'), character.id)
        .toBe(character.id === 'purgamist');
    }
  });
});
