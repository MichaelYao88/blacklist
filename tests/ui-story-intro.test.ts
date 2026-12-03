// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

async function boot(meta: Record<string, unknown>): Promise<HTMLElement> {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({
    runs: 0,
    characters: ['runner'],
    selectedAscension: 0,
    ...meta,
  }));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

describe('floor 0 story intro', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('shows the intro on the account first run', async () => {
    const root = await boot({ runs: 0 });
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(root.querySelector('.happening.story.intro')).not.toBeNull();
  });

  it('shows the intro on a later run and marks it for the session', async () => {
    const root = await boot({ runs: 2 });
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(root.querySelector('.happening.story.intro')).not.toBeNull();
    expect(root.querySelector('.story-name')?.textContent).toContain('The Soldier');
    expect(root.querySelector('.story-dialogue')?.textContent).toContain('The gate is behind you');
    const begin = root.querySelector<HTMLElement>('[data-action="choose"]');
    expect(begin?.textContent?.trim()).toBe('BEGIN');
    begin!.click();
    expect(sessionStorage.getItem('blacklist.session.intros.v1')).toContain('runner');
  });

  it('does not repeat an intro already seen in the session', async () => {
    sessionStorage.setItem('blacklist.session.intros.v1', JSON.stringify(['runner']));
    const root = await boot({ runs: 2 });
    // boot clears sessionStorage, so set it again after boot.
    sessionStorage.setItem('blacklist.session.intros.v1', JSON.stringify(['runner']));
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(root.querySelector('.happening.story.intro')).toBeNull();
  });
});
