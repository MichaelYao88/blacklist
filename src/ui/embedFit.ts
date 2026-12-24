/** Desktop combat needs about 800px of height. Shorter or narrower
 *  desktop embeds (Wavedash, itch) keep that layout and scale it down. */
export const EMBED_FIT_MIN_WIDTH = 861;
export const EMBED_FIT_DESIGN_WIDTH = 1280;
export const EMBED_FIT_DESIGN_HEIGHT = 800;

let installed = false;

export function embedFitScale(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 1;
  }
  if (width < EMBED_FIT_MIN_WIDTH) return 1;
  if (width >= EMBED_FIT_DESIGN_WIDTH && height >= EMBED_FIT_DESIGN_HEIGHT) return 1;
  return Math.min(1, width / EMBED_FIT_DESIGN_WIDTH, height / EMBED_FIT_DESIGN_HEIGHT);
}

export function applyEmbedFit(
  width = typeof window === 'undefined' ? 0 : window.innerWidth,
  height = typeof window === 'undefined' ? 0 : window.innerHeight,
): number {
  if (typeof document === 'undefined') return 1;
  const scale = embedFitScale(width, height);
  const root = document.documentElement;
  if (scale >= 0.999) {
    root.classList.remove('embed-fit');
    root.style.removeProperty('--embed-scale');
    return 1;
  }
  root.classList.add('embed-fit');
  root.style.setProperty('--embed-scale', scale.toFixed(4));
  return scale;
}

export function installEmbedFit(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  applyEmbedFit();
  window.addEventListener('resize', () => {
    applyEmbedFit();
  }, { passive: true });
}

installEmbedFit();
