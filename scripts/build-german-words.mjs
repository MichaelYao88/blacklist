/**
 * Build the German beta word pack.
 *
 * Sources:
 * - enz/german-wordlist (CC0 1.0), the Scrabble-like German inventory used by
 *   Tanglet. https://github.com/enz/german-wordlist
 *   Files: words, blacklist.
 * - FrequencyWords 2018 de_50k (Hermit Dave / OpenSubtitles), CC BY-SA 4.0.
 *   Used only to rank and lightly floor the derived German forms.
 *
 * Runtime folding keeps the shared A-Z alphabet:
 * - ä/ö/ü become a/o/u as one letter via NFD and mark stripping.
 * - ß becomes ss as two letters before the five-letter check.
 * Forms are deduplicated after folding, so schön/schon both become schon and
 * only one entry survives.
 *
 * The upstream blacklist is applied to the original source spelling before
 * folding. Applying it after folding would erase legitimate ß words such as
 * weiß, groß and bloß, because the list also contains the Swiss ss spellings
 * and the surname Weiss. Leftover names, brands, profanity and poor loanwords
 * are handled by the explicit lists below.
 *
 * valid = fold(words - blacklist) - hardBlocked, lightly floored at >8,000
 * answers = frequency-ranked subset of answers that survive softBlocked
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const outDir = path.join(root, 'src/data/de');
const localSourceDir = process.env.DE_SOURCE_DIR || '/tmp/de-dicts';
const localFrequencyDir = process.env.DE_FREQUENCY_DIR || '/tmp/freqwords';

const SOURCES = {
  words: {
    local: 'words',
    url: 'https://raw.githubusercontent.com/enz/german-wordlist/main/words',
  },
  blacklist: {
    local: 'blacklist',
    url: 'https://raw.githubusercontent.com/enz/german-wordlist/main/blacklist',
  },
  frequency: {
    local: 'de_50k.txt',
    url: 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/de/de_50k.txt',
  },
};

const ANSWER_TARGET = 1600;
const ANSWER_FALLBACK = 1200;
const VALID_SOFT_MAX = 8000;
const VALID_SOFT_MIN = 5500;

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

function startsLower(raw) {
  return /^[a-zäöüß]/.test(raw);
}

function startsUpper(raw) {
  return /^[A-ZÄÖÜ]/.test(raw);
}

async function getText(name, source, frequency = false) {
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

// Names, toponyms, brands, acronyms, strong profanity and slurs that survive
// the upstream blacklist. These are removed from both valid guesses and
// answers. Only folded five- and six-letter forms matter.
export const hardBlocked = `
  aaron adolf ahmet aiden aland amber andre anton apple arsch assen asser
  athen bambi bosch brent brock brite bulle burke canon casar chico costa
  daddy danen devon dildo dirne dixie donna durex ellen erika ethan faber
  fanta fickt ficke ficken fiona fotze freud furth galen gates grimm gucci
  hagen hakim haren heini helge henry hicks hindi homo homos hure huren
  idiot inder islam japse juden judin kacke kackt kalle karen kathi klaus
  koran kotze kotzt kreml laura lesbe lotte louis luder lukes macho maggi
  maren mausi maxie mekka merci merle milan milka minna moira molly mongo
  moria moser moses nazis neger nicki nikon nivea nokia nutte olymp orgie
  oscar pablo paddy patty penny penis pilar pisse pisst pluto polen polin
  porno prada pussy rambo raven reese riggs ringo ruben salem sanne satan
  saudi schlampe scheiss schwul serge sioux skype sodom soren stasi thorn
  titte titten titan tesla tibet tunte tussi tusse venus vespa vogue volvo
  wales weber wichse wichst woods xiang
  // Adjacent forms and compounds.
  fickst fickte gefick fickers fotzen huren hures kacken kotzen muschi
  pissen pisser schwule titten versaute
`.trim().split(/\s+/);

// Mild insults, English/loanwords, calendar words and weak answer candidates.
// These stay valid guesses but are never selected as answers.
export const softBlocked = `
  adieu agent alias alien allez alpha aloha amigo audio award babys bagel
  bacon balls banjo basta beach belle bingo biker bills blank bluse board
  bonus boots bossy brand bravo break buggy bunny butch caddy camps catch
  cello cents champ check chefs chick chili chips circus claim clans clean
  clown clubs coach codes comic count court cover crash crazy cream creek
  creme crews cross curry dally dance dandy dates deals decks derby diner
  disco dixie docks dolly donut drink drive eagle email essay event extra
  fable fancy farce fight filet films flair flash flirt flora flyer foods
  force foyer freak front funky funny gangs gates girls glamour ghost green
  grill guide hands happy heavy hello hobby homie honey house howdy image
  index infos jeans joker joint juice jumbo karma kebab kiosk label laser
  latte level light lions lobby lodge looks lords lover lunch mails major
  mambo mango march match mayor media memo memo metal metro mixer model
  money motto mouse movie mowen nacho nanny nerds noble opera order pager
  panda parks party pasta patch peaks pedal penny photo piano piece pilot
  pizza point poker porno power press prime promo punch pussy queen quick
  quote radar radio rally ranch range ready relax retro ringo robot rocks
  rodeo rouge royal rugby salsa samba sauce scans scout seals sense shake
  shirt shows sioux skate slick slides smart smoke snack songs sorry sound
  space speed spike spray squad staff stakes start state steak stick stock
  store story strip style suite super sushi swing tabs takes tango tanks
  taser taxes teams tempo tests texas thing tippy toast tonic touch tough
  tower track trade trail train trans trend trips truck trust truth turbo
  twist ultra union upper video villa viper vista vogue wagon watts weird
  whisky wings worth yacht yards yoga zones
  // Calendar words and common weak answers.
  april batik chino debat debue debut dogge dummy happy heute hotel handy potts
  quill sachs
  // Mild insults and crude words that are best kept out of answers.
  blode bose boser boses dodel doofe dumme fiese furzt geile geil idiot miese
  tussi tusse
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
  const [wordsRaw, blacklistRaw, frequencyRaw] = await Promise.all([
    getText('words', SOURCES.words),
    getText('blacklist', SOURCES.blacklist),
    getText('frequency', SOURCES.frequency, true),
  ]);

  const blacklist = new Set(
    blacklistRaw.split(/\r?\n/).map((line) => line.trim().toLowerCase()).filter(Boolean),
  );

  // Keep every non-blacklisted source spelling per folded form. Blacklist
  // matching happens before folding so weiß/groß/bloß are not erased by the
  // Swiss ss spellings in the upstream list.
  const formsByWord = new Map();
  for (const raw of wordsRaw.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (!trimmed || blacklist.has(trimmed.toLowerCase())) continue;
    const word = normalize(trimmed);
    if (!isFive(word)) continue;
    if (!formsByWord.has(word)) formsByWord.set(word, []);
    formsByWord.get(word).push(trimmed);
  }

  // Highest count per folded spelling, so ß/umlaut collisions keep the best
  // frequency rank. Also collect five-letter prefixes of longer frequency
  // tokens for the light floor below.
  const frequency = new Map();
  const familyPrefix = new Map();
  for (const line of frequencyRaw.split(/\r?\n/)) {
    if (!line) continue;
    const space = line.lastIndexOf(' ');
    if (space < 0) continue;
    const rawWord = line.slice(0, space);
    const word = normalize(rawWord);
    const count = Number(line.slice(space + 1));
    if (!word || !Number.isFinite(count)) continue;
    if (isFive(word)) {
      if (!frequency.has(word) || count > frequency.get(word)) frequency.set(word, count);
    }
    if (word.length >= 6 && word.length <= 9) {
      const prefix = word.slice(0, 5);
      if (isFive(prefix) && (!familyPrefix.has(prefix) || count > familyPrefix.get(prefix))) {
        familyPrefix.set(prefix, count);
      }
    }
  }

  const hard = new Set(hardBlocked.map(normalize).filter(isFive));
  const soft = new Set(softBlocked.map(normalize).filter(isFive));

  let valid = new Set();
  for (const [word, forms] of formsByWord) {
    if (hard.has(word)) continue;
    // Light frequency floor only when the raw folded-five set is over budget.
    // Noun-only source forms with no direct or same-prefix frequency evidence
    // are the noisy tail; keep every other form.
    if (formsByWord.size > VALID_SOFT_MAX) {
      const nounOnly = forms.some(startsUpper) && !forms.some(startsLower);
      if (nounOnly && !frequency.has(word) && !familyPrefix.has(word)) continue;
    }
    valid.add(word);
  }

  if (valid.size < VALID_SOFT_MIN) {
    throw new Error(
      `Only ${valid.size} German valid words survived screening (minimum ${VALID_SOFT_MIN}).`,
    );
  }

  const ranked = [...valid]
    .filter((word) => !soft.has(word))
    .filter((word) => frequency.has(word))
    .sort((a, b) => (
      (frequency.get(b) ?? 0) - (frequency.get(a) ?? 0)
      || a.localeCompare(b)
    ));

  const target = ranked.length >= ANSWER_TARGET ? ANSWER_TARGET : ANSWER_FALLBACK;
  const answers = ranked.slice(0, target);
  if (answers.length < ANSWER_FALLBACK) {
    throw new Error(
      `Only ${answers.length} German answers survived screening (minimum ${ANSWER_FALLBACK}).`,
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
  console.log(`foldedForms=${formsByWord.size} directFrequency=${frequency.size}`);
  console.log(`sample: ${answers.slice(0, 30).join(', ')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
