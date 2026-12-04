import { describe, expect, it } from 'vitest';
import {
  CONTENT_NL,
  DUTCH_COMMON_ANSWERS,
} from '../src/content';
import { gameNl } from '../src/game';
import { normalizeWord } from '../src/core/engine';
import { reasonText } from '../src/ui/format';

describe('Dutch beta word pack', () => {
  it('keeps a curated, normalized 1,600-word answer list', () => {
    expect(CONTENT_NL.answers).toHaveLength(1600);
    expect(new Set(CONTENT_NL.answers).size).toBe(CONTENT_NL.answers.length);
    for (const word of CONTENT_NL.answers) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
      expect(CONTENT_NL.valid.has(word), word).toBe(true);
    }
  });

  it('uses a broader accepted-guess list than the answer list', () => {
    expect(CONTENT_NL.valid.size).toBeGreaterThan(CONTENT_NL.answers.length);
    expect(CONTENT_NL.valid.size).toBeGreaterThanOrEqual(5800);
    expect(CONTENT_NL.valid.size).toBeLessThanOrEqual(5950);
    for (const word of CONTENT_NL.valid) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
    }
    // Common approved words are not erased by a capitalised name collision.
    for (const word of [
      'bloem', 'klein', 'zwart', 'witte', 'wilde', 'wapen', 'brand', 'prins',
      'bende', 'vogel', 'koers', 'lager', 'mamma', 'maart', 'jager', 'later',
    ]) {
      expect(CONTENT_NL.valid.has(word), word).toBe(true);
      expect(CONTENT_NL.answers, word).toContain(word);
    }
    // Names/toponyms from the unapproved list are screened out.
    expect(CONTENT_NL.valid.has('aaron')).toBe(false);
    expect(CONTENT_NL.valid.has('adolf')).toBe(false);
  });

  it('exposes the most common 1,000 answers as the partner pool', () => {
    expect(DUTCH_COMMON_ANSWERS).toHaveLength(1000);
    expect(CONTENT_NL.partnerAnswers.nl).toEqual(DUTCH_COMMON_ANSWERS);
    expect(DUTCH_COMMON_ANSWERS).toEqual(CONTENT_NL.answers.slice(0, 1000));
    for (const word of DUTCH_COMMON_ANSWERS) {
      expect(CONTENT_NL.answers, word).toContain(word);
    }
  });

  it('starts Dutch runs with Dutch answers and the Dutch language tag', () => {
    const run = gameNl.newRun({ seed: 'dutch-run', character: 'runner' });
    expect(run.state.language).toBe('nl');
    expect(run.state.round?.answer).toBeDefined();
    expect(CONTENT_NL.answers).toContain(run.state.round!.answer);
  });

  it('folds accents and ligatures before the five-letter check', () => {
    expect(normalizeWord('crème')).toBe('creme');
    expect(normalizeWord('naïef')).toBe('naief');
    expect(normalizeWord('ruïne')).toBe('ruine');
    expect(normalizeWord('één')).toBe('een');
    expect(normalizeWord('ĳzer')).toBe('ijzer');
    expect(normalizeWord('ĲZER')).toBe('ijzer');
    expect(normalizeWord('straße')).toBe('strasse');
    expect(normalizeWord('cœur')).toBe('coeur');
    expect(normalizeWord('æther')).toBe('aether');
  });

  it('treats IJ as two tiles and accepts the ligature spelling', () => {
    expect(CONTENT_NL.answers.some((word) => word.includes('ij'))).toBe(true);
    expect(CONTENT_NL.answers).toContain('prijs');
    const run = gameNl.newRun({ seed: 'dutch-ij', character: 'runner' });
    run.state.round!.answer = 'prijs';
    const guessed = gameNl.step(run.state, { type: 'guess', word: 'prĳs' });
    expect(guessed.state.round?.guesses[0]?.word).toBe('prijs');
    expect(guessed.state.round?.guesses[0]?.truth).toEqual([
      'correct', 'correct', 'correct', 'correct', 'correct',
    ]);
  });

  it('keeps the Dutch language through serialization', () => {
    const run = gameNl.newRun({ seed: 'dutch-serialize', character: 'runner' });
    const restored = gameNl.deserialize(gameNl.serialize(run.state));
    expect(restored?.language).toBe('nl');
    expect(restored?.round?.answer).toBe(run.state.round?.answer);
  });

  it('falls back only for a truly unknown language', () => {
    const run = gameNl.newRun({ seed: 'dutch-fallback', character: 'runner' });
    const saved = JSON.parse(gameNl.serialize(run.state)) as { language: string };
    saved.language = 'zz';
    const restored = gameNl.deserialize(JSON.stringify(saved));
    expect(restored?.language).toBe('nl');
  });

  it('shows Dutch rejection text for Dutch runs', () => {
    expect(reasonText('wrongLength', 'nl')).toBe('Woorden moeten vijf letters hebben.');
    expect(reasonText('notAWord', 'nl')).toBe('Dat woord staat niet in het woordenboek.');
    expect(reasonText('blacklisted', 'nl')).toBe('Dat woord staat op je zwarte lijst.');
    expect(reasonText('purgedLetter', 'nl')).toBe('Dat woord bevat een gewiste letter.');
    expect(reasonText('wrongPhase', 'nl')).toBe('Je kunt nu niet raden.');
    expect(reasonText('unknown', 'nl')).toBe('unknown');
  });
});
