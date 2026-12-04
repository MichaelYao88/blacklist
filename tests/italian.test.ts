import { describe, expect, it } from 'vitest';
import {
  CONTENT_IT,
  ITALIAN_COMMON_ANSWERS,
} from '../src/content';
import { gameIt, SUPPORTED_LANGUAGES } from '../src/game';
import { normalizeWord } from '../src/core/engine';
import { reasonText } from '../src/ui/format';

describe('Italian beta word pack', () => {
  it('keeps a curated, normalized 1,600-word answer list', () => {
    expect(CONTENT_IT.answers).toHaveLength(1600);
    expect(new Set(CONTENT_IT.answers).size).toBe(CONTENT_IT.answers.length);
    for (const word of CONTENT_IT.answers) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
      expect(CONTENT_IT.valid.has(word), word).toBe(true);
    }
    for (const word of ['tempo', 'soldi', 'piano', 'gatto', 'pizza', 'pasta']) {
      expect(CONTENT_IT.answers, word).toContain(word);
    }
    expect(CONTENT_IT.hardAnswers).toHaveLength(300);
    for (const word of CONTENT_IT.hardAnswers) {
      expect(CONTENT_IT.answers, word).toContain(word);
    }
  });

  it('uses a broader accepted-guess list than the answer list', () => {
    expect(CONTENT_IT.valid.size).toBeGreaterThan(CONTENT_IT.answers.length);
    expect(CONTENT_IT.valid.size).toBeGreaterThanOrEqual(6500);
    expect(CONTENT_IT.valid.size).toBeLessThanOrEqual(6700);
    for (const word of CONTENT_IT.valid) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
    }
    // Upstream badwords and the explicit name screen stay out.
    expect(CONTENT_IT.valid.has('cazzo')).toBe(false);
    expect(CONTENT_IT.valid.has('troia')).toBe(false);
    expect(CONTENT_IT.valid.has('mario')).toBe(false);
  });

  it('exposes the most common 1,000 answers as the partner pool', () => {
    expect(ITALIAN_COMMON_ANSWERS).toHaveLength(1000);
    expect(CONTENT_IT.partnerAnswers.it).toEqual(ITALIAN_COMMON_ANSWERS);
    expect(ITALIAN_COMMON_ANSWERS).toEqual(CONTENT_IT.answers.slice(0, 1000));
    for (const word of ITALIAN_COMMON_ANSWERS) {
      expect(CONTENT_IT.answers, word).toContain(word);
    }
  });

  it('starts Italian runs with Italian answers and the Italian language tag', () => {
    const run = gameIt.newRun({ seed: 'italian-run', character: 'runner' });
    expect(run.state.language).toBe('it');
    expect(run.state.round?.answer).toBeDefined();
    expect(CONTENT_IT.answers).toContain(run.state.round!.answer);
  });

  it('folds accents before the five-letter check and deduplicates', () => {
    expect(normalizeWord('città')).toBe('citta');
    expect(normalizeWord('CITTÀ')).toBe('citta');
    expect(normalizeWord('però')).toBe('pero');
    expect(normalizeWord('più')).toBe('piu');
    expect(normalizeWord('così')).toBe('cosi');
    expect(normalizeWord('già')).toBe('gia');
    expect(normalizeWord('può')).toBe('puo');
    expect(normalizeWord('perché')).toBe('perche');

    expect(CONTENT_IT.valid.has('citta')).toBe(true);
    expect(CONTENT_IT.answers).toContain('citta');
    expect(CONTENT_IT.answers).not.toContain('città');
    for (const word of CONTENT_IT.answers) {
      expect(word, word).not.toMatch(/[àáèéìíòóùú]/);
    }
  });

  it('keeps the Italian language through serialization', () => {
    const run = gameIt.newRun({ seed: 'italian-serialize', character: 'runner' });
    const restored = gameIt.deserialize(gameIt.serialize(run.state));
    expect(restored?.language).toBe('it');
    expect(restored?.round?.answer).toBe(run.state.round?.answer);
  });

  it('falls back only for a truly unknown language', () => {
    const run = gameIt.newRun({ seed: 'italian-fallback', character: 'runner' });
    const saved = JSON.parse(gameIt.serialize(run.state)) as { language: string };
    saved.language = 'zz';
    const restored = gameIt.deserialize(JSON.stringify(saved));
    expect(restored?.language).toBe('it');
  });

  it('is part of the supported language order', () => {
    expect(SUPPORTED_LANGUAGES).toEqual(['en', 'es', 'pt', 'nl', 'de', 'fr', 'it']);
  });

  it('shows Italian rejection text for Italian runs', () => {
    expect(reasonText('wrongLength', 'it')).toBe('Le parole devono avere cinque lettere.');
    expect(reasonText('notAWord', 'it')).toBe('Questa parola non è nel dizionario.');
    expect(reasonText('blacklisted', 'it')).toBe('Questa parola è nella tua lista nera.');
    expect(reasonText('purgedLetter', 'it')).toBe('Questa parola contiene una lettera epurata.');
    expect(reasonText('wrongPhase', 'it')).toBe('Ora non puoi indovinare.');
    expect(reasonText('unknown', 'it')).toBe('unknown');
  });

  it('ships empty nonnative and simple-excluded lists', () => {
    expect(CONTENT_IT.nonnative).toEqual([]);
    expect(CONTENT_IT.simpleExcluded.size).toBe(0);
  });
});
