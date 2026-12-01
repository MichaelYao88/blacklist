/**
 * Ascension adds extra curse drafts during the run. There are no stat
 * modifiers and no curses before level 1.
 */

export const ASCENSION_MAX = 20;

/**
 * Curse floors, in order. Levels 4 through 28 already have a normal curse
 * draft; the finale holds three more after the Floor Boss. Extra Ascension
 * curses stack on these same floors, adding more drafts to the same stop.
 */
const EXTRA_CURSE_LEVELS = [4, 8, 12, 16, 20, 24, 28, 31, 32, 33, 31, 32] as const;

export function ascensionExtraCurses(level: number): number {
  return Math.max(0, Math.min(ASCENSION_MAX, Math.floor(level) || 0));
}

/** How many additional curse drafts happen on each floor. */
export function ascensionExtraCurseCounts(level: number): Map<number, number> {
  const counts = new Map<number, number>();
  const total = ascensionExtraCurses(level);
  for (let index = 0; index < total; index++) {
    const floor = EXTRA_CURSE_LEVELS[index % EXTRA_CURSE_LEVELS.length];
    counts.set(floor, (counts.get(floor) ?? 0) + 1);
  }
  return counts;
}

export function ascensionSummary(level: number): string {
  const extra = ascensionExtraCurses(level);
  if (extra === 0) return 'Base run. No extra curses.';
  if (extra === 1) return 'Draft an extra curse at level 4.';
  if (extra === 2) return 'Draft an extra curse at level 4 and level 8.';
  return `Draft ${extra} extra curses along the way.`;
}
