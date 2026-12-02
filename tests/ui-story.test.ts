// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';
import { HAPPENING_BY_ID } from '../src/content';

async function renderRun(
  state: ReturnType<typeof game.newRun>['state'],
  meta: Record<string, unknown> = {},
): Promise<HTMLElement> {
  localStorage.clear();
  localStorage.setItem('blacklist.meta.v1', JSON.stringify({ runs: 2, ...meta }));
  localStorage.setItem('blacklist.run.v1', game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

function storyHappening(id: string) {
  const def = HAPPENING_BY_ID.get(id)!;
  return {
    id,
    options: def.options.map((option) => ({
      id: option.id,
      label: option.label,
      description: option.description,
      outcomes: option.outcomes.map((outcome) => ({
        chancePct: outcome.chancePct,
        text: outcome.text,
      })),
    })),
  };
}

describe('story happening UI', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('renders the character sprite and dialogue options without odds', async () => {
    const { state } = game.newRun({ seed: 'ui-story', character: 'runner', ascension: 1 });
    state.phase = 'happening';
    state.happening = storyHappening('story-runner-a1');
    const root = await renderRun(state);

    expect(root.querySelector('.happening.story')).not.toBeNull();
    expect(root.querySelectorAll('.story-sprite')).toHaveLength(1);
    expect(root.querySelector('.story-dialogue')?.textContent).toContain('tag');
    expect(root.querySelector('.story-options')).not.toBeNull();
    expect(root.querySelector('.story-options .odds')).toBeNull();
    expect(root.querySelector('[data-action="choose"]')?.textContent?.trim()).toBe('CHOOSE');
  });

  it('records a resolved personal scene in meta', async () => {
    const { state } = game.newRun({ seed: 'ui-story-meta', character: 'runner', ascension: 1 });
    state.phase = 'happening';
    state.happening = storyHappening('story-runner-a1');
    const root = await renderRun(state);

    root.querySelector<HTMLElement>('[data-action="choose"]')!.click();
    const meta = JSON.parse(localStorage.getItem('blacklist.meta.v1')!) as {
      storyPersonal: Record<string, string[]>;
    };
    expect(meta.storyPersonal.runner).toContain('story-runner-a1');
  });

  it('shows both sprites for a character meeting', async () => {
    const { state } = game.newRun({ seed: 'ui-pair', character: 'runner' });
    state.phase = 'happening';
    state.happening = storyHappening('pair-runner-shotcaller');
    const root = await renderRun(state);

    expect(root.querySelectorAll('.story-sprite')).toHaveLength(2);
    expect(root.querySelector('.story-stage.two')).not.toBeNull();
    expect(root.querySelector('.story-dialogue')?.textContent).toContain('gate');
    expect(root.querySelector('.happening.story .panel-kicker')?.textContent).toContain('TWO SEARCHES CROSS');
  });

  it('shows the player and the NPC for a mid-quest vignette', async () => {
    const { state } = game.newRun({ seed: 'ui-vignette', character: 'runner' });
    state.phase = 'happening';
    state.happening = storyHappening('vignette-shotcaller-dummy-name');
    const root = await renderRun(state);

    expect(root.querySelectorAll('.story-sprite')).toHaveLength(2);
    expect(root.querySelector('.story-dialogue')?.textContent).toContain('carving a name');
    expect(root.querySelector('.happening.story .panel-kicker')?.textContent).toContain('MID-QUEST');
  });

  it('records a meeting in meta', async () => {
    const { state } = game.newRun({ seed: 'ui-pair-meta', character: 'runner' });
    state.phase = 'happening';
    state.happening = storyHappening('pair-runner-shotcaller');
    const root = await renderRun(state);

    root.querySelector<HTMLElement>('[data-action="choose"]')!.click();
    const meta = JSON.parse(localStorage.getItem('blacklist.meta.v1')!) as {
      storyEncounters: string[];
      storyLastEncounter: string;
    };
    expect(meta.storyEncounters).toContain('pair-runner-shotcaller');
    expect(meta.storyLastEncounter).toBe('pair-runner-shotcaller');
  });
});

describe('Mysterious Room story lines', () => {
  it('shows the finale line, item reaction, and character sprite', async () => {
    const { state } = game.newRun({ seed: 'ui-room-story', character: 'runner' });
    state.phase = 'mysteriousRoom';
    state.level = 24;
    state.nodeIndex = state.nodes.findIndex((node) => node.kind === 'mysteriousRoom');
    state.loreBrought = { 'red-amulet': true };
    const root = await renderRun(state, {
      storyFinaleChoices: { runner: 'carve' },
      mysteriousCounts: { 'red-amulet': 1, 'silver-key': 0, 'nonsensical-map': 0 },
    });

    expect(root.querySelector('.mysterious-sprite')).not.toBeNull();
    expect(root.querySelector('.mysterious-story')?.textContent)
      .toContain('A name is written on the wall');
    expect(root.querySelector('.mysterious-item-line')?.textContent)
      .toContain('It remembers the gate');
  });
});

describe('encounter codex', () => {
  it('shows discovered vignettes and hides the rest', async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      runs: 2,
      storyEncounters: ['vignette-shotcaller-dummy-name'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
    await import('../src/ui/app');
    const root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="stats"]')!.click();

    const codex = root.querySelector<HTMLElement>('.codex-panel');
    expect(codex).not.toBeNull();
    expect(codex?.textContent).toContain('The Name on the Dummy');
    expect(codex?.textContent).toContain('???');
    expect(codex?.textContent).toContain('MID-QUEST');
    expect(codex?.textContent).toContain('TWO SEARCHES CROSS');
  });
});
