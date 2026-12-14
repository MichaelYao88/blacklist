/**
 * Build the Portuguese beta word pack.
 *
 * Source: fserb/pt-br — the pt-BR lexicon published by Fernando Serboncini.
 * Copyright 2021 Fernando Serboncini, MIT.
 * https://github.com/fserb/pt-br
 *
 * Files consumed:
 * - lexico              headwords, ranked for answers by icf
 * - conjugações         verb forms, accepted as guesses but never answers
 * - icf                 inverse corpus frequency (lower = more common)
 * - listas/negativas    profanity / negative blocklist
 *
 * The game folds accents, cedillas and other combining marks into plain a-z,
 * so every word is normalized with Unicode NFD and combining marks removed
 * before filtering. Dedupe happens after folding: one folded spelling per
 * entry, keeping the higher-ICF (more common) source form's ranking.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();
const outDir = path.join(root, 'src/data/pt');
const localFallbackDir = process.env.PT_SOURCE_DIR || '/tmp/pt-br-lexicon';

const SOURCES = {
  lexico: 'https://raw.githubusercontent.com/fserb/pt-br/master/lexico',
  conjugations: 'https://raw.githubusercontent.com/fserb/pt-br/master/conjuga%C3%A7%C3%B5es',
  icf: 'https://raw.githubusercontent.com/fserb/pt-br/master/icf',
  negative: 'https://raw.githubusercontent.com/fserb/pt-br/master/listas/negativas',
};

const ANSWER_TARGET = 1600;

async function getText(name, url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return await response.text();
  } catch (error) {
    const fallback = path.join(localFallbackDir, name);
    if (fs.existsSync(fallback)) {
      console.warn(`fetch failed for ${url}; using ${fallback}`);
      return fs.readFileSync(fallback, 'utf8');
    }
    throw error;
  }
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

// Proper nouns, demonyms, calendar words, foreign/loan words and profanity
// that survive the lexicon and negativas lists. Only folded five- and six-letter forms
// matter, but the list stays readable as plain words. Review additions here.
export const extraBlocked = `
  aaron abada abade abreu adail adamo adobe adolf aedes afegan aires alana
  alberto aleman alema alemao alexandre alfred alice alicia almeida alonso
  alpes alvaro amapa amelia amster andes andre angela angola angra anita
  antonio apolo arabe arabia argel argelia ariel armando aruba asia atena
  atlanta augusto aurora austral austria azerb bahia baixo bangu barao
  barcelona bauru belem belga belgica belgrado benito benjamin bermuda
  bernardo berta bertold bielor beta biblia bolivia bosnia boston brasao
  brasil brasilia bruno bruxelas buda budapeste buenos burgos cairo califa
  camboja camila camoes canada cantor capitale caracas carla carlos carmen
  carolina catarina ceara celso cesar chile china chines christo cidney
  cingapura circo clara claudia colombia congo constant corea costa croacia
  cristo cuba cuzco dacar dafne dalia dallas damasco daniel daniela dante
  dario davi david debora delia denis denise dinamarca diogo dionisio
  dolores domingo douglas dubai dublin eduardo egito elena elisa eliseu
  elvira emilia enrique equador erica erica erico eslova esloven espanha
  espanhol espanola estocolmo estonia etiopia eugenia europa eustaquio eva
  fabio fatima felipe ferdin felix fernando filipe filipinas finlandia
  florenca florida franca franca francisco franco franca gabriel galia
  galileu gales genebra genova george georgia germano gertrude gilberto
  giovana goias gordao graca graciliano grecia grego grega guatemala guido
  guilher guine gustavo haiti hamlet haroldo havana heitor helena helio
  henrique henry hindu hiroshi holanda honduras hong huda hugo hungria
  ibanez ibero igor ilhas india indiano indio indonesia inglaterra ingles
  iraque irlanda irmao isabel israel istambul italia italo ivan jaime
  jamaica james janaina japao japones jasmim javier jerico jerome jesus
  joana joana joao joaquim jorge josue judas judia judeu julia juliana
  julio junior jurandir justin kabul kansas karen karla katarina kiev
  kingston kuwait laura lavinia leandro leila leipzig lenin leonardo
  leonel leopold letao leticia liberia libano libia libio lima lisboa
  lituania liverpool londres lorenzo louis lourenco lucas lucia luciana
  lucio luigi luis luisa luke luiza luxemburgo macau macedonia madrid
  mafra malta malvinas manaus manchester manila manoel manuel marcos
  margarida maria mariana marina mario marrocos marta martim martinho
  mateus matias mauro mauricio maximiliano mexico miami miguel milao
  milena mirela monaco mongo mongolia monica montevide moraes moscou moura
  mozambique munique murilo nair nancy napoles nassau natalia nelson
  nicaragua nicolau niger nigeria nina noruega nuno oakland oceania
  octavio oleg olga olimpia olivia oman osaka oslo oswaldo otavio otelo
  oxford paquistao paraguai paris parma patricia paula paulo pedro peru
  piaui pires polonia portugal prado praga prussia quebec quirino rafael
  rainer ramiro raquel raul rebecca regina renata renato ricardo
  ricardo rita roberto rogerio roma romania romano romeu rosa rosario
  rubens rudolf rui russia russo russa salvador samuel sandra santiago
  sara sarah saudi sebastiao senegal sevilha shanghai silva silvia simao
  singapura siria sirio sofia somalia sousa stalin suecia sueco sueca
  suica suico suissa sudao sudao sultao suzana sydney tania tarso tebas
  teeran teixeira telavive tenesse teresa tiete timor tokyo tomas toronto
  troia tunez turco turca turquia ucrania uganda ulisses uruguai valeria
  vaticano veneza venezuela vera veronica vicente viena vietna viking
  vinicius virgilio vitoria vladimir volvo wagner washington wellington
  yuri zaire zambia zimbabue
  // Calendar words.
  abril agosto dezembro domingo fevereiro janeiro julho junho maio marco
  novembro outubro quarta quinta sabado segunda sexta terca
  // Additional proper nouns, brands and place names.
  amaro anais avare avila babel bento celio ceres chica chico copel cotia couto
  creta diana dunga edipo fraga garca gavea jeova leone luzia marte mouro
  dolly icaro irina natal nunes orixa oscar oxala quito reich romao santa siena souto tesla teres
  urano vanda vasco veiga vilar weber xango
  // Foreign / loan / brand words that are not good Portuguese answers.
  adobe axial bacon black blend blog blues blush botox break buggy cache
  catch chili clean close clown coach couch coupe cover crawl crush curry
  derby drink drive drops emoji error ethos ferry flash flush foyer front
  glace gnome green grill hacer hedge hertz hobby husky input jeans jumbo
  kanji karma kebab kraft laser later light linux lobby login logon lotus
  lycra macom match mixer modem modus mouse nacho novel nurse nylon paper
  parka penny pixel pizza plush prime quark queen quota radar rally ratio
  rebel reiki remix rifle round rouge rugby sache sedan shoyu sheik short
  show skate slack slide spray squid staff stand still strip sushi suede
  suite sutra swing tacos taxis telex timer toner totem train trial trips
  truco tutti tweed twist ultra video vinil viral voltar whisky xerox yacht
  yakis
  // Profanity that survives the published blocklist.
  babaca boceta boiol bosta branl cabra cacete caralh chupa cuzao foder
  fudido puta putas pinto piroca porra punhet sacan rola roles tesao
  viado xoxota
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
  const [lexicoRaw, conjugationsRaw, icfRaw, negativeRaw] = await Promise.all([
    getText('lexico', SOURCES.lexico),
    getText('conjugacoes', SOURCES.conjugations),
    getText('icf', SOURCES.icf),
    getText('negativas', SOURCES.negative),
  ]);

  const negative = new Set(
    negativeRaw.split(/\r?\n/).map(normalize).filter(isFive),
  );
  const blocked = new Set([
    ...negative,
    ...extraBlocked.map(normalize).filter(isFive),
  ]);

  // ICF score per folded word. The source is sorted by frequency, but the file
  // can contain duplicate folded spellings; keep the most common score.
  const icf = new Map();
  for (const line of icfRaw.split(/\r?\n/)) {
    if (!line) continue;
    const comma = line.lastIndexOf(',');
    if (comma < 0) continue;
    const word = normalize(line.slice(0, comma));
    const score = Number(line.slice(comma + 1));
    if (!isFive(word) || !Number.isFinite(score)) continue;
    if (!icf.has(word) || score < icf.get(word)) icf.set(word, score);
  }

  const lexico = new Set();
  const lexicoEntries = [];
  for (const raw of lexicoRaw.split(/\r?\n/)) {
    const word = normalize(raw);
    if (!isFive(word)) continue;
    lexicoEntries.push(word);
    lexico.add(word);
  }

  const conjugations = new Set();
  for (const raw of conjugationsRaw.split(/\r?\n/)) {
    const word = normalize(raw);
    if (isFive(word)) conjugations.add(word);
  }

  const valid = new Set([...lexico, ...conjugations]);
  for (const word of blocked) valid.delete(word);

  const ranked = [...lexico]
    .filter((word) => !blocked.has(word))
    .map((word) => ({ word, score: icf.get(word) ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.score - b.score || a.word.localeCompare(b.word));

  const answers = [];
  const seen = new Set();
  for (const entry of ranked) {
    if (seen.has(entry.word)) continue;
    seen.add(entry.word);
    answers.push(entry.word);
    if (answers.length >= ANSWER_TARGET) break;
  }

  if (answers.length < ANSWER_TARGET) {
    throw new Error(
      `Only ${answers.length} Portuguese answers survived screening (target ${ANSWER_TARGET}).`,
    );
  }

  const validWords = [...valid].sort();
  for (const answer of answers) {
    if (!valid.has(answer)) throw new Error(`Answer ${answer} missing from valid list`);
  }

  // Letter-frequency / duplicate-letter difficulty ranking for The Censor.
  const { frequency, total } = countByLetter(answers);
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
