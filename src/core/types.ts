/**
 * BLACKLIST — shared contract.
 *
 * The engine is deliberately platform-agnostic:
 * - time only arrives through `tick`
 * - all randomness comes from the seeded RNG stored in RunState
 * - state is plain JSON (arrays/objects/numbers/strings/booleans only)
 * - the UI only renders views and replays events
 *
 * That keeps the same core usable from the vanilla web client, a React client,
 * or a future Unity/C# port via a JS runtime.
 */

export type Letter = string;
export type ItemId = string;
export type SpellId = string;
export type BossId = string;
export type CurseId = string;
export type HappeningId = string;
export type InstanceId = string;
export type CharacterId = string;
/**
 * Playable word languages. Italian is the seventh beta language; every
 * language-aware picker iterates `SUPPORTED_LANGUAGES` instead of hard-coding a
 * subset.
 */
export type LanguageCode = 'en' | 'es' | 'pt' | 'nl' | 'de' | 'fr' | 'it';

/** Display/iteration order for every language-aware picker. */
export const SUPPORTED_LANGUAGES: readonly LanguageCode[] = ['en', 'es', 'pt', 'nl', 'de', 'fr', 'it'];

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string'
    && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

export function asLanguageCode(value: unknown, fallback: LanguageCode = 'en'): LanguageCode {
  return isLanguageCode(value) ? value : fallback;
}

/** Maximum spells a runner can hold at once. */
export const MAX_SPELLS = 6;

export type TileTruth = 'correct' | 'present' | 'absent';
export type TileShown = TileTruth | 'hit' | 'hidden' | 'blank';

/** One page of the Tracer's journal: a previous runner's guess and its colors. */
export interface JournalRow {
  word: string;
  tiles: TileTruth[];
  visible: boolean;
}

export interface JournalRowView {
  /** Omitted for hidden rows. */
  word?: string;
  tiles: TileTruth[];
}
export type KeyboardStatus = 'correct' | 'present' | 'absent' | 'hit' | 'hidden' | 'purged';

export interface PresentedGuess {
  word: string;
  tiles: TileShown[];
  counts?: { correct: number; present: number };
}

export type Source =
  | { kind: 'rules' }
  | { kind: 'item'; instance: InstanceId }
  | { kind: 'spell'; spell: SpellId }
  | { kind: 'food'; food: string }
  | { kind: 'boss'; boss: BossId }
  | { kind: 'happening'; happening: HappeningId }
  | { kind: 'inn' };

export type NodeKind = 'round' | 'boss' | 'shop' | 'happening' | 'curse' | 'mysteriousRoom';
export type PhaseKind = 'purge' | 'round' | 'summary' | 'reward' | 'shop' | 'shopChoice' | 'happening' | 'bossIntro' | 'curse' | 'mysteriousRoom' | 'over';
export type CurseTag = 'vision' | 'damage' | 'clock' | 'list' | 'shop' | 'body' | 'economy' | 'rule';
export type ItemKind = 'gear' | 'consumable';
/** Gameplay families an item can carry; an item may have several. */
export type ItemTag =
  | 'armor'
  | 'spell'
  | 'guess'
  | 'gold'
  | 'vision'
  | 'food'
  | 'curse'
  | 'time'
  | 'lore';
export type OfferKind = 'item' | 'spell' | 'eat';
export type HookName =
  | 'onRoundStart'
  | 'onGuessScored'
  | 'onSolve'
  | 'onRoundEnd'
  | 'onSpellCast'
  | 'onEat'
  | 'onHeal'
  | 'onOverheal'
  | 'onTimerTick'
  | 'onPurchase'
  | 'onSell'
  | 'onDamageTaken'
  | 'onDeath'
  | 'onPuzzleSolved'
  | 'onGoldSpent'
  | 'onMaxHpChanged'
  | 'onReveal'
  | 'onCurseGained'
  | 'onHappening'
  | 'onShopOpen'
  | 'onInn';

export type RejectReason =
  | 'wrongPhase'
  | 'wrongLength'
  | 'notAWord'
  | 'blacklisted'
  | 'purgedLetter';
export type RoundOutcome = 'solved' | 'timeout' | 'died';

export interface RunStats {
  rounds: number;
  guesses: number;
  goldEarned: number;
  bosses: number;
  timeouts: number;
  damageTaken: number;
  solves: number;
  solveMs: number;
  playMs: number;
}

export interface RunNode {
  kind: NodeKind;
  /** Level shown in the HUD. Curse floors share the same counter. */
  level?: number;
  boss?: BossId;
  /** Shows the Floor Boss card on this floor even though it opens a curse draft. */
  bossPreview?: boolean;
  /** Start the boss round without showing another intro card. */
  skipIntro?: boolean;
  /** Boss-finale curse drafts skip shop-tagged curses. */
  excludeShop?: boolean;
  /** A scripted story happening to open instead of a random one. */
  storyId?: HappeningId;
}

export interface ItemInstance {
  instance: InstanceId;
  id: ItemId;
  data: Record<string, number>;
  /** Equipped items are active and occupy slots. Bagged items do nothing. */
  equipped?: boolean;
}
export interface SpellInstance {
  instance: InstanceId;
  id: SpellId;
}

export interface ScoredGuess {
  word: string;
  /** Original normalized word before fitting a different puzzle length. */
  sourceWord?: string;
  /** Indices of blank cells in the aligned row. */
  blanks?: number[];
  truth: TileTruth[];
  index: number;
  free: boolean;
  by: 'player' | 'friend';
  /** The free guess from Time Freeze ignores vision curses. */
  unobscured?: boolean;
  /** Positional tile indices hidden by vision curses for this guess. */
  positionHides?: number[];
  /** Tile indices hidden by 80% letter-blind curses for this guess. */
  letterHides?: number[];
}

export interface RoundState {
  answer: string;
  /** Number of letters in this puzzle (5, or 6 while Hexile/6-mode is active). */
  wordLength: number;
  boss?: BossId;
  guesses: ScoredGuess[];
  journal: JournalRow[];
  freeLeft: number;
  paidGuesses: number;
  baseDamage: number;
  /** Damage components fixed at round start, used by the HUD breakdown. */
  baseParts?: {
    flat: number;
    curses: number;
    startingPenalty: number;
    heavyHand: number;
    permanent: number;
    boss: number;
  };
  /** Extra damage added to each later wrong, non-free guess this round. */
  damageRamp: number;
  elapsedMs: number;
  remainingMs: number | null;
  timerStartMs: number | null;
  /** null when the run has no clock curse. */
  frozenMs: number;
  frozenUntilGuess: boolean;
  /** The next free guess granted by Time Freeze ignores vision curses. */
  nextFreeUnobscured: boolean;
  immuneGuesses: number;
  /** Damage is ignored while elapsedMs is below this value. */
  immuneUntilMs: number;
  /** Guess damage is ignored while elapsedMs is below this value. */
  guessImmuneUntilMs: number;
  damageTaken: number;
  bossState: Record<string, number>;
  gauntletIndex: number;
  gauntletTotal: number;
  gauntletAnswers: string[];
  /** Encounter time at the last solved word, used to split multi-word gauntlets. */
  lastSolveMs?: number;
  /** Solve gold already awarded during this encounter. */
  solveGold?: number;
  totalGuesses: number;
  /** Player guesses, excluding friend and auto-guesses. */
  playerGuesses: number;
  /** Guesses that were free and unobscured from Time Freeze. */
  unobscuredGuesses: number;
  /** Spells that must wait for the player's next guess before another cast. */
  lockedSpells: SpellId[];
  /** Persistent keyboard information from Omen and reveal items. */
  hints: Partial<Record<Letter, 'present' | 'absent'>>;
  /** Letters seen present/correct in an earlier gauntlet puzzle. */
  seenPresent?: string[];
  /** Restore: vision curses are ignored for the rest of this round. */
  visionDisabled?: boolean;
  /** Milliseconds of active round time since the last player guess. */
  parrotIdleMs?: number;
}

export interface SummaryState {
  outcome: RoundOutcome;
  answer: string;
  answers?: string[];
  guesses: number;
  elapsedMs: number;
  boss?: BossId;
  rewardPending: boolean;
  gold: number;
}

export interface RewardOption {
  id: string;
  kind: 'gold' | 'spell' | 'item' | 'eat';
  def?: string;
  amount?: number;
  rarity?: 'common' | 'uncommon' | 'rare';
  label: string;
  description: string;
}
export interface RewardState {
  options: RewardOption[];
  boss: boolean;
  /** Miniboss rewards are a choice between one rare food and one rare item. */
  miniboss?: boolean;
  chosen?: string;
}

export type VisionEffect =
  | { kind: 'hidePosition'; index: number }
  | { kind: 'hideLetters'; letters: string }
  | { kind: 'ambiguousLetters'; letters: string };

export interface CurseText {
  name: string;
  description: string;
  rules: string[];
}

export interface CurseDef {
  id: CurseId;
  name: string;
  description: string;
  rules: string[];
  /** Localized display text. Falls back to the English fields above. */
  text?: Partial<Record<LanguageCode, CurseText>>;
  /** Optional stack-specific localized text, used by Bilingualism/Trilingualism. */
  textByStacks?: Partial<Record<LanguageCode, Partial<Record<1 | 2, CurseText>>>>;
  art: string;
  tags: CurseTag[];
  maxStacks: number;
  weight?: number;
  startingEligible?: boolean;
  minLevel?: number;
  maxLevel?: number;
  vision?: VisionEffect[];
  timer?: boolean;
  damagePerGreen?: number;
  /** Extra damage per revealed letter in the player's first guess, per stack. */
  damagePerFirstReveal?: number;
  damageMultiplier?: number;
  /** Starts the damage multiplier this many guesses earlier on the first stack. */
  damageRampEarly?: number;
  /** Additional guesses earlier per stack after the first. Defaults to damageRampEarly. */
  damageRampEarlyPerStack?: number;
  shopItemDelta?: number;
  shopFoodDelta?: number;
  shopPriceAdd?: number;
  freeGuessDelta?: number;
  armorRefillMult?: number;
  /** Fraction of each hit that bypasses armor even when armor remains. */
  armorPierce?: number;
  /** Multiplies max armor when this curse is gained. */
  maxArmorMult?: number;
  healMult?: number;
  slotDelta?: number;
  maxHpMult?: number;
  goldMult?: number;
  noSell?: boolean;
  /** Character-only curses never appear in drafts. */
  noSpawn?: boolean;
  /** Never offered in the final boss curse drafts. */
  bossFinaleExcluded?: boolean;
  /** Item and food autoguesses fail this percentage of the time. */
  autoguessFailChance?: number;
  /** Item and food autocasts fail this percentage of the time. */
  autocastFailChance?: number;
  /** Food reveal effects fail this percentage of the time. */
  foodRevealFailChance?: number;
  /** After solving, start a second word in the same encounter. Bosses ignore it. */
  secondPuzzle?: boolean;
}

export interface CurseStack {
  id: CurseId;
  stacks: number;
  /** Stacks gained before floor 1. These do not add curse damage. */
  startingStacks?: number;
  /** Chosen foreign partner languages, in the order they were added. */
  partners?: LanguageCode[];
}

/** A mandatory partner-language pick waiting on the player. */
export interface PartnerPickState {
  curse: CurseId;
  options: LanguageCode[];
  /** What to do after the pick. */
  then: 'curse-draft' | 'begin-run' | 'none';
}

/** A preset runner with its own starting stats, gear and curses. */
export interface CharacterDef {
  id: CharacterId;
  name: string;
  tagline: string;
  description: string;
  maxHp: number;
  armor: number;
  /** Extra item slots beyond the normal starting amount. */
  bonusSlots?: number;
  /** Starting gold. Defaults to 12. */
  startingGold?: number;
  items: string[];
  curses: CurseId[];
  /** Foods applied at the start of the run, as if already eaten. */
  startingFoods?: string[];
  /** Letters the player must purge during setup, before the first round. */
  startingPurges?: number;
  /** Letters already purged before the first round. */
  startingPurged?: Letter[];
  /** Sprite family used by the battle rail and title portraits. */
  sprite: string;
  unlockHint?: string;
  /** Kept in the files but hidden from the selectable roster. */
  retired?: boolean;
}

export interface CurseState {
  options: CurseId[];
  starting: boolean;
  /** Boss-prep curse draft before the Floor Boss. */
  boss?: boolean;
  /** Return to an unresolved event after this extra draft. */
  returnToHappening?: boolean;
  chosen?: CurseId;
}

export interface Offer {
  id: string;
  kind: OfferKind;
  def: string;
  price: number;
  /** One random shop offer is marked down by half, whatever its kind. */
  sale?: boolean;
  originalPrice?: number;
}
export interface ShopState {
  offers: Offer[];
  rerollCost: number;
  rerolls: number;
  /** Purchases made in this shop, used by first-purchase effects. */
  purchases: number;
  /** Unique node index for this shop visit, used by per-shop counters. */
  visit: number;
  /** Food offers on the current shelf. */
  foodOffers: number;
  /** Foods bought from the current shelf. */
  foodsBought: number;
  /** Foods eaten during this shop visit, kept across rerolls. */
  foodsEaten?: number;
}

export interface HappeningOutcomeView {
  chancePct: number;
  text: string;
}
export interface HappeningOptionView {
  id: string;
  label: string;
  description: string;
  costGold?: number;
  fallbackPct?: number;
  chancePct?: number;
  /** Spell the merchant requires before this trade can be taken. */
  requiresSpell?: SpellId;
  /** Trade consumes one random spell from the player's list. */
  requiresAnySpell?: boolean;
  /** True when the required spell is not in the player's spell list. */
  locked?: boolean;
  outcomes: HappeningOutcomeView[];
}
export interface HappeningState {
  id: HappeningId;
  options: HappeningOptionView[];
  /** Dynamic letter choices for Know the Letter / Purge the Letter. */
  letters?: Letter[];
  /** Pre-rolled previews for events such as The Bargain. */
  previewItem?: ItemId;
  previewFood?: string;
  previewCurse?: CurseId;
  resolved?: { option: string; success: boolean; text: string };
}

export type Effect =
  | { type: 'damage'; amount: number; ignoreArmor?: boolean }
  | { type: 'damageLevel' }
  | { type: 'heal'; amount: number }
  | { type: 'healPercent'; percent: number }
  | { type: 'healMissingPercent'; percent: number }
  | { type: 'healDiceGold'; min: number; max: number }
  | { type: 'healOverflowMaxHp'; amount: number }
  | { type: 'setHpToMax' }
  | { type: 'maxHp'; delta: number }
  | { type: 'maxHpMultiply'; factor: number }
  | { type: 'hpMultiply'; factor: number }
  | { type: 'armor'; delta: number }
  | { type: 'refillArmor' }
  | { type: 'maxArmor'; delta: number; chancePct?: number }
  | { type: 'muffinArmor' }
  | { type: 'revive'; hp: number }
  | { type: 'gold'; amount: number }
  | { type: 'proc'; text: string }
  | { type: 'solveGold'; amount: number }
  | { type: 'addTime'; ms: number }
  | { type: 'timeBonus'; ms: number }
  | { type: 'freezeTime'; ms: number }
  | { type: 'freezeUntilGuess' }
  | { type: 'freeGuesses'; count: number }
  | { type: 'freeGuessBonus'; delta: number }
  | { type: 'makeGuessFree'; chancePct?: number }
  | { type: 'immunity'; guesses: number }
  | { type: 'timedImmunity'; ms: number }
  | { type: 'revealYellow' }
  | { type: 'revealLetter'; letter: Letter }
  | { type: 'revealPermanentRandom' }
  | { type: 'revealRandom'; count: number }
  | { type: 'revealAbsent'; count: number }
  | { type: 'pendingAbsent'; count: number; rounds?: number }
  | { type: 'purgeLetter'; letter: Letter }
  | { type: 'purgeRandomLetter' }
  | { type: 'clearBlacklist' }
  | { type: 'randomChoice'; options: Effect[][] }
  | { type: 'giveSpell'; spell: SpellId | 'random'; chancePct?: number }
  | { type: 'removeSpell'; spell: SpellId }
  | { type: 'removeRandomSpell' }
  | { type: 'castSpell'; spell: SpellId | 'random'; chancePct?: number }
  | { type: 'randomGuesses'; count: number; chancePct?: number; excludeLetters?: string }
  | { type: 'curseblade' }
  | { type: 'queueRandomGuesses'; count: number }
  | { type: 'permanentRandomGuesses'; count: number }
  | { type: 'permanentRoundStartSpell'; spell: SpellId }
  | { type: 'permanentRoundStartWord'; word: string }
  | { type: 'queueNextRoundWord'; word: string }
  | { type: 'queueNextRoundReveal'; letters: Letter[]; rounds?: number }
  | { type: 'disableVisionThisRound' }
  | { type: 'weakenVisionCurses' }
  | { type: 'friendGuesses'; count: number }
  | { type: 'autoGuess'; word: string }
  | { type: 'eatBurst'; count: number }
  | { type: 'grow'; stat: string; by: number }
  | { type: 'setItemData'; stat: string; value: number }
  | { type: 'consumeSelf' }
  | { type: 'addItem'; item: ItemId }
  | { type: 'addRandomItem' }
  | { type: 'addRandomRelic' }
  | { type: 'addRandomCurse' }
  | { type: 'openShop' }
  | { type: 'shopWildcardSlots'; count: number }
  | { type: 'parrotSuggest'; flavor?: 'stupid-cracker'; source?: 'necronomicon' }
  | { type: 'parrotSay'; text: string }
  | { type: 'startBattle' }
  | { type: 'addPreviewItem' }
  | { type: 'addPreviewFood' }
  | { type: 'addPreviewCurse' }
  | { type: 'eat'; food: string }
  | { type: 'eatRandom' }
  | { type: 'slots'; delta: number }
  | { type: 'resetSlotsToStart' }
  | { type: 'resetArmorToStart' }
  | { type: 'pendingPurge'; count: number }
  | { type: 'addCurse'; curse: CurseId }
  | { type: 'removeRandomCurse'; chancePct?: number }
  | { type: 'rerollShop' }
  | { type: 'giveMissingSpells'; chancePct?: number }
  | { type: 'queueLastAnswer' }
  | { type: 'damageCapNextRound'; amount: number }
  | { type: 'unarmoredHalfCharges'; count: number }
  | { type: 'visionCounts'; rounds: number }
  | { type: 'armSpellDouble' }
  | { type: 'armSaleDouble' }
  | { type: 'awaitCurseRemoval' }
  | { type: 'bossData'; key: string; value: number }
  | { type: 'message'; text: string };

export interface Ctx {
  readonly state: RunState;
}
export interface ItemCtx extends Ctx {
  readonly self: ItemInstance;
  /** Spell count before any onRoundStart item fired. */
  readonly roundStartSpells?: number;
}

export interface HookPayloads {
  onRoundStart: { boss?: BossId; timerMs: number | null; roundNumber: number; baseDamage: number };
  onGuessScored: {
    guess: ScoredGuess;
    previous?: ScoredGuess;
    elapsedMs: number;
    remainingMs: number | null;
    paidIndex: number;
  };
  onSolve: {
    guesses: number;
    elapsedMs: number;
    remainingMs: number | null;
    damageTaken: number;
    ruledOut: number;
    boss?: BossId;
  };
  onRoundEnd: { outcome: RoundOutcome; boss?: BossId; damageTaken: number };
  onSpellCast: { spell: SpellId; auto?: boolean; sourceItem?: ItemId };
  onEat: { food: string };
  onHeal: { amount: number; hp: number };
  onOverheal: { amount: number; hp: number };
  onTimerTick: { remainingMs: number | null; elapsedMs: number; dtMs: number };
  onPurchase: { offer: Offer };
  onSell: { item: ItemView };
  onDamageTaken: {
    incoming: number;
    dealt: number;
    /** Damage soaked by armor points. */
    armorUsed: number;
    /** Damage stopped by armor or immunity. */
    blocked: number;
    source: Source;
  };
  onDeath: { source: string };
  onGoldSpent: { amount: number; total: number };
  onMaxHpChanged: { delta: number; maxHp: number };
  onReveal: { letter: Letter; status: 'present' | 'absent' };
  onPuzzleSolved: { index: number; total: number; elapsedMs: number };
  onCurseGained: { curse: CurseId; stacks: number };
  onHappening: { happening: HappeningId };
  onShopOpen: { offers: Offer[] };
  onInn: Record<string, never>;
}
export type Reactors<C extends Ctx> = Partial<{
  [H in HookName]: (ctx: C, payload: HookPayloads[H]) => Effect[];
}>;

export interface ItemDef {
  id: ItemId;
  name: string;
  description: string;
  /** Optional live text for items that track state, such as growing rewards. */
  dynamicDescription?: (data: Record<string, number>) => string;
  price: number;
  kind: ItemKind;
  /** Gameplay families. Multiple tags are allowed and all are player-facing. */
  tags?: ItemTag[];
  /** Rare items are very rare finds. They consume an item slot like any other item. */
  rarity?: 'common' | 'uncommon' | 'rare';
  /** Shop banner override; rarity still controls drop rolls. */
  shopRarity?: 'common' | 'uncommon' | 'rare';
  /** Multiplies how often this item is chosen inside its rarity tier. */
  appearanceWeight?: number;
  /** Only one copy can be offered while the player already owns it. */
  unique?: boolean;
  /** Allows guesses that are not in the dictionary. */
  allowInvalidGuesses?: boolean;
  slots?: number;
  /** Chance to double any gold this item's owner gains. */
  goldDoubleChance?: number;
  /** Extra gold added to every positive gold gain. */
  goldGainBonus?: number;
  /** Max armor granted only while this item is equipped. */
  equipMaxArmor?: number;
  initial?: Record<string, number>;
  on?: Reactors<ItemCtx>;
  onAcquire?: (ctx: ItemCtx) => Effect[];
  onUse?: (ctx: ItemCtx) => Effect[];
  /** Button label for usable items. Defaults to USE. */
  useLabel?: string;
  /** Number of times a consumable can be used before it is consumed. Defaults to 1. */
  uses?: number;
  /** Activated abilities only work during a fight. */
  useOnlyInRound?: boolean;
  modifyDamage?: (ctx: ItemCtx, amount: number) => number;
  /** Positive values start the damage multiplier earlier; negative values delay it. */
  damageRampEarly?: number;
  /** Multiplies hits that armor does not soak at all (for example, 0.5). */
  unarmoredHitMultiplier?: number;
  sellValue?: (ctx: ItemCtx) => number;
  /** Gold taken off the first purchase in each shop. */
  shopDiscount?: number;
  /** Food effects are applied twice, but on-eat hooks still fire once. */
  doubleFood?: boolean;
  /** Hidden from shops/rewards until a clock curse exists. */
  requiresClock?: boolean;
  /** Hidden from shops/rewards until this many vision curses exist. */
  requiresVisionCurse?: number;
  /** Shows the count-up timer while equipped. */
  timerInterest?: boolean;
  /** Never appears in shops, rewards, or random item pools. Starting kits may still add it. */
  noSpawn?: boolean;
}

export interface SpellDef {
  id: SpellId;
  name: string;
  description: string;
  price: number;
  usable: 'round' | 'any';
  cast: (ctx: Ctx) => Effect[];
}

export interface BossDef {
  id: BossId;
  name: string;
  description: string;
  acts: number[];
  timerMs: number | null;
  gauntlet?: { puzzles: number; timerMs: number };
  /** Curses drafted before the fight begins. */
  prepCurses?: number;
  /** Added to the normal encounter base damage. */
  damageBonus?: number;
  timerFromCurse?: boolean;
  noGuessDamage?: boolean;
  /** Fixed damage for a boss round. Omit to use the act-based default. */
  damage?: number;
  /** Per-guess damage override. Omit to use the round's base damage. */
  damageFor?: (state: RunState, round: RoundState) => number;
  /** Optional override for the damage chip on the boss intro screen. */
  damageLabel?: string;
  /** Plain-language mechanics shown on the boss intro screen. */
  rules: string[];
  answerPool?: 'normal' | 'hard';
  initialState?: Record<string, number>;
  present?: (ctx: Ctx, guess: ScoredGuess) => PresentedGuess;
  on?: Reactors<Ctx>;
}

export interface FoodDef {
  id: string;
  name: string;
  description: string;
  price: number;
  rarity?: 'common' | 'uncommon' | 'rare';
  /** Shop banner override; rarity still controls drop rolls. */
  shopRarity?: 'common' | 'uncommon' | 'rare';
  /** Multiplies how often this food is chosen inside its rarity tier. */
  appearanceWeight?: number;
  /** Once eaten, this food never appears again this run. */
  unique?: boolean;
  requiresClock?: boolean;
  /** Hidden from shops/rewards until this many vision curses exist. */
  requiresVisionCurse?: number;
  effects: Effect[];
}

export interface HappeningOutcomeDef {
  chancePct: number;
  text: string;
  effects: Effect[];
}
export type StoryKind = 'intro' | 'personal' | 'vignette' | 'pair';
export interface StoryEventMeta {
  kind: StoryKind;
  /** The character whose story this belongs to. For vignettes this is the NPC. */
  character: CharacterId;
  /** Ascension chapter number for personal events. */
  chapter?: number;
  /** The pair for a pair scene, in alphabetical id order. */
  pair?: [CharacterId, CharacterId];
  /** The NPC shown on the right side of a story card. */
  speaker?: CharacterId;
  /** A second character shown on the left when the player is not in `pair`. */
  partner?: CharacterId;
}
export interface HappeningOptionDef {
  id: string;
  label: string;
  description: string;
  costGold?: number;
  /** If the player cannot pay costGold, take this fraction of their gold instead. */
  fallbackPct?: number;
  /** This trade consumes one copy of the named spell. */
  requiresSpell?: SpellId;
  outcomes: HappeningOutcomeDef[];
}
export interface HappeningDef {
  id: HappeningId;
  name: string;
  description: string;
  requiresCurseCount?: number;
  /** Hidden from the event pool until a clock curse exists. */
  requiresClock?: boolean;
  weight?: number;
  options: HappeningOptionDef[];
  /** Scripted story event metadata. Story events never enter the random pool. */
  story?: StoryEventMeta;
}
export interface StorySeed {
  /** Personal story ids already seen for this character. */
  seenPersonal?: string[];
  /** Encounter ids already seen across the account, used for discovery weighting. */
  seenEncounters?: string[];
  /** The last encounter shown, so the next run can avoid an immediate repeat. */
  lastEncounter?: string;
  /** Floor 0 intro happening, chosen by the host. */
  intro?: HappeningId;
}

export interface Content {
  language: LanguageCode;
  items: ItemDef[];
  spells: SpellDef[];
  bosses: BossDef[];
  curses: CurseDef[];
  foods: FoodDef[];
  happenings: HappeningDef[];
  characters: CharacterDef[];
  answers: readonly string[];
  valid: ReadonlySet<string>;
  hardAnswers: readonly string[];
  /** Five-letter words that are unusually hard for non-native speakers. */
  nonnative: readonly string[];
  /** Answer-only exclusions used by Simple Words mode. Guesses still accept them. */
  simpleExcluded: ReadonlySet<string>;
  /** Six-letter answer pool for Hexile and 6-mode. */
  answers6: readonly string[];
  valid6: ReadonlySet<string>;
  hardAnswers6: readonly string[];
  nonnative6: readonly string[];
  simpleExcluded6: ReadonlySet<string>;
  /** Every language that can be a run language or a Bilingualism partner. */
  readonly languages: readonly LanguageCode[];
  /** Answer pool contributed when this language is a foreign partner. */
  partnerAnswers: Record<LanguageCode, readonly string[]>;
  /** Accepted guesses for each partner language's full dictionary. */
  partnerValid: Record<LanguageCode, ReadonlySet<string>>;
  partnerAnswers6: Record<LanguageCode, readonly string[]>;
  partnerValid6: Record<LanguageCode, ReadonlySet<string>>;
  friendWords: readonly string[];
  /** Curated one-, two- or three-word catchphrases the Phone a Friend guy can deliver. */
  friendPhrases: readonly (readonly string[])[];
}

export interface RunState {
  version: number;
  language: LanguageCode;
  seed: string;
  rng: number;
  nextId: number;
  character: CharacterId;
  ascension: number;
  /** Answer pools skip the Simple Words exclusion list. Guesses still accept them. */
  simpleWords: boolean;
  /** Simple Words was enabled without telling the player, for their first run. */
  simpleWordsSecret?: boolean;
  /** 6-mode: every puzzle uses the six-letter packs. */
  sixMode?: boolean;
  /** True once the player has successfully used the Curseblade this run or before. */
  cursebladePlayed?: boolean;
  nodes: RunNode[];
  nodeIndex: number;
  level: number;
  act: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  gold: number;
  /** Cumulative gold spent, used for secret encounter damage scaling. */
  goldSpent: number;
  slots: number;
  bonusTimeMs: number;
  bonusBaseDamage: number;
  bonusSolveGold: number;
  /** Permanent change to free guesses per round from foods such as Sundial. */
  freeGuessBonus: number;
  items: ItemInstance[];
  spells: SpellInstance[];
  blacklist: string[];
  /** Foods already eaten this run, used by unique foods. */
  eatenFoods: string[];
  /** First guess of every round this run, used to seed The List when taken. */
  firstGuesses: string[];
  purged: Letter[];
  usedAnswers: string[];
  lastAnswer?: string;
  /** Knafeh: guess this word for free at the start of the next round. */
  nextRoundGuess?: string;
  /** Old McDonald's: a free guess queued for the next round only. */
  nextRoundWord?: string;
  /** Fortune Cookie: autoguesses queued for the next round. */
  nextRoundRandomGuesses: number;
  /** Oracle's Banquet: autoguesses at the start of every round. */
  permanentRandomGuesses: number;
  /** Moon Cake: spells autocast at the start of every round. */
  permanentRoundStartSpells: SpellId[];
  /** Old McDonald's: a word guessed for free at the start of every round. */
  permanentRoundStartWord?: string;
  /** Corn: letters revealed once at the start of the next round. */
  nextRoundReveals: Letter[];
  /** Food reveals that repeat for several upcoming encounters. */
  timedReveals?: Array<{ letters: Letter[]; rounds: number }>;
  /** King Mushroom: cap the next round's wrong-guess damage. */
  nextRoundDamageCap?: number;
  /** Pain au Chocolat: halve this many hits that armor does not soak. */
  unarmoredHalfCharges: number;
  /** Midnight Snack: show correct/misplaced counts for this many rounds. */
  visionCountsRounds?: number;
  /** Golden Carrot: vision curse effect chances are reduced for the rest of the run. */
  visionCurseChanceReduced?: boolean;
  /** Spell Pepper: the next player-cast spell resolves twice. */
  nextSpellDouble?: boolean;
  /** Chilaquiles: the number of upcoming sold items that pay double. */
  nextSaleDoubles?: number;
  /** Potluck: the level whose first food has already been doubled. */
  potluckLevel?: number;
  pendingPurge: number;
  /** Absent letters queued to reveal at the start of the next round. */
  pendingAbsent: number;
  /** Absent letters queued for the round after the next one. */
  pendingAbsentLater: number;
  /** Letter reveals queued outside a round, applied when the next round starts. */
  pendingReveals: Letter[];
  /** Letters that are re-revealed for every round for the rest of the run. */
  permanentReveals: Letter[];
  curses: CurseStack[];
  /** A mandatory Bilingualism/Trilingualism partner pick waiting on the player. */
  partnerPick?: PartnerPickState;
  /** One-shot notes surfaced when an older save is resumed. */
  resumeNotes?: string[];
  /** Curse ids that have appeared in a draft, whether taken or not. */
  seenCurses: CurseId[];
  pendingStartingCurses: number;
  /** Curses still to draft before the Floor Boss fight. */
  bossCursesLeft: number;
  /** Lore items selected at the Peddler's Table this run. */
  loreBrought?: Partial<Record<ItemId, boolean>>;
  /** Lore items counted when the Mysterious Room was entered this run. */
  mysteriousBrought?: ItemId[];
  /** True once this run has counted its Mysterious Room visit. */
  mysteriousCounted?: boolean;
  /** Scripted story progress for this run. */
  story?: {
    enabled: boolean;
    /** Personal and encounter story ids seen in this run. */
    seen: string[];
    /** Floor 0 intro happening id, when one is queued. */
    intro?: HappeningId;
    /** True once an encounter has been injected this run. */
    metThisRun?: boolean;
    /** The last encounter shown, used to avoid an immediate repeat. */
    lastEncounter?: string;
  };
  pendingCurseRemoval: number;
  phase: PhaseKind;
  bossIntro?: { boss: BossId };
  curse?: CurseState;
  round?: RoundState;
  summary?: SummaryState;
  reward?: RewardState;
  shop?: ShopState;
  /** Permanent extra wildcard offers in future shops from Shop Upgrade. */
  shopWildcardBonus: number;
  happening?: HappeningState;
  /** Muffin Tin: number of tins eaten this shop visit, one armor per food per tin. */
  muffinStacks?: number;
  /** Muffin Tin: the shop visit its food-per-armor effect belongs to. */
  muffinShopVisit?: number;
  /** Muffin Tin tins eaten outside a shop, armed for the next shop visited. */
  pendingMuffinStacks?: number;
  over?: { result: 'victory' | 'defeat'; answer?: string; answers?: string[] };
  stats: RunStats;
}

export interface ItemView {
  instance: InstanceId;
  id: ItemId;
  data: Record<string, number>;
  kind: ItemKind;
  tags: ItemTag[];
  slots: number;
  equipped: boolean;
  sellValue: number;
}
export interface SpellView {
  instance: InstanceId;
  id: SpellId;
}

export interface DamageLine {
  label: string;
  amount: number;
  kind: 'add' | 'mult';
}

export interface BoardView {
  /** Number of letters in the current puzzle. */
  wordLength: number;
  guesses: PresentedGuess[];
  freeGuessesLeft: number;
  nextGuessDamage: number;
  rawNextGuessDamage: number;
  /** Damage before the guess multiplier is applied. */
  nextGuessBase: number;
  /** Multiplier for the next wrong guess; 1 during the first five guesses. */
  nextGuessMultiplier: number;
  /** Named modifiers behind the next wrong guess, for the HUD tooltip. */
  damageBreakdown: DamageLine[];
  /** Extra early ramp steps from curses such as Short Fuse. */
  damageRampEarly: number;
  remainingMs: number | null;
  timerStartMs: number | null;
  elapsedMs: number;
  timerMode: 'hidden' | 'countup' | 'countdown';
  timerFrozen: boolean;
  keyboard: Partial<Record<Letter, KeyboardStatus>>;
  bossState: Record<string, number>;
  gauntletIndex: number;
  gauntletTotal: number;
  noGuessDamage: boolean;
  hints: Partial<Record<Letter, 'present' | 'absent'>>;
  ruledOut: number;
  /** True while a timed immunity item is protecting the opening seconds. */
  shielded: boolean;
  shieldMsLeft: number;
  /** Remaining time on the Immunity spell's post-hit guess shield. */
  guessImmuneMsLeft: number;
}

export type PhaseView =
  | { kind: 'purge' }
  | { kind: 'partner' }
  | { kind: 'round'; boss?: BossId; board: BoardView }
  | {
      kind: 'summary';
      outcome: RoundOutcome;
      answer: string;
      answers?: string[];
      guesses: number;
      elapsedMs: number;
      boss?: BossId;
      rewardPending: boolean;
      gold: number;
    }
  | {
      kind: 'reward';
      options: RewardOption[];
      boss: boolean;
      miniboss?: boolean;
      chosen?: string;
    }
  | { kind: 'bossIntro'; boss: BossId }
  | {
      kind: 'curse';
      options: CurseId[];
      starting: boolean;
      boss?: boolean;
      remaining?: number;
      total?: number;
    }
  | { kind: 'shopChoice' }
  | { kind: 'shop'; offers: Offer[]; rerollCost: number; purchases: number }
  | {
      kind: 'happening';
      happening: HappeningId;
      options: HappeningOptionView[];
      previewItem?: ItemId;
      previewFood?: string;
      previewCurse?: CurseId;
      resolved?: { option: string; success: boolean; text: string };
    }
  | { kind: 'mysteriousRoom'; brought: ItemId[] }
  | {
      kind: 'over';
      result: 'victory' | 'defeat';
      answer?: string;
      answers?: string[];
      equippedItems?: string[];
      stats: RunStats;
    };

export interface RunView {
  phase: PhaseView;
  language: LanguageCode;
  /** Current puzzle length (5, or 6 while Hexile/6-mode is active). */
  wordLength: number;
  /** Run-language answers plus any Bilingualism partner answer pools. */
  answerPool: readonly string[];
  nodes: RunNode[];
  nodeIndex: number;
  level: number;
  act: number;
  ascension: number;
  character: CharacterId;
  simpleWords: boolean;
  simpleWordsSecret?: boolean;
  journal: JournalRowView[];
  curses: Array<{
    id: CurseId;
    name: string;
    description: string;
    stacks: number;
    rules: string[];
    tags: CurseTag[];
    partners: LanguageCode[];
  }>;
  partnerPick?: {
    curse: CurseId;
    options: LanguageCode[];
    title: 'second' | 'third';
  };
  pendingCurseRemoval: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  gold: number;
  slots: { used: number; total: number };
  items: ItemView[];
  spells: SpellView[];
  blacklist: string[];
  purged: Letter[];
  revealed: Array<{ letter: Letter; status: 'present' | 'absent' }>;
  collectedReveals: Letter[];
  pendingPurge: number;
  lastAnswer?: string;
  stats: RunStats;
}

export type Command =
  | { type: 'guess'; word: string }
  | { type: 'castSpell'; instance: InstanceId }
  | { type: 'useItem'; instance: InstanceId }
  | { type: 'purgeLetter'; letter: Letter }
  | { type: 'tick'; dtMs: number }
  | { type: 'buy'; offerId: string }
  | { type: 'reroll' }
  | { type: 'sell'; instance: InstanceId }
  | { type: 'equipItem'; instance: InstanceId }
  | { type: 'unequipItem'; instance: InstanceId }
  | { type: 'choose'; optionId: string }
  | { type: 'chooseReward'; optionId: string }
  | { type: 'chooseCurse'; curseId: CurseId }
  | { type: 'choosePartner'; language: LanguageCode }
  | { type: 'removeCurse'; curseId: CurseId }
  | { type: 'claimVictory' }
  | { type: 'continue' };

/**
 * Resources gained by an item proc. The UI uses these for the reward fly-to-HUD
 * effects instead of trying to parse the proc text.
 */
export type ProcChange =
  | { kind: 'gold'; amount: number }
  | { kind: 'hp'; amount: number }
  | { kind: 'maxHp'; amount: number }
  | { kind: 'armor'; amount: number }
  | { kind: 'maxArmor'; amount: number }
  | { kind: 'spell'; id: SpellId; count: number };

export type GameEvent =
  | { type: 'runStarted'; seed: string; ascension: number; nodes: RunNode[] }
  | { type: 'nodeEntered'; index: number; kind: NodeKind; act: number; level: number }
  | { type: 'bossIntro'; boss: BossId }
  | { type: 'curseOffered'; options: CurseId[]; starting: boolean }
  | { type: 'curseChosen'; curse: CurseId; stacks: number; name: string }
  | {
      type: 'partnerPickRequested';
      curse: CurseId;
      options: LanguageCode[];
      title: 'second' | 'third';
    }
  | {
      type: 'partnerChosen';
      curse: CurseId;
      language: LanguageCode;
      partners: LanguageCode[];
    }
  | {
      type: 'curseRemoved';
      curse: CurseId;
      stacks: number;
      name?: string;
      partners?: LanguageCode[];
    }
  | {
      type: 'roundStarted';
      boss?: BossId;
      timerMs: number | null;
      freeGuesses: number;
      roundNumber: number;
      baseDamage: number;
      gauntletTotal: number;
    }
  | {
      type: 'roundEnded';
      outcome: RoundOutcome;
      answer: string;
      answers?: string[];
      guesses: number;
      elapsedMs: number;
    }
  | { type: 'guessRejected'; word: string; reason: RejectReason }
  | {
      type: 'guessScored';
      by: 'player' | 'friend';
      index: number;
      guess: PresentedGuess;
      free: boolean;
      /** Set when an item or spell made the guess free with a make-guess-free effect. */
      freeSource?: Source;
      /** True when this was the round's first player guess. */
      firstPlayerGuess?: boolean;
      /** True when Time Freeze made the guess free and unobscured. */
      unobscured?: boolean;
      word: string;
      solved: boolean;
    }
  | { type: 'guessMadeFree'; index: number; source: Source }
  | { type: 'friendSaid'; text: string }
  | { type: 'blacklistChanged'; list: string[]; added?: string }
  | { type: 'keyboardHint'; letter: Letter; status: 'present' | 'absent' }
  | { type: 'letterPurged'; letter: Letter }
  | { type: 'freeGuessesChanged'; remaining: number; source: Source }
  | {
      type: 'damageTaken';
      incoming: number;
      armorUsed: number;
      blocked: number;
      dealt: number;
      hp: number;
      source: Source;
    }
  | { type: 'healed'; amount: number; hp: number; source: Source }
  | { type: 'maxHpChanged'; maxHp: number; hp: number; source: Source }
  | { type: 'armorChanged'; armor: number; max: number }
  | { type: 'immunityChanged'; guessesLeft: number }
  | { type: 'revived'; hp: number; source: Source }
  | { type: 'timerChanged'; remainingMs: number | null; frozen: boolean; source: Source }
  | { type: 'timeExpired' }
  | { type: 'goldChanged'; delta: number; total: number; source: Source }
  | { type: 'itemAcquired'; item: ItemView }
  | { type: 'itemRemoved'; instance: InstanceId; reason: 'sold' | 'consumed' | 'replaced' }
  | {
      type: 'itemProc';
      item: ItemId;
      instance: InstanceId;
      hook: HookName | 'onUse';
      text: string;
      changes?: ProcChange[];
    }
  | { type: 'itemGrew'; instance: InstanceId; stat: string; value: number }
  | { type: 'itemEquipped'; instance: InstanceId; equipped: boolean }
  | { type: 'itemDataChanged'; instance: InstanceId; stat: string; value: number }
  | { type: 'slotsChanged'; slots: number }
  | { type: 'spellGained'; spell: SpellView }
  | { type: 'spellCast'; spell: SpellView; auto?: boolean }
  | { type: 'spellRejected'; instance: InstanceId; reason: string }
  | { type: 'shopOpened'; offers: Offer[]; rerollCost: number }
  | { type: 'shopRerolled'; offers: Offer[]; rerollCost: number }
  | { type: 'offerBought'; offerId: string; kind: OfferKind; def: string; price: number }
  | { type: 'shopRejected'; offerId: string; reason: string }
  | { type: 'happeningOffered'; happening: HappeningId; options: HappeningOptionView[] }
  | {
      type: 'happeningResolved';
      happening: HappeningId;
      option: string;
      success: boolean;
      text: string;
    }
  | { type: 'rewardOffered'; options: RewardOption[]; boss: boolean }
  | { type: 'rewardChosen'; option: string; kind: string; label: string }
  | { type: 'bossStateChanged'; boss: BossId; state: Record<string, number> }
  | { type: 'puzzleSolved'; index: number; total: number; answer: string; elapsedMs: number }
  | { type: 'gauntletAdvanced'; index: number; total: number; timerMs: number | null }
  | { type: 'foodEaten'; food: string; name: string }
  | { type: 'parrotSuggestion'; word: string; flavor?: 'stupid-cracker'; source?: 'necronomicon' }
  | { type: 'parrotSays'; text: string }
  | { type: 'cursebladeFirstPlayed' }
  | { type: 'blacklistUnpurged'; letter: Letter }
  | { type: 'mysteriousRoomEntered'; brought: ItemId[] }
  | { type: 'attributeChanged'; stat: string; value: number }
  | { type: 'damageMultiplier'; multiplier: number }
  | { type: 'message'; text: string }
  | { type: 'runEnded'; result: 'victory' | 'defeat'; stats: RunStats };

export interface StepResult {
  state: RunState;
  events: GameEvent[];
}

export interface Core {
  newRun(opts: { seed: string; ascension?: number; character?: CharacterId; simpleWords?: boolean; simpleWordsSecret?: boolean; sixMode?: boolean; story?: StorySeed; bonusGold?: number; cursebladePlayed?: boolean }): StepResult;
  step(state: RunState, cmd: Command): StepResult;
  view(state: RunState): RunView;
  serialize(state: RunState): string;
  deserialize(json: string): RunState | null;
}

export const defineItem = (d: ItemDef): ItemDef => d;
export const defineSpell = (d: SpellDef): SpellDef => d;
export const defineBoss = (d: BossDef): BossDef => d;
export const defineCurse = (d: CurseDef): CurseDef => d;

/** Return a curse's display text for a language, falling back to English. */
export function localizedCurse(def: CurseDef, language: LanguageCode = 'en'): CurseText {
  return def.text?.[language] ?? {
    name: def.name,
    description: def.description,
    rules: def.rules,
  };
}

/** Return the display text for a specific stack count, if one is defined. */
export function localizedCurseAtStacks(
  def: CurseDef,
  stacks: number,
  language: LanguageCode = 'en',
): CurseText {
  if (stacks === 1 || stacks === 2) {
    const byStack = def.textByStacks?.[language]?.[stacks];
    if (byStack) return byStack;
  }
  return localizedCurse(def, language);
}
export const defineFood = (d: FoodDef): FoodDef => d;
export const defineHappening = (d: HappeningDef): HappeningDef => d;
export const defineCharacter = (d: CharacterDef): CharacterDef => d;
