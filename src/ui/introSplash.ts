import cursebladeScene from '../assets/splash/scene-curseblade.webp';
import cursebladeWind from '../assets/splash/wind-curseblade.webp';
import soldierScene from '../assets/splash/scene-soldier.webp';
import soldierWind from '../assets/splash/wind-soldier.webp';

type HeroId = 'curseblade' | 'soldier';

interface HeroAssets {
  scene: string;
  wind: string;
  alt: string;
}

const HEROES: Record<HeroId, HeroAssets> = {
  curseblade: {
    scene: cursebladeScene,
    wind: cursebladeWind,
    alt: 'the Curseblade looking up at a cursed tower',
  },
  soldier: {
    scene: soldierScene,
    wind: soldierWind,
    alt: 'the Soldier and his parrot looking up at a cursed tower',
  },
};

const DURATION = 11.8;
const SCALE0 = 1.82;
const SCALE1 = 1.12;
const T = {
  fadeInEnd: 0.4,
  panStart: 0.3,
  panEnd: 8.0,
  flashStart: 8.5,
  flashPeak: 8.68,
  flashEnd: 9.08,
  titleStart: 8.85,
  titleDur: 1.8,
  tapStart: 10.7,
  tapIn: 11.3,
};

const WIND_FILTER_ID = 'intro-splash-wind';

// Positions are percentages of the tall scene (720x2260).
const GLOWS = [
  { x: 45.8, y: 5.8, s: 42, kind: 'moon' },
  { x: 47.8, y: 8.7, s: 6.5, kind: 'gold' },
  { x: 53.6, y: 9.0, s: 6.2, kind: 'gold' },
  { x: 50.2, y: 10.5, s: 5.5, kind: 'amber' },
  { x: 49.0, y: 16.6, s: 4.2, kind: 'lime' },
  { x: 54.2, y: 18.4, s: 3.8, kind: 'lime' },
  { x: 47.6, y: 21.6, s: 3.6, kind: 'lime' },
  { x: 51.8, y: 24.2, s: 5.0, kind: 'amber' },
  { x: 48.4, y: 28.5, s: 3.8, kind: 'lime' },
  { x: 54.0, y: 31.2, s: 3.6, kind: 'lime' },
  { x: 49.6, y: 35.4, s: 4.4, kind: 'amber' },
  { x: 52.8, y: 39.0, s: 3.8, kind: 'lime' },
  { x: 47.2, y: 43.4, s: 3.6, kind: 'lime' },
  { x: 22.0, y: 12.2, s: 4.2, kind: 'rune' },
  { x: 16.5, y: 20.0, s: 4.0, kind: 'rune' },
  { x: 14.0, y: 27.4, s: 3.8, kind: 'rune' },
  { x: 18.5, y: 36.2, s: 3.8, kind: 'rune' },
  { x: 74.0, y: 8.2, s: 4.4, kind: 'rune' },
  { x: 80.0, y: 13.6, s: 4.0, kind: 'rune' },
  { x: 83.0, y: 20.4, s: 3.8, kind: 'rune' },
  { x: 85.0, y: 27.8, s: 3.6, kind: 'rune' },
  { x: 80.5, y: 35.5, s: 3.8, kind: 'rune' },
];

const ORBITS = [
  { r: 26, period: 22, phase: 0.2, size: 16 },
  { r: 31, period: 28, phase: 1.4, size: 13 },
  { r: 22, period: 16, phase: 2.6, size: 15 },
  { r: 35, period: 34, phase: 3.8, size: 12 },
];

const SHARD_PALETTE = ['#ffd978', '#f0b3ff', '#c9a4ff', '#ff9d4a', '#fff4c8', '#b07cff'];

interface Glow {
  el: HTMLElement;
  x: number;
  y: number;
  s: number;
  kind: string;
}

interface Orbit {
  el: HTMLElement;
  r: number;
  period: number;
  phase: number;
}

interface Wisp {
  el: HTMLElement;
  x: number;
  y: number;
  dx: number;
  dy: number;
  dur: number;
  delay: number;
  op: number;
}

interface Shard {
  el: HTMLElement;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot0: number;
  drot: number;
  dur: number;
  delay: number;
  op: number;
}

export interface IntroSplashOptions {
  onEnterMenu: () => void;
}

let activeRoot: HTMLElement | null = null;
let introStarted = false;
let sessionTeardown: (() => void) | null = null;

export function introSplashActive(): boolean {
  return activeRoot !== null;
}

/** Remove the intro without advancing. Returns true when an intro was active. */
export function dismissIntroSplash(): boolean {
  const had = activeRoot !== null;
  sessionTeardown?.();
  sessionTeardown = null;
  if (activeRoot) {
    activeRoot.remove();
    activeRoot = null;
  }
  return had;
}

export function startIntroSplash(options: IntroSplashOptions): void {
  if (introStarted || activeRoot) return;
  introStarted = true;

  const heroId: HeroId = Math.random() < 0.5 ? 'curseblade' : 'soldier';
  const hero = HEROES[heroId];
  const reduce = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const root = document.createElement('div');
  root.className = `intro-splash${reduce ? ' intro-splash--reduced' : ''}`;
  root.dataset.character = heroId;
  root.dataset.introState = 'running';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Blacklist title sequence');
  root.innerHTML = `
    <svg class="intro-splash__filter" width="0" height="0" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
      <filter id="${WIND_FILTER_ID}" x="-35%" y="-25%" width="170%" height="150%" color-interpolation-filters="sRGB">
        <feTurbulence data-wind-noise type="fractalNoise" baseFrequency="0.013 0.03" numOctaves="2" seed="2" result="noise"/>
        <feOffset data-wind-offset in="noise" dx="0" dy="0" result="off"/>
        <feDisplacementMap data-wind-disp in="SourceGraphic" in2="off" scale="14" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>
    <div class="intro-splash__stage">
      <div class="intro-splash__frame">
        <div class="intro-splash__scene" data-intro-scene>
          <img class="intro-splash__scene-base" data-intro-hero src="${hero.scene}" alt="${hero.alt}">
          <div class="intro-splash__wind" data-intro-wind>
            <img class="intro-splash__scene-wind" data-intro-wind-scene src="${hero.scene}" alt="">
          </div>
          <div class="intro-splash__glows" data-intro-glows></div>
          <div class="intro-splash__orbits" data-intro-orbits></div>
          <div class="intro-splash__wisps" data-intro-wisps></div>
        </div>
        <div class="intro-splash__vignette" data-intro-vignette></div>
        <div class="intro-splash__shards" data-intro-shards></div>
        <div class="intro-splash__flash" data-intro-flash></div>
        <div class="intro-splash__scrim" data-intro-scrim></div>
        <div class="intro-splash__title" data-intro-title>
          <div class="intro-splash__mark" aria-hidden="true">
            <span class="intro-splash__ring intro-splash__ring--1" data-intro-ring1></span>
            <span class="intro-splash__ring intro-splash__ring--2" data-intro-ring2></span>
            <span class="intro-splash__ring intro-splash__ring--3"></span>
            <span class="intro-splash__mark-letter">B</span>
          </div>
          <p class="intro-splash__kicker">A WORD ROGUELIKE</p>
          <h1 class="intro-splash__logo">BLACK<span>LIST</span></h1>
          <p class="intro-splash__tagline">Every curse is a choice. Every word is a way through.</p>
        </div>
        <div class="intro-splash__tap" data-intro-tap>Tap to begin</div>
        <div class="intro-splash__fade" data-intro-fade></div>
      </div>
    </div>`;

  const sceneLayer = must<HTMLElement>(root, '[data-intro-scene]');
  const windLayer = must<HTMLElement>(root, '[data-intro-wind]');
  const fade = must<HTMLElement>(root, '[data-intro-fade]');
  const flash = must<HTMLElement>(root, '[data-intro-flash]');
  const scrim = must<HTMLElement>(root, '[data-intro-scrim]');
  const title = must<HTMLElement>(root, '[data-intro-title]');
  const tap = must<HTMLElement>(root, '[data-intro-tap]');
  const vignette = must<HTMLElement>(root, '[data-intro-vignette]');
  const windOffset = must<SVGElement>(root, '[data-wind-offset]');
  const windDisp = must<SVGElement>(root, '[data-wind-disp]');
  const windNoise = must<SVGElement>(root, '[data-wind-noise]');
  const glowsRoot = must<HTMLElement>(root, '[data-intro-glows]');
  const orbitsRoot = must<HTMLElement>(root, '[data-intro-orbits]');
  const wispsRoot = must<HTMLElement>(root, '[data-intro-wisps]');
  const shardsRoot = must<HTMLElement>(root, '[data-intro-shards]');
  const ring1 = must<HTMLElement>(root, '[data-intro-ring1]');
  const ring2 = must<HTMLElement>(root, '[data-intro-ring2]');

  windLayer.style.setProperty('-webkit-mask-image', `url('${hero.wind}')`);
  windLayer.style.setProperty('mask-image', `url('${hero.wind}')`);

  const glows: Glow[] = GLOWS.map((glow) => {
    const el = document.createElement('div');
    el.className = `intro-splash__glow intro-splash__glow--${glow.kind}`;
    el.style.left = `${glow.x}%`;
    el.style.top = `${glow.y}%`;
    el.style.width = `${glow.s}%`;
    el.style.height = `${glow.kind === 'moon' ? glow.s * 0.62 : glow.s * 0.72}%`;
    glowsRoot.appendChild(el);
    return { ...glow, el };
  });

  const orbits: Orbit[] = ORBITS.map((orbit) => {
    const wrap = document.createElement('div');
    wrap.className = 'intro-splash__orbit';
    const stone = document.createElement('div');
    stone.className = 'intro-splash__stone';
    stone.style.width = `${orbit.size}px`;
    stone.style.height = `${orbit.size * 1.55}px`;
    stone.style.marginLeft = `${-orbit.size / 2}px`;
    stone.style.marginTop = `${-(orbit.size * 1.55) / 2}px`;
    wrap.appendChild(stone);
    orbitsRoot.appendChild(wrap);
    return { el: wrap, r: orbit.r, period: orbit.period, phase: orbit.phase };
  });

  const wisps: Wisp[] = Array.from({ length: 7 }, (_, index) => {
    const el = document.createElement('div');
    el.className = 'intro-splash__wisp';
    const width = 28 + (index * 11) % 22;
    el.style.width = `${width}%`;
    el.style.height = `${width * 0.45}%`;
    wispsRoot.appendChild(el);
    return {
      el,
      x: 8 + ((index * 17) % 70),
      y: 40 + ((index * 9) % 16),
      dx: 6 + (index % 4) * 2,
      dy: 1.5 * ((index % 2) * 2 - 1),
      dur: 7 + (index % 3) * 1.4,
      delay: index * 0.7,
      op: 0.35 + (index % 3) * 0.12,
    };
  });

  const shards: Shard[] = Array.from({ length: 10 }, (_, index) => {
    const el = document.createElement('div');
    el.className = 'intro-splash__shard';
    const size = 4 + (index * 13) % 8;
    el.style.width = `${size}px`;
    el.style.height = `${size * 1.35}px`;
    el.style.background = SHARD_PALETTE[index % SHARD_PALETTE.length];
    shardsRoot.appendChild(el);
    return {
      el,
      x: 6 + ((index * 37) % 88),
      y: 6 + ((index * 53) % 86),
      dx: 10 + ((index * 17) % 24),
      dy: -(36 + ((index * 23) % 80)),
      rot0: (index * 41) % 180,
      drot: 50 + ((index * 19) % 80),
      dur: 4.4 + (index % 5) * 0.7,
      delay: (index * 0.63) % 4.4,
      op: 0.32 + (index % 4) * 0.12,
    };
  });

  let titleAnim: Animation | null = null;
  let titleAnimReady = false;

  function ensureTitleAnim(): Animation | null {
    if (titleAnimReady) return titleAnim;
    titleAnimReady = true;
    if (typeof title.animate !== 'function') return null;
    titleAnim = title.animate(
      [
        { offset: 0, opacity: 0, transform: 'translateY(16px) scale(0.97)', filter: 'blur(8px)' },
        { offset: 0.55, opacity: 1 },
        { offset: 1, opacity: 1, transform: 'none', filter: 'blur(0px)' },
      ],
      { duration: T.titleDur * 1000, easing: 'cubic-bezier(0.22, 0.9, 0.28, 1)', fill: 'both' },
    );
    titleAnim.pause();
    return titleAnim;
  }

  function seek(time: number, reduced: boolean): void {
    const t = clamp(time, 0, DURATION);

    let k = 0;
    if (t >= T.panEnd) k = 1;
    else if (t > T.panStart) k = easeInOutCubic((t - T.panStart) / (T.panEnd - T.panStart));
    const scale = lerp(SCALE0, SCALE1, k);
    const visibleTop = k * (1 - 1280 / (2260 * SCALE1) - 18 / 2260);
    const ty = -visibleTop * scale * 100;
    sceneLayer.style.transform = `translateY(${ty}%) scale(${scale})`;

    fade.style.opacity = reduced ? '0' : String(t >= T.fadeInEnd ? 0 : 1 - t / T.fadeInEnd);

    let flashOp = 0;
    if (!reduced && t >= T.flashStart && t < T.flashEnd) {
      if (t <= T.flashPeak) flashOp = (t - T.flashStart) / (T.flashPeak - T.flashStart);
      else flashOp = 1 - (t - T.flashPeak) / (T.flashEnd - T.flashPeak);
      flashOp = Math.pow(clamp(flashOp, 0, 1), 0.85);
    }
    flash.style.opacity = String(flashOp * 0.94);

    let scrimT = 0;
    if (t >= T.titleStart + 0.45) scrimT = 1;
    else if (t > T.flashStart) scrimT = clamp((t - T.flashStart) / 0.8, 0, 1);
    if (reduced) scrimT = 1;
    scrim.style.opacity = String(scrimT);

    const anim = ensureTitleAnim();
    if (anim) {
      if (reduced) {
        anim.currentTime = T.titleDur * 1000;
      } else if (t < T.titleStart) {
        anim.currentTime = 0;
      } else {
        anim.currentTime = Math.min((t - T.titleStart) * 1000, T.titleDur * 1000);
      }
    } else {
      const progress = reduced ? 1 : clamp((t - T.titleStart) / T.titleDur, 0, 1);
      title.style.opacity = String(progress);
      title.style.transform = progress >= 1 ? 'none' : `translateY(${16 * (1 - progress)}px) scale(${0.97 + 0.03 * progress})`;
    }

    let tapOp = 0;
    if (t >= T.tapIn) tapOp = 1;
    else if (t > T.tapStart) tapOp = (t - T.tapStart) / (T.tapIn - T.tapStart);
    if (reduced) tapOp = 1;
    const tapPulse = reduced ? 1 : 0.84 + 0.16 * Math.sin(t * 2.4);
    tap.style.opacity = String(tapOp * tapPulse);

    const titleOn = reduced || t >= T.titleStart;
    ring1.style.transform = reduced || !titleOn ? 'none' : `rotate(${t * (360 / 26)}deg)`;
    ring2.style.transform = reduced || !titleOn ? 'none' : `rotate(${-t * (360 / 18)}deg)`;

    vignette.style.opacity = String(lerp(0.7, 1, k));

    glows.forEach((glow, index) => {
      const pulse = reduced
        ? 0.72
        : 0.62 + 0.28 * Math.sin(t * (1.6 + (index % 5) * 0.22) + index * 0.7)
          + 0.1 * Math.sin(t * (4.4 + (index % 3)) + index);
      glow.el.style.opacity = String(clamp(pulse, 0.4, 1));
    });

    orbits.forEach((orbit) => {
      if (reduced) {
        orbit.el.style.opacity = '0';
        return;
      }
      const angle = orbit.phase + (t / orbit.period) * Math.PI * 2;
      const x = Math.cos(angle) * orbit.r;
      const y = Math.sin(angle) * orbit.r * 0.72;
      const unit = sceneLayer.offsetWidth / 100;
      orbit.el.style.transform = `translate(${x * unit}px, ${y * unit}px)`;
      orbit.el.style.opacity = '0.85';
    });

    if (!reduced) {
      const dx = 18 * Math.sin(t * 1.05);
      const dy = 7 * Math.sin(t * 0.72 + 0.9);
      windOffset.setAttribute('dx', dx.toFixed(2));
      windOffset.setAttribute('dy', dy.toFixed(2));
      const freq = 0.012 + 0.0035 * (0.5 + 0.5 * Math.sin(t * 0.9));
      windNoise.setAttribute('baseFrequency', `${freq.toFixed(4)} ${(freq * 2.25).toFixed(4)}`);
      windDisp.setAttribute('scale', (14 + 4 * Math.sin(t * 1.35 + 0.4)).toFixed(2));
    }

    wisps.forEach((wisp) => {
      if (reduced) {
        wisp.el.style.opacity = '0';
        return;
      }
      const u = ((t + wisp.delay) % wisp.dur) / wisp.dur;
      wisp.el.style.left = `${wisp.x + u * wisp.dx}%`;
      wisp.el.style.top = `${wisp.y + u * wisp.dy}%`;
      wisp.el.style.opacity = String(Math.sin(u * Math.PI) * wisp.op);
    });

    shards.forEach((shard) => {
      if (reduced) {
        shard.el.style.opacity = '0';
        return;
      }
      const u = ((t + shard.delay) % shard.dur) / shard.dur;
      shard.el.style.left = `${shard.x + u * shard.dx}%`;
      shard.el.style.top = `${shard.y + u * shard.dy}%`;
      shard.el.style.transform = `rotate(${shard.rot0 + u * shard.drot}deg)`;
      shard.el.style.opacity = String(Math.sin(u * Math.PI) * shard.op);
    });
  }

  let start = performance.now();
  let raf = 0;
  let finished = false;
  let entered = false;

  function stopRaf(): void {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function jumpToEnd(): void {
    stopRaf();
    finished = true;
    root.dataset.introState = 'ended';
    seek(DURATION, reduce);
  }

  function cleanup(): void {
    stopRaf();
    root.removeEventListener('pointerdown', onSurfacePointerDown);
    root.removeEventListener('click', onSurfaceClick);
    window.removeEventListener('keydown', onKeydown);
  }

  function proceed(): void {
    if (entered) return;
    entered = true;
    cleanup();
    sessionTeardown = null;
    activeRoot = null;
    root.remove();
    options.onEnterMenu();
  }

  function advance(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!finished) {
      jumpToEnd();
      return;
    }
    proceed();
  }

  let ignoreClickUntil = 0;

  function onSurfacePointerDown(event: PointerEvent): void {
    ignoreClickUntil = performance.now() + 800;
    advance(event);
  }

  function onSurfaceClick(event: MouseEvent): void {
    if (event.detail > 0 && performance.now() < ignoreClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    advance(event);
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Escape') return;
    advance(event);
  }

  function frame(now: number): void {
    const t = (now - start) / 1000;
    if (t >= DURATION) {
      seek(DURATION, false);
      finished = true;
      root.dataset.introState = 'ended';
      raf = 0;
      return;
    }
    seek(t, false);
    raf = requestAnimationFrame(frame);
  }

  activeRoot = root;
  document.body.appendChild(root);

  if (reduce) {
    finished = true;
    root.dataset.introState = 'ended';
    seek(DURATION, true);
  } else {
    seek(0, false);
    raf = requestAnimationFrame(frame);
  }

  root.addEventListener('pointerdown', onSurfacePointerDown);
  root.addEventListener('click', onSurfaceClick);
  window.addEventListener('keydown', onKeydown);

  sessionTeardown = () => {
    entered = true;
    cleanup();
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function must<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Intro splash is missing ${selector}`);
  return el;
}
