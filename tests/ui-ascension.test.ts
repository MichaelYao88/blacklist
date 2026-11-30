// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';

describe('ascension title UI', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem(
      'blacklist.meta.v1',
      JSON.stringify({
        runs: 2,
        wins: 1,
        bestAct: 5,
        ascension: 2,
        selectedAscension: 1,
        characters: ['runner', 'purgamist'],
        ascensionClears: { runner: [0, 1], purgamist: [2] },
      }),
    );
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
  });

  it('offers every unlocked ascension level and defaults to the highest', () => {
    const buttons = [...root.querySelectorAll<HTMLElement>('[data-action="ascension"]')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual([
      'OFF', '1', '2',
    ]);
    expect(root.textContent).toContain('Ascension 2 unlocked');
    expect(root.querySelector('.ascension-btn.active')?.textContent?.trim()).toBe('2');
  });

  it('stars ascensions cleared with the selected character', () => {
    const level = (value: number) => root.querySelector<HTMLElement>(
      `[data-action="ascension"][data-level="${value}"]`,
    )!;

    expect(level(0).classList.contains('beaten')).toBe(true);
    expect(level(1).classList.contains('beaten')).toBe(true);
    expect(level(2).classList.contains('beaten')).toBe(false);

    root.querySelector<HTMLElement>('[data-action="character"][data-id="purgamist"]')!.click();
    expect(level(0).classList.contains('beaten')).toBe(false);
    expect(level(1).classList.contains('beaten')).toBe(false);
    expect(level(2).classList.contains('beaten')).toBe(true);

    root.querySelector<HTMLElement>('[data-action="character"][data-id="runner"]')!.click();
  });

  it('starts the next run at the selected ascension', () => {
    root.querySelector<HTMLElement>('[data-action="ascension"][data-level="1"]')!.click();
    expect(root.querySelector('.ascension-btn.active')?.textContent?.trim()).toBe('1');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(root.querySelector('.chip-stat.ascension')?.textContent?.trim()).toBe('A1');
    expect(localStorage.getItem('blacklist.run.v1')).toContain('"ascension":1');
  });
});
