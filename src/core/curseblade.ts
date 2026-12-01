import { distanceFromAnswer } from './parrot';
import { scoreGuess } from './score';
import type { TileTruth } from './types';

export interface CursebladeOptions {
  /** Words that can be the answer. */
  answers: readonly string[];
  /** Every accepted guess. */
  valid: ReadonlySet<string>;
  answer: string;
  /** Words that cannot be guessed, such as the blacklist. */
  excluded: ReadonlySet<string>;
  pick: (items: readonly string[]) => string;
  /** The first-ever play takes any unique clue instead of the farthest one. */
  firstEver?: boolean;
}

const CODE_BASE = 3;

function feedbackCode(answer: string, guess: string): number {
  const truth = scoreGuess(answer, guess);
  let code = 0;
  for (const tile of truth) {
    code = code * CODE_BASE + (tile === 'correct' ? 2 : tile === 'present' ? 1 : 0);
  }
  return code;
}

function countMatchingAnswers(
  guess: string,
  targetCode: number,
  answers: readonly string[],
): number {
  let matches = 0;
  for (const answer of answers) {
    if (feedbackCode(answer, guess) !== targetCode) continue;
    matches++;
    if (matches > 1) return matches;
  }
  return matches;
}

function uniqueClues(
  pool: Iterable<string>,
  answers: readonly string[],
  answer: string,
  excluded: ReadonlySet<string>,
): string[] {
  const found: string[] = [];
  for (const guess of pool) {
    if (guess === answer || excluded.has(guess)) continue;
    const targetCode = feedbackCode(answer, guess);
    if (countMatchingAnswers(guess, targetCode, answers) === 1) {
      found.push(guess);
    }
  }
  return found;
}

function farthest(
  candidates: readonly string[],
  answer: string,
  pick: (items: readonly string[]) => string,
): string | null {
  if (candidates.length === 0) return null;
  let bestShared = Number.POSITIVE_INFINITY;
  let bestGreens = Number.POSITIVE_INFINITY;
  let best: string[] = [];
  for (const word of candidates) {
    const { shared, greens } = distanceFromAnswer(word, answer);
    if (shared < bestShared || (shared === bestShared && greens < bestGreens)) {
      bestShared = shared;
      bestGreens = greens;
      best = [word];
    } else if (shared === bestShared && greens === bestGreens) {
      best.push(word);
    }
  }
  return best.length > 0 ? pick(best) : null;
}

function fallbackScore(answer: string, guess: string): number {
  const truth: TileTruth[] = scoreGuess(answer, guess);
  let score = 0;
  for (const tile of truth) {
    if (tile === 'correct') score += 3;
    else if (tile === 'present') score += 1;
  }
  return score;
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
 * Curseblade: prefer a guess whose own feedback leaves only the answer. Among
 * those, use the parrot's distance (fewest shared letters, then fewest greens).
 * The first-ever play skips that distance check and takes any unique clue. If
 * no answer word can do that, try the full accepted dictionary. If nothing can
 * produce a one-word clue, pick the lowest 3/1/0 score above one.
 */
export function chooseCursebladeWord(options: CursebladeOptions): string | null {
  const { answers, valid, answer, excluded, pick, firstEver = false } = options;

  const answerClues = uniqueClues(answers, answers, answer, excluded);
  if (answerClues.length > 0) {
    return firstEver ? pick(answerClues) : farthest(answerClues, answer, pick);
  }

  const validClues = uniqueClues(valid, answers, answer, excluded);
  if (validClues.length > 0) {
    return firstEver ? pick(validClues) : farthest(validClues, answer, pick);
  }

  return lowestAboveOne(valid, answer, excluded, pick);
}
