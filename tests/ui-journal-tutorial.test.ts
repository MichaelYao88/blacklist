// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';
import { readMeta } from '../src/ui/store';

describe('The Journal tutorial', () => {
  let root: HTMLElement;

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ characters: ['runner', 'tracer'] }));
    const { state } = game.newRun({ seed: 'journal-tutorial', character: 'tracer' });
    localStorage.setItem('blacklist.run.v1', game.serialize(state));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
    root.querySelector<HTMLElement>('[data-action="open-journal"]')!.click();
  });

  it('explains the guess logic the first time the journal is opened', () => {
    const layer = root.querySelector<HTMLElement>('.tutorial-layer');
    expect(layer).not.toBeNull();
    expect(layer?.textContent).toContain('A previous runner tried this word.');
    expect(layer?.textContent).toContain('Page 01 is always ADIEU');

    const next = (): void => {
      root.querySelector<HTMLElement>('[data-action="tutorial-next"]')!.click();
    };

    next();
    expect(root.querySelector('.tutorial-layer')?.textContent)
      .toContain('Green letters stay in the same slot.');
    expect(root.querySelector('.tutorial-layer')?.textContent)
      .toContain('A yellow letter always moves');
    expect(root.querySelector('.tutorial-layer')?.textContent)
      .toContain('yellow again in a different wrong slot');
    const sample = root.querySelector<HTMLElement>('.tutorial-sample');
    expect(sample).not.toBeNull();
    expect(sample?.querySelectorAll('.tutorial-sample-row')).toHaveLength(3);
    expect(sample?.querySelectorAll('.tutorial-sample-tile')).toHaveLength(15);
    expect(sample?.querySelectorAll('.tutorial-sample-tile.present').length).toBeGreaterThan(0);
    expect(sample?.querySelectorAll('.tutorial-sample-tile.correct').length).toBeGreaterThan(0);

    next();
    expect(root.querySelector('.tutorial-layer')?.textContent)
      .toContain('After the opening pages, only the tiles remain.');
    expect(root.querySelector('.tutorial-layer')?.textContent)
      .not.toContain('STONY or STORY');

    next();
    expect(root.querySelector('.tutorial-layer')).toBeNull();
    expect(readMeta().tutorialsSeen).toContain('journal');
  });

  it('can replay the journal tutorial from the journal itself', () => {
    root.querySelector<HTMLElement>('[data-action="dismiss-journal"]')!.click();
    root.querySelector<HTMLElement>('[data-action="open-journal"]')!.click();
    expect(root.querySelector('.tutorial-layer')).toBeNull();

    root.querySelector<HTMLElement>('[data-action="replay-tutorial"][data-kind="journal"]')!.click();
    expect(root.querySelector('.tutorial-layer')?.textContent)
      .toContain('A previous runner tried this word.');
  });
});
