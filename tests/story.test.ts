import { describe, expect, it } from 'vitest';
import { game } from '../src/game';
import type { RunState } from '../src/game';
import { HAPPENING_BY_ID } from '../src/content';
import { INTRO_EVENTS, PERSONAL_EVENTS, STORY_CHARACTERS } from '../src/content/story';
import { MEETING_EVENTS } from '../src/content/meetings';

function storyIds(state: RunState): string[] {
  return state.nodes
    .map((node) => node.storyId)
    .filter((id): id is string => typeof id === 'string');
}

describe('story content', () => {
  it('has ten intros, five chapters per character, and one meeting per pair', () => {
    expect(INTRO_EVENTS).toHaveLength(10);
    expect(PERSONAL_EVENTS).toHaveLength(50);
    expect(MEETING_EVENTS).toHaveLength(45);
    const ids = [...INTRO_EVENTS, ...PERSONAL_EVENTS, ...MEETING_EVENTS].map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const character of STORY_CHARACTERS) {
      const chapters = PERSONAL_EVENTS.filter((event) => event.story?.character === character);
      expect(chapters).toHaveLength(5);
      expect(chapters.map((event) => event.story?.chapter).sort()).toEqual([1, 2, 3, 4, 5]);
    }
    for (const event of MEETING_EVENTS) {
      expect(event.story?.kind).toBe('meeting');
      expect(event.story?.pair).toHaveLength(2);
      expect(event.story?.pair?.[0]).not.toBe(event.story?.pair?.[1]);
    }
  });

  it('never uses a player character as their own meeting speaker', () => {
    for (const event of MEETING_EVENTS) {
      const pair = event.story?.pair;
      if (!pair) continue;
      expect(pair[0]).not.toBe(pair[1]);
      expect(event.story?.character).toBe(pair[0]);
    }
  });
});

describe('story node injection', () => {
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

  it('injects a meeting involving the run character and skips seen meetings', () => {
    let run = game.newRun({
      seed: 'meeting-none',
      character: 'runner',
      story: {},
    });
    for (let index = 0; index < 200; index++) {
      run = game.newRun({
        seed: `meeting-${index}`,
        character: 'runner',
        story: {},
      });
      if (storyIds(run.state).some((id) => id.startsWith('meet-'))) break;
    }
    const meetingId = storyIds(run.state).find((id) => id.startsWith('meet-'));
    expect(meetingId).toBeTruthy();
    const meeting = HAPPENING_BY_ID.get(meetingId!);
    expect(meeting?.story?.pair).toContain('runner');
  });

  it('does not inject a meeting when every meeting is seen', () => {
    const seenMeetings = MEETING_EVENTS.map((event) => event.id);
    for (let index = 0; index < 40; index++) {
      const run = game.newRun({
        seed: `meeting-seen-${index}`,
        character: 'runner',
        story: { seenMeetings },
      });
      expect(storyIds(run.state).some((id) => id.startsWith('meet-'))).toBe(false);
    }
  });

  it('marks a resolved personal event as seen', () => {
    const run = game.newRun({
      seed: 'story-resolve',
      character: 'runner',
      ascension: 1,
      story: {},
    });
    const index = run.state.nodes.findIndex((node) => node.storyId === 'story-runner-a1');
    expect(index).toBeGreaterThan(0);
    run.state.nodeIndex = index - 1;
    run.state.phase = 'shop';
    const opened = game.step(run.state, { type: 'continue' });
    expect(opened.state.phase).toBe('happening');
    expect(opened.state.happening?.id).toBe('story-runner-a1');
    const chosen = game.step(opened.state, {
      type: 'choose',
      optionId: opened.state.happening!.options[0].id,
    });
    expect(chosen.state.story?.seen).toContain('story-runner-a1');
    expect(chosen.events.some((event) => event.type === 'happeningResolved')).toBe(true);
  });

  it('keeps story progress through serialization', () => {
    const run = game.newRun({
      seed: 'story-serialize',
      character: 'runner',
      ascension: 1,
      story: { seenPersonal: ['story-runner-a1'] },
    });
    const restored = game.deserialize(game.serialize(run.state));
    expect(restored?.story?.seen).toEqual(['story-runner-a1']);
  });
});
