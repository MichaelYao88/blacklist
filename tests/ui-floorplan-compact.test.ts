// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('compact floor map', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    const { state } = game.newRun({ seed: 'compact-floor', character: 'runner' });
    state.curses = [
      { id: 'the-list', stacks: 1 },
      { id: 'censor', stacks: 1 },
      { id: 'clock', stacks: 1 },
      { id: 'clumsy', stacks: 1 },
      { id: 'weak-plate', stacks: 1 },
    ];
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('collapses the floor map to its count when the blacklist is active or curses exceed four', () => {
    const panel = root.querySelector<HTMLElement>('.floorplan-panel');
    expect(panel).not.toBeNull();
    expect(panel?.classList.contains('collapsed')).toBe(true);
    expect(panel?.getAttribute('tabindex')).toBe('0');
    expect(panel?.querySelector('.rail-level-kicker')?.textContent).toBe('FLOOR');
    expect(panel?.querySelector('.rail-level-value')?.textContent).toContain('1/');
    expect(panel?.querySelector('.rail-map')).not.toBeNull();
  });
});
