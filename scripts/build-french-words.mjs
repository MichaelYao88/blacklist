/**
 * Build the French beta word pack.
 *
 * Source:
 * - Grammalecte / Dicollecte, Lexique des formes fléchies du français v7.7.
 *   Olivier R. / Grammalecte, https://grammalecte.net/
 *   License: MPL-2.0 (file-level copyleft). The derived src/data/fr JSON files
 *   keep the MPL-2.0 notice in NOTICE; the game code license is unchanged.
 *   https://www.grammalecte.net/dic/lexique-grammalecte-fr-v7.7.zip
 *
 * The lexique carries its own 0-9 frequency indice and total occurrence
 * counts, so answers can be ranked without pulling in Lexique 3.83 or
 * wordfreq (both CC BY-SA 4.0).
 *
 * Folding matches the runtime normalizeWord:
 * - œ/Œ -> oe and æ/Æ -> ae before the five-letter check, like German ß.
 * - accents and ç fold via NFD and combining-mark stripping.
 * - forms are deduplicated after folding, so coeur is one answer and œuvre
 *   becomes the six-letter oeuvre and is dropped.
 *
 * Screening:
 * - drop proper-noun tags (npr/prn/patr) and pejorative notes.
 * - keep only sub-dictionaries made of * / M / R (common, modern, 1990 reform).
 * - drop forms whose only source spelling is capitalized (surviving toponyms,
 *   acronyms and given names that the lexique does not tag as proper nouns).
 * - valid = folded forms minus hardBlocked.
 * - answers = indice/occurrence-ranked valid forms minus softBlocked.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const outDir = path.join(root, 'src/data/fr');
const localSourceDir = process.env.FR_SOURCE_DIR || '/tmp/fr-it-dicts';
const localLexique = path.join(localSourceDir, 'lexique-grammalecte-fr-v7.7.txt');
const LEXIQUE_URL = 'https://www.grammalecte.net/dic/lexique-grammalecte-fr-v7.7.zip';
const LEXIQUE_FILE = 'lexique-grammalecte-fr-v7.7.txt';

const ANSWER_TARGET = 1600;
const ANSWER_FALLBACK = 1200;
const VALID_MIN = 5500;
const VALID_MAX = 7200;
export const ALLOWED_SUBDICTIONARIES = new Set(['*', 'M', 'R']);
export const PROPER_TAGS = new Set(['npr', 'prn', 'patr']);

function normalize(word) {
  return word
    .replace(/ĳ/g, 'ij')
    .replace(/Ĳ/g, 'ij')
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/Æ/g, 'ae')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isFive(word) {
  return /^[a-z]{5}$/.test(word);
}

async function readLexique() {
  if (fs.existsSync(localLexique)) return fs.readFileSync(localLexique, 'utf8');

  const zipPath = path.join(os.tmpdir(), 'lexique-grammalecte-fr-v7.7.zip');
  try {
    const response = await fetch(LEXIQUE_URL);
    if (!response.ok) throw new Error(`${LEXIQUE_URL}: ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(zipPath, buffer);
    return execFileSync('unzip', ['-p', zipPath, LEXIQUE_FILE], { maxBuffer: 128 * 1024 * 1024 })
      .toString('utf8');
  } catch (error) {
    throw new Error(`Missing ${localLexique} and could not fetch ${LEXIQUE_URL}: ${error.message}`);
  }
}

// Strong profanity and slurs. These are removed from both valid guesses and
// answers. Only folded five- and six-letter forms matter.
export const hardBlocked = `
  bite bites burne chatte connar connes connard couill couille culer encui
  encul encula foutr foutre homicide merde merdes negre negro pedes pede petass
  pute putes putain salop salope salopes sodom sucer suceur tarlou tapet
  travel tribad vagin
`.trim().split(/\s+/);

// English loanwords, weak crossword filler, and offensive or name-like forms
// that should stay guessable but are poor daily answers.
export const softBlocked = `
  about after album alpha atlas black clubs codes email facto films forum
  gallo house https items label laser light locus lords macro match media
  metro miles mixte modus multi music nazie nazis negro opera penis photo
  piano pubis radio rugby shows small sport state stock tests trans trust
  tutti ultra video water
`.trim().split(/\s+/);

function countByLetter(words) {
  const frequency = Object.create(null);
  let total = 0;
  for (const word of words) {
    for (const ch of word) {
      frequency[ch] = (frequency[ch] ?? 0) + 1;
      total++;
    }
  }
  return { frequency, total };
}

async function main() {
  const raw = await readLexique();
  const lines = raw.split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.startsWith('id\t'));
  if (headerIndex < 0) throw new Error('Could not find the lexique header row.');
  const header = lines[headerIndex].split('\t');
  const column = (name) => {
    const index = header.indexOf(name);
    if (index < 0) throw new Error(`Missing lexique column: ${name}`);
    return index;
  };
  const flexionColumn = column('Flexion');
  const tagsColumn = column('Étiquettes');
  const notesColumn = column('Notes');
  const subDictionaryColumn = column('Sous-dictionnaire');
  const totalColumn = column('Total occurrences');
  const indiceColumn = column('Indice de fréquence');

  // Per folded form keep the best indice and total, and remember whether any
  // source spelling is lowercase. Lowercase evidence keeps ordinary words
  // while dropping toponyms/acronyms/given names that survive tag screening.
  const forms = new Map();
  for (const line of lines.slice(headerIndex + 1)) {
    if (!line) continue;
    const fields = line.split('\t');
    if (fields.length <= indiceColumn) continue;

    const source = fields[flexionColumn];
    const tags = fields[tagsColumn].split(/\s+/);
    if (tags.some((tag) => PROPER_TAGS.has(tag))) continue;
    if (fields[notesColumn].includes('péj')) continue;

    const subDictionaries = fields[subDictionaryColumn].split('/');
    if (subDictionaries.some((entry) => !ALLOWED_SUBDICTIONARIES.has(entry))) continue;

    const word = normalize(source);
    if (!isFive(word)) continue;

    const indice = Number(fields[indiceColumn]);
    const total = Number(fields[totalColumn]);
    const entry = forms.get(word) ?? {
      indice: -1,
      total: 0,
      lowercase: false,
    };
    if (/^[a-zà-öø-ÿœæ]/i.test(source) && source === source.toLowerCase()) {
      entry.lowercase = true;
    }
    if (indice > entry.indice || (indice === entry.indice && total > entry.total)) {
      entry.indice = Number.isFinite(indice) ? indice : 0;
      entry.total = Number.isFinite(total) ? total : 0;
    }
    forms.set(word, entry);
  }

  const lowercaseForms = new Map(
    [...forms].filter(([, entry]) => entry.lowercase),
  );

  const hard = new Set(hardBlocked.map(normalize).filter(isFive));
  const soft = new Set(softBlocked.map(normalize).filter(isFive));

  const valid = new Set([...lowercaseForms.keys()].filter((word) => !hard.has(word)));
  if (valid.size < VALID_MIN || valid.size > VALID_MAX) {
    throw new Error(
      `French valid list is ${valid.size}; expected ${VALID_MIN}-${VALID_MAX}.`,
    );
  }

  const ranked = [...valid]
    .filter((word) => !soft.has(word))
    .sort((a, b) => (
      (lowercaseForms.get(b)?.indice ?? 0) - (lowercaseForms.get(a)?.indice ?? 0)
      || (lowercaseForms.get(b)?.total ?? 0) - (lowercaseForms.get(a)?.total ?? 0)
      || a.localeCompare(b)
    ));

  const target = ranked.length >= ANSWER_TARGET ? ANSWER_TARGET : ANSWER_FALLBACK;
  const answers = ranked.slice(0, target);
  if (answers.length < ANSWER_FALLBACK) {
    throw new Error(
      `Only ${answers.length} French answers survived screening (minimum ${ANSWER_FALLBACK}).`,
    );
  }
  for (const answer of answers) {
    if (!valid.has(answer)) throw new Error(`Answer ${answer} missing from valid list`);
  }

  // Letter-frequency / duplicate-letter difficulty ranking for The Censor.
  const { frequency: letterFrequency, total } = countByLetter(answers);
  const score = (word) => {
    let value = 0;
    const seenLetters = new Set();
    let duplicates = 0;
    let vowels = 0;
    for (const ch of word) {
      value += -Math.log((letterFrequency[ch] ?? 1) / total);
      if (seenLetters.has(ch)) duplicates++;
      seenLetters.add(ch);
      if ('aeiouy'.includes(ch)) vowels++;
    }
    value += duplicates * 0.6;
    value += (2 - vowels) * 0.25;
    if (word.includes('q') || word.includes('x') || word.includes('z') || word.includes('j')) {
      value += 0.5;
    }
    return value;
  };
  const hardAnswers = answers
    .map((word) => ({ word, score: score(word) }))
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word))
    .slice(0, 300)
    .map((entry) => entry.word);

  const validWords = [...valid].sort();

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'answers.json'), JSON.stringify(answers));
  fs.writeFileSync(path.join(outDir, 'valid.json'), JSON.stringify(validWords));
  fs.writeFileSync(path.join(outDir, 'hard.json'), JSON.stringify(hardAnswers));
  fs.writeFileSync(path.join(outDir, 'nonnative.json'), JSON.stringify([]));
  fs.writeFileSync(path.join(outDir, 'simple-excluded.json'), JSON.stringify([]));

  console.log(`answers=${answers.length} valid=${validWords.length} hard=${hardAnswers.length}`);
  console.log(`common(1000)=${answers.slice(0, 1000).length}`);
  console.log(`foldedForms=${forms.size} lowercaseForms=${lowercaseForms.size} droppedCapitalized=${forms.size - lowercaseForms.size}`);
  console.log(`sample: ${answers.slice(0, 30).join(', ')}`);
  console.log(`ligatures: coeur=${valid.has('coeur')} oeufs=${valid.has('oeufs')} oeuvre=${valid.has('oeuvre')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
