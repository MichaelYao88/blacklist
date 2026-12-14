import { describe, expect, it } from 'vitest';
import {
  INTRO_SPLASH_FRAME_WIDTH,
  SPLASH_WEAPON_BOTTOMS,
  introSplashEndView,
} from '../src/ui/introSplash';

const HERO_IDS = ['curseblade', 'soldier', 'pathfinder'] as const;
const HEAD_TOPS: Record<(typeof HERO_IDS)[number], number> = {
  curseblade: 0.6257,
  soldier: 0.6210,
  pathfinder: 0.6303,
};
const HEADROOM = 0.05;
const VIEWPORTS = [
  { name: 'phone 390x844', width: 390, height: 844 },
  { name: 'portrait 720x1280', width: 720, height: 1280 },
  { name: 'desktop 1280x720', width: 1280, height: 720 },
  { name: 'desktop 1920x1080', width: 1920, height: 1080 },
];

function frameSize(viewport: (typeof VIEWPORTS)[number]): { width: number; height: number } {
  const isWide = viewport.width / viewport.height > 9 / 16 + 0.05;
  return isWide
    ? { width: viewport.width * INTRO_SPLASH_FRAME_WIDTH, height: viewport.height }
    : { width: viewport.width, height: viewport.height };
}

describe('introSplashEndView', () => {
  it('uses a frame width in the 15–20% narrower range', () => {
    expect(INTRO_SPLASH_FRAME_WIDTH).toBeGreaterThanOrEqual(0.8);
    expect(INTRO_SPLASH_FRAME_WIDTH).toBeLessThanOrEqual(0.85);
  });

  for (const heroId of HERO_IDS) {
    for (const viewport of VIEWPORTS) {
      it(`keeps ${heroId}'s head in frame at pan end on ${viewport.name}`, () => {
        const size = frameSize(viewport);
        const view = introSplashEndView(heroId, size.width, size.height, 1);
        const headTop = HEAD_TOPS[heroId];

        expect(view.visibleTop).toBeLessThanOrEqual(headTop - HEADROOM + 1e-6);
        expect(view.visibleTop + view.visibleFrac).toBeGreaterThanOrEqual(headTop);
        expect(view.visibleTop).toBeGreaterThanOrEqual(0);
        expect(view.visibleTop + view.visibleFrac).toBeLessThanOrEqual(1 + 1e-6);
      });
    }
  }

  it('stops the desktop pan clearly earlier than the old 0.70 end top', () => {
    for (const heroId of HERO_IDS) {
      const view = introSplashEndView(
        heroId,
        1280 * INTRO_SPLASH_FRAME_WIDTH,
        720,
        1,
      );
      expect(view.visibleTop).toBeLessThan(0.69);
    }
  });

  for (const viewport of VIEWPORTS.filter((v) => v.width / v.height > 9 / 16 + 0.05)) {
    it(`shows the full Curseblade sword and headroom on ${viewport.name}`, () => {
      const size = frameSize(viewport);
      const view = introSplashEndView('curseblade', size.width, size.height, 1);
      const weaponBottom = SPLASH_WEAPON_BOTTOMS.curseblade as number;

      expect(view.visibleTop + view.visibleFrac).toBeGreaterThanOrEqual(weaponBottom - 1e-6);
      expect(view.visibleTop).toBeLessThanOrEqual(HEAD_TOPS.curseblade - HEADROOM + 1e-6);
      expect(view.scale).toBeCloseTo(view.finalScale, 10);
    });

    it(`shows the full Soldier mace and headroom on ${viewport.name}`, () => {
      const size = frameSize(viewport);
      const view = introSplashEndView('soldier', size.width, size.height, 1);
      const weaponBottom = SPLASH_WEAPON_BOTTOMS.soldier as number;

      expect(view.visibleTop + view.visibleFrac).toBeGreaterThanOrEqual(weaponBottom - 1e-6);
      expect(view.visibleTop).toBeLessThanOrEqual(HEAD_TOPS.soldier - HEADROOM + 1e-6);
      expect(view.scale).toBeCloseTo(view.finalScale, 10);
    });

    it(`keeps the Pathfinder desktop end framing unchanged on ${viewport.name}`, () => {
      const size = frameSize(viewport);
      const view = introSplashEndView('pathfinder', size.width, size.height, 1);

      expect(view.finalScale).toBeCloseTo(1.04, 6);
      expect(Math.abs(view.visibleTop - (HEAD_TOPS.pathfinder - HEADROOM))).toBeLessThan(0.001);
      expect(view.scale).toBeCloseTo(view.finalScale, 10);
    });
  }

  for (const viewport of VIEWPORTS.filter((v) => v.width / v.height <= 9 / 16 + 0.05)) {
    for (const heroId of HERO_IDS) {
      it(`keeps ${heroId}'s default portrait end framing on ${viewport.name}`, () => {
        const size = frameSize(viewport);
        const view = introSplashEndView(heroId, size.width, size.height, 1);

        expect(view.isWide).toBe(false);
        expect(view.finalScale).toBeCloseTo(1.12, 6);
        expect(Math.abs(view.visibleTop - (1 - 18 / 1950 - view.visibleFrac))).toBeLessThan(1e-9);

        if (viewport.name === 'phone 390x844') {
          expect(Math.abs(view.visibleTop - 0.2773)).toBeLessThan(0.001);
        }

        const weaponBottom = SPLASH_WEAPON_BOTTOMS[heroId];
        if (weaponBottom !== undefined) {
          expect(view.visibleTop + view.visibleFrac).toBeGreaterThanOrEqual(weaponBottom - 1e-6);
        }
      });
    }
  }
});
