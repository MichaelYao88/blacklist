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
      unlockVersion: 2,
      characters: ['runner', 'pathfinder'],
    }));
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
    root = document.getElementById('app') as HTMLElement;
  });

  it('renders the portrait picker and centers the selected character on first render', () => {
    expect(cards()).toHaveLength(10);
    expect(action('character-prev').getAttribute('aria-label')).toBe('Previous character');
    expect(action('character-next').getAttribute('aria-label')).toBe('Next character');
    expect(stripThumbs()).toHaveLength(10);
    expect(stripThumbs()[0].classList.contains('active')).toBe(true);
    expect(stripThumbs()[0].classList.contains('is-centered')).toBe(true);
    expect(stripThumbs()[0].getAttribute('aria-label')).toBe('Show The Soldier');
    expect(cards()[0].classList.contains('is-centered')).toBe(true);
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
    expect(hero()?.dataset.id).toBe('runner');
  });

  it('shows the ten visible selectable cards with starter unlocks and locked hints', () => {
    const cards = [...root.querySelectorAll<HTMLElement>('.character-card')];
    expect(cards.map((card) => card.querySelector('.character-name')?.textContent))
      .toEqual([
        'The Soldier',
        'The Curseblade',
        'The Purgamist',
        'The Pathfinder',
        'The Tracer',
        'The Farmer',
        'The Empty Armor',
        'The Werewolf',
        'The Acolyte',
        'The Bilinguist',
      ]);
    expect(cards[0].classList.contains('active')).toBe(true);
    expect(cards.filter((card) => card.classList.contains('locked'))).toHaveLength(6);
    expect(cards[1].classList.contains('locked')).toBe(false);
    expect(cards[2].textContent).toContain('Purge the vowels!');
    expect(cards[2].textContent).toContain('Purge 6 letters');
    expect(cards[4].textContent).toContain('Someone else already tried.');
    expect(cards[4].textContent).toContain('Finish a run, win or lose.');
    expect(cards[5].classList.contains('locked')).toBe(false);
    expect(cards[6].textContent).toContain('Ascension 1');
    expect(cards[7].textContent).toContain('Beat the game with 2 different characters');
    expect(cards[8].textContent).toContain('Buy the Necronomicon');
    expect(cards[9].textContent).toContain('Take the Bilingualism curse.');
    expect((cards[2] as HTMLButtonElement).disabled).toBe(true);
    expect(root.querySelector('.character-card[data-id="gourmand"]')).toBeNull();
    expect(root.querySelector('.character-card[data-id="phoenix"]')).toBeNull();
    expect(root.querySelector('.character-strip-thumb[data-id="gourmand"]')).toBeNull();
    expect(root.querySelector('.character-strip-thumb[data-id="phoenix"]')).toBeNull();

    cards[3].click();
    const updated = [...root.querySelectorAll<HTMLElement>('.character-card')];
    expect(updated[3].classList.contains('active')).toBe(true);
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
    thumb('purgamist').click();
    expect(hero()?.dataset.id).toBe('purgamist');
    expect(hero()!.classList.contains('locked')).toBe(true);
    expect(root.querySelector('.character-lock-badge')?.textContent).toBe('LOCKED');
    expect(root.querySelector('.character-hero-kit.locked')?.textContent)
      .toContain('Purge 6 letters');
    expect(headerName()).toBe('The Soldier');
    expect(activeId()).toBe('runner');
  });

  it('uses the mapped expressions for painted hero and strip defaults', () => {
    const mapped: Record<string, string> = {
      purgamist: 'determined',
      tracer: 'determined',
      pathfinder: 'determined',
      werewolf: 'angry',
      'empty-armor': 'determined',
    };

    for (const [id, expression] of Object.entries(mapped)) {
      thumb(id).click();
      expect(hero()?.dataset.id).toBe(id);
      const heroArt = hero()!.querySelector<HTMLImageElement>('img.character-hero-art.painted');
      expect(heroArt).not.toBeNull();
      expect(heroArt!.getAttribute('src')).toContain(`/portraits/${id}/${expression}.webp`);
      expect(thumb(id).querySelector<HTMLElement>('.character-strip-art.painted')?.getAttribute('style'))
        .toContain(`/portraits/${id}/${expression}.webp`);
    }

    thumb('runner').click();
    expect(hero()!.querySelector<HTMLImageElement>('img.character-hero-art.painted')?.getAttribute('src'))
      .toContain('/runner/neutral.webp');
    expect(thumb('runner').querySelector<HTMLElement>('.character-strip-art.painted')?.getAttribute('style'))
      .toContain('/runner/neutral.webp');

    // Desktop/tablet cards keep the original pixel sprites for every character;
    // painted portraits are only used by the mobile hero and strip.
    for (const card of root.querySelectorAll<HTMLElement>('.character-card .character-portrait')) {
      expect(card.classList.contains('painted')).toBe(false);
      expect(card.getAttribute('style') ?? '').not.toContain('/portraits/');
    }
    for (const id of ['purgamist', 'tracer']) {
      const card = root.querySelector<HTMLElement>('.character-card[data-id="' + id + '"] .character-portrait');
      expect(card?.getAttribute('style')).toContain('-portrait.png');
    }
  });

  it('moves the picker with arrows and applies the selection rule', () => {
    thumb('runner').click();
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');

    action('character-prev').click();
    expect(centeredId()).toBe('bilinguist');
    expect(activeId()).toBe('runner');

    action('character-next').click();
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');

    action('character-next').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');
    expect(cards()[1].classList.contains('active')).toBe(true);

    action('character-next').click();
    expect(centeredId()).toBe('purgamist');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');
    expect(cards()[2].classList.contains('active')).toBe(false);

    action('character-prev').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');

    action('character-prev').click();
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
  });

  it('jumps with the portrait strip and applies the selection rule', () => {
    thumb('runner').click();

    thumb('shotcaller').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');
    expect(thumb('shotcaller').classList.contains('active')).toBe(true);
    expect(thumb('runner').classList.contains('active')).toBe(false);
    expect(hero()?.dataset.id).toBe('shotcaller');

    thumb('pathfinder').click();
    expect(centeredId()).toBe('pathfinder');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');

    thumb('purgamist').click();
    expect(centeredId()).toBe('purgamist');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');
    expect(cards()[2].classList.contains('active')).toBe(false);
  });

  it('moves the picker with the keyboard from the title screen', () => {
    thumb('runner').click();
    press('ArrowRight');
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('shotcaller');

    press('ArrowRight');
    expect(centeredId()).toBe('purgamist');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');

    press('ArrowLeft');
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');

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
    action('abandon').click();
    root.querySelector<HTMLElement>('[data-action="confirm-accept"]')!.click();

    thumb('runner').click();
    expect(activeId()).toBe('runner');
    action('character-next').click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');

    action('character-next').click();
    expect(centeredId()).toBe('purgamist');
    expect(activeId()).toBe('shotcaller');
    expect(headerName()).toBe('The Curseblade');

    action('new-run').click();
    const saved = localStorage.getItem('blacklist.run.v1');
    expect(saved).not.toBeNull();
    expect(game.deserialize(saved!)?.character).toBe('shotcaller');
  });
});
