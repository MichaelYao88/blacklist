export type AutoguessCut = 'none' | 'last' | 'first' | 'pad';

export interface FittedAutoguess {
  row: string;
  sourceWord: string;
  blanks: number[];
  cut: AutoguessCut;
}

export function normalizeWord(raw: string): string {
  return raw
    // Ligatures that do not decompose under NFD must expand before the
    // five-letter length check so later FR/IT/DE packs use the same fold.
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

export function fitAutoguess(
  source: string,
  wordLength: number,
  isValid: (word: string) => boolean,
): FittedAutoguess {
  const sourceWord = normalizeWord(source);
  if (sourceWord.length === wordLength) {
    return { row: sourceWord, sourceWord, blanks: [], cut: 'none' };
  }
  if (sourceWord.length < wordLength) {
    const pad = wordLength - sourceWord.length;
    const blanks = Array.from({ length: pad }, (_, index) => index);
    return {
      row: `${' '.repeat(pad)}${sourceWord}`,
      sourceWord,
      blanks,
      cut: 'pad',
    };
  }
  const lastCut = sourceWord.slice(0, wordLength);
  const firstCut = sourceWord.slice(sourceWord.length - wordLength);
  if (!isValid(lastCut) && isValid(firstCut)) {
    return { row: firstCut, sourceWord, blanks: [], cut: 'first' };
  }
  return { row: lastCut, sourceWord, blanks: [], cut: 'last' };
}
