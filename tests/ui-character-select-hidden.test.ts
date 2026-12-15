// @vitest-environment happy-dom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { game } from '../src/game';

const liveIntervals = new Set<number>();
const realSetInterval = window.setInterval;
window.setInterval = ((handler: () => void, timeout?: number) => {
  const id = realSetInterval(handler, timeout);
  liveIntervals.add(id);
  return id;
}) as typeof window.setInterval;

function stopAppIntervals(): void {
  for (const id of liveIntervals) window.clearInterval(id);
  liveIntervals.clear();
}

const META_KEY = 'blacklist.meta.v1';
const RUN_KEY = 'blacklist.run.v1';

// Character-picker order of the ten regular characters.
const REGULAR = [
  'runner',
  'shotcaller',
  'purgamist',
  'pathfinder',
  'tracer',
  'farmer',
  'empty-armor',
  'werewolf',
  'necromancer',
  'bilinguist',
];
const HIDDEN = ['gourmand', 'phoenix'];
// Picker order once the hidden pair joins the regular ten.
const FULL_ROSTER = [
  'runner',
  'shotcaller',
  'purgamist',
  'pathfinder',
  'tracer',
  'gourmand',
  'farmer',
  'empty-armor',
  'werewolf',
  'necromancer',
  'bilinguist',
  'phoenix',
];

function metaWith(characters: string[]): Record<string, unknown> {
  return { unlockVersion: 2, characters };
}

async function boot(
  meta: Record<string, unknown>,
  state?: ReturnType<typeof game.newRun>['state'],
): Promise<HTMLElement> {
  stopAppIntervals();
  localStorage.clear();
  localStorage.setItem(META_KEY, JSON.stringify(meta));
  if (state) localStorage.setItem(RUN_KEY, game.serialize(state));
  document.body.innerHTML = '<div id="app"></div>';
  vi.resetModules();
  await import('../src/ui/app');
  const root = document.getElementById('app') as HTMLElement;
  if (state) root.querySelector<HTMLElement>('[data-action="resume"]')!.click();
  return root;
}

const cardIds = (root: HTMLElement): string[] => [...root.querySelectorAll<HTMLElement>('.character-card')]
  .map((card) => card.dataset.id!);
const thumbIds = (root: HTMLElement): string[] => [...root.querySelectorAll<HTMLElement>('.character-strip-thumb')]
  .map((thumb) => thumb.dataset.id!);

beforeEach(() => {
  stopAppIntervals();
  localStorage.clear();
  document.body.innerHTML = '';
  vi.resetModules();
});

afterEach(() => {
  stopAppIntervals();
});

afterAll(() => {
  stopAppIntervals();
  window.setInterval = realSetInterval;
});

describe('hidden late-roster characters', () => {
  it('hides The Gourmand and The Phoenix while any regular character is still locked', async () => {
    // One regular character (The Bilinguist) is still locked; even though the
    // hidden pair are already unlocked, neither may show up yet.
    const root = await boot(metaWith([
      ...REGULAR.filter((id) => id !== 'bilinguist'),
      ...HIDDEN,
    ]));

    expect(cardIds(root)).toEqual(REGULAR);
    expect(thumbIds(root)).toEqual(REGULAR);
    for (const id of HIDDEN) {
      expect(root.querySelector(`.character-card[data-id="${id}"]`)).toBeNull();
      expect(root.querySelector(`.character-strip-thumb[data-id="${id}"]`)).toBeNull();
    }
    const locked = [...root.querySelectorAll<HTMLElement>('.character-card.locked')];
    expect(locked.map((card) => card.dataset.id)).toEqual(['bilinguist']);

    root.querySelector<HTMLElement>('[data-action="character-prev"]')!.click();
    expect(root.querySelector<HTMLElement>('.character-strip-thumb.is-centered')?.dataset.id)
      .toBe('bilinguist');
  });

  it('reveals both as locked hints once the other ten are unlocked', async () => {
    const root = await boot(metaWith(REGULAR));

    expect(cardIds(root)).toEqual(FULL_ROSTER);
    expect(thumbIds(root)).toEqual(FULL_ROSTER);

    const gourmand = root.querySelector<HTMLButtonElement>('.character-card[data-id="gourmand"]')!;
    const phoenix = root.querySelector<HTMLButtonElement>('.character-card[data-id="phoenix"]')!;
    expect(gourmand.classList.contains('locked')).toBe(true);
    expect(gourmand.disabled).toBe(true);
    expect(gourmand.textContent).toContain('Eat 3 Double Cheeseburgers');
    expect(phoenix.classList.contains('locked')).toBe(true);
    expect(phoenix.disabled).toBe(true);
    expect(phoenix.textContent).toContain('Die on the final floor');

    root.querySelector<HTMLElement>('[data-action="character-prev"]')!.click();
    expect(root.querySelector<HTMLElement>('.character-strip-thumb.is-centered')?.dataset.id)
      .toBe('phoenix');
    expect(root.querySelector<HTMLElement>('.character-hero')?.dataset.id).toBe('phoenix');
    expect(root.querySelector<HTMLElement>('.character-hero')?.classList.contains('locked')).toBe(true);
  });

  it('lets a fully unlocked roster select and start as either hidden character', async () => {
    const root = await boot(metaWith([...REGULAR, ...HIDDEN]));

    const phoenixCard = root.querySelector<HTMLButtonElement>('.character-card[data-id="phoenix"]')!;
    expect(phoenixCard.classList.contains('locked')).toBe(false);
    expect(phoenixCard.disabled).toBe(false);

    const phoenixThumb = root.querySelector<HTMLElement>('.character-strip-thumb[data-id="phoenix"]')!;
    phoenixThumb.click();
    expect(root.querySelector<HTMLElement>('.character-hero')?.dataset.id).toBe('phoenix');
    expect(root.querySelector<HTMLElement>('.character-current')?.textContent).toBe('The Phoenix');
    expect(root.querySelector<HTMLImageElement>('.character-hero-art.painted')?.getAttribute('src'))
      .toContain('/portraits/phoenix/angry.webp');

    const gourmandThumb = root.querySelector<HTMLElement>('.character-strip-thumb[data-id="gourmand"]')!;
    gourmandThumb.click();
    expect(root.querySelector<HTMLElement>('.character-current')?.textContent).toBe('The Gourmand');
    expect(root.querySelector<HTMLImageElement>('.character-hero-art.painted')?.getAttribute('src'))
      .toContain('/portraits/gourmand/smug.webp');

    root.querySelector<HTMLElement>('.character-strip-thumb[data-id="phoenix"]')!.click();
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    const saved = localStorage.getItem(RUN_KEY);
    expect(saved).not.toBeNull();
    expect(game.deserialize(saved!)?.character).toBe('phoenix');
  });

  it('falls back to The Soldier if a hidden character was selected from an older save', async () => {
    const { state } = game.newRun({ seed: 'hidden-selected-fallback', character: 'gourmand' });
    const root = await boot(
      metaWith([...REGULAR.filter((id) => id !== 'bilinguist'), 'gourmand']),
      state,
    );

    root.querySelector<HTMLElement>('[data-action="abandon"]')!.click();
    root.querySelector<HTMLElement>('[data-action="confirm-accept"]')!.click();

    expect(root.querySelector<HTMLElement>('.character-current')?.textContent).toBe('The Soldier');
    expect(root.querySelector<HTMLElement>('.character-hero')?.dataset.id).toBe('runner');
    expect(cardIds(root)).toEqual(REGULAR);
    expect(root.querySelector('.character-card[data-id="gourmand"]')).toBeNull();
  });
});
