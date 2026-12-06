// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readMeta } from '../src/ui/store';

const css = readFileSync('src/style.css', 'utf8');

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

function trigger(root: HTMLElement): HTMLElement {
  const button = root.querySelector<HTMLElement>('[data-action="open-language-picker"]');
  if (!button) throw new Error('missing language trigger');
  return button;
}

function dialog(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-language-dialog]');
}

function openPicker(root: HTMLElement): HTMLElement {
  trigger(root).click();
  const picker = dialog(root);
  if (!picker) throw new Error('language dialog did not open');
  return picker;
}

function languageOption(root: HTMLElement, language: string): HTMLElement {
  const button = dialog(root)?.querySelector<HTMLElement>(
    `[data-action="language"][data-language="${language}"]`,
  );
  if (!button) throw new Error(`missing ${language} language option`);
  return button;
}

function pressEscape(): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
}

describe('title language button', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('puts one Language button in the title action row and shows the current code', async () => {
    const root = await boot();
    const row = root.querySelector<HTMLElement>('.title-actions');
    expect(row).not.toBeNull();
    const button = trigger(root);
    expect(button.parentElement).toBe(row);
    expect(row?.querySelector('.language-switch')).toBeNull();
    expect(row?.querySelectorAll('[data-action="language"]')).toHaveLength(0);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-label')).toBe('Language: English');
    expect(button.textContent).toContain('EN');
  });

  it('opens a labelled, scrollable dialog with seven options and marks the current language', async () => {
    const root = await boot();
    const picker = openPicker(root);
    expect(trigger(root).getAttribute('aria-expanded')).toBe('true');

    const labelled = picker.querySelector('[role="dialog"]');
    expect(labelled).not.toBeNull();
    expect(labelled?.getAttribute('aria-modal')).toBe('true');
    expect(labelled?.getAttribute('aria-labelledby')).toBeTruthy();
    expect(picker.querySelector('.language-option[data-language="en"]')?.textContent).toContain('English');
    expect(picker.querySelector('.language-option[data-language="es"]')?.textContent).toContain('Español (beta)');
    expect(picker.querySelector('.language-option[data-language="pt"]')?.textContent).toContain('Português (beta)');
    expect(picker.querySelector('.language-option[data-language="nl"]')?.textContent).toContain('Nederlands (beta)');
    expect(picker.querySelector('.language-option[data-language="de"]')?.textContent).toContain('Deutsch (beta)');
    expect(picker.querySelector('.language-option[data-language="fr"]')?.textContent).toContain('Français (beta)');
    expect(picker.querySelector('.language-option[data-language="it"]')?.textContent).toContain('Italiano (beta)');
    expect(picker.querySelectorAll('.language-option')).toHaveLength(7);
    expect(css).toMatch(/\.language-options\s*\{[^}]*overflow-y:\s*auto/);

    expect(languageOption(root, 'en').getAttribute('aria-checked')).toBe('true');
    expect(languageOption(root, 'en').classList.contains('selected')).toBe(true);
    expect(languageOption(root, 'es').getAttribute('aria-checked')).toBe('false');
    expect(languageOption(root, 'pt').getAttribute('aria-checked')).toBe('false');
    expect(languageOption(root, 'nl').getAttribute('aria-checked')).toBe('false');
    expect(languageOption(root, 'de').getAttribute('aria-checked')).toBe('false');
    expect(languageOption(root, 'fr').getAttribute('aria-checked')).toBe('false');
    expect(languageOption(root, 'it').getAttribute('aria-checked')).toBe('false');
    expect(document.activeElement).toBe(languageOption(root, 'en'));
  });

  it('starts Spanish runs after choosing Spanish', async () => {
    const root = await boot();
    openPicker(root);
    languageOption(root, 'es').click();

    expect(readMeta().language).toBe('es');
    expect(dialog(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-expanded')).toBe('false');
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Español (beta)');
    expect(trigger(root).textContent).toContain('ES');
    expect(root.textContent).toContain('Spanish beta selected');
    expect(document.activeElement).toBe(trigger(root));

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('es');
  });

  it('starts Portuguese runs after choosing Portuguese', async () => {
    const root = await boot();
    openPicker(root);
    languageOption(root, 'pt').click();

    expect(readMeta().language).toBe('pt');
    expect(dialog(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Português (beta)');
    expect(trigger(root).textContent).toContain('PT');
    expect(root.textContent).toContain('Portuguese beta selected');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('pt');
  });

  it('starts Dutch runs after choosing Dutch', async () => {
    const root = await boot();
    openPicker(root);
    languageOption(root, 'nl').click();

    expect(readMeta().language).toBe('nl');
    expect(dialog(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Nederlands (beta)');
    expect(trigger(root).textContent).toContain('NL');
    expect(root.textContent).toContain('Dutch beta selected');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('nl');
  });

  it('keeps a saved Dutch language selected on boot', async () => {
    const root = await boot({ language: 'nl' });
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Nederlands (beta)');
    expect(trigger(root).textContent).toContain('NL');
    const picker = openPicker(root);
    expect(picker.querySelector('.language-option[data-language="nl"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('starts German runs after choosing German', async () => {
    const root = await boot();
    openPicker(root);
    languageOption(root, 'de').click();

    expect(readMeta().language).toBe('de');
    expect(dialog(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Deutsch (beta)');
    expect(trigger(root).textContent).toContain('DE');
    expect(root.textContent).toContain('German beta selected');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('de');
  });

  it('keeps a saved German language selected on boot', async () => {
    const root = await boot({ language: 'de' });
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Deutsch (beta)');
    expect(trigger(root).textContent).toContain('DE');
    const picker = openPicker(root);
    expect(picker.querySelector('.language-option[data-language="de"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('starts French runs after choosing French', async () => {
    const root = await boot();
    openPicker(root);
    languageOption(root, 'fr').click();

    expect(readMeta().language).toBe('fr');
    expect(dialog(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Français (beta)');
    expect(trigger(root).textContent).toContain('FR');
    expect(root.textContent).toContain('French beta selected');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('fr');
  });

  it('keeps a saved French language selected on boot', async () => {
    const root = await boot({ language: 'fr' });
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Français (beta)');
    expect(trigger(root).textContent).toContain('FR');
    const picker = openPicker(root);
    expect(picker.querySelector('.language-option[data-language="fr"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('starts Italian runs after choosing Italian', async () => {
    const root = await boot();
    openPicker(root);
    languageOption(root, 'it').click();

    expect(readMeta().language).toBe('it');
    expect(dialog(root)).toBeNull();
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Italiano (beta)');
    expect(trigger(root).textContent).toContain('IT');
    expect(root.textContent).toContain('Italian beta selected');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const raw = localStorage.getItem('blacklist.run.v1');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!) as { language?: string };
    expect(state.language).toBe('it');
  });

  it('keeps a saved Italian language selected on boot', async () => {
    const root = await boot({ language: 'it' });
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Italiano (beta)');
    expect(trigger(root).textContent).toContain('IT');
    const picker = openPicker(root);
    expect(picker.querySelector('.language-option[data-language="it"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('remembers English when switching back', async () => {
    const root = await boot({ language: 'es' });
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Español (beta)');
    openPicker(root);
    expect(languageOption(root, 'es').getAttribute('aria-checked')).toBe('true');
    languageOption(root, 'en').click();
    expect(readMeta().language).toBe('en');
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: English');
    expect(trigger(root).textContent).toContain('EN');
  });

  it('keeps a saved Portuguese language selected on boot', async () => {
    const root = await boot({ language: 'pt' });
    expect(trigger(root).getAttribute('aria-label')).toBe('Language: Português (beta)');
    expect(trigger(root).textContent).toContain('PT');
    const picker = openPicker(root);
    expect(picker.querySelector('.language-option[data-language="pt"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('dismisses with Escape without changing the language', async () => {
    const root = await boot({ language: 'es' });
    openPicker(root);
    pressEscape();

    expect(dialog(root)).toBeNull();
    expect(readMeta().language).toBe('es');
    expect(trigger(root).getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger(root));
  });

  it('dismisses with a backdrop click without changing the language', async () => {
    const root = await boot({ language: 'pt' });
    const picker = openPicker(root);
    picker.querySelector<HTMLElement>('.language-dialog-backdrop')!.click();

    expect(dialog(root)).toBeNull();
    expect(readMeta().language).toBe('pt');
    expect(document.activeElement).toBe(trigger(root));
  });

  it('dismisses with the close button without changing the language', async () => {
    const root = await boot({ language: 'en' });
    const picker = openPicker(root);
    picker.querySelector<HTMLElement>('.language-dialog-close')!.click();

    expect(dialog(root)).toBeNull();
    expect(readMeta().language).toBe('en');
    expect(document.activeElement).toBe(trigger(root));
  });

  it('hides Simple Words for non-English languages', async () => {
    const root = await boot({ language: 'pt', simpleWordsUnlocked: true });
    expect(root.querySelector('[data-mode="simple-words"]')).toBeNull();
    openPicker(root);
    languageOption(root, 'en').click();
    expect(root.querySelector('[data-mode="simple-words"]')).not.toBeNull();
  });

  it('hides Simple Words for Dutch', async () => {
    const root = await boot({ language: 'nl', simpleWordsUnlocked: true });
    expect(root.querySelector('[data-mode="simple-words"]')).toBeNull();
  });

  it('hides Simple Words for German', async () => {
    const root = await boot({ language: 'de', simpleWordsUnlocked: true });
    expect(root.querySelector('[data-mode="simple-words"]')).toBeNull();
  });

  it('hides Simple Words for French', async () => {
    const root = await boot({ language: 'fr', simpleWordsUnlocked: true });
    expect(root.querySelector('[data-mode="simple-words"]')).toBeNull();
  });

  it('hides Simple Words for Italian', async () => {
    const root = await boot({ language: 'it', simpleWordsUnlocked: true });
    expect(root.querySelector('[data-mode="simple-words"]')).toBeNull();
  });
});

describe('title action row layout', () => {
  it('keeps the action buttons as one non-wrapping row in markup and CSS', async () => {
    const root = await boot();
    const row = root.querySelector<HTMLElement>('.title-actions');
    expect(row).not.toBeNull();
    const actions = [...row!.children]
      .filter((child): child is HTMLElement => child.matches('button'))
      .map((button) => button.dataset.action);
    expect(actions).toEqual(['new-run', 'help', 'stats', 'open-language-picker']);
    expect(trigger(root).parentElement).toBe(row);

    const titleActionRules = [...css.matchAll(/\.title-actions\s*\{([^}]*)\}/g)]
      .map((match) => match[1]);
    expect(titleActionRules.some((body) => /flex-wrap:\s*nowrap/.test(body))).toBe(true);
    expect(titleActionRules.some((body) => /flex-direction:\s*row/.test(body))).toBe(true);
    expect(titleActionRules.some((body) => /flex-direction:\s*column/.test(body))).toBe(false);

    const overActionRules = [...css.matchAll(/\.over-actions\s*\{([^}]*)\}/g)]
      .map((match) => match[1]);
    expect(overActionRules.some((body) => /flex-direction:\s*column/.test(body))).toBe(true);
    expect(css).not.toContain('.language-switch');
    expect(css).not.toContain('.language-picker');
  });
});
