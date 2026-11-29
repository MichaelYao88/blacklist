// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('spell panel with four spells', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    const { state } = game.newRun({ seed: 'spell-compact-four' });
    state.spells = [
      { instance: 's-omen', id: 'omen' },
      { instance: 's-heal', id: 'heal' },
      { instance: 's-restore', id: 'restore' },
      { instance: 's-freeze', id: 'time-freeze' },
    ];
    localStorage.setItem('blacklist.run.v1', game.serialize(state));

    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('uses compact rows and moves descriptions into tooltips', () => {
    const list = root.querySelector<HTMLElement>('.spell-list');
    expect(list?.classList.contains('compact')).toBe(true);
    expect(root.querySelectorAll('.spell-card')).toHaveLength(0);
    const rows = [...root.querySelectorAll<HTMLElement>('.spell-row')];
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.querySelector('p')).toBeNull();
      expect(row.getAttribute('tabindex')).toBe('0');
      expect(row.dataset.tip?.trim()).toBeTruthy();
      expect(row.getAttribute('title')?.trim()).toBeTruthy();
      expect(row.getAttribute('aria-label')?.trim()).toBeTruthy();
    }
  });

  it('shows the description tooltip when a compact row is tapped', () => {
    const omen = [...root.querySelectorAll<HTMLElement>('.spell-row')]
      .find((row) => row.textContent?.includes('Omen'));
    expect(omen).not.toBeNull();
    omen!.click();
    const tip = document.querySelector<HTMLElement>('.kw-tooltip.visible');
    expect(tip?.textContent).toBe(omen!.dataset.tip);
  });

  it('still casts from a compact row', () => {
    const heal = [...root.querySelectorAll<HTMLElement>('.spell-row')]
      .find((row) => row.textContent?.includes('Heal'));
    const cast = heal?.querySelector<HTMLElement>('[data-action="cast"]');
    expect(cast).not.toBeNull();
    expect(cast?.hasAttribute('disabled')).toBe(false);
    cast!.click();
    const popup = document.querySelector<HTMLElement>('#spell-root .spell-popup');
    expect(popup?.querySelector('.spell-popup-name')?.textContent).toBe('Heal');
  });
});
