/**
 * Ascension adds extra curse drafts before the run starts. There are no stat
 * modifiers and no curses before level 1.
 */

export const ASCENSION_MAX = 20;

export function ascensionExtraCurses(level: number): number {
  return Math.max(0, Math.min(ASCENSION_MAX, Math.floor(level) || 0));
}

export function ascensionSummary(level: number): string {
  const extra = ascensionExtraCurses(level);
  if (extra === 0) return 'Base run. No extra curses.';
  if (extra === 1) return 'Draft 1 extra curse before the run starts.';
  return `Draft ${extra} extra curses before the run starts.`;
}
