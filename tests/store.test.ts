// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { consumeNextRunGold, dismissCharacterTip, grantNextRunGold, markTutorialSeen, readMeta, readSavedLanguage, recordFood, recordMysteriousBrought, recordCursebladePlayed, recordPurchase, recordPurge, recordRun, recordSimpleWordsAsk, recordStart, setLanguage, setSelectedAscension, setSimpleWords, setSixMode, unlockCharacter, unlockSixMode } from '../src/ui/store';

const stats = (overrides: Partial<Parameters<typeof recordRun>[0]['stats']> = {}) => ({
  rounds: 10,
  guesses: 40,
  goldEarned: 30,
  bosses: 0,
  timeouts: 1,
  damageTaken: 12,
  solves: 9,
  solveMs: 180_000,
  playMs: 300_000,
  ...overrides,
});

beforeEach(() => {
  localStorage.clear();
});

describe('run history store', () => {
  it('starts with the three starter characters and unlocks a character once', () => {
    expect(readMeta().characters).toEqual(['runner', 'shotcaller', 'farmer']);
    expect(unlockCharacter('pathfinder')).toBe(true);
    expect(unlockCharacter('pathfinder')).toBe(false);
    expect(readMeta().characters).toEqual(['runner', 'shotcaller', 'farmer', 'pathfinder']);
  });

  it('counts shop purchases across runs', () => {
    expect(readMeta().purchases).toEqual({});
    expect(recordPurchase('double-cheeseburger')).toBe(1);
    expect(recordPurchase('double-cheeseburger')).toBe(2);
    expect(recordPurchase('inkcap')).toBe(1);
    expect(readMeta().purchases).toEqual({
      'double-cheeseburger': 2,
      inkcap: 1,
    });
  });

  it('counts foods eaten across runs', () => {
    expect(readMeta().foodCounts).toEqual({});
    expect(recordFood('double-cheeseburger')).toBe(1);
    expect(recordFood('double-cheeseburger')).toBe(2);
    expect(recordFood('inkcap')).toBe(1);
    expect(readMeta().foodCounts).toEqual({
      'double-cheeseburger': 2,
      inkcap: 1,
    });
  });

  it('counts purged letters across runs', () => {
    expect(readMeta().purgedCount).toBe(0);
    expect(recordPurge()).toBe(1);
    expect(recordPurge()).toBe(2);
    expect(readMeta().purgedCount).toBe(2);
  });

  it('starts Mysterious Room counters at zero and persists them across runs', () => {
    expect(readMeta().mysteriousCounts).toEqual({
      'red-amulet': 0,
      'silver-key': 0,
      'nonsensical-map': 0,
    });
    expect(recordMysteriousBrought('red-amulet')).toBe(1);
    expect(recordMysteriousBrought('red-amulet')).toBe(2);
    expect(recordMysteriousBrought('silver-key')).toBe(1);
    expect(readMeta().mysteriousCounts).toEqual({
      'red-amulet': 2,
      'silver-key': 1,
      'nonsensical-map': 0,
    });
  });

  it('defaults missing Mysterious Room counters to zero in old meta', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ runs: 2 }));
    expect(readMeta().mysteriousCounts).toEqual({
      'red-amulet': 0,
      'silver-key': 0,
      'nonsensical-map': 0,
    });
  });

  it('remembers dismissed character tips', () => {
    expect(readMeta().dismissedCharacterTips).toEqual([]);
    dismissCharacterTip('pathfinder');
    dismissCharacterTip('pathfinder');
    dismissCharacterTip('purgamist');
    expect(readMeta().dismissedCharacterTips).toEqual(['pathfinder', 'purgamist']);
  });

  it('migrates Maze Runner to Pathfinder and keeps purchase counts', () => {
    localStorage.setItem(
      'blacklist.meta.v1',
      JSON.stringify({
        unlockVersion: 2,
        characters: ['maze-runner', 'necromancer'],
        purchases: { 'poppy-seeds': 3, bogus: 'nope' },
      }),
    );
    const meta = readMeta();
    expect(meta.characters).toEqual(['runner', 'shotcaller', 'farmer', 'pathfinder', 'necromancer']);
    expect(meta.purchases).toEqual({ 'poppy-seeds': 3 });
    expect(meta.foodCounts).toEqual({ 'poppy-seeds': 3 });
  });

  it('records runs, totals, favorites and unlocks the next ascension on a win', () => {
    recordStart();
    recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension: 0,
      character: 'runner',
      curses: ['clock', 'censor'],
      items: ['piggy-bank', 'tally-lens', 'bloom'],
      equippedItems: ['piggy-bank', 'tally-lens'],
      stats: stats(),
    });
    recordStart();
    recordRun({
      result: 'defeat',
      level: 22,
      act: 2,
      ascension: 1,
      curses: ['clock'],
      items: ['piggy-bank'],
      equippedItems: ['piggy-bank'],
      stats: stats({ rounds: 5, guesses: 20, solves: 4, solveMs: 80_000, playMs: 120_000 }),
    });

    const meta = readMeta();
    expect(meta.runs).toBe(2);
    expect(meta.wins).toBe(1);
    expect(meta.victoriousCharacters).toEqual(['runner']);
    expect(meta.ascension).toBe(1);
    expect(meta.bestLevel).toBe(50);
    expect(meta.itemCounts).toEqual({ 'piggy-bank': 2, 'tally-lens': 1 });
    expect(meta.curseCounts).toEqual({ clock: 2, censor: 1 });
    expect(meta.totalRounds).toBe(15);
    expect(meta.totalSolves).toBe(13);
    expect(meta.totalSolveMs).toBe(260_000);
    expect(meta.totalPlayMs).toBe(420_000);
    expect(meta.history).toHaveLength(2);
    expect(meta.history[0].result).toBe('defeat');
    expect(meta.history[1].result).toBe('victory');
    expect(meta.history[1].curses).toEqual(['clock', 'censor']);
    expect(meta.history[1].equippedItems).toEqual(['piggy-bank', 'tally-lens']);
  });

  it('unlocks Ascension 20 from a win at 19 and caps there', () => {
    recordStart();
    recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension: 19,
      character: 'runner',
      curses: [],
      items: [],
      equippedItems: [],
      stats: stats(),
    });
    expect(readMeta().ascension).toBe(20);

    recordStart();
    recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension: 20,
      character: 'runner',
      curses: [],
      items: [],
      equippedItems: [],
      stats: stats(),
    });
    expect(readMeta().ascension).toBe(20);
  });

  it('tracks cleared ascension levels per character', () => {
    const win = (character: string, ascension: number) => recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension,
      character,
      curses: [],
      items: [],
      equippedItems: [],
      stats: stats(),
    });

    win('runner', 0);
    win('runner', 1);
    win('purgamist', 2);
    expect(readMeta().ascensionClears).toEqual({
      runner: [0, 1],
      purgamist: [2],
    });
  });

  it('defaults the selected ascension to the newest unlock and remembers picks', () => {
    expect(readMeta().selectedAscension).toBe(0);

    recordStart();
    recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension: 0,
      character: 'runner',
      curses: [],
      items: [],
      equippedItems: [],
      stats: stats(),
    });
    expect(readMeta().ascension).toBe(1);
    expect(readMeta().selectedAscension).toBe(1);

    setSelectedAscension(0);
    expect(readMeta().selectedAscension).toBe(0);

    recordStart();
    recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension: 0,
      character: 'runner',
      curses: [],
      items: [],
      equippedItems: [],
      stats: stats(),
    });
    expect(readMeta().ascension).toBe(1);
    expect(readMeta().selectedAscension).toBe(0);
  });

  it('remembers the Simple Words setting', () => {
    expect(readMeta().simpleWords).toBe(false);
    setSimpleWords(true);
    expect(readMeta().simpleWords).toBe(true);
    setSimpleWords(false);
    expect(readMeta().simpleWords).toBe(false);
  });

  it('remembers the 6-MODE setting', () => {
    expect(readMeta().sixMode).toBe(false);
    setSixMode(true);
    expect(readMeta().sixMode).toBe(true);
    setSixMode(false);
    expect(readMeta().sixMode).toBe(false);
  });

  it('unlocks 6-MODE persistently and idempotently', () => {
    expect(readMeta().sixModeUnlocked).toBe(false);
    expect(unlockSixMode()).toBe(true);
    expect(readMeta().sixModeUnlocked).toBe(true);
    expect(unlockSixMode()).toBe(false);
    expect(readMeta().sixModeUnlocked).toBe(true);
  });

  it('migrates 6-MODE unlocks from old flags, curse counts and run history', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ sixMode: true }));
    expect(readMeta().sixModeUnlocked).toBe(true);

    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ curseCounts: { hexile: 1 } }));
    expect(readMeta().sixModeUnlocked).toBe(true);

    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      history: [{ curses: ['censor', 'hexile'], items: [], equippedItems: [] }],
    }));
    expect(readMeta().sixModeUnlocked).toBe(true);

    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      sixMode: false,
      curseCounts: { censor: 2 },
      history: [{ curses: ['censor'], items: [], equippedItems: [] }],
    }));
    expect(readMeta().sixModeUnlocked).toBe(false);
  });

  it('unlocks 6-MODE when a recorded run includes Hexile', () => {
    expect(readMeta().sixModeUnlocked).toBe(false);
    recordRun({
      result: 'defeat',
      level: 5,
      act: 0,
      ascension: 0,
      character: 'runner',
      curses: ['hexile'],
      items: [],
      equippedItems: [],
      stats: stats(),
    });
    expect(readMeta().sixModeUnlocked).toBe(true);
  });

  it('unlocks the Simple Words selector only when the defeat prompt runs', () => {
    expect(readMeta().simpleWordsUnlocked).toBe(false);
    expect(readMeta().simpleWordsAskedRun).toBe(0);

    recordStart();
    recordStart();
    recordSimpleWordsAsk();

    const meta = readMeta();
    expect(meta.simpleWordsUnlocked).toBe(true);
    expect(meta.simpleWordsAskedRun).toBe(2);
  });

  it('banks one next-run gold bonus and consumes it', () => {
    expect(readMeta().nextRunGold).toBe(0);
    grantNextRunGold(7);
    expect(readMeta().nextRunGold).toBe(7);
    grantNextRunGold(7);
    expect(readMeta().nextRunGold).toBe(7);

    expect(consumeNextRunGold()).toBe(7);
    expect(readMeta().nextRunGold).toBe(0);
    expect(consumeNextRunGold()).toBe(0);
  });

  it('remembers first-run tutorials without duplicates', () => {
    expect(readMeta().tutorialsSeen).toEqual([]);
    markTutorialSeen('shop');
    markTutorialSeen('shop');
    markTutorialSeen('curse');
    expect(readMeta().tutorialsSeen).toEqual(['shop', 'curse']);
  });

  it('remembers that Curseblade has been played and defaults old profiles to false', () => {
    expect(readMeta().cursebladePlayed).toBe(false);
    recordCursebladePlayed();
    expect(readMeta().cursebladePlayed).toBe(true);

    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ runs: 2 }));
    expect(readMeta().cursebladePlayed).toBe(false);
  });

  it('keeps an explicit ascension choice when a higher level unlocks', () => {
    recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension: 0,
      character: 'runner',
      curses: [],
      items: [],
      equippedItems: [],
      stats: stats(),
    });
    expect(readMeta().selectedAscension).toBe(1);

    setSelectedAscension(0);
    expect(readMeta().ascensionPicked).toBe(true);
    expect(readMeta().selectedAscension).toBe(0);

    recordRun({
      result: 'victory',
      level: 50,
      act: 4,
      ascension: 1,
      character: 'runner',
      curses: [],
      items: [],
      equippedItems: [],
      stats: stats(),
    });
    const meta = readMeta();
    expect(meta.ascension).toBe(2);
    expect(meta.selectedAscension).toBe(0);
  });

  it('falls back to the highest unlocked ascension for legacy saves and clamps picks', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ ascension: 4 }));
    expect(readMeta().selectedAscension).toBe(4);

    localStorage.setItem(
      'blacklist.meta.v1',
      JSON.stringify({ ascension: 3, selectedAscension: 9 }),
    );
    expect(readMeta().selectedAscension).toBe(3);

    setSelectedAscension(2);
    expect(readMeta().selectedAscension).toBe(2);
  });

  it('tracks distinct characters that have won runs', () => {
    for (const character of ['runner', 'farmer', 'runner']) {
      recordRun({
        result: 'victory',
        level: 50,
        act: 4,
        ascension: 0,
        character,
        curses: [],
        items: [],
        equippedItems: [],
        stats: stats(),
      });
    }
    expect(readMeta().victoriousCharacters).toEqual(['runner', 'farmer']);
  });

  it('keeps only the newest 50 runs', () => {
    for (let index = 0; index < 55; index++) {
      recordStart();
      recordRun({
        result: 'defeat',
        level: index + 1,
        act: 0,
        ascension: 0,
        curses: [],
        items: [],
        equippedItems: [],
        stats: stats(),
      });
    }
    const meta = readMeta();
    expect(meta.runs).toBe(55);
    expect(meta.history).toHaveLength(50);
    expect(meta.history[0].level).toBe(55);
  });

  it('backfills equipped items for old history rows', () => {
    localStorage.setItem(
      'blacklist.meta.v1',
      JSON.stringify({
        history: [{
          at: 1,
          result: 'defeat',
          level: 4,
          act: 0,
          curses: [],
          items: ['piggy-bank'],
          goldEarned: 1,
          damageTaken: 1,
          rounds: 1,
          guesses: 1,
          solves: 0,
          solveMs: 0,
          playMs: 1000,
        }],
      }),
    );
    expect(readMeta().history[0].equippedItems).toEqual(['piggy-bank']);
  });

  it('migrates legacy meta without history or level tracking', () => {
    localStorage.setItem(
      'blacklist.meta.v1',
      JSON.stringify({ runs: 4, wins: 1, bestAct: 3, ascension: 1 }),
    );
    const meta = readMeta();
    expect(meta.unlockVersion).toBe(2);
    expect(meta.bestLevel).toBe(30);
    expect(meta.history).toEqual([]);
    expect(meta.itemCounts).toEqual({});
    expect(meta.curseCounts).toEqual({});
    expect(meta.characters).toEqual([
      'runner', 'shotcaller', 'pathfinder', 'purgamist', 'necromancer',
      'gourmand', 'farmer', 'empty-armor', 'werewolf', 'phoenix', 'tracer', 'bilinguist',
    ]);
    expect(meta.victoriousCharacters).toEqual([]);
    expect(meta.purgedCount).toBe(0);
    expect(meta.dismissedCharacterTips).toEqual([]);
    expect(meta.totalSolves).toBe(0);
  });

  it('survives corrupt meta', () => {
    localStorage.setItem('blacklist.meta.v1', '{not json');
    const meta = readMeta();
    expect(meta.runs).toBe(0);
    expect(meta.history).toEqual([]);
  });
});

describe('language store', () => {
  it('preserves Dutch in saved meta and run language reads', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ language: 'nl' }));
    expect(readMeta().language).toBe('nl');
    setLanguage('nl');
    expect(readMeta().language).toBe('nl');

    localStorage.setItem('blacklist.run.v1', JSON.stringify({ language: 'nl' }));
    expect(readSavedLanguage()).toBe('nl');
    setLanguage('nl');
    expect(JSON.parse(localStorage.getItem('blacklist.meta.v1')!).language).toBe('nl');
  });

  it('preserves German in saved meta and run language reads', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ language: 'de' }));
    expect(readMeta().language).toBe('de');
    setLanguage('de');
    expect(readMeta().language).toBe('de');

    localStorage.setItem('blacklist.run.v1', JSON.stringify({ language: 'de' }));
    expect(readSavedLanguage()).toBe('de');
    setLanguage('de');
    expect(JSON.parse(localStorage.getItem('blacklist.meta.v1')!).language).toBe('de');
  });

  it('preserves French in saved meta and run language reads', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ language: 'fr' }));
    expect(readMeta().language).toBe('fr');
    setLanguage('fr');
    expect(readMeta().language).toBe('fr');

    localStorage.setItem('blacklist.run.v1', JSON.stringify({ language: 'fr' }));
    expect(readSavedLanguage()).toBe('fr');
    setLanguage('fr');
    expect(JSON.parse(localStorage.getItem('blacklist.meta.v1')!).language).toBe('fr');
  });

  it('preserves Italian in saved meta and run language reads', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ language: 'it' }));
    expect(readMeta().language).toBe('it');
    setLanguage('it');
    expect(readMeta().language).toBe('it');

    localStorage.setItem('blacklist.run.v1', JSON.stringify({ language: 'it' }));
    expect(readSavedLanguage()).toBe('it');
    setLanguage('it');
    expect(JSON.parse(localStorage.getItem('blacklist.meta.v1')!).language).toBe('it');
  });

  it('falls back to English only for truly unknown legacy values', () => {
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({ language: 'zz' }));
    expect(readMeta().language).toBe('en');
    localStorage.setItem('blacklist.run.v1', JSON.stringify({ language: 'zz' }));
    expect(readSavedLanguage()).toBe('en');
  });
});
