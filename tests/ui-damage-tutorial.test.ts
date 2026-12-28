// @vitest-environment happy-dom
import { afterAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';
import { restoreAppIntervals, stopAppIntervals } from './helpers/appIntervals';

describe('damage tutorial copy', () => {
  let root: HTMLElement;

  afterAll(() => {
    restoreAppIntervals();
  });

  it('uses three scannable bullets that keep the damage and autoguess rules', async () => {
    stopAppIntervals();
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner'],
      damageTutorialDismissed: false,
    }));
    const { state } = game.newRun({ seed: 'damage-tutorial-bullets', character: 'runner' });
    state.round!.answer = 'crane';
    state.round!.guesses = [];
    state.round!.freeLeft = 0;
    state.round!.paidGuesses = 0;
    state.round!.baseDamage = 5;
    state.round!.remainingMs = 60_000;
    state.round!.timerStartMs = 0;
    state.armor = 0;
    state.maxArmor = 0;
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();

    for (const letter of 'slate') {
      root.querySelector<HTMLElement>(`[data-action="key"][data-letter="${letter}"]`)!.click();
    }
    root.querySelector<HTMLElement>('[data-action="submit"]')!.click();

    const modal = root.querySelector<HTMLElement>('.damage-tutorial');
    expect(modal).not.toBeNull();
    const rules = modal?.querySelector<HTMLElement>('.damage-rules');
    expect(rules).not.toBeNull();
    expect(rules?.querySelectorAll('li')).toHaveLength(3);
    const text = rules?.textContent ?? '';
    expect(text).toContain('first guess');
    expect(text).toContain('Hit (HP damage)');
    expect(text).toContain('6th guess');
    expect(text).toContain('autoguesses');
    expect(text).toContain('20th guess');
    expect(text).toContain('Armor absorbs damage first');
    expect(modal?.querySelectorAll('p.muted')).toHaveLength(0);
    expect(modal?.querySelector('[data-action="toggle-damage-tutorial-mute"]')).not.toBeNull();
    expect(modal?.querySelector('[data-action="dismiss-damage-tutorial"]')).not.toBeNull();
  });
});
