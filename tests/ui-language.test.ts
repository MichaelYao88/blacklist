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

  it('shows English and Spanish beta options on the title screen', async () => {
    const root = await boot();
    expect(root.textContent).toContain('LANGUAGE');
    expect(root.querySelector('[data-action="language"][data-language="en"]')).not.toBeNull();
    expect(root.querySelector('[data-action="language"][data-language="es"]')).not.toBeNull();
    expect(root.textContent).toContain('ESPAÑOL · BETA');
  });

  it('starts Spanish runs after selecting the beta language', async () => {
    const root = await boot();
    root.querySelector<HTMLElement>('[data-action="language"][data-language="es"]')!.click();
    expect(readMeta().language).toBe('es');
    expect(root.textContent).toContain('Spanish beta selected');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('es');
  });

  it('remembers English when switching back', async () => {
    const root = await boot({ language: 'es' });
    root.querySelector<HTMLElement>('[data-action="language"][data-language="en"]')!.click();
    expect(readMeta().language).toBe('en');
  });
});
