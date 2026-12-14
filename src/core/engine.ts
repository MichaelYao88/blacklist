import type {
  BoardView,
  BossDef,
  CharacterId,
  Content,
  Core,
  CurseDef,
  CurseId,
  DamageLine,
  Effect,
  GameEvent,
  HappeningDef,
  HappeningOptionView,
  InstanceId,
  ItemDef,
  ItemInstance,
  ItemView,
  ItemCtx,
  JournalRow,
  KeyboardStatus,
  Letter,
  Offer,
  PhaseView,
  PresentedGuess,
  ProcChange,
  RewardOption,
  RoundState,
  RunNode,
  RunState,
  RunView,
  ScoredGuess,
  Source,
  SpellDef,
  SpellId,
  SpellView,
  TileShown,
  StepResult,
  Command,
  HookName,
  HookPayloads,
  LanguageCode,
  PartnerPickState,
  StorySeed,
} from './types';
import {
  MAX_SPELLS,
  isLanguageCode,
  localizedCurse,
  localizedCurseAtStacks,
} from './types';
import { hashSeed, rngChance, rngInt, rngPick, rngNext, rngShuffle } from './rng';
import { placedLetters, scoreGuess, truthCounts } from './score';
import { chooseParrotWord, possibleWords } from './parrot';
import { chooseCursebladeWord } from './curseblade';
import { fitAutoguess, normalizeWord } from './autoguess';
import { ASCENSION_MAX } from './ascension';
import { itemHasTag, itemTags } from './itemTags';

const VERSION = 6;
const MAX_GUESSES = 20;
export const MAX_LEVEL = 24;
export const HAPPENING_CHANCE = 42;
const MINIBOSS_LEVEL = 15;
export const FLOOR_BOSS_LEVEL = 23;
export const MYSTERIOUS_ROOM_LEVEL = 24;
const BOSS_PREVIEW_LEVEL = FLOOR_BOSS_LEVEL;
const LEVELS_PER_AREA = 8;
const STARTING_ITEM_SLOTS = 4;
const LORE_ITEM_IDS = ['red-amulet', 'silver-key', 'nonsensical-map'] as const;
const LORE_ITEM_SET = new Set<string>(LORE_ITEM_IDS);
const NO_SIMPLE_EXCEPTION_CHARACTERS = new Set<CharacterId>(['shotcaller', 'purgamist']);
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
/** Stable order for assigning partners to a legacy Bilingualism save. */
const PARTNER_MIGRATION_ORDER: readonly LanguageCode[] = ['es', 'pt', 'nl', 'de', 'fr', 'it', 'en'];

const RULES: Source = { kind: 'rules' };

interface Runtime {
  state: RunState;
  events: GameEvent[];
  source: Source;
  self?: InstanceId;
  pendingFree: boolean;
  pendingFreeSource?: Source;
  depth: number;
  dying: boolean;
  autoCasts: number;
  autoCapped: boolean;
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export { normalizeWord };

export function createCore(content: Content): Core {
  const itemById = new Map<string, ItemDef>(content.items.map((i) => [i.id, i]));
  const spellById = new Map<string, SpellDef>(content.spells.map((s) => [s.id, s]));
  const bossById = new Map<string, BossDef>(content.bosses.map((b) => [b.id, b]));
  const curseById = new Map<string, CurseDef>(content.curses.map((c) => [c.id, c]));
  const foodById = new Map(content.foods.map((f) => [f.id, f]));
  const happeningById = new Map<string, HappeningDef>(content.happenings.map((h) => [h.id, h]));

  // ── small helpers ────────────────────────────────────────────────────────

  const emit = (rt: Runtime, event: GameEvent): void => {
    rt.events.push(event);
  };

  const uid = (state: RunState, prefix: string): string => `${prefix}${state.nextId++}`;

  const statsCopy = (state: RunState) => ({ ...state.stats });

  const isOver = (state: RunState): boolean => state.phase === 'over';

  const findItem = (state: RunState, instance: InstanceId): ItemInstance | undefined =>
    state.items.find((i) => i.instance === instance);

  const itemDef = (item: ItemInstance): ItemDef | undefined => itemById.get(item.id);

  const itemSlots = (def: ItemDef): number => def.slots ?? (def.kind === 'gear' ? 1 : 0);

  const curseStacks = (state: RunState, id: CurseId): number =>
    state.curses.find((entry) => entry.id === id)?.stacks ?? 0;

  const totalCurseStacks = (state: RunState): number =>
    state.curses.reduce((sum, entry) => sum + entry.stacks, 0);

  const curseDefs = (state: RunState): Array<{ def: CurseDef; stacks: number }> =>
    state.curses
      .map((entry) => {
        const def = curseById.get(entry.id);
        return def ? { def, stacks: entry.stacks } : null;
      })
      .filter((entry): entry is { def: CurseDef; stacks: number } => Boolean(entry));

  const hasCurse = (state: RunState, id: CurseId): boolean => curseStacks(state, id) > 0;

  const cursePartners = (state: RunState, id: CurseId): LanguageCode[] =>
    state.curses.find((entry) => entry.id === id)?.partners ?? [];

  const uniqueWords = (...lists: readonly (readonly string[])[]): readonly string[] => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const list of lists) {
      for (const word of list) {
        if (seen.has(word)) continue;
        seen.add(word);
        result.push(word);
      }
    }
    return result;
  };

  /** Run-language answers plus only the partners chosen for this curse. */
  const answerPool = (state: RunState, wordLength = 5): readonly string[] => {
    const local = wordLength === 6 ? content.answers6 : content.answers;
    if (!hasCurse(state, 'bilingualism')) return local;
    const partners = cursePartners(state, 'bilingualism');
    const partnerPools = wordLength === 6 ? content.partnerAnswers6 : content.partnerAnswers;
    return uniqueWords(
      local,
      ...partners.map((language) => partnerPools[language] ?? []),
    );
  };

  /** Run-language dictionary plus only the chosen partners' valid sets. */
  const acceptedValid = (state: RunState, wordLength = 5): ReadonlySet<string> => {
    const local = wordLength === 6 ? content.valid6 : content.valid;
    if (!hasCurse(state, 'bilingualism')) return local;
    const partners = cursePartners(state, 'bilingualism');
    if (partners.length === 0) return local;
    const valid = new Set<string>(local);
    const partnerSets = wordLength === 6 ? content.partnerValid6 : content.partnerValid;
    for (const language of partners) {
      for (const word of partnerSets[language] ?? []) valid.add(word);
    }
    return valid;
  };

  const validFitWord = (state: RunState, wordLength: number): ((word: string) => boolean) => {
    const valid = acceptedValid(state, wordLength);
    const answers = new Set(answerPool(state, wordLength));
    return (word) => valid.has(word) || answers.has(word);
  };

  const choosePuzzleLength = (state: RunState): 5 | 6 => {
    if (state.sixMode) return 6;
    if (hasCurse(state, 'hexile') && rngChance(state, 50)) return 6;
    return 5;
  };

  const partnerOptions = (state: RunState, id: CurseId): LanguageCode[] => {
    const runLanguage = state.language ?? content.language;
    const existing = cursePartners(state, id);
    return content.languages.filter(
      (language) => language !== runLanguage && !existing.includes(language),
    );
  };

  const clockStacks = (state: RunState): number => curseStacks(state, 'clock');

  const clockLimitMs = (state: RunState): number | null => {
    const stacks = clockStacks(state);
    if (stacks <= 0) return null;
    const limit = 300_000 * Math.pow(0.6, Math.max(0, stacks - 1));
    return Math.max(30_000, Math.floor(limit));
  };

  const hasClock = (state: RunState): boolean => clockLimitMs(state) !== null;

  const sightCount = (state: RunState): number =>
    curseDefs(state).reduce(
      (sum, entry) => sum + (entry.def.tags.includes('vision') ? 1 : 0),
      0,
    );

  const noSell = (state: RunState): boolean =>
    curseDefs(state).some((entry) => entry.def.noSell);

  const curseChance = (state: RunState, key: 'autoguessFailChance' | 'autocastFailChance' | 'foodRevealFailChance'): number =>
    curseDefs(state).reduce(
      (highest, entry) => Math.max(highest, entry.def[key] ?? 0),
      0,
    );

  const foodRevealFails = (state: RunState, source: Source): boolean => {
    if (source.kind !== 'food') return false;
    const chance = curseChance(state, 'foodRevealFailChance');
    return chance > 0 && rngChance(state, chance);
  };

  const autoguessFails = (state: RunState): boolean => {
    const chance = curseChance(state, 'autoguessFailChance');
    return chance > 0 && rngChance(state, chance);
  };

  const autocastFails = (state: RunState): boolean => {
    const chance = curseChance(state, 'autocastFailChance');
    return chance > 0 && rngChance(state, chance);
  };

  const shopPrice = (state: RunState, base: number): number => {
    const add = curseDefs(state).reduce(
      (sum, entry) => sum + (entry.def.shopPriceAdd ?? 0) * entry.stacks,
      0,
    );
    return Math.max(1, Math.ceil(base * (1 + add)));
  };

  /** Sell value is based on the item's base price, never a shop-price modifier. */
  const baseSellValue = (def: ItemDef): number => Math.floor(def.price / 2);

  const shopItemDelta = (state: RunState): number =>
    curseDefs(state).reduce(
      (sum, entry) => sum + (entry.def.shopItemDelta ?? 0) * entry.stacks,
      0,
    );

  const shopFoodDelta = (state: RunState): number =>
    curseDefs(state).reduce(
      (sum, entry) => sum + (entry.def.shopFoodDelta ?? 0) * entry.stacks,
      0,
    );

  const freeGuessPenalty = (state: RunState): number =>
    curseDefs(state).reduce(
      (sum, entry) => sum + (entry.def.freeGuessDelta ?? 0) * entry.stacks,
      0,
    );

  const armorRefillMultiplier = (state: RunState): number =>
    curseDefs(state).reduce(
      (mult, entry) => mult * Math.pow(entry.def.armorRefillMult ?? 1, entry.stacks),
      1,
    );

  const healMultiplier = (state: RunState): number =>
    curseDefs(state).reduce(
      (mult, entry) => mult * Math.pow(entry.def.healMult ?? 1, entry.stacks),
      1,
    );

  const goldMultiplier = (state: RunState): number =>
    curseDefs(state).reduce(
      (mult, entry) => mult * Math.pow(entry.def.goldMult ?? 1, entry.stacks),
      1,
    );

  const damageMultiplier = (state: RunState): number =>
    curseDefs(state).reduce(
      (mult, entry) => mult * Math.pow(entry.def.damageMultiplier ?? 1, entry.stacks),
      1,
    );

  const damagePerGreen = (state: RunState): number =>
    curseDefs(state).reduce(
      (sum, entry) => sum + (entry.def.damagePerGreen ?? 0) * entry.stacks,
      0,
    );

  const damagePerFirstReveal = (state: RunState): number =>
    curseDefs(state).reduce(
      (sum, entry) => sum + (entry.def.damagePerFirstReveal ?? 0) * entry.stacks,
      0,
    );

  const damageRampEarly = (state: RunState): number => {
    const curseRamp = curseDefs(state).reduce((sum, entry) => {
      const first = entry.def.damageRampEarly ?? 0;
      if (first === 0) return sum;
      const perExtra = entry.def.damageRampEarlyPerStack ?? first;
      return sum + first + Math.max(0, entry.stacks - 1) * perExtra;
    }, 0);
    const itemRamp = state.items.reduce((sum, item) => {
      const def = itemById.get(item.id);
      if (!def || item.equipped === false) return sum;
      return sum + (def.damageRampEarly ?? 0);
    }, 0);
    return curseRamp + itemRamp;
  };

  /** Guesses made before the damage multiplier starts. */
  const damageSafeGuesses = (state: RunState): number =>
    Math.max(0, 5 - damageRampEarly(state));

  const itemAvailable = (state: RunState, def: ItemDef): boolean => {
    if (def.requiresClock && !hasClock(state)) return false;
    if (def.requiresVisionCurse && sightCount(state) < def.requiresVisionCurse) return false;
    return true;
  };

  const foodAvailable = (
    state: RunState,
    def: (typeof content.foods)[number],
  ): boolean => {
    if (def.unique && state.eatenFoods.includes(def.id)) return false;
    if (def.requiresVisionCurse && sightCount(state) < def.requiresVisionCurse) return false;
    if (def.effects.some(
      (effect) => effect.type === 'purgeLetter' && state.purged.includes(effect.letter),
    )) {
      return false;
    }
    const revealLetters = def.effects
      .filter((effect) => effect.type === 'revealLetter')
      .map((effect) => effect.letter);
    if (
      revealLetters.length > 0
      && revealLetters.every((letter) => state.permanentReveals.includes(letter))
    ) {
      return false;
    }
    return !def.requiresClock || hasClock(state);
  };

  /** Slots are only consumed by equipped items. Slotless items are always on. */
  const isEquipped = (item: ItemInstance, def?: ItemDef): boolean =>
    !def || itemSlots(def) === 0 || item.equipped !== false;

  const usedSlots = (state: RunState): number =>
    state.items.reduce((sum, item) => {
      const def = itemDef(item);
      if (!def || !isEquipped(item, def)) return sum;
      return sum + itemSlots(def);
    }, 0);

  const canEquip = (state: RunState, def: ItemDef): boolean =>
    usedSlots(state) + itemSlots(def) <= state.slots;

  const firstPurchaseDiscount = (state: RunState): number =>
    state.items.reduce((max, item) => {
      const def = itemById.get(item.id);
      if (!def?.shopDiscount || !isEquipped(item, def)) return max;
      return Math.max(max, def.shopDiscount);
    }, 0);

  /** Loose Tongue and friends: any letters of the puzzle length become a legal probe. */
  const allowsInvalidGuesses = (state: RunState): boolean =>
    state.items.some(
      (item) => itemById.get(item.id)?.allowInvalidGuesses === true && isEquipped(item, itemById.get(item.id)),
    );

  const itemView = (state: RunState, item: ItemInstance): ItemView => {
    const def = itemById.get(item.id);
    return {
      instance: item.instance,
      id: item.id,
      data: { ...item.data },
      kind: def?.kind ?? 'gear',
      tags: itemTags(def),
      slots: def ? itemSlots(def) : 1,
      equipped: def ? isEquipped(item, def) : false,
      sellValue: def ? (def.sellValue ? def.sellValue({ state, self: item }) : baseSellValue(def)) : 0,
    };
  };

  const spellView = (spell: { instance: string; id: string }): SpellView => ({
    instance: spell.instance,
    id: spell.id,
  });

  // ── gold / hp / armor ────────────────────────────────────────────────────

  function changeGold(rt: Runtime, delta: number, source: Source): void {
    if (!delta) return;
    const state = rt.state;
    let amount = delta;
    if (amount > 0) {
      // Gold-income doublers roll once per equipped item. A doubled reward
      // still counts as earned gold, and the roll happens before the payout.
      for (const item of state.items) {
        const def = itemById.get(item.id);
        if (!def?.goldDoubleChance || !isEquipped(item, def)) continue;
        if (!rngChance(state, def.goldDoubleChance)) continue;
        amount *= 2;
        emit(rt, { type: 'message', text: `${def.name} doubles the gold.` });
      }
      // Flat gain bonuses stack after any multipliers.
      for (const item of state.items) {
        const def = itemById.get(item.id);
        if (!def?.goldGainBonus || !isEquipped(item, def)) continue;
        amount += def.goldGainBonus;
      }
    }
    const before = state.gold;
    state.gold = Math.max(0, before + amount);
    const applied = state.gold - before;
    if (!applied) return;
    if (applied > 0) state.stats.goldEarned += applied;
    emit(rt, { type: 'goldChanged', delta: applied, total: state.gold, source });
  }

  function spendGold(rt: Runtime, amount: number, source: Source = RULES): boolean {
    if (amount <= 0) return true;
    if (rt.state.gold < amount) return false;
    changeGold(rt, -amount, source);
    rt.state.goldSpent = (rt.state.goldSpent ?? 0) + amount;
    runHook(rt, 'onGoldSpent', { amount, total: rt.state.gold });
    return true;
  }

  function heal(rt: Runtime, amount: number, source: Source): number {
    if (amount <= 0) return 0;
    const state = rt.state;
    const before = state.hp;
    const adjusted = Math.max(1, Math.round(amount * healMultiplier(state)));
    state.hp = Math.min(state.maxHp, state.hp + adjusted);
    const applied = state.hp - before;
    if (applied > 0) {
      emit(rt, { type: 'healed', amount: applied, hp: state.hp, source });
      runHook(rt, 'onHeal', { amount: applied, hp: state.hp });
    }
    const excess = adjusted - applied;
    if (excess > 0) {
      runHook(rt, 'onOverheal', { amount: excess, hp: state.hp });
    }
    return applied;
  }

  function changeMaxHp(rt: Runtime, delta: number, source: Source): void {
    const state = rt.state;
    if (!delta) return;
    const before = state.maxHp;
    state.maxHp = Math.max(1, state.maxHp + delta);
    if (state.hp > state.maxHp) state.hp = state.maxHp;
    emit(rt, { type: 'maxHpChanged', maxHp: state.maxHp, hp: state.hp, source });
    runHook(rt, 'onMaxHpChanged', { delta: state.maxHp - before, maxHp: state.maxHp });
  }

  function changeArmor(rt: Runtime, delta: number): void {
    const state = rt.state;
    state.armor = Math.max(0, Math.min(state.maxArmor, state.armor + delta));
    emit(rt, { type: 'armorChanged', armor: state.armor, max: state.maxArmor });
  }

  function changeMaxArmor(rt: Runtime, delta: number): void {
    const state = rt.state;
    state.maxArmor = Math.max(0, state.maxArmor + delta);
    if (delta > 0) state.armor = Math.min(state.maxArmor, state.armor + delta);
    else state.armor = Math.min(state.armor, state.maxArmor);
    emit(rt, { type: 'armorChanged', armor: state.armor, max: state.maxArmor });
  }

  // ── revealed letters ─────────────────────────────────────────────────────

  function hintLetter(
    rt: Runtime,
    letter: Letter,
    status: 'present' | 'absent',
  ): void {
    const round = rt.state.round;
    if (!round) return;
    if (!round.hints) round.hints = {};
    const current = round.hints[letter];
    // A green/present reveal is information you can never lose. Repeating an
    // absent reveal is noise, so both are ignored.
    if (current === 'present') return;
    if (current === 'absent' && status === 'absent') return;
    round.hints[letter] = status;
    emit(rt, { type: 'keyboardHint', letter, status });
    runHook(rt, 'onReveal', { letter, status });
  }

  function ruledOutLetters(state: RunState, round: RoundState): Set<string> {
    const present = new Set<string>();
    const absent = new Set<string>();

    for (const guess of round.guesses) {
      guess.truth.forEach((tile, index) => {
        const letter = guess.word[index];
        if (!letter || letter === ' ' || guess.blanks?.includes(index)) return;
        if (tile === 'correct' || tile === 'present') present.add(letter);
        else if (tile === 'absent') absent.add(letter);
      });
    }
    for (const [letter, status] of Object.entries(round.hints ?? {})) {
      if (status === 'present') present.add(letter);
      else absent.add(letter);
    }
    for (const letter of state.purged) absent.add(letter);

    for (const letter of present) absent.delete(letter);
    return absent;
  }

  /** Reveal random unknown letters, leaning toward letters not in the answer. */
  function revealPermanentLetter(rt: Runtime, raw: string): void {
    const state = rt.state;
    const letter = raw.toLowerCase();
    if (!state.permanentReveals) state.permanentReveals = [];
    const firstTime = !state.permanentReveals.includes(letter);
    if (firstTime) state.permanentReveals.push(letter);
    const round = state.round;
    if (state.phase === 'round' && round) {
      hintLetter(rt, letter, round.answer.includes(letter) ? 'present' : 'absent');
    } else {
      emit(rt, {
        type: 'message',
        text: firstTime
          ? `${letter.toUpperCase()} will be revealed every round from now on.`
          : `${letter.toUpperCase()} is already revealed every round.`,
      });
    }
  }

  function revealRandomLetters(rt: Runtime, count: number): void {    const state = rt.state;
    const round = state.round;
    if (!round || count <= 0) return;

    const known = new Set<string>([
      ...Object.keys(round.hints ?? {}),
      ...state.purged,
    ]);
    for (const guess of round.guesses) {
      for (const letter of placedLetters(guess.word)) known.add(letter);
    }

    const candidates = ALPHABET.filter((letter) => !known.has(letter));
    const absent = candidates.filter((letter) => !round.answer.includes(letter));
    const present = candidates.filter((letter) => round.answer.includes(letter));

    for (let index = 0; index < count; index++) {
      if (absent.length === 0 && present.length === 0) return;
      // 70% of reveals name a letter that is not in the answer, so the
      // information is usually a clean elimination rather than a position hint.
      const pickAbsent = absent.length > 0
        && (present.length === 0 || rngChance(state, 70));
      const pool = pickAbsent ? absent : present.length > 0 ? present : absent;
      const letter = rngPick(state, pool);
      pool.splice(pool.indexOf(letter), 1);
      hintLetter(rt, letter, round.answer.includes(letter) ? 'present' : 'absent');
    }
  }

  /** Reveal only letters that are guaranteed not to be in the answer. */
  function revealAbsentLetters(rt: Runtime, count: number): void {
    const state = rt.state;
    const round = state.round;
    if (!round || count <= 0) return;

    const known = new Set<string>([
      ...Object.keys(round.hints ?? {}),
      ...state.purged,
    ]);
    for (const guess of round.guesses) {
      for (const letter of placedLetters(guess.word)) known.add(letter);
    }

    const candidates = ALPHABET.filter(
      (letter) => !known.has(letter) && !round.answer.includes(letter),
    );
    for (let index = 0; index < count && candidates.length > 0; index++) {
      const letter = rngPick(state, candidates);
      candidates.splice(candidates.indexOf(letter), 1);
      hintLetter(rt, letter, 'absent');
    }
  }

  // ── blacklist ────────────────────────────────────────────────────────────

  function addBlacklist(rt: Runtime, word: string): void {
    const state = rt.state;
    if (!word || state.blacklist.includes(word)) return;
    state.blacklist.push(word);
    emit(rt, { type: 'blacklistChanged', list: state.blacklist.slice(), added: word });
  }

  function clearBlacklist(rt: Runtime): void {
    const state = rt.state;
    if (state.blacklist.length === 0) return;
    state.blacklist = [];
    emit(rt, { type: 'blacklistChanged', list: [] });
  }

  const hasPurgedLetter = (state: RunState, word: string): boolean =>
    word.split('').some((ch) => state.purged.includes(ch));

  const activeWordLength = (state: RunState): number =>
    state.round?.wordLength ?? (state.sixMode ? 6 : 5);

  const legalAnswers = (state: RunState, wordLength = activeWordLength(state)): string[] => {
    const pool = wordLength === 6 ? content.answers6 : content.answers;
    return pool.filter((word) => !hasPurgedLetter(state, word));
  };

  const legalAnswerExists = (state: RunState, wordLength = activeWordLength(state)): boolean =>
    legalAnswers(state, wordLength).length > 0;

  /**
   * Pools a future puzzle can draw from. Hexile may roll either length, so a
   * purge must leave a legal word in both pools.
   */
  const futureAnswerPools = (state: RunState): readonly (readonly string[])[] => {
    if (state.sixMode) return [content.answers6];
    if (hasCurse(state, 'hexile')) return [content.answers, content.answers6];
    return [content.answers];
  };

  const leavesLegalWordInEveryPool = (
    state: RunState,
    blocked: ReadonlySet<string>,
  ): boolean => futureAnswerPools(state).every((pool) => pool.some((word) => (
    !word.split('').some((letter) => blocked.has(letter))
  )));

  /**
   * Repair a legacy or corrupted state with no legal answers by restoring
   * random purged letters until at least one word is legal again.
   */
  function restoreLegalWords(rt: Runtime, wordLength = activeWordLength(rt.state)): string[] {
    const state = rt.state;
    if (legalAnswerExists(state, wordLength)) return [];
    const restored: string[] = [];
    while (!legalAnswerExists(state, wordLength) && state.purged.length > 0) {
      const index = rngInt(state, state.purged.length);
      restored.push(state.purged[index]);
      state.purged.splice(index, 1);
    }
    if (restored.length > 0) {
      const letters = restored.map((letter) => letter.toUpperCase()).join(', ');
      const verb = restored.length === 1 ? 'was' : 'were';
      emit(rt, {
        type: 'message',
        text: `No legal words remained, so ${letters} ${verb} restored.`,
      });
    }
    return restored;
  }

  function purgeLetterNow(rt: Runtime, letter: Letter): boolean {
    const state = rt.state;
    const ch = normalizeWord(letter);
    if (!/^[a-z]$/.test(ch)) {
      emit(rt, { type: 'message', text: 'Pick a single letter.' });
      return false;
    }
    if (state.purged.includes(ch)) {
      emit(rt, { type: 'message', text: `${ch.toUpperCase()} is already purged.` });
      return false;
    }
    // Only a live puzzle can be broken by removing one of its letters. Between
    // nodes the round object is leftover state: shops, rewards and happenings
    // still carry the last answer around, so it must not block a valid purge.
    const liveRound = state.phase === 'round' ? state.round : undefined;
    if (liveRound && liveRound.answer.includes(ch)) {
      emit(rt, { type: 'message', text: `You cannot purge a letter that is in the current answer.` });
      return false;
    }
    if (!legalAnswerExists(state)) restoreLegalWords(rt);
    const blocked = new Set(state.purged);
    blocked.add(ch);
    if (!leavesLegalWordInEveryPool(state, blocked)) {
      const player = state.phase === 'purge' || state.pendingPurge > 0;
      emit(rt, {
        type: 'message',
        text: `Purging ${ch.toUpperCase()} would leave no legal words.${player ? ' Pick another letter.' : ''}`,
      });
      return false;
    }
    state.purged.push(ch);
    // If a finished round is still in state and its answer contains the letter,
    // swap that dead answer for a valid one. The real next answer is chosen when
    // the next round starts, but this keeps every stale read consistent.
    if (!liveRound && state.round && state.round.answer.includes(ch)) {
      const remaining = legalAnswers(state);
      if (remaining.length > 0) state.round.answer = rngPick(state, remaining);
    }
    emit(rt, { type: 'letterPurged', letter: ch });
    return true;
  }

  function purgeRandomLetter(rt: Runtime): boolean {
    const state = rt.state;
    const liveRound = state.phase === 'round' ? state.round : undefined;
    const blocked = new Set<string>(state.purged);
    if (liveRound) {
      for (const letter of liveRound.answer) blocked.add(letter);
    }
    const candidates = ALPHABET.filter((letter) => {
      if (blocked.has(letter)) return false;
      const after = new Set(state.purged);
      after.add(letter);
      return leavesLegalWordInEveryPool(state, after);
    });
    if (candidates.length === 0) {
      emit(rt, { type: 'message', text: 'No letter can be purged right now.' });
      return false;
    }
    return purgeLetterNow(rt, rngPick(state, candidates));
  }

  // ── items / spells ───────────────────────────────────────────────────────

  function addItem(rt: Runtime, id: string): boolean {
    const state = rt.state;
    const def = itemById.get(id);
    if (!def) return false;
    if (!itemAvailable(state, def)) {
      emit(rt, { type: 'message', text: `${def.name} is not available yet.` });
      return false;
    }
    const equip = itemSlots(def) === 0 || canEquip(state, def);
    const item: ItemInstance = {
      instance: uid(state, 'i'),
      id: def.id,
      data: { ...(def.initial ?? {}) },
      equipped: equip,
    };
    state.items.push(item);
    emit(rt, { type: 'itemAcquired', item: itemView(state, item) });
    if (!equip) {
      emit(rt, {
        type: 'message',
        text: `No free item slot for ${def.name}. It is in your bag — equip it in a shop.`,
      });
    }
    if (def.onAcquire) {
      applyEffects(rt, def.onAcquire({ state, self: item }), { kind: 'item', instance: item.instance }, item.instance);
    }
    if (equip && def.equipMaxArmor) {
      changeMaxArmor(rt, def.equipMaxArmor);
    }
    return true;
  }

  function equipItem(rt: Runtime, instance: InstanceId): void {
    const state = rt.state;
    const item = findItem(state, instance);
    if (!item) return;
    const def = itemById.get(item.id);
    if (!def) return;
    if (itemSlots(def) === 0 || item.equipped !== false) return;
    if (!canEquip(state, def)) {
      emit(rt, { type: 'message', text: `No free item slot for ${def.name}. Unequip something first.` });
      return;
    }
    item.equipped = true;
    emit(rt, { type: 'itemEquipped', instance, equipped: true });
    if (def.equipMaxArmor) changeMaxArmor(rt, def.equipMaxArmor);
  }

  function unequipItem(rt: Runtime, instance: InstanceId): void {
    const state = rt.state;
    const item = findItem(state, instance);
    if (!item) return;
    const def = itemById.get(item.id);
    if (!def || itemSlots(def) === 0 || item.equipped === false) return;
    item.equipped = false;
    emit(rt, { type: 'itemEquipped', instance, equipped: false });
    if (def.equipMaxArmor) changeMaxArmor(rt, -def.equipMaxArmor);
  }

  function removeItem(rt: Runtime, instance: InstanceId, reason: 'sold' | 'consumed' | 'replaced'): void {
    const state = rt.state;
    const index = state.items.findIndex((i) => i.instance === instance);
    if (index < 0) return;
    const item = state.items[index];
    const def = itemById.get(item.id);
    if (item.equipped !== false && def?.equipMaxArmor) {
      changeMaxArmor(rt, -def.equipMaxArmor);
    }
    state.items.splice(index, 1);
    emit(rt, { type: 'itemRemoved', instance, reason });
  }

  function addSpell(rt: Runtime, id: string): SpellView | null {
    const state = rt.state;
    const def = spellById.get(id);
    if (!def) return null;
    if (state.spells.length >= MAX_SPELLS) {
      emit(rt, {
        type: 'message',
        text: `Spell slots full (${MAX_SPELLS}/${MAX_SPELLS}). Cast a spell to make room.`,
      });
      return null;
    }
    const spell = { instance: uid(state, 's'), id: def.id };
    state.spells.push(spell);
    const view = spellView(spell);
    emit(rt, { type: 'spellGained', spell: view });
    if (state.spells.length === MAX_SPELLS) {
      emit(rt, {
        type: 'message',
        text: `Spell slots full (${MAX_SPELLS}/${MAX_SPELLS}). Cast a spell to make room.`,
      });
    }
    return view;
  }

  /**
   * Muffin Tin: arm the current shop. Each tin eaten this visit adds a stack;
   * every food eaten adds +1 max armor per stack. The armor is permanent, but
   * the counting stops when the shop is left.
   */
  function armMuffinTin(rt: Runtime): void {
    const state = rt.state;
    const shop = state.shop;
    if (!shop || state.phase !== 'shop') return;
    if (state.muffinShopVisit !== shop.visit) {
      state.muffinShopVisit = shop.visit;
      state.muffinStacks = 0;
    }
  }

  function eatFood(rt: Runtime, id: string): void {
    const state = rt.state;
    const def = foodById.get(id);
    if (!def) return;
    if (def.unique && !state.eatenFoods.includes(def.id)) {
      state.eatenFoods.push(def.id);
    }
    const hasPotluck = state.items.some((item) => {
      const itemDef = itemById.get(item.id);
      return Boolean(itemDef?.doubleFood) && isEquipped(item, itemDef);
    });
    // Potluck only doubles the first food of each level, so rerolling a shop
    // cannot multiply the same level's food over and over. Food from rewards
    // goes through this same path, so it counts (and doubles) as well.
    const doubled = hasPotluck && state.potluckLevel !== state.level;
    if (doubled) state.potluckLevel = state.level;
    emit(rt, { type: 'foodEaten', food: def.id, name: def.name });
    applyEffects(rt, doubled ? [...def.effects, ...def.effects] : def.effects, {
      kind: 'food',
      food: def.id,
    });
    const shop = state.shop;
    if (shop && state.phase === 'shop') {
      shop.foodsEaten = (shop.foodsEaten ?? 0) + 1;
      if (state.muffinShopVisit === shop.visit) {
        const stacks = state.muffinStacks ?? 0;
        if (stacks > 0) changeMaxArmor(rt, stacks);
        if (def.id === 'muffin-tin') state.muffinStacks = stacks + 1;
      }
    } else if (def.id === 'muffin-tin') {
      // Eaten outside a shop: a tin never pays for itself, but existing tins
      // still pay now and the new stack waits for the next shop.
      const stacks = state.pendingMuffinStacks ?? 0;
      if (stacks > 0) changeMaxArmor(rt, stacks);
      state.pendingMuffinStacks = stacks + 1;
    }
    runHook(rt, 'onEat', { food: def.id });
  }

  // ── damage / death / revive ──────────────────────────────────────────────

  interface DamageOptions {
    ignoreArmor?: boolean;
    ignoreImmunity?: boolean;
    /** This damage comes from a guess, so the Immunity spell can block it. */
    guess?: boolean;
  }

  function dealDamage(rt: Runtime, amount: number, source: Source, options: DamageOptions = {}): void {
    const state = rt.state;
    if (amount <= 0 || isOver(state)) return;
    let modified = amount;
    for (const item of state.items.slice()) {
      const def = itemById.get(item.id);
      if (!def?.modifyDamage || !isEquipped(item, def)) continue;
      modified = def.modifyDamage({ state, self: item }, modified);
    }
    modified = Math.max(0, Math.floor(modified));
    const round = state.round;

    if (modified <= 0) {
      emit(rt, {
        type: 'damageTaken',
        incoming: 0,
        armorUsed: 0,
        blocked: 0,
        dealt: 0,
        hp: state.hp,
        source,
      });
      return;
    }

    const blocked = (): void => {
      emit(rt, {
        type: 'damageTaken',
        incoming: modified,
        armorUsed: 0,
        blocked: modified,
        dealt: 0,
        hp: state.hp,
        source,
      });
      runHook(rt, 'onDamageTaken', {
        incoming: modified,
        dealt: 0,
        armorUsed: 0,
        blocked: modified,
        source,
      });
    };

    if (round && !options.ignoreImmunity && round.elapsedMs < round.immuneUntilMs) {
      blocked();
      return;
    }

    if (round && options.guess && !options.ignoreImmunity) {
      if (round.elapsedMs < round.guessImmuneUntilMs) {
        blocked();
        return;
      }
      if (round.immuneGuesses > 0) {
        round.immuneGuesses--;
        round.guessImmuneUntilMs = round.elapsedMs + 4_000;
        emit(rt, { type: 'immunityChanged', guessesLeft: round.immuneGuesses });
        blocked();
        return;
      }
    }

    // Armor is a pool of damage reduction, not an all-or-nothing charge:
    // each point soaks one point of the hit before HP is touched.
    const armorPierce = curseDefs(state).reduce(
      (highest, entry) => Math.max(highest, entry.def.armorPierce ?? 0),
      0,
    );
    let armorUsed = round && !options.ignoreArmor
      ? Math.min(state.armor, modified)
      : 0;
    if (armorPierce > 0) {
      armorUsed = Math.min(armorUsed, Math.floor(modified * (1 - armorPierce)));
    }
    if (armorUsed > 0) {
      state.armor -= armorUsed;
      emit(rt, { type: 'armorChanged', armor: state.armor, max: state.maxArmor });
    }

    // Hits that armor does not soak can be softened further. The one-shot food
    // charge is spent even if an equipped item would also reduce the hit.
    let dealt = modified - armorUsed;
    if (dealt > 0 && armorUsed === 0) {
      if ((state.unarmoredHalfCharges ?? 0) > 0) {
        state.unarmoredHalfCharges -= 1;
        dealt = Math.floor(dealt * 0.5);
      }
      let multiplier = 1;
      for (const item of state.items.slice()) {
        const def = itemById.get(item.id);
        if (!def?.unarmoredHitMultiplier || !isEquipped(item, def)) continue;
        multiplier *= def.unarmoredHitMultiplier;
      }
      if (multiplier < 1) dealt = Math.floor(dealt * multiplier);
    }
    if (dealt > 0) {
      state.hp = Math.max(0, state.hp - dealt);
      state.stats.damageTaken += dealt;
      if (round) round.damageTaken += dealt;
    }

    emit(rt, {
      type: 'damageTaken',
      incoming: modified,
      armorUsed,
      blocked: armorUsed,
      dealt,
      hp: state.hp,
      source,
    });

    runHook(rt, 'onDamageTaken', {
      incoming: modified,
      dealt,
      armorUsed,
      blocked: armorUsed,
      source,
    });
    if (isOver(state)) return;

    if (state.hp <= 0) finishDeath(rt, 'damage');
  }

  function finishDeath(rt: Runtime, sourceText: string): void {
    finishRun(rt, sourceText, 'died', true);
  }

  function finishRun(
    rt: Runtime,
    sourceText: string,
    outcome: 'died' | 'timeout',
    allowRevive: boolean,
  ): void {
    const state = rt.state;
    if (isOver(state) || rt.dying) return;
    rt.dying = true;
    try {
      state.hp = 0;
      if (allowRevive) {
        runHook(rt, 'onDeath', { source: sourceText });
        if (state.hp > 0) return;
      }

      const round = state.round;
      if (round) {
        state.stats.rounds++;
        state.stats.playMs += round.elapsedMs;
        runHook(rt, 'onRoundEnd', {
          outcome,
          boss: round.boss,
          damageTaken: round.damageTaken,
        });
        emit(rt, {
          type: 'roundEnded',
          outcome,
          answer: round.answer,
          answers: round.gauntletTotal > 1 ? round.gauntletAnswers.slice() : undefined,
          guesses: round.totalGuesses,
          elapsedMs: round.elapsedMs,
        });
      }

      state.phase = 'over';
      state.over = {
        result: 'defeat',
        answer: round?.answer,
        answers: round && round.gauntletTotal > 1
          ? [...round.gauntletAnswers, round.answer]
          : undefined,
      };
      emit(rt, { type: 'runEnded', result: 'defeat', stats: statsCopy(state) });
    } finally {
      rt.dying = false;
    }
  }

  // ── effects ──────────────────────────────────────────────────────────────

  function applyEffects(rt: Runtime, effects: Effect[], source: Source, self?: InstanceId): void {
    const prevSource = rt.source;
    const prevSelf = rt.self;
    rt.source = source;
    rt.self = self;
    rt.depth++;
    try {
      for (const effect of effects) {
        if (isOver(rt.state)) break;
        applyEffect(rt, effect);
      }
    } finally {
      rt.depth--;
      rt.source = prevSource;
      rt.self = prevSelf;
    }
  }

  function applyEffect(rt: Runtime, effect: Effect): void {
    const state = rt.state;
    const source: Source = rt.self ? { kind: 'item', instance: rt.self } : rt.source;

    switch (effect.type) {
      case 'damage':
        dealDamage(rt, effect.amount, source, { ignoreArmor: effect.ignoreArmor });
        break;
      case 'damageLevel':
        dealDamage(rt, state.level, source);
        break;
      case 'heal':
        heal(rt, effect.amount, source);
        break;
      case 'healPercent':
        heal(rt, Math.max(1, Math.ceil(state.maxHp * (effect.percent / 100))), source);
        break;
      case 'healMissingPercent': {
        const missing = Math.max(0, state.maxHp - state.hp);
        heal(rt, Math.ceil(missing * (effect.percent / 100)), source);
        break;
      }
      case 'healDiceGold': {
        const rolled = rngInt(state, effect.max - effect.min + 1) + effect.min;
        const adjusted = Math.max(1, Math.round(rolled * healMultiplier(state)));
        const applied = heal(rt, rolled, source);
        const excess = Math.max(0, adjusted - applied);
        if (excess > 0) changeGold(rt, excess, source);
        break;
      }
      case 'healOverflowMaxHp': {
        const adjusted = Math.max(1, Math.round(effect.amount * healMultiplier(state)));
        const before = state.hp;
        state.hp = Math.min(state.maxHp, state.hp + adjusted);
        const applied = state.hp - before;
        if (applied > 0) {
          emit(rt, { type: 'healed', amount: applied, hp: state.hp, source });
          runHook(rt, 'onHeal', { amount: applied, hp: state.hp });
        }
        const excess = Math.max(0, adjusted - applied);
        if (excess > 0) {
          runHook(rt, 'onOverheal', { amount: excess, hp: state.hp });
          changeMaxHp(rt, excess, source);
          state.hp = Math.min(state.maxHp, state.hp + excess);
          emit(rt, { type: 'healed', amount: excess, hp: state.hp, source });
        }
        break;
      }
      case 'setHpToMax': {
        const before = state.hp;
        state.hp = state.maxHp;
        if (state.hp > before) {
          emit(rt, { type: 'healed', amount: state.hp - before, hp: state.hp, source });
          runHook(rt, 'onHeal', { amount: state.hp - before, hp: state.hp });
        }
        break;
      }
      case 'maxHp':
        changeMaxHp(rt, effect.delta, source);
        break;
      case 'maxHpMultiply': {
        const target = Math.max(1, Math.round(state.maxHp * effect.factor));
        changeMaxHp(rt, target - state.maxHp, source);
        break;
      }
      case 'hpMultiply': {
        state.hp = Math.max(1, Math.min(state.maxHp, Math.round(state.hp * effect.factor)));
        emit(rt, { type: 'maxHpChanged', maxHp: state.maxHp, hp: state.hp, source });
        break;
      }
      case 'armor':
        changeArmor(rt, effect.delta);
        break;
      case 'refillArmor':
        changeArmor(rt, state.maxArmor - state.armor);
        break;
      case 'maxArmor':
        if (effect.chancePct !== undefined && !rngChance(state, effect.chancePct)) break;
        changeMaxArmor(rt, effect.delta);
        break;
      case 'muffinArmor':
        armMuffinTin(rt);
        break;
      case 'revive': {
        if (isOver(state)) break;
        state.hp = Math.max(1, Math.min(state.maxHp, effect.hp));
        emit(rt, { type: 'revived', hp: state.hp, source });
        break;
      }
      case 'gold':
        changeGold(rt, effect.amount, source);
        break;
      case 'proc': {
        const item = rt.self ? findItem(state, rt.self) : undefined;
        if (item) {
          emit(rt, {
            type: 'itemProc',
            item: item.id,
            instance: item.instance,
            hook: 'onUse',
            text: effect.text,
          });
        } else {
          emit(rt, { type: 'message', text: effect.text });
        }
        break;
      }
      case 'solveGold':
        state.bonusSolveGold = Math.max(0, state.bonusSolveGold + effect.amount);
        emit(rt, { type: 'attributeChanged', stat: 'bonusSolveGold', value: state.bonusSolveGold });
        break;
      case 'addTime': {
        const round = state.round;
        if (!round || round.remainingMs === null) break;
        round.remainingMs = Math.max(0, round.remainingMs + effect.ms);
        emit(rt, {
          type: 'timerChanged',
          remainingMs: round.remainingMs,
          frozen: round.frozenUntilGuess || round.frozenMs > 0,
          source,
        });
        break;
      }
      case 'timeBonus':
        state.bonusTimeMs += effect.ms;
        emit(rt, { type: 'attributeChanged', stat: 'bonusTimeMs', value: state.bonusTimeMs });
        break;
      case 'freezeTime': {
        const round = state.round;
        if (!round) break;
        round.frozenMs += effect.ms;
        emit(rt, {
          type: 'timerChanged',
          remainingMs: round.remainingMs,
          frozen: true,
          source,
        });
        break;
      }
      case 'freezeUntilGuess': {
        const round = state.round;
        if (!round) break;
        if (round.remainingMs === null) {
          round.freeLeft += 1;
          round.nextFreeUnobscured = true;
          emit(rt, { type: 'freeGuessesChanged', remaining: round.freeLeft, source });
          emit(rt, { type: 'message', text: 'No clock. The next guess is free and unobscured.' });
          break;
        }
        round.frozenUntilGuess = true;
        round.freeLeft += 1;
        round.nextFreeUnobscured = true;
        emit(rt, { type: 'freeGuessesChanged', remaining: round.freeLeft, source });
        emit(rt, {
          type: 'timerChanged',
          remainingMs: round.remainingMs,
          frozen: true,
          source,
        });
        break;
      }
      case 'freeGuesses': {
        const round = state.round;
        if (!round) break;
        round.freeLeft = Math.max(0, round.freeLeft + effect.count);
        emit(rt, { type: 'freeGuessesChanged', remaining: round.freeLeft, source });
        break;
      }
      case 'freeGuessBonus':
        state.freeGuessBonus += effect.delta;
        emit(rt, { type: 'attributeChanged', stat: 'freeGuessBonus', value: state.freeGuessBonus });
        break;
      case 'makeGuessFree': {
        if (effect.chancePct !== undefined && !rngChance(state, effect.chancePct)) break;
        rt.pendingFree = true;
        rt.pendingFreeSource = rt.self ? { kind: 'item', instance: rt.self } : source;
        break;
      }
      case 'immunity': {
        const round = state.round;
        if (!round) break;
        round.immuneGuesses += effect.guesses;
        emit(rt, { type: 'immunityChanged', guessesLeft: round.immuneGuesses });
        break;
      }
      case 'timedImmunity': {
        const round = state.round;
        if (!round) break;
        round.immuneUntilMs = Math.max(round.immuneUntilMs, round.elapsedMs + effect.ms);
        emit(rt, { type: 'immunityChanged', guessesLeft: round.immuneGuesses });
        break;
      }
      case 'revealYellow': {
        const round = state.round;
        if (!round) break;
        if (foodRevealFails(state, source)) break;
        const known = new Set<string>();
        for (const guess of round.guesses) {
          const shown = presentGuess(state, guess).tiles;
          shown.forEach((tile, index) => {
            // A tile hidden by a vision curse told the player nothing, even if
            // the underlying letter was actually in the answer.
            const letter = guess.word[index];
            if (
              letter
              && letter !== ' '
              && (tile === 'correct' || tile === 'present' || tile === 'hit')
            ) {
              known.add(letter);
            }
          });
        }
        for (const [letter, status] of Object.entries(round.hints ?? {})) {
          if (status === 'present') known.add(letter);
        }
        const letters = round.answer.split('').filter((ch) => !known.has(ch));
        if (letters.length > 0) {
          hintLetter(rt, rngPick(state, letters), 'present');
        } else {
          emit(rt, { type: 'message', text: 'Omen finds nothing new.' });
        }
        break;
      }
      case 'revealLetter': {
        if (foodRevealFails(state, source)) break;
        revealPermanentLetter(rt, effect.letter);
        break;
      }
      case 'revealPermanentRandom': {
        if (foodRevealFails(state, source)) break;
        const candidates = ALPHABET.filter(
          (letter) => !state.purged.includes(letter) && !state.permanentReveals.includes(letter),
        );
        if (candidates.length === 0) {
          emit(rt, { type: 'message', text: 'Every letter is already known or purged.' });
          break;
        }
        revealPermanentLetter(rt, rngPick(state, candidates));
        break;
      }
      case 'revealRandom':
        if (foodRevealFails(state, source)) break;
        revealRandomLetters(rt, effect.count);
        break;
      case 'revealAbsent':
        if (foodRevealFails(state, source)) break;
        revealAbsentLetters(rt, effect.count);
        break;
      case 'pendingAbsent':
        state.pendingAbsent += effect.count;
        if ((effect.rounds ?? 1) > 1) state.pendingAbsentLater += effect.count;
        break;
      case 'purgeLetter':
        purgeLetterNow(rt, effect.letter);
        break;
      case 'purgeRandomLetter':
        purgeRandomLetter(rt);
        break;
      case 'clearBlacklist':
        clearBlacklist(rt);
        break;
      case 'randomChoice': {
        if (effect.options.length === 0) break;
        const choice = effect.options[rngInt(state, effect.options.length)];
        for (const nested of choice) {
          if (isOver(state)) break;
          applyEffect(rt, nested);
        }
        break;
      }
      case 'giveSpell': {
        if (effect.chancePct !== undefined && !rngChance(state, effect.chancePct)) break;
        const id = effect.spell === 'random'
          ? (content.spells.length > 0 ? rngPick(state, content.spells).id : null)
          : effect.spell;
        if (id) addSpell(rt, id);
        break;
      }
      case 'removeSpell': {
        const index = state.spells.findIndex((spell) => spell.id === effect.spell);
        if (index < 0) break;
        state.spells.splice(index, 1);
        const name = spellById.get(effect.spell)?.name ?? effect.spell;
        emit(rt, { type: 'message', text: `${name} changes hands.` });
        break;
      }
      case 'removeRandomSpell': {
        if (state.spells.length === 0) break;
        const index = rngInt(state, state.spells.length);
        const [spell] = state.spells.splice(index, 1);
        const name = spellById.get(spell.id)?.name ?? spell.id;
        emit(rt, { type: 'message', text: `${name} changes hands.` });
        break;
      }
      case 'giveMissingSpells': {
        const owned = new Set(state.spells.map((spell) => spell.id));
        for (const spell of content.spells) {
          if (owned.has(spell.id)) continue;
          if (effect.chancePct !== undefined && !rngChance(state, effect.chancePct)) continue;
          addSpell(rt, spell.id);
        }
        break;
      }
      case 'openShop':
        openShop(rt);
        break;
      case 'parrotSuggest': {
        if (state.phase !== 'round' || !state.round) break;
        const candidates = parrotCandidates(state);
        const word = chooseParrotWord(
          candidates,
          state.round.answer,
          (items) => rngPick(state, [...items]),
        );
        if (word) {
          emit(rt, {
            type: 'parrotSuggestion',
            word,
            ...(effect.flavor ? { flavor: effect.flavor } : {}),
            ...(effect.source ? { source: effect.source } : {}),
          });
          if (effect.source === 'necronomicon') {
            const cost = Math.min(
              Math.ceil(state.maxHp * 0.13),
              Math.max(0, state.maxHp - 1),
            );
            if (cost > 0) {
              applyEffects(rt, [
                { type: 'maxHp', delta: -cost },
                { type: 'message', text: 'The book takes something from you...' },
              ], source, rt.self);
            }
          }
        }
        break;
      }
      case 'parrotSay':
        emit(rt, { type: 'parrotSays', text: effect.text });
        break;
      case 'startBattle':
        startEventBattle(rt);
        break;
      case 'rerollShop': {
        const shop = state.shop;
        if (!shop || state.phase !== 'shop') break;
        shop.offers = generateOffers(rt);
        shop.foodOffers = shop.offers.filter((offer) => offer.kind === 'eat').length;
        shop.foodsBought = 0;
        emit(rt, {
          type: 'shopRerolled',
          offers: clone(shop.offers),
          rerollCost: shop.rerollCost,
        });
        break;
      }
      case 'castSpell': {
        if (effect.chancePct !== undefined && !rngChance(state, effect.chancePct)) break;
        const id = effect.spell === 'random'
          ? (content.spells.length > 0 ? rngPick(state, content.spells).id : null)
          : effect.spell;
        if (id) castSpellById(rt, id);
        break;
      }
      case 'randomGuesses':
        if (effect.chancePct !== undefined && !rngChance(state, effect.chancePct)) break;
        playRandomGuesses(rt, effect.count, effect.excludeLetters);
        break;
      case 'curseblade': {
        const round = state.round;
        if (!round || state.phase !== 'round') break;
        if (autoguessFails(state)) {
          emit(rt, { type: 'message', text: 'Triggerless swallows the autoguess.' });
          break;
        }
        const pool = answerPool(state, round.wordLength ?? 5);
        const word = chooseCursebladeWord({
          answers: pool,
          valid: new Set(pool),
          answer: round.answer,
          excluded: new Set([
            ...state.blacklist,
            ...round.guesses.map((guess) => guess.word),
          ]),
          pick: (items) => rngPick(state, [...items]),
          firstEver: !state.cursebladePlayed,
        });
        if (word) {
          if (!state.cursebladePlayed) {
            state.cursebladePlayed = true;
            emit(rt, { type: 'cursebladeFirstPlayed' });
          }
          scorePlayerGuess(rt, word, 'friend');
        } else {
          emit(rt, {
            type: 'message',
            text: 'The Curseblade finds no clean clue this round.',
          });
        }
        break;
      }
      case 'queueRandomGuesses':
        state.nextRoundRandomGuesses += effect.count;
        break;
      case 'permanentRandomGuesses':
        state.permanentRandomGuesses += effect.count;
        break;
      case 'permanentRoundStartSpell':
        // Repeated applications stack. Potluck doubles the first food of a
        // level, so a Gourmand's Moon Cake autocasts two Omens each round.
        state.permanentRoundStartSpells.push(effect.spell);
        break;
      case 'permanentRoundStartWord':
        state.permanentRoundStartWord = effect.word;
        break;
      case 'queueNextRoundWord':
        state.nextRoundWord = effect.word;
        break;
      case 'queueNextRoundReveal': {
        if (foodRevealFails(state, source)) break;
        const rounds = Math.max(1, Math.floor(effect.rounds ?? 1));
        if (rounds === 1) {
          for (const letter of effect.letters) {
            if (!state.nextRoundReveals.includes(letter)) state.nextRoundReveals.push(letter);
          }
        } else {
          state.timedReveals = [
            ...(state.timedReveals ?? []),
            { letters: [...effect.letters], rounds },
          ];
        }
        break;
      }
      case 'disableVisionThisRound':
        if (state.round && !state.round.visionDisabled) {
          state.round.visionDisabled = true;
          emit(rt, { type: 'message', text: 'Vision curses fade for the rest of the round.' });
        }
        break;
      case 'weakenVisionCurses':
        if (!state.visionCurseChanceReduced) {
          state.visionCurseChanceReduced = true;
          emit(rt, {
            type: 'message',
            text: 'Vision curses weaken: 50% becomes 30%, and 80% becomes 60%.',
          });
        }
        break;
      case 'friendGuesses':
        playFriendGuesses(rt, effect.count);
        break;
      case 'autoGuess': {
        const round = state.round;
        if (!round || state.phase !== 'round') break;
        if (autoguessFails(state)) {
          emit(rt, { type: 'message', text: 'Triggerless swallows the autoguess.' });
          break;
        }
        playFixedAutoguess(rt, effect.word);
        break;
      }
      case 'eatBurst': {
        for (let index = 0; index < effect.count; index++) {
          runHook(rt, 'onEat', { food: 'a seven-course meal' });
          if (isOver(state)) break;
        }
        break;
      }
      case 'grow': {
        if (!rt.self) break;
        const item = findItem(state, rt.self);
        if (!item) break;
        item.data[effect.stat] = (item.data[effect.stat] ?? 0) + effect.by;
        emit(rt, { type: 'itemGrew', instance: item.instance, stat: effect.stat, value: item.data[effect.stat] });
        break;
      }
      case 'setItemData': {
        if (!rt.self) break;
        const item = findItem(state, rt.self);
        if (!item) break;
        item.data[effect.stat] = effect.value;
        emit(rt, { type: 'itemDataChanged', instance: item.instance, stat: effect.stat, value: effect.value });
        break;
      }
      case 'consumeSelf': {
        if (!rt.self) break;
        removeItem(rt, rt.self, 'consumed');
        break;
      }
      case 'addItem':
        addItem(rt, effect.item);
        break;
      case 'addRandomItem': {
        const owned = new Set(
          state.items.filter((i) => itemById.get(i.id)?.kind === 'gear').map((i) => i.id),
        );
        const pool = content.items.filter(
          (i) => !i.noSpawn
            && i.rarity !== 'rare'
            && itemAvailable(state, i)
            && (i.kind !== 'gear' || !owned.has(i.id)),
        );
        if (pool.length > 0) addItem(rt, rngPick(state, pool).id);
        break;
      }
      case 'addRandomRelic': {
        const owned = new Set(
          state.items
            .filter((i) => itemById.get(i.id)?.rarity === 'rare')
            .map((i) => i.id),
        );
        const rare = content.items.filter(
          (i) => !i.noSpawn && i.rarity === 'rare' && itemAvailable(state, i),
        );
        const pool = rare.filter((i) => !owned.has(i.id));
        if (pool.length > 0) addItem(rt, rngPick(state, pool).id);
        else emit(rt, { type: 'message', text: 'You already own every rare item.' });
        break;
      }
      case 'addRandomCurse': {
        const pool = eligibleCurses(state, false);
        if (pool.length === 0) {
          emit(rt, { type: 'message', text: 'No curse is available.' });
          break;
        }
        applyCurse(rt, pickWeighted(state, pool).id);
        break;
      }
      case 'addPreviewItem': {
        const item = state.happening?.previewItem;
        if (item) addItem(rt, item);
        else emit(rt, { type: 'message', text: 'No item is available.' });
        break;
      }
      case 'addPreviewFood': {
        const food = state.happening?.previewFood;
        if (food) eatFood(rt, food);
        else emit(rt, { type: 'message', text: 'No food is available.' });
        break;
      }
      case 'addPreviewCurse': {
        const curse = state.happening?.previewCurse;
        if (curse) applyCurse(rt, curse);
        else emit(rt, { type: 'message', text: 'No curse is available.' });
        break;
      }
      case 'eat':
        eatFood(rt, effect.food);
        break;
      case 'eatRandom': {
        const pool = content.foods.filter((food) => foodAvailable(state, food));
        if (pool.length > 0) eatFood(rt, rngPick(state, pool).id);
        break;
      }
      case 'slots':
        state.slots = Math.max(0, state.slots + effect.delta);
        emit(rt, { type: 'slotsChanged', slots: state.slots });
        if (effect.delta < 0) {
          const dropped = enforceSlotCapacity(rt, state);
          if (dropped.length > 0) {
            emit(rt, {
              type: 'message',
              text: `Slots tightened. Moved to the bag: ${dropped.join(', ')}.`,
            });
          }
        }
        break;
      case 'resetSlotsToStart': {
        const character = content.characters.find((entry) => entry.id === state.character);
        const startSlots = STARTING_ITEM_SLOTS + (character?.bonusSlots ?? 0);
        const target = Math.min(state.slots, startSlots);
        if (target !== state.slots) {
          state.slots = target;
          emit(rt, { type: 'slotsChanged', slots: state.slots });
          const dropped = enforceSlotCapacity(rt, state);
          if (dropped.length > 0) {
            emit(rt, {
              type: 'message',
              text: `Slots tightened. Moved to the bag: ${dropped.join(', ')}.`,
            });
          }
        }
        break;
      }
      case 'resetArmorToStart': {
        const character = content.characters.find((entry) => entry.id === state.character);
        const target = Math.min(state.maxArmor, character?.armor ?? state.maxArmor);
        if (target !== state.maxArmor) {
          state.maxArmor = target;
          state.armor = Math.min(state.armor, target);
          emit(rt, { type: 'armorChanged', armor: state.armor, max: state.maxArmor });
        }
        break;
      }
      case 'shopWildcardSlots':
        state.shopWildcardBonus += effect.count;
        emit(rt, {
          type: 'message',
          text: `Future shops gain ${effect.count} wildcard offer${effect.count === 1 ? '' : 's'}.`,
        });
        break;
      case 'pendingPurge':
        state.pendingPurge += effect.count;
        break;
      case 'addCurse':
        applyCurse(rt, effect.curse);
        break;
      case 'removeRandomCurse': {
        if (effect.chancePct !== undefined && !rngChance(state, effect.chancePct)) break;
        if (state.curses.length === 0) break;
        removeCurseEntry(rt, rngPick(state, state.curses).id);
        break;
      }
      case 'queueLastAnswer':
        if (state.lastAnswer) state.nextRoundGuess = state.lastAnswer;
        break;
      case 'damageCapNextRound':
        state.nextRoundDamageCap = effect.amount;
        break;
      case 'unarmoredHalfCharges':
        state.unarmoredHalfCharges = (state.unarmoredHalfCharges ?? 0) + effect.count;
        break;
      case 'visionCounts':
        state.visionCountsRounds = Math.max(state.visionCountsRounds ?? 0, effect.rounds);
        break;
      case 'armSpellDouble':
        state.nextSpellDouble = true;
        break;
      case 'armSaleDouble':
        state.nextSaleDoubles = (state.nextSaleDoubles ?? 0) + 2;
        break;
      case 'awaitCurseRemoval':
        state.pendingCurseRemoval += 1;
        break;
      case 'bossData': {
        const round = state.round;
        if (!round?.boss) break;
        round.bossState[effect.key] = effect.value;
        emit(rt, { type: 'bossStateChanged', boss: round.boss, state: { ...round.bossState } });
        break;
      }
      case 'message':
        emit(rt, { type: 'message', text: effect.text });
        break;
    }
  }

  // ── hooks ────────────────────────────────────────────────────────────────

  interface ProcSnapshot {
    gold: number;
    hp: number;
    maxHp: number;
    armor: number;
    maxArmor: number;
    slots: number;
    freeLeft: number;
    pendingFree: boolean;
    spells: Map<string, number>;
    items: Set<string>;
    curses: Map<string, number>;
    purged: Set<string>;
    hints: Map<string, string | undefined>;
    permanentReveals: Set<string>;
    nextSpellDouble: boolean;
    nextSaleDoubles: number;
    nextRoundGuess?: string;
    nextRoundRandomGuesses: number;
    permanentRandomGuesses: number;
    bonusTimeMs: number;
    remainingMs: number | null;
    immuneGuesses: number;
    immuneUntilMs: number;
    guessImmuneUntilMs: number;
    nextRoundDamageCap?: number;
    freeGuessBonus: number;
    pendingPurge: number;
    pendingAbsent: number;
    pendingAbsentLater: number;
    pendingCurseRemoval: number;
    visionCountsRounds: number;
    blacklist: number;
    guesses: number;
    frozenMs: number;
    frozenUntilGuess: boolean;
    nextFreeUnobscured: boolean;
  }

  const countIds = (ids: string[]): Map<string, number> => {
    const counts = new Map<string, number>();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
  };

  function snapshotProc(rt: Runtime): ProcSnapshot {
    const state = rt.state;
    const round = state.round;
    return {
      gold: state.gold,
      hp: state.hp,
      maxHp: state.maxHp,
      armor: state.armor,
      maxArmor: state.maxArmor,
      slots: state.slots,
      freeLeft: round?.freeLeft ?? 0,
      pendingFree: rt.pendingFree,
      spells: countIds(state.spells.map((spell) => spell.id)),
      items: new Set(state.items.map((item) => item.id)),
      curses: countIds(state.curses.map((entry) => entry.id)),
      purged: new Set(state.purged),
      hints: new Map(Object.entries(round?.hints ?? {})),
      permanentReveals: new Set(state.permanentReveals),
      nextSpellDouble: state.nextSpellDouble === true,
      nextSaleDoubles: state.nextSaleDoubles ?? 0,
      nextRoundGuess: state.nextRoundGuess,
      nextRoundRandomGuesses: state.nextRoundRandomGuesses,
      permanentRandomGuesses: state.permanentRandomGuesses,
      bonusTimeMs: state.bonusTimeMs,
      remainingMs: round?.remainingMs ?? null,
      immuneGuesses: round?.immuneGuesses ?? 0,
      immuneUntilMs: round?.immuneUntilMs ?? 0,
      guessImmuneUntilMs: round?.guessImmuneUntilMs ?? 0,
      nextRoundDamageCap: state.nextRoundDamageCap,
      freeGuessBonus: state.freeGuessBonus,
      pendingPurge: state.pendingPurge,
      pendingAbsent: state.pendingAbsent,
      pendingAbsentLater: state.pendingAbsentLater,
      pendingCurseRemoval: state.pendingCurseRemoval,
      visionCountsRounds: state.visionCountsRounds ?? 0,
      blacklist: state.blacklist.length,
      guesses: round?.guesses.length ?? 0,
      frozenMs: round?.frozenMs ?? 0,
      frozenUntilGuess: round?.frozenUntilGuess ?? false,
      nextFreeUnobscured: round?.nextFreeUnobscured ?? false,
    };
  }

  function procDetails(
    before: ProcSnapshot,
    rt: Runtime,
    hook: HookName,
  ): { text: string; changes: ProcChange[] } {
    const state = rt.state;
    const round = state.round;
    const parts: string[] = [];
    const changes: ProcChange[] = [];
    const signed = (value: number): string => `${value > 0 ? '+' : ''}${value}`;

    const gold = state.gold - before.gold;
    if (gold !== 0) {
      parts.push(`${signed(gold)} gold`);
      if (gold > 0) changes.push({ kind: 'gold', amount: gold });
    }
    const hp = state.hp - before.hp;
    if (hp !== 0) {
      parts.push(`${signed(hp)} HP`);
      if (hp > 0) changes.push({ kind: 'hp', amount: hp });
    }
    const maxHp = state.maxHp - before.maxHp;
    if (maxHp !== 0) {
      parts.push(`${signed(maxHp)} max HP`);
      if (maxHp > 0) changes.push({ kind: 'maxHp', amount: maxHp });
    }
    const armor = state.armor - before.armor;
    if (armor !== 0) {
      parts.push(`${signed(armor)} armor`);
      if (armor > 0) changes.push({ kind: 'armor', amount: armor });
    }
    const maxArmor = state.maxArmor - before.maxArmor;
    if (maxArmor !== 0) {
      parts.push(`${signed(maxArmor)} max armor`);
      if (maxArmor > 0) changes.push({ kind: 'maxArmor', amount: maxArmor });
    }
    const slots = state.slots - before.slots;
    if (slots !== 0) parts.push(`${signed(slots)} item slot${Math.abs(slots) === 1 ? '' : 's'}`);

    for (const [id, count] of countIds(state.spells.map((spell) => spell.id))) {
      const gained = count - (before.spells.get(id) ?? 0);
      if (gained > 0) {
        parts.push(`+${gained > 1 ? `${gained} ` : ''}${spellById.get(id)?.name ?? id}`);
        changes.push({ kind: 'spell', id, count: gained });
      }
    }
    for (const id of state.items.map((item) => item.id)) {
      if (!before.items.has(id)) parts.push(`+${itemById.get(id)?.name ?? id}`);
    }
    for (const [id, count] of countIds(state.curses.map((entry) => entry.id))) {
      const gained = count - (before.curses.get(id) ?? 0);
      const curseDef = curseById.get(id);
      const curseName = curseDef
        ? localizedCurse(curseDef, state.language ?? content.language).name
        : id;
      if (gained > 0) parts.push(`+${curseName} curse`);
      else if (gained < 0) parts.push(`-${curseName}`);
    }
    for (const letter of state.purged) {
      if (!before.purged.has(letter)) parts.push(`purged ${letter.toUpperCase()}`);
    }
    for (const [letter, status] of Object.entries(round?.hints ?? {})) {
      if (before.hints.get(letter) === status) continue;
      parts.push(status === 'present'
        ? `revealed ${letter.toUpperCase()}`
        : `ruled out ${letter.toUpperCase()}`);
    }
    for (const letter of state.permanentReveals) {
      if (!before.permanentReveals.has(letter)) {
        parts.push(`revealed ${letter.toUpperCase()} for good`);
      }
    }

    if (round) {
      const free = round.freeLeft - before.freeLeft;
      if (free > 0) parts.push(`+${free} free guess${free === 1 ? '' : 'es'}`);
      if (round.immuneGuesses > before.immuneGuesses) parts.push('Immunity');
      if (round.immuneUntilMs > before.immuneUntilMs) parts.push('opening shield');
      if (round.guessImmuneUntilMs > before.guessImmuneUntilMs) parts.push('guess shield');
      if (round.remainingMs !== null && before.remainingMs !== null) {
        const delta = round.remainingMs - before.remainingMs;
        if (delta >= 1_000) parts.push(`+${Math.round(delta / 1_000)}s`);
        else if (delta <= -1_000) parts.push(`${Math.round(delta / 1_000)}s`);
      }
      if (round.guesses.length > before.guesses) {
        const words = round.guesses.slice(before.guesses)
          .map((guess) => placedLetters(guess.word).toUpperCase());
        if (words.length > 0) parts.push(`guessed ${words.join(' ')}`);
      }
    }
    if (!before.pendingFree && rt.pendingFree) {
      parts.push(hook === 'onGuessScored' ? 'free guess' : 'next guess free');
    }
    if (!before.nextSpellDouble && state.nextSpellDouble) parts.push('next spell doubled');
    const sales = (state.nextSaleDoubles ?? 0) - before.nextSaleDoubles;
    if (sales > 0) parts.push(`next sale${sales === 1 ? '' : 's'} doubled`);
    if (!before.nextRoundGuess && state.nextRoundGuess) parts.push('next round auto-guess');
    const queuedGuesses = state.nextRoundRandomGuesses - before.nextRoundRandomGuesses;
    if (queuedGuesses > 0) {
      parts.push(`next round autoguess${queuedGuesses === 1 ? '' : 'es'}`);
    }
    if (state.permanentRandomGuesses > before.permanentRandomGuesses) {
      parts.push('round-start autoguess for good');
    }
    if (state.bonusTimeMs > before.bonusTimeMs) {
      parts.push(`+${Math.round((state.bonusTimeMs - before.bonusTimeMs) / 1_000)}s next round`);
    }
    if (
      state.nextRoundDamageCap !== undefined
      && state.nextRoundDamageCap !== before.nextRoundDamageCap
    ) {
      parts.push('next round damage capped');
    }
    if (state.blacklist.length > before.blacklist) {
      parts.push(`+${state.blacklist.length - before.blacklist} blacklist`);
    }
    const freeBonus = state.freeGuessBonus - before.freeGuessBonus;
    if (freeBonus !== 0) parts.push(`${signed(freeBonus)} free guess${Math.abs(freeBonus) === 1 ? '' : 'es'}`);
    const pendingPurge = state.pendingPurge - before.pendingPurge;
    if (pendingPurge > 0) parts.push(`+${pendingPurge} purge`);
    const pendingAbsent = state.pendingAbsent - before.pendingAbsent;
    const pendingAbsentLater = state.pendingAbsentLater - before.pendingAbsentLater;
    if (pendingAbsentLater > 0) {
      parts.push(`+${pendingAbsentLater} reveal for 2 rounds`);
    } else if (pendingAbsent > 0) {
      parts.push(`+${pendingAbsent} reveal next round`);
    }
    const pendingRemoval = state.pendingCurseRemoval - before.pendingCurseRemoval;
    if (pendingRemoval > 0) parts.push('curse removal');
    if ((state.visionCountsRounds ?? 0) > before.visionCountsRounds) {
      parts.push(`counts for ${state.visionCountsRounds} rounds`);
    }
    if (round && round.frozenMs > before.frozenMs) parts.push('clock frozen');
    if (round?.frozenUntilGuess && !before.frozenUntilGuess) parts.push('clock frozen');
    if (round?.nextFreeUnobscured && !before.nextFreeUnobscured) {
      parts.push('next guess unobscured');
    }

    return { text: [...new Set(parts)].join(' · '), changes };
  }

  function runHook<H extends HookName>(rt: Runtime, hook: H, payload: HookPayloads[H]): void {
    const state = rt.state;
    if (rt.depth > 10 || isOver(state)) return;
    const roundStartSpells = hook === 'onRoundStart' ? state.spells.length : undefined;

    const bossId = state.round?.boss;
    if (bossId) {
      const boss = bossById.get(bossId);
      const handler = boss?.on?.[hook] as
        | ((ctx: { state: RunState }, payload: HookPayloads[H]) => Effect[])
        | undefined;
      if (handler) {
        const effects = handler({ state }, payload);
        if (effects.length > 0) {
          applyEffects(rt, effects, { kind: 'boss', boss: bossId });
        }
      }
    }

    for (const item of state.items.slice()) {
      if (!findItem(state, item.instance)) continue;
      const def = itemById.get(item.id);
      if (!def || !isEquipped(item, def)) continue;
      const handler = def.on?.[hook] as
        | ((ctx: ItemCtx, payload: HookPayloads[H]) => Effect[])
        | undefined;
      if (!handler) continue;
      const effects = handler({ state, self: item, roundStartSpells }, payload);
      if (effects.length === 0) continue;
      const before = snapshotProc(rt);
      applyEffects(rt, effects, { kind: 'item', instance: item.instance }, item.instance);
      const { text, changes } = procDetails(before, rt, hook);
      if (text) {
        emit(rt, {
          type: 'itemProc',
          item: item.id,
          instance: item.instance,
          hook,
          text,
          changes,
        });
      }
      if (isOver(state)) break;
    }
  }

  // ── presentation ─────────────────────────────────────────────────────────

  /** Answers still consistent with every clue the player can see. */
  function parrotCandidates(state: RunState): string[] {
    const round = state.round;
    if (!round) return [];
    const hints = Object.entries(round.hints ?? {});
    return possibleWords(answerPool(state, round.wordLength ?? 5), {
      clues: round.guesses.map((guess) => presentGuess(state, guess)),
      presentHints: hints
        .filter(([, status]) => status === 'present')
        .map(([letter]) => letter),
      absentHints: hints
        .filter(([, status]) => status === 'absent')
        .map(([letter]) => letter),
      purged: state.purged,
      excluded: [...state.blacklist, ...round.guesses.map((guess) => guess.word)],
    });
  }

  function presentGuess(state: RunState, guess: ScoredGuess): PresentedGuess {
    const bossId = state.round?.boss;
    const boss = bossId ? bossById.get(bossId) : undefined;
    if (boss?.present) {
      return boss.present({ state }, guess);
    }

    const vision = guess.unobscured || state.round?.visionDisabled
      ? []
      : curseDefs(state).filter((entry) => entry.def.tags.includes('vision'));
    const blankCells = new Set<number>(guess.blanks ?? []);
    for (let index = 0; index < guess.word.length; index++) {
      if (guess.word[index] === ' ') blankCells.add(index);
    }
    let tiles = guess.truth.slice().map((tile, index) =>
      blankCells.has(index) ? 'blank' : tile,
    ) as TileShown[];
    for (const entry of vision) {
      for (const effect of entry.def.vision ?? []) {
        if (effect.kind === 'ambiguousLetters') {
          const letters = new Set(effect.letters.split(''));
          tiles = tiles.map((tile, index) =>
            !blankCells.has(index)
            && letters.has(guess.word[index])
            && (tile === 'correct' || tile === 'present')
              ? 'hit'
              : tile,
          );
        }
      }
    }
    const positionHides = guess.positionHides ? new Set(guess.positionHides) : null;
    const letterHides = guess.letterHides ? new Set(guess.letterHides) : null;
    const beforeHide = tiles.slice();
    const positionHidden = new Set<number>();
    for (const entry of vision) {
      for (const effect of entry.def.vision ?? []) {
        if (effect.kind === 'hidePosition') {
          if (
            (positionHides ? positionHides.has(effect.index) : true)
            && effect.index >= 0
            && effect.index < tiles.length
            && !blankCells.has(effect.index)
            && tiles[effect.index] !== 'blank'
          ) {
            tiles[effect.index] = 'hidden';
            positionHidden.add(effect.index);
          }
        } else if (effect.kind === 'hideLetters') {
          if (letterHides) {
            tiles = tiles.map((tile, index) =>
              !blankCells.has(index) && letterHides.has(index) ? 'hidden' : tile,
            );
          }
        }
      }
    }

    // A hidden colored tile can leave a visible duplicate looking absent. Move
    // that color onto the duplicate so the keyboard does not lie about the
    // letter. Greens become yellows because the duplicate is not in that slot.
    const transferred = new Set<number>();
    for (const index of positionHidden) {
      const status = beforeHide[index];
      if (status !== 'correct' && status !== 'present' && status !== 'hit') continue;
      const letter = guess.word[index];
      const target = tiles.findIndex((tile, at) =>
        at !== index
        && !blankCells.has(at)
        && !transferred.has(at)
        && tile === 'absent'
        && guess.word[at] === letter,
      );
      if (target < 0) continue;
      tiles[target] = status === 'hit' ? 'hit' : 'present';
      transferred.add(target);
    }
    for (const index of blankCells) {
      if (index >= 0 && index < tiles.length) tiles[index] = 'blank';
    }

    const tally = state.items.some((item) => {
      const def = itemById.get(item.id);
      return def?.id === 'tally-lens' && isEquipped(item, def);
    });
    const snack = (state.visionCountsRounds ?? 0) > 0;
    const counts = vision.length > 0 && (tally || snack)
      ? truthCounts(guess.truth)
      : undefined;
    return { word: guess.word, tiles, counts };
  }

  // ── answers ──────────────────────────────────────────────────────────────

  function chooseAnswer(rt: Runtime, boss?: BossDef, wordLength = 5): string {
    const state = rt.state;
    restoreLegalWords(rt, wordLength);
    const combinedAnswers = answerPool(state, wordLength);
    // The run language keeps its full normal answer list. Boss hard pools stay
    // local-first: local hard answers, then local answers, then the combined
    // run-plus-chosen-partners pool. No non-selected language can leak in.
    const localAnswers = wordLength === 6 ? content.answers6 : content.answers;
    const localHard = wordLength === 6 ? content.hardAnswers6 : content.hardAnswers;
    const hardPool = localHard.filter((word) => localAnswers.includes(word));
    const pools = boss?.answerPool === 'hard'
      ? [hardPool, localAnswers, combinedAnswers]
      : [combinedAnswers];
    const excluded = state.simpleWords && !NO_SIMPLE_EXCEPTION_CHARACTERS.has(state.character)
      ? (wordLength === 6 ? content.simpleExcluded6 : content.simpleExcluded)
      : null;
    const allowed = (word: string): boolean => !excluded || !excluded.has(word);

    const clean = (pool: readonly string[], checkBlacklist: boolean): string[] =>
      pool.filter((word) => {
        if (!allowed(word)) return false;
        if (checkBlacklist && state.blacklist.includes(word)) return false;
        if (state.usedAnswers.includes(word)) return false;
        if (word.split('').some((ch) => state.purged.includes(ch))) return false;
        return true;
      });

    const pick = (candidates: string[]): string => {
      const answer = rngPick(state, candidates);
      state.usedAnswers.push(answer);
      return answer;
    };

    for (const pool of pools) {
      let candidates = clean(pool, true);
      if (candidates.length === 0) {
        // Used answers can run out; the blacklist and purged letters cannot be
        // relaxed. Start the used-answer cycle over before ever selecting a
        // blacklisted word.
        state.usedAnswers = [];
        candidates = pool.filter(
          (word) =>
            allowed(word) &&
            !state.blacklist.includes(word) &&
            !word.split('').some((ch) => state.purged.includes(ch)),
        );
      }
      if (candidates.length > 0) return pick(candidates);
    }

    // Every legal word is blacklisted. Unpurge a random letter first so new
    // candidates can enter the pool; if that still fails, release a word below.
    if (state.purged.length > 0) {
      const letter = rngPick(state, state.purged);
      state.purged = state.purged.filter((entry) => entry !== letter);
      emit(rt, { type: 'blacklistUnpurged', letter });
      state.usedAnswers = [];
      for (const pool of pools) {
        const candidates = clean(pool, true);
        if (candidates.length > 0) return pick(candidates);
      }
    }

    // Extremely late runs can have every legal word blacklisted. Release one
    // legal word rather than using a blacklisted target.
    const legal = combinedAnswers.filter(
      (word) =>
        allowed(word) &&
        !word.split('').some((ch) => state.purged.includes(ch)),
    );
    if (legal.length > 0) {
      const answer = rngPick(state, legal);
      if (state.blacklist.includes(answer)) {
        state.blacklist = state.blacklist.filter((word) => word !== answer);
        emit(rt, {
          type: 'message',
          text: `The List releases ${answer.toUpperCase()} so the round can begin.`,
        });
      }
      state.usedAnswers.push(answer);
      return answer;
    }

    const fallbackPool = combinedAnswers.filter(allowed);
    const fallback = rngPick(state, fallbackPool.length > 0 ? fallbackPool : combinedAnswers);
    state.usedAnswers.push(fallback);
    return fallback;
  }

  // ── round lifecycle ──────────────────────────────────────────────────────

  /**
   * Events can spend their own node on a normal encounter. The node keeps its
   * level, stops being a happening, and is consumed when the round ends.
   */
  function startEventBattle(rt: Runtime): void {
    const state = rt.state;
    if (state.phase !== 'happening') return;
    const node = state.nodes[state.nodeIndex];
    if (!node) return;
    node.kind = 'round';
    node.boss = undefined;
    state.happening = undefined;
    startRound(rt);
  }

  function buildJournal(
    state: RunState,
    answer: string,
    answers: readonly string[] = answer.length === 6 ? content.answers6 : content.answers,
  ): JournalRow[] {
    const rng = { rng: hashSeed(`journal:${state.seed}:${state.level}:${answer}`) };
    const rows: JournalRow[] = [];
    let guess = answer.length === 6 ? 'adieus' : 'adieu';
    for (let attempt = 0; attempt < 6; attempt++) {
      const tiles = scoreGuess(answer, guess);
      const openerVisible = attempt === 1
        && (rows[0]?.tiles.every((tile) => tile === 'absent') ?? false);
      rows.push({ word: guess, tiles, visible: attempt === 0 || openerVisible });
      if (guess === answer) break;
      if (attempt === 0 && tiles.every((tile) => tile === 'absent')) {
        const openers = answer.length === 6 ? ['growth'] : ['stony', 'story'];
        const choices = openers.filter((word) => word !== answer);
        if (choices.length === 0) break;
        guess = rngPick(rng, choices);
        continue;
      }
      const candidates = possibleWords(answers, {
        clues: rows.map((row) => ({ word: row.word, tiles: row.tiles })),
        presentHints: [],
        absentHints: [],
        purged: [],
        excluded: rows.map((row) => row.word),
      });
      if (candidates.length === 0) break;
      guess = rngPick(rng, candidates);
    }
    return rows;
  }

  function startRound(rt: Runtime): void {
    const state = rt.state;
    const node = state.nodes[state.nodeIndex];
    if (!node) return;
    const boss = node.boss ? bossById.get(node.boss) : undefined;
    const secondPuzzle = !boss && curseDefs(state).some((entry) => entry.def.secondPuzzle);
    const wordLength = choosePuzzleLength(state);
    const answer = chooseAnswer(rt, boss, wordLength);
    const journal = buildJournal(state, answer, answerPool(state, wordLength));

    const clock = clockLimitMs(state);
    const remaining = clock === null ? null : Math.max(30_000, clock + state.bonusTimeMs);
    const timerStart = remaining;

    // Encounter damage is 3 plus 1.3 per curse stack, rounded down. Starting
    // curses count as normal curse stacks, then subtract 1 per starting stack
    // on the same layer, before multipliers.
    const startingCurseStacks = state.curses.reduce(
      (sum, entry) => sum + (entry.startingStacks ?? 0),
      0,
    );
    const curseTotal = state.curses.reduce((sum, entry) => sum + entry.stacks, 0);
    const curseDamage = Math.floor((curseTotal * 13) / 10);
    const startingCursePenalty = startingCurseStacks;
    const normalBaseDamage = Math.max(
      0,
      Math.round(
        (3 + curseDamage - startingCursePenalty) * damageMultiplier(state)
          + state.bonusBaseDamage,
      ),
    );
    const baseDamage = normalBaseDamage + (boss?.damageBonus ?? 0);
    const baseParts = {
      flat: 3,
      curses: curseDamage,
      startingPenalty: startingCursePenalty,
      heavyHand: damageMultiplier(state),
      permanent: state.bonusBaseDamage,
      boss: boss?.damageBonus ?? 0,
    };

    const round: RoundState = {
      answer,
      wordLength,
      boss: boss?.id,
      guesses: [],
      journal,
      freeLeft: Math.max(0, 1 + freeGuessPenalty(state) + state.freeGuessBonus),
      paidGuesses: 0,
      baseDamage,
      baseParts,
      damageRamp: 0,
      elapsedMs: 0,
      remainingMs: remaining,
      timerStartMs: timerStart,
      frozenMs: 0,
      frozenUntilGuess: false,
      nextFreeUnobscured: false,
      immuneGuesses: 0,
      immuneUntilMs: 0,
      guessImmuneUntilMs: 0,
      damageTaken: 0,
      bossState: { ...(boss?.initialState ?? {}) },
      gauntletIndex: 0,
      gauntletTotal: boss?.gauntlet ? boss.gauntlet.puzzles : secondPuzzle ? 2 : 1,
      gauntletAnswers: [],
      lastSolveMs: 0,
      solveGold: 0,
      totalGuesses: 0,
      playerGuesses: 0,
      unobscuredGuesses: 0,
      lockedSpells: [],
      hints: {},
      parrotIdleMs: 0,
    };

    state.round = round;
    state.summary = undefined;
    state.reward = undefined;
    state.shop = undefined;
    state.happening = undefined;
    state.bossIntro = undefined;
    state.phase = 'round';
    state.armor = Math.floor(state.maxArmor * armorRefillMultiplier(state));
    emit(rt, { type: 'armorChanged', armor: state.armor, max: state.maxArmor });
    emit(rt, {
      type: 'roundStarted',
      boss: boss?.id,
      timerMs: remaining,
      freeGuesses: round.freeLeft,
      roundNumber: state.stats.rounds + 1,
      baseDamage: round.baseDamage,
      gauntletTotal: round.gauntletTotal,
    });

    runRoundStartEffects(rt, true);
  }

  /**
   * Start-of-round abilities. Runs once for the first puzzle of an encounter
   * and again for each additional gauntlet puzzle. One-shot queues clear as
   * they are consumed, so they never repeat; every-round effects re-fire.
   * Multi-round food reveals last for whole encounters, not gauntlet words.
   */
  function runRoundStartEffects(rt: Runtime, newEncounter = false): void {
    const state = rt.state;
    const round = state.round;
    if (!round || state.phase !== 'round') return;

    // Curseblade needs a unique clue. Reroll the answer before any start-of-
    // round reveals or hooks so every effect sees the final word. Bounded so a
    // pathological pool cannot stall the round; after the limit the blade simply
    // stays still.
    const curseblade = state.items.find((item) => {
      if (item.id !== 'curseblade') return false;
      const def = itemById.get(item.id);
      return def ? isEquipped(item, def) : false;
    });
    if (curseblade) {
      const boss = round.boss ? bossById.get(round.boss) : undefined;
      for (let attempt = 0; attempt < 20; attempt++) {
        const length = round.wordLength ?? 5;
        const pool = answerPool(state, length);
        const clue = chooseCursebladeWord({
          answers: pool,
          valid: new Set(pool),
          answer: round.answer,
          excluded: new Set(state.blacklist),
          pick: (items) => rngPick(state, [...items]),
          firstEver: !state.cursebladePlayed,
        });
        if (clue) break;
        round.answer = chooseAnswer(rt, boss, length);
        round.journal = buildJournal(state, round.answer, answerPool(state, length));
      }
      if (isOver(state) || state.phase !== 'round') return;
    }

    // Reveal foods are permanent. Legacy queued reveals are folded into the
    // permanent list so an old save keeps its hint too.
    const watched = new Set<string>([
      ...(state.permanentReveals ?? []),
      ...(state.pendingReveals ?? []),
    ]);
    state.permanentReveals = [...watched];
    state.pendingReveals = [];
    for (const letter of watched) {
      hintLetter(rt, letter, round.answer.includes(letter) ? 'present' : 'absent');
    }
    if (state.nextRoundReveals.length > 0) {
      const letters = state.nextRoundReveals.slice();
      state.nextRoundReveals = [];
      for (const letter of letters) {
        hintLetter(rt, letter, round.answer.includes(letter) ? 'present' : 'absent');
      }
    }
    if ((state.timedReveals ?? []).length > 0) {
      const entries = state.timedReveals ?? [];
      for (const entry of entries) {
        for (const letter of entry.letters) {
          hintLetter(rt, letter, round.answer.includes(letter) ? 'present' : 'absent');
        }
      }
      if (newEncounter) {
        state.timedReveals = entries
          .map((entry) => ({ ...entry, rounds: entry.rounds - 1 }))
          .filter((entry) => entry.rounds > 0);
      }
    }
    if (state.pendingAbsent > 0) {
      revealAbsentLetters(rt, state.pendingAbsent);
      state.pendingAbsent = 0;
    }
    if (newEncounter && state.pendingAbsentLater > 0) {
      state.pendingAbsent = state.pendingAbsentLater;
      state.pendingAbsentLater = 0;
    }

    runHook(rt, 'onRoundStart', {
      boss: round.boss,
      timerMs: round.remainingMs,
      roundNumber: state.stats.rounds + 1,
      baseDamage: round.baseDamage,
    });
    if (isOver(state)) return;

    // Knafeh queues the previous solved word for the very next round only.
    if (state.nextRoundGuess) {
      const word = state.nextRoundGuess;
      state.nextRoundGuess = undefined;
      playFixedAutoguess(rt, word);
    }

    // Old McDonald's queues EIEIO for the next round only.
    if (state.nextRoundWord) {
      const word = state.nextRoundWord;
      state.nextRoundWord = undefined;
      playFixedAutoguess(rt, word);
    }

    // Permanent round-start words are scored as free friend guesses.
    if (state.permanentRoundStartWord) {
      playFixedAutoguess(rt, state.permanentRoundStartWord);
    }

    // Moon Cake autocasts Omen (or any other permanent round-start spell).
    for (const spell of state.permanentRoundStartSpells) {
      if (state.phase !== 'round') break;
      castSpellById(rt, spell);
    }

    // Oracle's Banquet autoguesses at the start of every round; Fortune
    // Cookie queues one guess for the next round only.
    if (state.permanentRandomGuesses > 0) {
      playRandomGuesses(rt, state.permanentRandomGuesses);
    }
    if (state.nextRoundRandomGuesses > 0) {
      const queued = state.nextRoundRandomGuesses;
      const played = playRandomGuesses(rt, queued);
      state.nextRoundRandomGuesses = state.phase === 'round'
        ? Math.max(0, queued - played)
        : 0;
    }
  }

  function victory(rt: Runtime): void {
    const state = rt.state;
    if (isOver(state)) return;
    state.phase = 'over';
    state.over = { result: 'victory' };
    emit(rt, { type: 'runEnded', result: 'victory', stats: statsCopy(state) });
  }

  function advanceNode(rt: Runtime): void {
    const state = rt.state;
    state.nodeIndex++;
    if (state.nodeIndex >= state.nodes.length) {
      victory(rt);
      return;
    }
    enterNode(rt);
  }

  function finishRound(rt: Runtime, outcome: 'solved' | 'timeout' | 'died'): void {
    const state = rt.state;
    if (isOver(state)) return;
    const round = state.round;
    if (!round) return;

    state.stats.playMs += round.elapsedMs;

    if (outcome === 'solved' && round.boss) state.stats.bosses++;

    // Solve gold is paid per solved word in recordSolve. A timeout still pays
    // its small consolation prize once, as before.
    let goldAward = round.solveGold ?? 0;
    if (outcome === 'timeout') {
      const timeoutGold = Math.max(0, Math.floor(1 * goldMultiplier(state)));
      if (timeoutGold > 0) changeGold(rt, timeoutGold, RULES);
      goldAward += timeoutGold;
    }

    if (outcome === 'timeout') state.stats.timeouts++;

    runHook(rt, 'onRoundEnd', {
      outcome,
      boss: round.boss,
      damageTaken: round.damageTaken,
    });
    if (isOver(state)) return;

    state.stats.rounds++;
    // One-shot round modifiers expire when the encounter ends.
    if (state.nextRoundDamageCap !== undefined) state.nextRoundDamageCap = undefined;
    if ((state.visionCountsRounds ?? 0) > 0) {
      state.visionCountsRounds = (state.visionCountsRounds ?? 0) - 1;
    }

    const minibossWin = outcome === 'solved' && round.boss === 'miniboss';
    if (minibossWin) {
      state.slots += 1;
      emit(rt, { type: 'slotsChanged', slots: state.slots });
      const before = state.hp;
      state.hp = state.maxHp;
      if (state.hp > before) {
        emit(rt, {
          type: 'healed',
          amount: state.hp - before,
          hp: state.hp,
          source: { kind: 'boss', boss: 'miniboss' },
        });
        runHook(rt, 'onHeal', { amount: state.hp - before, hp: state.hp });
      }
      emit(rt, {
        type: 'message',
        text: 'The Miniboss falls. +1 item slot. You are fully healed.',
      });
      // The first run starts with Simple Words hidden. Beating the Miniboss is
      // the point where the training wheels come off, without announcing it.
      if (state.simpleWordsSecret) {
        state.simpleWords = false;
        state.simpleWordsSecret = false;
      }
      const amulet = state.items.find((item) => item.id === 'red-amulet');
      if (amulet) {
        emit(rt, {
          type: 'itemProc',
          item: amulet.id,
          instance: amulet.instance,
          hook: 'onRoundEnd',
          text: 'stirs',
        });
      }
    }

    state.summary = {
      outcome,
      answer: round.answer,
      answers: round.gauntletTotal > 1 ? round.gauntletAnswers.slice() : undefined,
      guesses: round.totalGuesses,
      elapsedMs: round.elapsedMs,
      boss: round.boss,
      rewardPending: outcome === 'solved' && (!round.boss || minibossWin),
      gold: goldAward,
    };
    state.phase = 'summary';

    emit(rt, {
      type: 'roundEnded',
      outcome,
      answer: round.answer,
      answers: round.gauntletTotal > 1 ? round.gauntletAnswers.slice() : undefined,
      guesses: round.totalGuesses,
      elapsedMs: round.elapsedMs,
    });
  }

  function guessDamageMultiplier(state: RunState, round: RoundState, next = false): number {
    const guessNumber = round.guesses.length + (next ? 1 : 0);
    return Math.max(1, guessNumber - 4 + damageRampEarly(state));
  }

  function guessDamageParts(
    state: RunState,
    round: RoundState,
    next = false,
  ): { base: number; multiplier: number; total: number; lines: DamageLine[] } {
    const boss = round.boss ? bossById.get(round.boss) : undefined;
    if (boss?.noGuessDamage) {
      return { base: 0, multiplier: 1, total: 0, lines: [] };
    }
    const previous = next
      ? round.guesses[round.guesses.length - 1]
      : round.guesses[round.guesses.length - 2];
    const previousCounts = previous
      ? truthCounts(previous.truth)
      : { correct: 0, present: 0 };
    const firstPlayerGuess = round.guesses.find((guess) => guess.by === 'player');
    const firstCounts = firstPlayerGuess
      ? truthCounts(firstPlayerGuess.truth)
      : { correct: 0, present: 0 };
    const greenDamage = previousCounts.correct * damagePerGreen(state);
    const revealDamage =
      (firstCounts.correct + firstCounts.present) * damagePerFirstReveal(state);
    const curseBonus = greenDamage + revealDamage;
    const base = boss?.damageFor
      ? boss.damageFor(state, next ? { ...round, totalGuesses: round.totalGuesses + 1 } : round)
      : round.baseDamage;
    // Every paid wrong guess also takes one hit per occupied slot beyond five.
    // Preview and the real hit share this calculation so the HUD cannot drift.
    const slotBonus = Math.max(0, usedSlots(state) - 5);
    const goldBonus = Math.floor((state.goldSpent ?? 0) / 60);
    const raw = base + curseBonus + goldBonus + slotBonus;
    const multiplier = guessDamageMultiplier(state, round, next);
    const total = Math.max(0, Math.round(raw * multiplier));

    const lines: DamageLine[] = [];
    if (boss?.damageFor) {
      lines.push({ label: boss.name, amount: base, kind: 'add' });
    } else if (round.baseParts) {
      const parts = round.baseParts;
      if (parts.flat !== 0) lines.push({ label: 'Base', amount: parts.flat, kind: 'add' });
      if (parts.curses !== 0) lines.push({ label: 'Curse count', amount: parts.curses, kind: 'add' });
      if (parts.startingPenalty !== 0) {
        lines.push({ label: 'Starting curses', amount: -parts.startingPenalty, kind: 'add' });
      }
      if (parts.heavyHand !== 1) {
        lines.push({ label: 'Heavy Hand', amount: parts.heavyHand, kind: 'mult' });
      }
      if (parts.permanent !== 0) {
        lines.push({ label: 'Permanent bonus', amount: parts.permanent, kind: 'add' });
      }
      if (parts.boss !== 0) {
        lines.push({ label: 'Boss bonus', amount: parts.boss, kind: 'add' });
      }
    } else {
      lines.push({ label: 'Base', amount: base, kind: 'add' });
    }
    if (greenDamage > 0) {
      const def = curseDefs(state)
        .find((entry) => (entry.def.damagePerGreen ?? 0) > 0)?.def;
      lines.push({
        label: def ? localizedCurse(def, state.language ?? content.language).name : 'Green curse',
        amount: greenDamage,
        kind: 'add',
      });
    }
    if (revealDamage > 0) {
      const def = curseDefs(state)
        .find((entry) => (entry.def.damagePerFirstReveal ?? 0) > 0)?.def;
      lines.push({
        label: def ? localizedCurse(def, state.language ?? content.language).name : 'Reveal curse',
        amount: revealDamage,
        kind: 'add',
      });
    }
    if (goldBonus > 0) lines.push({ label: 'Gold spent', amount: goldBonus, kind: 'add' });
    if (slotBonus > 0) lines.push({ label: 'Extra item slots', amount: slotBonus, kind: 'add' });
    if (multiplier > 1) {
      lines.push({ label: 'Guess multiplier', amount: multiplier, kind: 'mult' });
    }

    return { base: Math.max(0, raw), multiplier, total, lines };
  }

  function guessDamageFor(state: RunState, round: RoundState, next = false): number {
    return guessDamageParts(state, round, next).total;
  }

  function expireRound(rt: Runtime): void {
    const state = rt.state;
    const round = state.round;
    if (!round || state.phase !== 'round') return;
    round.remainingMs = 0;
    emit(rt, { type: 'timeExpired' });
    state.stats.timeouts++;
    // Running out of time is an unconditional loss: armor, immunity and
    // revive effects cannot save the run.
    finishRun(rt, 'the clock', 'timeout', false);
  }

  // ── guessing ─────────────────────────────────────────────────────────────

  /**
   * Record one solved word. Gauntlet encounters (Second Wind, bosses) call
   * this for every word, so solve-count effects and solve gold fire per word.
   */
  function recordSolve(rt: Runtime): void {
    const state = rt.state;
    const round = state.round;
    if (!round) return;
    const solvedIndex = round.gauntletIndex + 1;
    const wordElapsed = Math.max(0, round.elapsedMs - (round.lastSolveMs ?? 0));
    round.lastSolveMs = round.elapsedMs;
    round.gauntletIndex = solvedIndex;

    state.stats.solves++;
    state.stats.solveMs += wordElapsed;
    state.lastAnswer = round.answer;
    if (round.gauntletTotal > 1) round.gauntletAnswers.push(round.answer);

    const baseGold = 4 + rngInt(state, 5) + state.bonusSolveGold;
    const goldAward = Math.max(0, Math.floor(baseGold * goldMultiplier(state)));
    if (goldAward > 0) {
      changeGold(rt, goldAward, RULES);
      round.solveGold = (round.solveGold ?? 0) + goldAward;
    }

    if (round.gauntletTotal > 1) {
      emit(rt, {
        type: 'puzzleSolved',
        index: solvedIndex,
        total: round.gauntletTotal,
        answer: round.answer,
        elapsedMs: wordElapsed,
      });
      runHook(rt, 'onPuzzleSolved', {
        index: solvedIndex,
        total: round.gauntletTotal,
        elapsedMs: wordElapsed,
      });
    }

    const countedGuesses = round.guesses.filter(
      (guess) => guess.by === 'player' && !guess.unobscured,
    ).length;
    runHook(rt, 'onSolve', {
      guesses: countedGuesses,
      elapsedMs: wordElapsed,
      remainingMs: round.remainingMs,
      damageTaken: round.damageTaken,
      ruledOut: ruledOutLetters(state, round).size,
      boss: round.boss,
    });
  }

  function handleSolved(rt: Runtime): void {
    const state = rt.state;
    const round = state.round;
    if (!round) return;
    const boss = round.boss ? bossById.get(round.boss) : undefined;

    recordSolve(rt);
    if (isOver(state)) return;

    if (round.gauntletIndex < round.gauntletTotal) {
      const seen = new Set<string>(round.seenPresent ?? []);
      for (const guess of round.guesses) {
        guess.truth.forEach((tile, i) => {
          const letter = guess.word[i];
          if (
            letter
            && letter !== ' '
            && (tile === 'correct' || tile === 'present')
          ) {
            seen.add(letter);
          }
        });
      }
      for (const [letter, status] of Object.entries(round.hints ?? {})) {
        if (status === 'present') seen.add(letter);
      }
      round.seenPresent = [...seen];
      round.guesses = [];
      // Hints describe the answer that was just solved. They must not carry
      // over and claim letters are in the next word.
      round.hints = {};
      round.paidGuesses = 0;
      round.damageTaken = 0;
      round.frozenUntilGuess = false;
      round.wordLength = choosePuzzleLength(state);
      round.answer = chooseAnswer(rt, boss, round.wordLength);
      round.journal = buildJournal(state, round.answer, answerPool(state, round.wordLength));
      // Second Wind's extra word starts with one free guess. Each boss puzzle
      // also resets to the normal free-guess allowance for its word.
      if (round.boss) {
        round.freeLeft = Math.max(0, 1 + freeGuessPenalty(state) + state.freeGuessBonus);
      } else {
        round.freeLeft += 1;
      }
      // Every start-of-round ability also fires on the extra word, without
      // rebuilding the encounter (armor, clock and queues stay as they are).
      runRoundStartEffects(rt);
      // Autoguess / autocast can solve or end the run before this returns.
      if (isOver(state) || state.phase !== 'round') return;
      emit(rt, {
        type: 'gauntletAdvanced',
        index: round.gauntletIndex,
        total: round.gauntletTotal,
        timerMs: round.remainingMs,
      });
      return;
    }

    finishRound(rt, 'solved');
  }

  function playFriendGuesses(rt: Runtime, count: number): void {
    const state = rt.state;
    const round = state.round;
    if (!round) return;

    const used = (): Set<string> => new Set(round.guesses.map((g) => g.word));
    const available = (word: string, taken: Set<string>): boolean => {
      const w = word.toLowerCase();
      return (
        w.length === (round.wordLength ?? 5) &&
        !taken.has(w) &&
        !state.blacklist.includes(w)
      );
    };

    // A catchphrase only ever delivers one of the friend's curated lines. He
    // never improvises a pair from the random word bucket. Phrase calls can be
    // two or three words; a singles call is one guess from the short list.
    if (count >= 2) {
      const taken = used();
      const phrases = content.friendPhrases.filter(
        (words) => words.every((word) => available(word, taken)),
      );
      const singles = content.friendWords.filter((word) => available(word, taken));
      // Keep single words in the mix. The old code always returned a phrase
      // whenever three phrases were available, so the single-word list was
      // never reached.
      const useSingles = singles.length > 0
        && (phrases.length === 0 || rngChance(state, 40));
      if (useSingles) {
        scorePlayerGuess(rt, rngPick(state, singles), 'friend');
        return;
      }
      if (phrases.length > 0) {
        const phrase = rngPick(state, phrases);
        if (phrase.length === 2 && phrase[0] === 'pizza' && phrase[1] === 'pzazz') {
          emit(rt, { type: 'friendSaid', text: 'Pizza Pzazz 🍕✨' });
        }
        for (const word of phrase) {
          if (state.phase !== 'round') return;
          if (!available(word, used())) continue;
          scorePlayerGuess(rt, word, 'friend');
        }
        return;
      }
    }

    for (let i = 0; i < count; i++) {
      if (state.phase !== 'round') break;
      const taken = used();
      let pool = content.friendWords.filter((word) => available(word, taken));
      if (pool.length === 0) {
        pool = answerPool(state, round.wordLength).filter((word) => available(word, taken));
      }
      if (pool.length === 0) break;
      const word = rngPick(state, pool);
      scorePlayerGuess(rt, word, 'friend');
    }
  }

  function playRandomGuesses(rt: Runtime, count: number, excludeLetters?: string): number {
    const state = rt.state;
    const round = state.round;
    if (!round || state.phase !== 'round') return 0;
    if (autoguessFails(state)) {
      emit(rt, { type: 'message', text: 'Triggerless swallows the autoguess.' });
      return count;
    }
    let played = 0;
    const blocked = new Set(
      (excludeLetters ?? '').toLowerCase().split('').filter(Boolean),
    );
    const used = (): Set<string> => new Set(round.guesses.map((guess) => guess.word));
    const available = (word: string, taken: Set<string>): boolean => {
      const w = word.toLowerCase();
      return (
        w.length === (round.wordLength ?? 5)
        && !taken.has(w)
        && !state.blacklist.includes(w)
        && !w.split('').some((ch) => blocked.has(ch))
      );
    };

    for (let index = 0; index < count; index++) {
      if (state.phase !== 'round') break;
      const taken = used();
      const avoided = ruledOutLetters(state, round);
      const prefersClean = (word: string): boolean =>
        !word.split('').some((ch) => avoided.has(ch));
      const nonnative = (round.wordLength === 6 ? content.nonnative6 : content.nonnative)
        .filter((word) => available(word, taken));
      let pool = nonnative.filter(prefersClean);
      if (pool.length === 0) pool = nonnative;
      if (pool.length === 0 && blocked.size === 0) {
        const answers = answerPool(state, round.wordLength)
          .filter((word) => available(word, taken));
        pool = answers.filter(prefersClean);
        if (pool.length === 0) pool = answers;
      }
      if (pool.length === 0) break;
      const word = rngPick(state, pool);
      scorePlayerGuess(rt, word, 'friend');
      played++;
    }
    return played;
  }

  function playFixedAutoguess(rt: Runtime, raw: string): void {
    const state = rt.state;
    const round = state.round;
    if (!round || state.phase !== 'round') return;
    const source = normalizeWord(raw);
    if (!source) return;
    if (state.blacklist.includes(source)) return;
    if (round.guesses.some((guess) => (guess.sourceWord ?? guess.word) === source)) return;
    scorePlayerGuess(rt, source, 'friend', true);
  }

  function scorePlayerGuess(
    rt: Runtime,
    raw: string,
    by: 'player' | 'friend',
    fit = false,
  ): void {
    const state = rt.state;
    const round = state.round;
    if (!round || state.phase !== 'round') return;

    const wordLength = round.wordLength ?? 5;
    let word: string;
    let sourceWord: string | undefined;
    let blanks: number[] | undefined;
    if (fit) {
      const fitted = fitAutoguess(normalizeWord(raw), wordLength, validFitWord(state, wordLength));
      word = fitted.row;
      if (fitted.cut !== 'none') {
        sourceWord = fitted.sourceWord;
        blanks = fitted.blanks;
      }
    } else {
      word = normalizeWord(raw);
    }
    const previous = round.guesses.length > 0
      ? round.guesses[round.guesses.length - 1]
      : undefined;

    if (round.frozenUntilGuess && by === 'player') {
      round.frozenUntilGuess = false;
      emit(rt, {
        type: 'timerChanged',
        remainingMs: round.remainingMs,
        frozen: round.frozenMs > 0,
        source: RULES,
      });
    }

    const shieldedFree = by === 'player' && round.elapsedMs < round.immuneUntilMs;
    const naturalFree = by === 'friend' || round.freeLeft > 0;
    // Head Start and other timed immunity still protect the guess, but the
    // round's normal free guess is spent by it rather than being preserved.
    const consumesFree = by === 'player' && naturalFree;
    const unobscured = consumesFree && round.nextFreeUnobscured;
    if (consumesFree) {
      round.freeLeft--;
      if (round.nextFreeUnobscured) round.nextFreeUnobscured = false;
    }

    const truth = scoreGuess(round.answer, word);
    const positionHides: number[] = [];
    const letterHides: number[] = [];
    // Golden Carrot lowers vision-curse trigger rates from 50% to 30% and
    // from 80% to 60% for the rest of the run.
    const positionChance = state.visionCurseChanceReduced ? 30 : 50;
    const letterChance = state.visionCurseChanceReduced ? 60 : 80;
    if (!unobscured && !round.visionDisabled) {
      for (const entry of curseDefs(state)) {
        for (const effect of entry.def.vision ?? []) {
          if (
            effect.kind === 'hidePosition'
            && word[effect.index] !== ' '
            && rngChance(state, positionChance)
            && !positionHides.includes(effect.index)
          ) {
            positionHides.push(effect.index);
          } else if (effect.kind === 'hideLetters') {
            const letters = new Set(effect.letters.split(''));
            for (let index = 0; index < word.length; index++) {
              if (
                word[index] !== ' '
                && letters.has(word[index])
                && !letterHides.includes(index)
                && rngChance(state, letterChance)
              ) {
                letterHides.push(index);
              }
            }
          }
        }
      }
    }
    const guess: ScoredGuess = {
      word,
      ...(sourceWord !== undefined ? { sourceWord } : {}),
      ...(blanks !== undefined ? { blanks } : {}),
      truth,
      index: round.totalGuesses,
      free: naturalFree || shieldedFree,
      by,
      unobscured,
      positionHides,
      letterHides,
    };

    round.totalGuesses++;
    state.stats.guesses++;
    if (by === 'player') {
      round.playerGuesses++;
      round.parrotIdleMs = 0;
    }
    if (unobscured) round.unobscuredGuesses++;
    if (by === 'player' && round.lockedSpells.length > 0) round.lockedSpells = [];
    round.guesses.push(guess);
    const solved = word === round.answer;
    const reachedGuessLimit = !solved && round.guesses.length >= MAX_GUESSES;

    const mark = rt.events.length;
    rt.pendingFree = false;
    rt.pendingFreeSource = undefined;
    runHook(rt, 'onGuessScored', {
      guess,
      previous,
      elapsedMs: round.elapsedMs,
      remainingMs: round.remainingMs,
      paidIndex: round.paidGuesses,
    });
    const hookEvents = rt.events.splice(mark);

    let madeFree = false;
    if (!guess.free && rt.pendingFree) {
      guess.free = true;
      madeFree = true;
    }
    const freeSource = rt.pendingFreeSource;
    rt.pendingFree = false;
    rt.pendingFreeSource = undefined;

    const presented = presentGuess(state, guess);
    emit(rt, {
      type: 'guessScored',
      by,
      index: guess.index,
      guess: presented,
      free: guess.free,
      freeSource: madeFree ? freeSource : undefined,
      firstPlayerGuess: by === 'player' && round.playerGuesses === 1,
      unobscured,
      word,
      solved,
    });
    if (madeFree) {
      emit(rt, {
        type: 'guessMadeFree',
        index: guess.index,
        source: freeSource ?? RULES,
      });
    }
    rt.events.push(...hookEvents);
    // An item's onGuessScored autoguess may have already solved the puzzle.
    if (state.phase !== 'round') return;
    if (reachedGuessLimit) {
      emit(rt, {
        type: 'message',
        text: 'Guess limit reached. The round is solved.',
      });
    }

    // Remember the first guess of every round even before The List exists, so
    // taking the curse can seed the blacklist with all previous rounds. The
    // curse itself blacklists only that one word per round.
    const originalWord = sourceWord ?? word;
    if (
      round.guesses.length === 1
      && originalWord.length === (round.wordLength ?? 5)
    ) {
      if (!state.firstGuesses.includes(originalWord)) state.firstGuesses.push(originalWord);
      if (hasCurse(state, 'the-list')) addBlacklist(rt, originalWord);
    }

    if (isOver(state)) return;

    // A correct guess never hurts you. A wrong paid guess takes the fixed
    // encounter hit plus any curse scaling from eligible letters. The 20th
    // guess solves the round before it can deal damage.
    if (!solved && !reachedGuessLimit && !guess.free && by === 'player') {
      const boss = round.boss ? bossById.get(round.boss) : undefined;
      if (!boss?.noGuessDamage) {
        round.paidGuesses++;
        const raw = guessDamageFor(state, round);
        const amount = state.nextRoundDamageCap !== undefined
          ? Math.min(raw, state.nextRoundDamageCap)
          : raw;
        if (amount > 0) {
          dealDamage(
            rt,
            amount,
            round.boss ? { kind: 'boss', boss: round.boss } : RULES,
            { guess: true },
          );
        }
      }
    }

    if (isOver(state)) return;
    if (!solved && !reachedGuessLimit && round.guesses.length >= damageSafeGuesses(state)) {
      const nextMultiplier = guessDamageMultiplier(state, round, true);
      if (nextMultiplier > 1) {
        emit(rt, { type: 'damageMultiplier', multiplier: nextMultiplier });
      }
    }
    if (solved || reachedGuessLimit) handleSolved(rt);
  }

  // ── reward / shop / happening ────────────────────────────────────────────

  type RarityTier = 'common' | 'uncommon' | 'rare';
  interface RarityWeighted {
    rarity?: RarityTier;
    appearanceWeight?: number;
  }

  function weightedPick<T extends { appearanceWeight?: number }>(
    state: RunState,
    pool: T[],
  ): T {
    const total = pool.reduce((sum, def) => sum + (def.appearanceWeight ?? 1), 0);
    let roll = rngNext(state) * total;
    for (const def of pool) {
      roll -= def.appearanceWeight ?? 1;
      if (roll <= 0) return def;
    }
    return pool[pool.length - 1];
  }

  /**
   * Rarity is rolled directly: 35% rare, 50% uncommon, 15% common.
   * If the selected tier is empty, fall back to the entire pool.
   */
  function pickByRarity<T extends RarityWeighted>(
    state: RunState,
    pools: { common: T[]; uncommon: T[]; rare: T[] },
  ): T | undefined {
    const all = [...pools.rare, ...pools.uncommon, ...pools.common];
    if (all.length === 0) return undefined;
    const roll = rngNext(state) * 100;
    const pool = roll < 40
      ? all
      : roll < 85
        ? [...pools.uncommon, ...pools.common]
        : pools.common;
    return weightedPick(state, pool.length > 0 ? pool : all);
  }

  function makeRewards(rt: Runtime): RewardOption[] {
    const state = rt.state;
    const options: RewardOption[] = [];

    const goldAmount = Math.max(1, Math.floor(5 * goldMultiplier(state)));
    options.push({
      id: 'gold',
      kind: 'gold',
      amount: goldAmount,
      label: `${goldAmount} gold`,
      description: 'A handful of coins. Always useful.',
    });

    const foods = content.foods.filter((food) => foodAvailable(state, food));
    const commonFoods = foods.filter((food) => food.rarity === undefined || food.rarity === 'common');
    const uncommonFoods = foods.filter((food) => food.rarity === 'uncommon');
    const rareFoods = foods.filter((food) => food.rarity === 'rare');
    const wantSpell = content.spells.length > 0
      && (foods.length === 0 || rngChance(state, 65));
    if (wantSpell) {
      const spell = rngPick(state, content.spells);
      options.push({
        id: `spell:${spell.id}`,
        kind: 'spell',
        def: spell.id,
        label: spell.name,
        description: spell.description,
      });
    } else if (foods.length > 0) {
      const food = pickByRarity(state, {
        common: commonFoods,
        uncommon: uncommonFoods,
        rare: rareFoods,
      });
      if (food) {
        options.push({
          id: `eat:${food.id}`,
          kind: 'eat',
          def: food.id,
          rarity: food.rarity,
          label: food.name,
          description: food.description,
        });
      }
    }

    if (rngChance(state, 8)) {
      const owned = new Set(state.items.map((item) => item.id));
      const common = content.items.filter(
        (item) => !item.noSpawn
          && (item.rarity === undefined || item.rarity === 'common')
          && itemAvailable(state, item)
          && !(item.unique && owned.has(item.id))
          && (item.kind !== 'gear' || !owned.has(item.id)),
      );
      const uncommon = content.items.filter(
        (item) => !item.noSpawn
          && item.rarity === 'uncommon'
          && itemAvailable(state, item)
          && !(item.unique && owned.has(item.id))
          && (item.kind !== 'gear' || !owned.has(item.id)),
      );
      const rare = content.items.filter(
        (item) => !item.noSpawn
          && item.rarity === 'rare'
          && itemAvailable(state, item)
          && !owned.has(item.id),
      );
      const item = pickByRarity(state, { common, uncommon, rare });
      if (item) {
        options.push({
          id: `item:${item.id}`,
          kind: 'item',
          def: item.id,
          rarity: item.rarity,
          label: item.name,
          description: item.description,
        });
      }
    }

    return options;
  }

  function makeMinibossRewards(rt: Runtime): RewardOption[] {
    const state = rt.state;
    const options: RewardOption[] = [];
    const rareFoods = content.foods.filter(
      (food) => food.rarity === 'rare' && foodAvailable(state, food),
    );
    const food = rareFoods.length > 0 ? rngPick(state, rareFoods) : undefined;
    if (food) {
      options.push({
        id: `eat:${food.id}`,
        kind: 'eat',
        def: food.id,
        rarity: 'rare',
        label: `Rare food: ${food.name}`,
        description: food.description,
      });
    }
    const rareItems = content.items.filter(
      (item) => item.rarity === 'rare'
        && !item.noSpawn
        && itemAvailable(state, item)
        && !state.items.some((owned) => owned.id === item.id),
    );
    const rareItem = rareItems.length > 0 ? rngPick(state, rareItems) : undefined;
    if (rareItem) {
      options.push({
        id: `item:${rareItem.id}`,
        kind: 'item',
        def: rareItem.id,
        rarity: 'rare',
        label: `Rare item: ${rareItem.name}`,
        description: rareItem.description,
      });
    }
    if (options.length === 0) {
      options.push({
        id: 'gold',
        kind: 'gold',
        amount: 10,
        label: '10 gold',
        description: 'The Miniboss had nothing rarer to give.',
      });
    }
    return options;
  }

  function openReward(rt: Runtime): void {
    const state = rt.state;
    const miniboss = state.summary?.boss === 'miniboss';
    const options = miniboss ? makeMinibossRewards(rt) : makeRewards(rt);
    const boss = miniboss ? false : Boolean(state.summary?.boss);
    state.reward = { options, boss, miniboss };
    state.phase = 'reward';
    emit(rt, { type: 'rewardOffered', options: clone(options), boss });
  }

  function chooseReward(rt: Runtime, optionId: string): void {
    const state = rt.state;
    const reward = state.reward;
    if (!reward || state.phase !== 'reward') return;
    if (state.pendingPurge > 0) {
      emit(rt, { type: 'message', text: 'Resolve your purge before choosing a reward.' });
      return;
    }
    const option = reward.options.find((o) => o.id === optionId);
    if (!option) return;

    if (option.kind === 'item' && option.def) {
      const def = itemById.get(option.def);
      if (!def || !itemAvailable(state, def)) {
        emit(rt, { type: 'message', text: 'That item is no longer available.' });
        return;
      }
    }
    if (option.kind === 'eat' && option.def) {
      const def = foodById.get(option.def);
      if (!def || !foodAvailable(state, def)) {
        emit(rt, { type: 'message', text: 'That food is no longer available.' });
        return;
      }
    }

    if (option.kind === 'gold') {
      changeGold(rt, option.amount ?? 0, RULES);
    } else if (option.kind === 'spell' && option.def) {
      if (!addSpell(rt, option.def)) return;
    } else if (option.kind === 'item' && option.def) {
      if (!addItem(rt, option.def)) return;
    } else if (option.kind === 'eat' && option.def) {
      eatFood(rt, option.def);
    }

    if (isOver(state)) return;

    reward.chosen = option.id;
    emit(rt, { type: 'rewardChosen', option: option.id, kind: option.kind, label: option.label });
    advanceNode(rt);
  }

  function generateOffers(rt: Runtime): Offer[] {
    const state = rt.state;
    const owned = new Set(state.items.map((item) => item.id));
    const availableItems = content.items.filter(
      (item) => !item.noSpawn && itemAvailable(state, item),
    );
    const commonItems = availableItems.filter(
      (item) => (item.rarity === undefined || item.rarity === 'common')
        && !(item.unique && owned.has(item.id)),
    );
    const uncommonItems = availableItems.filter(
      (item) => item.rarity === 'uncommon' && !(item.unique && owned.has(item.id)),
    );
    const rareItems = availableItems.filter(
      (item) => item.rarity === 'rare' && !owned.has(item.id),
    );
    const availableFoods = content.foods.filter((food) => foodAvailable(state, food));
    const commonFoods = availableFoods.filter(
      (food) => food.rarity === undefined || food.rarity === 'common',
    );
    const uncommonFoods = availableFoods.filter((food) => food.rarity === 'uncommon');
    const rareFoods = availableFoods.filter((food) => food.rarity === 'rare');
    const slotsFull = usedSlots(state) >= state.slots;
    const itemTarget = Math.max(0, 3 + shopItemDelta(state) - (slotsFull ? 1 : 0));
    const foodTarget = Math.max(0, 2 + shopFoodDelta(state) + (slotsFull ? 1 : 0));
    const picked: Array<{
      kind: Offer['kind'];
      def: string;
      price: number;
      sale?: boolean;
      originalPrice?: number;
    }> = [];
    const usedDefs = new Map<string, number>();
    const usedCount = (key: string): number => usedDefs.get(key) ?? 0;
    const markUsed = (key: string): void => {
      usedDefs.set(key, usedCount(key) + 1);
    };

    const pickItem = (item: ItemDef, sale = false): void => {
      markUsed(`item:${item.id}`);
      const base = sale ? Math.max(1, Math.floor(item.price / 2)) : item.price;
      picked.push({
        kind: 'item',
        def: item.id,
        price: shopPrice(state, base),
        sale,
        originalPrice: sale ? shopPrice(state, item.price) : undefined,
      });
    };
    const pickFood = (food: (typeof content.foods)[number]): void => {
      markUsed(`eat:${food.id}`);
      picked.push({ kind: 'eat', def: food.id, price: shopPrice(state, food.price) });
    };
    const pickSpell = (spell: (typeof content.spells)[number]): void => {
      markUsed(`spell:${spell.id}`);
      picked.push({ kind: 'spell', def: spell.id, price: shopPrice(state, 4) });
    };
    const pickRandomItem = (): boolean => {
      const item = pickByRarity(state, {
        common: commonItems.filter(
          (item) => usedCount(`item:${item.id}`) < (item.unique ? 1 : 2),
        ),
        uncommon: uncommonItems.filter(
          (item) => usedCount(`item:${item.id}`) < (item.unique ? 1 : 2),
        ),
        rare: rareItems.filter((item) => usedCount(`item:${item.id}`) < 1),
      });
      if (!item) return false;
      pickItem(item);
      return true;
    };
    const pickRandomFood = (): boolean => {
      const eligible = (food: (typeof content.foods)[number]): boolean => {
        const unique = food.unique || food.effects.some(
          (effect) => effect.type === 'purgeLetter' || effect.type === 'purgeRandomLetter',
        );
        return usedCount(`eat:${food.id}`) < (unique ? 1 : 2);
      };
      const food = pickByRarity(state, {
        common: commonFoods.filter(eligible),
        uncommon: uncommonFoods.filter(eligible),
        rare: rareFoods.filter(eligible),
      });
      if (!food) return false;
      pickFood(food);
      return true;
    };
    const pickWildcard = (categories: Array<'item' | 'eat' | 'spell'>): boolean => {
      for (const category of rngShuffle(state, categories)) {
        if (category === 'item' && pickRandomItem()) return true;
        if (category === 'eat' && pickRandomFood()) return true;
        if (category === 'spell' && content.spells.length > 0) {
          pickSpell(rngPick(state, content.spells));
          return true;
        }
      }
      return false;
    };

    for (let index = 0; index < itemTarget; index++) {
      pickRandomItem();
    }
    for (let index = 0; index < foodTarget; index++) pickRandomFood();

    const categories = ['spell', 'eat'] as const;
    const wildcard = categories[rngInt(state, categories.length)];
    if (wildcard === 'spell') {
      if (content.spells.length > 0) pickSpell(rngPick(state, content.spells));
    } else {
      pickRandomFood();
    }

    // Shop Upgrade: alternate an any-type slot with an item/food slot.
    const extraWildcards = Math.max(0, state.shopWildcardBonus ?? 0);
    for (let index = 0; index < extraWildcards; index++) {
      pickWildcard(index % 2 === 0 ? ['item', 'eat', 'spell'] : ['item', 'eat']);
    }

    // One random offer is half price. It can land on an item, a food, or the
    // wildcard spell, so sales are not limited to the item row.
    if (picked.length > 0) {
      const sale = picked[rngInt(state, picked.length)];
      const original = sale.price;
      sale.price = Math.max(1, Math.floor(original / 2));
      sale.sale = true;
      sale.originalPrice = original;
    }

    return picked.map((pick, index) => ({
      id: `o${index}`,
      kind: pick.kind,
      def: pick.def,
      price: pick.price,
      sale: pick.sale,
      originalPrice: pick.originalPrice,
    }));
  }

  function openShop(rt: Runtime): void {
    const state = rt.state;
    const offers = generateOffers(rt);
    state.shop = {
      offers,
      rerollCost: shopPrice(state, 1),
      rerolls: 0,
      purchases: 0,
      visit: state.nodeIndex,
      foodOffers: offers.filter((offer) => offer.kind === 'eat').length,
      foodsBought: 0,
      foodsEaten: 0,
    };
    state.phase = 'shop';
    const pendingMuffin = state.pendingMuffinStacks ?? 0;
    if (pendingMuffin > 0) {
      state.muffinShopVisit = state.shop.visit;
      state.muffinStacks = pendingMuffin;
      state.pendingMuffinStacks = 0;
      emit(rt, { type: 'message', text: 'The Muffin Tin is ready for this shop.' });
    }
    emit(rt, {
      type: 'shopOpened',
      offers: clone(state.shop.offers),
      rerollCost: state.shop.rerollCost,
    });
    runHook(rt, 'onShopOpen', { offers: state.shop.offers });
  }

  /** A shop node lets the player shop or rest at the inn instead. */
  function chooseShopOrInn(rt: Runtime, optionId: string): void {
    const state = rt.state;
    if (state.phase !== 'shopChoice') return;
    if (optionId === 'inn') {
      const before = state.hp;
      changeMaxHp(rt, 6, { kind: 'inn' });
      state.hp = state.maxHp;
      const applied = state.hp - before;
      if (applied > 0) {
        emit(rt, { type: 'healed', amount: applied, hp: state.hp, source: { kind: 'inn' } });
        runHook(rt, 'onHeal', { amount: applied, hp: state.hp });
      }
      emit(rt, {
        type: 'message',
        text: 'The inn grants +6 max HP and restores you to full health.',
      });
      runHook(rt, 'onInn', {});
      if (rngChance(state, 30)) {
        emit(rt, {
          type: 'message',
          text: 'The merchant is still packing up. You can visit the shop too.',
        });
        openShop(rt);
        return;
      }
      advanceNode(rt);
      return;
    }
    if (optionId === 'shop') openShop(rt);
  }

  function buy(rt: Runtime, offerId: string): void {
    const state = rt.state;
    const shop = state.shop;
    if (!shop || state.phase !== 'shop') return;
    const offer = shop.offers.find((o) => o.id === offerId);
    if (!offer) {
      emit(rt, { type: 'shopRejected', offerId, reason: 'That offer is gone.' });
      return;
    }
    const discount = shop.purchases === 0 && (offer.kind === 'item' || offer.kind === 'eat')
      ? firstPurchaseDiscount(state)
      : 0;
    const price = Math.max(1, offer.price - discount);
    if (offer.kind === 'spell' && state.spells.length >= MAX_SPELLS) {
      emit(rt, {
        type: 'shopRejected',
        offerId,
        reason: `Spell slots full (${MAX_SPELLS}/${MAX_SPELLS}). Cast a spell to make room.`,
      });
      return;
    }
    if (
      offer.kind === 'item'
      && (!itemById.get(offer.def) || !itemAvailable(state, itemById.get(offer.def)!))
    ) {
      emit(rt, { type: 'shopRejected', offerId, reason: 'That item is no longer available.' });
      return;
    }
    if (
      offer.kind === 'eat'
      && (!foodById.get(offer.def) || !foodAvailable(state, foodById.get(offer.def)!))
    ) {
      emit(rt, { type: 'shopRejected', offerId, reason: 'That food is no longer available.' });
      return;
    }
    if (state.gold < price) {
      emit(rt, { type: 'shopRejected', offerId, reason: 'Not enough gold.' });
      return;
    }

    if (!spendGold(rt, price)) return;

    if (offer.kind === 'item') {
      addItem(rt, offer.def);
    } else if (offer.kind === 'spell') {
      addSpell(rt, offer.def);
    } else if (offer.kind === 'eat') {
      eatFood(rt, offer.def);
      shop.foodsBought++;
    }

    if (isOver(state)) return;

    shop.purchases++;
    shop.offers = shop.offers.filter((o) => o.id !== offerId);
    emit(rt, { type: 'offerBought', offerId, kind: offer.kind, def: offer.def, price });
    runHook(rt, 'onPurchase', { offer });
  }

  function reroll(rt: Runtime): void {
    const state = rt.state;
    const shop = state.shop;
    if (!shop || state.phase !== 'shop') return;
    if (state.gold < shop.rerollCost) {
      emit(rt, { type: 'shopRejected', offerId: 'reroll', reason: 'Not enough gold.' });
      return;
    }
    spendGold(rt, shop.rerollCost, RULES);
    shop.rerolls++;
    shop.rerollCost *= 2;
    shop.offers = generateOffers(rt);
    shop.foodOffers = shop.offers.filter((offer) => offer.kind === 'eat').length;
    shop.foodsBought = 0;
    emit(rt, {
      type: 'shopRerolled',
      offers: clone(shop.offers),
      rerollCost: shop.rerollCost,
    });
  }

  function sellItem(rt: Runtime, instance: InstanceId): void {
    const state = rt.state;
    if (state.phase !== 'shop' || !state.shop) return;
    if (noSell(state)) {
      emit(rt, { type: 'message', text: 'The Chained prevents selling.' });
      return;
    }
    const item = findItem(state, instance);
    if (!item) return;
    const def = itemById.get(item.id);
    if (!def) return;
    const value = def.sellValue
      ? def.sellValue({ state, self: item })
      : baseSellValue(def);
    const doublesLeft = state.nextSaleDoubles ?? 0;
    const doubled = doublesLeft > 0;
    const paid = doubled ? value * 2 : value;
    if (doubled) {
      state.nextSaleDoubles = doublesLeft - 1;
      emit(rt, { type: 'message', text: 'Chilaquiles doubled the sale.' });
    }
    const view = itemView(state, item);
    removeItem(rt, instance, 'sold');
    changeGold(rt, paid, RULES);
    runHook(rt, 'onSell', { item: view });
  }

  function openHappening(rt: Runtime): void {
    const state = rt.state;
    const rareFoodsAvailable = content.foods.filter(
      (food) => food.rarity === 'rare' && foodAvailable(state, food),
    );
    const storyId = state.nodes[state.nodeIndex]?.storyId;
    const forced = storyId ? happeningById.get(storyId) : undefined;
    let def: HappeningDef;
    if (forced) {
      def = forced;
    } else {
      const pool = content.happenings.filter(
        (happening) => !happening.story
          && (happening.requiresCurseCount ?? 0) <= state.curses.length
          && (!happening.requiresClock || hasClock(state))
          && (happening.id !== 'forbidden-feast' || rareFoodsAvailable.length > 0)
          && (happening.id !== 'flesh-market' || state.maxHp > 1 || state.maxArmor > 0)
          && (happening.id !== 'peddlers-table'
            || content.items
              .filter((item) => itemHasTag(item, 'lore'))
              .some((item) => !state.items.some((owned) => owned.id === item.id)))
          && (happening.id !== 'unredaction' || state.purged.length >= 2),
      );
      if (pool.length === 0) {
        advanceNode(rt);
        return;
      }
      const totalWeight = pool.reduce((sum, happening) => sum + (happening.weight ?? 1), 0);
      let roll = rngNext(state) * totalWeight;
      def = pool[pool.length - 1];
      for (const happening of pool) {
        roll -= happening.weight ?? 1;
        if (roll <= 0) {
          def = happening;
          break;
        }
      }
    }
    const letterEvent = def.id === 'purge-the-letter';
    // Floor-scaled events keep the number visible to the player. The token is
    // resolved once when the event opens so the displayed text and the text
    // saved with the resolved event agree.
    const formatText = (text: string): string => text.split('{level}').join(String(state.level));
    const baseOptions: HappeningOptionView[] = def.options.map((option) => ({
      id: option.id,
      label: option.label,
      description: formatText(option.description),
      costGold: option.costGold,
      fallbackPct: option.fallbackPct,
      requiresSpell: option.requiresSpell,
      locked: option.requiresSpell
        ? !state.spells.some((spell) => spell.id === option.requiresSpell)
        : undefined,
      chancePct: option.outcomes.length === 1
        ? 100
        : option.outcomes[0]?.chancePct,
      outcomes: option.outcomes.map((o) => ({
        chancePct: o.chancePct,
        text: formatText(o.text),
      })),
    }));
    let letters: Letter[] | undefined;
    let options = baseOptions;
    if (letterEvent) {
      const candidates = ALPHABET.filter((letter) => !state.purged.includes(letter));
      letters = rngShuffle(state, candidates).slice(0, 2);
      const letterOptions: HappeningOptionView[] = letters.map((letter, index) => {
        const chance = index === 0 ? 100 : 80;
        const upper = letter.toUpperCase();
        return {
          id: letter,
          label: `Purge ${upper}`,
          description: `${chance}%: permanently purge ${upper} from future answers.`,
          chancePct: chance,
          outcomes: chance === 100
            ? [{ chancePct: 100, text: `${upper} will be purged from future answers.` }]
            : [
                { chancePct: chance, text: `${upper} will be purged from future answers.` },
                { chancePct: 100 - chance, text: 'The letter resists erasure.' },
              ],
        };
      });
      const leave = baseOptions.find((option) => option.id === 'leave');
      options = [...letterOptions, ...(leave ? [leave] : [])];
    }
    if (def.id === 'unredaction') {
      const poolLetters = state.purged.slice();
      const picks: Letter[] = [];
      while (picks.length < 2 && poolLetters.length > 0) {
        picks.push(poolLetters.splice(rngInt(state, poolLetters.length), 1)[0]);
      }
      const restoreOptions: HappeningOptionView[] = picks.map((letter) => {
        const upper = letter.toUpperCase();
        return {
          id: letter,
          label: `Restore ${upper}`,
          description: `Unpurge ${upper}. It can appear in future answers again.`,
          chancePct: 100,
          outcomes: [{ chancePct: 100, text: `${upper} is restored to future answers.` }],
        };
      });
      const curse = baseOptions.find((option) => option.id === 'curse');
      options = [...restoreOptions, ...(curse ? [curse] : [])];
      letters = picks;
    }
    if (def.id === 'spell-tithe') {
      const knowPool = ALPHABET.filter(
        (letter) => !state.purged.includes(letter) && !state.permanentReveals.includes(letter),
      );
      const purgePool = ALPHABET.filter((letter) => !state.purged.includes(letter));
      const knowLetter = knowPool.length > 0 ? rngPick(state, knowPool) : undefined;
      const purgeLetter = purgePool.length > 0 ? rngPick(state, purgePool) : undefined;
      const canTrade = state.spells.length > 0;
      const trades: HappeningOptionView[] = [];
      if (knowLetter) {
        trades.push({
          id: `know-${knowLetter}`,
          label: `Know ${knowLetter.toUpperCase()}`,
          description: `Lose a random spell. Permanently reveal ${knowLetter.toUpperCase()} in every round.`,
          requiresAnySpell: true,
          locked: !canTrade,
          chancePct: 100,
          outcomes: [{
            chancePct: 100,
            text: `${knowLetter.toUpperCase()} is written into your book for good.`,
          }],
        });
      }
      if (purgeLetter) {
        trades.push({
          id: `purge-${purgeLetter}`,
          label: `Purge ${purgeLetter.toUpperCase()}`,
          description: `Lose a random spell. Permanently purge ${purgeLetter.toUpperCase()} from future answers.`,
          requiresAnySpell: true,
          locked: !canTrade,
          chancePct: 100,
          outcomes: [{
            chancePct: 100,
            text: `${purgeLetter.toUpperCase()} is struck from every future answer.`,
          }],
        });
      }
      const leave = baseOptions.find((option) => option.id === 'leave');
      options = [...trades, ...(leave ? [leave] : [])];
    }
    state.happening = {
      id: def.id,
      options,
      letters,
    };
    if (def.id === 'peddlers-table') {
      state.happening.options = state.happening.options.map((option) => {
        const owned = state.items.some((item) => item.id === option.id);
        return {
          ...option,
          locked: owned,
          description: owned ? 'You already carry this.' : option.description,
        };
      });
    }
    if (def.id === 'toll-collector') {
      state.happening.options = state.happening.options.map((option) => {
        if (option.id !== 'pay') return option;
        const affordable = state.gold >= 11;
        return {
          ...option,
          locked: !affordable,
          description: affordable
            ? option.description
            : 'You need 11 gold to pay. You cannot afford it.',
        };
      });
    }
    if (def.id === 'the-bargain') {
      const items = content.items.filter(
        (item) => !item.noSpawn && item.rarity !== 'rare' && itemAvailable(state, item),
      );
      const curses = eligibleCurses(state, false);
      state.happening.previewItem = items.length > 0 ? rngPick(state, items).id : undefined;
      state.happening.previewCurse = curses.length > 0
        ? pickWeighted(state, curses).id
        : undefined;
    }
    if (def.id === 'hollow-pocket') {
      const curses = eligibleCurses(state, false);
      const curse = curses.length > 0 ? pickWeighted(state, curses) : undefined;
      state.happening.previewCurse = curse?.id;
      state.happening.options = state.happening.options.map((option) => {
        if (option.id !== 'gamble') return option;
        return {
          ...option,
          locked: !curse,
          description: curse
            ? `50%: gain ${localizedCurse(curse, state.language ?? content.language).name}. 50%: nothing happens.`
            : 'No curse is available.',
        };
      });
    }
    if (def.id === 'forbidden-feast') {
      const food = rareFoodsAvailable.length > 0 ? rngPick(state, rareFoodsAvailable) : undefined;
      const curses = eligibleCurses(state, false);
      const curse = curses.length > 0 ? pickWeighted(state, curses) : undefined;
      state.happening.previewFood = food?.id;
      state.happening.previewCurse = curse?.id;
      state.happening.options = state.happening.options.map((option) => {
        if (option.id !== 'eat') return option;
        const parts = food ? [`Gain ${food.name}.`] : ['No rare food is available.'];
        if (curse) parts.push(`50%: also gain ${localizedCurse(curse, state.language ?? content.language).name}.`);
        return {
          ...option,
          locked: !food,
          description: parts.join(' '),
        };
      });
    }
    if (def.id === 'flesh-market') {
      const hpLoss = Math.min(Math.floor(state.maxHp / 2), state.maxHp - 1);
      const hpGold = hpLoss * 2;
      const armorLoss = state.maxArmor;
      const armorGold = armorLoss * 4;
      state.happening.options = state.happening.options.map((option) => {
        if (option.id === 'hp') {
          return {
            ...option,
            locked: hpLoss <= 0,
            description: hpLoss > 0
              ? `Lose ${hpLoss} max HP. Gain ${hpGold} gold.`
              : 'You have no max HP to spare.',
            outcomes: [{
              chancePct: 100,
              text: hpLoss > 0
                ? `You sell ${hpLoss} max HP for ${hpGold} gold.`
                : 'You have nothing to sell.',
            }],
          };
        }
        if (option.id === 'armor') {
          return {
            ...option,
            locked: armorLoss <= 0,
            description: armorLoss > 0
              ? `Lose ${armorLoss} max armor. Gain ${armorGold} gold.`
              : 'You have no armor to sell.',
            outcomes: [{
              chancePct: 100,
              text: armorLoss > 0
                ? `You sell ${armorLoss} max armor for ${armorGold} gold.`
                : 'You have nothing to sell.',
            }],
          };
        }
        return option;
      });
    }
    state.phase = 'happening';
    emit(rt, {
      type: 'happeningOffered',
      happening: def.id,
      options: clone(state.happening.options),
    });
    runHook(rt, 'onHappening', { happening: def.id });
  }

  function chooseHappening(rt: Runtime, optionId: string): void {
    const state = rt.state;
    const happening = state.happening;
    if (!happening || state.phase !== 'happening' || happening.resolved) return;
    const def = happeningById.get(happening.id);
    if (!def) return;
    const tithe = def.id === 'spell-tithe' && /^(know|purge)-([a-z])$/.exec(optionId);
    if (tithe) {
      if (!happening.options.some((option) => option.id === optionId)) return;
      if (state.spells.length === 0) {
        emit(rt, { type: 'message', text: 'You have no spell to trade.' });
        return;
      }
      const kind = tithe[1];
      const letter = tithe[2] as Letter;
      if (kind === 'purge' && !purgeLetterNow(rt, letter)) {
        const text = `${letter.toUpperCase()} could not be purged.`;
        happening.resolved = { option: optionId, success: false, text };
        emit(rt, {
          type: 'happeningResolved',
          happening: def.id,
          option: optionId,
          success: false,
          text,
        });
        return;
      }
      applyEffects(
        rt,
        [
          { type: 'removeRandomSpell' },
          ...(kind === 'know'
            ? [{ type: 'revealLetter' as const, letter }]
            : []),
        ],
        { kind: 'happening', happening: def.id },
      );
      const text = kind === 'know'
        ? `${letter.toUpperCase()} is written into your book for good.`
        : `${letter.toUpperCase()} is struck from every future answer.`;
      happening.resolved = { option: optionId, success: true, text };
      emit(rt, {
        type: 'happeningResolved',
        happening: def.id,
        option: optionId,
        success: true,
        text,
      });
      return;
    }
    if (happening.letters && def.id === 'unredaction' && happening.letters.includes(optionId as Letter)) {
      const letter = optionId as Letter;
      const index = state.purged.indexOf(letter);
      if (index >= 0) state.purged.splice(index, 1);
      const text = `${letter.toUpperCase()} is restored to future answers.`;
      happening.resolved = { option: letter, success: true, text };
      emit(rt, {
        type: 'happeningResolved',
        happening: def.id,
        option: letter,
        success: true,
        text,
      });
      return;
    }
    if (happening.letters && def.id === 'purge-the-letter' && happening.letters.includes(optionId as Letter)) {
      const letter = optionId as Letter;
      const chance = happening.letters.indexOf(letter) === 1 ? 80 : 100;
      const rolled = chance === 100 || rngChance(state, chance);
      const success = rolled && purgeLetterNow(rt, letter);
      const text = !rolled
        ? 'The letter resists erasure.'
        : success
          ? `${letter.toUpperCase()} is purged from future answers.`
          : `${letter.toUpperCase()} could not be purged.`;
      happening.resolved = { option: letter, success, text };
      emit(rt, {
        type: 'happeningResolved',
        happening: def.id,
        option: letter,
        success,
        text,
      });
      return;
    }
    const option = def.options.find((o) => o.id === optionId);
    if (!option) return;
    if (
      option.requiresSpell
      && !state.spells.some((spell) => spell.id === option.requiresSpell)
    ) {
      emit(rt, { type: 'message', text: 'You do not have that spell to trade.' });
      return;
    }
    if (happening.options.find((entry) => entry.id === option.id)?.locked) {
      emit(rt, { type: 'message', text: 'That option is locked.' });
      return;
    }

    if (def.id === 'unredaction' && optionId === 'curse') {
      const text = 'You take the curse instead. The letters stay erased.';
      happening.resolved = { option: optionId, success: true, text };
      emit(rt, {
        type: 'happeningResolved',
        happening: def.id,
        option: optionId,
        success: true,
        text,
      });
      openCurseDraft(rt, false);
      return;
    }

    if (def.id === 'flesh-market' && (optionId === 'hp' || optionId === 'armor')) {
      const loss = optionId === 'hp'
        ? Math.min(Math.floor(state.maxHp / 2), state.maxHp - 1)
        : state.maxArmor;
      if (loss <= 0) {
        emit(rt, {
          type: 'message',
          text: optionId === 'hp' ? 'You have no max HP to spare.' : 'You have no armor to sell.',
        });
        return;
      }
      const paid = loss * (optionId === 'hp' ? 2 : 4);
      applyEffects(
        rt,
        optionId === 'hp'
          ? [{ type: 'maxHp', delta: -loss }, { type: 'gold', amount: paid }]
          : [{ type: 'maxArmor', delta: -loss }, { type: 'gold', amount: paid }],
        { kind: 'happening', happening: def.id },
      );
      const text = optionId === 'hp'
        ? `You sell ${loss} max HP for ${paid} gold.`
        : `You sell ${loss} max armor for ${paid} gold.`;
      happening.resolved = { option: optionId, success: true, text };
      emit(rt, {
        type: 'happeningResolved',
        happening: def.id,
        option: optionId,
        success: true,
        text,
      });
      return;
    }

    if (def.id === 'toll-collector' && optionId === 'refuse') {
      happening.resolved = {
        option: 'refuse',
        success: true,
        text: 'The collector writes the debt into your curses. Choose one.',
      };
      emit(rt, {
        type: 'happeningResolved',
        happening: def.id,
        option: 'refuse',
        success: true,
        text: happening.resolved.text,
      });
      openCurseDraft(rt, false);
      if (state.curse) {
        state.curse.returnToHappening = true;
      }
      return;
    }

    if (option.costGold && option.costGold > 0) {
      if (state.gold >= option.costGold) {
        spendGold(rt, option.costGold, { kind: 'happening', happening: def.id });
      } else if (option.fallbackPct) {
        const cost = Math.max(0, Math.floor(state.gold * option.fallbackPct));
        if (cost > 0) spendGold(rt, cost, { kind: 'happening', happening: def.id });
      } else {
        emit(rt, { type: 'message', text: 'Not enough gold.' });
        return;
      }
    }

    const roll = rngNext(state) * 100;
    let cursor = 0;
    let chosen = option.outcomes.length - 1;
    for (let i = 0; i < option.outcomes.length; i++) {
      cursor += option.outcomes[i].chancePct;
      if (roll < cursor) {
        chosen = i;
        break;
      }
    }
    const outcome = option.outcomes[chosen];
    const success = chosen === 0;
    const shown = happening.options.find((entry) => entry.id === option.id);
    const outcomeText = shown?.outcomes[chosen]?.text ?? outcome.text;

    // The Mysterious Room remembers only the lore item actually chosen at the
    // Peddler's Table, not merely owning one from another source.
    if (def.id === 'peddlers-table' && success && LORE_ITEM_SET.has(option.id)) {
      state.loreBrought = { ...(state.loreBrought ?? {}), [option.id]: true };
    }

    applyEffects(rt, outcome.effects, { kind: 'happening', happening: def.id });
    // Some options start a battle and leave the happening phase entirely.
    if (state.phase !== 'happening') return;
    if (def.story && state.story) {
      if (!state.story.seen.includes(def.id)) state.story.seen.push(def.id);
      if (def.story.kind === 'pair' || def.story.kind === 'vignette') {
        state.story.metThisRun = true;
        state.story.lastEncounter = def.id;
      }
    }
    happening.resolved = {
      option: option.id,
      success,
      text: outcomeText,
    };
    emit(rt, {
      type: 'happeningResolved',
      happening: def.id,
      option: option.id,
      success,
      text: outcomeText,
    });
  }

  // ── node flow ────────────────────────────────────────────────────────────

  function curseWeight(state: RunState, def: CurseDef): number {
    let weight = def.weight ?? 1;
    // The signature blacklist and the first timer curse are the headline
    // burdens. They get one boosted stretch before their first draft
    // appearance, then settle into the normal pool.
    if (
      (def.id === 'the-list' || def.id === 'clock')
      && !state.seenCurses.includes(def.id)
    ) {
      weight *= 5;
    }
    return weight;
  }

  function eligibleCurses(
    state: RunState,
    starting: boolean,
    excludeShop = false,
  ): CurseDef[] {
    return content.curses.filter((def) => {
      if (def.noSpawn) return false;
      if (excludeShop && (def.tags.includes('shop') || def.bossFinaleExcluded)) return false;
      if (curseStacks(state, def.id) >= def.maxStacks) return false;
      if (starting && def.startingEligible === false) return false;
      if (def.minLevel && state.level < def.minLevel) return false;
      if (def.maxLevel && state.level > def.maxLevel) return false;
      return true;
    });
  }

  function pickWeighted(
    state: RunState,
    pool: CurseDef[],
    weightOf: (def: CurseDef) => number = (def) => curseWeight(state, def),
  ): CurseDef {
    const total = pool.reduce((sum, def) => sum + weightOf(def), 0);
    let roll = rngNext(state) * total;
    for (const def of pool) {
      roll -= weightOf(def);
      if (roll <= 0) return def;
    }
    return pool[pool.length - 1];
  }

  function pickCurseOptions(
    state: RunState,
    starting: boolean,
    excludeShop = false,
  ): CurseId[] {
    const pool = eligibleCurses(state, starting, excludeShop).slice();
    const picks: CurseId[] = [];
    while (picks.length < 2 && pool.length > 0) {
      const chosen = pickWeighted(state, pool);
      picks.push(chosen.id);
      pool.splice(pool.indexOf(chosen), 1);
    }
    for (const id of picks) {
      if (!state.seenCurses.includes(id)) state.seenCurses.push(id);
    }
    return picks;
  }

  function openCurseDraft(
    rt: Runtime,
    starting: boolean,
    boss = false,
    excludeShop = false,
  ): void {
    const state = rt.state;
    const options = pickCurseOptions(state, boss ? false : starting, boss || excludeShop);
    if (options.length === 0) {
      if (boss) {
        state.bossCursesLeft = 0;
        state.curse = undefined;
        startRound(rt);
      } else if (starting && state.pendingStartingCurses > 0) {
        state.pendingStartingCurses = 0;
        enterNode(rt);
      } else {
        advanceNode(rt);
      }
      return;
    }
    state.curse = { options, starting: boss ? false : starting, boss: boss || undefined };
    state.phase = 'curse';
    emit(rt, { type: 'curseOffered', options: options.slice(), starting: boss ? false : starting });
  }

  /** Unequip overflow when the slot count shrinks, keeping the bag usable. */
  function enforceSlotCapacity(rt: Runtime, state: RunState): string[] {
    let equippedCost = 0;
    const dropped: string[] = [];
    for (const item of state.items) {
      const def = itemById.get(item.id);
      const cost = def ? itemSlots(def) : 0;
      if (item.equipped === false || cost === 0) continue;
      if (equippedCost + cost > state.slots) {
        item.equipped = false;
        if (def?.equipMaxArmor) changeMaxArmor(rt, -def.equipMaxArmor);
        dropped.push(def?.name ?? item.id);
        continue;
      }
      equippedCost += cost;
    }
    return dropped;
  }

  function applyCurse(rt: Runtime, id: CurseId, silent = false, starting = false): void {
    const state = rt.state;
    const def = curseById.get(id);
    if (!def) return;
    if (!state.seenCurses.includes(id)) state.seenCurses.push(id);
    let entry = state.curses.find((curse) => curse.id === id);
    if (entry && entry.stacks >= def.maxStacks) return;
    if (!entry) {
      entry = { id, stacks: 0 };
      state.curses.push(entry);
    }
    entry.stacks++;
    if (starting) {
      entry.startingStacks = (entry.startingStacks ?? 0) + 1;
    }
    if (def.maxHpMult) {
      const before = state.maxHp;
      state.maxHp = Math.max(1, Math.floor(state.maxHp * def.maxHpMult));
      state.hp = Math.min(state.hp, state.maxHp);
      emit(rt, { type: 'maxHpChanged', maxHp: state.maxHp, hp: state.hp, source: RULES });
      if (state.maxHp !== before) {
        // Max HP changed; the event above carries the new value.
      }
    }
    if (def.slotDelta) {
      state.slots = Math.max(0, state.slots + def.slotDelta);
      emit(rt, { type: 'slotsChanged', slots: state.slots });
      const dropped = enforceSlotCapacity(rt, state);
      if (dropped.length > 0) {
        emit(rt, {
          type: 'message',
          text: `Slots tightened. Moved to the bag: ${dropped.join(', ')}.`,
        });
      }
    }
    if (def.maxArmorMult !== undefined) {
      state.maxArmor = Math.max(0, Math.floor(state.maxArmor * def.maxArmorMult));
      state.armor = Math.min(state.armor, state.maxArmor);
      emit(rt, { type: 'armorChanged', armor: state.armor, max: state.maxArmor });
    }
    if (def.id === 'the-list') {
      const before = state.blacklist.length;
      for (const word of state.firstGuesses) {
        if (!state.blacklist.includes(word)) state.blacklist.push(word);
      }
      if (state.blacklist.length !== before) {
        emit(rt, { type: 'blacklistChanged', list: state.blacklist.slice() });
      }
    }
    if (!silent) {
      const name = localizedCurseAtStacks(
        def,
        entry.stacks,
        state.language ?? content.language,
      ).name;
      emit(rt, {
        type: 'curseChosen',
        curse: id,
        stacks: entry.stacks,
        name,
      });
      runHook(rt, 'onCurseGained', { curse: id, stacks: entry.stacks });
    }
    if (id === 'bilingualism' && entry.stacks > (entry.partners?.length ?? 0)) {
      const options = partnerOptions(state, id);
      if (options.length > 0) {
        const title = entry.stacks >= 2 ? 'third' : 'second';
        state.partnerPick = {
          curse: id,
          options,
          then: starting ? 'begin-run' : 'none',
        };
        emit(rt, { type: 'partnerPickRequested', curse: id, options: options.slice(), title });
      }
    }
  }

  /** Finish the pending curse draft after any partner picks have resolved. */
  function finishCurseDraft(rt: Runtime): void {
    const state = rt.state;
    const draft = state.curse;
    if (!draft) return;
    if (draft.returnToHappening) {
      state.curse = undefined;
      state.phase = 'happening';
      return;
    }
    if (draft.boss) {
      state.bossCursesLeft = Math.max(0, state.bossCursesLeft - 1);
      state.curse = undefined;
      if (state.bossCursesLeft > 0) {
        openCurseDraft(rt, false, true, true);
      } else {
        startRound(rt);
      }
      return;
    }
    if (draft.starting && state.pendingStartingCurses > 0) {
      state.pendingStartingCurses--;
      if (state.pendingStartingCurses > 0) {
        openCurseDraft(rt, true);
        return;
      }
      state.curse = undefined;
      state.phase = 'round';
      enterNode(rt);
      return;
    }
    state.curse = undefined;
    advanceNode(rt);
  }

  function chooseCurse(rt: Runtime, curseId: CurseId): void {
    const state = rt.state;
    const draft = state.curse;
    if (!draft || state.phase !== 'curse' || !draft.options.includes(curseId)) return;
    applyCurse(rt, curseId, false, draft.starting === true);
    draft.chosen = curseId;
    if (state.partnerPick) {
      state.partnerPick.then = 'curse-draft';
      return;
    }
    finishCurseDraft(rt);
  }

  function choosePartner(rt: Runtime, language: LanguageCode): void {
    const state = rt.state;
    const pick = state.partnerPick;
    if (!pick || !pick.options.includes(language)) return;
    const entry = state.curses.find((curse) => curse.id === pick.curse);
    if (!entry) {
      state.partnerPick = undefined;
      return;
    }
    const partners = [...(entry.partners ?? [])];
    if (partners.includes(language)) return;
    partners.push(language);
    entry.partners = partners;
    const then = pick.then;
    state.partnerPick = undefined;
    emit(rt, {
      type: 'partnerChosen',
      curse: pick.curse,
      language,
      partners: partners.slice(),
    });
    if (then === 'curse-draft') {
      finishCurseDraft(rt);
    } else if (then === 'begin-run') {
      beginRunAfterSetup(rt);
    }
  }

  function removeCurseEntry(rt: Runtime, curseId: CurseId): boolean {
    const state = rt.state;
    const index = state.curses.findIndex((curse) => curse.id === curseId);
    if (index < 0) return false;
    const entry = state.curses[index];
    const def = curseById.get(curseId);
    if ((entry.startingStacks ?? 0) > 0 && entry.stacks <= (entry.startingStacks ?? 0)) {
      entry.startingStacks = Math.max(0, (entry.startingStacks ?? 0) - 1);
    }
    entry.stacks--;
    if (def?.slotDelta) {
      state.slots = Math.max(0, state.slots - def.slotDelta);
      emit(rt, { type: 'slotsChanged', slots: state.slots });
    }
    if (curseId === 'bilingualism' && entry.partners) {
      // Trilingualism -> Bilingualism drops only the most recently added
      // partner; the curse disappears entirely at 0 stacks.
      entry.partners = entry.partners.slice(0, Math.max(0, entry.stacks));
    }
    if (entry.stacks <= 0) state.curses.splice(index, 1);
    if (curseId === 'the-list' && entry.stacks <= 0) clearBlacklist(rt);
    const name = def
      ? localizedCurseAtStacks(
        def,
        Math.max(1, entry.stacks),
        state.language ?? content.language,
      ).name
      : curseId;
    emit(rt, {
      type: 'curseRemoved',
      curse: curseId,
      stacks: Math.max(0, entry.stacks),
      name,
      partners: entry.partners ? entry.partners.slice() : undefined,
    });
    return true;
  }

  function removeCurse(rt: Runtime, curseId: CurseId): void {
    const state = rt.state;
    if (state.pendingCurseRemoval <= 0) return;
    if (!removeCurseEntry(rt, curseId)) return;
    state.pendingCurseRemoval--;
    if (state.pendingCurseRemoval <= 0 && state.phase === 'happening') {
      // The event remains resolved; CONTINUE advances normally.
    }
  }

  function openBossIntro(rt: Runtime): void {
    const state = rt.state;
    const node = state.nodes[state.nodeIndex];
    const boss = node?.boss;
    if (!boss) {
      advanceNode(rt);
      return;
    }
    state.phase = 'bossIntro';
    state.bossIntro = { boss };
    state.round = undefined;
    emit(rt, { type: 'bossIntro', boss });
  }

  function enterMysteriousRoom(rt: Runtime): void {
    const state = rt.state;
    state.round = undefined;
    state.summary = undefined;
    state.reward = undefined;
    state.shop = undefined;
    state.happening = undefined;
    state.bossIntro = undefined;
    state.curse = undefined;
    state.phase = 'mysteriousRoom';
    if (!state.mysteriousCounted) {
      state.mysteriousCounted = true;
      const brought = LORE_ITEM_IDS.filter((id) => state.loreBrought?.[id] === true);
      state.mysteriousBrought = [...brought];
      emit(rt, { type: 'mysteriousRoomEntered', brought: [...brought] });
    } else if (!Array.isArray(state.mysteriousBrought)) {
      state.mysteriousBrought = [];
    }
  }

  function enterNode(rt: Runtime): void {
    const state = rt.state;
    if (state.nodeIndex >= state.nodes.length) {
      victory(rt);
      return;
    }
    const node = state.nodes[state.nodeIndex];
    state.level = node.level ?? state.nodeIndex + 1;
    state.act = Math.min(4, Math.floor((state.level - 1) / LEVELS_PER_AREA));
    emit(rt, {
      type: 'nodeEntered',
      index: state.nodeIndex,
      kind: node.kind,
      act: state.act,
      level: state.level,
    });

    if (node.kind === 'mysteriousRoom') {
      enterMysteriousRoom(rt);
      return;
    }
    if (node.kind === 'curse') {
      openCurseDraft(rt, false, false, node.excludeShop === true);
      return;
    }
    if (node.kind === 'boss' && node.boss) {
      const bossDef = bossById.get(node.boss);
      state.bossCursesLeft = bossDef?.prepCurses ?? 0;
      if (node.skipIntro) {
        startRound(rt);
        return;
      }
      openBossIntro(rt);
      return;
    }
    if (node.kind === 'round' || node.kind === 'boss') {
      startRound(rt);
    } else if (node.kind === 'shop') {
      state.shop = undefined;
      state.phase = 'shopChoice';
      return;
    } else {
      openHappening(rt);
    }
  }

  function continueRun(rt: Runtime): void {
    const state = rt.state;
    if (state.pendingPurge > 0) {
      emit(rt, { type: 'message', text: 'Choose a letter to purge first.' });
      return;
    }
    if (state.pendingCurseRemoval > 0) {
      emit(rt, { type: 'message', text: 'Choose a curse to remove first.' });
      return;
    }
    if (state.phase === 'curse') {
      emit(rt, { type: 'message', text: 'Choose a curse first.' });
      return;
    }
    if (state.phase === 'bossIntro') {
      const node = state.nodes[state.nodeIndex];
      if (node?.bossPreview) {
        openCurseDraft(rt, false, false, true);
      } else if (state.bossCursesLeft > 0) {
        openCurseDraft(rt, false, true, true);
      } else {
        startRound(rt);
      }
      return;
    }
    if (state.phase === 'mysteriousRoom') {
      victory(rt);
      return;
    }
    if (state.phase === 'summary') {
      if (state.summary?.rewardPending) openReward(rt);
      else advanceNode(rt);
      return;
    }
    if (state.phase === 'shopChoice') {
      emit(rt, { type: 'message', text: 'Choose the shop or the inn.' });
      return;
    }
    if (state.phase === 'shop') {
      if ((state.muffinStacks ?? 0) > 0) {
        emit(rt, { type: 'message', text: 'The Muffin Tin stops counting. Its armor stays.' });
      }
      state.muffinStacks = 0;
      state.muffinShopVisit = undefined;
      state.pendingMuffinStacks = 0;
      advanceNode(rt);
      return;
    }
    if (state.phase === 'happening') {
      if (!state.happening?.resolved) {
        emit(rt, { type: 'message', text: 'Choose an option first.' });
        return;
      }
      advanceNode(rt);
    }
  }

  // ── spell / item commands ────────────────────────────────────────────────

  function castSpellById(rt: Runtime, id: SpellId): void {
    const state = rt.state;
    const def = spellById.get(id);
    if (!def) return;
    if (rt.depth > 12) return;
    if (rt.autoCasts >= 10) {
      if (!rt.autoCapped) {
        rt.autoCapped = true;
        emit(rt, { type: 'message', text: 'The spell chain fizzles.' });
      }
      return;
    }
    rt.autoCasts++;
    if (def.usable === 'round' && (state.phase !== 'round' || !state.round)) return;
    if (autocastFails(state)) {
      emit(rt, { type: 'message', text: 'Triggerless swallows the autocast.' });
      return;
    }
    const sourceItem = rt.self ? findItem(state, rt.self)?.id : undefined;
    emit(rt, { type: 'spellCast', spell: { instance: uid(state, 's'), id: def.id }, auto: true });
    applyEffects(rt, def.cast({ state }), { kind: 'spell', spell: def.id });
    if (isOver(state)) return;
    runHook(rt, 'onSpellCast', { spell: def.id, auto: true, sourceItem });
  }

  function castSpell(rt: Runtime, instance: InstanceId): void {
    const state = rt.state;
    if (isOver(state)) return;
    const index = state.spells.findIndex((s) => s.instance === instance);
    if (index < 0) {
      emit(rt, { type: 'spellRejected', instance, reason: 'Spell not found.' });
      return;
    }
    const spell = state.spells[index];
    const def = spellById.get(spell.id);
    if (!def) return;
    if (def.usable === 'round' && (state.phase !== 'round' || !state.round)) {
      emit(rt, { type: 'spellRejected', instance, reason: 'Only usable during a round.' });
      return;
    }
    const round = state.round;
    if (
      round
      && (def.id === 'immunity' || def.id === 'time-freeze')
      && round.lockedSpells.includes(def.id)
    ) {
      emit(rt, {
        type: 'spellRejected',
        instance,
        reason: `Guess First! You already cast ${def.name}.`,
      });
      return;
    }
    state.spells.splice(index, 1);
    const doubled = state.nextSpellDouble === true;
    if (doubled) state.nextSpellDouble = false;
    emit(rt, { type: 'spellCast', spell: spellView(spell) });
    applyEffects(rt, def.cast({ state }), { kind: 'spell', spell: def.id });
    if (doubled && !isOver(state)) {
      emit(rt, { type: 'message', text: 'Spell Pepper doubles the spell.' });
      applyEffects(rt, def.cast({ state }), { kind: 'spell', spell: def.id });
    }
    if (isOver(state)) return;
    runHook(rt, 'onSpellCast', { spell: def.id, auto: false });
    if (
      round
      && (def.id === 'immunity' || def.id === 'time-freeze')
      && !round.lockedSpells.includes(def.id)
    ) {
      round.lockedSpells.push(def.id);
    }
  }

  function useItem(rt: Runtime, instance: InstanceId): void {
    const state = rt.state;
    if (isOver(state)) return;
    const item = findItem(state, instance);
    if (!item) return;
    const def = itemById.get(item.id);
    if (!def?.onUse) {
      emit(rt, { type: 'message', text: 'That item cannot be used.' });
      return;
    }
    applyEffects(rt, def.onUse({ state, self: item }), { kind: 'item', instance }, instance);
    if (isOver(state)) return;
    const current = findItem(state, instance);
    if (def.kind === 'consumable' && current) {
      const maxUses = Math.max(1, Math.floor(def.uses ?? 1));
      const used = (current.data.uses ?? 0) + 1;
      if (used >= maxUses) {
        removeItem(rt, instance, 'consumed');
      } else {
        current.data.uses = used;
      }
    }
  }

  // ── tick ─────────────────────────────────────────────────────────────────

  function tick(rt: Runtime, dtMs: number): void {
    const state = rt.state;
    const round = state.round;
    if (state.phase !== 'round' || !round) return;
    let dt = Math.min(Math.max(0, Math.floor(dtMs)), 2_000);
    if (dt <= 0) return;

    if (round.frozenUntilGuess) return;

    if (round.frozenMs > 0) {
      const used = Math.min(round.frozenMs, dt);
      round.frozenMs -= used;
      dt -= used;
      if (round.frozenMs === 0) {
        emit(rt, {
          type: 'timerChanged',
          remainingMs: round.remainingMs,
          frozen: false,
          source: RULES,
        });
      }
      if (dt <= 0) return;
    }

    if (round.remainingMs === null) {
      round.elapsedMs += dt;
      runHook(rt, 'onTimerTick', {
        remainingMs: null,
        elapsedMs: round.elapsedMs,
        dtMs: dt,
      });
      return;
    }

    round.elapsedMs += dt;
    round.remainingMs = Math.max(0, round.remainingMs - dt);
    runHook(rt, 'onTimerTick', {
      remainingMs: round.remainingMs,
      elapsedMs: round.elapsedMs,
      dtMs: dt,
    });
    if (isOver(state)) return;
    if (round.remainingMs <= 0) expireRound(rt);
  }

  // ── view ─────────────────────────────────────────────────────────────────

  function boardView(state: RunState): BoardView {
    const round = state.round as RoundState;
    const boss = round.boss ? bossById.get(round.boss) : undefined;
    // damageFor describes the hit a wrong guess takes at the round's current
    // progress, so preview the next guess by stepping the counter forward.
    const nextParts = guessDamageParts(state, round, true);
    const rawNext = nextParts.total;
    const previewNext = state.nextRoundDamageCap !== undefined
      ? Math.min(rawNext, state.nextRoundDamageCap)
      : rawNext;
    const noGuessDamage = Boolean(boss?.noGuessDamage);
    const timerInterest = state.items.some((item) => {
      const def = itemById.get(item.id);
      return Boolean(def?.timerInterest) && isEquipped(item, def);
    });
    const timerMode = round.remainingMs !== null
      ? 'countdown'
      : timerInterest
        ? 'countup'
        : 'hidden';

    const keyboard: Partial<Record<Letter, KeyboardStatus>> = {};
    const rank: Record<string, number> = { absent: 0, hit: 1, present: 2, correct: 3 };
    const guesses = round.guesses.map((guess) => presentGuess(state, guess));
    const hiddenTileLetters = new Set<string>();
    for (const shown of guesses) {
      shown.tiles.forEach((tile, index) => {
        const letter = shown.word[index];
        if (tile === 'blank' || !letter || letter === ' ') return;
        if (tile === 'hidden') {
          hiddenTileLetters.add(letter);
          return;
        }
        const current = keyboard[letter];
        const nextStatus = tile as KeyboardStatus;
        if (!current || nextStatus === 'purged') {
          keyboard[letter] = nextStatus;
        } else if (rank[nextStatus] !== undefined && (rank[current] ?? -1) < rank[nextStatus]) {
          keyboard[letter] = nextStatus;
        }
      });
    }
    for (const letter of hiddenTileLetters) {
      const current = keyboard[letter];
      if (!current) keyboard[letter] = 'hidden';
    }
    for (const [letter, status] of Object.entries(round.hints ?? {})) {
      const current = keyboard[letter];
      if (current === 'correct') continue;
      if (status === 'present') {
        if (current !== 'present') keyboard[letter] = 'present';
      } else if (!current || current === 'absent' || current === 'hidden') {
        keyboard[letter] = 'absent';
      }
    }
    const hiddenLetters = new Set<string>();
    for (const entry of curseDefs(state)) {
      for (const effect of entry.def.vision ?? []) {
        if (effect.kind === 'hideLetters') {
          for (const letter of effect.letters) hiddenLetters.add(letter);
        }
      }
    }
    for (const letter of hiddenLetters) {
      if (!keyboard[letter]) keyboard[letter] = 'hidden';
    }
    for (const letter of state.purged) {
      if (!keyboard[letter] || keyboard[letter] === 'absent' || keyboard[letter] === 'hidden') {
        keyboard[letter] = 'purged';
      }
    }

    return {
      wordLength: round.wordLength ?? round.answer.length,
      guesses,
      freeGuessesLeft: round.freeLeft,
      nextGuessDamage: round.freeLeft > 0 || noGuessDamage ? 0 : previewNext,
      rawNextGuessDamage: rawNext,
      nextGuessBase: nextParts.base,
      nextGuessMultiplier: nextParts.multiplier,
      damageBreakdown: nextParts.lines,
      damageRampEarly: damageRampEarly(state),
      remainingMs: round.remainingMs,
      timerStartMs: round.timerStartMs,
      elapsedMs: round.elapsedMs,
      timerMode,
      timerFrozen: round.frozenUntilGuess || round.frozenMs > 0,
      keyboard,
      bossState: { ...round.bossState },
      gauntletIndex: round.gauntletIndex,
      gauntletTotal: round.gauntletTotal,
      noGuessDamage,
      hints: { ...round.hints },
      ruledOut: ruledOutLetters(state, round).size,
      shielded: round.elapsedMs < round.immuneUntilMs,
      shieldMsLeft: Math.max(0, round.immuneUntilMs - round.elapsedMs),
      guessImmuneMsLeft: Math.max(0, round.guessImmuneUntilMs - round.elapsedMs),
    };
  }

  function view(state: RunState): RunView {
    const wordLength = state.round?.wordLength ?? (state.sixMode ? 6 : 5);
    let phase: PhaseView;
    switch (state.phase) {
      case 'purge':
        phase = { kind: 'purge' };
        break;
      case 'round':
        phase = state.round
          ? {
            kind: 'round',
            boss: state.round.boss,
            board: boardView(state),
          }
          // A starting Bilingualism partner pick happens before the first word
          // is drawn, so there is no round to render yet.
          : { kind: 'partner' };
        break;
      case 'summary':
        phase = {
          kind: 'summary',
          outcome: state.summary?.outcome ?? 'timeout',
          answer: state.summary?.answer ?? '',
          answers: state.summary?.answers?.slice(),
          guesses: state.summary?.guesses ?? 0,
          elapsedMs: state.summary?.elapsedMs ?? 0,
          boss: state.summary?.boss,
          rewardPending: state.summary?.rewardPending ?? false,
          gold: state.summary?.gold ?? 0,
        };
        break;
      case 'reward':
        phase = {
          kind: 'reward',
          options: clone(state.reward?.options ?? []),
          boss: state.reward?.boss ?? false,
          miniboss: state.reward?.miniboss,
          chosen: state.reward?.chosen,
        };
        break;
      case 'bossIntro':
        phase = {
          kind: 'bossIntro',
          boss: state.bossIntro?.boss ?? state.nodes[state.nodeIndex]?.boss ?? '',
        };
        break;
      case 'curse': {
        const bossId = state.nodes[state.nodeIndex]?.boss;
        phase = {
          kind: 'curse',
          options: state.curse?.options.slice() ?? [],
          starting: state.curse?.starting ?? false,
          boss: state.curse?.boss,
          remaining: state.bossCursesLeft,
          total: bossId ? bossById.get(bossId)?.prepCurses : undefined,
        };
        break;
      }
      case 'shopChoice':
        phase = { kind: 'shopChoice' };
        break;
      case 'shop':
        phase = {
          kind: 'shop',
          offers: clone(state.shop?.offers ?? []),
          rerollCost: state.shop?.rerollCost ?? 1,
          purchases: state.shop?.purchases ?? 0,
        };
        break;
      case 'mysteriousRoom':
        phase = {
          kind: 'mysteriousRoom',
          brought: (state.mysteriousBrought ?? []).slice(),
        };
        break;
      case 'happening':
        phase = {
          kind: 'happening',
          happening: state.happening?.id ?? '',
          options: clone(state.happening?.options ?? []),
          previewItem: state.happening?.previewItem,
          previewFood: state.happening?.previewFood,
          previewCurse: state.happening?.previewCurse,
          resolved: state.happening?.resolved,
        };
        break;
      case 'over':
      default:
        phase = {
          kind: 'over',
          result: state.over?.result ?? 'defeat',
          answer: state.over?.answer,
          answers: state.over?.answers ? state.over.answers.slice() : undefined,
          equippedItems: state.items
            .filter((item) => item.equipped !== false)
            .map((item) => item.id),
          stats: statsCopy(state),
        };
        break;
    }

    return {
      phase,
      nodes: clone(state.nodes),
      nodeIndex: state.nodeIndex,
      level: state.level,
      act: state.act,
      ascension: state.ascension,
      character: state.character,
      language: state.language ?? content.language,
      wordLength,
      answerPool: answerPool(state, wordLength).slice(),
      simpleWords: state.simpleWords,
      simpleWordsSecret: Boolean(state.simpleWordsSecret),
      journal: state.round
        ? state.round.journal.map((row) => ({
          ...(row.visible ? { word: row.word } : {}),
          tiles: row.tiles.slice(),
        }))
        : [],
      curses: state.curses.map((entry) => {
        const def = curseById.get(entry.id);
        const text = def
          ? localizedCurseAtStacks(
            def,
            entry.stacks,
            state.language ?? content.language,
          )
          : { name: entry.id, description: '', rules: [] };
        return {
          id: entry.id,
          name: text.name,
          description: text.description,
          stacks: entry.stacks,
          rules: text.rules,
          tags: def?.tags ?? [],
          partners: entry.partners ? entry.partners.slice() : [],
        };
      }),
      partnerPick: state.partnerPick
        ? {
          curse: state.partnerPick.curse,
          options: state.partnerPick.options.slice(),
          title: curseStacks(state, state.partnerPick.curse) >= 2 ? 'third' : 'second',
        }
        : undefined,
      pendingCurseRemoval: state.pendingCurseRemoval,
      hp: state.hp,
      maxHp: state.maxHp,
      armor: state.armor,
      maxArmor: state.maxArmor,
      gold: state.gold,
      slots: { used: usedSlots(state), total: state.slots },
      items: state.items.map((item) => itemView(state, item)),
      spells: state.spells.map((s) => spellView(s)),
      blacklist: state.blacklist.slice(),
      purged: state.purged.slice(),
      revealed: Object.entries(state.round?.hints ?? {})
        .filter((entry): entry is [string, 'present' | 'absent'] => (
          Boolean(entry[1]) && !state.permanentReveals.includes(entry[0] as Letter)
        ))
        .map(([letter, status]) => ({ letter, status })),
      collectedReveals: state.permanentReveals
        .filter((letter) => !state.purged.includes(letter))
        .slice(),
      pendingPurge: state.pendingPurge,
      lastAnswer: state.lastAnswer,
      stats: statsCopy(state),
    };
  }

  // ── commands ─────────────────────────────────────────────────────────────

  function step(state: RunState, cmd: Command): StepResult {
    const draft = clone(state);
    const rt: Runtime = {
      state: draft,
      events: [],
      source: RULES,
      pendingFree: false,
      depth: 0,
      dying: false,
      autoCasts: 0,
      autoCapped: false,
    };
    const round = draft.round;

    // A partner pick freezes the run: every other command (including ticks)
    // is ignored until the player chooses a language.
    if (draft.partnerPick && cmd.type !== 'choosePartner') {
      return { state: draft, events: rt.events };
    }

    switch (cmd.type) {
      case 'guess': {
        if (draft.phase !== 'round' || !round) {
          emit(rt, { type: 'guessRejected', word: normalizeWord(cmd.word), reason: 'wrongPhase' });
          break;
        }
        if (draft.pendingPurge > 0) {
          emit(rt, { type: 'message', text: 'Choose a letter to purge first.' });
          break;
        }
        const rawWord = typeof cmd.word === 'string' ? cmd.word : '';
        const word = normalizeWord(rawWord);
        const wordLength = round.wordLength ?? 5;
        if (word.length !== wordLength) {
          emit(rt, { type: 'guessRejected', word, reason: 'wrongLength' });
          break;
        }
        if (!/^[a-z]+$/.test(word) || !/^[\p{L}\p{M}]+$/u.test(rawWord)) {
          emit(rt, { type: 'guessRejected', word, reason: 'notAWord' });
          break;
        }
        if (!acceptedValid(draft, wordLength).has(word) && !allowsInvalidGuesses(draft)) {
          emit(rt, { type: 'guessRejected', word, reason: 'notAWord' });
          break;
        }
        if (draft.blacklist.includes(word)) {
          emit(rt, { type: 'guessRejected', word, reason: 'blacklisted' });
          break;
        }
        if (word.split('').some((ch) => draft.purged.includes(ch))) {
          emit(rt, { type: 'guessRejected', word, reason: 'purgedLetter' });
          break;
        }
        scorePlayerGuess(rt, word, 'player');
        break;
      }
      case 'castSpell':
        castSpell(rt, cmd.instance);
        break;
      case 'useItem':
        useItem(rt, cmd.instance);
        break;
      case 'purgeLetter':
        if (draft.pendingPurge <= 0) {
          emit(rt, { type: 'message', text: 'You have nothing to purge.' });
          break;
        }
        if (purgeLetterNow(rt, cmd.letter)) {
          draft.pendingPurge--;
          if (draft.phase === 'purge' && draft.pendingPurge <= 0) {
            beginRunAfterSetup(rt);
          }
        }
        break;
      case 'tick':
        tick(rt, cmd.dtMs);
        break;
      case 'buy':
        buy(rt, cmd.offerId);
        break;
      case 'reroll':
        reroll(rt);
        break;
      case 'sell':
        sellItem(rt, cmd.instance);
        break;
      case 'equipItem':
        equipItem(rt, cmd.instance);
        break;
      case 'unequipItem':
        unequipItem(rt, cmd.instance);
        break;
      case 'choose':
        if (rt.state.phase === 'shopChoice') chooseShopOrInn(rt, cmd.optionId);
        else chooseHappening(rt, cmd.optionId);
        break;
      case 'chooseReward':
        chooseReward(rt, cmd.optionId);
        break;
      case 'chooseCurse':
        chooseCurse(rt, cmd.curseId);
        break;
      case 'choosePartner':
        choosePartner(rt, cmd.language);
        break;
      case 'removeCurse':
        removeCurse(rt, cmd.curseId);
        break;
      case 'claimVictory':
        if (rt.state.phase === 'mysteriousRoom') victory(rt);
        break;
      case 'continue':
        continueRun(rt);
        break;
    }

    return { state: draft, events: rt.events };
  }

  // ── run construction / serialization ─────────────────────────────────────

  function rollNodes(state: RunState): void {
    const nodes: RunNode[] = [];
    const addRound = (level: number): void => {
      nodes.push({ kind: 'round', level });
      if (rngChance(state, HAPPENING_CHANCE)) nodes.push({ kind: 'happening', level });
    };
    const seen = new Set(state.story?.seen ?? []);
    const nextPersonal = (() => {
      if (!state.story) return undefined;
      for (let chapter = 1; chapter <= 5; chapter++) {
        if (chapter > state.ascension) return undefined;
        const id = `story-${state.character}-a${chapter}`;
        if (seen.has(id)) continue;
        return content.happenings.find(
          (happening) => happening.id === id && happening.story?.kind === 'personal',
        );
      }
      return undefined;
    })();
    const nextEncounter = (() => {
      if (!state.story || state.story.metThisRun) return undefined;
      const eligible = content.happenings.filter((happening) => {
        const story = happening.story;
        if (!story) return false;
        if (story.kind === 'vignette') return story.character !== state.character;
        if (story.kind === 'pair') return story.pair?.includes(state.character) ?? false;
        return false;
      });
      if (eligible.length === 0) return undefined;
      const last = state.story.lastEncounter;
      const pool = eligible.length > 1 && last
        ? eligible.filter((happening) => happening.id !== last)
        : eligible;
      const candidates = pool.length > 0 ? pool : eligible;
      const totalWeight = candidates.reduce(
        (sum, happening) => sum + (seen.has(happening.id) ? 1 : 6),
        0,
      );
      let roll = rngNext(state) * totalWeight;
      let picked = candidates[candidates.length - 1];
      for (const happening of candidates) {
        roll -= seen.has(happening.id) ? 1 : 6;
        if (roll <= 0) {
          picked = happening;
          break;
        }
      }
      return picked;
    })();
    if (state.story?.intro && happeningById.has(state.story.intro)) {
      nodes.push({ kind: 'happening', level: 0, storyId: state.story.intro });
    }

    // Every fight, shop and curse is its own floor. Events are inserted after
    // fights but share the fight's floor number, so they do not advance it.
    const pattern: Array<'round' | 'shop' | 'curse'> = ['round', 'shop', 'round', 'curse'];
    for (let level = 1; level < BOSS_PREVIEW_LEVEL; level++) {
      const kind = pattern[(level - 1) % pattern.length];
      if (kind === 'round') {
        if (level === MINIBOSS_LEVEL) {
          nodes.push({ kind: 'boss', level, boss: 'miniboss' });
        } else if (level === 3 && nextPersonal) {
          nodes.push({ kind: 'round', level });
          nodes.push({ kind: 'happening', level, storyId: nextPersonal.id });
        } else if (level === 11 && nextEncounter) {
          nodes.push({ kind: 'round', level });
          nodes.push({ kind: 'happening', level, storyId: nextEncounter.id });
          if (state.story) state.story.metThisRun = true;
        } else {
          addRound(level);
        }
      } else {
        nodes.push({ kind, level });
      }
    }

    // Floor 23 is the finale. It opens with the Floor Boss card, then takes
    // three final curse drafts on the same floor, then starts the boss fight
    // without another intro. The Mysterious Room waits on 24, so the counter
    // reads 24/24 at the end.
    nodes.push({
      kind: 'boss',
      level: BOSS_PREVIEW_LEVEL,
      boss: 'floor-boss',
      bossPreview: true,
    });
    const finalCurseCount = 2;
    for (let draft = 0; draft < finalCurseCount; draft++) {
      nodes.push({
        kind: 'curse',
        level: BOSS_PREVIEW_LEVEL,
        excludeShop: true,
      });
    }
    nodes.push({
      kind: 'boss',
      level: FLOOR_BOSS_LEVEL,
      boss: 'floor-boss',
      skipIntro: true,
    });
    nodes.push({ kind: 'mysteriousRoom', level: MYSTERIOUS_ROOM_LEVEL });
    state.nodes = nodes;
  }

  /** Begin the run proper after any pre-run setup, such as starting purges. */
  function beginRunAfterSetup(rt: Runtime): void {
    const state = rt.state;
    // A mandatory partner pick must resolve before any pending setup draft.
    if (state.partnerPick) return;
    if (state.pendingStartingCurses > 0) openCurseDraft(rt, true);
    else enterNode(rt);
  }

  function newRun(opts: { seed: string; ascension?: number; character?: CharacterId; simpleWords?: boolean; simpleWordsSecret?: boolean; sixMode?: boolean; story?: StorySeed; bonusGold?: number; cursebladePlayed?: boolean }): StepResult {
    const seed = String(opts.seed || 'blacklist');
    const ascension = Math.max(0, Math.min(ASCENSION_MAX, Math.floor(opts.ascension ?? 0)));
    const simpleWords = Boolean(opts.simpleWords);
    const simpleWordsSecret = simpleWords && Boolean(opts.simpleWordsSecret);
    const sixMode = Boolean(opts.sixMode);
    const cursebladePlayed = Boolean(opts.cursebladePlayed);
    const character = content.characters.find((entry) => entry.id === opts.character)
      ?? content.characters[0];
    const maxHp = character.maxHp;
    const startArmor = character.armor;
    const story = opts.story
      ? {
          enabled: true,
          seen: [
            ...(opts.story.seenPersonal ?? []),
            ...(opts.story.seenEncounters ?? []),
          ],
          intro: opts.story.intro,
          metThisRun: false,
          lastEncounter: opts.story.lastEncounter,
        }
      : undefined;
    const state: RunState = {
      version: VERSION,
      language: content.language,
      seed,
      rng: hashSeed(seed),
      nextId: 1,
      character: character.id,
      ascension,
      simpleWords,
      simpleWordsSecret,
      sixMode,
      cursebladePlayed,
      story,
      nodes: [],
      nodeIndex: 0,
      level: 1,
      act: 0,
      hp: maxHp,
      maxHp,
      armor: startArmor,
      maxArmor: startArmor,
      gold: (character.startingGold ?? 12) + Math.max(0, Math.floor(opts.bonusGold ?? 0)),
      goldSpent: 0,
      slots: STARTING_ITEM_SLOTS + (character.bonusSlots ?? 0),
      bonusTimeMs: 0,
      bonusBaseDamage: 0,
      bonusSolveGold: 0,
      freeGuessBonus: 0,
      items: [],
      spells: [],
      blacklist: [],
      eatenFoods: [],
      firstGuesses: [],
      purged: [...(character.startingPurged ?? [])],
      usedAnswers: [],
      pendingPurge: 0,
      pendingAbsent: 0,
      pendingAbsentLater: 0,
      pendingReveals: [],
      permanentReveals: [],
      unarmoredHalfCharges: 0,
      nextRoundRandomGuesses: 0,
      permanentRandomGuesses: 0,
      permanentRoundStartSpells: [],
      nextRoundReveals: [],
      timedReveals: [],
      curses: [],
      seenCurses: [],
      pendingStartingCurses: ascension,
      bossCursesLeft: 0,
      pendingCurseRemoval: 0,
      shopWildcardBonus: 0,
      phase: 'round',
      stats: {
        rounds: 0,
        guesses: 0,
        goldEarned: 0,
        bosses: 0,
        timeouts: 0,
        damageTaken: 0,
        solves: 0,
        solveMs: 0,
        playMs: 0,
      },
    };

    rollNodes(state);
    const rt: Runtime = {
      state,
      events: [],
      source: RULES,
      pendingFree: false,
      depth: 0,
      dying: false,
      autoCasts: 0,
      autoCapped: false,
    };
    emit(rt, {
      type: 'runStarted',
      seed,
      ascension,
      nodes: clone(state.nodes),
    });
    for (const letter of character.startingPurged ?? []) {
      emit(rt, { type: 'letterPurged', letter });
    }
    if (spellById.has('omen')) addSpell(rt, 'omen');
    for (const item of character.items) addItem(rt, item);
    for (const curse of character.curses) applyCurse(rt, curse, true, true);
    for (const foodId of character.startingFoods ?? []) {
      const food = foodById.get(foodId);
      if (!food) continue;
      if (food.unique && !state.eatenFoods.includes(food.id)) state.eatenFoods.push(food.id);
      emit(rt, { type: 'foodEaten', food: food.id, name: food.name });
      applyEffects(rt, food.effects, { kind: 'food', food: food.id });
    }
    if ((character.startingPurges ?? 0) > 0) {
      state.pendingPurge += character.startingPurges ?? 0;
    }
    if (state.pendingPurge > 0) {
      // Level 0: purge before the first word is drawn so no live answer blocks
      // a choice. The run begins once every starting purge is spent.
      state.phase = 'purge';
      state.level = 0;
    } else {
      beginRunAfterSetup(rt);
    }
    return { state, events: rt.events };
  }

  function serialize(state: RunState): string {
    return JSON.stringify(state);
  }

  function deserialize(json: string): RunState | null {
    try {
      const parsed = JSON.parse(json) as Partial<RunState> | null;
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.version !== VERSION) return null;
      if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.items)) return null;
      if (typeof parsed.hp !== 'number' || typeof parsed.maxHp !== 'number') return null;
      if (typeof parsed.rng !== 'number') return null;

      const state = parsed as RunState;
      const fromVersion = typeof parsed.version === 'number' ? parsed.version : 0;
      state.version = VERSION;
      if (!isLanguageCode(state.language)) {
        state.language = content.language;
      }
      const bossAliases: Record<string, string> = {
        'final-boss': 'floor-boss',
      };
      for (const node of state.nodes) {
        if (node.boss && bossAliases[node.boss]) node.boss = bossAliases[node.boss];
      }
      if (state.round?.boss && bossAliases[state.round.boss]) {
        state.round.boss = bossAliases[state.round.boss];
      }
      if (state.bossIntro?.boss && bossAliases[state.bossIntro.boss]) {
        state.bossIntro.boss = bossAliases[state.bossIntro.boss];
      }
      const characterAliases: Record<string, string> = {
        'maze-runner': 'pathfinder',
      };
      if (typeof state.character === 'string' && characterAliases[state.character]) {
        state.character = characterAliases[state.character];
      }
      if (
        typeof state.character !== 'string'
        || !content.characters.some((character) => character.id === state.character)
      ) {
        state.character = content.characters[0].id;
      }
      state.ascension = typeof state.ascension === 'number'
        ? Math.max(0, Math.min(ASCENSION_MAX, Math.floor(state.ascension)))
        : 0;
      state.simpleWords = Boolean(state.simpleWords);
      state.simpleWordsSecret = Boolean(state.simpleWordsSecret) && state.simpleWords;
      state.sixMode = Boolean(state.sixMode);
      state.cursebladePlayed = Boolean(state.cursebladePlayed);
      // Version 5 gives every run one more slot than it had before, because
      // rare items now compete with gear for space.
      if (fromVersion < 5) {
        state.slots = (typeof state.slots === 'number' ? state.slots : 4) + 1;
      } else if (typeof state.slots !== 'number') {
        state.slots = STARTING_ITEM_SLOTS;
      }
      state.bonusSolveGold = typeof state.bonusSolveGold === 'number' ? state.bonusSolveGold : 0;
      if (typeof state.goldSpent !== 'number') state.goldSpent = 0;
      if (typeof state.freeGuessBonus !== 'number') state.freeGuessBonus = 0;
      if (!Array.isArray(state.curses)) state.curses = [];
      if (!Array.isArray(state.seenCurses)) state.seenCurses = [];
      const curseMigrations: Record<string, string> = {
        'no-help': 'triggerless',
      };
      state.curses = state.curses
        .map((curse) => {
          const mapped = curseMigrations[curse.id];
          return mapped ? { ...curse, id: mapped } : curse;
        })
        .filter((curse) => curseById.has(curse.id));
      state.seenCurses = state.seenCurses
        .map((id) => curseMigrations[id] ?? id)
        .filter((id) => curseById.has(id));
      for (const curse of state.curses) {
        if (!state.seenCurses.includes(curse.id)) state.seenCurses.push(curse.id);
      }
      const characterDef = content.characters.find((entry) => entry.id === state.character);
      for (const curse of state.curses) {
        if (curse.startingStacks === undefined) {
          curse.startingStacks = characterDef?.curses.includes(curse.id)
            ? Math.min(1, curse.stacks)
            : 0;
        } else {
          curse.startingStacks = Math.max(
            0,
            Math.min(curse.stacks, Math.floor(Number(curse.startingStacks)) || 0),
          );
        }
      }
      // Older Bilingualism saves had no partner concept. Fill missing partners
      // deterministically so resume behavior matches the new curse.
      for (const curse of state.curses) {
        if (curse.id !== 'bilingualism') continue;
        const stacks = Math.max(0, Math.floor(Number(curse.stacks) || 0));
        const seenPartners = new Set<LanguageCode>();
        const partners: LanguageCode[] = [];
        for (const raw of Array.isArray(curse.partners) ? curse.partners : []) {
          if (!isLanguageCode(raw)) continue;
          if (raw === state.language || seenPartners.has(raw)) continue;
          seenPartners.add(raw);
          partners.push(raw);
          if (partners.length >= stacks) break;
        }
        const pendingPick = state.partnerPick?.curse === curse.id;
        const assigned = partners.length;
        if (!pendingPick && partners.length < stacks) {
          for (const language of PARTNER_MIGRATION_ORDER) {
            if (!content.languages.includes(language)) continue;
            if (language === state.language || partners.includes(language)) continue;
            partners.push(language);
            if (partners.length >= stacks) break;
          }
        }
        curse.partners = partners;
        if (!pendingPick && assigned < partners.length) {
          const names = partners.slice(assigned).map((language) => language.toUpperCase());
          state.resumeNotes = [
            ...(state.resumeNotes ?? []),
            `Bilingualism assigned partner ${names.join(', ')} so the old save keeps its curse.`,
          ];
        }
      }
      if (!Array.isArray(state.eatenFoods)) state.eatenFoods = [];
      if (typeof state.nextRoundRandomGuesses !== 'number') state.nextRoundRandomGuesses = 0;
      if (typeof state.permanentRandomGuesses !== 'number') state.permanentRandomGuesses = 0;
      if (!Array.isArray(state.permanentRoundStartSpells)) state.permanentRoundStartSpells = [];
      if (!Array.isArray(state.nextRoundReveals)) state.nextRoundReveals = [];
      if (state.story && !Array.isArray(state.story.seen)) state.story.seen = [];
      if (!Array.isArray(state.timedReveals)) state.timedReveals = [];
      if (!Array.isArray(state.firstGuesses)) state.firstGuesses = state.blacklist.slice();
      if (typeof state.level !== 'number') {
        state.level = state.nodes[state.nodeIndex]?.level ?? 1;
      }
      if (typeof state.pendingStartingCurses !== 'number') state.pendingStartingCurses = 0;
      if (typeof state.bossCursesLeft !== 'number') state.bossCursesLeft = 0;
      if (typeof state.mysteriousCounted !== 'boolean') state.mysteriousCounted = false;
      if (!state.loreBrought || typeof state.loreBrought !== 'object') state.loreBrought = {};
      if (!Array.isArray(state.mysteriousBrought)) state.mysteriousBrought = [];
      if (typeof state.pendingCurseRemoval !== 'number') state.pendingCurseRemoval = 0;
      if (typeof state.pendingAbsent !== 'number') state.pendingAbsent = 0;
      if (typeof state.pendingAbsentLater !== 'number') state.pendingAbsentLater = 0;
      if (typeof state.unarmoredHalfCharges !== 'number') state.unarmoredHalfCharges = 0;
      if (!Array.isArray(state.pendingReveals)) state.pendingReveals = [];
      if (!Array.isArray(state.permanentReveals)) {
        state.permanentReveals = state.pendingReveals.slice();
      }
      state.pendingReveals = [];
      delete (state as RunState & { blacklistCapacity?: number }).blacklistCapacity;
      const legacySaleDouble = (state as RunState & { nextSaleDouble?: boolean }).nextSaleDouble;
      if (legacySaleDouble === true && !state.nextSaleDoubles) state.nextSaleDoubles = 1;
      delete (state as RunState & { nextSaleDouble?: boolean }).nextSaleDouble;
      // Retired item ids are remapped or dropped so an old save can never
      // reference a definition the current content set no longer ships.
      const itemMigrations: Record<string, string> = {
        'null-lens': 'pen-club',
      };
      state.items = state.items
        .map((item) => {
          const mapped = itemMigrations[item.id];
          return mapped ? { ...item, id: mapped } : item;
        })
        .filter((item) => itemById.has(item.id));
      for (const item of state.items) {
        if (typeof item.equipped !== 'boolean') item.equipped = true;
      }
      // A save that predates rare-item slots can be over capacity. Unequip the
      // overflow rather than leaving a loadout the UI cannot represent.
      let equippedCost = 0;
      for (const item of state.items) {
        const def = itemById.get(item.id);
        const cost = def ? itemSlots(def) : 0;
        if (item.equipped === false || cost === 0) continue;
        if (equippedCost + cost > state.slots) {
          item.equipped = false;
          continue;
        }
        equippedCost += cost;
      }
      if (state.round) {
        if (!Array.isArray(state.round.journal)) {
          state.round.journal = buildJournal(
            state,
            state.round.answer,
            answerPool(state, state.round.answer.length),
          );
        }
        if (typeof state.round.wordLength !== 'number') {
          state.round.wordLength = state.round.answer?.length ?? 5;
        }
        if (!state.round.hints || typeof state.round.hints !== 'object') {
          state.round.hints = {};
        }
        if (typeof state.round.immuneUntilMs !== 'number') {
          state.round.immuneUntilMs = 0;
        }
        if (typeof state.round.guessImmuneUntilMs !== 'number') {
          state.round.guessImmuneUntilMs = 0;
        }
        if (typeof state.round.nextFreeUnobscured !== 'boolean') {
          state.round.nextFreeUnobscured = false;
        }
        if (typeof state.round.unobscuredGuesses !== 'number') {
          state.round.unobscuredGuesses = 0;
        }
        if (typeof state.round.playerGuesses !== 'number') {
          state.round.playerGuesses = state.round.guesses.filter(
            (guess) => guess.by === 'player',
          ).length;
        }
        if (!Array.isArray(state.round.lockedSpells)) {
          state.round.lockedSpells = [];
        }
        if (typeof state.round.damageRamp !== 'number') {
          state.round.damageRamp = 0;
        }
        if (typeof state.round.parrotIdleMs !== 'number') {
          state.round.parrotIdleMs = 0;
        }
      }
      if (typeof state.shopWildcardBonus !== 'number') state.shopWildcardBonus = 0;
      // Older saves can still have the retired upgrade offer kind. Drop those
      // entries rather than rendering a shelf the new client cannot price.
      if (state.shop) {
        state.shop.offers = state.shop.offers.filter(
          (offer) => (offer.kind as string) !== 'upgrade',
        );
        if (typeof state.shop.purchases !== 'number') state.shop.purchases = 0;
        if (typeof state.shop.visit !== 'number') state.shop.visit = state.nodeIndex;
        if (typeof state.shop.foodOffers !== 'number') {
          state.shop.foodOffers = state.shop.offers.filter((offer) => offer.kind === 'eat').length;
        }
        if (typeof state.shop.foodsBought !== 'number') state.shop.foodsBought = 0;
        if (typeof state.shop.foodsEaten !== 'number') state.shop.foodsEaten = 0;
      }
      if (state.reward) {
        state.reward.options = state.reward.options.filter(
          (option) => (option.kind as string) !== 'upgrade',
        );
      }
      if (state.phase === 'bossIntro' && !state.bossIntro) {
        const boss = state.nodes[state.nodeIndex]?.boss;
        if (boss) state.bossIntro = { boss };
      }
      return state;
    } catch {
      return null;
    }
  }

  return { newRun, step, view, serialize, deserialize };
}
