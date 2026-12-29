import type { Meta } from './store';
import { ASCENSION_MAX } from '../core/ascension';
import { CHARACTERS } from '../content/characters';
import { FOODS } from '../content/foods';
import { ITEMS, MYSTERIOUS_ITEMS } from '../content/items';
import { SPELLS } from '../content/spells';
import { PAIR_EVENTS, VIGNETTE_EVENTS } from '../content/encounters';
import { PERSONAL_EVENTS, STORY_CHARACTERS } from '../content/story';

const SAVE_PREFIX = 'BL1-';
const MAX_CODE_LENGTH = 16_384;
const MAX_SAFE_COUNT = Number.MAX_SAFE_INTEGER;
const STARTER_CHARACTERS = ['runner', 'shotcaller', 'farmer'] as const;

const CHARACTER_IDS = new Set<string>(CHARACTERS.map((character) => character.id));
const SHOP_IDS = new Set<string>([...ITEMS, ...FOODS, ...SPELLS].map((entry) => entry.id));
const MYSTERIOUS_IDS = new Set<string>(MYSTERIOUS_ITEMS);
const STORY_CHARACTER_IDS = new Set<string>(STORY_CHARACTERS);
const ENCOUNTER_IDS = new Set<string>([...VIGNETTE_EVENTS, ...PAIR_EVENTS].map((event) => event.id));

const PERSONAL_IDS_BY_CHARACTER = new Map<string, Set<string>>();
const FINALE_IDS_BY_CHARACTER = new Map<string, Set<string>>();
for (const character of STORY_CHARACTERS) {
  PERSONAL_IDS_BY_CHARACTER.set(character, new Set());
  FINALE_IDS_BY_CHARACTER.set(character, new Set());
}
for (const event of PERSONAL_EVENTS) {
  const story = event.story;
  if (!story || story.kind !== 'personal') continue;
  PERSONAL_IDS_BY_CHARACTER.get(story.character)?.add(event.id);
  if (story.chapter === 5) {
    const finales = FINALE_IDS_BY_CHARACTER.get(story.character);
    for (const option of event.options) finales?.add(option.id);
  }
}

export interface SaveProgress {
  characters: string[];
  ascension: number;
  victoriousCharacters: string[];
  ascensionClears: Record<string, number[]>;
  sixModeUnlocked: boolean;
  simpleWordsUnlocked: boolean;
  cursebladePlayed: boolean;
  foodCounts: Record<string, number>;
  purchases: Record<string, number>;
  purgedCount: number;
  mysteriousCounts: Record<string, number>;
  storyPersonal: Record<string, string[]>;
  storyEncounters: string[];
  storyFinaleChoices: Record<string, string>;
  runs: number;
  wins: number;
  bestAct: number;
  bestLevel: number;
  totalPlayMs: number;
  totalSolveMs: number;
  totalSolves: number;
  totalRounds: number;
  totalGuesses: number;
  totalGold: number;
  totalDamage: number;
}

export type SaveCodeErrorCode = 'empty' | 'checksum' | 'unsupported' | 'invalid';

export type SaveCodeResult =
  | { ok: true; progress: SaveProgress }
  | { ok: false; code: SaveCodeErrorCode; message: string };

class InvalidSaveData extends Error {}

function invalid(): never {
  throw new InvalidSaveData();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function has(object: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function readBoolean(value: unknown): boolean {
  if (typeof value !== 'boolean') invalid();
  return value;
}

function readCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) invalid();
  if (value <= 0) return 0;
  return Math.min(MAX_SAFE_COUNT, Math.floor(value));
}

function readBoundedInteger(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) invalid();
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) invalid();
  return value as string[];
}

function readCountRecord(value: unknown, knownIds: ReadonlySet<string>): Record<string, number> {
  if (!isRecord(value)) invalid();
  const out: Record<string, number> = {};
  for (const [id, raw] of Object.entries(value)) {
    if (!knownIds.has(id)) continue;
    const count = readCount(raw);
    if (count > 0) out[id] = count;
  }
  return out;
}

function readStringList(
  value: unknown,
  allowed: ReadonlySet<string>,
): string[] {
  const seen = new Set<string>();
  for (const id of readStringArray(value)) {
    if (allowed.has(id)) seen.add(id);
  }
  return [...seen].sort();
}

function normalizePayload(raw: Record<string, unknown>): SaveProgress {
  const characters = new Set<string>(STARTER_CHARACTERS);
  if (has(raw, 'c')) {
    for (const id of readStringArray(raw.c)) {
      if (CHARACTER_IDS.has(id)) characters.add(id);
    }
  }
  const characterList = [...characters];

  const victoriousCharacters = has(raw, 'vc')
    ? readStringList(raw.vc, new Set(characterList))
    : [];

  const ascensionClears: Record<string, number[]> = {};
  if (has(raw, 'ac')) {
    if (!isRecord(raw.ac)) invalid();
    for (const [id, value] of Object.entries(raw.ac)) {
      if (!characters.has(id) || !CHARACTER_IDS.has(id)) continue;
      if (!Array.isArray(value)) invalid();
      const levels = new Set<number>();
      for (const entry of value) {
        if (typeof entry !== 'number' || !Number.isFinite(entry)) invalid();
        const level = Math.floor(entry);
        if (level >= 0 && level <= ASCENSION_MAX) levels.add(level);
      }
      if (levels.size > 0) ascensionClears[id] = [...levels].sort((a, b) => a - b);
    }
  }

  const mysteriousCounts: Record<string, number> = {};
  for (const id of MYSTERIOUS_ITEMS) mysteriousCounts[id] = 0;
  if (has(raw, 'mc')) {
    if (!isRecord(raw.mc)) invalid();
    for (const [id, value] of Object.entries(raw.mc)) {
      if (!MYSTERIOUS_IDS.has(id)) continue;
      mysteriousCounts[id] = readCount(value);
    }
  }

  const storyPersonal: Record<string, string[]> = {};
  if (has(raw, 'sp')) {
    if (!isRecord(raw.sp)) invalid();
    for (const [character, value] of Object.entries(raw.sp)) {
      const allowed = PERSONAL_IDS_BY_CHARACTER.get(character);
      if (!allowed) continue;
      const ids = readStringList(value, allowed);
      if (ids.length > 0) storyPersonal[character] = ids;
    }
  }

  const storyFinaleChoices: Record<string, string> = {};
  if (has(raw, 'sf')) {
    if (!isRecord(raw.sf)) invalid();
    for (const [character, value] of Object.entries(raw.sf)) {
      const allowed = FINALE_IDS_BY_CHARACTER.get(character);
      if (!allowed) continue;
      if (typeof value !== 'string') invalid();
      if (allowed.has(value)) storyFinaleChoices[character] = value;
    }
  }

  const runs = has(raw, 'r') ? readCount(raw.r) : 0;
  const wins = Math.min(runs, has(raw, 'w') ? readCount(raw.w) : 0);

  return {
    characters: characterList,
    ascension: has(raw, 'a') ? readBoundedInteger(raw.a, 0, ASCENSION_MAX) : 0,
    victoriousCharacters,
    ascensionClears,
    sixModeUnlocked: has(raw, 's6') ? readBoolean(raw.s6) : false,
    simpleWordsUnlocked: has(raw, 'sw') ? readBoolean(raw.sw) : false,
    cursebladePlayed: has(raw, 'cb') ? readBoolean(raw.cb) : false,
    foodCounts: has(raw, 'fc') ? readCountRecord(raw.fc, SHOP_IDS) : {},
    purchases: has(raw, 'pu') ? readCountRecord(raw.pu, SHOP_IDS) : {},
    purgedCount: has(raw, 'pg') ? readCount(raw.pg) : 0,
    mysteriousCounts,
    storyPersonal,
    storyEncounters: has(raw, 'se') ? readStringList(raw.se, ENCOUNTER_IDS) : [],
    storyFinaleChoices,
    runs,
    wins,
    bestAct: has(raw, 'ba') ? readCount(raw.ba) : 0,
    bestLevel: has(raw, 'bl') ? readCount(raw.bl) : 0,
    totalPlayMs: has(raw, 'tp') ? readCount(raw.tp) : 0,
    totalSolveMs: has(raw, 'ts') ? readCount(raw.ts) : 0,
    totalSolves: has(raw, 'so') ? readCount(raw.so) : 0,
    totalRounds: has(raw, 'ro') ? readCount(raw.ro) : 0,
    totalGuesses: has(raw, 'gu') ? readCount(raw.gu) : 0,
    totalGold: has(raw, 'go') ? readCount(raw.go) : 0,
    totalDamage: has(raw, 'da') ? readCount(raw.da) : 0,
  };
}

function payloadFromMeta(meta: Meta): Record<string, unknown> {
  return {
    c: meta.characters,
    a: meta.ascension,
    vc: meta.victoriousCharacters,
    ac: meta.ascensionClears,
    s6: meta.sixModeUnlocked,
    sw: meta.simpleWordsUnlocked,
    cb: meta.cursebladePlayed,
    fc: meta.foodCounts,
    pu: meta.purchases,
    pg: meta.purgedCount,
    mc: meta.mysteriousCounts,
    sp: meta.storyPersonal,
    se: meta.storyEncounters,
    sf: meta.storyFinaleChoices,
    r: meta.runs,
    w: meta.wins,
    ba: meta.bestAct,
    bl: meta.bestLevel,
    tp: meta.totalPlayMs,
    ts: meta.totalSolveMs,
    so: meta.totalSolves,
    ro: meta.totalRounds,
    gu: meta.totalGuesses,
    go: meta.totalGold,
    da: meta.totalDamage,
  };
}

function compactObject(record: Record<string, number>): Record<string, number> | undefined {
  const sorted = Object.entries(record)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  if (sorted.length === 0) return undefined;
  return Object.fromEntries(sorted);
}

function compactPayload(progress: SaveProgress): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const extraCharacters = progress.characters.filter(
    (id) => !(STARTER_CHARACTERS as readonly string[]).includes(id),
  );
  if (extraCharacters.length > 0) payload.c = extraCharacters;
  if (progress.ascension > 0) payload.a = progress.ascension;
  if (progress.victoriousCharacters.length > 0) payload.vc = progress.victoriousCharacters;
  if (Object.keys(progress.ascensionClears).length > 0) payload.ac = progress.ascensionClears;
  if (progress.sixModeUnlocked) payload.s6 = true;
  if (progress.simpleWordsUnlocked) payload.sw = true;
  if (progress.cursebladePlayed) payload.cb = true;

  const foodCounts = compactObject(progress.foodCounts);
  if (foodCounts) payload.fc = foodCounts;
  const purchases = compactObject(progress.purchases);
  if (purchases) payload.pu = purchases;
  if (progress.purgedCount > 0) payload.pg = progress.purgedCount;
  const mysteriousCounts = compactObject(progress.mysteriousCounts);
  if (mysteriousCounts) payload.mc = mysteriousCounts;

  if (Object.keys(progress.storyPersonal).length > 0) payload.sp = progress.storyPersonal;
  if (progress.storyEncounters.length > 0) payload.se = progress.storyEncounters;
  if (Object.keys(progress.storyFinaleChoices).length > 0) {
    payload.sf = progress.storyFinaleChoices;
  }

  if (progress.runs > 0) payload.r = progress.runs;
  if (progress.wins > 0) payload.w = progress.wins;
  if (progress.bestAct > 0) payload.ba = progress.bestAct;
  if (progress.bestLevel > 0) payload.bl = progress.bestLevel;
  if (progress.totalPlayMs > 0) payload.tp = progress.totalPlayMs;
  if (progress.totalSolveMs > 0) payload.ts = progress.totalSolveMs;
  if (progress.totalSolves > 0) payload.so = progress.totalSolves;
  if (progress.totalRounds > 0) payload.ro = progress.totalRounds;
  if (progress.totalGuesses > 0) payload.gu = progress.totalGuesses;
  if (progress.totalGold > 0) payload.go = progress.totalGold;
  if (progress.totalDamage > 0) payload.da = progress.totalDamage;
  return payload;
}

function crc32(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text) || text.length % 4 === 1) return null;
  try {
    const padded = text.replace(/-/g, '+').replace(/_/g, '/')
      + '='.repeat((4 - (text.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function encodeSavePayload(payload: Record<string, unknown>): string {
  const encoded = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const body = `${SAVE_PREFIX}${encoded}`;
  return `${body}.${crc32(body)}`;
}

export function encodeSaveCode(meta: Meta): string {
  const progress = normalizePayload(payloadFromMeta(meta));
  return encodeSavePayload(compactPayload(progress));
}

export function decodeSaveCode(input: string): SaveCodeResult {
  const code = input.replace(/\s+/g, '');
  if (!code) {
    return { ok: false, code: 'empty', message: 'Paste a save code first.' };
  }
  if (code.length > MAX_CODE_LENGTH) {
    return { ok: false, code: 'invalid', message: "That isn't a valid BLACKLIST save code." };
  }
  const version = /^BL(\d+)-/.exec(code);
  if (!version) {
    return { ok: false, code: 'invalid', message: "That isn't a valid BLACKLIST save code." };
  }
  if (version[1] !== '1') {
    return {
      ok: false,
      code: 'unsupported',
      message: 'That save code uses a version of BLACKLIST this page does not support.',
    };
  }
  const rest = code.slice(version[0].length);
  const separator = rest.lastIndexOf('.');
  if (separator <= 0) {
    return { ok: false, code: 'invalid', message: "That isn't a valid BLACKLIST save code." };
  }
  const encoded = rest.slice(0, separator);
  const checksum = rest.slice(separator + 1);
  if (!/^[a-fA-F0-9]{8}$/.test(checksum)) {
    return { ok: false, code: 'invalid', message: "That isn't a valid BLACKLIST save code." };
  }
  if (crc32(`${SAVE_PREFIX}${encoded}`) !== checksum.toLowerCase()) {
    return {
      ok: false,
      code: 'checksum',
      message: 'That save code is damaged or incomplete. Copy the whole code and try again.',
    };
  }
  const bytes = base64UrlToBytes(encoded);
  if (!bytes || bytesToBase64Url(bytes) !== encoded) {
    return { ok: false, code: 'invalid', message: "That isn't a valid BLACKLIST save code." };
  }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!isRecord(parsed)) invalid();
    return { ok: true, progress: normalizePayload(parsed) };
  } catch {
    return { ok: false, code: 'invalid', message: "That isn't a valid BLACKLIST save code." };
  }
}

export function applySaveProgress(meta: Meta, progress: SaveProgress): Meta {
  return {
    ...meta,
    characters: [...progress.characters],
    ascension: progress.ascension,
    victoriousCharacters: [...progress.victoriousCharacters],
    ascensionClears: Object.fromEntries(
      Object.entries(progress.ascensionClears).map(([id, levels]) => [id, [...levels]]),
    ),
    sixModeUnlocked: progress.sixModeUnlocked,
    simpleWordsUnlocked: progress.simpleWordsUnlocked,
    cursebladePlayed: progress.cursebladePlayed,
    foodCounts: { ...progress.foodCounts },
    purchases: { ...progress.purchases },
    purgedCount: progress.purgedCount,
    mysteriousCounts: { ...progress.mysteriousCounts },
    storyPersonal: Object.fromEntries(
      Object.entries(progress.storyPersonal).map(([id, ids]) => [id, [...ids]]),
    ),
    storyEncounters: [...progress.storyEncounters],
    storyFinaleChoices: { ...progress.storyFinaleChoices },
    runs: progress.runs,
    wins: progress.wins,
    bestAct: progress.bestAct,
    bestLevel: progress.bestLevel,
    totalPlayMs: progress.totalPlayMs,
    totalSolveMs: progress.totalSolveMs,
    totalSolves: progress.totalSolves,
    totalRounds: progress.totalRounds,
    totalGuesses: progress.totalGuesses,
    totalGold: progress.totalGold,
    totalDamage: progress.totalDamage,
    sixMode: progress.sixModeUnlocked ? meta.sixMode : false,
    simpleWords: progress.simpleWordsUnlocked ? meta.simpleWords : false,
    simpleWordsAskedRun: progress.simpleWordsUnlocked ? meta.simpleWordsAskedRun : 0,
  };
}
