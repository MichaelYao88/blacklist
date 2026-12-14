/**
 * Expand the English six-letter accepted-guess list with ENABLE words.
 *
 * The frequency-ranked slice produced by scripts/build-six-letter-words.mjs
 * misses ordinary dictionary inflections such as "parsed", "parses" and
 * "parser". This script unions the current src/data/valid6.json with the
 * six-letter words from ENABLE (Enhanced North American Benchmark Lexicon,
 * public domain, Alan Beale / M. Cooper), screens only the added words, sorts
 * and writes the compact JSON list back. Existing accepted guesses are kept.
 *
 * Run: node scripts/expand-six-letter-valid-en.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { expandEnglishValid, readEnable } from './lib/six-letter-screening.mjs';

const validPath = path.join(process.cwd(), 'src/data/valid6.json');
const before = JSON.parse(fs.readFileSync(validPath, 'utf8'));
const enableText = await readEnable();
const { words, added, screened, enableCount } = expandEnglishValid(before, enableText);

if (words.length < before.length) {
  throw new Error(`refusing to shrink valid6.json (${before.length} -> ${words.length})`);
}

fs.writeFileSync(validPath, JSON.stringify(words));
console.log(
  `valid6.json: ${before.length} -> ${words.length} (+${added}; `
  + `${screened} of ${enableCount} ENABLE six-letter words screened)`,
);
