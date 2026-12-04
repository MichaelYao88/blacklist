// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface PlayableAudio {
  paused: boolean;
}

const audios: FakeAudio[] = [];

let playBehavior: (audio: PlayableAudio) => Promise<void> = (audio) => {
  audio.paused = false;
  return Promise.resolve();
};

class FakeAudio {
  dataset: Record<string, string> = {};
  src = '';
  loop = false;
  preload = '';
  volume = 1;
  currentTime = 0;
  paused = true;
  play = vi.fn((): Promise<void> => playBehavior(this));
  pause = vi.fn(() => {
    this.paused = true;
  });
  load = vi.fn();
  setAttribute = vi.fn();

  constructor() {
    audios.push(this);
  }
}

async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

async function loadMusic(options: { muted?: boolean; track?: string } = {}) {
  localStorage.clear();
  if (options.muted) {
    localStorage.setItem('blacklist.music.v2', JSON.stringify({
      track: options.track ?? 'dark-synthwave',
      muted: true,
    }));
  }
  vi.resetModules();
  return import('../src/ui/music');
}

describe('splash music start', () => {
  beforeEach(() => {
    audios.length = 0;
    playBehavior = (audio) => {
      audio.paused = false;
      return Promise.resolve();
    };
    vi.stubGlobal('Audio', FakeAudio);
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shares one element and does not rewind or replay an already-playing track', async () => {
    const { music } = await loadMusic();

    music.startTitle();
    await flush();

    expect(audios).toHaveLength(1);
    const audio = audios[0];
    expect(audio.play).toHaveBeenCalledTimes(1);
    audio.currentTime = 42;

    music.startTitle();
    music.unlock();
    await flush();

    expect(audios).toHaveLength(1);
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.currentTime).toBe(42);
    music.pause();
  });

  it('retries on the next gesture after a rejected play, still on the same element', async () => {
    let attempts = 0;
    playBehavior = (audio) => {
      attempts += 1;
      if (attempts === 1) return Promise.reject(new Error('autoplay blocked'));
      audio.paused = false;
      return Promise.resolve();
    };
    const { music } = await loadMusic();

    music.startTitle();
    await flush();

    expect(audios).toHaveLength(1);
    const audio = audios[0];
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.paused).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flush();

    expect(audios).toHaveLength(1);
    expect(audio.play).toHaveBeenCalledTimes(2);
    expect(audio.paused).toBe(false);

    music.unlock();
    await flush();

    expect(audios).toHaveLength(1);
    expect(audio.play).toHaveBeenCalledTimes(2);
    music.pause();
  });

  it('does not start playback when the saved preference is muted', async () => {
    const { music } = await loadMusic({ muted: true });

    music.startTitle();
    music.unlock();
    await flush();

    expect(audios).toHaveLength(0);
  });
});
