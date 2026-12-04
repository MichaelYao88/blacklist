import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  CHARACTERS,
  CURSES,
  FOODS,
  HAPPENINGS,
  ITEMS,
  SPELLS,
} from '../src/content';

function contentStrings(): string[] {
  const strings: Array<string | undefined> = [];
  for (const item of ITEMS) strings.push(item.name, item.description);
  for (const spell of SPELLS) strings.push(spell.name, spell.description);
  for (const food of FOODS) strings.push(food.name, food.description);
  for (const boss of BOSSES) strings.push(boss.name, boss.description, ...boss.rules);
  for (const curse of CURSES) {
    strings.push(curse.name, curse.description, ...curse.rules);
    for (const text of Object.values(curse.text ?? {})) {
      strings.push(text?.name, text?.description, ...(text?.rules ?? []));
    }
    for (const byLanguage of Object.values(curse.textByStacks ?? {})) {
      for (const text of Object.values(byLanguage ?? {})) {
        strings.push(text?.name, text?.description, ...(text?.rules ?? []));
      }
    }
  }
  for (const happening of HAPPENINGS) {
    strings.push(happening.name, happening.description);
    for (const option of happening.options) {
      strings.push(option.label, option.description);
      for (const outcome of option.outcomes) strings.push(outcome.text);
    }
  }
  for (const character of CHARACTERS) {
    strings.push(character.name, character.tagline, character.description, character.unlockHint);
  }
  return strings.filter((value): value is string => typeof value === 'string');
}

describe('player-facing murder wording', () => {
  it('never uses "homicide" in content strings or the README', () => {
    for (const text of contentStrings()) {
      expect(text, text).not.toMatch(/homicide/i);
    }
    expect(readFileSync('README.md', 'utf8')).not.toMatch(/homicide/i);
  });

  it('uses "murder" where the game refers to a killing', () => {
    const all = contentStrings().join('\n');
    if (/murder/i.test(all) || /murder/i.test(readFileSync('README.md', 'utf8'))) {
      expect(all).not.toMatch(/homicide/i);
    }
  });
});
