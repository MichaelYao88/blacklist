/**
 * Expand the non-English six-letter accepted-guess lists with each language's
 * screened broad dictionary.
 *
 * The frequency slice produced by scripts/build-six-letter-words.mjs misses
 * ordinary inflections that the five-letter dictionaries contain. This script
 * unions the current src/data/<lang>/valid6.json with the six-letter words from
 * the same broad dictionaries used by the five-letter packs, screens only the
 * added words, sorts and writes the compact JSON list back. Existing accepted
 * guesses are kept, and the script refuses to shrink any list.
 *
 * English keeps its ENABLE expansion in scripts/expand-six-letter-valid-en.mjs.
 *
 * Run: node scripts/expand-six-letter-valid-locales.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { expandLocaleValid } from './lib/six-letter-locales.mjs';

const root = process.cwd();
const LANGUAGES = ['es', 'pt', 'nl', 'de', 'fr', 'it'];

for (const language of LANGUAGES) {
  const outDir = path.join(root, 'src/data', language);
  const validPath = path.join(outDir, 'valid6.json');
  const before = JSON.parse(fs.readFileSync(validPath, 'utf8'));
  const result = await expandLocaleValid(language, before);

  if (result.words.length < before.length) {
    throw new Error(
      `${language}: refusing to shrink valid6.json (${before.length} -> ${result.words.length})`,
    );
  }

  fs.writeFileSync(validPath, JSON.stringify(result.words));
  console.log(
    `${language}: valid6 ${before.length} -> ${result.words.length} `
    + `(+${result.added.length}; ${result.screened.length} of `
    + `${result.sourceCount} dictionary six-letter words screened)`,
  );
  if (result.screened.length > 0) {
    console.log(`  screened: ${result.screened.join(' ')}`);
  }
}
