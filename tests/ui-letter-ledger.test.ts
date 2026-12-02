// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('letter ledger placement', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    const { state } = game.newRun({ seed: 'letter-ledger', character: 'runner' });
    state.purged = ['z'];
    state.permanentReveals = ['q'];
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  });

  it('puts collected and purged letters in the left rail under items', () => {
    const rail = root.querySelector<HTMLElement>('.rail-column')!;
    const items = rail.querySelector<HTMLElement>('.items-panel');
    const ledger = rail.querySelector<HTMLElement>('.letter-ledger');
    expect(items).not.toBeNull();
    expect(ledger).not.toBeNull();
    expect(items!.compareDocumentPosition(ledger!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(ledger?.textContent).toContain('COLLECTED LETTERS');
    expect(ledger?.textContent).toContain('Q');
    expect(ledger?.textContent).toContain('PURGED');
    expect(ledger?.textContent).toContain('Z');
  });

  it('does not duplicate the ledger in the right side panel', () => {
    const side = root.querySelector<HTMLElement>('.side-panel')!;
    expect(side.querySelector('.letter-ledger')).toBeNull();
    expect(side.textContent).not.toContain('COLLECTED LETTERS');
    expect(side.textContent).not.toContain('PURGED');
  });
});
