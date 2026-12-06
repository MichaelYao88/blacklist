/**
 * Build six-letter word packs for Hexile and 6-mode.
 *
 * The source is FrequencyWords 2018 (OpenSubtitles, CC BY-SA 4.0). A word must
 * appear in the top 50k list for its language and fold to exactly six a-z
 * letters. Answers are the most frequent surviving words; valid guesses keep
 * the full six-letter slice of the frequency list.
 *
 * Run: node scripts/build-six-letter-words.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const tmp = process.env.WORD_FREQUENCY_DIR || path.join(root, '.cache', 'frequencywords');
const ANSWER_TARGET = 1600;

const LANGUAGES = ['en', 'es', 'pt', 'nl', 'de', 'fr', 'it'];

// Profanity, slurs and accidental contractions/names that survive the frequency
// list. Each entry is folded to a-z before the six-letter check.
const BAD = `
  arsch asshole bastard bitchy blowsjob bullshit cazzo chier connar connard
  couill encule fickst ficken ficker fottut fucked fucker fuckin george
  grosse huren kanker kloot klote kutjes merde merdes mierda motherf neuken
  niggas penis porno putain putas putes salope salopes scheiss scheisse
  tering teufel titten troia wanker wichser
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

async function readFrequency(language) {
  const local = path.join(tmp, `${language}_50k.txt`);
  if (fs.existsSync(local)) return fs.readFileSync(local, 'utf8');
  const url = `https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/${language}/${language}_50k.txt`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const text = await response.text();
  fs.mkdirSync(tmp, { recursive: true });
  fs.writeFileSync(local, text);
  return text;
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
  const bad = new Set(BAD.map(normalize).filter(isSix));
  const soft = new Set(SOFT.map(normalize).filter(isSix));

  for (const language of LANGUAGES) {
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
      .filter(([word]) => !bad.has(word))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    const valid = [...new Set([...ranked.map(([word]) => word), 'adieus', 'growth'])].sort();
    const answers = [];
    for (const [word] of ranked) {
      if (soft.has(word)) continue;
      answers.push(word);
      if (answers.length >= ANSWER_TARGET) break;
    }
    if (answers.length < 800) {
      throw new Error(`${language}: only ${answers.length} six-letter answers survived`);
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
