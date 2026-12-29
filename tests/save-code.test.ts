// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSaveCode, encodeSaveCode, encodeSavePayload } from '../src/ui/saveCode';
import { generateSaveCode, importSaveProgress, readMeta } from '../src/ui/store';

const META_KEY = 'blacklist.meta.v1';

function putMeta(meta: Record<string, unknown>): void {
  localStorage.setItem(META_KEY, JSON.stringify(meta));
}

const sourceMeta = {
  unlockVersion: 2,
  runs: 12,
  wins: 3,
  bestAct: 4,
  bestLevel: 24,
  ascension: 6,
  selectedAscension: 3,
  ascensionPicked: true,
  simpleWords: true,
  sixMode: true,
  sixModeUnlocked: true,
  language: 'fr',
  simpleWordsUnlocked: true,
  simpleWordsAskedRun: 4,
  nextRunGold: 7,
  tutorialsSeen: ['shop'],
  cursebladePlayed: true,
  characters: ['runner', 'shotcaller', 'farmer', 'necromancer', 'phoenix'],
  victoriousCharacters: ['runner', 'necromancer'],
  ascensionClears: { runner: [0, 1], necromancer: [2, 6] },
  purchases: { necronomicon: 1, 'double-cheeseburger': 4 },
  foodCounts: { 'double-cheeseburger': 3, necronomicon: 2 },
  purgedCount: 7,
  dismissedCharacterTips: ['phoenix'],
  damageTutorialDismissed: true,
  history: [{
    at: 1,
    result: 'victory',
    level: 24,
    act: 3,
    curses: ['hexile'],
    items: [],
    equippedItems: [],
    goldEarned: 1,
    damageTaken: 2,
    rounds: 3,
    guesses: 4,
    solves: 2,
    solveMs: 100,
    playMs: 200,
  }],
  itemCounts: { necronomicon: 1 },
  curseCounts: { hexile: 1 },
  mysteriousCounts: { 'red-amulet': 2, 'silver-key': 0, 'nonsensical-map': 1 },
  storyPersonal: { runner: ['story-runner-a1', 'story-runner-a5'] },
  storyEncounters: ['vignette-runner-gate-count', 'pair-runner-shotcaller'],
  storyLastEncounter: 'pair-runner-shotcaller',
  storyFinaleChoices: { runner: 'carve' },
  totalPlayMs: 1000,
  totalSolveMs: 500,
  totalSolves: 8,
  totalRounds: 10,
  totalGuesses: 20,
  totalGold: 300,
  totalDamage: 40,
};

const destinationMeta = {
  unlockVersion: 2,
  runs: 2,
  wins: 1,
  bestAct: 1,
  bestLevel: 8,
  ascension: 1,
  selectedAscension: 1,
  ascensionPicked: true,
  simpleWords: false,
  sixMode: false,
  sixModeUnlocked: true,
  language: 'de',
  simpleWordsUnlocked: true,
  simpleWordsAskedRun: 2,
  nextRunGold: 2,
  tutorialsSeen: ['silver'],
  cursebladePlayed: false,
  characters: ['runner', 'shotcaller', 'farmer', 'pathfinder'],
  victoriousCharacters: ['runner'],
  ascensionClears: { runner: [0] },
  purchases: { inkcap: 1 },
  foodCounts: { inkcap: 1 },
  purgedCount: 2,
  dismissedCharacterTips: ['pathfinder'],
  damageTutorialDismissed: true,
  history: [{
    at: 9,
    result: 'defeat',
    level: 4,
    act: 0,
    curses: ['censor'],
    items: [],
    equippedItems: [],
    goldEarned: 2,
    damageTaken: 3,
    rounds: 1,
    guesses: 2,
    solves: 1,
    solveMs: 50,
    playMs: 100,
  }],
  itemCounts: { inkcap: 1 },
  curseCounts: { censor: 1 },
  mysteriousCounts: { 'red-amulet': 1, 'silver-key': 1, 'nonsensical-map': 0 },
  storyPersonal: { farmer: ['story-farmer-a1'] },
  storyEncounters: ['vignette-farmer-first-row'],
  storyLastEncounter: 'vignette-farmer-first-row',
  storyFinaleChoices: { farmer: 'plant' },
  totalPlayMs: 50,
  totalSolveMs: 10,
  totalSolves: 1,
  totalRounds: 2,
  totalGuesses: 3,
  totalGold: 4,
  totalDamage: 5,
};

beforeEach(() => {
  localStorage.clear();
});

describe('save code format', () => {
  it('round-trips every included field and omits defaults', () => {
    putMeta(sourceMeta);
    const code = generateSaveCode();
    expect(code).toMatch(/^BL1-[A-Za-z0-9_-]+\.[0-9a-f]{8}$/);
    expect(code).not.toContain(' ');
    expect(code.length).toBeLessThan(3_000);
    const encoded = code.slice(4, code.lastIndexOf('.'));
    const payload = JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
    expect(payload).not.toHaveProperty('x');
    expect(payload.c).toEqual(['necromancer', 'phoenix']);
    expect(payload.s6).toBe(true);
    expect(payload).not.toHaveProperty('language');
    expect(payload).not.toHaveProperty('selectedAscension');

    const decoded = decodeSaveCode(code);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.progress).toMatchObject({
      ascension: 6,
      sixModeUnlocked: true,
      simpleWordsUnlocked: true,
      cursebladePlayed: true,
      purgedCount: 7,
      runs: 12,
      wins: 3,
      bestAct: 4,
      bestLevel: 24,
      totalPlayMs: 1000,
      totalSolveMs: 500,
      totalSolves: 8,
      totalRounds: 10,
      totalGuesses: 20,
      totalGold: 300,
      totalDamage: 40,
      mysteriousCounts: { 'red-amulet': 2, 'silver-key': 0, 'nonsensical-map': 1 },
    });
    expect(decoded.progress.characters).toEqual([
      'runner', 'shotcaller', 'farmer', 'necromancer', 'phoenix',
    ]);
    expect(decoded.progress.ascensionClears).toEqual({ runner: [0, 1], necromancer: [2, 6] });
    expect(decoded.progress.foodCounts).toEqual({ 'double-cheeseburger': 3, necronomicon: 2 });
    expect(decoded.progress.purchases).toEqual({ 'double-cheeseburger': 4, necronomicon: 1 });
    expect(decoded.progress.storyPersonal).toEqual({
      runner: ['story-runner-a1', 'story-runner-a5'],
    });
    expect(decoded.progress.storyEncounters).toEqual([
      'pair-runner-shotcaller', 'vignette-runner-gate-count',
    ]);
    expect(decoded.progress.storyFinaleChoices).toEqual({ runner: 'carve' });
  });

  it('accepts whitespace and line wraps in pasted codes', () => {
    putMeta(sourceMeta);
    const code = generateSaveCode();
    const wrapped = `  ${code.slice(0, 24)}\n${code.slice(24, 60)}\n  ${code.slice(60)}  `;
    expect(decodeSaveCode(wrapped).ok).toBe(true);
  });

  it('rejects a bad checksum, a bad prefix, and a truncated code', () => {
    putMeta({ characters: ['runner', 'necromancer'] });
    const code = generateSaveCode();
    const changedChecksum = code.slice(0, -1) + (code.endsWith('0') ? '1' : '0');
    const checksum = decodeSaveCode(changedChecksum);
    expect(checksum.ok).toBe(false);
    if (!checksum.ok) expect(checksum.code).toBe('checksum');

    const changedPayload = `${code.slice(0, 5)}${code[5] === 'A' ? 'B' : 'A'}${code.slice(6)}`;
    const payload = decodeSaveCode(changedPayload);
    expect(payload.ok).toBe(false);
    if (!payload.ok) expect(payload.code).toBe('checksum');

    const truncated = decodeSaveCode(code.slice(0, -12));
    expect(truncated.ok).toBe(false);

    const version = decodeSaveCode(code.replace('BL1-', 'BL2-'));
    expect(version.ok).toBe(false);
    if (!version.ok) expect(version.code).toBe('unsupported');

    const garbage = decodeSaveCode('not a code');
    expect(garbage.ok).toBe(false);
    if (!garbage.ok) expect(garbage.code).toBe('invalid');
  });

  it('ignores extra fields and unknown ids without prototype pollution', () => {
    const parsed = JSON.parse(`{
      "x": {"anything": true},
      "__proto__": {"polluted": true},
      "c": ["runner", "not-a-character", "necromancer"],
      "vc": ["necromancer", "villain"],
      "ac": {"not-a-character": [1], "necromancer": [2]},
      "pu": {"necronomicon": 2, "bogus": 999},
      "fc": {"double-cheeseburger": 3, "bogus": -1},
      "mc": {"red-amulet": 4, "bogus": 12},
      "sp": {"runner": ["story-runner-a1", "bogus"], "bogus": ["story-runner-a1"]},
      "se": ["vignette-runner-gate-count", "bogus"],
      "sf": {"runner": "carve", "bogus": "carve"},
      "s6": true
    }`) as Record<string, unknown>;
    const result = decodeSaveCode(encodeSavePayload(parsed));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.progress.characters).toEqual(['runner', 'shotcaller', 'farmer', 'necromancer']);
    expect(result.progress.victoriousCharacters).toEqual(['necromancer']);
    expect(result.progress.ascensionClears).toEqual({ necromancer: [2] });
    expect(result.progress.purchases).toEqual({ necronomicon: 2 });
    expect(result.progress.foodCounts).toEqual({ 'double-cheeseburger': 3 });
    expect(result.progress.mysteriousCounts).toEqual({
      'red-amulet': 4, 'silver-key': 0, 'nonsensical-map': 0,
    });
    expect(result.progress.storyPersonal).toEqual({ runner: ['story-runner-a1'] });
    expect(result.progress.storyEncounters).toEqual(['vignette-runner-gate-count']);
    expect(result.progress.storyFinaleChoices).toEqual({ runner: 'carve' });
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });

  it('clamps numeric ranges, drops invalid list entries, and caps wins at runs', () => {
    const result = decodeSaveCode(encodeSavePayload({
      c: ['runner', 'necromancer', 'unknown'],
      a: 999,
      ac: { necromancer: [-1, 2.9, 21, 20] },
      r: 10.9,
      w: 99,
      pg: -5,
      ba: -2,
      bl: 1e100,
      pu: { necronomicon: 2.8, bogus: 5 },
      fc: { 'double-cheeseburger': -1 },
      mc: { 'red-amulet': 3.7 },
      s6: false,
      sw: false,
    }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.progress.ascension).toBe(20);
    expect(result.progress.ascensionClears).toEqual({ necromancer: [2, 20] });
    expect(result.progress.runs).toBe(10);
    expect(result.progress.wins).toBe(10);
    expect(result.progress.purgedCount).toBe(0);
    expect(result.progress.bestAct).toBe(0);
    expect(result.progress.bestLevel).toBe(Number.MAX_SAFE_INTEGER);
    expect(result.progress.purchases).toEqual({ necronomicon: 2 });
    expect(result.progress.foodCounts).toEqual({});
    expect(result.progress.mysteriousCounts['red-amulet']).toBe(3);
  });

  it('rejects known fields with the wrong type instead of silently wiping them', () => {
    for (const payload of [
      { a: '5' },
      { r: true },
      { c: 'runner' },
      { pu: [] },
      { sf: { runner: 3 } },
      { s6: 1 },
    ]) {
      const result = decodeSaveCode(encodeSavePayload(payload));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.code).toBe('invalid');
    }
  });

  it('encodes omitted zero and empty values consistently', () => {
    const code = encodeSaveCode(readMeta());
    const payload = atob(code.slice(4, code.lastIndexOf('.')).replace(/-/g, '+').replace(/_/g, '/'));
    expect(payload).toBe('{}');
    const decoded = decodeSaveCode(code);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.progress.characters).toEqual(['runner', 'shotcaller', 'farmer']);
    expect(decoded.progress.mysteriousCounts).toEqual({
      'red-amulet': 0, 'silver-key': 0, 'nonsensical-map': 0,
    });
    expect(encodeSavePayload({})).toBe(code);
  });
});

describe('save code import', () => {
  it('replaces included fields while preserving excluded local state and the active run', () => {
    putMeta(sourceMeta);
    const decoded = decodeSaveCode(generateSaveCode());
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    localStorage.clear();
    putMeta(destinationMeta);
    localStorage.setItem('blacklist.run.v1', '{"active":true}');

    const imported = importSaveProgress(decoded.progress);
    expect(imported).not.toBeNull();
    const meta = readMeta();
    expect(meta.characters).toEqual(['runner', 'shotcaller', 'farmer', 'necromancer', 'phoenix']);
    expect(meta.ascension).toBe(6);
    expect(meta.runs).toBe(12);
    expect(meta.victoriousCharacters).toEqual(['necromancer', 'runner']);
    expect(meta.ascensionClears).toEqual({ necromancer: [2, 6], runner: [0, 1] });
    expect(meta.purchases).toEqual({ 'double-cheeseburger': 4, necronomicon: 1 });
    expect(meta.storyEncounters).toEqual(['pair-runner-shotcaller', 'vignette-runner-gate-count']);

    expect(meta.selectedAscension).toBe(1);
    expect(meta.ascensionPicked).toBe(true);
    expect(meta.language).toBe('de');
    expect(meta.nextRunGold).toBe(2);
    expect(meta.tutorialsSeen).toEqual(['silver']);
    expect(meta.dismissedCharacterTips).toEqual(['pathfinder']);
    expect(meta.history).toEqual([expect.objectContaining({ at: 9, result: 'defeat' })]);
    expect(meta.itemCounts).toEqual({ inkcap: 1 });
    expect(meta.curseCounts).toEqual({ censor: 1 });
    expect(meta.storyLastEncounter).toBe('vignette-farmer-first-row');
    expect(meta.storyPersonal).toEqual({ runner: ['story-runner-a1', 'story-runner-a5'] });
    expect(meta.storyFinaleChoices).toEqual({ runner: 'carve' });
    expect(meta.sixModeUnlocked).toBe(true);
    expect(meta.simpleWordsUnlocked).toBe(true);
    expect(meta.sixMode).toBe(false);
    expect(meta.simpleWords).toBe(false);
    expect(localStorage.getItem('blacklist.run.v1')).toBe('{"active":true}');
  });

  it('restores true mode unlocks even when the destination had them locked', () => {
    putMeta({ sixModeUnlocked: false, simpleWordsUnlocked: false, sixMode: false, simpleWords: false });
    const decoded = decodeSaveCode(encodeSavePayload({ s6: true, sw: true }));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(importSaveProgress(decoded.progress)).not.toBeNull();
    expect(readMeta().sixModeUnlocked).toBe(true);
    expect(readMeta().simpleWordsUnlocked).toBe(true);
    expect(readMeta().sixMode).toBe(false);
    expect(readMeta().simpleWords).toBe(false);
  });

  it('honours false mode unlocks without deleting destination history or counters', () => {
    putMeta({
      ...destinationMeta,
      sixModeUnlocked: true,
      simpleWordsUnlocked: true,
      sixMode: true,
      simpleWords: true,
      simpleWordsAskedRun: 2,
      curseCounts: { hexile: 3, censor: 1 },
      history: [{
        at: 9,
        result: 'defeat',
        level: 4,
        act: 0,
        curses: ['hexile', 'censor'],
        items: [],
        equippedItems: [],
        goldEarned: 2,
        damageTaken: 3,
        rounds: 1,
        guesses: 2,
        solves: 1,
        solveMs: 50,
        playMs: 100,
      }],
    });
    const decoded = decodeSaveCode(encodeSavePayload({ s6: false, sw: false }));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(importSaveProgress(decoded.progress)).not.toBeNull();

    const meta = readMeta();
    expect(meta.sixMode).toBe(false);
    expect(meta.sixModeUnlocked).toBe(false);
    expect(meta.simpleWords).toBe(false);
    expect(meta.simpleWordsUnlocked).toBe(false);
    expect(meta.simpleWordsAskedRun).toBe(0);
    expect(meta.curseCounts).toEqual({ censor: 1, hexile: 3 });
    expect(meta.history[0].curses).toEqual(['hexile', 'censor']);
    expect(readMeta().sixModeUnlocked).toBe(false);
  });

  it('reports failure instead of pretending a blocked localStorage write succeeded', () => {
    putMeta(destinationMeta);
    const decoded = decodeSaveCode(encodeSavePayload({ r: 99 }));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    const setItem = localStorage.setItem.bind(localStorage);
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation((key: string, value: string) => {
      if (key === META_KEY) throw new Error('quota');
      setItem(key, value);
    });
    try {
      expect(importSaveProgress(decoded.progress)).toBeNull();
      expect(readMeta().runs).toBe(2);
    } finally {
      spy.mockRestore();
    }
  });
});
