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

function languageButton(root: HTMLElement, language: string): HTMLElement {
  const button = root.querySelector<HTMLElement>(
    `[data-action="language"][data-language="${language}"]`,
  );
  if (!button) throw new Error(`missing ${language} language button`);
  return button;
}

describe('language selection', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('shows a three-way language switch in the title action row', async () => {
    const root = await boot();
    const switchRoot = root.querySelector<HTMLElement>('.language-switch');
    expect(switchRoot).not.toBeNull();
    expect(languageButton(root, 'en').textContent).toContain('ENGLISH');
    expect(languageButton(root, 'es').textContent).toContain('ESPAÑOL · BETA');
    expect(languageButton(root, 'pt').textContent).toContain('PORTUGUÊS · BETA');
    expect(languageButton(root, 'en').getAttribute('aria-pressed')).toBe('true');
  });

  it('starts Spanish runs after selecting the Spanish beta language', async () => {
    const root = await boot();
    languageButton(root, 'es').click();
    expect(readMeta().language).toBe('es');
    expect(root.textContent).toContain('Spanish beta selected');
    expect(languageButton(root, 'es').getAttribute('aria-pressed')).toBe('true');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('es');
  });

  it('starts Portuguese runs after selecting the Portuguese beta language', async () => {
    const root = await boot();
    languageButton(root, 'pt').click();
    expect(readMeta().language).toBe('pt');
    expect(root.textContent).toContain('Portuguese beta selected');
    expect(languageButton(root, 'pt').getAttribute('aria-pressed')).toBe('true');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('pt');
  });

  it('remembers English when switching back', async () => {
    const root = await boot({ language: 'es' });
    languageButton(root, 'en').click();
    expect(readMeta().language).toBe('en');
    expect(languageButton(root, 'en').getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps a saved Portuguese language selected on boot', async () => {
    const root = await boot({ language: 'pt' });
    expect(languageButton(root, 'pt').getAttribute('aria-pressed')).toBe('true');
    expect(root.textContent).toContain('PORTUGUÊS · BETA');
  });

  it('hides Simple Words for non-English languages', async () => {
    const root = await boot({ language: 'pt', simpleWordsUnlocked: true });
    expect(root.querySelector('.simple-words-picker')).toBeNull();
    languageButton(root, 'en').click();
    expect(root.querySelector('.simple-words-picker')).not.toBeNull();
  });
});
