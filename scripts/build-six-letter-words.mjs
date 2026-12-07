/**
 * Build six-letter word packs for Hexile and 6-mode.
 *
 * Ranking source: FrequencyWords 2018 (OpenSubtitles, CC BY-SA 4.0). A word
 * must appear in the top 50k list for its language and fold to exactly six a-z
 * letters.
 *
 * Subtitle frequencies over-represent proper names, so the ranked candidates
 * are screened against:
 * - the MIT random-name list (first names and surnames), and
 * - a language dictionary allowlist: Princeton WordNet 3.0 for English, the
 *   same broad dictionaries used by the five-letter packs for the other
 *   languages.
 *
 * A word in the name list is kept only when it is also a common dictionary
 * word. Simple plural forms are expanded from the dictionary allowlists before
 * screening. A small explicit allowlist covers common words that the broad
 * dictionaries miss.
 *
 * Run: node scripts/build-six-letter-words.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const cacheRoot = path.join(root, '.cache');
const frequencyDir = process.env.WORD_FREQUENCY_DIR || path.join(cacheRoot, 'frequencywords');
const wordListDir = path.join(cacheRoot, 'wordlists');
const wordnetDir = path.join(cacheRoot, 'wordnet');

const ANSWER_TARGET = 2304;
const ANSWER_MIN = 1200;

const LANGUAGES = ['en', 'es', 'pt', 'nl', 'de', 'fr', 'it'];

const NAMES_URL = 'https://raw.githubusercontent.com/dominictarr/random-name/master/names.txt';

const WORDNET_BASE = 'https://raw.githubusercontent.com/nltk/wordnet/master/wn/data/wordnet-3.0';

const WORD_LIST_SOURCES = {
  en: {
    wordnet: ['data.noun', 'data.verb', 'data.adj', 'data.adv'].map((file) => ({
      url: `${WORDNET_BASE}/${file}`,
      file: `wordnet-${file}`,
    })),
  },
  es: {
    json: [{
      url: 'https://raw.githubusercontent.com/words/an-array-of-spanish-words/master/index.json',
      file: 'es-words.json',
    }],
  },
  pt: {
    lines: [
      { url: 'https://raw.githubusercontent.com/fserb/pt-br/master/lexico', file: 'pt-lexico.txt' },
      { url: 'https://raw.githubusercontent.com/fserb/pt-br/master/conjuga%C3%A7%C3%B5es', file: 'pt-conjugations.txt' },
    ],
  },
  nl: {
    lines: [
      { url: 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/master/elements/basiswoorden-gekeurd.txt', file: 'nl-approved.txt' },
      { url: 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/master/elements/flexies-ongekeurd.txt', file: 'nl-flexions.txt' },
    ],
  },
  de: {
    blacklist: { url: 'https://raw.githubusercontent.com/enz/german-wordlist/main/blacklist', file: 'de-blacklist.txt' },
    lines: [
      { url: 'https://raw.githubusercontent.com/enz/german-wordlist/main/words', file: 'de-words.txt' },
    ],
  },
  fr: {
    json: [{
      url: 'https://raw.githubusercontent.com/words/an-array-of-french-words/master/index.json',
      file: 'fr-words.json',
    }],
  },
  it: {
    lines: [
      { url: 'https://raw.githubusercontent.com/napolux/paroleitaliane/main/paroleitaliane/60000_parole_italiane.txt', file: 'it-common.txt' },
      { url: 'https://raw.githubusercontent.com/napolux/paroleitaliane/main/paroleitaliane/280000_parole_italiane.txt', file: 'it-valid.txt' },
    ],
  },
};

// Common words that the broad dictionaries miss even though they are valid
// six-letter words. Keep this small.
const ALLOW_COMMON = {
  en: 'caesar muslim',
  de: 'anders',
  it: 'muffin server',
  fr: 'cookie burger muffin',
};

// Proper names that dictionary allowlists can still contain. These are always
// removed, even when a broad language dictionary lists them.
const HARD_NAMES = `
  amanda andrew angela apache arthur ashley carlos carrie cassio daniel dennis
  elliot emilia emilio harold harvey howard isabel jackie javier johnny julian
  lauren leslie louise maggie marcus martha mateus mickey miguel monica moreau
  morris nathan nicole norman olivia philip rachel raines robert sophie stalin
  suarez sydney tarzan teresa thomas travis ulisse walter willie yankee
`.trim().split(/\s+/);

// Profanity, slurs and accidental contractions that survive the frequency list.
const BAD = `
  arsch asshole bastard bitchy blowsjob boludo bullshit cazzo chier connar
  connard couill encule fickst ficken ficker fottut fucked fucker fuckin fulana
  furzen george gepist gouine grosse guarra huren kanker kloot klote kutjes
  lafbek mamada merde merdes mierda moffen motherf neuken niggas penis porno
  putain putas putes salope salopes scheiss scheisse tering teufel titten trique
  troia wanker wichser
`.trim().split(/\s+/);

const SOFT = `
  couldnt didn didn't doesnt dont gonna gotta hadn hasn shouldnt wanna wasn
  weren wouldn
`.trim().split(/\s+/);

function normalize(word) {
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

function isSix(word) {
  return /^[a-z]{6}$/.test(word);
}

async function readCached(url, local) {
  if (fs.existsSync(local)) return fs.readFileSync(local, 'utf8');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const text = await response.text();
  fs.mkdirSync(path.dirname(local), { recursive: true });
  fs.writeFileSync(local, text);
  return text;
}

async function readFrequency(language) {
  const local = path.join(frequencyDir, `${language}_50k.txt`);
  const url = `https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/${language}/${language}_50k.txt`;
  return readCached(url, local);
}

async function readNames() {
  const text = await readCached(NAMES_URL, path.join(wordListDir, 'names.txt'));
  const names = new Set();
  for (const line of text.split(/\r?\n/)) {
    const word = normalize(line);
    if (isSix(word)) names.add(word);
  }
  return names;
}

/** Add simple plural forms so common inflections are not mistaken for names. */
function expandPlurals(words) {
  const additions = [];
  for (const word of words) {
    if (word.length === 5) additions.push(`${word}s`);
    if (word.length === 4) additions.push(`${word}es`);
    if (word.length === 5 && word.endsWith('y')) additions.push(`${word.slice(0, -1)}ies`);
  }
  for (const word of additions) {
    if (isSix(word)) words.add(word);
  }
}

function addWordNetLeaves(text, words) {
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('  ')) continue;
    const bar = line.indexOf('|');
    if (bar < 0) continue;
    const parts = line.slice(0, bar).trim().split(' ');
    const count = Number.parseInt(parts[3], 16);
    if (!Number.isFinite(count)) continue;
    for (let index = 0; index < count; index++) {
      const raw = parts[4 + index * 2];
      if (!raw || raw.includes('_')) continue;
      if (isSix(raw)) words.add(raw);
    }
  }
}

async function readCommonWords(language) {
  const source = WORD_LIST_SOURCES[language];
  const words = new Set();

  let blacklist = null;
  if (source.blacklist) {
    const text = await readCached(source.blacklist.url, path.join(wordListDir, source.blacklist.file));
    blacklist = new Set(text.split(/\r?\n/).map((line) => line.trim().toLowerCase()).filter(Boolean));
  }

  for (const file of source.json ?? []) {
    const text = await readCached(file.url, path.join(wordListDir, file.file));
    for (const raw of JSON.parse(text)) {
      const word = normalize(String(raw));
      if (isSix(word)) words.add(word);
    }
  }

  for (const file of source.lines ?? []) {
    const text = await readCached(file.url, path.join(wordListDir, file.file));
    for (const line of text.split(/\r?\n/)) {
      const raw = line.trim();
      if (!raw) continue;
      if (blacklist?.has(raw.toLowerCase())) continue;
      const word = normalize(raw);
      if (isSix(word)) words.add(word);
    }
  }

  for (const file of source.wordnet ?? []) {
    const text = await readCached(file.url, path.join(wordnetDir, file.file));
    addWordNetLeaves(text, words);
  }

  expandPlurals(words);
  for (const word of (ALLOW_COMMON[language] ?? '').split(/\s+/)) {
    const normalized = normalize(word);
    if (isSix(normalized)) words.add(normalized);
  }
  return words;
}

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

function hardAnswers(answers) {
  const { frequency, total } = countByLetter(answers);
  const score = (word) => {
    let value = 0;
    const seen = new Set();
    let duplicates = 0;
    let vowels = 0;
    for (const ch of word) {
      value += -Math.log((frequency[ch] ?? 1) / total);
      if (seen.has(ch)) duplicates++;
      seen.add(ch);
      if ('aeiou'.includes(ch)) vowels++;
    }
    value += duplicates * 0.6;
    value += (2 - vowels) * 0.25;
    if (word.includes('q') || word.includes('x') || word.includes('z') || word.includes('j')) {
      value += 0.5;
    }
    return value;
  };
  return answers
    .map((word) => ({ word, score: score(word) }))
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word))
    .slice(0, 300)
    .map((entry) => entry.word);
}

async function main() {
  const bad = new Set([...BAD, ...HARD_NAMES].map(normalize).filter(isSix));
  const soft = new Set(SOFT.map(normalize).filter(isSix));
  const names = await readNames();

  for (const language of LANGUAGES) {
    const common = await readCommonWords(language);
    const blockedName = (word) => names.has(word) && !common.has(word);

    const raw = await readFrequency(language);
    const frequency = new Map();
    for (const line of raw.split(/\r?\n/)) {
      const space = line.lastIndexOf(' ');
      if (space < 0) continue;
      const word = normalize(line.slice(0, space));
      const count = Number(line.slice(space + 1));
      if (!isSix(word) || !Number.isFinite(count)) continue;
      frequency.set(word, Math.max(frequency.get(word) ?? 0, count));
    }

    const ranked = [...frequency.entries()]
      .filter(([word]) => !bad.has(word) && !blockedName(word))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    const valid = [...new Set([...ranked.map(([word]) => word), 'adieus', 'growth'])].sort();
    const answers = [];
    for (const [word] of ranked) {
      if (soft.has(word)) continue;
      // Answers should be dictionary words. This drops subtitle contractions,
      // typos and proper nouns that the name screen does not know.
      if (!common.has(word)) continue;
      answers.push(word);
      if (answers.length >= ANSWER_TARGET) break;
    }
    if (answers.length < ANSWER_MIN) {
      throw new Error(`${language}: only ${answers.length} six-letter answers survived screening`);
    }

    const outDir = language === 'en'
      ? path.join(root, 'src/data')
      : path.join(root, 'src/data', language);
    fs.writeFileSync(path.join(outDir, 'answers6.json'), JSON.stringify(answers));
    fs.writeFileSync(path.join(outDir, 'valid6.json'), JSON.stringify(valid));
    fs.writeFileSync(path.join(outDir, 'hard6.json'), JSON.stringify(hardAnswers(answers)));
    fs.writeFileSync(path.join(outDir, 'nonnative6.json'), JSON.stringify([]));
    fs.writeFileSync(path.join(outDir, 'simple-excluded6.json'), JSON.stringify([]));
    console.log(`${language}: answers6=${answers.length} valid6=${valid.length}`);
  }
}

await main();
