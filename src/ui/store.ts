import type { SaveStore } from '../core/host';
import type { LanguageCode, RunStats, StorySeed } from '../core/types';
import { asLanguageCode, isLanguageCode } from '../core/types';
import { ASCENSION_MAX } from '../core/ascension';
import { STORY_CHARACTERS } from '../content/story';
import { PAIR_EVENTS } from '../content/encounters';
import { CHARACTERS } from '../content/characters';
import { MYSTERIOUS_ITEMS } from '../content/items';
import { applySaveProgress, encodeSaveCode, type SaveProgress } from './saveCode';

const RUN_KEY = 'blacklist.run.v1';
const META_KEY = 'blacklist.meta.v1';
const HISTORY_LIMIT = 50;
const UNLOCK_VERSION = 2;
const STARTER_CHARACTERS = ['runner', 'shotcaller', 'farmer'] as const;
const LEGACY_DEFAULT_CHARACTERS = new Set(['runner', 'tracer', 'bilinguist']);
const CHARACTER_ALIASES: Record<string, string> = { 'maze-runner': 'pathfinder' };
const ALL_CHARACTER_IDS = CHARACTERS.map((character) => character.id);

export { MYSTERIOUS_ITEMS };

export interface RunRecord {
  at: number;
  result: 'victory' | 'defeat';
  level: number;
  act: number;
  curses: string[];
  items: string[];
  equippedItems: string[];
  goldEarned: number;
  damageTaken: number;
  rounds: number;
  guesses: number;
  solves: number;
  solveMs: number;
  playMs: number;
}

export interface Meta {
  /** Version of the character unlock rules this save has been migrated to. */
  unlockVersion: number;
  runs: number;
  wins: number;
  bestAct: number;
  bestLevel: number;
  /** Highest ascension level unlocked. Beating level N unlocks N+1. */
  ascension: number;
  /** Ascension level currently selected on the title screen. */
  selectedAscension: number;
  /** True once the player has explicitly picked an Ascension on the title screen. */
  ascensionPicked: boolean;
  /** Simple Words mode: answer pools skip the ESL exclusion list. */
  simpleWords: boolean;
  /** 6-mode: every new run uses six-letter puzzles. */
  sixMode: boolean;
  /** True once the player has taken Hexile; gates the 6-mode option. */
  sixModeUnlocked: boolean;
  /** Word language used for new runs. */
  language: LanguageCode;
  /** True once the player has seen the Simple Words option. */
  simpleWordsUnlocked: boolean;
  /** Run number when the defeat prompt last asked about Simple Words (0 = never). */
  simpleWordsAskedRun: number;
  /** Bonus gold granted to the next run for reaching floor 8. Consumed at start. */
  nextRunGold: number;
  /** Tutorial ids the player has already seen. */
  tutorialsSeen: string[];
  /** True once the player has successfully used the Curseblade. */
  cursebladePlayed: boolean;
  /** Character ids the player has unlocked. The Soldier is always present. */
  characters: string[];
  /** Character ids that have won at least one run. */
  victoriousCharacters: string[];
  /** Ascension levels cleared by each character. */
  ascensionClears: Record<string, number[]>;
  /** Shop purchases by definition id, across all runs. */
  purchases: Record<string, number>;
  /** Foods eaten by definition id, across all runs. */
  foodCounts: Record<string, number>;
  /** Letters purged across all runs. */
  purgedCount: number;
  /** Character tip ids the player asked not to see again. */
  dismissedCharacterTips: string[];
  /** The player asked not to see the first-damage tutorial again. */
  damageTutorialDismissed: boolean;
  history: RunRecord[];
  itemCounts: Record<string, number>;
  curseCounts: Record<string, number>;
  /** Lore items brought to the Mysterious Room, across all runs. */
  mysteriousCounts: Record<string, number>;
  /** Personal story ids seen per character. */
  storyPersonal: Record<string, string[]>;
  /** Encounter ids discovered across the account. */
  storyEncounters: string[];
  /** The last encounter shown, so the next run can avoid an immediate repeat. */
  storyLastEncounter: string;
  /** The finale option chosen per character, used by the Mysterious Room. */
  storyFinaleChoices: Record<string, string>;
  totalPlayMs: number;
  totalSolveMs: number;
  totalSolves: number;
  totalRounds: number;
  totalGuesses: number;
  totalGold: number;
  totalDamage: number;
}

const DEFAULT_META: Meta = {
  unlockVersion: UNLOCK_VERSION,
  runs: 0,
  wins: 0,
  bestAct: 0,
  bestLevel: 0,
  ascension: 0,
  selectedAscension: 0,
  ascensionPicked: false,
  simpleWords: false,
  sixMode: false,
  sixModeUnlocked: false,
  language: 'en',
  simpleWordsUnlocked: false,
  simpleWordsAskedRun: 0,
  nextRunGold: 0,
  tutorialsSeen: [],
  cursebladePlayed: false,
  characters: [...STARTER_CHARACTERS],
  victoriousCharacters: [],
  ascensionClears: {},
  purchases: {},
  foodCounts: {},
  purgedCount: 0,
  dismissedCharacterTips: [],
  damageTutorialDismissed: false,
  history: [],
  itemCounts: {},
  curseCounts: {},
  mysteriousCounts: { 'red-amulet': 0, 'silver-key': 0, 'nonsensical-map': 0 },
  storyPersonal: {},
  storyEncounters: [],
  storyLastEncounter: '',
  storyFinaleChoices: {},
  totalPlayMs: 0,
  totalSolveMs: 0,
  totalSolves: 0,
  totalRounds: 0,
  totalGuesses: 0,
  totalGold: 0,
  totalDamage: 0,
};

function freshMeta(): Meta {
  return {
    ...DEFAULT_META,
    characters: [...STARTER_CHARACTERS],
    tutorialsSeen: [],
    victoriousCharacters: [],
    ascensionClears: {},
    purchases: {},
    foodCounts: {},
    dismissedCharacterTips: [],
    history: [],
    itemCounts: {},
    curseCounts: {},
    mysteriousCounts: { ...DEFAULT_META.mysteriousCounts },
    storyPersonal: {},
    storyEncounters: [],
    storyFinaleChoices: {},
  };
}

function storedHasLegacyProgress(parsed: Partial<Meta>, storedCharacters: string[]): boolean {
  return (Number(parsed.runs) || 0) > 0
    || (Number(parsed.wins) || 0) > 0
    || (Number(parsed.bestAct) || 0) > 0
    || (Number(parsed.bestLevel) || 0) > 0
    || (Array.isArray(parsed.history) && parsed.history.length > 0)
    || (Array.isArray(parsed.tutorialsSeen) && parsed.tutorialsSeen.length > 0)
    || storedCharacters.some((id) => !LEGACY_DEFAULT_CHARACTERS.has(id));
}

export class LocalStore implements SaveStore {
  load(): string | null {
    try {
      return localStorage.getItem(RUN_KEY);
    } catch {
      return null;
    }
  }

  save(json: string): void {
    try {
      localStorage.setItem(RUN_KEY, json);
    } catch {
      // Private mode or quota. The run still works in memory.
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(RUN_KEY);
    } catch {
      // Ignore.
    }
  }
}

export function hasSave(): boolean {
  try {
    return Boolean(localStorage.getItem(RUN_KEY));
  } catch {
    return false;
  }
}

/** The language of the active save, if one exists. */
export function readSavedLanguage(): LanguageCode | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { language?: string };
    return asLanguageCode(parsed.language, 'en');
  } catch {
    return null;
  }
}

export function readMeta(): Meta {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) {
      // No meta key means a fresh player. A run save can be written before the
      // first meta write, so it must not be treated as legacy progress.
      return freshMeta();
    }
    const parsed = JSON.parse(raw) as Partial<Meta>;
    const storedCharacters = Array.isArray(parsed.characters)
      ? parsed.characters
          .filter((id): id is string => typeof id === 'string')
          .map((id) => CHARACTER_ALIASES[id] ?? id)
      : [];
    const unlockVersion = Number(parsed.unlockVersion) || 0;
    const legacyGrandfather = unlockVersion < UNLOCK_VERSION
      && storedHasLegacyProgress(parsed, storedCharacters);
    const characters = legacyGrandfather
      ? [...ALL_CHARACTER_IDS]
      : [...new Set<string>([...STARTER_CHARACTERS, ...storedCharacters])];
    const ascension = Math.max(0, Math.min(ASCENSION_MAX, Number(parsed.ascension) || 0));
    const ascensionPicked = Boolean(parsed.ascensionPicked);
    const selectedAscension = ascensionPicked
      ? Math.max(0, Math.min(ascension, Math.floor(Number(parsed.selectedAscension)) || 0))
      : ascension;
    const requestedSimpleWords = Boolean(parsed.simpleWords);
    const simpleWordsAskedRun = Number(parsed.simpleWordsAskedRun) || 0;
    const simpleWordsUnlocked = typeof parsed.simpleWordsUnlocked === 'boolean'
      ? parsed.simpleWordsUnlocked
      : requestedSimpleWords || simpleWordsAskedRun > 0;
    const simpleWords = requestedSimpleWords;
    const requestedSixMode = Boolean(parsed.sixMode);
    const legacyCurseCounts = parsed.curseCounts && typeof parsed.curseCounts === 'object'
      ? parsed.curseCounts
      : {};
    const historyUsedHexile = Array.isArray(parsed.history)
      && parsed.history.some((run) => Array.isArray(run?.curses) && run.curses.includes('hexile'));
    const sixModeUnlocked = typeof parsed.sixModeUnlocked === 'boolean'
      ? parsed.sixModeUnlocked
      : requestedSixMode
        || Number(legacyCurseCounts.hexile) > 0
        || historyUsedHexile;
    return {
      unlockVersion: UNLOCK_VERSION,
      runs: Number(parsed.runs) || 0,
      wins: Number(parsed.wins) || 0,
      bestAct: Number(parsed.bestAct) || 0,
      // Older saves only tracked acts. Approximate the level reached so the
      // stats page has something meaningful before the next run finishes.
      bestLevel: Number(parsed.bestLevel) || (Number(parsed.bestAct) || 0) * 10,
      ascension,
      selectedAscension,
      ascensionPicked,
      simpleWords,
      sixMode: requestedSixMode,
      sixModeUnlocked,
      language: asLanguageCode(parsed.language, 'en'),
      simpleWordsUnlocked,
      simpleWordsAskedRun,
      nextRunGold: Math.max(0, Number(parsed.nextRunGold) || 0),
      tutorialsSeen: Array.isArray(parsed.tutorialsSeen)
        ? [...new Set(parsed.tutorialsSeen.filter((id) => typeof id === 'string'))]
        : [],
      cursebladePlayed: Boolean(parsed.cursebladePlayed),
      characters,
      victoriousCharacters: (() => {
        const aliases: Record<string, string> = { 'maze-runner': 'pathfinder' };
        const ids = Array.isArray(parsed.victoriousCharacters)
          ? parsed.victoriousCharacters
              .filter((id) => typeof id === 'string')
              .map((id) => aliases[id] ?? id)
          : [];
        return [...new Set(ids)];
      })(),
      ascensionClears: (() => {
        const aliases: Record<string, string> = { 'maze-runner': 'pathfinder' };
        const raw = parsed.ascensionClears;
        if (!raw || typeof raw !== 'object') return {};
        const out: Record<string, number[]> = {};
        for (const [id, levels] of Object.entries(raw)) {
          if (!Array.isArray(levels)) continue;
          const key = aliases[id] ?? id;
          const cleared = new Set<number>(out[key] ?? []);
          for (const value of levels) {
            const level = Math.floor(Number(value));
            if (Number.isFinite(level) && level >= 0 && level <= ASCENSION_MAX) {
              cleared.add(level);
            }
          }
          out[key] = [...cleared].sort((a, b) => a - b);
        }
        return out;
      })(),
      purchases: parsed.purchases && typeof parsed.purchases === 'object'
        ? Object.fromEntries(
            Object.entries(parsed.purchases)
              .filter(([, count]) => typeof count === 'number')
              .map(([id, count]) => [id, Number(count)]),
          )
        : {},
      foodCounts: (() => {
        if (parsed.foodCounts && typeof parsed.foodCounts === 'object') {
          return Object.fromEntries(
            Object.entries(parsed.foodCounts)
              .filter(([, count]) => typeof count === 'number')
              .map(([id, count]) => [id, Number(count)]),
          );
        }
        // Preserve progress from the old purchase-based food unlocks.
        const counts: Record<string, number> = {};
        if (parsed.purchases && typeof parsed.purchases === 'object') {
          for (const [id, count] of Object.entries(parsed.purchases)) {
            if (typeof count === 'number') counts[id] = Number(count);
          }
        }
        return counts;
      })(),
      damageTutorialDismissed: Boolean(parsed.damageTutorialDismissed),
      purgedCount: Number(parsed.purgedCount) || 0,
      dismissedCharacterTips: Array.isArray(parsed.dismissedCharacterTips)
        ? parsed.dismissedCharacterTips.filter((id): id is string => typeof id === 'string')
        : [],
      history: Array.isArray(parsed.history)
        ? parsed.history.map((run) => ({
            ...run,
            equippedItems: Array.isArray(run.equippedItems)
              ? run.equippedItems
              : Array.isArray(run.items) ? run.items : [],
          })).slice(0, HISTORY_LIMIT)
        : [],
      itemCounts: parsed.itemCounts && typeof parsed.itemCounts === 'object'
        ? { ...parsed.itemCounts }
        : {},
      curseCounts: parsed.curseCounts && typeof parsed.curseCounts === 'object'
        ? { ...parsed.curseCounts }
        : {},
      mysteriousCounts: Object.fromEntries(
        MYSTERIOUS_ITEMS.map((id) => [
          id,
          Number((parsed.mysteriousCounts as Record<string, unknown> | undefined)?.[id]) || 0,
        ]),
      ),
      storyPersonal: (() => {
        const raw = parsed.storyPersonal;
        if (!raw || typeof raw !== 'object') return {};
        const out: Record<string, string[]> = {};
        for (const [character, ids] of Object.entries(raw)) {
          if (!Array.isArray(ids)) continue;
          out[character] = [...new Set(ids.filter((id): id is string => typeof id === 'string'))];
        }
        return out;
      })(),
      storyEncounters: (() => {
        const legacy = (parsed as { storyMeetings?: unknown }).storyMeetings;
        const raw = Array.isArray(parsed.storyEncounters)
          ? parsed.storyEncounters
          : Array.isArray(legacy)
            ? legacy
            : [];
        const pairIds = new Set(PAIR_EVENTS.map((event) => event.id));
        const normalize = (id: string): string | undefined => {
          if (!id.startsWith('meet-')) return id;
          const mapped = `pair-${id.slice(5)}`;
          return pairIds.has(mapped) ? mapped : undefined;
        };
        return [...new Set(raw
          .filter((id): id is string => typeof id === 'string')
          .map(normalize)
          .filter((id): id is string => Boolean(id)))];
      })(),
      storyLastEncounter: typeof parsed.storyLastEncounter === 'string'
        ? parsed.storyLastEncounter
        : '',
      storyFinaleChoices: parsed.storyFinaleChoices && typeof parsed.storyFinaleChoices === 'object'
        ? Object.fromEntries(
            Object.entries(parsed.storyFinaleChoices)
              .filter(([, value]) => typeof value === 'string'),
          )
        : {},
      totalPlayMs: Number(parsed.totalPlayMs) || 0,
      totalSolveMs: Number(parsed.totalSolveMs) || 0,
      totalSolves: Number(parsed.totalSolves) || 0,
      totalRounds: Number(parsed.totalRounds) || 0,
      totalGuesses: Number(parsed.totalGuesses) || 0,
      totalGold: Number(parsed.totalGold) || 0,
      totalDamage: Number(parsed.totalDamage) || 0,
    };
  } catch {
    return freshMeta();
  }
}

function tryWriteMeta(meta: Meta): boolean {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
}

function writeMeta(meta: Meta): void {
  tryWriteMeta(meta);
}

export function generateSaveCode(): string {
  return encodeSaveCode(readMeta());
}

export function importSaveProgress(progress: SaveProgress): Meta | null {
  const next = applySaveProgress(readMeta(), progress);
  if (!tryWriteMeta(next)) return null;
  return readMeta();
}

/** Remember the ascension level chosen on the title screen. */
export function setSelectedAscension(level: number): void {
  const meta = readMeta();
  const max = Math.max(0, Math.min(ASCENSION_MAX, meta.ascension));
  meta.ascensionPicked = true;
  meta.selectedAscension = Math.max(0, Math.min(max, Math.floor(level) || 0));
  writeMeta(meta);
}

/** Remember whether Simple Words mode is enabled. */
export function setSimpleWords(enabled: boolean): void {
  const meta = readMeta();
  meta.simpleWords = Boolean(enabled);
  writeMeta(meta);
}

/** Remember whether 6-mode is enabled for new runs. */
export function setSixMode(enabled: boolean): void {
  const meta = readMeta();
  meta.sixMode = Boolean(enabled);
  writeMeta(meta);
}

/** Permanently unlock the 6-mode option once Hexile has been taken. */
export function unlockSixMode(): boolean {
  const meta = readMeta();
  if (meta.sixModeUnlocked) return false;
  meta.sixModeUnlocked = true;
  writeMeta(meta);
  return true;
}

/** Remember the word language used for new runs. */
export function setLanguage(language: LanguageCode): void {
  const meta = readMeta();
  meta.language = isLanguageCode(language) ? language : 'en';
  writeMeta(meta);
}

/** Mark that the defeat screen introduced or re-offered Simple Words. */
export function recordSimpleWordsAsk(): void {
  const meta = readMeta();
  meta.simpleWordsUnlocked = true;
  meta.simpleWordsAskedRun = Math.max(1, meta.runs);
  writeMeta(meta);
}

/** Grant a one-run gold bonus, without stacking multiple grants. */
export function grantNextRunGold(amount: number): void {
  const meta = readMeta();
  meta.nextRunGold = Math.max(meta.nextRunGold, Math.max(0, Math.floor(amount) || 0));
  writeMeta(meta);
}

/** Take the pending next-run gold bonus and clear it. */
export function consumeNextRunGold(): number {
  const meta = readMeta();
  const amount = Math.max(0, meta.nextRunGold);
  if (amount > 0) {
    meta.nextRunGold = 0;
    writeMeta(meta);
  }
  return amount;
}

/** Remember that a first-run tutorial has been shown. */
export function markTutorialSeen(id: string): void {
  const meta = readMeta();
  if (!meta.tutorialsSeen.includes(id)) {
    meta.tutorialsSeen = [...meta.tutorialsSeen, id];
    writeMeta(meta);
  }
}

/** Remember that the player has successfully used the Curseblade. */
export function recordCursebladePlayed(): void {
  const meta = readMeta();
  if (meta.cursebladePlayed) return;
  meta.cursebladePlayed = true;
  writeMeta(meta);
}

export function recordStart(): void {
  const meta = readMeta();
  meta.runs += 1;
  writeMeta(meta);
}

const SESSION_INTRO_KEY = 'blacklist.session.intros.v1';

function readSessionIntros(): string[] {
  try {
    const raw = sessionStorage.getItem(SESSION_INTRO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeSessionIntros(ids: string[]): void {
  try {
    sessionStorage.setItem(SESSION_INTRO_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore.
  }
}

export function hasSeenIntroThisSession(character: string): boolean {
  return readSessionIntros().includes(character);
}

export function markIntroSeenThisSession(character: string): void {
  writeSessionIntros([...readSessionIntros(), character]);
}

/** Build the story seed for a fresh run. Undefined for characters without a story yet. */
export function storySeedFor(character: string, intro?: string): StorySeed | undefined {
  if (!STORY_CHARACTERS.includes(character)) return undefined;
  const meta = readMeta();
  return {
    seenPersonal: meta.storyPersonal[character] ?? [],
    seenEncounters: meta.storyEncounters,
    lastEncounter: meta.storyLastEncounter || undefined,
    intro,
  };
}

export function recordStoryPersonal(character: string, id: string): void {
  const meta = readMeta();
  const seen = new Set(meta.storyPersonal[character] ?? []);
  seen.add(id);
  meta.storyPersonal[character] = [...seen];
  writeMeta(meta);
}

export function recordStoryEncounter(id: string): void {
  const meta = readMeta();
  meta.storyEncounters = [...new Set([...meta.storyEncounters, id])];
  meta.storyLastEncounter = id;
  writeMeta(meta);
}

export function recordStoryFinale(character: string, optionId: string): void {
  const meta = readMeta();
  meta.storyFinaleChoices[character] = optionId;
  writeMeta(meta);
}

export interface RunRecordInput {
  result: 'victory' | 'defeat';
  level: number;
  act: number;
  ascension: number;
  character?: string;
  curses: string[];
  items: string[];
  equippedItems: string[];
  stats: RunStats;
}

export function recordRun(input: RunRecordInput): void {
  const meta = readMeta();
  if (input.result === 'victory') {
    meta.wins += 1;
    meta.ascension = Math.max(meta.ascension, Math.min(ASCENSION_MAX, input.ascension + 1));
    if (!meta.ascensionPicked) {
      meta.selectedAscension = meta.ascension;
    }
    if (input.character) {
      meta.victoriousCharacters = [...new Set([...meta.victoriousCharacters, input.character])];
      const cleared = new Set(meta.ascensionClears[input.character] ?? []);
      cleared.add(Math.max(0, Math.min(ASCENSION_MAX, input.ascension)));
      meta.ascensionClears[input.character] = [...cleared].sort((a, b) => a - b);
    }
  }
  meta.bestAct = Math.max(meta.bestAct, input.act + 1);
  meta.bestLevel = Math.max(meta.bestLevel, input.level);
  if (input.curses.includes('hexile')) meta.sixModeUnlocked = true;

  for (const id of input.curses) {
    meta.curseCounts[id] = (meta.curseCounts[id] ?? 0) + 1;
  }
  for (const id of input.equippedItems) {
    meta.itemCounts[id] = (meta.itemCounts[id] ?? 0) + 1;
  }

  meta.totalPlayMs += input.stats.playMs;
  meta.totalSolveMs += input.stats.solveMs;
  meta.totalSolves += input.stats.solves;
  meta.totalRounds += input.stats.rounds;
  meta.totalGuesses += input.stats.guesses;
  meta.totalGold += input.stats.goldEarned;
  meta.totalDamage += input.stats.damageTaken;

  meta.history.unshift({
    at: Date.now(),
    result: input.result,
    level: input.level,
    act: input.act,
    curses: input.curses.slice(),
    items: input.items.slice(),
    equippedItems: input.equippedItems.slice(),
    goldEarned: input.stats.goldEarned,
    damageTaken: input.stats.damageTaken,
    rounds: input.stats.rounds,
    guesses: input.stats.guesses,
    solves: input.stats.solves,
    solveMs: input.stats.solveMs,
    playMs: input.stats.playMs,
  });
  meta.history = meta.history.slice(0, HISTORY_LIMIT);
  writeMeta(meta);
}

/** Returns true only when this call newly unlocked the character. */
export function unlockCharacter(id: string): boolean {
  const meta = readMeta();
  if (meta.characters.includes(id)) return false;
  meta.characters.push(id);
  writeMeta(meta);
  return true;
}

/** Records a shop purchase and returns its new lifetime count. */
export function recordPurchase(defId: string): number {
  const meta = readMeta();
  const next = (meta.purchases[defId] ?? 0) + 1;
  meta.purchases[defId] = next;
  writeMeta(meta);
  return next;
}

/** Permanently hides the first-damage tutorial. */
export function dismissDamageTutorial(): void {
  const meta = readMeta();
  meta.damageTutorialDismissed = true;
  writeMeta(meta);
}

/** Records a food eaten and returns its new lifetime count. */
export function recordFood(defId: string): number {
  const meta = readMeta();
  const next = (meta.foodCounts[defId] ?? 0) + 1;
  meta.foodCounts[defId] = next;
  writeMeta(meta);
  return next;
}

/** Records one letter purged and returns the new lifetime count. */
export function recordPurge(count = 1): number {
  const meta = readMeta();
  meta.purgedCount += count;
  writeMeta(meta);
  return meta.purgedCount;
}

/** Records one lore item brought to the Mysterious Room. */
export function recordMysteriousBrought(id: string): number {
  const meta = readMeta();
  const next = (meta.mysteriousCounts[id] ?? 0) + 1;
  meta.mysteriousCounts[id] = next;
  writeMeta(meta);
  return next;
}

/** Remember that a character tip should not show again. */
export function dismissCharacterTip(id: string): void {
  const meta = readMeta();
  if (!meta.dismissedCharacterTips.includes(id)) {
    meta.dismissedCharacterTips.push(id);
    writeMeta(meta);
  }
}

