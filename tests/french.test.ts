import { describe, expect, it } from 'vitest';
import {
  CONTENT_FR,
  FRENCH_COMMON_ANSWERS,
} from '../src/content';
import { gameFr, SUPPORTED_LANGUAGES } from '../src/game';
import { normalizeWord } from '../src/core/engine';
import { reasonText } from '../src/ui/format';

describe('French beta word pack', () => {
  it('keeps a curated, normalized 1,600-word answer list', () => {
    expect(CONTENT_FR.answers).toHaveLength(1600);
    expect(new Set(CONTENT_FR.answers).size).toBe(CONTENT_FR.answers.length);
    for (const word of CONTENT_FR.answers) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
      expect(CONTENT_FR.valid.has(word), word).toBe(true);
    }
    for (const word of ['ligue', 'photo', 'trucs', 'gamin', 'gosse', 'metro', 'maths']) {
      expect(CONTENT_FR.answers, word).toContain(word);
    }
    expect(CONTENT_FR.hardAnswers).toHaveLength(300);
    for (const word of CONTENT_FR.hardAnswers) {
      expect(CONTENT_FR.answers, word).toContain(word);
    }
  });

  it('uses a broader accepted-guess list than the answer list', () => {
    expect(CONTENT_FR.valid.size).toBeGreaterThan(CONTENT_FR.answers.length);
    expect(CONTENT_FR.valid.size).toBeGreaterThanOrEqual(5500);
    expect(CONTENT_FR.valid.size).toBeLessThanOrEqual(7200);
    for (const word of CONTENT_FR.valid) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
      expect(word, word).not.toContain('œ');
    }
    expect(CONTENT_FR.valid.has('homicide')).toBe(false);
  });

  it('exposes the most common 1,000 answers as the partner pool', () => {
    expect(FRENCH_COMMON_ANSWERS).toHaveLength(1000);
    expect(CONTENT_FR.partnerAnswers.fr).toEqual(FRENCH_COMMON_ANSWERS);
    expect(FRENCH_COMMON_ANSWERS).toEqual(CONTENT_FR.answers.slice(0, 1000));
    for (const word of FRENCH_COMMON_ANSWERS) {
      expect(CONTENT_FR.answers, word).toContain(word);
    }
  });

  it('starts French runs with French answers and the French language tag', () => {
    const run = gameFr.newRun({ seed: 'french-run', character: 'runner' });
    expect(run.state.language).toBe('fr');
    expect(run.state.round?.answer).toBeDefined();
    expect(CONTENT_FR.answers).toContain(run.state.round!.answer);
  });

  it('folds accents and expands œ/æ before the five-letter check', () => {
    expect(normalizeWord('crème')).toBe('creme');
    expect(normalizeWord('français')).toBe('francais');
    expect(normalizeWord('cœur')).toBe('coeur');
    expect(normalizeWord('sœur')).toBe('soeur');
    expect(normalizeWord('œufs')).toBe('oeufs');
    expect(normalizeWord('œuvre')).toBe('oeuvre');
    expect(normalizeWord('æther')).toBe('aether');
  });

  it('keeps ligature forms that become five letters and drops six-letter ones', () => {
    expect(CONTENT_FR.valid.has('coeur')).toBe(true);
    expect(CONTENT_FR.answers).toContain('coeur');
    expect(CONTENT_FR.valid.has('oeufs')).toBe(true);
    expect(CONTENT_FR.valid.has('oeuvre')).toBe(false);
    expect(CONTENT_FR.answers).not.toContain('oeuvre');
  });

  it('keeps the French language through serialization', () => {
    const run = gameFr.newRun({ seed: 'french-serialize', character: 'runner' });
    const restored = gameFr.deserialize(gameFr.serialize(run.state));
    expect(restored?.language).toBe('fr');
    expect(restored?.round?.answer).toBe(run.state.round?.answer);
  });

  it('falls back only for a truly unknown language', () => {
    const run = gameFr.newRun({ seed: 'french-fallback', character: 'runner' });
    const saved = JSON.parse(gameFr.serialize(run.state)) as { language: string };
    saved.language = 'zz';
    const restored = gameFr.deserialize(JSON.stringify(saved));
    expect(restored?.language).toBe('fr');
  });

  it('is part of the supported language order', () => {
    expect(SUPPORTED_LANGUAGES).toEqual(['en', 'es', 'pt', 'nl', 'de', 'fr', 'it']);
  });

  it('shows French rejection text for French runs', () => {
    expect(reasonText('wrongLength', 'fr')).toBe('Les mots doivent avoir cinq lettres.');
    expect(reasonText('notAWord', 'fr')).toBe("Ce mot n'est pas dans le dictionnaire.");
    expect(reasonText('blacklisted', 'fr')).toBe('Ce mot est sur ta liste noire.');
    expect(reasonText('purgedLetter', 'fr')).toBe('Ce mot contient une lettre purgée.');
    expect(reasonText('wrongPhase', 'fr')).toBe('Tu ne peux pas deviner maintenant.');
    expect(reasonText('unknown', 'fr')).toBe('unknown');
  });

  it('ships empty nonnative and simple-excluded lists', () => {
    expect(CONTENT_FR.nonnative).toEqual([]);
    expect(CONTENT_FR.simpleExcluded.size).toBe(0);
  });
});
