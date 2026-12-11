import { defineItem as defineItemBase, type Effect, type ItemCtx, type ItemDef, type ItemTag } from '../core/types';
import { rngInt, rngPick } from '../core/rng';
import { isAllAbsent, sharedLetters, truthCounts } from '../core/score';
import { FOODS } from './foods';
import { SPELLS } from './spells';

const ITEM_TAG_MAP: Record<string, ItemTag[]> = {
  'early-bird': ['gold', 'time'],
  'hat-trick': ['gold', 'guess'],
  'brace': ['armor', 'guess'],
  'bloom': ['guess'],
  'four-leaf-clover': ['spell', 'food'],
  'head-start': ['time', 'armor'],
  'scattershot': ['guess', 'spell'],
  'grey-market': ['gold', 'vision', 'guess'],
  'encore': ['guess'],
  'compound-interest': ['gold'],
  'midas-touch': ['gold'],
  'photosynthesis': ['guess'],
  'adrenaline': ['armor'],
  'placebo': ['guess'],
  'siphon': ['spell'],
  'gourmand': ['spell', 'food'],
  'spellbook': ['spell', 'gold'],
  'trophy-hunter': ['curse'],
  'necronomicon': ['spell', 'curse'],
  'momentum': ['guess', 'armor'],
  'ballast': ['guess'],
  'understudy': ['guess', 'spell'],
  'ultra-instinct': ['guess', 'armor'],
  'muscle-memory': ['guess'],
  firebreak: ['guess', 'armor'],
  'phoenix-ashes': ['guess', 'gold'],
  'h-and-p': ['guess'],
  'zed-plate': ['guess', 'armor'],
  'gilded': ['guess', 'gold'],
  'x-marks': ['guess', 'gold', 'armor'],
  'black-market-ledger': ['spell', 'gold'],
  'fast-learner': ['time', 'guess'],
  'untouchable': ['spell', 'armor'],
  'spellhoarder': ['spell'],
  'loose-tongue': ['guess'],
  'mimic-mouth': ['guess', 'spell'],
  'vowel-tithe': ['spell', 'vision'],
  'second-hand': ['spell'],
  'engine': ['spell'],
  'combustion-engine': ['spell'],
  'genie-summon': ['guess', 'spell'],
  'cracked-orb': ['spell'],
  'sticky-fingers': ['spell', 'gold'],
  'nest-egg': ['gold'],
  'waste-basket': ['gold', 'spell'],
  'field-kit': ['vision'],
  'doggy-bag': ['vision', 'food'],
  'curseblade': ['guess', 'curse'],
  'long-fuse': ['guess'],
  'pen-club': ['guess', 'gold'],
  'trailblazer': ['guess', 'gold', 'vision'],
  'bulwark': ['armor', 'spell'],
  'ricochet': ['armor', 'guess'],
  'guardian-angel': ['spell', 'armor'],
  'scrap-collector': ['armor', 'gold'],
  'boss-aegis': ['curse', 'armor'],
  'spellplate': ['spell', 'armor'],
  'mending-plate': ['armor'],
  onion: ['guess'],
  beets: ['guess'],
  chard: ['guess'],
  'growth-chart': ['spell'],
  'stopped-clock': ['time'],
  'time-lattice': ['time', 'spell'],
  'frozen-durian': ['food', 'time', 'guess'],
  'omen-loom': ['spell', 'vision'],
  'ward-engine': ['spell', 'armor'],
  'second-skin': ['armor'],
  'double-blind': ['guess', 'vision'],
  'green1': ['guess', 'vision'],
  'coupon-book': ['gold'],
  'contrapuntal': ['spell'],
  'trophy-room': ['curse'],
  'loyalty-card': ['gold'],
  'bookend': ['guess', 'gold'],
  'last-cast': ['spell'],
  'empty-hand': ['spell'],
  'empty-armor': ['spell', 'armor'],
  'empty-orb': ['spell', 'vision'],
  'empty-phone': ['spell'],
  'solo-note': ['guess', 'spell'],
  'off-road': ['guess', 'spell'],
  'detour': ['guess'],
  'dark-echo': ['guess'],
  'black-eye': ['guess', 'armor'],
  'turtle-shell': ['armor'],
  'palindrome': ['guess'],
  'crisis-15': ['guess'],
  'shellshock': ['armor', 'guess'],
  'echo-chamber': ['spell', 'guess'],
  'panic-button': ['spell'],
  'wild-magic': ['spell', 'guess'],
  'empty-mouth': ['spell', 'guess'],
  'clean-slate': ['guess', 'armor'],
  'growth-spurt': ['guess'],
  'tally-lens': ['vision'],
  'meal-timer': ['food', 'time'],
  'oracle-skull': ['spell', 'vision'],
  'thorn-crown': ['armor', 'spell'],
  'phoenix-egg': ['spell'],
  'heartstone': ['spell'],
  'speed-dial': ['spell'],
  'chrono-anchor': ['time'],
  'vowel-sigil': ['spell', 'vision'],
  'counterweight': ['armor', 'gold'],
  'acquired-taste': ['food'],
  'potluck': ['food'],
  'evil-parrot': ['guess', 'gold'],
  'piggy-bank': ['gold'],
  'red-amulet': ['lore'],
  'silver-key': ['lore'],
  'nonsensical-map': ['lore'],
};

const defineItem = (def: ItemDef): ItemDef => defineItemBase({
  ...def,
  tags: ITEM_TAG_MAP[def.id] ?? [],
});

/** The Farmer's three word charms share one rule set. */
function wordCharm(id: string, name: string, word: string): ItemDef {
  return defineItem({
    id,
    name,
    description: `Guesses ${word.toUpperCase()} at round start. Starts at 3g sell value; +1g per shop visit.`,
    price: 0,
    kind: 'gear',
    unique: true,
    noSpawn: true,
    initial: { shops: 0 },
    sellValue: (ctx) => 3 + (ctx.self.data.shops ?? 0),
    dynamicDescription: (data) =>
      `Guesses ${word.toUpperCase()} at round start. Sells for ${3 + (data.shops ?? 0)}g.`,
    on: {
      onShopOpen: () => [{ type: 'grow', stat: 'shops', by: 1 }],
      onRoundStart: () => [{ type: 'autoGuess', word }],
    },
  });
}

const SPELL_BITS: Record<string, number> = {
  'time-freeze': 1,
  omen: 2,
  heal: 4,
  restore: 8,
  immunity: 16,
  'phone-friend': 32,
};

const FOOD_BITS = new Map(FOODS.map((food, index) => [food.id, index]));

/** Things the parrot says instead of giving a clue. */
export const PARROT_REFUSALS = [
  'Squawk! Another cracker!',
  'buy me another cracker, then maybe I\'ll tell you',
  'Cracker first. Words later.',
  'Squawk! No cracker, no clue.',
  'Another cracker, or the word stays mine.',
] as const;

/** Evil Parrot: schedule the next suggestion 30–60 seconds out, plus 1s per past suggestion. */
function parrotSchedule(ctx: ItemCtx, extraSuggestions = 0): Effect[] {
  const elapsed = ctx.state.round?.elapsedMs ?? 0;
  const count = (ctx.self.data._suggestions ?? 0) + extraSuggestions;
  const delay = (30 + count) * 1_000 + rngInt(ctx.state, 30_001);
  return [{ type: 'setItemData', stat: 'readyAt', value: elapsed + delay }];
}

function parrotRoundReset(ctx: ItemCtx): Effect[] {
  return [
    { type: 'setItemData', stat: '_roundHints', value: 0 },
    ...parrotSchedule(ctx),
  ];
}

/** Frozen Durian: one Time Freeze for every three eats or solves. */
function everyThreeFoodsOrSolves(self: { data: Record<string, number> }): Effect[] {
  const total = (self.data.eaten ?? 0) + 1;
  const freezes = Math.floor(total / 3);
  return [
    { type: 'setItemData', stat: 'eaten', value: total % 3 },
    ...Array.from({ length: freezes }, () => ({
      type: 'giveSpell' as const,
      spell: 'time-freeze' as const,
    })),
  ];
}

const MYTHOS_WORDS = [
  'ryleh', 'cthul', 'dagon', 'nyarl', 'azath', 'tsath', 'hypno',
  'elder', 'abyss', 'omens', 'sigil', 'ghoul', 'spawn', 'crawl',
  'dread', 'night', 'chaos', 'lunar', 'haunt', 'runes',
] as const;

/** Fed thresholds: 0, 13, 39, 79, 129, 189, 259. */
export function necronomiconTier(fed: number): number {
  if (fed >= 259) return 6;
  if (fed >= 189) return 5;
  if (fed >= 129) return 4;
  if (fed >= 79) return 3;
  if (fed >= 39) return 2;
  if (fed >= 13) return 1;
  return 0;
}

function necroProc(text: string): Effect {
  return { type: 'proc', text };
}

/**
 * The book's random gift pool. Tiers 5 and 6 add no new outcomes; they only
 * make the existing numbers bigger.
 */
export function necronomiconPool(tier: number): Effect[][] {
  const scale = tier;
  const reveal = 1 + Math.floor(tier / 2);
  const armor = 1 + Math.floor(tier / 2);
  const ruleOut = 3 + tier;
  const whisperChoices: Effect[][] = MYTHOS_WORDS.map((word) => [
    necroProc(`Whisper — autoguess ${word.toUpperCase()}.`),
    { type: 'autoGuess', word },
  ]);
  const twinChoices: Effect[][] = [];
  for (let first = 0; first < MYTHOS_WORDS.length; first++) {
    for (let second = first + 1; second < MYTHOS_WORDS.length; second++) {
      const a = MYTHOS_WORDS[first];
      const b = MYTHOS_WORDS[second];
      twinChoices.push([
        necroProc(`Twin Whispers — autoguess ${a.toUpperCase()} and ${b.toUpperCase()}.`),
        { type: 'autoGuess', word: a },
        { type: 'autoGuess', word: b },
      ]);
    }
  }
  const whisper = (): Effect[] => [
    { type: 'randomChoice', options: whisperChoices },
  ];
  const twin = (): Effect[] => [
    { type: 'randomChoice', options: twinChoices },
  ];
  const options: Effect[][] = [];

  // Both autoguess gifts are deliberately three times as likely as the rest.
  for (let index = 0; index < 3; index++) options.push(whisper());
  for (let index = 0; index < 3; index++) options.push(twin());

  options.push(
    [necroProc('Omen — a yellow letter surfaces.'), { type: 'castSpell', spell: 'omen' }],
    [
      necroProc('Twin Omens — two yellow letters surface.'),
      { type: 'castSpell', spell: 'omen' },
      { type: 'castSpell', spell: 'omen' },
    ],
    [
      necroProc(`Coinpurse — ${5 + 2 * scale} gold.`),
      { type: 'gold', amount: 5 + 2 * scale },
    ],
    [
      necroProc('Mend — heal to full and refill armor.'),
      { type: 'healMissingPercent', percent: 100 },
      { type: 'refillArmor' },
    ],
    [
      necroProc(`Glimpse — reveal ${reveal} letter${reveal === 1 ? '' : 's'}.`),
      { type: 'revealRandom', count: reveal },
    ],
    [
      necroProc(`Unwrite — rule out ${ruleOut} letters.`),
      { type: 'revealAbsent', count: ruleOut },
    ],
    [necroProc('Wild Spark — cast a random spell.'), { type: 'castSpell', spell: 'random' }],
  );

  if (tier >= 1) {
    options.push(
      [necroProc('Second Chance — +1 free guess.'), { type: 'freeGuesses', count: 1 }],
      [necroProc('Freeze — the clock stops.'), { type: 'castSpell', spell: 'time-freeze' }],
      [
        necroProc('Twin Immunity — cast Immunity twice.'),
        { type: 'castSpell', spell: 'immunity' },
        { type: 'castSpell', spell: 'immunity' },
      ],
      [necroProc(`Growth — +${1 + scale} max HP.`), { type: 'maxHp', delta: 1 + scale }],
      [necroProc(`Plating — +${armor} max armor.`), { type: 'maxArmor', delta: armor }],
      [necroProc('Feast — eat something.'), { type: 'eatRandom' }],
    );
  }

  if (tier >= 2) {
    options.push(
      [necroProc('Permanent Glimpse — learn a letter for good.'), { type: 'revealPermanentRandom' }],
      [necroProc('Erasure — purge a letter.'), { type: 'purgeRandomLetter' }],
      [
        necroProc(`Windfall — ${8 + 4 * scale} gold.`),
        { type: 'gold', amount: 8 + 4 * scale },
      ],
      [
        necroProc(`Counting House — counts for ${2 + scale} rounds.`),
        { type: 'visionCounts', rounds: 2 + scale },
      ],
      [
        necroProc('Blood Price — the book takes its cut.'),
        { type: 'damage', amount: 2 + scale, ignoreArmor: true },
        { type: 'castSpell', spell: 'random' },
        { type: 'castSpell', spell: 'random' },
      ],
    );
  }

  if (tier >= 3) {
    options.push(
      [necroProc('Extra Pocket — +1 item slot.'), { type: 'slots', delta: 1 }],
      [necroProc('Rare item — a rare treasure.'), { type: 'addRandomRelic' }],
      [necroProc('Unburden — a curse lifts.'), { type: 'removeRandomCurse', chancePct: 100 }],
      [necroProc('Bloom of Flesh — max HP doubles.'), { type: 'maxHpMultiply', factor: 2 }],
    );
  }

  if (tier >= 4) {
    options.push([
      necroProc('Cursed Bargain — a rare item and a curse.'),
      { type: 'addRandomRelic' },
      { type: 'addRandomCurse' },
    ]);
  }

  return options;
}

function popcount(value: number): number {
  let count = 0;
  while (value) {
    value &= value - 1;
    count++;
  }
  return count;
}

export const ITEMS: ItemDef[] = [
  defineItem({
    id: 'early-bird',
    name: 'Early Bird',
    description: 'Solve in under a minute: gain 2 gold. +1 more gold each time this triggers.',
    price: 6,
    kind: 'gear',
    timerInterest: true,
    initial: { gold: 2 },
    on: {
      onSolve: (ctx, p) =>
        p.elapsedMs < 60_000
          ? [
              { type: 'gold', amount: ctx.self.data.gold },
              { type: 'grow', stat: 'gold', by: 1 },
            ]
          : [],
    },
  }),
  defineItem({
    id: 'hat-trick',
    name: 'Hat Trick',
    description: 'Solve in 3 player guesses: gain 1 gold. +1 more gold each time this triggers.',
    dynamicDescription: (data) =>
      `Solve in 3 player guesses: gain ${data.gold ?? 1} gold. +1 more gold each time this triggers.`,
    price: 9,
    kind: 'gear',
    initial: { gold: 1 },
    on: {
      onSolve: (ctx, p) =>
        p.guesses <= 3
          ? [
              { type: 'gold', amount: ctx.self.data.gold },
              { type: 'grow', stat: 'gold', by: 1 },
            ]
          : [],
    },
  }),
  defineItem({
    id: 'brace',
    name: 'Brace',
    description: 'Solve in 3 player guesses: +1 max armor.',
    price: 6,
    kind: 'gear',
    on: {
      onSolve: (_ctx, p) => (p.guesses <= 3 ? [{ type: 'maxArmor', delta: 1 }] : []),
    },
  }),
  defineItem({
    id: 'bloom',
    name: 'Bloom',
    description: 'Solve in 3 player guesses: +3 max HP. +1 more each time.',
    dynamicDescription: (data) =>
      `Solve in 3 player guesses: +${data.hp ?? 3} max HP. +1 more each time.`,
    price: 7,
    kind: 'gear',
    initial: { hp: 3 },
    on: {
      onSolve: (ctx, p) =>
        p.guesses <= 3
          ? [
              { type: 'maxHp', delta: ctx.self.data.hp },
              { type: 'grow', stat: 'hp', by: 1 },
            ]
          : [],
    },
  }),
  defineItem({
    id: 'four-leaf-clover',
    name: 'Four-Leaf Clover',
    description: '20% chance of a random spell when you eat or cast.',
    price: 9,
    kind: 'gear',
    on: {
      onEat: () => [{ type: 'giveSpell', spell: 'random', chancePct: 20 }],
      onSpellCast: () => [{ type: 'giveSpell', spell: 'random', chancePct: 20 }],
    },
  }),
  defineItem({
    id: 'head-start',
    name: 'Head Start',
    description: 'The first 7s of each round: Immune to damage. Your free guess is still spent by the first guess.',
    price: 14,
    kind: 'gear',
    rarity: 'rare',
    on: {
      onRoundStart: () => [{ type: 'timedImmunity', ms: 7_000 }],
    },
  }),
  defineItem({
    id: 'scattershot',
    name: 'Scattershot',
    description: 'Once per round: a player guess sharing no letters with the previous guess autocasts a free random spell.',
    price: 10,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || !p.previous || p.guess.by !== 'player') return [];
        if (sharedLetters(p.guess.word, p.previous.word) > 0) return [];
        return [
          { type: 'castSpell', spell: 'random' },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'grey-market',
    name: 'Grey Market',
    description: 'Every all-grey guess pays 2 gold — regardless of vision curses.',
    price: 7,
    kind: 'gear',
    on: {
      onGuessScored: (_ctx, p) =>
        isAllAbsent(p.guess.truth) ? [{ type: 'gold', amount: 2 }] : [],
    },
  }),
  defineItem({
    id: 'encore',
    name: 'Encore',
    description: 'Round start: autoguess the last solved answer.',
    price: 7,
    kind: 'gear',
    appearanceWeight: 3,
    unique: true,
    on: {
      onRoundStart: (ctx) => {
        const answer = ctx.state.lastAnswer;
        if (!answer) return [];
        if (ctx.state.blacklist.includes(answer)) return [];
        return [{ type: 'autoGuess', word: answer }];
      },
    },
  }),
  defineItem({
    id: 'compound-interest',
    name: 'Compound Interest',
    description: 'On solve: gain 10% of your current gold, up to 10 gold.',
    price: 4,
    kind: 'gear',
    on: {
      onSolve: (ctx) => [
        { type: 'gold', amount: Math.min(10, Math.ceil(ctx.state.gold * 0.1)) },
      ],
    },
  }),
  defineItem({
    id: 'midas-touch',
    name: 'Midas Touch',
    description: 'Every gold gain: 30% chance to double it.',
    price: 12,
    kind: 'gear',
    goldDoubleChance: 30,
  }),
  defineItem({
    id: 'photosynthesis',
    name: 'Photosynthesis',
    description: 'On solve: +2 max HP and heal 20% max HP.',
    price: 10,
    kind: 'gear',
    on: {
      onSolve: () => [
        { type: 'maxHp', delta: 2 },
        { type: 'healPercent', percent: 20 },
      ],
    },
  }),
  defineItem({
    id: 'adrenaline',
    name: 'Adrenaline',
    description: 'When HP drops below 50%: +3 max HP and +1 max armor. Re-arms after healing above 50%.',
    price: 10,
    kind: 'gear',
    initial: { armed: 1 },
    onAcquire: (ctx) => [{
      type: 'setItemData',
      stat: 'armed',
      value: ctx.state.hp >= ctx.state.maxHp / 2 ? 1 : 0,
    }],
    on: {
      onDamageTaken: (ctx) => {
        if (!ctx.self.data.armed) return [];
        if (ctx.state.hp >= ctx.state.maxHp / 2) return [];
        return [
          { type: 'setItemData', stat: 'armed', value: 0 },
          { type: 'maxHp', delta: 3 },
          { type: 'maxArmor', delta: 1 },
        ];
      },
      onHeal: (ctx) => {
        if (ctx.self.data.armed || ctx.state.hp < ctx.state.maxHp / 2) return [];
        return [{ type: 'setItemData', stat: 'armed', value: 1 }];
      },
      onRoundStart: (ctx) => {
        const armed = ctx.state.hp >= ctx.state.maxHp / 2 ? 1 : 0;
        return ctx.self.data.armed === armed
          ? []
          : [{ type: 'setItemData', stat: 'armed', value: armed }];
      },
    },
  }),
  defineItem({
    id: 'placebo',
    name: 'Placebo',
    description: 'Any guess, including an autoguess: heal 1 HP.',
    price: 4,
    kind: 'gear',
    on: {
      onGuessScored: () => [{ type: 'heal', amount: 1 }],
    },
  }),
  defineItem({
    id: 'siphon',
    name: 'Siphon',
    description: 'Casting a spell that isn\'t Heal: 40% chance to autocast a free Heal.',
    price: 8,
    kind: 'gear',
    on: {
      onSpellCast: (_ctx, p) =>
        p.spell === 'heal' ? [] : [{ type: 'castSpell', spell: 'heal', chancePct: 40 }],
    },
  }),
  defineItem({
    id: 'gourmand',
    name: 'Gourmand',
    description: 'On spell cast or food eaten: +1 max HP.',
    price: 8,
    kind: 'gear',
    on: {
      onEat: () => [{ type: 'maxHp', delta: 1 }],
      onSpellCast: () => [{ type: 'maxHp', delta: 1 }],
    },
  }),
  defineItem({
    id: 'spellbook',
    name: 'Spellbook',
    description: 'Spell cast: +1 gold.',
    price: 4,
    kind: 'gear',
    on: {
      onSpellCast: () => [{ type: 'gold', amount: 1 }],
    },
  }),
  defineItem({
    id: 'trophy-hunter',
    name: 'Curse Collector',
    description: 'Whenever you gain a curse: Gain 6 max HP and heal 6.',
    price: 9,
    kind: 'gear',
    on: {
      onCurseGained: () => [
        { type: 'maxHp', delta: 6 },
        { type: 'heal', amount: 6 },
      ],
    },
  }),
  defineItem({
    id: 'necronomicon',
    name: 'Necronomicon',
    description: 'Use during a fight: gain a random gift. The book grows stronger whenever you lose max HP. Once per round. Its whispers still take 13% max HP.',
    price: 13,
    kind: 'gear',
    rarity: 'rare',
    initial: { fed: 0, _uses: 0, _idleMs: 0, _whisperUsed: 0 },
    useOnlyInRound: true,
    onUse: (ctx) => {
      if (!ctx.self.equipped) {
        return [{ type: 'message', text: 'Equip the book first.' }];
      }
      if (ctx.state.phase !== 'round' || !ctx.state.round) {
        return [{ type: 'message', text: 'The book only answers during a fight.' }];
      }
      if ((ctx.self.data._uses ?? 0) >= 1) {
        return [{ type: 'message', text: 'The book is silent until next round.' }];
      }
      const fed = ctx.self.data.fed ?? ctx.self.data.paid ?? 0;
      return [
        { type: 'setItemData', stat: '_uses', value: 1 },
        { type: 'randomChoice', options: necronomiconPool(necronomiconTier(fed)) },
      ];
    },
    on: {
      onRoundStart: () => [
        { type: 'setItemData', stat: '_uses', value: 0 },
        { type: 'setItemData', stat: '_idleMs', value: 0 },
        { type: 'setItemData', stat: '_whisperUsed', value: 0 },
      ],
      onGuessScored: (ctx, p) => (p.guess.by === 'player'
        ? [
            { type: 'setItemData', stat: '_idleMs', value: 0 },
            { type: 'setItemData', stat: '_whisperUsed', value: 0 },
          ]
        : []),
      onMaxHpChanged: (ctx, p) => {
        if (p.delta >= 0) return [];
        const fed = (ctx.self.data.fed ?? ctx.self.data.paid ?? 0) - p.delta;
        return [{ type: 'setItemData', stat: 'fed', value: fed }];
      },
      onTimerTick: (ctx, p) => {
        if (!ctx.state.round) return [];
        const idle = (ctx.self.data._idleMs ?? 0) + p.dtMs;
        if ((ctx.self.data._whisperUsed ?? 0) > 0 || idle < 66_000) {
          return [{ type: 'setItemData', stat: '_idleMs', value: idle }];
        }
        return [
          { type: 'setItemData', stat: '_idleMs', value: idle },
          { type: 'setItemData', stat: '_whisperUsed', value: 1 },
          { type: 'parrotSuggest', source: 'necronomicon' },
        ];
      },
    },
  }),
  defineItem({
    id: 'momentum',
    name: 'Momentum',
    description: 'Every 8 player guesses: +1 max armor.',
    price: 10,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { guesses: 0 },
    on: {
      onGuessScored: (ctx, p) => {
        if (p.guess.by !== 'player') return [];
        const next = ctx.self.data.guesses + 1;
        return [
          { type: 'grow', stat: 'guesses', by: 1 },
          ...(next % 8 === 0 ? [{ type: 'maxArmor' as const, delta: 1 }] : []),
        ];
      },
    },
  }),
  defineItem({
    id: 'ballast',
    name: 'Ballast',
    description: 'Whenever you autoguess: +3 max HP.',
    price: 10,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.by === 'friend' ? [{ type: 'maxHp', delta: 3 }] : [],
    },
  }),
  defineItem({
    id: 'understudy',
    name: 'Understudy',
    description: 'The first time you autoguess each round: gain 1 Restore.',
    price: 7,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || p.guess.by !== 'friend') return [];
        return [
          { type: 'giveSpell', spell: 'restore' },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'ultra-instinct',
    name: 'Ultra Instinct',
    description: 'Whenever you autoguess: +1 armor.',
    price: 23,
    kind: 'gear',
    rarity: 'rare',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.by === 'friend' ? [{ type: 'armor', delta: 1 }] : [],
    },
  }),
  defineItem({
    id: 'muscle-memory',
    name: 'Muscle Memory',
    description: 'Whenever you autoguess or overheal: +2 max HP.',
    price: 14,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.by === 'friend' ? [{ type: 'maxHp', delta: 2 }] : [],
      onOverheal: () => [{ type: 'maxHp', delta: 2 }],
    },
  }),
  defineItem({
    id: 'firebreak',
    name: 'Firebreak',
    description: 'Damage is reduced by 1 for each green or yellow letter in the current guess.',
    price: 0,
    kind: 'gear',
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
    modifyDamage: ({ state }, amount) => {
      const latest = state.round?.guesses[state.round.guesses.length - 1];
      if (!latest) return amount;
      const marked = latest.truth.reduce(
        (sum, tile) => sum + (tile === 'correct' || tile === 'present' ? 1 : 0),
        0,
      );
      return Math.max(0, amount - marked);
    },
  }),
  defineItem({
    id: 'phoenix-ashes',
    name: 'Phoenix Ashes',
    description: 'Solving at 1 HP heals to full and gains 2 gold for each time this item has triggered.',
    price: 0,
    kind: 'gear',
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
    initial: { triggers: 0 },
    on: {
      onSolve: (ctx) => {
        if (ctx.state.hp !== 1) return [];
        const triggers = (ctx.self.data.triggers ?? 0) + 1;
        return [
          { type: 'setItemData', stat: 'triggers', value: triggers },
          { type: 'setHpToMax' },
          { type: 'gold', amount: triggers * 2 },
        ];
      },
    },
  }),
  defineItem({
    id: 'h-and-p',
    name: 'H&P',
    description: 'Any guess with H or P: +1 max HP and heal 1.',
    price: 11,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onGuessScored: (_ctx, p) => {
        const word = p.guess.word;
        if (!word.includes('h') && !word.includes('p')) return [];
        return [
          { type: 'maxHp', delta: 1 },
          { type: 'heal', amount: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'zed-plate',
    name: 'Zed Plate',
    description: 'A player guess with Z: +1 max armor.',
    price: 9,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.by === 'player' && p.guess.word.includes('z')
          ? [{ type: 'maxArmor', delta: 1 }]
          : [],
    },
  }),
  defineItem({
    id: 'gilded',
    name: 'Gilded',
    description: 'A player guess with G: +1 gold.',
    price: 9,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.by === 'player' && p.guess.word.includes('g')
          ? [{ type: 'gold', amount: 1 }]
          : [],
    },
  }),
  defineItem({
    id: 'x-marks',
    name: 'X Marks',
    description: 'A player guess with X: +1 gold and +1 max armor.',
    price: 10,
    kind: 'gear',
    rarity: 'rare',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.by === 'player' && p.guess.word.includes('x')
          ? [
            { type: 'gold', amount: 1 },
            { type: 'maxArmor', delta: 1 },
          ]
          : [],
    },
  }),
  defineItem({
    id: 'black-market-ledger',
    name: 'Black Market Ledger',
    description: 'Shop purchase or event: 50% chance of a random spell.',
    price: 8,
    kind: 'gear',
    on: {
      onPurchase: () =>
        [{ type: 'giveSpell', spell: 'random', chancePct: 50 }],
      onHappening: () =>
        [{ type: 'giveSpell', spell: 'random', chancePct: 50 }],
    },
  }),
  defineItem({
    id: 'fast-learner',
    name: 'Fast Learner',
    description: 'Solve in under a minute: Time Freeze.',
    price: 8,
    kind: 'gear',
    timerInterest: true,
    on: {
      onSolve: (_ctx, p) =>
        p.elapsedMs < 60_000 ? [{ type: 'giveSpell', spell: 'time-freeze' }] : [],
    },
  }),
  defineItem({
    id: 'untouchable',
    name: 'Untouchable',
    description: 'Solve without taking a hit: Restore.',
    price: 9,
    kind: 'gear',
    on: {
      onSolve: (_ctx, p) =>
        p.damageTaken === 0 ? [{ type: 'giveSpell', spell: 'restore' }] : [],
    },
  }),
  defineItem({
    id: 'spellhoarder',
    name: 'Panacea Pouch',
    description: 'Every 3rd spell cast: autocast a free Heal.',
    price: 9,
    kind: 'gear',
    initial: { casts: 0 },
    on: {
      onSpellCast: (ctx) => {
        const next = ctx.self.data.casts + 1;
        return [
          { type: 'grow', stat: 'casts', by: 1 },
          ...(next % 3 === 0 ? [{ type: 'castSpell' as const, spell: 'heal' as const }] : []),
        ];
      },
    },
  }),
  defineItem({
    id: 'loose-tongue',
    name: 'Loose Tongue',
    description: 'Any letters of the right length are a valid guess. Nonsense still scores, and this is the only way to guess an invalid word.',
    price: 12,
    kind: 'gear',
    rarity: 'uncommon',
    allowInvalidGuesses: true,
  }),

  // ── spell engines ───────────────────────────────────────────────────────
  // Passive items that turn a condition into a spell. Spells stack, so these
  // are the main way to build a real arsenal without a spell shelf.

  defineItem({
    id: 'mimic-mouth',
    name: 'Mimic Mouth',
    description: 'A wrong guess with 5 revealed letters: gain 5 gold and autocast a free random spell. Once per round.',
    price: 7,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used) return [];
        const solved = p.guess.word === ctx.state.round?.answer;
        if (solved) return [];
        return p.guess.truth.filter((tile) => tile !== 'absent').length >= 5
          ? [
              { type: 'gold', amount: 5 },
              { type: 'castSpell', spell: 'random' },
              { type: 'setItemData', stat: 'used', value: 1 },
            ]
          : [];
      },
    },
  }),
  defineItem({
    id: 'vowel-tithe',
    name: 'Vowel Tithe',
    description: 'Spell cast: 25% chance to autocast a free Omen.',
    price: 8,
    kind: 'gear',
    on: {
      onSpellCast: () => [{ type: 'castSpell', spell: 'omen', chancePct: 25 }],
    },
  }),
  defineItem({
    id: 'second-hand',
    name: 'Second Hand',
    description: 'Casting Time Freeze: 80% chance to autocast a free Heal. Casting Immunity: 80% chance to autocast a free Restore.',
    price: 8,
    kind: 'gear',
    on: {
      onSpellCast: (_ctx, p) => {
        if (p.spell === 'time-freeze') {
          return [{ type: 'castSpell', spell: 'heal', chancePct: 80 }];
        }
        if (p.spell === 'immunity') {
          return [{ type: 'castSpell', spell: 'restore', chancePct: 80 }];
        }
        return [];
      },
    },
  }),
  defineItem({
    id: 'engine',
    name: 'Counterclockwise',
    description: 'Casting Restore: 80% chance to autocast a free Time Freeze. Casting Heal: 80% chance to autocast a free Immunity.',
    price: 8,
    kind: 'gear',
    on: {
      onSpellCast: (_ctx, p) => {
        if (p.spell === 'restore') {
          return [{ type: 'castSpell', spell: 'time-freeze', chancePct: 80 }];
        }
        if (p.spell === 'heal') {
          return [{ type: 'castSpell', spell: 'immunity', chancePct: 80 }];
        }
        return [];
      },
    },
  }),
  defineItem({
    id: 'combustion-engine',
    name: 'Combustion Engine',
    description: 'After you autocast a spell: 25% chance to autocast a free random spell.',
    price: 10,
    kind: 'gear',
    rarity: 'rare',
    appearanceWeight: 3,
    on: {
      onSpellCast: (_ctx, p) =>
        p.auto && p.sourceItem !== 'combustion-engine'
          ? [{ type: 'castSpell', spell: 'random', chancePct: 25 }]
          : [],
    },
  }),
  defineItem({
    id: 'genie-summon',
    name: 'Genie Summon',
    description: 'After 3 total guesses each round: autocast a free random spell.',
    price: 8,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { guesses: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'guesses', value: 0 }],
      onGuessScored: (ctx) => {
        const next = ctx.self.data.guesses + 1;
        return [
          { type: 'grow', stat: 'guesses', by: 1 },
          ...(next === 3 ? [{ type: 'castSpell' as const, spell: 'random' as const }] : []),
        ];
      },
    },
  }),
  defineItem({
    id: 'cracked-orb',
    name: 'Cracked Orb',
    description: 'Each round: 25% chance to autocast a free random spell.',
    price: 9,
    kind: 'gear',
    on: {
      onRoundStart: () => [{ type: 'castSpell', spell: 'random', chancePct: 25 }],
    },
  }),
  defineItem({
    id: 'sticky-fingers',
    name: 'Sticky Fingers',
    description: 'Every 3rd shop purchase: +1 random spell.',
    price: 9,
    kind: 'gear',
    initial: { buys: 0 },
    on: {
      onPurchase: (ctx) => {
        const next = ctx.self.data.buys + 1;
        return [
          { type: 'grow', stat: 'buys', by: 1 },
          ...(next % 3 === 0 ? [{ type: 'giveSpell' as const, spell: 'random' as const }] : []),
        ];
      },
    },
  }),
  defineItem({
    id: 'nest-egg',
    name: 'Nest Egg',
    description: 'Visit a shop: +3 gold.',
    price: 4,
    kind: 'gear',
    on: { onShopOpen: () => [{ type: 'gold', amount: 3 }] },
  }),
  defineItem({
    id: 'waste-basket',
    name: 'Waste Basket',
    description: 'Selling an item: +1 gold, 25% chance of a spell.',
    price: 3,
    kind: 'gear',
    on: { onSell: () => [{ type: 'gold', amount: 1 }, { type: 'giveSpell', spell: 'random', chancePct: 25 }] },
  }),

  // ── engines ─────────────────────────────────────────────────────────────
  // Event-driven passives. Most wait on something another item, a spell or a
  // meal provides, so they do not pay out on a schedule every round.

  defineItem({
    id: 'field-kit',
    name: 'Field Kit',
    description: 'Round start: Rule Out 4 letters guaranteed not in the word.',
    price: 10,
    kind: 'gear',
    on: { onRoundStart: () => [{ type: 'revealAbsent', count: 4 }] },
  }),
  defineItem({
    id: 'doggy-bag',
    name: 'Doggy Bag',
    description: 'Round start: Rule Out 2 letters guaranteed not in the word. Eating food: Rule Out 1 more for the next 2 rounds.',
    price: 11,
    kind: 'gear',
    on: {
      onRoundStart: () => [{ type: 'revealAbsent', count: 2 }],
      onEat: () => [{ type: 'pendingAbsent', count: 1, rounds: 2 }],
    },
  }),
  defineItem({
    id: 'curseblade',
    name: 'Curseblade',
    description: 'Round start: autoguess a word that leaves only one possible answer. If no such clue exists, reroll the word and try again. Damage multiplier starts 3 guesses earlier.',
    price: 0,
    kind: 'gear',
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
    damageRampEarly: 3,
    on: {
      onRoundStart: () => [{ type: 'curseblade' }],
    },
  }),
  defineItem({
    id: 'long-fuse',
    name: 'Long Fuse',
    description: 'The damage multiplier starts 1 guess later.',
    price: 0,
    kind: 'gear',
    rarity: 'uncommon',
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
    damageRampEarly: -1,
  }),
  defineItem({
    id: 'pen-club',
    name: 'Pen Club',
    description: 'Guess a word that starts with PEN: gain 1-5 gold.',
    price: 15,
    kind: 'gear',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.word.startsWith('pen')
          ? [{
              type: 'randomChoice',
              options: [
                [{ type: 'gold', amount: 1 }],
                [{ type: 'gold', amount: 2 }],
                [{ type: 'gold', amount: 3 }],
                [{ type: 'gold', amount: 4 }],
                [{ type: 'gold', amount: 5 }],
              ],
            }]
          : [],
    },
  }),
  defineItem({
    id: 'trailblazer',
    name: 'Trailblazer',
    description: 'Round start: Reveal 2 letters. On first player guess: gain 1 gold for every 4 letters that have been revealed.',
    price: 7,
    kind: 'gear',
    on: {
      onRoundStart: () => [{ type: 'revealRandom', count: 2 }],
      onGuessScored: (ctx, p) => {
        if (p.guess.by !== 'player') return [];
        if ((ctx.state.round?.playerGuesses ?? 0) !== 1) return [];
        const revealed = Object.keys(ctx.state.round?.hints ?? {}).length;
        const gold = Math.floor(revealed / 4);
        return gold > 0 ? [{ type: 'gold', amount: gold }] : [];
      },
    },
  }),
  defineItem({
    id: 'bulwark',
    name: 'Bulwark',
    description: 'Every 11 damage blocked by armor: autocast a free random spell.',
    price: 8,
    kind: 'gear',
    initial: { blocked: 0 },
    on: {
      onDamageTaken: (ctx, p) => {
        if (p.armorUsed <= 0) return [];
        const total = ctx.self.data.blocked + p.armorUsed;
        const spells = Math.floor(total / 11);
        return [
          { type: 'setItemData', stat: 'blocked', value: total % 11 },
          ...Array.from({ length: spells }, () => ({ type: 'castSpell' as const, spell: 'random' as const })),
        ];
      },
    },
  }),
  defineItem({
    id: 'ricochet',
    name: 'Ricochet',
    description: 'Every 10 armor lost: autoguess a random word.',
    price: 7,
    kind: 'gear',
    initial: { lost: 0 },
    on: {
      onDamageTaken: (ctx, p) => {
        if (p.armorUsed <= 0) return [];
        const total = ctx.self.data.lost + p.armorUsed;
        const guesses = Math.floor(total / 10);
        return [
          { type: 'setItemData', stat: 'lost', value: total % 10 },
          ...Array.from({ length: guesses }, () => ({
            type: 'randomGuesses' as const,
            count: 1,
          })),
        ];
      },
    },
  }),
  defineItem({
    id: 'guardian-angel',
    name: 'Guardian Angel',
    description: 'After every 10 HP damage taken: autocast a free Immunity.',
    price: 8,
    kind: 'gear',
    initial: { taken: 0 },
    on: {
      onDamageTaken: (ctx, p) => {
        if (p.dealt <= 0 || !ctx.state.round) return [];
        const total = ctx.self.data.taken + p.dealt;
        const procs = Math.floor(total / 10);
        return [
          { type: 'setItemData', stat: 'taken', value: total % 10 },
          ...Array.from({ length: procs }, () => ({ type: 'immunity' as const, guesses: 1 })),
        ];
      },
    },
  }),
  defineItem({
    id: 'scrap-collector',
    name: 'Scrap Collector',
    description: 'Every 5 armor lost: +1 gold.',
    price: 8,
    kind: 'gear',
    initial: { lost: 0 },
    on: {
      onDamageTaken: (ctx, p) => {
        if (p.armorUsed <= 0) return [];
        const total = ctx.self.data.lost + p.armorUsed;
        const gold = Math.floor(total / 5);
        return [
          { type: 'setItemData', stat: 'lost', value: total % 5 },
          ...Array.from({ length: gold }, () => ({ type: 'gold' as const, amount: 1 })),
        ];
      },
    },
  }),
  defineItem({
    id: 'boss-aegis',
    name: 'Curse Bulwark',
    description: 'Whenever you gain a curse: Gain 2 max armor.',
    price: 10,
    kind: 'gear',
    on: {
      onCurseGained: () => [{ type: 'maxArmor', delta: 2 }],
    },
  }),
  defineItem({
    id: 'spellplate',
    name: 'Spellplate',
    description: 'Cast a spell: +1 max armor.',
    price: 16,
    kind: 'gear',
    rarity: 'rare',
    on: { onSpellCast: () => [{ type: 'maxArmor', delta: 1 }] },
  }),
  defineItem({
    id: 'mending-plate',
    name: 'Mending Plate',
    description: '+1 max armor per 8 HP healed.',
    price: 26,
    kind: 'gear',
    rarity: 'rare',
    initial: { healed: 0 },
    on: {
      onHeal: (ctx, p) => {
        const total = ctx.self.data.healed + p.amount;
        const armor = Math.floor(total / 8);
        return [
          { type: 'setItemData', stat: 'healed', value: total % 8 },
          ...Array.from({ length: armor }, () => ({ type: 'maxArmor' as const, delta: 1 })),
        ];
      },
    },
  }),
  wordCharm('onion', 'Onion', 'onion'),
  wordCharm('beets', 'Beets', 'beets'),
  wordCharm('chard', 'Chard', 'chard'),
  defineItem({
    id: 'growth-chart',
    name: 'Growth Chart',
    description: 'Every 4 max HP gained: +1 random spell. A single gain can trigger more than once.',
    price: 12,
    kind: 'gear',
    initial: { grown: 0 },
    on: {
      onMaxHpChanged: (ctx, p) => {
        if (p.delta <= 0) return [];
        const total = (ctx.self.data.grown ?? 0) + p.delta;
        const procs = Math.floor(total / 4);
        return [
          { type: 'setItemData', stat: 'grown', value: total % 4 },
          ...Array.from({ length: procs }, () => ({
            type: 'giveSpell' as const,
            spell: 'random' as const,
          })),
        ];
      },
    },
  }),
  defineItem({
    id: 'stopped-clock',
    name: 'Stopped Clock',
    description: 'Cast Time Freeze: +5 max HP. Once per round.',
    price: 6,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundEnd: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onSpellCast: (ctx, p) => {
        if (ctx.self.data.used || p.spell !== 'time-freeze') return [];
        return [
          { type: 'maxHp', delta: 5 },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'time-lattice',
    name: 'Time Lattice',
    description: 'Cast Time Freeze: autocast a free Restore. Once per round.',
    price: 8,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundEnd: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onSpellCast: (ctx, p) => {
        if (ctx.self.data.used || p.spell !== 'time-freeze') return [];
        return [
          { type: 'castSpell', spell: 'restore' },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'frozen-durian',
    name: 'Frozen Durian',
    description: 'Every 3 foods eaten or solves: +1 Time Freeze.',
    price: 8,
    kind: 'gear',
    initial: { eaten: 0 },
    on: {
      onEat: (ctx) => everyThreeFoodsOrSolves(ctx.self),
      onSolve: (ctx) => everyThreeFoodsOrSolves(ctx.self),
    },
  }),
  defineItem({
    id: 'omen-loom',
    name: 'Omen Loom',
    description: 'Cast Omen: autocast a free random spell. Once per round.',
    price: 9,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundEnd: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onSpellCast: (ctx, p) => {
        if (ctx.self.data.used || p.spell !== 'omen') return [];
        return [
          { type: 'castSpell', spell: 'random' },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'ward-engine',
    name: 'Ward Engine',
    description: 'Cast Immunity: +2 max armor. Once per round.',
    price: 8,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundEnd: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onSpellCast: (ctx, p) => {
        if (ctx.self.data.used || p.spell !== 'immunity') return [];
        return [
          { type: 'maxArmor', delta: 2 },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),

  // ── timer, shop and engine items ─────────────────────────────────────────

  defineItem({
    id: 'second-skin',
    name: 'Second Skin',
    description: 'First time armor hits 0 each round: restore half your max armor.',
    price: 9,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onDamageTaken: (ctx, p) => {
        if (ctx.self.data.used || p.armorUsed <= 0 || ctx.state.armor > 0) return [];
        return [
          { type: 'armor', delta: Math.ceil(ctx.state.maxArmor / 2) },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'double-blind',
    name: 'Yellow1',
    description: 'Once per round: a player guess with exactly one yellow and no green autoguesses a random word.',
    price: 11,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || p.guess.by !== 'player') return [];
        const counts = truthCounts(p.guess.truth);
        if (counts.correct !== 0 || counts.present !== 1) return [];
        return [
          { type: 'randomGuesses', count: 1 },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'green1',
    name: 'Green1',
    description: 'Once per round: a player guess with exactly one green and no yellow autoguesses a random word.',
    price: 11,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || p.guess.by !== 'player') return [];
        const counts = truthCounts(p.guess.truth);
        if (counts.correct !== 1 || counts.present !== 0) return [];
        return [
          { type: 'randomGuesses', count: 1 },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'coupon-book',
    name: 'Coupon Book',
    description: 'The first purchase in each shop costs 2 less.',
    price: 8,
    kind: 'gear',
    shopDiscount: 2,
  }),
  defineItem({
    id: 'contrapuntal',
    name: 'Contrapuntal',
    description: 'Cast each of the six spell types once. On the last, gain 1 item slot and become a random rare item.',
    price: 8,
    kind: 'gear',
    initial: { _mask: 0, types: 0 },
    on: {
      onSpellCast: (ctx, p) => {
        const bit = SPELL_BITS[p.spell];
        if (!bit) return [];
        const mask = ctx.self.data._mask ?? 0;
        if (mask & bit) return [];
        const next = mask | bit;
        const types = popcount(next);
        const effects: Effect[] = [
          { type: 'setItemData', stat: '_mask', value: next },
          { type: 'setItemData', stat: 'types', value: types },
        ];
        if (types >= 6) {
          effects.push(
            { type: 'slots', delta: 1 },
            { type: 'consumeSelf' },
            { type: 'addRandomRelic' },
          );
        }
        return effects;
      },
    },
  }),
  defineItem({
    id: 'trophy-room',
    name: 'Reliquary',
    description: 'Whenever you gain a curse: Gain 1 item slot.',
    price: 18,
    kind: 'gear',
    rarity: 'rare',
    on: {
      onCurseGained: () => [{ type: 'slots', delta: 1 }],
    },
  }),
  defineItem({
    id: 'loyalty-card',
    name: 'Loyalty Card',
    description: 'Every 10 shop purchases: +1 item slot.',
    price: 12,
    rarity: 'uncommon',
    kind: 'gear',
    initial: { buys: 0 },
    on: {
      onPurchase: (ctx) => {
        const next = ctx.self.data.buys + 1;
        return [
          { type: 'grow', stat: 'buys', by: 1 },
          ...(next % 10 === 0 ? [{ type: 'slots' as const, delta: 1 }] : []),
        ];
      },
    },
  }),
  defineItem({
    id: 'bookend',
    name: 'Bookend',
    description: 'Guess a word starting and ending with the same letter: +2 gold.',
    price: 7,
    kind: 'gear',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.word[0] === p.guess.word[4] ? [{ type: 'gold', amount: 2 }] : [],
    },
  }),
  defineItem({
    id: 'last-cast',
    name: 'Last Cast',
    description: 'When you cast your only remaining spell: autocast a free random spell. Once per round.',
    price: 9,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onSpellCast: (ctx, p) => {
        if (ctx.self.data.used || p.auto || ctx.state.spells.length > 0) return [];
        return [
          { type: 'castSpell', spell: 'random' },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'empty-hand',
    name: 'Empty Hand',
    description: 'Start a round with no spells: autocast a free random spell.',
    price: 9,
    kind: 'gear',
    on: {
      onRoundStart: (ctx) =>
        (ctx.roundStartSpells ?? ctx.state.spells.length) === 0
          ? [{ type: 'castSpell', spell: 'random' }]
          : [],
    },
  }),
  defineItem({
    id: 'empty-armor',
    name: 'Empty Armor',
    description: 'Start a round with no spells: +1 Restore.',
    price: 8,
    kind: 'gear',
    on: {
      onRoundStart: (ctx) =>
        (ctx.roundStartSpells ?? ctx.state.spells.length) === 0
          ? [{ type: 'giveSpell', spell: 'restore' }]
          : [],
    },
  }),
  defineItem({
    id: 'empty-orb',
    name: 'Empty Orb',
    description: 'Start a round with no spells: autocast a free Omen.',
    price: 7,
    kind: 'gear',
    on: {
      onRoundStart: (ctx) =>
        (ctx.roundStartSpells ?? ctx.state.spells.length) === 0
          ? [{ type: 'castSpell', spell: 'omen' }]
          : [],
    },
  }),
  defineItem({
    id: 'empty-phone',
    name: 'Empty Phone',
    description: 'Start a round with no spells: autocast a free Phone a Friend.',
    price: 9,
    kind: 'gear',
    on: {
      onRoundStart: (ctx) =>
        (ctx.roundStartSpells ?? ctx.state.spells.length) === 0
          ? [{ type: 'castSpell', spell: 'phone-friend' }]
          : [],
    },
  }),
  defineItem({
    id: 'solo-note',
    name: 'Solo Note',
    description: 'Once per round: a guess with one yellow and no green autocasts a free Restore.',
    price: 7,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used) return [];
        const counts = truthCounts(p.guess.truth);
        if (counts.correct !== 0 || counts.present !== 1) return [];
        return [
          { type: 'castSpell', spell: 'restore' },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),

  defineItem({
    id: 'off-road',
    name: 'Off-Road',
    description: 'Once per round: a player guess sharing no letters with the previous guess autocasts a free random spell.',
    price: 9,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || !p.previous || p.guess.by !== 'player') return [];
        if (sharedLetters(p.guess.word, p.previous.word) > 0) return [];
        return [
          { type: 'castSpell', spell: 'random' },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'detour',
    name: 'Detour',
    description: 'Once per round: a player guess sharing no letters with the previous guess autoguesses a random word.',
    price: 10,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || !p.previous || p.guess.by !== 'player') return [];
        if (sharedLetters(p.guess.word, p.previous.word) > 0) return [];
        return [
          { type: 'randomGuesses', count: 1 },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'dark-echo',
    name: 'Dark Echo',
    description: 'First player guess each round: autoguess a word sharing no letters with it.',
    price: 13,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || p.guess.by !== 'player') return [];
        if (p.guess.word === ctx.state.round?.answer) return [];
        return [
          { type: 'randomGuesses', count: 1, excludeLetters: p.guess.word },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'black-eye',
    name: 'Black Eye',
    description: 'A hit gets through: 80% chance to autoguess a random word.',
    price: 8,
    kind: 'gear',
    on: {
      onDamageTaken: (_ctx, p) =>
        p.dealt > 0 ? [{ type: 'randomGuesses', count: 1, chancePct: 80 }] : [],
    },
  }),
  defineItem({
    id: 'turtle-shell',
    name: 'Turtle Shell',
    description: 'A Hit (HP damage) that armor does not soak is reduced by 40%.',
    price: 8,
    kind: 'gear',
    unarmoredHitMultiplier: 0.6,
  }),
  defineItem({
    id: 'palindrome',
    name: 'Palindrome',
    description: 'Once per round: a player guess whose first and last letters match autoguesses a random word.',
    price: 10,
    kind: 'gear',
    rarity: 'rare',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || p.guess.by !== 'player') return [];
        if (p.guess.word[0] !== p.guess.word[4]) return [];
        return [
          { type: 'randomGuesses', count: 1 },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'crisis-15',
    name: 'Oasis 15',
    description: 'A player guess ending in IS: autoguess a random word.',
    price: 5,
    kind: 'gear',
    on: {
      onGuessScored: (_ctx, p) =>
        p.guess.by === 'player' && p.guess.word.endsWith('is')
          ? [{ type: 'randomGuesses', count: 1 }]
          : [],
    },
  }),
  defineItem({
    id: 'shellshock',
    name: 'Shellshock',
    description: 'Armor is depleted: autoguess a random word.',
    price: 6,
    kind: 'gear',
    on: {
      onDamageTaken: (ctx, p) =>
        p.armorUsed > 0 && ctx.state.armor === 0
          ? [{ type: 'randomGuesses', count: 1 }]
          : [],
    },
  }),
  defineItem({
    id: 'echo-chamber',
    name: 'Echo Chamber',
    description: 'Every 2 spells cast: autoguess a random word.',
    price: 8,
    kind: 'gear',
    initial: { casts: 0 },
    on: {
      onSpellCast: (ctx) => {
        const next = ctx.self.data.casts + 1;
        return [
          { type: 'grow', stat: 'casts', by: 1 },
          ...(next % 2 === 0 ? [{ type: 'randomGuesses' as const, count: 1 }] : []),
        ];
      },
    },
  }),
  defineItem({
    id: 'panic-button',
    name: 'Panic Button',
    description: 'HP drops below half in a round: autocast a free Phone a Friend. Once per round.',
    price: 8,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onDamageTaken: (ctx) => {
        if (ctx.self.data.used || ctx.state.phase !== 'round' || ctx.state.hp <= 0) return [];
        if (ctx.state.hp * 2 >= ctx.state.maxHp) return [];
        return [
          { type: 'setItemData', stat: 'used', value: 1 },
          { type: 'castSpell', spell: 'phone-friend' },
        ];
      },
    },
  }),
  defineItem({
    id: 'wild-magic',
    name: 'Wild Magic',
    description: 'Spell cast: 25% chance to autocast a free random spell and 25% chance to autoguess a random word.',
    price: 9,
    kind: 'gear',
    on: {
      onSpellCast: () => [
        { type: 'castSpell', spell: 'random', chancePct: 25 },
        { type: 'randomGuesses', count: 1, chancePct: 25 },
      ],
    },
  }),
  defineItem({
    id: 'empty-mouth',
    name: 'Empty Mouth',
    description: 'Start a round with no spells: autoguess a random word.',
    price: 8,
    kind: 'gear',
    on: {
      onRoundStart: (ctx) =>
        (ctx.roundStartSpells ?? ctx.state.spells.length) === 0
          ? [{ type: 'randomGuesses', count: 1 }]
          : [],
    },
  }),
  defineItem({
    id: 'clean-slate',
    name: 'Clean Slate',
    description: 'Once per round: a guess sharing no letters with the previous guess: +1 max HP or +1 max armor.',
    price: 9,
    kind: 'gear',
    initial: { used: 0 },
    on: {
      onRoundStart: () => [{ type: 'setItemData', stat: 'used', value: 0 }],
      onGuessScored: (ctx, p) => {
        if (ctx.self.data.used || !p.previous) return [];
        if (sharedLetters(p.guess.word, p.previous.word) > 0) return [];
        return [
          {
            type: 'randomChoice',
            options: [
              [{ type: 'maxHp', delta: 1 }],
              [{ type: 'maxArmor', delta: 1 }],
            ],
          },
          { type: 'setItemData', stat: 'used', value: 1 },
        ];
      },
    },
  }),
  defineItem({
    id: 'growth-spurt',
    name: 'Growth Spurt',
    description: 'Solve in 4 player guesses or fewer: +3 max HP.',
    price: 6,
    kind: 'gear',
    on: {
      onSolve: (_ctx, p) => (p.guesses <= 4 ? [{ type: 'maxHp', delta: 3 }] : []),
    },
  }),

  defineItem({
    id: 'tally-lens',
    name: 'Counter-Intelligence',
    description: 'While a vision curse is active, guesses show correct and misplaced counts.',
    price: 12,
    kind: 'gear',
    rarity: 'common',
    shopRarity: 'uncommon',
    unique: true,
    appearanceWeight: 3,
    requiresVisionCurse: 1,
  }),
  defineItem({
    id: 'meal-timer',
    name: 'Meal Timer',
    description: 'Eating food adds 2s to the clock. Only appears with a clock.',
    price: 8,
    kind: 'gear',
    requiresClock: true,
    on: {
      onEat: () => [{ type: 'addTime', ms: 2_000 }],
    },
  }),
  // ── rare items ──────────────────────────────────────────────────────────
  // Rare finds. They use one item slot, can appear in shops and rewards, and
  // are not passive-only. Several of them feed the spell engine.

  defineItem({
    id: 'oracle-skull',
    name: 'Oracle Skull',
    description: 'Whenever you are healed: autocast a free Omen.',
    price: 12,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onHeal: (_ctx, p) => {
        if (p.amount <= 0) return [];
        return [{ type: 'castSpell', spell: 'omen' }];
      },
    },
  }),
  defineItem({
    id: 'thorn-crown',
    name: 'Thorn Crown',
    description: 'A hit gets through: 80% chance to autocast a free random spell.',
    price: 14,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onDamageTaken: (_ctx, p) =>
        p.dealt > 0 ? [{ type: 'castSpell', spell: 'random', chancePct: 80 }] : [],
    },
  }),
  defineItem({
    id: 'phoenix-egg',
    name: 'Phoenix Egg',
    description: 'First death: revive and autocast every spell. Consumed.',
    price: 18,
    kind: 'gear',
    rarity: 'rare',
    on: {
      onDeath: (ctx) => [
        { type: 'revive', hp: ctx.state.maxHp },
        ...SPELLS.map((spell) => ({ type: 'castSpell' as const, spell: spell.id })),
        { type: 'consumeSelf' },
      ],
    },
  }),
  defineItem({
    id: 'heartstone',
    name: 'Heartstone',
    description: 'Round start: autocast a free Heal.',
    price: 15,
    kind: 'gear',
    rarity: 'rare',
    unique: true,
    on: {
      onRoundStart: () => [{ type: 'castSpell', spell: 'heal' }],
    },
  }),
  defineItem({
    id: 'speed-dial',
    name: 'Speed Dial',
    description: 'Round start: autocast a free Phone a Friend.',
    price: 28,
    kind: 'gear',
    rarity: 'rare',
    on: {
      onRoundStart: () => [{ type: 'castSpell', spell: 'phone-friend' }],
    },
  }),
  defineItem({
    id: 'chrono-anchor',
    name: 'Chrono Anchor',
    description: '+40s each round. Unaffected by The Clock.',
    price: 28,
    kind: 'gear',
    rarity: 'uncommon',
    requiresClock: true,
    on: {
      onRoundStart: () => [{ type: 'addTime', ms: 40_000 }],
    },
  }),
  defineItem({
    id: 'vowel-sigil',
    name: 'Vowel Sigil',
    description: 'Solve under 60s: Omen.',
    price: 18,
    kind: 'gear',
    rarity: 'rare',
    timerInterest: true,
    on: {
      onSolve: (_ctx, p) =>
        p.elapsedMs < 60_000 ? [{ type: 'giveSpell', spell: 'omen' }] : [],
    },
  }),
  defineItem({
    id: 'counterweight',
    name: 'Counterweight',
    description: 'Completely blocked hit: +2 gold.',
    price: 10,
    kind: 'gear',
    rarity: 'uncommon',
    on: {
      onDamageTaken: (_ctx, p) => {
        if (p.dealt > 0 || p.blocked <= 0) return [];
        return [{ type: 'gold', amount: 2 }];
      },
    },
  }),
  defineItem({
    id: 'acquired-taste',
    name: 'Acquired Taste',
    description: 'Each different food you eat this run: +4 max HP.',
    price: 7,
    kind: 'gear',
    rarity: 'uncommon',
    initial: { _mask: 0, tasted: 0 },
    on: {
      onEat: (ctx, p) => {
        const index = FOOD_BITS.get(p.food);
        if (index === undefined) return [];
        const word = Math.floor(index / 30);
        const stat = word === 0 ? '_mask' : `_mask${word}`;
        const bit = 1 << (index % 30);
        const mask = ctx.self.data[stat] ?? 0;
        if (mask & bit) return [];
        const next = mask | bit;
        return [
          { type: 'setItemData', stat, value: next },
          { type: 'setItemData', stat: 'tasted', value: (ctx.self.data.tasted ?? 0) + 1 },
          { type: 'maxHp', delta: 4 },
        ];
      },
    },
  }),
  defineItem({
    id: 'potluck',
    name: 'Potluck',
    description: 'The first food you eat each level applies its effects twice. On-eat triggers still fire once.',
    price: 26,
    kind: 'gear',
    rarity: 'rare',
    doubleFood: true,
  }),
  defineItem({
    id: 'evil-parrot',
    name: 'Evil Parrot',
    description: 'Continuous hints while you fight... at an increasing price. Can be bribed.',
    price: 16,
    kind: 'gear',
    slots: 1,
    unique: true,
    noSpawn: true,
    useLabel: '🪙',
    useOnlyInRound: true,
    initial: { readyAt: 0, _suggestions: 0, _roundHints: 0 },
    onAcquire: parrotRoundReset,
    on: {
      onRoundStart: parrotRoundReset,
      onGuessScored: (ctx, p) => (p.guess.by === 'player' ? parrotSchedule(ctx) : []),
      onTimerTick: (ctx, p) => {
        if (!ctx.state.round) return [];
        const readyAt = ctx.self.data.readyAt ?? 0;
        if (readyAt <= 0) return parrotSchedule(ctx);
        if (p.elapsedMs < readyAt) return [];
        const hints = ctx.self.data._roundHints ?? 0;
        if (hints > 0 && ctx.state.gold < hints) {
          return [
            ...parrotSchedule(ctx),
            {
              type: 'parrotSay',
              text: `Squawk! ${hints} gold for the next word.`,
            },
          ];
        }
        return [
          ...(hints > 0
            ? [
                { type: 'gold' as const, amount: -hints },
                {
                  type: 'message' as const,
                  text: `The Evil Parrot swipes ${hints} gold.`,
                },
              ]
            : []),
          { type: 'setItemData', stat: '_roundHints', value: hints + 1 },
          {
            type: 'setItemData',
            stat: '_suggestions',
            value: (ctx.self.data._suggestions ?? 0) + 1,
          },
          ...parrotSchedule(ctx, 1),
          { type: 'parrotSuggest' },
        ];
      },
    },
    onUse: (ctx) => {
      if (!ctx.self.equipped) {
        return [{ type: 'message', text: 'Equip the parrot first.' }];
      }
      if (ctx.state.phase !== 'round' || !ctx.state.round) {
        return [{ type: 'message', text: 'The parrot only listens during a fight.' }];
      }
      if (ctx.state.gold < 1) {
        return [{ type: 'message', text: 'You need 1 gold for a cracker.' }];
      }
      // 49% asks for a cracker, 49% gives a normal clue, 2% gives the stupid-cracker line.
      const roll = rngInt(ctx.state, 100);
      const gave = roll <= 50;
      const stupid = roll <= 1;
      return [
        { type: 'gold', amount: -1 },
        ...parrotSchedule(ctx, gave ? 1 : 0),
        ...(gave
          ? [
              {
                type: 'setItemData' as const,
                stat: '_roundHints',
                value: (ctx.self.data._roundHints ?? 0) + 1,
              },
              {
                type: 'setItemData' as const,
                stat: '_suggestions',
                value: (ctx.self.data._suggestions ?? 0) + 1,
              },
              {
                type: 'parrotSuggest' as const,
                ...(stupid ? { flavor: 'stupid-cracker' as const } : {}),
              },
            ]
          : [
              {
                type: 'parrotSay' as const,
                text: rngPick(ctx.state, PARROT_REFUSALS),
              },
            ]),
      ];
    },
    sellValue: (ctx) => Math.max(0, 8 - (ctx.self.data._suggestions ?? 0)),
  }),
  defineItem({
    id: 'piggy-bank',
    name: 'Piggy Bank',
    description: 'Sells for 2 gold. +2 more gold per round held.',
    price: 2,
    kind: 'gear',
    initial: { held: 0 },
    on: {
      onRoundStart: (ctx) => [
        { type: 'setItemData', stat: 'held', value: (ctx.self.data.held ?? 0) + 1 },
      ],
    },
    dynamicDescription: (data) =>
      `Sells for ${2 + 2 * (data.held ?? 0)} gold. +2 more gold per round held.`,
    sellValue: (ctx) => 2 + 2 * (ctx.self.data.held ?? 0),
  }),
  defineItem({
    id: 'the-list-glossary',
    name: 'Purgamanual',
    description: 'Open a glossary of possible answer words for any set of ruled-out letters. Free to open while equipped.',
    price: 0,
    kind: 'gear',
    slots: 1,
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
  }),
  defineItem({
    id: 'the-journal',
    name: 'The Journal',
    description: 'Open a previous runner\'s attempt at this answer. The pages stay fixed until the answer changes. Free to open while equipped.',
    price: 0,
    kind: 'gear',
    slots: 1,
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
  }),
  defineItem({
    id: 'soapstone',
    name: 'Soapstone',
    description: 'Rest at an inn: purge a random letter. Twice, purge a letter of your choice; consumed after the second use.',
    price: 0,
    kind: 'consumable',
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
    useLabel: 'PURGE',
    uses: 2,
    initial: { uses: 0 },
    dynamicDescription: (data) =>
      `Rest at an inn: purge a random letter. ${Math.max(0, 2 - (data.uses ?? 0))} of 2 chosen purges left.`,
    on: {
      onInn: () => [{ type: 'purgeRandomLetter' }],
    },
    onUse: () => [{ type: 'pendingPurge', count: 1 }],
  }),
  defineItem({
    id: 'red-amulet',
    name: 'The Red Amulet',
    description: 'A warm red stone on a silver chain. It stirs when powerful things fall. It may matter later.',
    price: 0,
    kind: 'gear',
    slots: 0,
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
  }),
  defineItem({
    id: 'silver-key',
    name: 'The Silver Key',
    description: 'An ornate key with no lock in sight. It is waiting for the right door. It may matter later.',
    price: 0,
    kind: 'gear',
    slots: 0,
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
  }),
  defineItem({
    id: 'nonsensical-map',
    name: 'The Nonsensical Map',
    description: 'A map of impossible places. One route is drawn in your handwriting. It may matter later.',
    price: 0,
    kind: 'gear',
    slots: 0,
    unique: true,
    noSpawn: true,
    sellValue: () => 0,
  }),
];

export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
