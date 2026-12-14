/**
 * Build the Italian beta word pack.
 *
 * Sources:
 * - napolux/paroleitaliane, MIT (Francesco Napoletano, 2016).
 *   https://github.com/napolux/paroleitaliane
 *   - 60000_parole_italiane.txt (common words) for answer candidates.
 *   - 280000_parole_italiane.txt (including inflections) for valid guesses.
 *   - lista_badwords.txt is subtracted from both pools.
 *   The upstream README warns that some recovered lists have unknown original
 *   provenance; this build only uses the clearly described 60k common and 280k
 *   inflected files.
 * - FrequencyWords 2018 it_50k (Hermit Dave / OpenSubtitles), CC BY-SA 4.0.
 *   Used only to rank the derived Italian answers.
 *
 * Folding matches the runtime normalizeWord:
 * - accents fold to their base letter via NFD and combining-mark stripping:
 *   à/á -> a, è/é -> e, ì/í -> i, ò/ó -> o, ù/ú -> u.
 * - forms are deduplicated after folding.
 *
 * Screening:
 * - subtract the upstream badwords list and a small explicit list of names,
 *   brands and profanity from both pools.
 * - valid = folded 280k forms minus those blocks.
 * - answers = frequency-ranked folded 60k forms that are also valid, minus
 *   softBlocked loanwords and weak candidates.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const outDir = path.join(root, 'src/data/it');
const localSourceDir = process.env.IT_SOURCE_DIR || '/tmp/fr-it-dicts';
const localFrequencyDir = process.env.IT_FREQUENCY_DIR || '/tmp/freqwords';

const SOURCES = {
  common: {
    local: 'it-60000_parole_italiane.txt',
    url: 'https://raw.githubusercontent.com/napolux/paroleitaliane/main/paroleitaliane/60000_parole_italiane.txt',
  },
  valid: {
    local: 'it-280000_parole_italiane.txt',
    url: 'https://raw.githubusercontent.com/napolux/paroleitaliane/main/paroleitaliane/280000_parole_italiane.txt',
  },
  badwords: {
    local: 'it-lista_badwords.txt',
    url: 'https://raw.githubusercontent.com/napolux/paroleitaliane/main/paroleitaliane/lista_badwords.txt',
  },
  frequency: {
    local: 'it_50k.txt',
    url: 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/it/it_50k.txt',
  },
};

const ANSWER_TARGET = 1600;
const VALID_MIN = 6500;
const VALID_MAX = 6700;

function normalize(word) {
  return word
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isFive(word) {
  return /^[a-z]{5}$/.test(word);
}

async function getText(source, frequency = false) {
  const localPath = path.join(frequency ? localFrequencyDir : localSourceDir, source.local);
  if (fs.existsSync(localPath)) return fs.readFileSync(localPath, 'utf8');
  try {
    const response = await fetch(source.url);
    if (!response.ok) throw new Error(`${source.url}: ${response.status}`);
    return await response.text();
  } catch (error) {
    throw new Error(`Missing ${localPath} and could not fetch ${source.url}: ${error.message}`);
  }
}

// Names, brands, loanwords and strong profanity that survive the upstream
// badwords list. Only folded five- and six-letter forms matter. The source files are
// word lists, not the separate 9000-nomi-propri / cognomi name dumps, which are
// deliberately not used.
export const extraBlocked = `
  alice allen carla carlo dario diana henry james laura luigi maria marie mario
  oscar petra porno scott simon
`.trim().split(/\s+/);

// English/loanword and weak answer candidates. These stay valid guesses but are
// never selected as answers.
export const softBlocked = `
  about actor album alpha altar angel anime apple audio award bamboo beach
  black blog blues board bonus brand break caffe canon cargo catch cello check
  chili chips class clean clown coach coast comic crash crazy cream creek
  cross dance doubt drink drive eagle email essay event extra fable fancy fight
  filet films flash flirt flora focus force forum freak front funny ghost girls
  glamour green grill guide hands happy heavy hello hobby honey house image
  index jeans joker joint juice jumbo karma kebab kiosk label laser latte level
  light lions lobby lodge looks lords lover lunch mails major mambo mango march
  match mayor media metro mixer model money motto mouse movie nacho nanny noble
  opera order pager panda parks party pasta patch pedal penny photo piano piece
  pilot pizza point poker power press prime promo punch queen quick quote radar
  radio rally ranch range ready relax retro robot rocks rodeo rouge royal rugby
  salsa samba sauce scans scout seals sense shake shirt shows skate slick smart
  smoke snack songs sorry sound space speed spike spray squad staff start state
  steak stick stock store story strip style suite super sushi swing tango tanks
  taxes teams tempo tests toast tonic touch tough tower track trade trail train
  trend trips truck trust truth turbo twist ultra union upper video villa viper
  vista wagon watts weird whisky wings worth yacht yards yoga zones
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
  const [commonRaw, validRaw, badwordsRaw, frequencyRaw] = await Promise.all([
    getText(SOURCES.common),
    getText(SOURCES.valid),
    getText(SOURCES.badwords),
    getText(SOURCES.frequency, true),
  ]);

  const foldedFive = (raw) => {
    const words = new Set();
    for (const line of raw.split(/\r?\n/)) {
      const word = normalize(line);
      if (isFive(word)) words.add(word);
    }
    return words;
  };

  const common = foldedFive(commonRaw);
  const sourceValid = foldedFive(validRaw);
  const badwords = foldedFive(badwordsRaw);
  const blocked = new Set(
    [...badwords, ...extraBlocked.map(normalize).filter(isFive)],
  );
  const soft = new Set(softBlocked.map(normalize).filter(isFive));

  const frequency = new Map();
  for (const line of frequencyRaw.split(/\r?\n/)) {
    if (!line) continue;
    const space = line.lastIndexOf(' ');
    if (space < 0) continue;
    const word = normalize(line.slice(0, space));
    const count = Number(line.slice(space + 1));
    if (!isFive(word) || !Number.isFinite(count)) continue;
    if (!frequency.has(word) || count > frequency.get(word)) frequency.set(word, count);
  }

  const valid = new Set([...sourceValid].filter((word) => !blocked.has(word)));
  if (valid.size < VALID_MIN || valid.size > VALID_MAX) {
    throw new Error(
      `Italian valid list is ${valid.size}; expected ${VALID_MIN}-${VALID_MAX}.`,
    );
  }

  const ranked = [...common]
    .filter((word) => valid.has(word))
    .filter((word) => !soft.has(word))
    .filter((word) => frequency.has(word))
    .sort((a, b) => (
      (frequency.get(b) ?? 0) - (frequency.get(a) ?? 0)
      || a.localeCompare(b)
    ));

  const answers = ranked.slice(0, ANSWER_TARGET);
  if (answers.length < ANSWER_TARGET) {
    throw new Error(
      `Only ${answers.length} Italian answers survived screening (need ${ANSWER_TARGET}).`,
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
      if ('aeiou'.includes(ch)) vowels++;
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
  console.log(`foldedCommon=${common.size} foldedValid=${sourceValid.size} badwords=${badwords.size} blocked=${blocked.size}`);
  console.log(`sample: ${answers.slice(0, 30).join(', ')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
