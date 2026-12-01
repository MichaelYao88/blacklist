// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  hasSeenIntroThisSession,
  markIntroSeenThisSession,
  readMeta,
  recordStoryEncounter,
  recordStoryFinale,
  recordStoryPersonal,
  storySeedFor,
} from '../src/ui/store';

describe('story meta', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('defaults story fields for old saves', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ runs: 3 }));
    const meta = readMeta();
    expect(meta.storyPersonal).toEqual({});
    expect(meta.storyEncounters).toEqual([]);
    expect(meta.storyLastEncounter).toBe('');
    expect(meta.storyFinaleChoices).toEqual({});
  });

  it('migrates old meeting discoveries into the encounter codex', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      runs: 3,
      storyMeetings: ['meet-runner-shotcaller', 'meet-runner-werewolf'],
    }));
    const meta = readMeta();
    expect(meta.storyEncounters).toEqual(['pair-runner-shotcaller']);
  });

  it('records personal scenes, encounters, and finale choices', () => {
    recordStoryPersonal('runner', 'story-runner-a1');
    recordStoryPersonal('runner', 'story-runner-a1');
    recordStoryEncounter('pair-runner-shotcaller');
    recordStoryEncounter('pair-runner-shotcaller');
    recordStoryFinale('runner', 'carve');

    const meta = readMeta();
    expect(meta.storyPersonal.runner).toEqual(['story-runner-a1']);
    expect(meta.storyEncounters).toEqual(['pair-runner-shotcaller']);
    expect(meta.storyLastEncounter).toBe('pair-runner-shotcaller');
    expect(meta.storyFinaleChoices.runner).toBe('carve');
  });

  it('builds a story seed for a known character', () => {
    recordStoryPersonal('purgamist', 'story-purgamist-a1');
    recordStoryEncounter('pair-purgamist-runner');
    const seed = storySeedFor('purgamist', 'intro-purgamist');
    expect(seed).toEqual({
      seenPersonal: ['story-purgamist-a1'],
      seenEncounters: ['pair-purgamist-runner'],
      lastEncounter: 'pair-purgamist-runner',
      intro: 'intro-purgamist',
    });
  });

  it('tracks intros once per browser session', () => {
    expect(hasSeenIntroThisSession('runner')).toBe(false);
    markIntroSeenThisSession('runner');
    expect(hasSeenIntroThisSession('runner')).toBe(true);
    expect(hasSeenIntroThisSession('phoenix')).toBe(false);
  });
});
