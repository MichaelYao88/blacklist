// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('character select', () => {
  let root: HTMLElement;

  const cards = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.character-card')];
  const stripThumbs = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.character-strip-thumb')];
  const thumb = (id: string): HTMLElement => root.querySelector<HTMLElement>(`.character-strip-thumb[data-id="${id}"]`)!;
  const hero = (): HTMLElement | null => root.querySelector<HTMLElement>('.character-hero');
  const headerName = (): string => root.querySelector('.character-current')?.textContent ?? '';
  const activeId = (): string | undefined => cards().find((card) => card.classList.contains('active'))?.dataset.id;
  const centeredId = (): string | undefined => {
    const stripCentered = stripThumbs().find((item) => item.classList.contains('is-centered'));
    if (stripCentered) return stripCentered.dataset.id;
    const cardCentered = cards().find((card) => card.classList.contains('is-centered'));
    if (cardCentered) return cardCentered.dataset.id;
    return hero()?.dataset.id;
  };
  const action = (name: string): HTMLElement => root.querySelector<HTMLElement>(`[data-action="${name}"]`)!;
  const press = (key: 'ArrowLeft' | 'ArrowRight'): void => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true }));
  };

  beforeAll(async () => {
    localStorage.clear();
    localStorage.setItem('blacklist.meta.v1', JSON.stringify({
      characters: ['runner', 'pathfinder'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
  });

  it('renders the portrait picker and centers the selected character on first render', () => {
    expect(cards()).toHaveLength(12);
    expect(action('character-prev').getAttribute('aria-label')).toBe('Previous character');
    expect(action('character-next').getAttribute('aria-label')).toBe('Next character');
    expect(stripThumbs()).toHaveLength(12);
    expect(stripThumbs()[0].classList.contains('active')).toBe(true);
    expect(stripThumbs()[0].classList.contains('is-centered')).toBe(true);
    expect(stripThumbs()[0].getAttribute('aria-label')).toBe('Show The Soldier');
    expect(cards()[0].classList.contains('is-centered')).toBe(true);
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
    expect(hero()?.dataset.id).toBe('runner');
  });

  it('shows all twelve selectable cards once one character is unlocked and marks locked hints', () => {
    const cards = [...root.querySelectorAll<HTMLElement>('.character-card')];
    expect(cards.map((card) => card.querySelector('.character-name')?.textContent))
      .toEqual([
        'The Soldier',
        'The Curseblade',
        'The Pathfinder',
        'The Purgamist',
        'The Tracer',
        'The Gourmand',
        'The Farmer',
        'The Empty Armor',
        'The Werewolf',
        'The Acolyte',
        'The Bilinguist',
        'The Phoenix',
      ]);
    expect(cards[0].classList.contains('active')).toBe(true);
    expect(cards.filter((card) => card.classList.contains('locked'))).toHaveLength(8);
    expect(cards[1].textContent).toContain('Reach the first draft');
    expect(cards[3].textContent).toContain('Purge the vowels!');
    expect(cards[3].textContent).toContain('Purge 6 letters');
    expect(cards[4].textContent).toContain('The Journal');
    expect(cards[6].textContent).toContain('Win a run');
    expect(cards[7].textContent).toContain('Ascension 1');
    expect(cards[8].textContent).toContain('Beat the game with 2 different characters');
    expect(cards[9].textContent).toContain('Buy the Necronomicon');
    expect(cards[10].textContent).toContain('Bilingualism');
    expect(cards[11].textContent).toContain('Die on the final floor');
    expect((cards[3] as HTMLButtonElement).disabled).toBe(true);

    cards[2].click();
    const updated = [...root.querySelectorAll<HTMLElement>('.character-card')];
    expect(updated[2].classList.contains('active')).toBe(true);
  });

  it('uses painted art, sprite fallbacks, and ships no mockup switcher', () => {
    expect(root.querySelector('.mockup-switcher')).toBeNull();
    expect(root.querySelector('[data-char-mockup]')).toBeNull();
    expect(document.documentElement.hasAttribute('data-char-mockup')).toBe(false);
    expect(document.documentElement.hasAttribute('data-fade-mid')).toBe(false);

    thumb('runner').click();
    const painted = hero()!.querySelector<HTMLImageElement>('img.character-hero-art.painted');
    expect(painted).not.toBeNull();
    expect(painted!.getAttribute('src')).toContain('/runner/neutral.webp');

    thumb('necromancer').click();
    expect(hero()?.dataset.id).toBe('necromancer');
    expect(hero()!.querySelector('img')).toBeNull();
    expect(hero()!.querySelector('.character-hero-art.sprite')).not.toBeNull();
    expect(thumb('necromancer').querySelector('.character-strip-art.sprite')).not.toBeNull();
    expect(root.querySelector('.character-hero-kit.locked')?.textContent)
      .toContain('Buy the Necronomicon');
    expect(headerName()).toBe('The Soldier');

    thumb('bilinguist').click();
    expect(hero()?.dataset.id).toBe('bilinguist');
    expect(hero()!.querySelector('img')).toBeNull();
    expect(hero()!.querySelector('.character-hero-art.sprite')).not.toBeNull();

    thumb('runner').click();
    thumb('shotcaller').click();
    expect(hero()?.dataset.id).toBe('shotcaller');
    expect(hero()!.classList.contains('locked')).toBe(true);
    expect(root.querySelector('.character-lock-badge')?.textContent).toBe('LOCKED');
    expect(root.querySelector('.character-hero-kit.locked')?.textContent)
      .toContain('Reach the first draft');
    expect(headerName()).toBe('The Soldier');
    expect(activeId()).toBe('runner');
  });

  it('moves the picker with arrows and applies the selection rule', () => {
    thumb('runner').click();
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');

    action('character-prev').click();
    expect(centeredId()).toBe('phoenix');
    expect(activeId()).toBe('runner');

    action('character-next').click();
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');

    action('character-next').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
    expect(cards()[1].classList.contains('active')).toBe(false);

    action('character-next').click();
    expect(centeredId()).toBe('pathfinder');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');

    action('character-prev').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');

    action('character-prev').click();
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
  });

  it('jumps with the portrait strip and applies the selection rule', () => {
    thumb('runner').click();

    thumb('shotcaller').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
    expect(thumb('shotcaller').classList.contains('active')).toBe(true);
    expect(thumb('runner').classList.contains('active')).toBe(false);
    expect(hero()?.dataset.id).toBe('shotcaller');

    thumb('pathfinder').click();
    expect(centeredId()).toBe('pathfinder');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');

    thumb('shotcaller').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');
    expect(cards()[1].classList.contains('active')).toBe(false);
  });

  it('moves the picker with the keyboard from the title screen', () => {
    thumb('runner').click();
    press('ArrowRight');
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('runner');

    press('ArrowRight');
    expect(centeredId()).toBe('pathfinder');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');

    press('ArrowLeft');
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');

    press('ArrowLeft');
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
  });

  it('starts the run as the selected character', () => {
    thumb('pathfinder').click();
    expect(centeredId()).toBe('pathfinder');
    action('new-run').click();
    const saved = localStorage.getItem('blacklist.run.v1');
    expect(saved).not.toBeNull();
    expect(game.deserialize(saved!)?.character).toBe('pathfinder');
  });

  it('starts as the last selected unlocked character after parking on a locked slide', () => {
    const originalConfirm = window.confirm;
    window.confirm = () => true;
    action('abandon').click();
    window.confirm = originalConfirm;

    thumb('runner').click();
    expect(activeId()).toBe('runner');
    action('character-next').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');

    action('new-run').click();
    const saved = localStorage.getItem('blacklist.run.v1');
    expect(saved).not.toBeNull();
    expect(game.deserialize(saved!)?.character).toBe('runner');
  });
});
