import { describe, expect, it } from 'vitest';
import { CONTENT, CONTENT_ES } from '../src/content';
import { game, gameEs } from '../src/game';
import { reasonText } from '../src/ui/format';

describe('Spanish beta word pack', () => {
  it('keeps a curated, normalized answer list', () => {
    expect(CONTENT_ES.answers.length).toBeGreaterThanOrEqual(800);
    expect(new Set(CONTENT_ES.answers).size).toBe(CONTENT_ES.answers.length);
    for (const word of CONTENT_ES.answers) {
      expect(word, word).toMatch(/^[a-z]{5}$/);
      expect(CONTENT_ES.valid.has(word), word).toBe(true);
    }
    for (const word of ['cosas', 'veces', 'manos', 'meses', 'armas', 'fotos']) {
      expect(CONTENT_ES.answers, word).toContain(word);
    }
  });

  it('uses a broader accepted-guess list than the answer list', () => {
    expect(CONTENT_ES.valid.size).toBeGreaterThan(CONTENT_ES.answers.length);
    expect(CONTENT_ES.valid.size).toBeGreaterThan(8000);
  });

  it('starts Spanish runs with Spanish answers and the Spanish language tag', () => {
    const run = gameEs.newRun({ seed: 'spanish-run', character: 'runner' });
    expect(run.state.language).toBe('es');
    expect(run.state.round?.answer).toBeDefined();
    expect(CONTENT_ES.answers).toContain(run.state.round!.answer);
    expect(CONTENT.answers).not.toContain(run.state.round!.answer);
  });

  it('normalizes accents and ñ to plain a-z when guessing', () => {
    const run = gameEs.newRun({ seed: 'spanish-normalize', character: 'runner' });
    run.state.round!.answer = 'avion';
    const guessed = gameEs.step(run.state, { type: 'guess', word: 'avión' });
    expect(guessed.state.round?.guesses[0]?.word).toBe('avion');
    expect(guessed.state.round?.guesses[0]?.truth).toEqual([
      'correct', 'correct', 'correct', 'correct', 'correct',
    ]);

    const nRun = gameEs.newRun({ seed: 'spanish-n', character: 'runner' });
    nRun.state.round!.answer = 'ninos';
    const nGuessed = gameEs.step(nRun.state, { type: 'guess', word: 'niños' });
    expect(nGuessed.state.round?.guesses[0]?.word).toBe('ninos');
    expect(nGuessed.state.round?.guesses[0]?.truth).toEqual([
      'correct', 'correct', 'correct', 'correct', 'correct',
    ]);
  });

  it('keeps the language through serialization', () => {
    const run = gameEs.newRun({ seed: 'spanish-serialize', character: 'runner' });
    const restored = gameEs.deserialize(gameEs.serialize(run.state));
    expect(restored?.language).toBe('es');
    expect(restored?.round?.answer).toBe(run.state.round?.answer);
  });

  it('leaves English runs on the English word pack', () => {
    const run = game.newRun({ seed: 'english-run', character: 'runner' });
    expect(run.state.language).toBe('en');
    expect(CONTENT.answers).toContain(run.state.round!.answer);
  });

  it('shows the dictionary rejection in Spanish for Spanish runs', () => {
    expect(reasonText('notAWord', 'es')).toBe('Esa palabra no está en el diccionario.');
    expect(reasonText('notAWord', 'en')).toBe('That word is not in the dictionary.');
  });
});
