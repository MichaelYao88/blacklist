// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('starting a run as The Bilinguist', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      unlockVersion: 2,
      characters: ['runner', 'shotcaller', 'farmer', 'bilinguist'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
  });

  it('shows the partner picker without a round, then begins the run', () => {
    root.querySelector<HTMLElement>('[data-action="character"][data-id="bilinguist"]')!.click();
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();

    expect(root.querySelector('.partner-dialog')).not.toBeNull();
    expect(root.querySelector('.phase-card.partner-setup')?.textContent)
      .toContain('Choose a partner language');
    expect(game.deserialize(localStorage.getItem('blacklist.run.v1')!)?.phase).toBe('round');

    root.querySelector<HTMLElement>('[data-action="choose-partner"]')!.click();

    expect(root.querySelector('.partner-dialog')).toBeNull();
    expect(root.querySelector('.board-panel')).not.toBeNull();
    expect(game.deserialize(localStorage.getItem('blacklist.run.v1')!)?.character)
      .toBe('bilinguist');
  });
});
