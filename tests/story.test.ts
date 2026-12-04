import { describe, expect, it } from 'vitest';
import { game } from '../src/game';
import type { RunState } from '../src/game';
import { HAPPENING_BY_ID } from '../src/content';
import { INTRO_EVENTS, PERSONAL_EVENTS, STORY_CHARACTERS } from '../src/content/story';
import { PAIR_EVENTS, VIGNETTE_EVENTS } from '../src/content/encounters';

function storyIds(state: RunState): string[] {
  return state.nodes
    .map((node) => node.storyId)
    .filter((id): id is string => typeof id === 'string');
}

function encounterIds(state: RunState): string[] {
  return storyIds(state).filter((id) => id.startsWith('vignette-') || id.startsWith('pair-'));
}

const ALL_ENCOUNTER_IDS = [...VIGNETTE_EVENTS, ...PAIR_EVENTS].map((event) => event.id);

describe('story content', () => {
  it('has eleven intros, five chapters per full character, thirty vignettes, and fifteen pair scenes', () => {
    expect(INTRO_EVENTS).toHaveLength(11);
    const tracerIntro = INTRO_EVENTS.find((event) => event.id === 'intro-tracer');
    expect(tracerIntro?.description).toContain('-STONY');
    expect(PERSONAL_EVENTS).toHaveLength(50);
    expect(VIGNETTE_EVENTS).toHaveLength(30);
    expect(PAIR_EVENTS).toHaveLength(15);
    const ids = [
      ...INTRO_EVENTS,
      ...PERSONAL_EVENTS,
      ...VIGNETTE_EVENTS,
      ...PAIR_EVENTS,
    ].map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const character of STORY_CHARACTERS) {
      const chapters = PERSONAL_EVENTS.filter((event) => event.story?.character === character);
      const vignettes = VIGNETTE_EVENTS.filter((event) => event.story?.character === character);
      if (character === 'tracer') {
        // The Tracer currently has a floor-0 intro and no full story arc.
        expect(chapters).toHaveLength(0);
        expect(vignettes).toHaveLength(0);
        continue;
      }
      expect(chapters).toHaveLength(5);
      expect(chapters.map((event) => event.story?.chapter).sort()).toEqual([1, 2, 3, 4, 5]);
      expect(vignettes).toHaveLength(3);
      expect(vignettes.every((event) => event.story?.kind === 'vignette')).toBe(true);
    }
  });

  it('has the intended fifteen pair scenes', () => {
    const expected = [
      ['empty-armor', 'necromancer'],
      ['empty-armor', 'runner'],
      ['farmer', 'pathfinder'],
      ['farmer', 'phoenix'],
      ['farmer', 'purgamist'],
      ['gourmand', 'phoenix'],
      ['gourmand', 'werewolf'],
      ['necromancer', 'runner'],
      ['necromancer', 'shotcaller'],
      ['pathfinder', 'purgamist'],
      ['pathfinder', 'runner'],
      ['purgamist', 'runner'],
      ['purgamist', 'shotcaller'],
      ['runner', 'shotcaller'],
      ['shotcaller', 'werewolf'],
    ];
    const actual = PAIR_EVENTS.map((event) => event.story?.pair?.join('/')).sort();
    expect(actual).toEqual(expected.map((pair) => pair.join('/')).sort());
    for (const event of PAIR_EVENTS) {
      expect(event.story?.kind).toBe('pair');
      expect(event.story?.pair).toHaveLength(2);
      expect(event.story?.pair?.[0]).not.toBe(event.story?.pair?.[1]);
      expect(event.story?.character).toBe(event.story?.pair?.[0]);
    }
  });

  it('never names the Curseblade mark as omega in player-facing text', () => {
    for (const event of [...PERSONAL_EVENTS, ...VIGNETTE_EVENTS, ...PAIR_EVENTS]) {
      const text = [
        event.name,
        event.description,
        ...event.options.flatMap((option) => [
          option.label,
          option.description,
          ...option.outcomes.map((outcome) => outcome.text),
        ]),
      ].join(' ');
      expect(text, event.id).not.toMatch(/omega/i);
    }
  });
});

describe('encounter injection', () => {
  it('does not inject story nodes without a story seed', () => {
    const run = game.newRun({ seed: 'no-story', character: 'runner', ascension: 5 });
    expect(storyIds(run.state)).toEqual([]);
  });

  it('puts the requested intro on floor 0', () => {
    const run = game.newRun({
      seed: 'intro-runner',
      character: 'runner',
      story: { intro: 'intro-runner' },
    });
    expect(run.state.nodes[0]).toEqual({
      kind: 'happening',
      level: 0,
      storyId: 'intro-runner',
    });
  });

  it('gates chapters by ascension and previous chapter', () => {
    const a1 = game.newRun({
      seed: 'chapter-a1',
      character: 'runner',
      ascension: 1,
      story: {},
    });
    expect(storyIds(a1.state)).toContain('story-runner-a1');
    expect(storyIds(a1.state)).not.toContain('story-runner-a2');

    const a1Seen = game.newRun({
      seed: 'chapter-a1-seen',
      character: 'runner',
      ascension: 1,
      story: { seenPersonal: ['story-runner-a1'] },
    });
    expect(storyIds(a1Seen.state)).not.toContain('story-runner-a2');

    const a2 = game.newRun({
      seed: 'chapter-a2',
      character: 'runner',
      ascension: 2,
      story: { seenPersonal: ['story-runner-a1'] },
    });
    expect(storyIds(a2.state)).toContain('story-runner-a2');
  });

  it('selects the next unseen chapter in order', () => {
    const run = game.newRun({
      seed: 'chapter-order',
      character: 'shotcaller',
      ascension: 5,
      story: { seenPersonal: ['story-shotcaller-a1', 'story-shotcaller-a2'] },
    });
    expect(storyIds(run.state)).toContain('story-shotcaller-a3');
    expect(storyIds(run.state)).not.toContain('story-shotcaller-a4');
  });

  it('guarantees one encounter per run', () => {
    for (let index = 0; index < 8; index++) {
      const run = game.newRun({
        seed: `encounter-count-${index}`,
        character: 'runner',
        story: {},
      });
      expect(encounterIds(run.state)).toHaveLength(1);
    }
  });

  it('only selects vignettes for other characters', () => {
    let found: string | undefined;
    for (let index = 0; index < 80; index++) {
      const run = game.newRun({
        seed: `vignette-filter-${index}`,
        character: 'runner',
        story: { seenEncounters: PAIR_EVENTS.map((event) => event.id) },
      });
      const id = encounterIds(run.state)[0];
      if (id?.startsWith('vignette-')) {
        found = id;
        break;
      }
    }
    expect(found).toBeTruthy();
    const event = HAPPENING_BY_ID.get(found!);
    expect(event?.story?.kind).toBe('vignette');
    expect(event?.story?.character).not.toBe('runner');
  });

  it('only selects pair scenes that include the run character', () => {
    let found: string | undefined;
    for (let index = 0; index < 80; index++) {
      const run = game.newRun({
        seed: `pair-filter-${index}`,
        character: 'runner',
        story: { seenEncounters: VIGNETTE_EVENTS.map((event) => event.id) },
      });
      const id = encounterIds(run.state)[0];
      if (id?.startsWith('pair-')) {
        found = id;
        break;
      }
    }
    expect(found).toBeTruthy();
    const event = HAPPENING_BY_ID.get(found!);
    expect(event?.story?.kind).toBe('pair');
    expect(event?.story?.pair).toContain('runner');
  });

  it('still injects an encounter when every encounter has been seen', () => {
    for (let index = 0; index < 8; index++) {
      const run = game.newRun({
        seed: `encounter-repeat-${index}`,
        character: 'runner',
        story: { seenEncounters: ALL_ENCOUNTER_IDS },
      });
      expect(encounterIds(run.state)).toHaveLength(1);
    }
  });

  it('avoids repeating the last encounter when other options exist', () => {
    const last = ALL_ENCOUNTER_IDS[0];
    const run = game.newRun({
      seed: 'encounter-last',
      character: 'runner',
      story: {
        seenEncounters: ALL_ENCOUNTER_IDS,
        lastEncounter: last,
      },
    });
    expect(encounterIds(run.state)[0]).not.toBe(last);
  });

  it('marks a resolved encounter as seen and remembered', () => {
    const run = game.newRun({
      seed: 'encounter-resolve',
      character: 'runner',
      story: {},
    });
    const id = encounterIds(run.state)[0];
    const index = run.state.nodes.findIndex((node) => node.storyId === id);
    expect(index).toBeGreaterThan(0);
    run.state.nodeIndex = index - 1;
    run.state.phase = 'shop';
    const opened = game.step(run.state, { type: 'continue' });
    expect(opened.state.phase).toBe('happening');
    expect(opened.state.happening?.id).toBe(id);
    const chosen = game.step(opened.state, {
      type: 'choose',
      optionId: opened.state.happening!.options[0].id,
    });
    expect(chosen.state.story?.seen).toContain(id);
    expect(chosen.state.story?.lastEncounter).toBe(id);
    expect(chosen.events.some((event) => event.type === 'happeningResolved')).toBe(true);
  });

  it('keeps personal and encounter progress through serialization', () => {
    const run = game.newRun({
      seed: 'story-serialize',
      character: 'runner',
      ascension: 1,
      story: {
        seenPersonal: ['story-runner-a1'],
        seenEncounters: ['vignette-shotcaller-dummy-name'],
        lastEncounter: 'vignette-shotcaller-dummy-name',
      },
    });
    const restored = game.deserialize(game.serialize(run.state));
    expect(restored?.story?.seen).toEqual([
      'story-runner-a1',
      'vignette-shotcaller-dummy-name',
    ]);
    expect(restored?.story?.lastEncounter).toBe('vignette-shotcaller-dummy-name');
  });
});
