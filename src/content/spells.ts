import { defineSpell, type SpellDef } from '../core/types';

export const SPELLS: SpellDef[] = [
  defineSpell({
    id: 'time-freeze',
    name: 'Time Freeze',
    description: 'Get a free guess that ignores vision curses. It doesn\'t count towards the number of guesses for certain items. Freeze the clock until your next guess.',
    price: 7,
    usable: 'round',
    cast: () => [{ type: 'freezeUntilGuess' }],
  }),
  defineSpell({
    id: 'omen',
    name: 'Omen',
    description: 'Reveal one guaranteed yellow letter in the answer.',
    price: 5,
    usable: 'round',
    cast: () => [{ type: 'revealYellow' }],
  }),
  defineSpell({
    id: 'heal',
    name: 'Heal',
    description: 'Gain +1 max HP, then heal half of your max HP.',
    price: 6,
    usable: 'any',
    cast: () => [
      { type: 'maxHp', delta: 1 },
      { type: 'healPercent', percent: 50 },
    ],
  }),
  defineSpell({
    id: 'restore',
    name: 'Restore',
    description: 'Refill armor, clear the blacklist, and ignore vision curses (including hidden positions) for the rest of the round.',
    price: 6,
    usable: 'any',
    cast: () => [
      { type: 'clearBlacklist' },
      { type: 'refillArmor' },
      { type: 'disableVisionThisRound' },
    ],
  }),
  defineSpell({
    id: 'immunity',
    name: 'Immunity',
    description: 'The next hurting guess deals no damage, and guesses stay Immune to damage for 4 seconds after.',
    price: 7,
    usable: 'round',
    cast: () => [{ type: 'immunity', guesses: 1 }],
  }),
  defineSpell({
    id: 'phone-friend',
    name: 'Phone a Friend',
    description: 'He says a one-, two-, or three-word catchphrase.',
    price: 8,
    usable: 'round',
    cast: () => [
      { type: 'addTime', ms: 5_000 },
      { type: 'friendGuesses', count: 2 },
    ],
  }),
];

export const SPELL_BY_ID = new Map(SPELLS.map((s) => [s.id, s]));
