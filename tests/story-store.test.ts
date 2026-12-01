// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  hasSeenIntroThisSession,
  markIntroSeenThisSession,
  readMeta,
  recordStoryFinale,
  recordStoryMeeting,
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
    expect(meta.storyMeetings).toEqual([]);
    expect(meta.storyFinaleChoices).toEqual({});
  });

  it('records personal scenes, meetings, and finale choices', () => {
    recordStoryPersonal('runner', 'story-runner-a1');
    recordStoryPersonal('runner', 'story-runner-a1');
    recordStoryMeeting('meet-runner-shotcaller');
    recordStoryMeeting('meet-runner-shotcaller');
    recordStoryFinale('runner', 'carve');

    const meta = readMeta();
    expect(meta.storyPersonal.runner).toEqual(['story-runner-a1']);
    expect(meta.storyMeetings).toEqual(['meet-runner-shotcaller']);
    expect(meta.storyFinaleChoices.runner).toBe('carve');
  });

  it('builds a story seed for a known character', () => {
    recordStoryPersonal('purgamist', 'story-purgamist-a1');
    recordStoryMeeting('meet-runner-shotcaller');
    const seed = storySeedFor('purgamist', 'intro-purgamist');
    expect(seed).toEqual({
      seenPersonal: ['story-purgamist-a1'],
      seenMeetings: ['meet-runner-shotcaller'],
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
