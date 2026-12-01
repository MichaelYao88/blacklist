// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function boot(meta: Record<string, unknown>): Promise<HTMLElement> {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({
    runs: 2,
    characters: ['runner', 'shotcaller', 'purgamist'],
    selectedAscension: 0,
    simpleWordsUnlocked: true,
    ...meta,
  }));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

function selectCharacter(root: HTMLElement, id: string): void {
  root.querySelector<HTMLElement>(`[data-action="character"][data-id="${id}"]`)!.click();
}

describe('Simple Words character compatibility', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  for (const [id, name] of [['shotcaller', 'The Curseblade'], ['purgamist', 'The Purgamist']]) {
    it(`blocks a Simple Words run with ${name}`, async () => {
      const root = await boot({ simpleWords: true });
      selectCharacter(root, id);
      expect(root.querySelector('.simple-words-blocked')?.textContent)
        .toContain('cannot be used with this character');
      root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
      expect(root.querySelector('.toast')?.textContent)
        .toContain('cannot start a run in Simple Words');
      expect(localStorage.getItem('blacklist.run.v1')).toBeNull();
    });

    it(`allows a normal run with ${name}`, async () => {
      const root = await boot({ simpleWords: false });
      selectCharacter(root, id);
      expect(root.querySelector('.simple-words-blocked')).toBeNull();
      root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
      expect(localStorage.getItem('blacklist.run.v1')).not.toBeNull();
    });
  }
});
