// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readMeta } from '../src/ui/store';

async function boot(meta: Record<string, unknown> = {}): Promise<HTMLElement> {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({
    runs: 2,
    characters: ['runner'],
    selectedAscension: 0,
    language: 'en',
    ...meta,
  }));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

describe('language selection', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('shows a language button in the title action row', async () => {
    const root = await boot();
    const button = root.querySelector<HTMLElement>('[data-action="language-toggle"]');
    expect(button).not.toBeNull();
    expect(button?.textContent).toContain('LANGUAGE');
    expect(button?.textContent).toContain('ENGLISH');
  });

  it('starts Spanish runs after selecting the beta language', async () => {
    const root = await boot();
    root.querySelector<HTMLElement>('[data-action="language-toggle"]')!.click();
    expect(readMeta().language).toBe('es');
    expect(root.textContent).toContain('Spanish beta selected');
    expect(root.querySelector('[data-action="language-toggle"]')?.textContent)
      .toContain('ESPAÑOL · BETA');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('es');
  });

  it('remembers English when switching back', async () => {
    const root = await boot({ language: 'es' });
    root.querySelector<HTMLElement>('[data-action="language-toggle"]')!.click();
    expect(readMeta().language).toBe('en');
  });
});
