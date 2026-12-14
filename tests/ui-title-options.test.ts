// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';

describe('title option row', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      runs: 2,
      ascension: 1,
      selectedAscension: 0,
      simpleWordsUnlocked: true,
      sixModeUnlocked: true,
      characters: ['runner'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
  });

  it('puts Ascension and the run-options selector in the same row', () => {
    const row = root.querySelector<HTMLElement>('.title-options');
    expect(row).not.toBeNull();
    expect(row?.classList.contains('single')).toBe(false);
    expect(row?.querySelector('.ascension-picker')).not.toBeNull();
    expect(row?.querySelector('.mode-picker')).not.toBeNull();
    expect(row?.querySelector('.mode-picker [data-mode="simple-words"]')).not.toBeNull();
    expect(row?.querySelectorAll('[data-action="simple-words"]')).toHaveLength(2);
    expect(row?.querySelectorAll('[data-action="six-mode"]')).toHaveLength(2);
  });

  it('removes the old splash stat strip', () => {
    expect(root.querySelector('.title-facts')).toBeNull();
    expect(root.textContent).not.toContain('curse choices');
    expect(root.textContent).not.toContain('free guess');
  });
});
