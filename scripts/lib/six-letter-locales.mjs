/**
 * Shared expansion of non-English six-letter accepted guesses.
 *
 * The frequency slice produced by scripts/build-six-letter-words.mjs misses
 * ordinary inflections that the broad five-letter dictionaries contain. This
 * module reads those dictionaries, folds them exactly like the runtime
 * normalizeWord, screens only the words that would be added, and unions them
 * with the existing valid6 list. Existing accepted guesses are never removed.
 *
 * Sources are pinned to specific commits so a clean checkout fetches the same
 * data even when the cache is missing.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { isSix, normalize, screenedWords } from './six-letter-screening.mjs';
import { extraNames as esExtraNames, extraBlocked as esExtraBlocked } from '../build-spanish-words.mjs';
import { extraBlocked as ptExtraBlocked } from '../build-portuguese-words.mjs';
import { hardBlocked as nlHardBlocked, allowCommon as nlAllowCommon } from '../build-dutch-words.mjs';
import { hardBlocked as deHardBlocked } from '../build-german-words.mjs';
import {
  ALLOWED_SUBDICTIONARIES,
  PROPER_TAGS,
  hardBlocked as frHardBlocked,
} from '../build-french-words.mjs';
import { extraBlocked as itExtraBlocked } from '../build-italian-words.mjs';

const root = process.cwd();
const wordListDir = path.join(root, '.cache', 'wordlists');
const grammalecteDir = path.join(root, '.cache', 'grammalecte');

const ES_SHA = '612349c44d0a9127fb317f7d56d078eda7ae6e65';
const PT_SHA = '93ba2a6f3b2f85262fba72df09d448c6bb2fa50a';
const NL_SHA = 'b250510dda431785f962019167d1415198ff3905';
const DE_SHA = '1071d87d9535b57b80ec076c699f2578a28ee9dc';
const IT_SHA = '2951524b6d5b67986f542937cef16a54af63ff84';
const NAMES_SHA = '468ae50d63f1d1ecb417d1b119748df9191431e7';

export const NAMES_URL = `https://raw.githubusercontent.com/dominictarr/random-name/${NAMES_SHA}/names.txt`;
const FR_LEXIQUE_URL = 'https://www.grammalecte.net/dic/lexique-grammalecte-fr-v7.7.zip';
const FR_LEXIQUE_FILE = 'lexique-grammalecte-fr-v7.7.txt';

export const LOCALE_SOURCES = {
  es: {
    json: [{
      url: `https://raw.githubusercontent.com/words/an-array-of-spanish-words/${ES_SHA}/index.json`,
      file: 'es-words.json',
    }],
  },
  pt: {
    lines: [
      { url: `https://raw.githubusercontent.com/fserb/pt-br/${PT_SHA}/lexico`, file: 'pt-lexico.txt' },
      { url: `https://raw.githubusercontent.com/fserb/pt-br/${PT_SHA}/conjuga%C3%A7%C3%B5es`, file: 'pt-conj.txt' },
    ],
  },
  nl: {
    approved: {
      url: `https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/${NL_SHA}/elements/basiswoorden-gekeurd.txt`,
      file: 'nl-approved.txt',
    },
    flexions: {
      url: `https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/${NL_SHA}/elements/flexies-ongekeurd.txt`,
      file: 'nl-flex.txt',
    },
    unapproved: {
      url: `https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/${NL_SHA}/elements/basiswoorden-ongekeurd.txt`,
      file: 'nl-unapproved.txt',
    },
  },
  de: {
    words: {
      url: `https://raw.githubusercontent.com/enz/german-wordlist/${DE_SHA}/words`,
      file: 'de-words.txt',
    },
    blacklist: {
      url: `https://raw.githubusercontent.com/enz/german-wordlist/${DE_SHA}/blacklist`,
      file: 'de-blacklist.txt',
    },
  },
  fr: {},
  it: {
    valid: {
      url: `https://raw.githubusercontent.com/napolux/paroleitaliane/${IT_SHA}/paroleitaliane/280000_parole_italiane.txt`,
      file: 'it-valid.txt',
    },
    badwords: {
      url: `https://raw.githubusercontent.com/napolux/paroleitaliane/${IT_SHA}/paroleitaliane/lista_badwords.txt`,
      file: 'it-badwords.txt',
    },
  },
};

/**
 * Six-letter slurs and strong profanity that survive the upstream lists in at
 * least one language. Added words are screened against all of these; ordinary
 * dictionary words that merely resemble them are left alone.
 */
export const LOCALE_OFFENSIVE = {
  es: `
    cabron cabrona cabronas cabrones cagaba cagada cagado cagais cagara
    cagare cagase cagona caguen cagulo chinga chingar chingas chingue chingo
    cojones cojone culada culead culean culear culeas culeen culees culera
    culero culeros culias culios culona culote enculo follad follan follar
    follas folle follen folles
    follon gilipollas hijo jodais jodeis joder jodera jodere jodete jodian
    jodias jodida jodido jodidos jodion jodona marica maricones maricon marico
    mierda mierdas panocha pendeja pendejo pendejos perras perros pinche pito
    pollas puneta punete putead putean putear puteas puteen putees putero
    putita putitas verga vergas zorras zorron zorrea zorree zorreo
    sudaca mayate mongos mongas chocha chucha mamona marice encula boluda
  `,
  pt: `
    arromb bicha bichas boceta bocetas bocete cacete cacetes cagais cagara
    cagava cagona caguem cagues cagulo caralho caralhos chupar chupeta
    cuzao cuzaos filhadaputa foder fodeu fodida fodido fodidos fudido
    fudidos merda merdas peidai peidam peidas peidei peidem peides peidou
    piroca pirocas porra porral porrao porrio punheta punhetas putaria
    putas putaua putedo putega putear putona putonas sacana sacanas
    siririca tesao viado viados xoxota xoxotas
    marica chocha chucha mamona
  `,
  nl: `
    anusje debiel debielen eikels fucken gekut geneuk hoerde hoeren hoerig
    homos kankeren kankers kanker klootjes kloten kutten lesbisch lesbus
    neuken neuker neukte naziet penisje pijpen pissed pissen pisser pornos
    reetje sletig sletten stront tyfus verkracht wijven zuigen
    moffin lulden pisbak pispot
  `,
  de: `
    arschloch arschs arscht ficket ficken ficker fickst fickte fotzel fotzen
    fotzet fotzte gefickt hurend hurens huren hurensohn hurest judele judeln
    judelt kacker kacket kacken kackst kackte kanake kotzer kotzet kotzen
    mongos muschi negers nutten penis pissen pisser pisses pisset pisste
    pornos schwuchtel scheiss scheisse scheißt spasti titten verfickt wichser
    wichsen
    nigers polack
  `,
  fr: `
    baisai baisas baisat baisee baiser baisent baisers bander bandes branle
    branler branles chier chiera chieur chieuse connard connards couille
    couilles encule encules enculer foutre foutus gouine merdai merdas merdat
    merdes merdez nazies nichon nique niquai niquas niquat niquer niques
    niquez pedale pedales porno pornos putes putain salaud salopa salope
    salopes salops sodomie suceur suceuse tarlou tarlouze trouduq vagins
    bicots
  `,
  it: `
    affanculo bagascia baldracca cagare cagata cagate cazzi cazzo chiavare
    chiava chiavi coglione coglioni culatton fottuta fottuto frocia frocio
    froci incula inculare inculi inculo merdai mignotta mignotte pompino
    pompini pornos puttana puttane ricchione sborra scopare scopata scopate
    stupro troia troiai troie vaffanculo zoccola
  `,
};

const split = (text) => text.trim().split(/\s+/).filter(Boolean);
const wordsOf = (list) => (Array.isArray(list) ? list : split(list));
const normalizeAll = (list) => wordsOf(list).map(normalize);

async function readCached(url, local) {
  if (fs.existsSync(local)) return fs.readFileSync(local, 'utf8');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const text = await response.text();
  fs.mkdirSync(path.dirname(local), { recursive: true });
  fs.writeFileSync(local, text);
  return text;
}

async function readLexique() {
  const local = path.join(grammalecteDir, FR_LEXIQUE_FILE);
  if (fs.existsSync(local)) return fs.readFileSync(local, 'utf8');

  const zipPath = path.join(os.tmpdir(), 'lexique-grammalecte-fr-v7.7.zip');
  const response = await fetch(FR_LEXIQUE_URL);
  if (!response.ok) throw new Error(`${FR_LEXIQUE_URL}: ${response.status}`);
  fs.writeFileSync(zipPath, Buffer.from(await response.arrayBuffer()));
  const text = execFileSync('unzip', ['-p', zipPath, FR_LEXIQUE_FILE], {
    maxBuffer: 128 * 1024 * 1024,
  }).toString('utf8');
  fs.mkdirSync(grammalecteDir, { recursive: true });
  fs.writeFileSync(local, text);
  return text;
}

/** Fold a list of source lines/entries into the six-letter forms we track. */
function foldedSix(entries) {
  const words = new Set();
  for (const raw of entries) {
    const word = normalize(String(raw));
    if (isSix(word)) words.add(word);
  }
  return words;
}

async function readSpanish() {
  const source = LOCALE_SOURCES.es.json[0];
  const text = await readCached(source.url, path.join(wordListDir, source.file));
  return foldedSix(JSON.parse(text));
}

async function readPortuguese() {
  const words = new Set();
  for (const source of LOCALE_SOURCES.pt.lines) {
    const text = await readCached(source.url, path.join(wordListDir, source.file));
    for (const word of foldedSix(text.split(/\r?\n/))) words.add(word);
  }
  return words;
}

async function readDutch() {
  const read = async (source) => foldedSix(
    (await readCached(source.url, path.join(wordListDir, source.file))).split(/\r?\n/),
  );
  const approved = await read(LOCALE_SOURCES.nl.approved);
  const flexions = await read(LOCALE_SOURCES.nl.flexions);
  const unapproved = await read(LOCALE_SOURCES.nl.unapproved);

  // Match the five-letter rule: remove unapproved forms only when they are not
  // also present in the approved or flexion lists.
  const valid = new Set([...approved, ...flexions]);
  for (const word of unapproved) {
    if (!approved.has(word) && !flexions.has(word)) valid.delete(word);
  }
  return valid;
}

async function readGerman() {
  const wordsSource = LOCALE_SOURCES.de.words;
  const blacklistSource = LOCALE_SOURCES.de.blacklist;
  const wordsText = await readCached(wordsSource.url, path.join(wordListDir, wordsSource.file));
  const blacklistText = await readCached(
    blacklistSource.url,
    path.join(wordListDir, blacklistSource.file),
  );
  const blacklist = new Set(
    blacklistText.split(/\r?\n/).map((line) => line.trim().toLowerCase()).filter(Boolean),
  );

  const words = new Set();
  for (const raw of wordsText.split(/\r?\n/)) {
    const trimmed = raw.trim();
    // The upstream blacklist is applied to the original spelling, before
    // folding, so ß words are not erased by Swiss ss spellings.
    if (!trimmed || blacklist.has(trimmed.toLowerCase())) continue;
    const word = normalize(trimmed);
    if (isSix(word)) words.add(word);
  }
  return words;
}

async function readFrench() {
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

  const forms = new Map();
  for (const line of lines.slice(headerIndex + 1)) {
    if (!line) continue;
    const fields = line.split('\t');
    if (fields.length <= subDictionaryColumn) continue;

    const source = fields[flexionColumn];
    const tags = fields[tagsColumn].split(/\s+/);
    if (tags.some((tag) => PROPER_TAGS.has(tag))) continue;
    if (fields[notesColumn].includes('péj')) continue;

    const subDictionaries = fields[subDictionaryColumn].split('/');
    if (subDictionaries.some((entry) => !ALLOWED_SUBDICTIONARIES.has(entry))) continue;

    const word = normalize(source);
    if (!isSix(word)) continue;
    const entry = forms.get(word) ?? { lowercase: false };
    if (/^[a-zà-öø-ÿœæ]/i.test(source) && source === source.toLowerCase()) {
      entry.lowercase = true;
    }
    forms.set(word, entry);
  }

  return new Set([...forms].filter(([, entry]) => entry.lowercase).map(([word]) => word));
}

async function readItalian() {
  const source = LOCALE_SOURCES.it.valid;
  const text = await readCached(source.url, path.join(wordListDir, source.file));
  return foldedSix(text.split(/\r?\n/));
}

/** Read the broad six-letter dictionary for a locale, folded to a-z. */
export async function readLocaleSixSource(language) {
  switch (language) {
    case 'es': return readSpanish();
    case 'pt': return readPortuguese();
    case 'nl': return readDutch();
    case 'de': return readGerman();
    case 'fr': return readFrench();
    case 'it': return readItalian();
    default: throw new Error(`Unsupported six-letter locale: ${language}`);
  }
}

/** Read the MIT random-name list, cached under .cache/wordlists/names.txt. */
export async function readRandomNames() {
  const text = await readCached(NAMES_URL, path.join(wordListDir, 'names.txt'));
  return new Set(
    text.split(/\r?\n/).map(normalize).filter(isSix),
  );
}

/** Folded six-letter words blocked by a language's existing build lists. */
export async function localeBlockedWords(language) {
  const add = (set, list) => {
    for (const word of normalizeAll(list)) if (isSix(word)) set.add(word);
  };
  const blocked = new Set();

  switch (language) {
    case 'es':
      add(blocked, esExtraNames);
      add(blocked, esExtraBlocked);
      break;
    case 'pt': {
      const source = await readCached(
        `https://raw.githubusercontent.com/fserb/pt-br/${PT_SHA}/listas/negativas`,
        path.join(wordListDir, 'pt-negativas.txt'),
      );
      for (const line of source.split(/\r?\n/)) {
        const word = normalize(line);
        if (isSix(word)) blocked.add(word);
      }
      add(blocked, ptExtraBlocked);
      break;
    }
    case 'nl': {
      const allowed = new Set(normalizeAll(nlAllowCommon));
      for (const word of normalizeAll(nlHardBlocked)) {
        if (isSix(word) && !allowed.has(word)) blocked.add(word);
      }
      break;
    }
    case 'de':
      add(blocked, deHardBlocked);
      break;
    case 'fr':
      add(blocked, frHardBlocked);
      break;
    case 'it': {
      const source = LOCALE_SOURCES.it.badwords;
      const text = await readCached(source.url, path.join(wordListDir, source.file));
      for (const line of text.split(/\r?\n/)) {
        const word = normalize(line);
        if (isSix(word)) blocked.add(word);
      }
      add(blocked, itExtraBlocked);
      break;
    }
    default:
      throw new Error(`Unsupported six-letter locale: ${language}`);
  }

  add(blocked, LOCALE_OFFENSIVE[language] ?? '');
  return blocked;
}

/**
 * Union the current valid list with the screened six-letter dictionary forms.
 * Existing entries are always kept; screening only filters added words.
 */
export function applyLocaleExpansion(currentValid, source, names, blocked, extraBlocked = new Set()) {
  const existing = new Set(currentValid);
  const words = new Set(existing);
  const globalBlocked = screenedWords();
  const added = [];
  const screened = [];
  for (const word of source) {
    if (existing.has(word)) continue;
    // Mirror the six-letter builder's name rule: a name is only rejected when
    // the language dictionary does not also contain it as a word.
    const isName = names.has(word) && !source.has(word);
    if (isName || blocked.has(word) || extraBlocked.has(word) || globalBlocked.has(word)) {
      screened.push(word);
      continue;
    }
    added.push(word);
    words.add(word);
  }
  return {
    words: [...words].sort(),
    added: added.sort(),
    screened: screened.sort(),
  };
}

/** Convenience wrapper used by the standalone expansion script. */
export async function expandLocaleValid(language, currentValid) {
  const [source, names, blocked] = await Promise.all([
    readLocaleSixSource(language),
    readRandomNames(),
    localeBlockedWords(language),
  ]);
  const result = applyLocaleExpansion(currentValid, source, names, blocked);
  return {
    ...result,
    sourceCount: source.size,
  };
}
