import morePower from '../assets/audio/more-power.mp3?url';
import chiptune from '../assets/audio/chiptune.mp3?url';
import darkScore from '../assets/audio/dark-score.mp3?url';
import dangerous from '../assets/audio/dangerous.mp3?url';
import dark from '../assets/audio/dark.mp3?url';
import darkSynthwave from '../assets/audio/dark-synthwave.mp3?url';
import synthwaveRetro80s from '../assets/audio/synthwave-retro-80s.mp3?url';
import goldenGun from '../assets/audio/golden-gun.mp3?url';
import darkElectronic from '../assets/audio/dark-electronic.mp3?url';
import darkTrap from '../assets/audio/dark-trap.mp3?url';
import trapInstrumental from '../assets/audio/trap-instrumental.mp3?url';
import trapBeat from '../assets/audio/trap-beat.mp3?url';
import rapTrapInstrumental from '../assets/audio/rap-trap-instrumental.mp3?url';

export type MusicTrack =
  | 'more-power'
  | 'chiptune'
  | 'dark-score'
  | 'dangerous'
  | 'dark'
  | 'dark-synthwave'
  | 'synthwave-retro-80s'
  | 'golden-gun'
  | 'dark-electronic'
  | 'dark-trap'
  | 'trap-instrumental'
  | 'trap-beat'
  | 'rap-trap-instrumental';

export interface MusicTrackInfo {
  id: MusicTrack;
  name: string;
  src: string;
}

export const MUSIC_TRACKS: MusicTrackInfo[] = [
  { id: 'more-power', name: 'More Power', src: morePower },
  { id: 'chiptune', name: 'Chip Tunes', src: chiptune },
  { id: 'dark-score', name: 'Dark Score', src: darkScore },
  { id: 'dangerous', name: 'Dangerous', src: dangerous },
  { id: 'dark', name: 'Dark · Sub_Clair', src: dark },
  { id: 'dark-synthwave', name: 'Dark Synthwave · Sub_Clair', src: darkSynthwave },
  { id: 'synthwave-retro-80s', name: 'Synthwave Retro 80s · DELOSound', src: synthwaveRetro80s },
  { id: 'golden-gun', name: 'Golden Gun · SlimeyFox', src: goldenGun },
  { id: 'dark-electronic', name: 'Dark Electronic · alex-morgan', src: darkElectronic },
  { id: 'dark-trap', name: 'Dark Trap · APALONBeats', src: darkTrap },
  { id: 'trap-instrumental', name: 'Trap Instrumental · Sub_Clair', src: trapInstrumental },
  { id: 'trap-beat', name: 'Trap Beat · JonasBlakewood', src: trapBeat },
  { id: 'rap-trap-instrumental', name: 'Rap Trap Instrumental · Sub_Clair', src: rapTrapInstrumental },
];

const TRACK_BY_ID = new Map(MUSIC_TRACKS.map((track) => [track.id, track]));
const CAROUSEL = MUSIC_TRACKS.filter((track) => track.id !== 'more-power');
const MUSIC_KEY = 'blacklist.music.v2';
const DEFAULT_TRACK: MusicTrack = 'dark-synthwave';

class Music {
  private audio: HTMLAudioElement | null = null;
  private volume = 0.11;
  private muted = false;
  private selected: MusicTrack = DEFAULT_TRACK;
  private boss = false;
  private unlocked = false;
  private lastMilestone = 0;
  private startIntent = false;
  private awaitingGesture = false;
  private playing = false;
  private playInFlight = false;
  private gestureCleanup: (() => void) | null = null;
  private fadeTimer: number | null = null;

  constructor() {
    try {
      const raw = localStorage.getItem(MUSIC_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { track?: string; muted?: boolean };
        if (parsed.track && TRACK_BY_ID.has(parsed.track as MusicTrack)) {
          this.selected = parsed.track as MusicTrack;
        }
        this.muted = Boolean(parsed.muted);
      }
    } catch {
      // Use defaults.
    }
  }

  get bossActive(): boolean {
    return this.boss;
  }

  get mutedState(): boolean {
    return this.muted;
  }

  get currentName(): string {
    if (this.boss) return 'More Power · boss';
    return TRACK_BY_ID.get(this.selected)?.name ?? 'Dark Synthwave';
  }

  cycleTrack(): void {
    const index = CAROUSEL.findIndex((track) => track.id === this.selected);
    this.selected = CAROUSEL[(index + 1) % CAROUSEL.length].id;
    this.persist();
    this.sync();
  }

  /** Every run opens on Dark Synthwave, then drifts every five levels. */
  beginRun(): void {
    this.selected = DEFAULT_TRACK;
    this.lastMilestone = 0;
    this.persist();
    this.sync();
  }

  /** Swap to a random regular track at levels 7, 14, 21 and so on. */
  setLevel(level: number): void {
    const milestone = Math.floor(level / 7) * 7;
    if (milestone <= 0 || milestone === this.lastMilestone) return;
    this.lastMilestone = milestone;
    this.selected = CAROUSEL[Math.floor(Math.random() * CAROUSEL.length)].id;
    this.persist();
    this.sync();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.persist();
    this.sync();
    return this.muted;
  }

  setBoss(active: boolean): void {
    if (this.boss === active) return;
    this.boss = active;
    this.sync();
  }

  /**
   * Start the saved/current title track as the splash begins. Autoplay may be
   * blocked; in that case the first gesture retries the same track and element.
   */
  startTitle(): void {
    if (this.muted) return;
    this.startIntent = true;
    this.attemptStart(true);
  }

  unlock(): void {
    this.unlocked = true;
    if (this.muted) {
      this.stopFade();
      this.playing = false;
      this.audio?.pause();
      return;
    }
    if (this.startIntent || this.awaitingGesture) {
      this.attemptStart(true);
      return;
    }
    this.sync();
  }

  pause(): void {
    this.stopFade();
    this.playing = false;
    this.audio?.pause();
  }

  resume(): void {
    this.sync();
  }

  private persist(): void {
    try {
      localStorage.setItem(MUSIC_KEY, JSON.stringify({
        track: this.selected,
        muted: this.muted,
      }));
    } catch {
      // Ignore private mode.
    }
  }

  private sync(): void {
    if (typeof window === 'undefined') return;
    if (this.muted || !this.unlocked) {
      this.stopFade();
      this.playing = false;
      this.audio?.pause();
      return;
    }
    const info = TRACK_BY_ID.get(this.boss ? 'more-power' : this.selected);
    if (!info) return;
    const audio = this.ensure();
    if (audio.dataset.track !== info.id) {
      this.stopFade();
      this.playing = false;
      audio.pause();
      audio.dataset.track = info.id;
      audio.src = info.src;
      audio.currentTime = 0;
      audio.load();
    }
    if (audio.paused) {
      if (this.fadeTimer === null) audio.volume = this.volume;
      this.attemptPlay(audio, false);
    }
  }

  private attemptStart(fade: boolean): void {
    if (typeof window === 'undefined' || this.muted) return;
    const info = TRACK_BY_ID.get(this.boss ? 'more-power' : this.selected);
    if (!info) return;
    const audio = this.ensure();
    if (audio.dataset.track !== info.id) {
      this.stopFade();
      this.playing = false;
      audio.pause();
      audio.dataset.track = info.id;
      audio.src = info.src;
      audio.currentTime = 0;
      audio.load();
    }
    this.attemptPlay(audio, fade);
  }

  private attemptPlay(audio: HTMLAudioElement, fade: boolean): void {
    if (this.muted || this.playInFlight) return;
    if (this.playing || !audio.paused) {
      this.playing = true;
      this.startIntent = false;
      this.awaitingGesture = false;
      this.clearGestureRetry();
      return;
    }

    if (fade && this.fadeTimer === null) {
      this.stopFade();
      audio.volume = 0;
    }

    this.playInFlight = true;
    let result: Promise<void> | void;
    try {
      result = audio.play();
    } catch {
      this.playInFlight = false;
      this.playing = false;
      audio.volume = this.volume;
      this.handleBlocked();
      return;
    }

    if (result && typeof result.then === 'function') {
      void result.then(() => {
        this.playInFlight = false;
        this.playing = true;
        this.startIntent = false;
        this.awaitingGesture = false;
        this.clearGestureRetry();
        if (fade) this.beginFade(audio);
        else audio.volume = this.volume;
      }).catch(() => {
        this.playInFlight = false;
        this.playing = false;
        audio.volume = this.volume;
        this.stopFade();
        this.handleBlocked();
      });
    } else {
      this.playInFlight = false;
      this.playing = true;
      this.startIntent = false;
      this.awaitingGesture = false;
      this.clearGestureRetry();
      if (fade) this.beginFade(audio);
      else audio.volume = this.volume;
    }
  }

  private handleBlocked(): void {
    if (this.muted || typeof window === 'undefined') return;
    this.awaitingGesture = true;
    this.installGestureRetry();
  }

  private installGestureRetry(): void {
    if (this.gestureCleanup || typeof window === 'undefined') return;
    const retry = (): void => {
      this.clearGestureRetry();
      this.unlock();
    };
    window.addEventListener('pointerdown', retry, true);
    window.addEventListener('touchstart', retry, true);
    window.addEventListener('keydown', retry, true);
    this.gestureCleanup = () => {
      window.removeEventListener('pointerdown', retry, true);
      window.removeEventListener('touchstart', retry, true);
      window.removeEventListener('keydown', retry, true);
    };
  }

  private clearGestureRetry(): void {
    this.gestureCleanup?.();
    this.gestureCleanup = null;
  }

  private beginFade(audio: HTMLAudioElement): void {
    if (this.fadeTimer !== null) return;
    const target = this.volume;
    audio.volume = 0;
    const startedAt = Date.now();
    const duration = 1000;
    this.fadeTimer = window.setInterval(() => {
      if (this.muted) {
        this.stopFade();
        this.playing = false;
        audio.pause();
        return;
      }
      if (audio.paused) {
        this.stopFade();
        this.playing = false;
        audio.volume = target;
        return;
      }
      const t = Math.min(1, (Date.now() - startedAt) / duration);
      audio.volume = target * t;
      if (t >= 1) this.stopFade();
    }, 50);
  }

  private stopFade(): void {
    if (this.fadeTimer === null) return;
    window.clearInterval(this.fadeTimer);
    this.fadeTimer = null;
  }

  private ensure(): HTMLAudioElement {
    if (this.audio) return this.audio;
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.volume;
    audio.setAttribute('aria-hidden', 'true');
    this.audio = audio;
    return audio;
  }
}

export const music = new Music();
