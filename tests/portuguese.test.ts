import { describe, expect, it } from 'vitest';
import {
  CONTENT,
  CONTENT_ES,
  CONTENT_PT,
  PORTUGUESE_COMMON_ANSWERS,
} from '../src/content';
import { game, gameEs, gamePt } from '../src/game';
import { normalizeWord } from '../src/core/engine';
import { reasonText } from '../src/ui/format';

describe('Portuguese beta word pack', () => {
  it('keeps a curated, normalized 1,600-word answer list', () => {
    expect(CONTENT_PT.answers).toHaveLength(1600);
    expect(new Set(CONTENT_PT.answers).size).toBe(CONTENT_PT.answers.length);
    for (const word of CONTENT_PT.answers) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
      expect(CONTENT_PT.valid.has(word), word).toBe(true);
    }
    for (const word of ['voces', 'outra', 'vezes', 'irmao', 'jogos', 'fotos', 'aulas']) {
      expect(CONTENT_PT.valid.has(word), word).toBe(true);
      expect(CONTENT_PT.answers, word).toContain(word);
    }
  });

  it('uses a broader accepted-guess list than the answer list', () => {
    expect(CONTENT_PT.valid.size).toBeGreaterThan(CONTENT_PT.answers.length);
    expect(CONTENT_PT.valid.size).toBeGreaterThan(8000);
    for (const word of CONTENT_PT.valid) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
    }
  });

  it('exposes the most common 1,000 answers as the partner pool', () => {
    expect(PORTUGUESE_COMMON_ANSWERS).toHaveLength(1000);
    expect(CONTENT_PT.partnerAnswers.pt).toEqual(PORTUGUESE_COMMON_ANSWERS);
    expect(PORTUGUESE_COMMON_ANSWERS).toEqual(CONTENT_PT.answers.slice(0, 1000));
    expect(CONTENT_PT.answers.length).toBeGreaterThan(PORTUGUESE_COMMON_ANSWERS.length);
    for (const word of PORTUGUESE_COMMON_ANSWERS) {
      expect(CONTENT_PT.partnerAnswers.pt, word).toContain(word);
    }
  });

  it('starts Portuguese runs with Portuguese answers and the Portuguese language tag', () => {
    const run = gamePt.newRun({ seed: 'portuguese-run', character: 'runner' });
    expect(run.state.language).toBe('pt');
    expect(run.state.round?.answer).toBeDefined();
    expect(CONTENT_PT.answers).toContain(run.state.round!.answer);
    expect(CONTENT.answers).not.toContain(run.state.round!.answer);
  });

  it('normalizes Portuguese accents and cedillas when guessing', () => {
    for (const [answer, typed] of [
      ['aviao', 'avião'],
      ['orgao', 'órgão'],
    ]) {
      const run = gamePt.newRun({ seed: `portuguese-normalize-${answer}`, character: 'runner' });
      run.state.round!.answer = answer;
      const guessed = gamePt.step(run.state, { type: 'guess', word: typed });
      expect(guessed.state.round?.guesses[0]?.word).toBe(answer);
      expect(guessed.state.round?.guesses[0]?.truth).toEqual([
        'correct', 'correct', 'correct', 'correct', 'correct',
      ]);
    }
  });

  it('folds the documented accent pairs', () => {
    expect(normalizeWord('coração')).toBe('coracao');
    expect(normalizeWord('ação')).toBe('acao');
    expect(normalizeWord('pão')).toBe('pao');
    expect(normalizeWord('açúcar')).toBe('acucar');
    expect(normalizeWord('você')).toBe('voce');
    expect(normalizeWord('lingüiça')).toBe('linguica');
  });

  it('keeps the language through serialization', () => {
    const run = gamePt.newRun({ seed: 'portuguese-serialize', character: 'runner' });
    const restored = gamePt.deserialize(gamePt.serialize(run.state));
    expect(restored?.language).toBe('pt');
    expect(restored?.round?.answer).toBe(run.state.round?.answer);
  });

  it('leaves English and Spanish runs on their own word packs', () => {
    const english = game.newRun({ seed: 'english-run-pt', character: 'runner' });
    expect(english.state.language).toBe('en');
    expect(CONTENT.answers).toContain(english.state.round!.answer);

    const spanish = gameEs.newRun({ seed: 'spanish-run-pt', character: 'runner' });
    expect(spanish.state.language).toBe('es');
    expect(CONTENT_ES.answers).toContain(spanish.state.round!.answer);
  });

  it('shows the dictionary rejection in Portuguese for Portuguese runs', () => {
    expect(reasonText('notAWord', 'pt')).toBe('Essa palavra não está no dicionário.');
    expect(reasonText('blacklisted', 'pt')).toBe('Essa palavra está na sua lista negra.');
    expect(reasonText('notAWord', 'es')).toBe('Esa palabra no está en el diccionario.');
    expect(reasonText('notAWord', 'en')).toBe('That word is not in the dictionary.');
  });
});
