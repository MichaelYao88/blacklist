// @vitest-environment happy-dom
import { afterAll, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';

const liveIntervals = new Set<number>();
const realSetInterval = window.setInterval;
window.setInterval = ((handler: () => void, timeout?: number) => {
  const id = realSetInterval(handler, timeout);
  liveIntervals.add(id);
  return id;
}) as typeof window.setInterval;

function stopAppIntervals(): void {
  for (const id of liveIntervals) window.clearInterval(id);
  liveIntervals.clear();
}

async function bootWithSave(): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({ characters: ['runner'] }));
  const { state } = game.newRun({ seed: 'confirm-dialog', character: 'runner' });
  localStorage.setItem('blacklist.run.v1', game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  return document.getElementById('app') as HTMLElement;
}

describe('in-game confirmation dialog', () => {
  it('asks before replacing an active run and cancel keeps it', async () => {
    const root = await bootWithSave();
    const originalSave = localStorage.getItem('blacklist.run.v1');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const modal = root.querySelector<HTMLElement>('.confirm-modal');
    expect(modal).not.toBeNull();
    expect(modal?.textContent).toContain('Your active run will be lost.');

    root.querySelector<HTMLElement>('[data-action="confirm-cancel"]')!.click();
    expect(root.querySelector('.confirm-modal')).toBeNull();
    expect(localStorage.getItem('blacklist.run.v1')).toBe(originalSave);

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-accept"]')!.click();
    expect(root.querySelector('.confirm-modal')).toBeNull();
    expect(localStorage.getItem('blacklist.run.v1')).not.toBe(originalSave);
  });

  it('cancels the replacement prompt with Escape', async () => {
    const root = await bootWithSave();
    const originalSave = localStorage.getItem('blacklist.run.v1');

    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(root.querySelector('.confirm-modal')).not.toBeNull();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape' }));

    expect(root.querySelector('.confirm-modal')).toBeNull();
    expect(localStorage.getItem('blacklist.run.v1')).toBe(originalSave);
  });
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});
