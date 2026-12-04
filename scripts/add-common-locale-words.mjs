/**
 * Add conspicuous common-word omissions after a locale pack is regenerated.
 *
 * The generated packs come from frequency lists and dictionaries, then lose
 * words that collide with names, brands or loanwords. This pass restores a
 * short, curated list of clearly common words per language. It keeps the
 * existing answer count by dropping the lowest-ranked existing answers.
 *
 * Run after scripts/build-<language>-words.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const ADDITIONS = {
  es: {
    valid: [],
    answers: [
      'cosas', 'veces', 'manos', 'meses', 'armas', 'fotos', 'casas', 'datos',
      'ideas', 'ganas', 'luces', 'balas', 'caras',
    ],
  },
  pt: {
    valid: [
      'voces', 'outra', 'vezes', 'todas', 'estes', 'unica', 'baixo', 'meses',
      'vossa', 'pelos', 'essas', 'raios', 'tipos', 'morta', 'vidas', 'droga',
      'quais', 'nomes', 'fotos', 'cabra', 'novas', 'aulas', 'jogos', 'casos',
      'dedos', 'vivos', 'erros', 'balas', 'caras', 'malas', 'tiros', 'ambas',
      'danos', 'irmas', 'irmao', 'lados',
    ],
    answers: [
      'voces', 'outra', 'vezes', 'todas', 'estes', 'unica', 'baixo', 'meses',
      'vossa', 'pelos', 'essas', 'raios', 'tipos', 'morta', 'vidas', 'droga',
      'quais', 'nomes', 'fotos', 'cabra', 'novas', 'aulas', 'jogos', 'casos',
      'dedos', 'vivos', 'erros', 'balas', 'caras', 'malas', 'tiros', 'ambas',
      'danos', 'irmas', 'irmao', 'lados',
    ],
  },
  de: {
    valid: ['aller', 'nette', 'bulle', 'idiot'],
    answers: ['aller', 'nette', 'bulle'],
  },
  fr: {
    valid: [],
    answers: [
      'ligue', 'photo', 'trucs', 'sympa', 'tueur', 'gamin', 'gosse', 'foutu',
      'infos', 'tarte', 'frigo', 'mamie', 'metro', 'maths',
    ],
  },
  nl: {
    valid: [],
    answers: [
      'bloem', 'klein', 'zwart', 'witte', 'wilde', 'wapen', 'brand', 'prins',
      'bende', 'vogel', 'koers', 'lager', 'mamma', 'maart', 'jager', 'later',
      'blank', 'bingo', 'cobra', 'coupe', 'model', 'radio', 'video', 'films',
      'teams', 'madam', 'karma', 'frans', 'duits', 'deens', 'ierse', 'joods',
      'polen', 'schot', 'brits', 'griek',
    ],
  },
  it: {
    valid: [],
    answers: [
      'tempo', 'soldi', 'piano', 'vista', 'vengo', 'droga', 'hotel', 'caffe',
      'radio', 'finta', 'opera', 'magia', 'latte', 'gatto', 'terza', 'media',
      'pizza', 'fonte', 'virus', 'ovest', 'sport', 'robot', 'metro', 'vetro',
      'salsa', 'album', 'busta', 'villa', 'frigo', 'banco', 'sesto', 'suolo',
      'porco', 'pasta', 'mafia', 'perdo', 'fonti', 'marte', 'laser', 'poker',
    ],
  },
};

function read(lang, file) {
  return JSON.parse(fs.readFileSync(path.join(root, 'src/data', lang, file), 'utf8'));
}

function write(lang, file, value) {
  fs.writeFileSync(path.join(root, 'src/data', lang, file), JSON.stringify(value));
}

function hardAnswers(answers) {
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

for (const [lang, additions] of Object.entries(ADDITIONS)) {
  const valid = new Set(read(lang, 'valid.json'));
  const answers = read(lang, 'answers.json');
  for (const word of additions.valid) valid.add(word);
  for (const word of additions.answers) {
    if (!valid.has(word)) throw new Error(`${lang}: answer ${word} is not valid`);
  }
  const mergedAnswers = [...new Set([...additions.answers, ...answers])].slice(0, answers.length);
  write(lang, 'valid.json', [...valid].sort());
  write(lang, 'answers.json', mergedAnswers);
  write(lang, 'hard.json', hardAnswers(mergedAnswers));
  console.log(`${lang}: answers=${mergedAnswers.length} valid=${valid.size}`);
}
