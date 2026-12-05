// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { game } from '../src/game';

describe('character select', () => {
  let root: HTMLElement;

  const cards = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.character-card')];
  const headerName = (): string => root.querySelector('.character-current')?.textContent ?? '';
  const activeId = (): string | undefined => cards().find((card) => card.classList.contains('active'))?.dataset.id;
  const centeredId = (): string | undefined => cards().find((card) => card.classList.contains('is-centered'))?.dataset.id;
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

  it('renders carousel chrome and centers the selected character on first render', () => {
    expect(cards()).toHaveLength(12);
    expect(action('character-prev').getAttribute('aria-label')).toBe('Previous character');
    expect(action('character-next').getAttribute('aria-label')).toBe('Next character');
    const dots = [...root.querySelectorAll<HTMLElement>('.carousel-dot')];
    expect(dots).toHaveLength(12);
    expect(dots[0].classList.contains('active')).toBe(true);
    expect(dots[0].getAttribute('aria-label')).toBe('Show The Soldier');
    expect(cards()[0].classList.contains('is-centered')).toBe(true);
    expect(centeredId()).toBe('runner');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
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

  it('moves the carousel with arrows and applies the selection rule', () => {
    cards()[0].click();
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

  it('jumps with dots and applies the selection rule', () => {
    cards()[0].click();
    const dots = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.carousel-dot')];

    dots()[1].click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('runner');
    expect(headerName()).toBe('The Soldier');
    expect(dots()[1].classList.contains('active')).toBe(true);
    expect(dots()[0].classList.contains('active')).toBe(false);

    dots()[2].click();
    expect(centeredId()).toBe('pathfinder');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');

    dots()[1].click();
    expect(centeredId()).toBe('shotcaller');
    expect(activeId()).toBe('pathfinder');
    expect(headerName()).toBe('The Pathfinder');
    expect(cards()[1].classList.contains('active')).toBe(false);
  });

  it('moves the carousel with the keyboard from the title screen', () => {
    cards()[0].click();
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
    root.querySelector<HTMLElement>('[data-action="character-dot"][data-index="2"]')!.click();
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

    cards()[0].click();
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
