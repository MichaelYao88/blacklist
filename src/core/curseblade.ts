export interface CursebladeOptions {
  /** Words that can be the answer and can be guessed as clues. */
  answers: readonly string[];
  /** Every accepted guess. */
  valid: ReadonlySet<string>;
  answer: string;
  /** Words that cannot be guessed, such as the blacklist. */
  excluded: ReadonlySet<string>;
  pick: (items: readonly string[]) => string;
  /** Optional candidate order. Defaults to a cached deterministic shuffle. */
  order?: (items: Iterable<string>) => readonly string[];
}

const POWERS = [1, 3, 9, 27, 81, 243] as const;
/** Green = 2 points, yellow = 1 point. */
const ACCEPTABLE_SCORE = 2;
/** Relaxation thresholds after the preferred score. */
const RELAXED_SCORES = [3, 4] as const;
/** Bound the expensive uniqueness checks so a bad answer cannot stall a round. */
const MAX_CHECKS = 300;
const MAX_CHECKS_SIX = 3000;

const remaining = new Uint8Array(26);
const counts = new Uint8Array(26);
const orderCache = new WeakMap<object, readonly string[]>();

/** Stable shuffle so scans do not follow alphabetical clusters. */
function deterministicOrder(items: Iterable<string>): readonly string[] {
  const key = items as object;
  const cached = orderCache.get(key);
  if (cached) return cached;
  const list = Array.from(items);
  let seed = 0x9e3779b9;
  for (let i = list.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  orderCache.set(key, list);
  return list;
}

function hashAnswer(answer: string): number {
  let hash = 2166136261;
  for (let i = 0; i < answer.length; i++) {
    hash ^= answer.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Base-3 feedback code without allocating a TileTruth array. */
function feedbackCode(answer: string, guess: string): number {
  remaining.fill(0);
  let code = 0;
  const length = answer.length;
  for (let i = 0; i < length; i++) {
    const a = answer.charCodeAt(i) - 97;
    const g = guess.charCodeAt(i) - 97;
    if (a === g) {
      code += 2 * POWERS[i];
    } else {
      remaining[a]++;
    }
  }
  for (let i = 0; i < length; i++) {
    const a = answer.charCodeAt(i) - 97;
    const g = guess.charCodeAt(i) - 97;
    if (a === g) continue;
    if (remaining[g] > 0) {
      remaining[g]--;
      code += POWERS[i];
    }
  }
  return code;
}

/** How many letters the guess shares with the answer, and how many are green. */
function distanceInfo(answer: string, guess: string): { shared: number; greens: number } {
  counts.fill(0);
  const length = answer.length;
  for (let i = 0; i < length; i++) {
    counts[answer.charCodeAt(i) - 97]++;
  }
  let shared = 0;
  let greens = 0;
  for (let i = 0; i < length; i++) {
    const g = guess.charCodeAt(i) - 97;
    if (guess.charCodeAt(i) === answer.charCodeAt(i)) {
      greens++;
      shared++;
      counts[g]--;
    }
  }
  for (let i = 0; i < length; i++) {
    if (guess.charCodeAt(i) === answer.charCodeAt(i)) continue;
    const g = guess.charCodeAt(i) - 97;
    if (counts[g] > 0) {
      shared++;
      counts[g]--;
    }
  }
  return { shared, greens };
}

/** True when this guess's feedback leaves only one possible answer. */
function isUniqueClue(
  answer: string,
  guess: string,
  answers: readonly string[],
): boolean {
  const targetCode = feedbackCode(answer, guess);
  let matches = 0;
  for (const candidate of answers) {
    if (feedbackCode(candidate, guess) !== targetCode) continue;
    matches++;
    if (matches > 1) return false;
  }
  return true;
}

function findClue(
  pool: readonly string[],
  offset: number,
  answers: readonly string[],
  answer: string,
  excluded: ReadonlySet<string>,
  maxShared: number,
  maxScore: number,
  maxChecks: number,
): string | null {
  if (pool.length === 0) return null;
  let checks = 0;
  for (let index = 0; index < pool.length; index++) {
    const guess = pool[(offset + index) % pool.length];
    if (guess === answer || excluded.has(guess)) continue;
    const { shared, greens } = distanceInfo(answer, guess);
    if (shared > maxShared) continue;
    if (shared + greens > maxScore) continue;
    checks++;
    if (isUniqueClue(answer, guess, answers)) return guess;
    if (checks >= maxChecks) break;
  }
  return null;
}

function fallbackScore(answer: string, guess: string): number {
  const { shared, greens } = distanceInfo(answer, guess);
  return shared + greens;
}

function lowestAboveOne(
  pool: Iterable<string>,
  answer: string,
  excluded: ReadonlySet<string>,
  pick: (items: readonly string[]) => string,
): string | null {
  let bestAbove = Number.POSITIVE_INFINITY;
  let bestAny = Number.POSITIVE_INFINITY;
  let above: string[] = [];
  let any: string[] = [];
  for (const guess of pool) {
    if (guess === answer || excluded.has(guess)) continue;
    const score = fallbackScore(answer, guess);
    if (score < bestAny) {
      bestAny = score;
      any = [guess];
    } else if (score === bestAny) {
      any.push(guess);
    }
    if (score <= 1) continue;
    if (score < bestAbove) {
      bestAbove = score;
      above = [guess];
    } else if (score === bestAbove) {
      above.push(guess);
    }
  }
  const chosen = above.length > 0 ? above : any;
  return chosen.length > 0 ? pick(chosen) : null;
}

/**
 * Curseblade: find the first one-word clue that is far enough away, rather
 * than collecting every clue and picking the absolute farthest.
 *
 * A green is worth 2 points and a yellow is worth 1, so the first pass accepts
 * a unique clue worth 2 points or less. If none exists, it relaxes to 3 points,
 * then 4 points. Six-letter puzzles relax to 5 and 6 because their larger answer
 * pool makes a low-score unique clue rarer. If that also fails, it picks the
 * lowest 2/1/0-score word above one.
 */
export function chooseCursebladeWord(options: CursebladeOptions): string | null {
  const { answers, valid, answer, excluded, pick, order } = options;
  const orderPool = order ?? deterministicOrder;
  const answerPool = orderPool(answers);
  const validPool = orderPool(valid);
  const seed = hashAnswer(answer);
  const answerOffset = answerPool.length > 0 ? seed % answerPool.length : 0;
  const validOffset = validPool.length > 0 ? seed % validPool.length : 0;

  const thresholds = answer.length === 6
    ? [ACCEPTABLE_SCORE, ...RELAXED_SCORES, 5, 6]
    : [ACCEPTABLE_SCORE, ...RELAXED_SCORES];
  const maxChecks = answer.length === 6 ? MAX_CHECKS_SIX : MAX_CHECKS;
  for (const score of thresholds) {
    const clue = findClue(answerPool, answerOffset, answers, answer, excluded, score, score, maxChecks)
      ?? findClue(validPool, validOffset, answers, answer, excluded, score, score, maxChecks);
    if (clue) return clue;
  }
  return lowestAboveOne(validPool, answer, excluded, pick);
}
