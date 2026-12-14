/**
 * Build the Spanish beta word pack.
 *
 * Sources:
 * - CREA frequency-ranked Spanish words via vermicida/palabros (MIT).
 * - Broad Spanish word list from words/an-array-of-spanish-words (MIT).
 * - Wordle Global's open Spanish 5-letter list (repository code is MIT).
 * - Spanish given names and surnames from olea/lemarios (public domain).
 *
 * The game currently folds accents and ñ into plain a-z, so every word is
 * normalized with Unicode NFD and combining marks removed before filtering.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const outDir = path.join(root, 'src/data/es');

const SOURCES = {
  frequency: 'https://raw.githubusercontent.com/vermicida/palabros/master/palabros/words.json',
  broad: 'https://raw.githubusercontent.com/words/an-array-of-spanish-words/master/index.json',
  wordle: 'https://raw.githubusercontent.com/Hugo0/wordle/main/webapp/data/languages/es/es_5words.txt',
  names: 'https://raw.githubusercontent.com/olea/lemarios/master/nombres-propios-es.txt',
  surnames: 'https://raw.githubusercontent.com/olea/lemarios/master/apellidos-es.txt',
};

async function getText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.text();
}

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

export const extraNames = `
  adrian alberto alejandro alicia alvaro ana andres angel anton antonio
  beatriz berta bruno carla carlos carmen celia cesar clara cristina daniel
  david diana diego dolores eduardo elena eva felipe fernando francisco fraga
  gloria guido henry hugo ines irene isabel ivan james javier joaquin jorge
  jose juan juana julia julio laura lourdes lucas lucia luis manuel maria
  marta mateo mauro mercedes miguel miriam montserrat nadal nacho nancy
  natalia oscar otero pablo paula paulo pedro pilar rafael raquel ricardo
  roberto rocio rosa ruben santiago sergio silva silvia simon sonia susana
  teresa tomas valeria victor
`.trim().split(/\s+/);

// Proper nouns, demonyms, calendar/foreign words and profanity that still
// survive the name lists. Answers should be plain, broadly useful Spanish.
export const extraBlocked = `
  abril agosto alemania andes apolo arabe argel aruba astur belga biblia
  bruce cabron celta checa chile china chino congo corea cristo cuzco
  diciembre enero espanol febrero filipinas films francia gales granada grand
  grecia ibiza indio irani islam japon jerez jesus joder judas judia judio
  junio latvia larra libia latin lunes marte mayo mejia mierda milan moros
  nazis nobel octubre osuna palma perra pendejo portugal puta putas rioja
  rusia rusos santa saudi septiemb serna silva siria soria suecia sueco suiza
  suizo times troya tunez turco vasca vasco venus zorra
`.trim().split(/\s+/);

async function main() {
  const [frequencyRaw, broadRaw, wordleRaw, namesRaw, surnamesRaw] = await Promise.all([
    getText(SOURCES.frequency),
    getText(SOURCES.broad),
    getText(SOURCES.wordle),
    getText(SOURCES.names),
    getText(SOURCES.surnames),
  ]);

  const frequencies = JSON.parse(frequencyRaw);
  const broad = JSON.parse(broadRaw);
  const wordle = wordleRaw.split(/\r?\n/).filter(Boolean);

  const valid = new Set();
  for (const word of broad) {
    const normalized = normalize(word);
    if (isFive(normalized)) valid.add(normalized);
  }
  for (const word of wordle) {
    const normalized = normalize(word);
    if (isFive(normalized)) valid.add(normalized);
  }
  for (const word of Object.keys(frequencies)) {
    const normalized = normalize(word);
    if (isFive(normalized)) valid.add(normalized);
  }

  const names = new Set();
  for (const text of [namesRaw, surnamesRaw]) {
    for (const word of text.split(/\r?\n/)) {
      const normalized = normalize(word);
      if (normalized) names.add(normalized);
    }
  }
  for (const word of [...extraNames, ...extraBlocked]) {
    const normalized = normalize(word);
    if (normalized) names.add(normalized);
  }

  const ranked = Object.entries(frequencies)
    .map(([word, count]) => ({ word: normalize(word), count: Number(count) }))
    .filter((entry) => isFive(entry.word))
    .filter((entry) => valid.has(entry.word))
    .filter((entry) => !names.has(entry.word))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));

  const answers = [];
  const seen = new Set();
  for (const entry of ranked) {
    if (seen.has(entry.word)) continue;
    seen.add(entry.word);
    answers.push(entry.word);
    if (answers.length >= 1000) break;
  }

  if (answers.length < 800) {
    throw new Error(`Only ${answers.length} Spanish answers survived curation.`);
  }

  // Letter-frequency / duplicate-letter difficulty ranking for The Censor.
  const frequency = Object.create(null);
  let total = 0;
  for (const word of answers) {
    for (const ch of word) {
      frequency[ch] = (frequency[ch] ?? 0) + 1;
      total++;
    }
  }
  const score = (word) => {
    let value = 0;
    const seenLetters = new Set();
    let duplicates = 0;
    let vowels = 0;
    for (const ch of word) {
      value += -Math.log((frequency[ch] ?? 1) / total);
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
  console.log(`sample: ${answers.slice(0, 30).join(', ')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
