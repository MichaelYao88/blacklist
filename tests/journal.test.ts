import { describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { possibleWords } from '../src/core/parrot';
import type { JournalRow } from '../src/core/types';
import { game } from '../src/game';

function candidatesFor(rows: JournalRow[]): string[] {
  return possibleWords(CONTENT.answers, {
    clues: rows.map((row) => ({ word: row.word, tiles: row.tiles })),
    presentHints: [],
    absentHints: [],
    purged: [],
    excluded: [],
  });
}

describe('The Journal', () => {
  it('starts with ADIEU, reveals the no-match opener, and caps at six guesses', () => {
    for (let index = 0; index < 30; index++) {
      const { state } = game.newRun({ seed: `journal-${index}`, character: 'tracer' });
      const rows = state.round!.journal;
      const answer = state.round!.answer;
      expect(rows.length).toBeGreaterThanOrEqual(2);
      expect(rows.length).toBeLessThanOrEqual(6);
      expect(rows[0].word).toBe('adieu');
      expect(rows[0].visible).toBe(true);

      const adieuMissed = rows[0].tiles.every((tile) => tile === 'absent');
      const opener = rows[1];
      expect(opener.visible).toBe(adieuMissed);
      if (adieuMissed) {
        expect(['stony', 'story']).toContain(opener.word);
        expect(opener.word).not.toBe(answer);
      } else {
        expect(opener.word).not.toBe('adieu');
      }
    }
  });

  it('only moves yellows and keeps greens on the next guess', () => {
    for (let index = 0; index < 30; index++) {
      const { state } = game.newRun({ seed: `journal-move-${index}`, character: 'tracer' });
      const rows = state.round!.journal;
      for (let rowIndex = 1; rowIndex < rows.length; rowIndex++) {
        const previous = rows[rowIndex - 1];
        const current = rows[rowIndex];
        expect(CONTENT.answers).toContain(current.word);
        for (let slot = 0; slot < 5; slot++) {
          if (previous.tiles[slot] === 'correct') {
            expect(current.word[slot], `${index}:${rowIndex}:${slot}`)
              .toBe(previous.word[slot]);
          }
          if (previous.tiles[slot] === 'present') {
            expect(current.word[slot], `${index}:${rowIndex}:${slot}`)
              .not.toBe(previous.word[slot]);
          }
        }
        expect(candidatesFor(rows.slice(0, rowIndex))).toContain(current.word);
      }
    }
  });

  it('hides the letters of later rows in the view but keeps their colors', () => {
    const { state } = game.newRun({ seed: 'journal-view', character: 'tracer' });
    const rows = state.round!.journal;
    const view = game.view(state);
    expect(view.journal).toHaveLength(rows.length);
    view.journal.forEach((row, index) => {
      expect(row.tiles).toEqual(rows[index].tiles);
      if (rows[index].visible) {
        expect(row.word).toBe(rows[index].word);
      } else {
        expect(row.word).toBeUndefined();
      }
    });
  });
});
