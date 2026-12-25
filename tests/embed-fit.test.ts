// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyEmbedFit,
  EMBED_FIT_DESIGN_HEIGHT,
  EMBED_FIT_DESIGN_WIDTH,
  embedFitScale,
} from '../src/ui/embedFit';

describe('embedFitScale', () => {
  it('leaves mobile and full-size desktop viewports unscaled', () => {
    expect(embedFitScale(390, 844)).toBe(1);
    expect(embedFitScale(860, 540)).toBe(1);
    expect(embedFitScale(1280, 800)).toBe(1);
    expect(embedFitScale(1440, 900)).toBe(1);
    expect(embedFitScale(1920, 1080)).toBe(1);
  });

  it('scales constrained desktop embeds to the 1280×800 design frame', () => {
    expect(embedFitScale(960, 540)).toBeCloseTo(540 / EMBED_FIT_DESIGN_HEIGHT, 5);
    expect(embedFitScale(1024, 576)).toBeCloseTo(576 / EMBED_FIT_DESIGN_HEIGHT, 5);
    expect(embedFitScale(1120, 630)).toBeCloseTo(630 / EMBED_FIT_DESIGN_HEIGHT, 5);
    expect(embedFitScale(1280, 640)).toBeCloseTo(640 / EMBED_FIT_DESIGN_HEIGHT, 5);
    expect(embedFitScale(1280, 720)).toBeCloseTo(720 / EMBED_FIT_DESIGN_HEIGHT, 5);
    expect(embedFitScale(1100, 900)).toBeCloseTo(1100 / EMBED_FIT_DESIGN_WIDTH, 5);
  });
});

describe('applyEmbedFit', () => {
  afterEach(() => {
    document.documentElement.classList.remove('embed-fit');
    document.documentElement.style.removeProperty('--embed-scale');
  });

  it('marks a short desktop embed and clears a full-size window', () => {
    expect(applyEmbedFit(960, 540)).toBeCloseTo(0.675, 5);
    expect(document.documentElement.classList.contains('embed-fit')).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--embed-scale')).toBe('0.6750');

    expect(applyEmbedFit(1440, 900)).toBe(1);
    expect(document.documentElement.classList.contains('embed-fit')).toBe(false);
    expect(document.documentElement.style.getPropertyValue('--embed-scale')).toBe('');
  });
});
