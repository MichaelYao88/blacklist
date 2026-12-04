import { describe, expect, it } from 'vitest';
import {
  CONTENT_DE,
  GERMAN_COMMON_ANSWERS,
} from '../src/content';
import { gameDe, SUPPORTED_LANGUAGES } from '../src/game';
import { normalizeWord } from '../src/core/engine';
import { reasonText } from '../src/ui/format';

describe('German beta word pack', () => {
  it('keeps a curated, normalized 1,600-word answer list', () => {
    expect(CONTENT_DE.answers).toHaveLength(1600);
    expect(new Set(CONTENT_DE.answers).size).toBe(CONTENT_DE.answers.length);
    for (const word of CONTENT_DE.answers) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
      expect(CONTENT_DE.valid.has(word), word).toBe(true);
    }
    for (const word of ['aller', 'nette', 'bulle']) {
      expect(CONTENT_DE.valid.has(word), word).toBe(true);
      expect(CONTENT_DE.answers, word).toContain(word);
    }
    expect(CONTENT_DE.valid.has('idiot')).toBe(true);
    expect(CONTENT_DE.hardAnswers).toHaveLength(300);
    for (const word of CONTENT_DE.hardAnswers) {
      expect(CONTENT_DE.answers, word).toContain(word);
    }
  });

  it('uses a broader accepted-guess list than the answer list', () => {
    expect(CONTENT_DE.valid.size).toBeGreaterThan(CONTENT_DE.answers.length);
    expect(CONTENT_DE.valid.size).toBeGreaterThanOrEqual(5500);
    expect(CONTENT_DE.valid.size).toBeLessThanOrEqual(8000);
    for (const word of CONTENT_DE.valid) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
    }
    // Names and toponyms from the upstream blacklist stay out.
    expect(CONTENT_DE.valid.has('adolf')).toBe(false);
    expect(CONTENT_DE.valid.has('athen')).toBe(false);
  });

  it('exposes the most common 1,000 answers as the partner pool', () => {
    expect(GERMAN_COMMON_ANSWERS).toHaveLength(1000);
    expect(CONTENT_DE.partnerAnswers.de).toEqual(GERMAN_COMMON_ANSWERS);
    expect(GERMAN_COMMON_ANSWERS).toEqual(CONTENT_DE.answers.slice(0, 1000));
    for (const word of GERMAN_COMMON_ANSWERS) {
      expect(CONTENT_DE.answers, word).toContain(word);
    }
  });

  it('starts German runs with German answers and the German language tag', () => {
    const run = gameDe.newRun({ seed: 'german-run', character: 'runner' });
    expect(run.state.language).toBe('de');
    expect(run.state.round?.answer).toBeDefined();
    expect(CONTENT_DE.answers).toContain(run.state.round!.answer);
  });

  it('folds umlauts to one letter and ß to two letters before length checks', () => {
    expect(normalizeWord('weiß')).toBe('weiss');
    expect(normalizeWord('Weiß')).toBe('weiss');
    expect(normalizeWord('schön')).toBe('schon');
    expect(normalizeWord('Küche')).toBe('kuche');
    expect(normalizeWord('Ärzte')).toBe('arzte');
    expect(normalizeWord('Straße')).toBe('strasse');
    expect(normalizeWord('Größe')).toBe('grosse');
  });

  it('keeps folded ß forms that become five letters and deduplicates collisions', () => {
    expect(CONTENT_DE.valid.has('weiss')).toBe(true);
    expect(CONTENT_DE.answers).toContain('weiss');
    expect(CONTENT_DE.valid.has('gross')).toBe(true);
    expect(CONTENT_DE.valid.has('bloss')).toBe(true);
    expect(CONTENT_DE.valid.has('schon')).toBe(true);
    expect(CONTENT_DE.answers).toContain('schon');
    expect(CONTENT_DE.answers).not.toContain('schön');
    expect(CONTENT_DE.answers).not.toContain('schoe');
  });

  it('drops ß expansions that would become six letters', () => {
    expect(CONTENT_DE.valid.has('grosse')).toBe(false);
    expect(CONTENT_DE.valid.has('strasse')).toBe(false);
    expect(CONTENT_DE.valid.has('groesse')).toBe(false);
    expect(CONTENT_DE.answers).not.toContain('grosse');
  });

  it('keeps the German language through serialization', () => {
    const run = gameDe.newRun({ seed: 'german-serialize', character: 'runner' });
    const restored = gameDe.deserialize(gameDe.serialize(run.state));
    expect(restored?.language).toBe('de');
    expect(restored?.round?.answer).toBe(run.state.round?.answer);
  });

  it('falls back only for a truly unknown language', () => {
    const run = gameDe.newRun({ seed: 'german-fallback', character: 'runner' });
    const saved = JSON.parse(gameDe.serialize(run.state)) as { language: string };
    saved.language = 'zz';
    const restored = gameDe.deserialize(JSON.stringify(saved));
    expect(restored?.language).toBe('de');
  });

  it('is part of the supported language order', () => {
    expect(SUPPORTED_LANGUAGES).toEqual(['en', 'es', 'pt', 'nl', 'de', 'fr', 'it']);
  });

  it('shows German rejection text for German runs', () => {
    expect(reasonText('wrongLength', 'de')).toBe('Wörter müssen fünf Buchstaben haben.');
    expect(reasonText('notAWord', 'de')).toBe('Dieses Wort steht nicht im Wörterbuch.');
    expect(reasonText('blacklisted', 'de')).toBe('Dieses Wort steht auf deiner schwarzen Liste.');
    expect(reasonText('purgedLetter', 'de')).toBe('Dieses Wort enthält einen gelöschten Buchstaben.');
    expect(reasonText('wrongPhase', 'de')).toBe('Du kannst jetzt nicht raten.');
    expect(reasonText('unknown', 'de')).toBe('unknown');
  });

  it('ships empty nonnative and simple-excluded lists', () => {
    expect(CONTENT_DE.nonnative).toEqual([]);
    expect(CONTENT_DE.simpleExcluded.size).toBe(0);
  });
});
