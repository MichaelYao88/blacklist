/**
 * Build the Dutch beta word pack.
 *
 * Sources:
 * - OpenTaal Dutch word list 2.20.23 (2023-03-10), BSD-3-Clause / CC BY 3.0.
 *   https://github.com/OpenTaal/opentaal-wordlist
 *   Files: basiswoorden-gekeurd.txt, flexies-ongekeurd.txt,
 *   basiswoorden-ongekeurd.txt.
 * - FrequencyWords 2018 nl_50k (Hermit Dave / OpenSubtitles), CC BY-SA 4.0.
 *   Used only to rank OpenTaal-approved forms.
 *
 * Runtime folding expands the IJ ligature and ß/œ/æ before the five-letter
 * check, then strips combining marks. The script uses the same fold so stored
 * lists, typed guesses and answer selection all agree.
 *
 * valid = fold(gekeurd ∪ flexies) − fold(ongekeurd) − extraBlocked
 * answers = frequency-ranked subset of valid, preferring lemmas on ties
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const outDir = path.join(root, 'src/data/nl');
const localSourceDir = process.env.NL_SOURCE_DIR || '/tmp/opentaal';
const localFrequencyDir = process.env.NL_FREQUENCY_DIR || '/tmp/freqwords';

const OPEN_TAAL = 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/master';
const SOURCES = {
  approved: {
    local: 'basiswoorden-gekeurd.txt',
    url: `${OPEN_TAAL}/elements/basiswoorden-gekeurd.txt`,
  },
  flexions: {
    local: 'flexies-ongekeurd.txt',
    url: `${OPEN_TAAL}/elements/flexies-ongekeurd.txt`,
  },
  unapproved: {
    local: 'basiswoorden-ongekeurd.txt',
    url: `${OPEN_TAAL}/elements/basiswoorden-ongekeurd.txt`,
  },
  frequency: {
    local: 'nl_50k.txt',
    url: 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/nl/nl_50k.txt',
  },
};

const ANSWER_TARGET = 1600;
const ANSWER_FALLBACK = 1200;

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

// Profanity, names, places, brands, calendar words and poor loanwords that
// survive the approved OpenTaal lists. Review additions here as playtesting
// turns up more. Only folded five- and six-letter forms matter.
export const hardBlocked = `
  aaron adams adolf adore alice alien allah amigo amstel andes anita anouk
  apolo apollo arabe argus ariel aruba asten atena augusta austen austin
  ayaan babel baker barca barts bende bingo bitch blank bodys bolly bongo
  bosch boston botox bouwe brand briggs brits brooke bruce bunny burger
  caddy cadiz cairo calif camus carla carlo chile chino chris cindy clara
  clark clint cobra cohen colin congo cooks corby coupe crown curac daisy
  dandy danny david davis deens diana diana dicks dixie dolly dover drake
  dubai dukes dylan ebola edgar edith egypt elena elias ellen elvis emily
  emma erica erik evans faber falk fame farao fargo farsi february felipe
  fergus fermi films finch finn fiona fisher flair ford frans frau freud
  frida gaby gades gales gaza george ghana gibbs giles gina gogh gomez
  goths graham grant greek green gregor griek grima gucci hagen haiti hamas
  hanks hans harry harvey hayes hazel heinz helen hendrix henry hertz hindu
  hogan holly honda house houston hugo hunte ibiza ikram ilona imran india
  indra ines iran irak iraans iraans ierse isaac islam israel istanbul
  ivan jacks jacob jager james jansen japan japans jason jesse jesus joden
  joods johan johns jonas jones jordan joris jumbo kabul kader kane kansas
  kanye karen karma kate kazakh kelly kenya kevin kings kinky klaas klein
  koers kongo koran korea kramer krist lager lars lasse latte laura leeds
  lena lennon leone lexus libie libya lincoln linda lisbon liver liszt
  london lords lotto louis lucas lucy ludwig luigi luis luke lupus lyons
  maart macau madam madrid maggie mails majid malta mamma manila mans mark
  marley mars marta martha marx mary matth matt max maya mekka memphis
  merci meryl mexico miami michel miles miller milton mitch mixed moby
  model money monroe mons moscow moses munch munich murat nancy napels
  nato neger nicks niger nigga nike nikon nina nissan nobel nokia norma
  norris obama odessa oman orson osaka oscar oslo oosters oranje orwell
  ottawa owens oxford paola paris parker parma patel patsy pauls pavel
  paypal pearl peggy penne perez perry peru peter petra phillip pierre
  pinda pisa pitts polen polen polen porta porto prada praag praha presley
  prins putin qatar queens rabin rachel radio rambo rangers reagan renault
  reno rio rijn rita robert robin rock roger roland rolfs roma roman rome
  ronald roosevelt roxan roy rusland rusland russof russia ryan ryans saar
  saddam salam salem salman sammy samuel sanders santa sarah sascha saudi
  saxon scans schot seoul sevilla sharon shiva sjeik sint siti smith songs
  sophie soviet spain spears stalin steve stone stuart suez sultan susan
  sydney syrie syria tapes tarek taser taylor teams tesla thatcher thais
  theta thomas tibet timor titan tokyo tomas tonga toronto trace trans
  troy truman tsjaad tunis turks turkije tyler uzbek venetie venus versa
  victor video vinci virgin vlaams vogel volvo wales walters wapen warren
  washington watson watts wayne weber welch wells welsh wenen wilde willis
  wills wilson wim witte wond xavier yanks yemen york youss zaire zambia
  zwart zweden zweeds satan duits orgie
  // Strong profanity, slurs and sexual terms.
  anaal anale bitch cabron dick dildo eikel fuck geil geile hoer hoere
  homo kank kanker klere kloot klote kut kutje lesbo lul mofo mong neuk
  neukt nigga penis piemel pijpt porno porn slet sletten stront tering
  tetten tieten tyfus verkracht wijf
`.trim().split(/\s+/);

export const softBlocked = `
  // Calendar words and English/loan/brand words that are poor Dutch answers.
  // These stay valid guesses but are never chosen as answers.
  april kerst maart pasen
  album apps audio badge banjo base bases blogs board boost boxen break
  catch caddy cakes check chill clean close clown clubs coach cover crash
  crazy crews cross curry dance dandy deals deuce dildo disco drain drive
  drone drums dummy event fame field files flash flats flyer foyer frame
  freak front funky games gamen gever globe green grill grind hands happy
  heavy helix hints hobby holes house image index input items jeans joint
  joker jumbo karma kebab kiosk kinky label laser later latex level linux
  lobby login losse lover mails major match media mixer model money motto
  moves nylon paper party patch piano pilot pitch pizza poker power prime
  print quote radar radio rally ranch racer rebel reset retro rifle robot
  rouge rugby salsa salon score scout sedan shift shock short shows sites
  skate slick slide smart smash snack songs sound speed spray squid stage
  stalk stand steak stick stock stuff style suite sushi swing tabs tank
  tanks tapes taser teams tennis timer toast toast token touch trace track
  train trans trend truck trust turbo tweet twist ultra units upper video
  vinyl virus volt washi whisky wings yoga zones
`.trim().split(/\s+/);

// Common Dutch words that also appear as capitalised names, places, brands or
// loanwords in the blocklists above. These should stay valid and be eligible
// as answers; the game is a Dutch word game first.
export const allowCommon = `
  blank bende bingo brand brits cobra coupe deens duits films frans
  griek ierse jager joods karma klein koers lager later maart madam mamma
  model polen prins radio schot teams video vogel wapen wilde witte zwart
`.trim().split(/\s+/);

const allowed = new Set(allowCommon.map(normalize).filter(isFive));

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
  const [approvedRaw, flexionsRaw, unapprovedRaw, frequencyRaw] = await Promise.all([
    getText('approved', SOURCES.approved),
    getText('flexions', SOURCES.flexions),
    getText('unapproved', SOURCES.unapproved),
    getText('frequency', SOURCES.frequency, true),
  ]);

  const approved = new Set();
  for (const raw of approvedRaw.split(/\r?\n/)) {
    const word = normalize(raw);
    if (isFive(word)) approved.add(word);
  }

  const flexions = new Set();
  for (const raw of flexionsRaw.split(/\r?\n/)) {
    const word = normalize(raw);
    if (isFive(word)) flexions.add(word);
  }

  const unapproved = new Set();
  for (const raw of unapprovedRaw.split(/\r?\n/)) {
    const word = normalize(raw);
    if (isFive(word)) unapproved.add(word);
  }

  // OpenTaal also lists capitalised names in the unapproved file. Folding
  // them can collide with approved common words (Bloem -> bloem, Mooi -> mooi),
  // so only remove unapproved forms that are not approved in their own right.
  const unapprovedOnly = [...unapproved].filter(
    (word) => !approved.has(word) && !flexions.has(word),
  );
  const validBlocked = new Set([
    ...unapprovedOnly,
    ...hardBlocked.map(normalize).filter(isFive).filter((word) => !allowed.has(word)),
  ]);
  const answerBlocked = new Set([
    ...validBlocked,
    ...softBlocked.map(normalize).filter(isFive).filter((word) => !allowed.has(word)),
  ]);

  const valid = new Set();
  for (const word of approved) valid.add(word);
  for (const word of flexions) valid.add(word);
  for (const word of validBlocked) valid.delete(word);

  // Highest count per folded spelling, so accent collisions keep the best rank.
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

  const ranked = [...valid]
    .filter((word) => !answerBlocked.has(word))
    .filter((word) => frequency.has(word))
    .sort((a, b) => (
      (frequency.get(b) ?? 0) - (frequency.get(a) ?? 0)
      || (approved.has(b) ? 1 : 0) - (approved.has(a) ? 1 : 0)
      || a.localeCompare(b)
    ));

  const target = ranked.length >= ANSWER_TARGET ? ANSWER_TARGET : ANSWER_FALLBACK;
  const answers = ranked.slice(0, target);
  if (answers.length < ANSWER_FALLBACK) {
    throw new Error(
      `Only ${answers.length} Dutch answers survived screening (minimum ${ANSWER_FALLBACK}).`,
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
  const hard = answers
    .map((word) => ({ word, score: score(word) }))
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word))
    .slice(0, 300)
    .map((entry) => entry.word);

  const validWords = [...valid].sort();

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'answers.json'), JSON.stringify(answers));
  fs.writeFileSync(path.join(outDir, 'valid.json'), JSON.stringify(validWords));
  fs.writeFileSync(path.join(outDir, 'hard.json'), JSON.stringify(hard));
  fs.writeFileSync(path.join(outDir, 'nonnative.json'), JSON.stringify([]));
  fs.writeFileSync(path.join(outDir, 'simple-excluded.json'), JSON.stringify([]));

  console.log(`answers=${answers.length} valid=${validWords.length} hard=${hard.length}`);
  console.log(`common(1000)=${answers.slice(0, 1000).length}`);
  console.log(`sample: ${answers.slice(0, 30).join(', ')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
