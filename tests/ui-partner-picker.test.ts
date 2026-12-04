// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';
import type { LanguageCode, RunState } from '../src/game';

async function bootWithState(state: RunState): Promise<HTMLElement> {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({
    runs: 2,
    characters: ['runner', 'shotcaller'],
    selectedAscension: 0,
    language: 'en',
  }));
  localStorage.setItem('blacklist.run.v1', game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  const resume = root.querySelector<HTMLElement>('[data-action="resume"]');
  if (!resume) throw new Error('missing CONTINUE button');
  resume.click();
  // Flush only a tick so deferred renders run, not the 2.4s title fade.
  await vi.advanceTimersByTimeAsync(0);
  if (root.querySelector('[data-action="resume"]')) {
    throw new Error('resume did not leave the title screen');
  }
  return root;
}

function stateWithPartnerPick(options: LanguageCode[]): RunState {
  const state = game.newRun({ seed: 'partner-picker-ui', character: 'runner' }).state;
  state.curses.push({ id: 'bilingualism', stacks: 1, partners: [] });
  state.partnerPick = {
    curse: 'bilingualism',
    options,
    then: 'none',
  };
  return state;
}

function partnerDialog(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-partner-picker]');
}

function partnerOptions(root: HTMLElement): HTMLElement[] {
  return [...(partnerDialog(root)?.querySelectorAll<HTMLElement>('.partner-option') ?? [])];
}

describe('mandatory curse partner picker', () => {
  beforeEach(() => {
    // Keep splash / fade timers fake so a previous test's title animation
    // cannot later overwrite this test's #app DOM.
    vi.useFakeTimers();
    vi.clearAllTimers();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('renders only the eligible languages and focuses the first option', async () => {
    const root = await bootWithState(stateWithPartnerPick(['es', 'pt', 'nl']));
    expect(partnerDialog(root)).not.toBeNull();
    expect(partnerOptions(root)).toHaveLength(3);
    expect(partnerOptions(root).map((button) => button.dataset.language)).toEqual(['es', 'pt', 'nl']);
    expect(document.activeElement).toBe(partnerOptions(root)[0]);
  });

  it('cannot be dismissed with Escape or a backdrop click', async () => {
    const root = await bootWithState(stateWithPartnerPick(['es', 'pt', 'nl']));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    expect(partnerDialog(root)).not.toBeNull();

    partnerDialog(root)?.querySelector<HTMLElement>('.language-dialog-backdrop')?.click();
    expect(partnerDialog(root)).not.toBeNull();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', bubbles: true }));
    expect(partnerDialog(root)).not.toBeNull();
  });

  it('traps Tab focus inside the options', async () => {
    const root = await bootWithState(stateWithPartnerPick(['es', 'pt', 'nl']));
    const options = partnerOptions(root);
    options[0].focus();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', code: 'Tab', shiftKey: true, bubbles: true }));
    expect(document.activeElement).toBe(options[options.length - 1]);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', code: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(options[0]);
  });

  it('chooses a partner and closes the picker', async () => {
    const root = await bootWithState(stateWithPartnerPick(['es', 'pt', 'nl']));
    partnerOptions(root)[0].click();

    expect(partnerDialog(root)).toBeNull();
    const saved = JSON.parse(localStorage.getItem('blacklist.run.v1')!) as RunState;
    expect(saved.curses[0].partners).toEqual(['es']);
    expect(saved.partnerPick).toBeUndefined();
  });

  it('picks with a number key', async () => {
    const root = await bootWithState(stateWithPartnerPick(['es', 'pt', 'nl']));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', code: 'Digit2', bubbles: true }));
    expect(partnerDialog(root)).toBeNull();
    const saved = JSON.parse(localStorage.getItem('blacklist.run.v1')!) as RunState;
    expect(saved.curses[0].partners).toEqual(['pt']);
  });

  it('shows Trilingualism and both partners after a second pick', async () => {
    const state = game.newRun({ seed: 'partner-picker-second', character: 'runner' }).state;
    state.curses.push({ id: 'bilingualism', stacks: 2, partners: ['es'] });
    state.partnerPick = { curse: 'bilingualism', options: ['pt', 'nl'], then: 'none' };
    const root = await bootWithState(state);
    partnerOptions(root)[0].click();

    const saved = JSON.parse(localStorage.getItem('blacklist.run.v1')!) as RunState;
    expect(saved.curses[0].partners).toEqual(['es', 'pt']);
    const chip = [...root.querySelectorAll<HTMLElement>('.curse-chip')]
      .find((entry) => entry.textContent?.includes('Trilingualism'));
    expect(chip, root.querySelector('.curse-list')?.textContent ?? root.textContent).toBeDefined();
    expect(chip?.dataset.tip).toContain('Partners: Español, Português');
  });

  it('previews Trilingualism on the draft card when one stack is already held', async () => {
    const state = game.newRun({ seed: 'partner-picker-preview', character: 'runner' }).state;
    state.curses.push({ id: 'bilingualism', stacks: 1, partners: ['es'] });
    state.phase = 'curse';
    state.curse = { options: ['bilingualism'], starting: false };
    const root = await bootWithState(state);
    const draft = root.querySelector('.curse-draft');
    expect(draft, 'expected a curse draft after resume').not.toBeNull();
    expect(draft?.textContent).toContain('Trilingualism');
    expect(draft?.textContent).toContain('two chosen languages');
  });
});
