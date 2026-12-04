import { describe, expect, it } from 'vitest';
import { introSplashEndView } from '../src/ui/introSplash';

const HERO_IDS = ['curseblade', 'soldier', 'pathfinder'] as const;
const HEAD_TOPS: Record<(typeof HERO_IDS)[number], number> = {
  curseblade: 0.677,
  soldier: 0.673,
  pathfinder: 0.681,
};
const HEADROOM = 0.05;
const VIEWPORTS = [
  { name: 'phone 390x844', width: 390, height: 844 },
  { name: 'portrait 720x1280', width: 720, height: 1280 },
  { name: 'desktop 1280x720', width: 1280, height: 720 },
  { name: 'desktop 1920x1080', width: 1920, height: 1080 },
];

describe('introSplashEndView', () => {
  for (const heroId of HERO_IDS) {
    for (const viewport of VIEWPORTS) {
      it(`keeps ${heroId}'s head in frame at pan end on ${viewport.name}`, () => {
        const view = introSplashEndView(heroId, viewport.width, viewport.height, 1);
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
      const view = introSplashEndView(heroId, 1280, 720, 1);
      expect(view.visibleTop).toBeLessThan(0.69);
    }
  });
});
