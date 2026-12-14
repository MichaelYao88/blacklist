import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CURSES } from '../src/content/curses';

describe('curse art', () => {
  it('gives every curse its own art id', () => {
    const ids = CURSES.map((curse) => curse.art);
    expect(new Set(ids).size).toBe(ids.length);
    for (const curse of CURSES) expect(curse.art).toBe(curse.id);
  });

  it('ships a 96x96 card png for every curse', () => {
    for (const curse of CURSES) {
      const file = resolve(__dirname, '../src/assets/sprites/enemies/cards', curse.art + '.png');
      expect(existsSync(file), curse.art).toBe(true);
    }
  });
});
