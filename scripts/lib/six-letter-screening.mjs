/**
 * Shared screening for English six-letter accepted guesses.
 *
 * The frequency slice in scripts/build-six-letter-words.mjs misses ordinary
 * dictionary inflections (for example "parsed", "parses" and "parser"). ENABLE
 * (Enhanced North American Benchmark Lexicon) fills that gap. Both the build
 * script and scripts/expand-six-letter-valid-en.mjs use this module so a future
 * rebuild cannot silently drop the expansion.
 */
import fs from 'node:fs';
import path from 'node:path';

export const ENABLE_URL = 'https://raw.githubusercontent.com/dolph/dictionary/233d25a56b9ac8bef906916ccf091a976995cce0/enable1.txt';

// Proper names that dictionary allowlists can still contain. These are always
// removed, even when a broad language dictionary lists them.
export const HARD_NAMES = `
  amanda andrew angela apache arthur ashley carlos carrie cassio daniel dennis
  elliot emilia emilio harold harvey howard isabel jackie javier johnny julian
  lauren leslie louise maggie marcus martha mateus mickey miguel monica moreau
  morris nathan nicole norman olivia philip rachel raines robert sophie stalin
  suarez sydney tarzan teresa thomas travis ulisse walter willie yankee
`.trim().split(/\s+/);

// Profanity, slurs and accidental contractions that survive the frequency list.
export const BAD = `
  arsch asshole bastard bitchy blowsjob boludo bullshit cazzo chier connar
  connard couill encule fickst ficken ficker fottut fucked fucker fuckin fulana
  furzen george gepist gouine grosse guarra huren kanker kloot klote kutjes
  lafbek mamada merde merdes mierda moffen motherf neuken niggas penis porno
  putain putas putes salope salopes scheiss scheisse tering teufel titten trique
  troia wanker wichser
`.trim().split(/\s+/);

// Additional slurs and offensive words that ENABLE contains. Applied only to
// words being added, so existing accepted guesses are never removed.
export const EXTRA_OFFENSIVE = `
  bohunk chinky cholos dagoes darkey dicked dildoe fagots gypped gypper honkey
  honkie jewing kaffir lezzie lezzes limeys pommie rapers sambos sheeny slants
  spicks squaws tittie whored
`.trim().split(/\s+/);

export function normalize(word) {
  return word
    .replace(/\u0133/g, 'ij')
    .replace(/\u0132/g, 'ij')
    .replace(/\u00df/g, 'ss')
    .replace(/\u0153/g, 'oe')
    .replace(/\u0152/g, 'oe')
    .replace(/\u00e6/g, 'ae')
    .replace(/\u00c6/g, 'ae')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function isSix(word) {
  return /^[a-z]{6}$/.test(word);
}

export function screenedWords() {
  return new Set(
    [...BAD, ...HARD_NAMES, ...EXTRA_OFFENSIVE]
      .map(normalize)
      .filter(isSix),
  );
}

export function enableSixWords(text) {
  const words = new Set();
  for (const line of text.split(/\r?\n/)) {
    const word = line.trim().toLowerCase();
    if (isSix(word)) words.add(word);
  }
  return words;
}

/** Fetch ENABLE once and cache it under .cache/enable/enable1.txt. */
export async function readEnable() {
  const local = path.join(process.cwd(), '.cache', 'enable', 'enable1.txt');
  if (fs.existsSync(local)) return fs.readFileSync(local, 'utf8');
  const response = await fetch(ENABLE_URL);
  if (!response.ok) throw new Error(`${ENABLE_URL}: ${response.status}`);
  const text = await response.text();
  fs.mkdirSync(path.dirname(local), { recursive: true });
  fs.writeFileSync(local, text);
  return text;
}

/**
 * Union the current English six-letter valid list with the screened ENABLE
 * six-letter words. Existing entries are always kept; screening only filters
 * words that would otherwise be added.
 */
export function expandEnglishValid(valid, enableText) {
  const existing = new Set(valid);
  const blocked = screenedWords();
  const enable = enableSixWords(enableText);
  const added = [];
  let screened = 0;
  for (const word of enable) {
    if (existing.has(word)) continue;
    if (blocked.has(word)) {
      screened++;
      continue;
    }
    added.push(word);
  }
  return {
    words: [...existing, ...added].sort(),
    added: added.length,
    screened,
    enableCount: enable.size,
  };
}
