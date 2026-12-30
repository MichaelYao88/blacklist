import { game, gameDe, gameEs, gameFr, gameIt, gameNl, gamePt, CoreHost, MAX_SPELLS } from '../game';
import { FLOOR_BOSS_LEVEL, MAX_LEVEL } from '../core/engine';
import type {
  BoardView,
  BossId,
  CharacterDef,
  Command,
  GameEvent,
  ItemView,
  LanguageCode,
  NodeKind,
  Offer,
  PhaseView,
  ProcChange,
  RunView,
  Source,
  SpellView,
} from '../game';
import {
  BOSS_BY_ID,
  CHARACTER_BY_ID,
  CHARACTERS,
  CURSE_BY_ID,
  FOOD_BY_ID,
  HAPPENING_BY_ID,
  ITEM_BY_ID,
  SPELL_BY_ID,
} from '../content';
import { LocalStore, MYSTERIOUS_ITEMS, consumeNextRunGold, generateSaveCode, importSaveProgress, dismissCharacterTip, dismissDamageTutorial, grantNextRunGold, hasSave, hasSeenIntroThisSession, markIntroSeenThisSession, markTutorialSeen, readMeta, readSavedLanguage, recordCursebladePlayed, recordFood, recordMysteriousBrought, recordPurchase, recordPurge, recordRun, recordSimpleWordsAsk, recordStart, recordStoryEncounter, recordStoryFinale, recordStoryPersonal, setLanguage, setSelectedAscension, setSimpleWords, setSixMode, storySeedFor, unlockCharacter, unlockSixMode } from './store';
import { STORY_CHARACTERS } from '../content/story';
import { PAIR_EVENTS, VIGNETTE_EVENTS } from '../content/encounters';
import {
  trackBossReached,
  trackEventChoice,
  trackGameLoaded,
  trackRunAbandoned,
  trackRunEnded,
  trackRunResumed,
  trackRunStarted,
} from './analytics';
import { escapeHtml, formatTime, parrotLine, parrotStupidLine, reasonText, roman } from './format';
import {
  SUPPORTED_LANGUAGES,
  asLanguageCode,
  localizedCurse,
  localizedCurseAtStacks,
} from '../core/types';
import { ARMOR_TIP, PURGED_TIP, glossaryText } from './glossary';
import { normalizeLetters, summarizeWordList, wordListSentence } from '../core/wordcount';
import { groupProcChanges, type ProcFlyGroup } from './procRewards';
import {
  bossColor,
  bossSigil,
  enemyArt,
  enemySprite,
  foodIcon,
  itemIcon,
  spellIcon,
} from './icons';
import runnerWalk from '../assets/sprites/runner-walk.png';
import runnerAttack from '../assets/sprites/runner-attack.png';
import runnerPortrait from '../assets/sprites/runner-portrait.png';
import orcWalk from '../assets/sprites/orc-walk.png';
import orcAttack from '../assets/sprites/orc-attack.png';
import orcDeath from '../assets/sprites/orc-death.png';
import ashRevenantStill from '../assets/sprites/enemies/ash-revenant.png';
import lastWordStill from '../assets/sprites/enemies/last-word.png';
import floorBossStill from '../assets/sprites/enemies/floor-boss.png';
import runnerDeath from '../assets/sprites/runner-death.png';
import mazeWalk from '../assets/sprites/maze-walk.png';
import mazeAttack from '../assets/sprites/maze-attack.png';
import mazeDeath from '../assets/sprites/maze-death.png';
import mazePortrait from '../assets/sprites/maze-portrait.png';
import necroWalk from '../assets/sprites/necro-walk.png';
import necroAttack from '../assets/sprites/necro-attack.png';
import necroDeath from '../assets/sprites/necro-death.png';
import necroPortrait from '../assets/sprites/necro-portrait.png';
import farmerWalk from '../assets/sprites/farmer-walk.png';
import farmerAttack from '../assets/sprites/farmer-attack.png';
import farmerDeath from '../assets/sprites/farmer-death.png';
import farmerPortrait from '../assets/sprites/farmer-portrait.png';
import kitsuneWalk from '../assets/sprites/kitsune-walk.png';
import kitsuneAttack from '../assets/sprites/kitsune-attack.png';
import kitsuneDeath from '../assets/sprites/kitsune-death.png';
import kitsunePortrait from '../assets/sprites/kitsune-portrait.png';
import tenguWalk from '../assets/sprites/tengu-walk.png';
import tenguAttack from '../assets/sprites/tengu-attack.png';
import tenguDeath from '../assets/sprites/tengu-death.png';
import tenguPortrait from '../assets/sprites/tengu-portrait.png';
import knightWalk from '../assets/sprites/knight-walk.png';
import knightAttack from '../assets/sprites/knight-attack.png';
import knightDeath from '../assets/sprites/knight-death.png';
import knightPortrait from '../assets/sprites/knight-portrait.png';
import phoenixWalk from '../assets/sprites/phoenix-walk.png';
import phoenixAttack from '../assets/sprites/phoenix-attack.png';
import phoenixDeath from '../assets/sprites/phoenix-death.png';
import phoenixPortrait from '../assets/sprites/phoenix-portrait.png';
import tracerWalk from '../assets/sprites/tracer-walk.png';
import tracerAttack from '../assets/sprites/tracer-attack.png';
import tracerDeath from '../assets/sprites/tracer-death.png';
import tracerPortrait from '../assets/sprites/tracer-portrait.png';
import bilinguistWalk from '../assets/sprites/bilinguist-walk.png';
import bilinguistAttack from '../assets/sprites/bilinguist-attack.png';
import bilinguistDeath from '../assets/sprites/bilinguist-death.png';
import bilinguistPortrait from '../assets/sprites/bilinguist-portrait.png';
import shotcallerWalk from '../assets/sprites/shotcaller-walk.png';
import shotcallerAttack from '../assets/sprites/shotcaller-attack.png';
import shotcallerDeath from '../assets/sprites/shotcaller-death.png';
import shotcallerPortrait from '../assets/sprites/shotcaller-portrait.png';
import werewolfWalk from '../assets/sprites/werewolf-walk.png';
import werewolfAttack from '../assets/sprites/werewolf-attack.png';
import werewolfDeath from '../assets/sprites/werewolf-death.png';
import werewolfPortrait from '../assets/sprites/werewolf-portrait.png';
import { sfx } from './audio';
import { music } from './music';
import { dismissIntroSplash, startIntroSplash } from './introSplash';
import { applyEmbedFit, installEmbedFit } from './embedFit';
import { installWavedashFullscreenSync, maybeEnterWavedashFullscreen } from './wavedash';
import { ASCENSION_MAX, ascensionSummary } from '../core/ascension';
import { decodeSaveCode } from './saveCode';

interface CharacterSprite {
  walk: string;
  attack: string;
  death: string;
  portrait: string;
  walkFrames: number;
  walkSteps: number;
  attackFrames: number;
  attackSteps: number;
  deathFrames: number;
  deathSteps: number;
  aspect: number;
  width: number;
}

const CHARACTER_SPRITES: Record<string, CharacterSprite> = {
  runner: {
    walk: runnerWalk, attack: runnerAttack, death: runnerDeath, portrait: runnerPortrait,
    walkFrames: 8, walkSteps: 7, attackFrames: 6, attackSteps: 5,
    deathFrames: 4, deathSteps: 3, aspect: 1, width: 1.18,
  },
  maze: {
    walk: mazeWalk, attack: mazeAttack, death: mazeDeath, portrait: mazePortrait,
    walkFrames: 8, walkSteps: 7, attackFrames: 5, attackSteps: 4,
    deathFrames: 4, deathSteps: 3, aspect: 4 / 3, width: 1.8,
  },
  necromancer: {
    walk: necroWalk, attack: necroAttack, death: necroDeath, portrait: necroPortrait,
    walkFrames: 8, walkSteps: 7, attackFrames: 8, attackSteps: 7,
    deathFrames: 8, deathSteps: 7, aspect: 1, width: 0.96,
  },
  farmer: {
    walk: farmerWalk, attack: farmerAttack, death: farmerDeath, portrait: farmerPortrait,
    walkFrames: 6, walkSteps: 5, attackFrames: 6, attackSteps: 5,
    deathFrames: 4, deathSteps: 3, aspect: 1, width: 0.9,
  },
  kitsune: {
    walk: kitsuneWalk, attack: kitsuneAttack, death: kitsuneDeath, portrait: kitsunePortrait,
    walkFrames: 8, walkSteps: 7, attackFrames: 8, attackSteps: 7,
    deathFrames: 8, deathSteps: 7, aspect: 1, width: 0.94,
  },
  tengu: {
    walk: tenguWalk, attack: tenguAttack, death: tenguDeath, portrait: tenguPortrait,
    walkFrames: 8, walkSteps: 7, attackFrames: 6, attackSteps: 5,
    deathFrames: 6, deathSteps: 5, aspect: 1, width: 0.94,
  },
  knight: {
    walk: knightWalk, attack: knightAttack, death: knightDeath, portrait: knightPortrait,
    walkFrames: 10, walkSteps: 9, attackFrames: 4, attackSteps: 3,
    deathFrames: 10, deathSteps: 9, aspect: 1, width: 1,
  },
  phoenix: {
    walk: phoenixWalk, attack: phoenixAttack, death: phoenixDeath, portrait: phoenixPortrait,
    walkFrames: 8, walkSteps: 7, attackFrames: 8, attackSteps: 7,
    deathFrames: 5, deathSteps: 4, aspect: 1, width: 0.92,
  },
  tracer: {
    walk: tracerWalk, attack: tracerAttack, death: tracerDeath, portrait: tracerPortrait,
    walkFrames: 7, walkSteps: 6, attackFrames: 5, attackSteps: 4,
    deathFrames: 4, deathSteps: 3, aspect: 1, width: 1.45,
  },
  bilinguist: {
    walk: bilinguistWalk, attack: bilinguistAttack, death: bilinguistDeath, portrait: bilinguistPortrait,
    walkFrames: 12, walkSteps: 11, attackFrames: 6, attackSteps: 5,
    deathFrames: 3, deathSteps: 2, aspect: 1, width: 1.15,
  },
  shotcaller: {
    walk: shotcallerWalk, attack: shotcallerAttack, death: shotcallerDeath, portrait: shotcallerPortrait,
    walkFrames: 6, walkSteps: 5, attackFrames: 6, attackSteps: 5,
    deathFrames: 4, deathSteps: 3, aspect: 1, width: 0.9,
  },
  werewolf: {
    walk: werewolfWalk, attack: werewolfAttack, death: werewolfDeath, portrait: werewolfPortrait,
    walkFrames: 8, walkSteps: 7, attackFrames: 6, attackSteps: 5,
    deathFrames: 2, deathSteps: 1, aspect: 1, width: 0.98,
  },
};

const CHARACTER_PICKER_ORDER = [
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
] as const;

// These characters stay off the character select screen until every other
// character in the roster has been unlocked.
const HIDE_UNTIL_ROSTER_COMPLETE = new Set<string>(['gourmand', 'phoenix']);

function characterSprite(characterId: string | undefined): CharacterSprite {
  const def = characterId ? CHARACTER_BY_ID.get(characterId) : undefined;
  return CHARACTER_SPRITES[def?.sprite ?? 'runner'] ?? CHARACTER_SPRITES.runner;
}

function spriteStyle(sprite: CharacterSprite): string {
  return [
    `--walk:url('${sprite.walk}')`,
    `--attack:url('${sprite.attack}')`,
    `--death:url('${sprite.death}')`,
    `--walk-frames:${sprite.walkFrames}`,
    `--walk-steps:${sprite.walkSteps}`,
    `--attack-frames:${sprite.attackFrames}`,
    `--attack-steps:${sprite.attackSteps}`,
    `--death-frames:${sprite.deathFrames}`,
    `--death-steps:${sprite.deathSteps}`,
    `--sprite-aspect:${sprite.aspect}`,
    `--sprite-width:${sprite.width * 100}%`,
  ].join(';');
}

const PORTRAITS = import.meta.glob('../assets/portraits/*/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
type Expression = 'neutral' | 'angry' | 'determined' | 'smug' | 'hurt' | 'bloodied' | 'defeated';
const DEFAULT_PORTRAIT_EXPRESSION: Partial<Record<string, Expression>> = {
  purgamist: 'determined',
  tracer: 'determined',
  pathfinder: 'determined',
  gourmand: 'smug',
  werewolf: 'angry',
  phoenix: 'angry',
  'empty-armor': 'determined',
};
function portraitUrl(
  characterId: string,
  expression: Expression = DEFAULT_PORTRAIT_EXPRESSION[characterId] ?? 'neutral',
): string | undefined {
  return PORTRAITS[`../assets/portraits/${characterId}/${expression}.webp`]
    ?? PORTRAITS[`../assets/portraits/${characterId}/neutral.webp`];
}
const parrotLeftPortrait = PORTRAITS['../assets/portraits/evil-parrot/neutral-facing-left.webp'];

const app = document.getElementById('app');
if (!app) throw new Error('Missing #app root');
document.documentElement.classList.add('ph-no-capture');

// Damage feedback lives outside the main render tree so unrelated re-renders
// (timer ticks, shake cleanup) cannot restart its animation mid-flight.
const fxRoot = document.createElement('div');
fxRoot.id = 'fx-root';
document.body.appendChild(fxRoot);

// Phone a Friend spams his chosen words behind the rest of the UI.
const phraseRoot = document.createElement('div');
phraseRoot.id = 'phrase-root';
document.body.appendChild(phraseRoot);

// Free-guess callout. It lives outside the render tree so timer ticks cannot
// restart the pop animation.
const freeGuessRoot = document.createElement('div');
freeGuessRoot.id = 'free-guess-root';
freeGuessRoot.setAttribute('aria-live', 'polite');
document.body.appendChild(freeGuessRoot);
let freeGuessTimer: number | undefined;

function showFreeGuessPopup(source: string): void {
  freeGuessRoot.innerHTML = `<div class="free-guess-pop">
    <span class="free-guess-kicker">FREE GUESS!</span>
    <span class="free-guess-source">(${escapeHtml(source)})</span>
  </div>`;
  if (freeGuessTimer) window.clearTimeout(freeGuessTimer);
  freeGuessTimer = window.setTimeout(() => {
    freeGuessRoot.innerHTML = '';
    freeGuessTimer = undefined;
  }, 3_400);
}

// Evil Parrot suggestions. Display-only and outside the render tree.
const parrotRoot = document.createElement('div');
parrotRoot.id = 'parrot-root';
parrotRoot.setAttribute('aria-live', 'polite');
document.body.appendChild(parrotRoot);
let parrotTimer: number | undefined;

function showParrotPopup(line: string, source?: 'necronomicon'): void {
  const book = source === 'necronomicon';
  parrotRoot.innerHTML = `<div class="parrot-pop ${book ? 'book-pop' : ''}">
    <span class="parrot-emoji" aria-hidden="true">${book ? '📕' : '🦜'}</span>
    <span class="parrot-kicker">${book ? 'NECRONOMICON' : 'EVIL PARROT'}</span>
    <span class="parrot-line${book ? ' book-word' : ''}">${escapeHtml(line)}</span>
    ${book ? '<span class="parrot-line book-cost">The book takes something from you...</span>' : ''}
  </div>`;
  if (parrotTimer) window.clearTimeout(parrotTimer);
  parrotTimer = window.setTimeout(() => {
    parrotRoot.innerHTML = '';
    parrotTimer = undefined;
  }, 5_000);
}

function showBlacklistPopup(letter: string): void {
  parrotRoot.innerHTML = `<div class="parrot-pop blacklist-pop">
    <span class="parrot-emoji" aria-hidden="true">🚫</span>
    <span class="parrot-kicker">THE BLACKLIST</span>
    <span class="parrot-line">The blacklist has unpurged ${escapeHtml(letter.toUpperCase())} for you.</span>
  </div>`;
  if (parrotTimer) window.clearTimeout(parrotTimer);
  parrotTimer = window.setTimeout(() => {
    parrotRoot.innerHTML = '';
    parrotTimer = undefined;
  }, 5_000);
}

// The countdown lives outside the render tree so the per-second update only
// swaps the number instead of rebuilding (and restarting) the whole overlay.
const countdownRoot = document.createElement('div');
countdownRoot.id = 'countdown-root';
countdownRoot.setAttribute('aria-live', 'assertive');
document.body.appendChild(countdownRoot);
let countdownShown = 0;

const MOBILE_LAYOUT_QUERY = '(max-width: 860px)';
const PHONE_LAYOUT_QUERY = '(max-width: 620px)';
function isMobileLayout(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia(MOBILE_LAYOUT_QUERY).matches;
}

// Phones get a shorter, all-in-flow fight layout on top of the mobile
// behaviour above. Tablets keep the 860px stacked layout untouched.
function isPhoneLayout(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia(PHONE_LAYOUT_QUERY).matches;
}

// The floating timer lives outside the render tree so its position and value
// survive the once-per-second UI refresh. It never accepts touches.
const mobileTimerRoot = document.createElement('div');
mobileTimerRoot.id = 'mobile-timer-root';
mobileTimerRoot.setAttribute('aria-live', 'polite');
mobileTimerRoot.setAttribute('aria-hidden', 'true');
document.body.appendChild(mobileTimerRoot);
let mobileTimerTarget: HTMLElement | null = null;
let spellsDrawerOpen = false;
let parrotDrawerOpen = false;
let necroDrawerOpen = false;
let listDrawerOpen = false;
let journalDrawerOpen = false;
let listModalOpen = false;
let journalModalOpen = false;
let listInputValue = '';
// Phone fight dropdowns. They overlay the board while open and close on a
// selection or a tap outside, unlike the left-edge drawers used on tablets.
let phoneItemsOpen = false;
let phoneSpellsOpen = false;
let phoneTopMenuOpen = false;

// After-word attack popup (phones only). It is deliberately outside the
// keyboard and expires on its own so it can never block the next guess.
let attackPopupOpen = false;
let attackPopupTimer: number | undefined;

// Mobile item shortcuts. The drawers share one open-at-a-time behaviour, and the
// open flag survives the once-per-second re-render.
const MOBILE_ITEM_TABS = [
  { id: 'necronomicon', key: 'necro', title: 'NECRONOMICON' },
  { id: 'evil-parrot', key: 'parrot', title: 'EVIL PARROT' },
  { id: 'the-list-glossary', key: 'list', title: 'PURGAMANUAL' },
  { id: 'the-journal', key: 'journal', title: 'THE JOURNAL' },
] as const;

type MobileItemKey = (typeof MOBILE_ITEM_TABS)[number]['key'];

const MOBILE_TAB_HEIGHTS = { spells: 91, item: 44 } as const;
const MOBILE_TAB_OVERLAP = 0.1;
const MOBILE_SPELLS_TAB_Z = 63;
const MOBILE_ITEM_TAB_Z: Record<MobileItemKey, number> = {
  necro: 62, parrot: 61, list: 60, journal: 59,
};
const MOBILE_OPEN_TAB_Z = 66;

function mobileTabStep(height: number): number {
  return Math.round(height * (1 - MOBILE_TAB_OVERLAP));
}

function isItemDrawerOpen(key: MobileItemKey): boolean {
  if (key === 'parrot') return parrotDrawerOpen;
  if (key === 'list') return listDrawerOpen;
  if (key === 'journal') return journalDrawerOpen;
  return necroDrawerOpen;
}

function closeMobileDrawers(): void {
  spellsDrawerOpen = false;
  parrotDrawerOpen = false;
  necroDrawerOpen = false;
  listDrawerOpen = false;
  journalDrawerOpen = false;
}

function closePhoneMenus(): void {
  phoneItemsOpen = false;
  phoneSpellsOpen = false;
  phoneTopMenuOpen = false;
}

function dismissAttackPopup(): void {
  attackPopupOpen = false;
  if (attackPopupTimer) {
    window.clearTimeout(attackPopupTimer);
    attackPopupTimer = undefined;
  }
}

function showAttackPopup(): void {
  if (!isPhoneLayout()) return;
  attackPopupOpen = true;
  if (attackPopupTimer) window.clearTimeout(attackPopupTimer);
  attackPopupTimer = window.setTimeout(() => {
    attackPopupOpen = false;
    attackPopupTimer = undefined;
    render();
  }, 1_000);
  render();
}

// The floating incoming-damage panel mirrors the timer: it lives outside the
// render tree so scroll restore and per-second renders cannot remove it.
const mobileDamageRoot = document.createElement('div');
mobileDamageRoot.id = 'mobile-damage-root';
mobileDamageRoot.setAttribute('aria-live', 'polite');
mobileDamageRoot.setAttribute('aria-hidden', 'true');
document.body.appendChild(mobileDamageRoot);
let mobileDamageTarget: HTMLElement | null = null;
let mobileDamageHtmlShown = '';

// Floating HP/armor panel for mobile. It mirrors the normal mini-player when
// that block scrolls out of view.
const mobileVitalsRoot = document.createElement('div');
mobileVitalsRoot.id = 'mobile-vitals-root';
mobileVitalsRoot.setAttribute('aria-live', 'polite');
mobileVitalsRoot.setAttribute('aria-hidden', 'true');
document.body.appendChild(mobileVitalsRoot);
let mobileVitalsTarget: HTMLElement | null = null;
let mobileVitalsHtmlShown = '';

function renderCountdown(level: number, count: number): void {
  if (count <= 0) {
    if (countdownRoot.innerHTML) countdownRoot.innerHTML = '';
    countdownShown = 0;
    return;
  }
  if (!countdownRoot.firstElementChild) {
    countdownRoot.innerHTML = `<div class="countdown-overlay">
      <div class="countdown-card">
        <span class="countdown-kicker"></span>
        <b class="countdown-number"></b>
        <span class="countdown-label">READ THE LIST</span>
      </div>
    </div>`;
  }
  const kicker = countdownRoot.querySelector<HTMLElement>('.countdown-kicker');
  const kickerText = `LEVEL ${level}`;
  if (kicker && kicker.textContent !== kickerText) kicker.textContent = kickerText;
  if (count !== countdownShown) {
    countdownShown = count;
    const number = countdownRoot.querySelector<HTMLElement>('.countdown-number');
    if (number) {
      number.outerHTML = `<b class="countdown-number" data-count="${count}">${count}</b>`;
    }
  }
}

const procRoot = document.createElement('div');
procRoot.id = 'proc-root';
procRoot.setAttribute('aria-live', 'polite');
document.body.appendChild(procRoot);

const procFxRoot = document.createElement('div');
procFxRoot.id = 'proc-fx-root';
procFxRoot.setAttribute('aria-hidden', 'true');
document.body.appendChild(procFxRoot);

let phraseTimer: number | undefined;

const spellRoot = document.createElement('div');
spellRoot.id = 'spell-root';
spellRoot.setAttribute('aria-live', 'polite');
document.body.appendChild(spellRoot);
interface SpellPopup {
  id: number;
  name: string;
  icon: string;
  auto: boolean;
}
let spellPopupQueue: SpellPopup[] = [];
let spellPopups: SpellPopup[] = [];
const spellPopupTimers = new Map<number, number>();
let spellReleaseTimer: number | undefined;
let spellPopupSeq = 0;
const POPUP_GAP_MS = 2_000;
const POPUP_EXTRA_MS = 3_000;
const SPELL_POPUP_TTL = POPUP_GAP_MS + POPUP_EXTRA_MS;

function showSpellPopup(spellId: string, auto: boolean): void {
  const def = SPELL_BY_ID.get(spellId);
  spellPopupQueue.push({
    id: ++spellPopupSeq,
    name: def?.name ?? spellId,
    icon: spellIcon(spellId),
    auto,
  });
  releaseNextSpellPopup();
}

function releaseNextSpellPopup(): void {
  if (spellReleaseTimer !== undefined) return;
  const popup = spellPopupQueue.shift();
  if (!popup) return;
  spellPopups.push(popup);
  spellPopupTimers.set(
    popup.id,
    window.setTimeout(() => dropSpellPopup(popup.id), SPELL_POPUP_TTL),
  );
  renderSpellPopups();
  spellReleaseTimer = window.setTimeout(() => {
    spellReleaseTimer = undefined;
    releaseNextSpellPopup();
  }, POPUP_GAP_MS);
}

function dropSpellPopup(id: number): void {
  const timer = spellPopupTimers.get(id);
  if (timer) window.clearTimeout(timer);
  spellPopupTimers.delete(id);
  spellPopups = spellPopups.filter((popup) => popup.id !== id);
  renderSpellPopups();
}

function renderSpellPopups(): void {
  spellRoot.innerHTML = spellPopups.length === 0
    ? ''
    : `<div class="spell-popup-stack">${spellPopups.map((popup) => `
      <div class="spell-popup ${popup.auto ? 'auto' : ''}">
        <span class="spell-popup-icon" aria-hidden="true">${popup.icon}</span>
        <span class="spell-popup-name">${escapeHtml(popup.name)}</span>
        <span class="spell-popup-tag">${popup.auto ? 'AUTOCAST' : 'CAST'}</span>
      </div>`).join('')}</div>`;
}

// The Immunity banner lives outside the main render tree so its timer drain is
// not restarted by the once-per-second render.
const immunityRoot = document.createElement('div');
immunityRoot.id = 'immunity-root';
document.body.appendChild(immunityRoot);
let immunityActive = false;

const openingRoot = document.createElement('div');
openingRoot.id = 'opening-root';
document.body.appendChild(openingRoot);
let openingActive = false;
let openingTotalMs = 0;

const store = new LocalStore();
const hosts: Record<LanguageCode, CoreHost> = {
  en: new CoreHost({ core: game, store }),
  es: new CoreHost({ core: gameEs, store }),
  pt: new CoreHost({ core: gamePt, store }),
  nl: new CoreHost({ core: gameNl, store }),
  de: new CoreHost({ core: gameDe, store }),
  fr: new CoreHost({ core: gameFr, store }),
  it: new CoreHost({ core: gameIt, store }),
};
let host = hosts[readSavedLanguage() ?? readMeta().language];

const LANGUAGE_OPTION_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  es: 'Español (beta)',
  pt: 'Português (beta)',
  nl: 'Nederlands (beta)',
  de: 'Deutsch (beta)',
  fr: 'Français (beta)',
  it: 'Italiano (beta)',
};

const LANGUAGE_SHORT_LABELS: Record<LanguageCode, string> = {
  en: 'EN',
  es: 'ES · BETA',
  pt: 'PT · BETA',
  nl: 'NL · BETA',
  de: 'DE · BETA',
  fr: 'FR · BETA',
  it: 'IT · BETA',
};

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  es: 'Español',
  pt: 'Português',
  nl: 'Nederlands',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
};

function languageName(language: LanguageCode): string {
  return LANGUAGE_NAMES[language] ?? language;
}

function languageDescription(language: LanguageCode): string {
  if (language === 'it') {
    return 'Italian is in beta. Answers use only a-z; accents are folded. Other text stays English.';
  }
  if (language === 'fr') {
    return 'French is in beta. Answers use only a-z; accents are folded, and the ligatures œ/æ count as two letters (OE/AE). Other text stays English.';
  }
  if (language === 'de') {
    return 'German is in beta. Answers use only a-z; ä, ö and ü count as a, o and u, and ß counts as two letters (ss). Other text stays English.';
  }
  if (language === 'nl') {
    return 'Dutch is in beta. Answers use only a-z; accents are folded and IJ counts as two letters (I and J). Other text stays English.';
  }
  if (language === 'pt') {
    return 'Portuguese is in beta. Answers use only a-z; accents are folded. Other text stays English.';
  }
  if (language === 'es') {
    return 'Spanish is in beta. Answers use only a-z; accents and ñ are folded. Other text stays English.';
  }
  return 'English answers use plain a-z.';
}

function activeLanguage(): LanguageCode {
  return host.current?.language ?? readMeta().language;
}

function curseName(id: string, language: LanguageCode = activeLanguage()): string {
  const def = CURSE_BY_ID.get(id);
  return def ? localizedCurse(def, language).name : id;
}

type Screen = 'title' | 'run' | 'help' | 'stats';
interface Notice {
  text: string;
  kind: 'info' | 'good' | 'bad';
}
let screen: Screen = 'title';
let titleSplashDone = false;
let titleFadeStarted = false;
let titleFadeTimer: number | null = null;
let titleSkipCleanup: (() => void) | null = null;
let languagePickerOpen = false;
let partnerPickerFocusedKey: string | null = null;
const TITLE_FADE_TO_MENU_MS = 2400;
let damageTutorialOpen = false;
let damageTutorialSeen = false;
let damageTutorialMute = false;
type TutorialKind = 'shop' | 'curse' | 'silver' | 'journal' | 'menus';
interface TutorialState {
  kind: TutorialKind;
  step: number;
  mode: 'spotlight' | 'static';
  replay: boolean;
}
let tutorial: TutorialState | null = null;
let input = '';
let notice: Notice | null = null;
let noticeTimer: number | undefined;
let shake = false;
let shakeTimer: number | undefined;
let lastTick = performance.now();
let paused = false;
let pointerHeld = 0;
let renderQueued = false;
let renderedEpoch = '';
type PendingChoice =
  | { kind: 'curse'; id: string }
  | { kind: 'reward'; id: string }
  | { kind: 'purge'; letter: string }
  | { kind: 'remove-curse'; id: string };
let pendingChoice: PendingChoice | null = null;
type ArmedAction = { action: 'sell'; id?: string };
let armedAction: ArmedAction | null = null;
let armedTimer: number | undefined;
let longPressTimer: number | undefined;
let longPressTarget: HTMLElement | null = null;
let longPressStart = { x: 0, y: 0 };
let longPressClickGuardUntil = 0;
let soundMuted = sfx.muted;
let heartbeatSecond = -1;
interface DamageFx {
  id: number;
  hpLost: number;
  armorSpent: number;
  incoming: number;
  at: number;
  /** Suppressed while a damage tooltip is open. */
  showOverlay: boolean;
}
let damageFx: DamageFx | null = null;
let damageTimer: number | undefined;
let damageSeq = 0;
let damageRendered = 0;
type ArenaAttack = { who: 'player' | 'enemy'; startedAt: number };
let arenaAttack: ArenaAttack | null = null;
let arenaAttackTimer: number | undefined;
interface ArenaHitFx {
  id: number;
  attacker: 'player' | 'enemy';
  target: 'player' | 'enemy';
  hpLost: number;
  armorSpent: number;
  incoming: number;
  blocked: boolean;
  solved: boolean;
  at: number;
}
let arenaHit: ArenaHitFx | null = null;
let arenaHitTimer: number | undefined;
let arenaHitSeq = 0;
const ARENA_HIT_MS = 900;
let orcDeathStartedAt: number | null = null;
let orcDeathTimer: number | undefined;
let playerDeathStartedAt: number | null = null;
const WALK_MS = 1_000;
const ATTACK_MS = 800;
const ATTACK_CLEAR_MS = 900;
const DEATH_MS = 700;
const KILL_MS = 560;
const spritesStartedAt = performance.now();
let countdownUntil = 0;
let setupPurge = false;
const COUNTDOWN_MS = 2_400;
let selectedAscension = readMeta().selectedAscension;
let simpleWords = readMeta().simpleWords;
let simpleWordsPromptDismissed = false;
let simpleWordsAskOffered = false;
let selectedCharacter = 'runner';
// The mobile carousel can center a locked card without selecting it, so its
// centered index is tracked separately from selectedCharacter.
let characterCarouselIndex = 0;
let characterCarouselActive = false;
const SIMPLE_WORDS_BLOCKED_CHARACTERS = new Set(['shotcaller', 'purgamist']);
let characterTip: 'pathfinder' | 'purgamist' | null = null;
let characterTipMute = false;
let characterUnlock: string | null = null;
let characterUnlockQueue: string[] = [];
let keyboardLayoutNoticeShown = false;
let saveCodeInput = '';
let saveCodeStatus: { tone: 'info' | 'good' | 'bad'; text: string } | null = null;

interface ConfirmPrompt {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}
let confirmPrompt: ConfirmPrompt | null = null;
let confirmPromptFocused = false;

function requestConfirm(prompt: ConfirmPrompt): void {
  confirmPrompt = prompt;
  confirmPromptFocused = false;
  render();
}

function resolveConfirm(confirmed: boolean): void {
  const prompt = confirmPrompt;
  if (!prompt) return;
  confirmPrompt = null;
  confirmPromptFocused = false;
  if (confirmed) {
    prompt.onConfirm();
    return;
  }
  render();
}

function queueCharacterUnlock(id: string): void {
  if (characterUnlock === id || characterUnlockQueue.includes(id)) return;
  characterUnlockQueue.push(id);
  if (!characterUnlock) {
    characterUnlock = characterUnlockQueue.shift() ?? null;
  }
}

function nextCharacterUnlock(): void {
  characterUnlock = characterUnlockQueue.shift() ?? null;
}

type ChronicleKind = 'info' | 'good' | 'bad' | 'spell' | 'item' | 'guess' | 'curse' | 'food' | 'shop';
interface ChronicleEntry {
  id: number;
  level: number;
  kind: ChronicleKind;
  text: string;
}
let chronicleEntries: ChronicleEntry[] = [];
let chronicleSeq = 0;
const CHRONICLE_MAX = 120;

function logChronicle(kind: ChronicleKind, text: string): void {
  chronicleEntries.push({
    id: ++chronicleSeq,
    level: host.current?.level ?? 1,
    kind,
    text,
  });
  if (chronicleEntries.length > CHRONICLE_MAX) chronicleEntries.shift();
}

function clearChronicle(): void {
  chronicleEntries = [];
  chronicleSeq = 0;
}

const KIND_LABELS: Record<Offer['kind'], string> = {
  item: 'ITEM',
  spell: 'SPELL',
  eat: 'FOOD',
};

const FOOD_SPACE_TIP = "Food doesn't take inventory space.";

/** Food text explains this on hover instead of repeating "No slot." on every card. */
function foodDescription(description: string): string {
  return description.replace(/\s*No slot\.?/gi, '').trim();
}

// ── state / event plumbing ─────────────────────────────────────────────────

function notify(text: string, kind: Notice['kind'] = 'info'): void {
  notice = { text, kind };
  if (noticeTimer) window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    notice = null;
    render();
  }, 3200);
}

function flashDamage(hpLost: number, armorSpent: number, incoming: number): void {
  const tooltipOpen = isDamageTooltipOpen();
  damageSeq += 1;
  damageFx = {
    id: damageSeq,
    hpLost,
    armorSpent,
    incoming,
    at: performance.now(),
    showOverlay: !tooltipOpen,
  };
  shake = hpLost > 0 && !tooltipOpen;
  if (shakeTimer) window.clearTimeout(shakeTimer);
  shakeTimer = window.setTimeout(() => {
    shake = false;
    render();
  }, 380);
  if (damageTimer) window.clearTimeout(damageTimer);
  damageTimer = window.setTimeout(() => {
    damageFx = null;
    render();
  }, 1200);
}

function triggerArenaAttack(who: 'player' | 'enemy'): void {
  arenaAttack = { who, startedAt: performance.now() };
  if (arenaAttackTimer) window.clearTimeout(arenaAttackTimer);
  arenaAttackTimer = window.setTimeout(() => {
    arenaAttack = null;
    arenaAttackTimer = undefined;
    render();
  }, ATTACK_CLEAR_MS);
}

function clearArenaHit(): void {
  if (arenaHitTimer) window.clearTimeout(arenaHitTimer);
  arenaHitTimer = undefined;
  arenaHit = null;
}

function currentArenaHit(): ArenaHitFx | null {
  if (!arenaHit) return null;
  if (performance.now() - arenaHit.at > ARENA_HIT_MS) return null;
  return arenaHit;
}

function triggerArenaHit(
  fx: Omit<ArenaHitFx, 'id' | 'at'>,
): void {
  arenaHit = {
    ...fx,
    id: ++arenaHitSeq,
    at: performance.now(),
  };
  if (arenaHitTimer) window.clearTimeout(arenaHitTimer);
  arenaHitTimer = window.setTimeout(() => {
    arenaHitTimer = undefined;
    arenaHit = null;
    render();
  }, ARENA_HIT_MS);
}

function flashFriendPhrases(words: string[], callout?: string): void {
  const unique = [...new Set(words.map((word) => word.toUpperCase()).filter(Boolean))];
  if (unique.length === 0 && !callout) return;
  const spans = unique.length > 0
    ? Array.from({ length: 20 }, (_, index) => {
        const word = unique[index % unique.length];
        const left = 4 + Math.random() * 88;
        const top = 6 + Math.random() * 82;
        const rotation = -22 + Math.random() * 44;
        const scale = 0.8 + Math.random() * 1.5;
        const delay = Math.random() * 0.35;
        return `<span style="left:${left.toFixed(1)}vw;top:${top.toFixed(1)}vh;--rot:${rotation.toFixed(1)}deg;--scale:${scale.toFixed(2)};animation-delay:${delay.toFixed(2)}s">${escapeHtml(word)}</span>`;
      }).join('')
    : '';
  phraseRoot.innerHTML = (callout
    ? `<div class="phrase-callout">${escapeHtml(callout)}</div>`
    : '') + spans;
  if (phraseTimer) window.clearTimeout(phraseTimer);
  phraseTimer = window.setTimeout(() => {
    phraseRoot.innerHTML = '';
    phraseTimer = undefined;
  }, 1700);
}

interface ProcEntry {
  id: number;
  itemId: string;
  text: string;
  count: number;
  changes: ProcChange[];
}
let procEntries: ProcEntry[] = [];
let procPending: ProcEntry[] = [];
const procTimers = new Map<number, number>();
let procReleaseTimer: number | undefined;
let procSeq = 0;
const PROC_TTL = SPELL_POPUP_TTL;
const PROC_MAX = 4;

function renderProcFeed(): void {
  procRoot.innerHTML = procEntries.map((entry) => {
    const def = ITEM_BY_ID.get(entry.itemId);
    const name = escapeHtml(def?.name ?? entry.itemId);
    const count = entry.count > 1 ? ` ×${entry.count}` : '';
    return `<div class="proc-pop" data-proc-id="${entry.id}" style="--proc-ttl:${PROC_TTL}ms">
      <span class="proc-icon" aria-hidden="true">${itemIcon(entry.itemId)}</span>
      <span class="proc-text"><b>${name}</b><span>${escapeHtml(entry.text)}${count}</span></span>
    </div>`;
  }).join('');
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function flyProcRewards(entryId: number, changes: ProcChange[]): void {
  if (changes.length === 0) return;
  const groups = groupProcChanges(changes);
  if (groups.length === 0) return;
  const pop = procRoot.querySelector<HTMLElement>(`[data-proc-id="${entryId}"]`);
  const popRect = pop?.getBoundingClientRect();
  const origin = popRect && popRect.width > 0 && popRect.height > 0
    ? { x: popRect.left + popRect.width / 2, y: popRect.top + popRect.height / 2 }
    : { x: window.innerWidth / 2, y: window.innerHeight * 0.56 };
  if (prefersReducedMotion()) {
    if (pop) {
      pop.classList.remove('proc-reward');
      void pop.offsetWidth;
      pop.classList.add('proc-reward');
      window.setTimeout(() => pop.classList.remove('proc-reward'), 520);
    }
    return;
  }
  groups.forEach((group, index) => {
    spawnProcFly(group, origin, index * 80);
  });
}

function spawnProcFly(
  group: ProcFlyGroup,
  origin: { x: number; y: number },
  delay: number,
): void {
  const node = document.createElement('span');
  node.className = `proc-fly proc-fly-${group.kind}`;
  node.setAttribute('aria-hidden', 'true');
  node.textContent = group.icon;
  if (group.amount > 1) {
    const badge = document.createElement('b');
    badge.textContent = group.kind === 'spell' ? `×${group.amount}` : `+${group.amount}`;
    node.appendChild(badge);
  }
  node.style.left = `${origin.x}px`;
  node.style.top = `${origin.y}px`;
  procFxRoot.appendChild(node);

  const target = group.kind === 'gold'
    ? document.querySelector<HTMLElement>('[data-hud="gold"]')
    : null;
  const targetRect = target?.getBoundingClientRect();
  const end = targetRect && targetRect.width > 0 && targetRect.height > 0
    ? { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 }
    : group.kind === 'gold'
      ? { x: 28, y: 28 }
      : { x: origin.x + 148, y: origin.y - 10 };
  const dx = end.x - origin.x;
  const dy = end.y - origin.y;
  const remove = (): void => node.remove();
  const duration = group.kind === 'gold' ? 760 : 700;

  if (typeof node.animate === 'function') {
    try {
      const animation = node.animate([
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 1, offset: 0.16 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.8)`,
          opacity: 0,
        },
      ], {
        duration,
        delay,
        easing: 'cubic-bezier(0.22, 0.9, 0.3, 1)',
        fill: 'both',
      });
      animation.addEventListener('finish', remove);
      animation.addEventListener('cancel', remove);
    } catch {
      // Older engines can expose animate() but reject the keyframes.
    }
  }
  // Always clean up, including in reduced-capability test environments.
  window.setTimeout(remove, duration + delay + 260);
}

function dropProc(id: number): void {
  const timer = procTimers.get(id);
  if (timer) window.clearTimeout(timer);
  procTimers.delete(id);
  procEntries = procEntries.filter((entry) => entry.id !== id);
  renderProcFeed();
}

function releaseNextProc(): void {
  if (procReleaseTimer !== undefined) return;
  const entry = procPending.shift();
  if (!entry) return;
  procEntries.push(entry);
  procTimers.set(entry.id, window.setTimeout(() => dropProc(entry.id), PROC_TTL));
  if (procEntries.length > PROC_MAX) {
    const dropped = procEntries.shift();
    if (dropped) {
      const timer = procTimers.get(dropped.id);
      if (timer) window.clearTimeout(timer);
      procTimers.delete(dropped.id);
    }
  }
  renderProcFeed();
  if (entry.changes.length > 0) flyProcRewards(entry.id, entry.changes);
  procReleaseTimer = window.setTimeout(() => {
    procReleaseTimer = undefined;
    releaseNextProc();
  }, POPUP_GAP_MS);
}

function showProc(itemId: string, text: string, changes: ProcChange[] = []): void {
  const existing = procEntries.find((entry) => entry.itemId === itemId)
    ?? procPending.find((entry) => entry.itemId === itemId);
  let flyVisible: ProcChange[] | null = null;
  if (existing) {
    existing.count += 1;
    existing.text = text;
    if (procEntries.includes(existing)) {
      const timer = procTimers.get(existing.id);
      if (timer) window.clearTimeout(timer);
      procTimers.set(existing.id, window.setTimeout(() => dropProc(existing.id), PROC_TTL));
      if (changes.length > 0) flyVisible = changes;
    } else {
      existing.changes.push(...changes);
    }
  } else {
    procPending.push({ id: ++procSeq, itemId, text, count: 1, changes: [...changes] });
  }
  releaseNextProc();
  renderProcFeed();
  if (existing && flyVisible) flyProcRewards(existing.id, flyVisible);
}

function clearProcFeed(): void {
  for (const timer of procTimers.values()) window.clearTimeout(timer);
  if (procReleaseTimer) window.clearTimeout(procReleaseTimer);
  procTimers.clear();
  procReleaseTimer = undefined;
  procEntries = [];
  procPending = [];
  procFxRoot.innerHTML = '';
  renderProcFeed();
}

function clearSpellPopups(): void {
  if (spellReleaseTimer) window.clearTimeout(spellReleaseTimer);
  for (const timer of spellPopupTimers.values()) window.clearTimeout(timer);
  spellReleaseTimer = undefined;
  spellPopupTimers.clear();
  spellPopupQueue = [];
  spellPopups = [];
  renderSpellPopups();
}

function placedText(word: string): string {
  return word.replace(/\s+/g, '');
}

function logGameEvent(event: GameEvent): void {
  switch (event.type) {
    case 'runStarted':
      logChronicle('info', `Run started${event.ascension > 0 ? ` · A${event.ascension}` : ''}`);
      break;
    case 'nodeEntered':
      if (event.kind !== 'round') logChronicle('shop', `Entered ${event.kind}`);
      break;
    case 'bossIntro':
      logChronicle('bad', `Boss: ${BOSS_BY_ID.get(event.boss)?.name ?? event.boss}`);
      break;
    case 'curseOffered':
      logChronicle('curse', event.starting ? 'Starting curse draft' : 'Curse draft');
      break;
    case 'curseChosen':
      logChronicle('curse', `Curse: ${event.name}${event.stacks > 1 ? ` x${event.stacks}` : ''}`);
      break;
    case 'partnerPickRequested':
      logChronicle('curse', 'Choose a partner language');
      break;
    case 'partnerChosen':
      logChronicle('curse', `Partner: ${languageName(event.language)}`);
      break;
    case 'curseRemoved':
      logChronicle('good', `Curse removed: ${event.name ?? curseName(event.curse, host.current?.language ?? 'en')}`);
      break;
    case 'roundStarted':
      logChronicle('info', `Round ${event.roundNumber} started${event.boss ? ` · ${BOSS_BY_ID.get(event.boss)?.name ?? event.boss}` : ''}`);
      break;
    case 'roundEnded':
      logChronicle(
        event.outcome === 'solved' ? 'good' : 'bad',
        event.outcome === 'solved'
          ? `Solved: ${event.answer.toUpperCase()}`
          : `${event.outcome === 'timeout' ? 'Time out' : 'Died'} — ${event.answer.toUpperCase()}`,
      );
      break;
    case 'guessRejected':
      logChronicle(
        'bad',
        reasonText(event.reason, host.current?.language, host.view()?.wordLength ?? 5),
      );
      break;
    case 'guessScored': {
      const correct = event.guess.tiles.filter((tile) => tile === 'correct').length;
      const present = event.guess.tiles.filter((tile) => tile === 'present').length;
      const absent = event.guess.tiles.filter((tile) => tile === 'absent').length;
      const label = event.by === 'friend' ? 'Autoguess' : 'Guess';
      const shownWord = placedText(event.guess.word || event.word).toUpperCase();
      if (event.solved) {
        logChronicle('good', `${label} ${shownWord} solved it`);
      } else {
        logChronicle('guess', `${label} ${shownWord} — ${correct}G ${present}Y ${absent}X${event.free ? ' · free' : ''}`);
      }
      break;
    }
    case 'blacklistChanged':
      if (event.added) logChronicle('bad', `Blacklisted ${event.added.toUpperCase()}`);
      else if (event.list.length === 0) logChronicle('good', 'Blacklist cleared');
      break;
    case 'letterPurged':
      logChronicle('curse', `Purged ${event.letter.toUpperCase()}`);
      break;
    case 'damageTaken':
      if (event.dealt > 0) {
        logChronicle('bad', `Took ${event.dealt} damage${event.armorUsed > 0 ? ` · ${event.armorUsed} blocked` : ''} · HP ${event.hp}`);
      } else if (event.incoming > 0) {
        logChronicle('info', `Blocked ${event.incoming} damage`);
      }
      break;
    case 'healed':
      logChronicle('good', `Healed ${event.amount} · HP ${event.hp}`);
      break;
    case 'revived':
      logChronicle('good', `Revived at ${event.hp} HP`);
      break;
    case 'goldChanged':
      if (event.delta !== 0) {
        logChronicle(event.delta > 0 ? 'good' : 'bad', `${event.delta > 0 ? '+' : ''}${event.delta} gold`);
      }
      break;
    case 'itemAcquired':
      logChronicle('item', `Found ${ITEM_BY_ID.get(event.item.id)?.name ?? event.item.id}`);
      break;
    case 'itemProc':
      logChronicle('item', `${ITEM_BY_ID.get(event.item)?.name ?? event.item}: ${event.text}`);
      break;
    case 'spellGained':
      logChronicle('spell', `Gained ${SPELL_BY_ID.get(event.spell.id)?.name ?? event.spell.id}`);
      break;
    case 'spellCast':
      logChronicle('spell', `${event.auto ? 'Autocast' : 'Cast'} ${SPELL_BY_ID.get(event.spell.id)?.name ?? event.spell.id}`);
      break;
    case 'spellRejected':
      logChronicle('bad', event.reason);
      break;
    case 'shopOpened':
      logChronicle('shop', 'Shop opened');
      break;
    case 'shopRerolled':
      logChronicle('shop', 'Shop rerolled');
      break;
    case 'offerBought':
      logChronicle('shop', `Bought ${KIND_LABELS[event.kind]?.toLowerCase() ?? event.kind} for ${event.price}g`);
      break;
    case 'shopRejected':
      logChronicle('bad', event.reason);
      break;
    case 'happeningOffered':
      logChronicle('info', 'Happening');
      break;
    case 'happeningResolved':
      logChronicle(event.success ? 'good' : 'bad', event.text);
      break;
    case 'rewardChosen':
      logChronicle('good', `Reward: ${event.label}`);
      break;
    case 'puzzleSolved':
      logChronicle('good', `Puzzle ${event.index}/${event.total} solved`);
      break;
    case 'gauntletAdvanced':
      logChronicle('good', `Puzzle ${event.index}/${event.total} cleared`);
      break;
    case 'foodEaten':
      logChronicle('food', `Ate ${event.name}`);
      break;
    case 'parrotSuggestion':
      logChronicle('info', event.source === 'necronomicon'
        ? `Necronomicon suggests ${event.word.toUpperCase()}`
        : event.flavor === 'stupid-cracker'
          ? `Evil Parrot: ${parrotStupidLine(event.word)}`
          : `Evil Parrot suggests ${event.word.toUpperCase()}`);
      break;
    case 'parrotSays':
      logChronicle('info', `Evil Parrot says: ${event.text}`);
      break;
    case 'blacklistUnpurged':
      logChronicle('info', `The blacklist unpurged ${event.letter.toUpperCase()} for you.`);
      break;
    case 'mysteriousRoomEntered':
      logChronicle('good', 'The Mysterious Room remembers what you brought.');
      break;
    case 'message':
      logChronicle('info', event.text);
      break;
    case 'runEnded':
      logChronicle(event.result === 'victory' ? 'good' : 'bad', `Run ${event.result}`);
      break;
    default:
      break;
  }
}

function freeSourceLabel(source: Source | undefined): string {
  if (!source) return 'Free guess';
  switch (source.kind) {
    case 'item': {
      const item = host.current?.items.find((entry) => entry.instance === source.instance);
      return item ? ITEM_BY_ID.get(item.id)?.name ?? 'Item' : 'Item';
    }
    case 'spell':
      return SPELL_BY_ID.get(source.spell)?.name ?? 'Spell';
    case 'food':
      return FOOD_BY_ID.get(source.food)?.name ?? 'Food';
    case 'boss':
      return BOSS_BY_ID.get(source.boss)?.name ?? 'Boss';
    case 'happening':
      return HAPPENING_BY_ID.get(source.happening)?.name ?? 'Happening';
    case 'inn':
      return 'Inn';
    default:
      return 'Free guess';
  }
}

function processEvents(events: GameEvent[]): void {
  let playerGuessed = false;
  let playerFreeGuess = false;
  let solvedByPlayer = false;
  let playerDied = false;
  let playerWrongGuess = false;
  for (const event of events) {
    logGameEvent(event);
    const character = host.current?.character ?? 'runner';
    if (event.type === 'curseChosen' && event.curse === 'hexile') {
      unlockSixMode();
    }
    if (event.type === 'curseChosen' && event.curse === 'bilingualism') {
      if (unlockCharacter('bilinguist')) {
        queueCharacterUnlock('bilinguist');
        sfx.play('win');
      }
    }
    if (event.type === 'guessScored' && event.by === 'player') {
      const round = host.current?.round;
      if (
        round
        && round.playerGuesses >= 5
        && round.elapsedMs < 60_000
        && unlockCharacter('pathfinder')
      ) {
        queueCharacterUnlock('pathfinder');
        sfx.play('win');
      }
    }
    if (event.type === 'offerBought') {
      const count = recordPurchase(event.def);
      const unlocked = [
        event.def === 'necronomicon' && count >= 1 ? 'necromancer' : null,
      ].filter((id): id is string => Boolean(id));
      for (const id of unlocked) {
        if (unlockCharacter(id)) {
          queueCharacterUnlock(id);
          sfx.play('win');
        }
      }
    }
    if (event.type === 'foodEaten') {
      const count = recordFood(event.food);
      const unlocked = [
        event.food === 'double-cheeseburger' && count >= 3 ? 'gourmand' : null,
      ].filter((id): id is string => Boolean(id));
      for (const id of unlocked) {
        if (unlockCharacter(id)) {
          queueCharacterUnlock(id);
          sfx.play('win');
        }
      }
    }
    if (event.type === 'letterPurged') {
      const purged = recordPurge();
      if (purged >= 6 && unlockCharacter('purgamist')) {
        queueCharacterUnlock('purgamist');
        sfx.play('win');
      }
    }
    if (event.type === 'mysteriousRoomEntered') {
      for (const id of event.brought) recordMysteriousBrought(id);
    }
    if (event.type === 'runEnded' && event.result === 'victory') {
      const ascension = host.current?.ascension ?? 0;
      const winners = new Set([...readMeta().victoriousCharacters, character]);
      const unlocked = [
        ...(ascension >= 1 ? ['empty-armor'] : []),
        ...(winners.size >= 2 ? ['werewolf'] : []),
      ];
      for (const id of unlocked) {
        if (unlockCharacter(id)) {
          queueCharacterUnlock(id);
          sfx.play('win');
        }
      }
    }
    if (event.type === 'runEnded' && event.result === 'defeat') {
      // The last combat is the Floor Boss; the Mysterious Room follows after
      // the final curse drafts. Unlocking from the boss keeps the requirement
      // reachable while still honoring a death on the run's last fight.
      const level = host.view()?.level ?? 0;
      if (
        level >= FLOOR_BOSS_LEVEL
        && !CHARACTER_BY_ID.get('phoenix')?.retired
        && unlockCharacter('phoenix')
      ) {
        queueCharacterUnlock('phoenix');
        sfx.play('win');
      }
    }
    if (event.type === 'runEnded' && unlockCharacter('tracer')) {
      queueCharacterUnlock('tracer');
      sfx.play('win');
    }
    if (event.type === 'guessRejected') {
      notify(
        reasonText(event.reason, host.current?.language, host.view()?.wordLength ?? 5),
        'bad',
      );
      sfx.play('error');
    }
    if (event.type === 'shopRejected') {
      notify(event.reason, 'bad');
      sfx.play('error');
    }
    if (event.type === 'spellRejected') {
      notify(event.reason, 'bad');
      sfx.play('error');
    }
    if (event.type === 'damageMultiplier') {
      logChronicle('bad', `Damage ×${event.multiplier}`);
    }
    if (event.type === 'message') notify(event.text, 'info');
    if (event.type === 'parrotSuggestion') {
      showParrotPopup(event.source === 'necronomicon'
        ? event.word.toUpperCase()
        : event.flavor === 'stupid-cracker'
          ? parrotStupidLine(event.word)
          : parrotLine(event.word), event.source);
    }
    if (event.type === 'parrotSays') showParrotPopup(event.text);
    if (event.type === 'cursebladeFirstPlayed') recordCursebladePlayed();
    if (event.type === 'blacklistUnpurged') showBlacklistPopup(event.letter);
    if (event.type === 'spellCast') showSpellPopup(event.spell.id, Boolean(event.auto));
    if (event.type === 'itemProc') showProc(event.item, event.text, event.changes);
    if (event.type === 'happeningResolved') {
      notify(event.text, event.success ? 'good' : 'bad');
      const happeningView = host.view();
      const story = HAPPENING_BY_ID.get(event.happening)?.story;
      if (story) {
        const storyCharacter = host.current?.character ?? 'runner';
        if (story.kind === 'pair' || story.kind === 'vignette') {
          recordStoryEncounter(event.happening);
        } else if (story.kind === 'personal') {
          recordStoryPersonal(storyCharacter, event.happening);
        }
        if (story.kind === 'intro') markIntroSeenThisSession(storyCharacter);
        if (story.kind === 'personal' && story.chapter === 5) {
          recordStoryFinale(storyCharacter, event.option);
        }
      }
      trackEventChoice({
        runNumber: readMeta().runs,
        happening: event.happening,
        option: event.option,
        success: event.success,
        level: happeningView?.level ?? 0,
      });
    }
    if (event.type === 'damageTaken') {
      if (event.hp <= 0) playerDied = true;
      if (event.dealt > 0 || event.armorUsed > 0) {
        flashDamage(event.dealt, event.armorUsed, event.incoming);
        sfx.play(event.dealt > 0 ? 'hit' : 'armor');
      } else if (event.incoming > 0) {
        flashDamage(0, 0, event.incoming);
        sfx.play('block');
      }
      if (
        playerWrongGuess
        && event.incoming > 0
        && !isDamageTooltipOpen()
      ) {
        triggerArenaHit({
          attacker: 'enemy',
          target: 'player',
          hpLost: event.dealt,
          armorSpent: event.armorUsed,
          incoming: event.incoming,
          blocked: event.dealt === 0,
          solved: false,
        });
      }
      playerWrongGuess = false;
      if (
        event.incoming > 0
        && !damageTutorialSeen
        && !readMeta().damageTutorialDismissed
      ) {
        damageTutorialSeen = true;
        damageTutorialOpen = true;
      }
    }
    if (event.type === 'guessScored' && event.by === 'player') {
      playerGuessed = true;
      if (event.free) {
        playerFreeGuess = true;
        const view = host.view();
        const shielded = view?.phase.kind === 'round' ? view.phase.board.shielded : false;
        const label = event.unobscured
          ? 'Time Freeze'
          : event.firstPlayerGuess
            ? 'First player guess'
            : event.freeSource
              ? freeSourceLabel(event.freeSource)
              : shielded ? 'Immune to damage' : 'Free guess';
        showFreeGuessPopup(label);
      }
      if (event.solved) {
        solvedByPlayer = true;
        if (!isDamageTooltipOpen()) {
          triggerArenaHit({
            attacker: 'player',
            target: 'enemy',
            hpLost: 0,
            armorSpent: 0,
            incoming: 0,
            blocked: false,
            solved: true,
          });
        }
      } else if (!event.free) {
        playerWrongGuess = true;
      }
    }
    if (event.type === 'healed') sfx.play('coin');
    if (event.type === 'timeExpired') {
      notify("TIME'S UP", 'bad');
      sfx.play('error');
    }
    if (event.type === 'puzzleSolved') {
      notify(`Puzzle ${event.index}/${event.total} solved`, 'good');
      sfx.play('solve');
    }
    if (event.type === 'letterPurged' && setupPurge && (host.view()?.pendingPurge ?? 0) === 0) {
      setupPurge = false;
      countdownUntil = performance.now() + COUNTDOWN_MS;
      heartbeatSecond = -1;
    }
    if (event.type === 'roundStarted') {
      countdownUntil = performance.now() + COUNTDOWN_MS;
      heartbeatSecond = -1;
      orcDeathStartedAt = null;
      if (orcDeathTimer) {
        window.clearTimeout(orcDeathTimer);
        orcDeathTimer = undefined;
      }
      arenaAttack = null;
      if (arenaAttackTimer) {
        window.clearTimeout(arenaAttackTimer);
        arenaAttackTimer = undefined;
      }
      clearArenaHit();
      sfx.play('tick');
    }
    if (event.type === 'roundEnded') {
      if (event.outcome === 'solved') {
        if (orcDeathTimer) window.clearTimeout(orcDeathTimer);
        const dropOrc = () => {
          orcDeathTimer = undefined;
          orcDeathStartedAt = performance.now();
          render();
        };
        // The winning blow is the Runner's. Let the swing land before the Orc
        // starts its death frames; otherwise kill it right away.
        if (solvedByPlayer) {
          orcDeathTimer = window.setTimeout(dropOrc, KILL_MS);
        } else {
          dropOrc();
        }
      } else {
        orcDeathStartedAt = null;
      }
    }
    if (event.type === 'rewardChosen' || event.type === 'offerBought') sfx.play('buy');
    if (event.type === 'bossIntro') {
      const bossView = host.view();
      trackBossReached({
        runNumber: readMeta().runs,
        boss: event.boss,
        level: bossView?.level ?? 0,
        character: bossView?.character ?? 'runner',
        ascension: bossView?.ascension ?? 0,
      });
    }
    if (event.type === 'runEnded') {
      if (event.result === 'defeat') {
        playerDied = true;
        playerDeathStartedAt = performance.now();
      } else {
        playerDeathStartedAt = null;
      }
      if (orcDeathTimer) {
        window.clearTimeout(orcDeathTimer);
        orcDeathTimer = undefined;
      }
      const view = host.view();
      const finalState = host.current;
      recordRun({
        result: event.result,
        level: view?.level ?? 1,
        act: view?.act ?? 0,
        ascension: view?.ascension ?? 0,
        character: finalState?.character ?? 'runner',
        curses: finalState?.curses.map((curse) => curse.id) ?? [],
        items: finalState?.items.map((item) => item.id) ?? [],
        equippedItems: finalState?.items
          .filter((item) => item.equipped !== false)
          .map((item) => item.id) ?? [],
        stats: event.stats,
      });
      if ((view?.level ?? 0) >= 8) grantNextRunGold(7);
      simpleWordsAskOffered = false;
      if (event.result === 'defeat') {
        const meta = readMeta();
        const level = view?.level ?? 0;
        const askedRecently = meta.simpleWordsAskedRun > 0
          && meta.runs - meta.simpleWordsAskedRun < 20;
        // Only introduce or re-offer Simple Words after an early death, and at
        // most once every 20 runs.
        if (level > 0 && level < 8 && !simpleWords && !askedRecently) {
          simpleWordsAskOffered = true;
          recordSimpleWordsAsk();
        }
      }
      notify(
        event.result === 'victory' ? 'THE LIST IS YOURS' : 'THE LIST CLOSES',
        event.result === 'victory' ? 'good' : 'bad',
      );
      sfx.play(event.result === 'victory' ? 'win' : 'death');
      const endedBy = event.result === 'victory'
        ? 'cleared'
        : events.some((item) => item.type === 'timeExpired')
          ? 'timeout'
          : 'hp';
      trackRunEnded({
        runNumber: readMeta().runs,
        result: event.result === 'victory' ? 'won' : 'lost',
        endedBy,
        level: view?.level ?? 0,
        durationMs: event.stats.playMs,
        character: finalState?.character ?? 'runner',
        ascension: view?.ascension ?? 0,
      });
    }
  }

  if (!isDamageTooltipOpen()) {
    if (playerDied || playerWrongGuess) {
      triggerArenaAttack('enemy');
    } else if (playerGuessed) {
      triggerArenaAttack(playerFreeGuess || solvedByPlayer ? 'player' : 'enemy');
    }
  }

  // Phones get a short attack popup after the first two scored words of each
  // round. It is suppressed under 20s on the clock so it never hides the
  // endgame.
  if (playerGuessed && !playerDied && isPhoneLayout()) {
    const popupView = host.view();
    const popupPhase = popupView?.phase;
    const popupBoard = popupPhase?.kind === 'round' ? popupPhase.board : null;
    const popupGuessCount = popupPhase?.kind === 'summary'
      ? popupPhase.guesses
      : popupBoard?.guesses.length ?? null;
    const remaining = popupBoard?.remainingMs ?? null;
    if (
      popupGuessCount !== null
      && popupGuessCount <= 2
      && (remaining === null || remaining >= 20_000)
    ) {
      showAttackPopup();
    }
  }

  const phoneFriend = events.some(
    (event) => event.type === 'spellCast' && event.spell.id === 'phone-friend',
  );
  const friendWords = phoneFriend
    ? events.flatMap((event) =>
        event.type === 'guessScored' && event.by === 'friend'
          ? [placedText(event.guess.word || event.word)]
          : [],
      )
    : [];
  const friendSaid = phoneFriend
    ? events.flatMap((event) => (event.type === 'friendSaid' ? [event.text] : []))
    : [];
  if (friendSaid.length > 0) {
    flashFriendPhrases([], friendSaid[0]);
  } else if (friendWords.length > 0) {
    flashFriendPhrases(friendWords);
  }
  if (
    host.current?.curses.some((curse) => curse.id === 'hexile')
    || host.view()?.curses.some((curse) => curse.id === 'hexile')
  ) {
    unlockSixMode();
  }
}

function clearArmedAction(): void {
  if (armedTimer) {
    window.clearTimeout(armedTimer);
    armedTimer = undefined;
  }
  armedAction = null;
}

function armAction(action: ArmedAction['action'], id?: string): void {
  clearArmedAction();
  armedAction = { action, id };
  armedTimer = window.setTimeout(() => {
    armedTimer = undefined;
    armedAction = null;
    render();
  }, 4_000);
}

function resetChoiceState(): void {
  pendingChoice = null;
  clearArmedAction();
}

function focusLanguageDialog(): void {
  const dialog = app!.querySelector<HTMLElement>('[data-language-dialog]');
  if (!dialog) return;
  const target = dialog.querySelector<HTMLElement>('.language-option[aria-checked="true"]')
    ?? dialog.querySelector<HTMLElement>('.language-option')
    ?? dialog.querySelector<HTMLElement>('[data-action="close-language-picker"]');
  target?.focus();
}

function focusLanguageTrigger(): void {
  app?.querySelector<HTMLElement>('[data-action="open-language-picker"]')?.focus();
}

function openLanguagePicker(): void {
  if (languagePickerOpen) return;
  languagePickerOpen = true;
  render();
  focusLanguageDialog();
}

function closeLanguagePicker(): void {
  if (!languagePickerOpen) return;
  languagePickerOpen = false;
  render();
  focusLanguageTrigger();
}

function selectLanguage(next: LanguageCode): void {
  const wasOpen = languagePickerOpen;
  languagePickerOpen = false;
  setLanguage(next);
  if (!host.current || host.current.language === next) host = hosts[next];
  notify(
    next === 'it'
      ? 'Italian beta selected. Italian words use plain a-z; accents are folded. Other text stays English.'
      : next === 'fr'
      ? 'French beta selected. French words use plain a-z; accents are folded, and œ/æ count as two letters (OE/AE). Other text stays English.'
      : next === 'de'
      ? 'German beta selected. German words use plain a-z; ä, ö and ü count as a, o and u, and ß counts as two letters. Other text stays English.'
      : next === 'nl'
        ? 'Dutch beta selected. Dutch words use plain a-z; accents are folded and IJ counts as two letters. Other text stays English.'
        : next === 'es'
          ? 'Spanish beta selected. Spanish words use plain a-z; accents and ñ are folded. Other text stays English.'
          : next === 'pt'
            ? 'Portuguese beta selected. Portuguese words use plain a-z; accents are folded. Other text stays English.'
            : 'English selected.',
    'info',
  );
  render();
  if (wasOpen) focusLanguageTrigger();
}

function dispatchCommand(command: Command): GameEvent[] {
  resetChoiceState();
  const events = host.dispatch(command);
  if (events.some((event) => event.type === 'guessScored')) input = '';
  processEvents(events);
  render();
  return events;
}

function abandonRun(): void {
  const view = host.view();
  trackRunAbandoned({
    runNumber: readMeta().runs,
    reason: 'abandon',
    level: view?.level ?? 0,
    character: view?.character ?? 'runner',
    ascension: view?.ascension ?? 0,
  });
  host.discard();
  characterTip = null;
  characterTipMute = false;
  screen = 'title';
  selectedAscension = readMeta().selectedAscension;
  simpleWords = readMeta().simpleWords;
  input = '';
  damageFx = null;
  clearArenaHit();
  closePhoneMenus();
  if (damageTimer) window.clearTimeout(damageTimer);
  damageTimer = undefined;
  render();
}

function startNewRun(preferredCharacter?: string, replaceConfirmed = false): void {
  if (!replaceConfirmed && hasSave() && !host.current?.over) {
    requestConfirm({
      title: 'Start a new run?',
      body: 'Your active run will be lost.',
      confirmLabel: 'START NEW RUN',
      cancelLabel: 'KEEP RUNNING',
      danger: true,
      onConfirm: () => startNewRun(preferredCharacter, true),
    });
    return;
  }
  characterTip = null;
  characterTipMute = false;
  const metaBeforeStart = readMeta();
  selectedAscension = metaBeforeStart.selectedAscension;
  simpleWords = metaBeforeStart.simpleWords;
  simpleWordsPromptDismissed = false;
  simpleWordsAskOffered = false;
  // The very first run quietly starts with easier answer words. This is not
  // written to the title-screen setting, and it switches itself off after the
  // first Miniboss.
  const firstRun = metaBeforeStart.runs === 0;
  const unlocked = readMeta().characters;
  const chosen = preferredCharacter ?? selectedCharacter;
  const character = unlocked.includes(chosen)
    && !CHARACTER_BY_ID.get(chosen)?.retired
    && !characterHiddenFromSelect(chosen, unlocked)
    ? chosen
    : 'runner';
  selectedCharacter = character;
  const simpleWordsSecret = firstRun
    && !simpleWords
    && !SIMPLE_WORDS_BLOCKED_CHARACTERS.has(character);
  const runSimpleWords = metaBeforeStart.language !== 'en'
    ? false
    : simpleWords || simpleWordsSecret;
  if (runSimpleWords && SIMPLE_WORDS_BLOCKED_CHARACTERS.has(character)) {
    const name = CHARACTER_BY_ID.get(character)?.name ?? character;
    notify(`${name} cannot start a run in Simple Words. Turn Simple Words off first.`, 'bad');
    render();
    return;
  }
  if (hasSave() && !host.current?.over) {
    const view = host.view();
    trackRunAbandoned({
      runNumber: readMeta().runs,
      reason: 'replaced',
      level: view?.level ?? 0,
      character: view?.character ?? selectedCharacter,
      ascension: view?.ascension ?? selectedAscension,
    });
  }
  const seed = `bl-${Date.now().toString(36)}-${Math.floor(Math.random() * 1_000_000).toString(36)}`;
  const intro = hasSeenIntroThisSession(character)
    ? undefined
    : `intro-${character}`;
  const story = storySeedFor(character, intro);
  const bonusGold = consumeNextRunGold();
  host = hosts[metaBeforeStart.language];
  const runSixMode = metaBeforeStart.sixMode && metaBeforeStart.sixModeUnlocked;
  const events = host.start(seed, selectedAscension, character, runSimpleWords, simpleWordsSecret, story, bonusGold, runSixMode, metaBeforeStart.cursebladePlayed);
  music.beginRun();
  recordStart();
  if (bonusGold > 0) notify(`Head start: +${bonusGold} gold.`, 'good');
  trackRunStarted({
    runNumber: readMeta().runs,
    character,
    ascension: selectedAscension,
  });
  screen = 'run';
  resetChoiceState();
  closeMobileDrawers();
  closePhoneMenus();
  listModalOpen = false;
  journalModalOpen = false;
  listInputValue = '';
  input = '';
  notice = null;
  paused = false;
  damageFx = null;
  arenaAttack = null;
  if (arenaAttackTimer) window.clearTimeout(arenaAttackTimer);
  arenaAttackTimer = undefined;
  clearArenaHit();
  orcDeathStartedAt = null;
  if (orcDeathTimer) window.clearTimeout(orcDeathTimer);
  orcDeathTimer = undefined;
  playerDeathStartedAt = null;
  phraseRoot.innerHTML = '';
  if (freeGuessTimer) window.clearTimeout(freeGuessTimer);
  freeGuessTimer = undefined;
  freeGuessRoot.innerHTML = '';
  if (parrotTimer) window.clearTimeout(parrotTimer);
  parrotTimer = undefined;
  parrotRoot.innerHTML = '';
  countdownShown = 0;
  countdownRoot.innerHTML = '';
  damageTutorialOpen = false;
  damageTutorialSeen = false;
  damageTutorialMute = false;
  tutorial = null;
  clearProcFeed();
  clearSpellPopups();
  clearChronicle();
  heartbeatSecond = -1;
  processEvents(events);
  setupPurge = (host.view()?.pendingPurge ?? 0) > 0;
  if (setupPurge) {
    countdownUntil = 0;
    heartbeatSecond = -1;
  }
  lastTick = performance.now();
  render();
}

function resumeRun(): void {
  characterTip = null;
  characterTipMute = false;
  host = hosts[readSavedLanguage() ?? readMeta().language];
  host.resume();
  if (!host.hasRun) {
    notify('No active run found.', 'bad');
    render();
    return;
  }
  const resumeNotes = host.current?.resumeNotes ?? [];
  if (host.current) delete host.current.resumeNotes;
  const resumedView = host.view();
  if (
    host.current?.curses.some((curse) => curse.id === 'hexile')
    || resumedView?.curses.some((curse) => curse.id === 'hexile')
  ) {
    unlockSixMode();
  }
  if (resumedView && readMeta().characters.includes(resumedView.character)) {
    selectedCharacter = resumedView.character;
  }
  simpleWordsPromptDismissed = false;
  simpleWordsAskOffered = false;
  screen = 'run';
  resetChoiceState();
  closeMobileDrawers();
  closePhoneMenus();
  listModalOpen = false;
  journalModalOpen = false;
  listInputValue = '';
  input = '';
  notice = null;
  paused = false;
  damageFx = null;
  arenaAttack = null;
  if (arenaAttackTimer) window.clearTimeout(arenaAttackTimer);
  arenaAttackTimer = undefined;
  clearArenaHit();
  orcDeathStartedAt = null;
  if (orcDeathTimer) window.clearTimeout(orcDeathTimer);
  orcDeathTimer = undefined;
  playerDeathStartedAt = null;
  if (freeGuessTimer) window.clearTimeout(freeGuessTimer);
  freeGuessTimer = undefined;
  freeGuessRoot.innerHTML = '';
  if (parrotTimer) window.clearTimeout(parrotTimer);
  parrotTimer = undefined;
  parrotRoot.innerHTML = '';
  countdownShown = 0;
  countdownRoot.innerHTML = '';
  damageTutorialOpen = false;
  damageTutorialSeen = (host.current?.stats.damageTaken ?? 0) > 0
    || readMeta().damageTutorialDismissed;
  damageTutorialMute = false;
  tutorial = null;
  clearProcFeed();
  clearSpellPopups();
  clearChronicle();
  logChronicle('info', 'Run resumed');
  for (const note of resumeNotes) logChronicle('info', note);
  heartbeatSecond = -1;
  setupPurge = (resumedView?.pendingPurge ?? 0) > 0;
  countdownUntil = 0;
  music.resume();
  lastTick = performance.now();
  trackRunResumed({
    runNumber: readMeta().runs,
    character: resumedView?.character ?? 'runner',
    ascension: resumedView?.ascension ?? 0,
    level: resumedView?.level ?? 0,
  });
  render();
}

function addLetter(letter: string): void {
  if (screen !== 'run' || damageTutorialOpen || tutorial) return;
  const view = host.view();
  if (!view || view.phase.kind !== 'round' || view.pendingPurge > 0) return;
  if (view.purged.includes(letter.toLowerCase())) return;
  if (input.length >= view.wordLength) return;
  input += letter.toLowerCase();
  render();
}

function submitGuess(): void {
  if (damageTutorialOpen || tutorial) return;
  const view = host.view();
  if (!view || view.phase.kind !== 'round') return;
  if (view.pendingPurge > 0) {
    notify('Choose a letter to purge first.', 'bad');
    render();
    return;
  }
  if (input.length !== view.wordLength) {
    notify(
      reasonText('wrongLength', host.current?.language, view.wordLength),
      'bad',
    );
    render();
    return;
  }
  dispatchCommand({ type: 'guess', word: input });
}

// ── click / keyboard wiring ────────────────────────────────────────────────

/**
 * Latin layouts send the typed character in event.key. Non-Latin layouts and
 * active IMEs often send the local character (or "Process") instead, so fall
 * back to the physical QWERTY position: KeyC -> c. The on-screen keyboard is
 * QWERTY, which makes the fallback easy to follow.
 */
function normalizeTypedLetter(value: string): string | null {
  const normalized = value
    .replace(/ĳ/g, 'ij')
    .replace(/Ĳ/g, 'ij')
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/Æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return /^[a-z]$/.test(normalized) ? normalized : null;
}

function letterFromKey(event: KeyboardEvent): string | null {
  if (event.key === 'Dead') return null;
  const typed = normalizeTypedLetter(event.key);
  if (typed) return typed;
  const physical = /^Key([A-Z])$/.exec(event.code);
  return physical ? physical[1].toLowerCase() : null;
}

function noteKeyboardFallback(event: KeyboardEvent, letter: string | null): void {
  if (!letter || keyboardLayoutNoticeShown) return;
  if (normalizeTypedLetter(event.key)) return;
  keyboardLayoutNoticeShown = true;
  notify('Non-English keyboard detected. Using QWERTY key positions.', 'info');
  render();
}

function cancelLongPress(): void {
  if (longPressTimer) {
    window.clearTimeout(longPressTimer);
    longPressTimer = undefined;
  }
  longPressTarget = null;
}

document.addEventListener('pointerdown', (event) => {
  pointerHeld += 1;
  if (event.pointerType !== 'touch') return;
  const target = (event.target as Element | null)?.closest<HTMLElement>('[data-tip]');
  if (!target) return;
  cancelLongPress();
  longPressTarget = target;
  longPressStart = { x: event.clientX, y: event.clientY };
  longPressTimer = window.setTimeout(() => {
    longPressTimer = undefined;
    if (!longPressTarget) return;
    showTip(longPressTarget);
    longPressClickGuardUntil = performance.now() + 700;
    longPressTarget = null;
  }, 450);
}, true);

function releasePointer(): void {
  cancelLongPress();
  if (pointerHeld > 0) pointerHeld -= 1;
  if (pointerHeld === 0 && renderQueued) {
    renderQueued = false;
    // Let the click event for this press run before replacing the DOM.
    window.setTimeout(() => render(), 0);
  }
}
window.addEventListener('pointerup', releasePointer, true);
window.addEventListener('pointercancel', releasePointer, true);
window.addEventListener('blur', () => {
  pointerHeld = 0;
  if (renderQueued) {
    renderQueued = false;
    render();
  }
});

app.addEventListener('click', (event) => {
  if (performance.now() < longPressClickGuardUntil) {
    longPressClickGuardUntil = 0;
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  sfx.unlock();
  music.unlock();
  const clickElement = event.target instanceof Element ? event.target : null;
  const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
  const insidePhoneMenu = Boolean(clickElement?.closest('.phone-dropdown'));
  const insidePhoneTopMenu = Boolean(clickElement?.closest('.phone-top-menu'));
  const phoneMenuToggle = Boolean(target?.classList.contains('phone-menu-toggle'));
  const phoneTopMenuToggle = target?.dataset.action === 'toggle-phone-top-menu';
  if (
    isPhoneLayout()
    && (phoneItemsOpen || phoneSpellsOpen || phoneTopMenuOpen)
    && !insidePhoneMenu
    && !insidePhoneTopMenu
    && !phoneMenuToggle
    && !phoneTopMenuToggle
  ) {
    closePhoneMenus();
    if (!target) {
      render();
      return;
    }
  }
  if (!target) {
    if (armedAction) {
      clearArmedAction();
      render();
    }
    return;
  }
  event.preventDefault();
  const action = target.dataset.action;
  if (armedAction && !action?.startsWith('confirm-')) {
    clearArmedAction();
  }
  switch (action) {
    case 'confirm-accept':
      resolveConfirm(true);
      break;
    case 'confirm-cancel':
      resolveConfirm(false);
      break;
    case 'pause':
      closePhoneMenus();
      paused = true;
      lastTick = performance.now();
      music.pause();
      render();
      break;
    case 'resume':
      maybeEnterWavedashFullscreen();
      resumeRun();
      break;
    case 'unpause':
      paused = false;
      lastTick = performance.now();
      music.resume();
      render();
      break;
    case 'sound':
      soundMuted = sfx.toggle();
      render();
      break;
    case 'music-next':
      music.unlock();
      music.cycleTrack();
      render();
      break;
    case 'music-mute':
      music.unlock();
      music.toggleMute();
      render();
      break;
    case 'new-run':
      maybeEnterWavedashFullscreen();
      startNewRun(target.dataset.character);
      break;
    case 'ascension':
      setSelectedAscension(Number(target.dataset.level) || 0);
      selectedAscension = readMeta().selectedAscension;
      render();
      break;
    case 'simple-words':
      setSimpleWords(target.dataset.value === 'on');
      simpleWords = readMeta().simpleWords;
      render();
      break;
    case 'six-mode':
      if (!readMeta().sixModeUnlocked) break;
      setSixMode(target.dataset.value === 'on');
      render();
      break;
    case 'open-language-picker':
      openLanguagePicker();
      break;
    case 'close-language-picker':
      closeLanguagePicker();
      break;
    case 'language': {
      const raw = target.dataset.language;
      selectLanguage(asLanguageCode(raw));
      break;
    }
    case 'choose-partner': {
      const language = target.dataset.language;
      if (language) dispatchCommand({ type: 'choosePartner', language: asLanguageCode(language) });
      break;
    }
    case 'simple-words-yes':
      setSimpleWords(true);
      simpleWords = true;
      simpleWordsPromptDismissed = true;
      render();
      break;
    case 'simple-words-no':
      simpleWordsPromptDismissed = true;
      render();
      break;
    case 'character': {
      const id = target.dataset.id ?? '';
      // Center any thumb or card, locked or not. Only an unlocked character is
      // selected; applyCharacterCarouselSelection enforces that rule.
      centerCharacterCarouselOn(id);
      applyCharacterCarouselSelection(id);
      render();
      break;
    }
    case 'character-prev':
      moveCharacterCarousel(characterCarouselIndex - 1);
      break;
    case 'character-next':
      moveCharacterCarousel(characterCarouselIndex + 1);
      break;
    case 'toggle-character-tip-mute':
      characterTipMute = !characterTipMute;
      render();
      break;
    case 'dismiss-character-tip':
      if (characterTip && characterTipMute) dismissCharacterTip(characterTip);
      characterTip = null;
      characterTipMute = false;
      render();
      break;
    case 'dismiss-unlock':
      nextCharacterUnlock();
      render();
      break;
    case 'toggle-damage-tutorial-mute':
      damageTutorialMute = !damageTutorialMute;
      render();
      break;
    case 'dismiss-damage-tutorial':
      if (damageTutorialMute) dismissDamageTutorial();
      damageTutorialOpen = false;
      damageTutorialMute = false;
      render();
      break;
    case 'tutorial-skip':
      closeTutorial();
      render();
      break;
    case 'tutorial-back':
      advanceTutorial(-1);
      break;
    case 'tutorial-next':
      advanceTutorial(1);
      break;
    case 'replay-tutorial': {
      const kind: TutorialKind = target.dataset.kind === 'curse'
        ? 'curse'
        : target.dataset.kind === 'silver'
          ? 'silver'
          : target.dataset.kind === 'journal'
            ? 'journal'
            : target.dataset.kind === 'menus' ? 'menus' : 'shop';
      tutorial = { kind, step: 0, mode: 'static', replay: true };
      render();
      break;
    }
    case 'help':
      closePhoneMenus();
      screen = 'help';
      lastTick = performance.now();
      render();
      break;
    case 'stats':
      screen = 'stats';
      lastTick = performance.now();
      render();
      break;
    case 'copy-save-code':
      copySaveCode();
      break;
    case 'load-save-code':
      loadSaveCode();
      break;
    case 'back':
      characterTip = null;
      characterTipMute = false;
      screen = host.hasRun ? 'run' : 'title';
      if (!host.hasRun) {
        selectedAscension = readMeta().selectedAscension;
        simpleWords = readMeta().simpleWords;
      }
      paused = false;
      lastTick = performance.now();
      render();
      break;
    case 'title':
      characterTip = null;
      characterTipMute = false;
      screen = 'title';
      selectedAscension = readMeta().selectedAscension;
      simpleWords = readMeta().simpleWords;
      lastTick = performance.now();
      render();
      break;
    case 'abandon':
      closePhoneMenus();
      requestConfirm({
        title: 'Abandon this run?',
        body: 'The save will be wiped.',
        confirmLabel: 'ABANDON RUN',
        cancelLabel: 'KEEP RUNNING',
        danger: true,
        onConfirm: abandonRun,
      });
      break;
    case 'toggle-phone-top-menu': {
      const next = !phoneTopMenuOpen;
      closePhoneMenus();
      phoneTopMenuOpen = next;
      render();
      break;
    }
    case 'toggle-phone-items': {
      const next = !phoneItemsOpen;
      closePhoneMenus();
      phoneItemsOpen = next;
      render();
      break;
    }
    case 'toggle-phone-spells': {
      const next = !phoneSpellsOpen;
      closePhoneMenus();
      phoneSpellsOpen = next;
      render();
      break;
    }
    case 'dismiss-attack-popup':
      dismissAttackPopup();
      render();
      break;
    case 'toggle-spells': {
      const next = !spellsDrawerOpen;
      closeMobileDrawers();
      spellsDrawerOpen = next;
      render();
      break;
    }
    case 'close-spells':
      closeMobileDrawers();
      render();
      break;
    case 'toggle-parrot': {
      const next = !parrotDrawerOpen;
      closeMobileDrawers();
      parrotDrawerOpen = next;
      render();
      break;
    }
    case 'close-parrot':
      closeMobileDrawers();
      render();
      break;
    case 'toggle-necro': {
      const next = !necroDrawerOpen;
      closeMobileDrawers();
      necroDrawerOpen = next;
      render();
      break;
    }
    case 'close-necro':
      closeMobileDrawers();
      render();
      break;
    case 'toggle-list': {
      const next = !listDrawerOpen;
      closeMobileDrawers();
      listDrawerOpen = next;
      render();
      break;
    }
    case 'close-list':
      closeMobileDrawers();
      render();
      break;
    case 'toggle-journal': {
      const next = !journalDrawerOpen;
      closeMobileDrawers();
      journalDrawerOpen = next;
      render();
      break;
    }
    case 'close-journal':
      closeMobileDrawers();
      render();
      break;
    case 'open-journal': {
      const view = host.view();
      const equipped = view?.items.some(
        (item) => item.id === 'the-journal' && item.equipped,
      );
      if (!equipped) break;
      if (view?.phase.kind !== 'round') {
        notify('The journal is blank until the next fight.', 'info');
        break;
      }
      journalModalOpen = true;
      closeMobileDrawers();
      closePhoneMenus();
      render();
      break;
    }
    case 'dismiss-journal':
      journalModalOpen = false;
      render();
      break;
    case 'open-list': {
      const view = host.view();
      const equipped = view?.items.some(
        (item) => item.id === 'the-list-glossary' && item.equipped,
      );
      if (!equipped) break;
      listModalOpen = true;
      listInputValue = view ? listDefaultExcluded(view).join('').toUpperCase() : '';
      closeMobileDrawers();
      closePhoneMenus();
      render();
      app!.querySelector<HTMLInputElement>('[data-list-input]')?.focus();
      break;
    }
    case 'dismiss-list':
      listModalOpen = false;
      render();
      break;
    case 'list-reset': {
      const view = host.view();
      listInputValue = view ? listDefaultExcluded(view).join('').toUpperCase() : '';
      render();
      break;
    }
    case 'claim-victory':
      dispatchCommand({ type: 'claimVictory' });
      break;
    case 'continue':
      dispatchCommand({ type: 'continue' });
      break;
    case 'key':
      addLetter(target.dataset.letter ?? '');
      break;
    case 'del':
      input = input.slice(0, -1);
      render();
      break;
    case 'submit':
      submitGuess();
      break;
    case 'cast':
      closePhoneMenus();
      dispatchCommand({ type: 'castSpell', instance: target.dataset.id ?? '' });
      break;
    case 'use':
      closePhoneMenus();
      dispatchCommand({ type: 'useItem', instance: target.dataset.id ?? '' });
      break;
    case 'buy':
      dispatchCommand({ type: 'buy', offerId: target.dataset.id ?? '' });
      break;
    case 'reroll':
      dispatchCommand({ type: 'reroll' });
      break;
    case 'arm-sell':
      armAction('sell', target.dataset.id ?? '');
      render();
      break;
    case 'confirm-sell': {
      const id = target.dataset.id ?? '';
      if (armedAction?.action === 'sell' && armedAction.id === id) {
        dispatchCommand({ type: 'sell', instance: id });
      }
      break;
    }
    case 'equip':
      dispatchCommand({ type: 'equipItem', instance: target.dataset.id ?? '' });
      break;
    case 'unequip':
      dispatchCommand({ type: 'unequipItem', instance: target.dataset.id ?? '' });
      break;
    case 'choose':
      dispatchCommand({ type: 'choose', optionId: target.dataset.id ?? '' });
      break;
    case 'select-curse':
    case 'curse':
      pendingChoice = { kind: 'curse', id: target.dataset.id ?? '' };
      clearArmedAction();
      render();
      break;
    case 'confirm-curse':
      if (pendingChoice?.kind === 'curse') {
        dispatchCommand({ type: 'chooseCurse', curseId: pendingChoice.id });
      }
      break;
    case 'select-remove-curse':
    case 'remove-curse':
      pendingChoice = { kind: 'remove-curse', id: target.dataset.id ?? '' };
      clearArmedAction();
      render();
      break;
    case 'confirm-remove-curse':
      if (pendingChoice?.kind === 'remove-curse') {
        dispatchCommand({ type: 'removeCurse', curseId: pendingChoice.id });
      }
      break;
    case 'select-reward':
    case 'reward':
      pendingChoice = { kind: 'reward', id: target.dataset.id ?? '' };
      clearArmedAction();
      render();
      break;
    case 'confirm-reward':
      if (pendingChoice?.kind === 'reward') {
        dispatchCommand({ type: 'chooseReward', optionId: pendingChoice.id });
      }
      break;
    case 'select-purge':
    case 'purge':
      pendingChoice = { kind: 'purge', letter: target.dataset.letter ?? '' };
      clearArmedAction();
      render();
      break;
    case 'confirm-purge':
      if (pendingChoice?.kind === 'purge') {
        dispatchCommand({ type: 'purgeLetter', letter: pendingChoice.letter });
      }
      break;
    default:
      break;
  }
});

app.addEventListener('input', (event) => {
  const target = event.target as Element | null;
  const listTarget = target?.closest<HTMLInputElement>('[data-list-input]');
  if (listTarget) {
    listInputValue = listTarget.value.toUpperCase().replace(/[^A-Z]/g, '');
    render();
    return;
  }
  const saveCodeTarget = target?.closest<HTMLTextAreaElement>('[data-save-code-input]');
  if (saveCodeTarget) saveCodeInput = saveCodeTarget.value;
});

// Drag a piece of gear between the slot sockets and the bag in a shop.
app.addEventListener('dragstart', (event) => {
  const chip = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-item]');
  if (!chip) return;
  event.dataTransfer?.setData('text/plain', chip.dataset.item ?? '');
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  chip.classList.add('dragging');
});

app.addEventListener('dragend', (event) => {
  (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-item]')?.classList.remove('dragging');
});

app.addEventListener('dragover', (event) => {
  if ((event.target as HTMLElement | null)?.closest('[data-drop]')) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }
});

app.addEventListener('drop', (event) => {
  const zone = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-drop]');
  if (!zone) return;
  event.preventDefault();
  const instance = event.dataTransfer?.getData('text/plain');
  if (!instance) return;
  if (zone.dataset.drop === 'slot') {
    dispatchCommand({ type: 'equipItem', instance });
  } else {
    dispatchCommand({ type: 'unequipItem', instance });
  }
});

window.addEventListener('keydown', (event) => {
  sfx.unlock();
  music.unlock();
  if (event.target instanceof Element && event.target.closest('[data-save-code-field]')) return;
  if (confirmPrompt) {
    if (event.key === 'Escape' || event.code === 'Escape') {
      event.preventDefault();
      resolveConfirm(false);
      return;
    }
    if (
      event.key === 'Enter'
      || event.code === 'Enter'
      || event.code === 'NumpadEnter'
    ) {
      event.preventDefault();
      resolveConfirm(true);
      return;
    }
    return;
  }
  if (screen !== 'run') return;
  const altGraph = (event.getModifierState?.('AltGraph') ?? false)
    || (event.ctrlKey && event.altKey);
  if (!altGraph && (event.metaKey || event.ctrlKey || event.altKey)) return;
  const view = host.view();
  if (!view) return;
  const letter = letterFromKey(event);

  if (view.partnerPick) {
    const numeric = Number(event.key);
    if (Number.isInteger(numeric) && numeric >= 1 && numeric <= view.partnerPick.options.length) {
      event.preventDefault();
      dispatchCommand({ type: 'choosePartner', language: view.partnerPick.options[numeric - 1] });
      return;
    }
    if (event.key === 'Escape' || event.code === 'Escape') {
      event.preventDefault();
      return;
    }
    if (event.key === 'Tab') {
      const dialog = app?.querySelector<HTMLElement>('[data-partner-picker]');
      if (!dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>('.partner-option:not([disabled])')];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    // Space/Enter fall through so the focused option button can activate.
    return;
  }

  if (journalModalOpen) {
    if (event.key === 'Escape' || event.code === 'Escape') {
      event.preventDefault();
      journalModalOpen = false;
      render();
      return;
    }
  }

  if (listModalOpen) {
    if (event.key === 'Escape' || event.code === 'Escape') {
      event.preventDefault();
      listModalOpen = false;
      render();
      return;
    }
    const inInput = (event.target as Element | null)?.closest?.('[data-list-input]');
    if (inInput) return;
    return;
  }

  if (
    (event.key === 'Escape' || event.code === 'Escape')
    && phoneTopMenuOpen
  ) {
    event.preventDefault();
    phoneTopMenuOpen = false;
    render();
    app?.querySelector<HTMLElement>('[data-action="toggle-phone-top-menu"]')?.focus();
    return;
  }

  if (
    event.key === 'Escape'
    || event.code === 'Escape'
    || event.key === ' '
    || event.code === 'Space'
  ) {
    if (view.phase.kind !== 'over') {
      event.preventDefault();
      paused = !paused;
      lastTick = performance.now();
      if (paused) music.pause();
      else music.resume();
      render();
    }
    return;
  }

  if (paused || tutorial) return;

  noteKeyboardFallback(event, letter);

  if (view.pendingPurge > 0) {
    if (letter) {
      event.preventDefault();
      dispatchCommand({ type: 'purgeLetter', letter });
    }
    return;
  }

  const enter = event.key === 'Enter'
    || event.code === 'Enter'
    || event.code === 'NumpadEnter';
  if (enter && view.phase.kind === 'summary' && view.phase.outcome !== 'died') {
    event.preventDefault();
    dispatchCommand({ type: 'continue' });
    return;
  }

  if (view.phase.kind !== 'round') return;
  if (letter) {
    event.preventDefault();
    addLetter(letter);
  } else if (event.key === 'Backspace' || event.code === 'Backspace') {
    event.preventDefault();
    input = input.slice(0, -1);
    render();
  } else if (
    event.key === 'Enter'
    || event.code === 'Enter'
    || event.code === 'NumpadEnter'
  ) {
    event.preventDefault();
    submitGuess();
  }
});

window.addEventListener('keydown', (event) => {
  if (screen !== 'title' || languagePickerOpen) return;
  const key = event.key === 'ArrowLeft' || event.code === 'ArrowLeft'
    ? 'ArrowLeft'
    : event.key === 'ArrowRight' || event.code === 'ArrowRight'
      ? 'ArrowRight'
      : null;
  if (!key) return;
  const target = event.target as HTMLElement | null;
  if (
    target
    && typeof target.matches === 'function'
    && (target.matches('input, textarea, select') || target.isContentEditable)
  ) {
    return;
  }
  if (!app.querySelector('.character-carousel')) return;
  event.preventDefault();
  moveCharacterCarousel(characterCarouselIndex + (key === 'ArrowRight' ? 1 : -1));
});

window.addEventListener('keydown', (event) => {
  if (!languagePickerOpen) return;
  if (event.key === 'Escape' || event.code === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeLanguagePicker();
    return;
  }
  if (event.key !== 'Tab') return;
  const dialog = app!.querySelector<HTMLElement>('[data-language-dialog]');
  if (!dialog) return;
  const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled])')];
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement as HTMLElement | null;
  if (event.shiftKey) {
    if (active === first || !dialog.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !dialog.contains(active)) {
    event.preventDefault();
    first.focus();
  }
});

window.setInterval(() => {
  const now = performance.now();
  const dt = now - lastTick;
  lastTick = now;
  if (screen !== 'run' || document.hidden || paused || damageTutorialOpen || tutorial) return;
  const view = host.view();
  if (!view || view.phase.kind !== 'round') {
    heartbeatSecond = -1;
    renderCountdown(0, 0);
    return;
  }
  // The clock does not start until the countdown ends.
  if (now < countdownUntil) {
    renderCountdown(view.level, Math.max(1, Math.ceil((countdownUntil - now) / 800)));
    return;
  }
  renderCountdown(0, 0);
  if (view.pendingPurge > 0) return;
  const events = host.dispatch({ type: 'tick', dtMs: dt });
  if (events.length > 0) processEvents(events);

  const current = host.view();
  if (current && current.phase.kind === 'round') {
    const remaining = current.phase.board.remainingMs;
    if (remaining !== null && remaining > 0 && remaining <= 10_000) {
      const second = Math.ceil(remaining / 1_000);
      if (second !== heartbeatSecond) {
        heartbeatSecond = second;
        sfx.play('tick');
      }
    } else {
      heartbeatSecond = -1;
    }
  }
  render();
  syncMobileTimer(host.view());
  syncMobileDamage(host.view());
  syncMobileVitals(host.view());
}, 1_000);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    music.pause();
    if (screen === 'run' && host.view()?.phase.kind !== 'over') {
      paused = true;
      lastTick = performance.now();
      render();
    }
  } else if (!paused) {
    music.resume();
  }
});

// ── rendering ──────────────────────────────────────────────────────────────

const WINDOW_SCROLL_KEY = '@window';

function captureScrollPositions(): Map<string, number> {
  const saved = new Map<string, number>();
  document.querySelectorAll<HTMLElement>('[data-scroll-key]').forEach((element) => {
    const key = element.dataset.scrollKey;
    if (key) saved.set(key, element.scrollTop);
  });
  saved.set(WINDOW_SCROLL_KEY, window.scrollY);
  return saved;
}

function restoreScrollPositions(saved: Map<string, number>): void {
  document.querySelectorAll<HTMLElement>('[data-scroll-key]').forEach((element) => {
    const key = element.dataset.scrollKey;
    const value = key ? saved.get(key) : undefined;
    if (value !== undefined) element.scrollTop = value;
  });
  const windowY = saved.get(WINDOW_SCROLL_KEY);
  if (windowY !== undefined) window.scrollTo(0, windowY);
}

if (typeof window.addEventListener === 'function') {
  window.addEventListener('scroll', updateMobileTimerVisibility, { passive: true });
  window.addEventListener('scroll', updateMobileDamageVisibility, { passive: true });
  window.addEventListener('scroll', updateMobileVitalsVisibility, { passive: true });
  window.addEventListener('scroll', () => {
    if (tutorial?.mode === 'spotlight') positionTutorial();
  }, { passive: true });
  window.addEventListener('resize', () => {
    applyEmbedFit();
    updateMobileTimerVisibility();
    updateMobileDamageVisibility();
    updateMobileVitalsVisibility();
    render();
  }, { passive: true });
}

// Wavedash swallows Escape to leave fullscreen before the game sees the key.
// Re-layout after that exit so HUD, pause, and input stay in the current run
// state instead of a stale viewport. Do not pause or consume input here.
installWavedashFullscreenSync(() => {
  applyEmbedFit();
  updateMobileTimerVisibility();
  updateMobileDamageVisibility();
  updateMobileVitalsVisibility();
  render();
});

let renderedHtml: string | null = null;

function morphKey(node: Node): string | null {
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const element = node as Element;
  const explicit = element.getAttribute('data-morph-key');
  if (explicit) return `morph:${explicit}`;
  if (element.id) return `id:${element.id}`;
  if (element.hasAttribute('data-list-input')) return 'list-input';
  if (element.hasAttribute('data-save-code-input')) return 'save-code-input';
  if (element.hasAttribute('data-save-code-export')) return 'save-code-export';
  const scrollKey = element.getAttribute('data-scroll-key');
  if (scrollKey) return `scroll:${scrollKey}`;
  const mobileItem = element.getAttribute('data-mobile-item');
  if (mobileItem) return `mobile-item:${mobileItem}`;
  const procId = element.getAttribute('data-proc-id');
  if (procId) return `proc:${procId}`;
  return null;
}

function sameNodeShape(a: Node, b: Node): boolean {
  if (a.nodeType !== b.nodeType) return false;
  if (a.nodeType === Node.ELEMENT_NODE) {
    return (a as Element).tagName === (b as Element).tagName;
  }
  return a.nodeName === b.nodeName;
}

function findMorphMatch(start: Node | null, target: Node): Node | null {
  const key = morphKey(target);
  if (key) {
    for (let candidate = start; candidate; candidate = candidate.nextSibling) {
      if (morphKey(candidate) === key) return candidate;
    }
    return null;
  }
  return start && sameNodeShape(start, target) ? start : null;
}

function syncAttributes(oldElement: Element, newElement: Element): void {
  for (let index = oldElement.attributes.length - 1; index >= 0; index -= 1) {
    const name = oldElement.attributes[index].name;
    if (!newElement.hasAttribute(name)) oldElement.removeAttribute(name);
  }
  for (const attribute of Array.from(newElement.attributes)) {
    if (oldElement.getAttribute(attribute.name) !== attribute.value) {
      oldElement.setAttribute(attribute.name, attribute.value);
    }
  }
}

function syncFormControlState(oldElement: Element, newElement: Element): void {
  if (oldElement instanceof HTMLInputElement && newElement instanceof HTMLInputElement) {
    const value = newElement.getAttribute('value') ?? '';
    if (oldElement.value !== value) oldElement.value = value;
    if (
      (oldElement.type === 'checkbox' || oldElement.type === 'radio')
      && oldElement.checked !== newElement.hasAttribute('checked')
    ) {
      oldElement.checked = newElement.hasAttribute('checked');
    }
    return;
  }
  if (oldElement instanceof HTMLTextAreaElement && newElement instanceof HTMLTextAreaElement) {
    if (oldElement.value !== newElement.value) oldElement.value = newElement.value;
    return;
  }
  if (oldElement instanceof HTMLSelectElement && newElement instanceof HTMLSelectElement) {
    if (oldElement.value !== newElement.value) oldElement.value = newElement.value;
  }
}

function morphNode(oldNode: Node, newNode: Node): Node {
  if (oldNode.nodeType !== newNode.nodeType || oldNode.nodeName !== newNode.nodeName) {
    return newNode.cloneNode(true);
  }
  if (oldNode.nodeType === Node.TEXT_NODE || oldNode.nodeType === Node.COMMENT_NODE) {
    if (oldNode.nodeValue !== newNode.nodeValue) oldNode.nodeValue = newNode.nodeValue;
    return oldNode;
  }
  if (oldNode.nodeType !== Node.ELEMENT_NODE) return oldNode;
  syncAttributes(oldNode as Element, newNode as Element);
  syncFormControlState(oldNode as Element, newNode as Element);
  morphChildren(oldNode, newNode);
  return oldNode;
}

function morphChildren(oldParent: Node, newParent: Node): void {
  let oldChild: Node | null = oldParent.firstChild;
  let newChild: Node | null = newParent.firstChild;
  while (newChild) {
    const nextNew = newChild.nextSibling;
    const match = findMorphMatch(oldChild, newChild);
    if (match) {
      if (match !== oldChild) oldParent.insertBefore(match, oldChild);
      const morphed = morphNode(match, newChild);
      if (morphed !== match) oldParent.replaceChild(morphed, match);
      oldChild = morphed.nextSibling;
    } else {
      oldParent.insertBefore(newChild.cloneNode(true), oldChild);
    }
    newChild = nextNew;
  }
  while (oldChild) {
    const nextOld = oldChild.nextSibling;
    oldParent.removeChild(oldChild);
    oldChild = nextOld;
  }
}

function morphApp(html: string): void {
  if (html === renderedHtml) return;
  const template = document.createElement('template');
  template.innerHTML = html;
  morphChildren(app!, template.content);
  renderedHtml = html;
}

function render(): void {
  // A full re-render replaces every button node. Doing that between a pointer
  // press and release swallows the click, so hold renders until the press ends.
  if (pointerHeld > 0) {
    renderQueued = true;
    return;
  }
  const view = host.view();
  if (screen === 'run' && !view) {
    screen = 'title';
    selectedAscension = readMeta().selectedAscension;
    simpleWords = readMeta().simpleWords;
  }
  if (screen !== 'title') {
    dismissIntroSplash();
    cancelTitleFade();
    titleSplashDone = true;
    characterCarouselActive = false;
  }
  const epoch = `${screen}:${view?.phase.kind ?? ''}`;
  const savedScroll = epoch === renderedEpoch ? captureScrollPositions() : null;
  const listInputWasFocused = screen === 'run' && listModalOpen
    && document.activeElement instanceof HTMLInputElement
    && document.activeElement.hasAttribute('data-list-input');
  const listSelection = listInputWasFocused
    ? {
      start: (document.activeElement as HTMLInputElement).selectionStart,
      end: (document.activeElement as HTMLInputElement).selectionEnd,
    }
    : null;
  if (epoch !== renderedEpoch) resetChoiceState();

  const bossMusic = screen === 'run' && Boolean(
    view
    && (
      view.phase.kind === 'bossIntro'
      || ((view.phase.kind === 'round' || view.phase.kind === 'summary') && view.phase.boss)
      || (view.phase.kind === 'reward' && view.phase.boss)
    ),
  );
  music.setBoss(bossMusic);
  if (screen === 'run' && view) music.setLevel(view.level);
  if (screen === 'run' && view) maybeStartTutorial(view);

  let html: string;
  if (screen === 'title') {
    html = renderTitle();
  } else if (screen === 'help') {
    html = renderHelp();
  } else if (screen === 'stats') {
    html = renderStats();
  } else {
    html = renderRun(view as RunView);
  }
  html += noticeHtml();
  if (characterUnlock) html += renderCharacterUnlock();
  if (tutorial) html += renderTutorial();
  html += renderConfirmDialog();
  morphApp(html);
  if (confirmPrompt && !confirmPromptFocused) {
    confirmPromptFocused = true;
    app?.querySelector<HTMLElement>('[data-action="confirm-cancel"]')?.focus();
  } else if (!confirmPrompt) {
    confirmPromptFocused = false;
  }
  if (screen === 'title') restoreCharacterCarousel();
  if (screen === 'run') {
    if (view?.partnerPick) {
      const key = `${view.partnerPick.curse}:${view.partnerPick.options.join(',')}`;
      if (key !== partnerPickerFocusedKey) {
        partnerPickerFocusedKey = key;
        focusPartnerPicker();
      }
    } else {
      partnerPickerFocusedKey = null;
    }
  }
  if (tutorial?.mode === 'spotlight') requestAnimationFrame(positionTutorial);
  if (listInputWasFocused && !tutorial) {
    const next = app!.querySelector<HTMLInputElement>('[data-list-input]');
    if (next) {
      if (next.value !== listInputValue) next.value = listInputValue;
      next.focus();
      if (listSelection && listSelection.start !== null) {
        try {
          next.setSelectionRange(listSelection.start, listSelection.end ?? listSelection.start);
        } catch {
          // Some input types do not support selection; focusing is enough.
        }
      }
    }
  }
  if (epoch !== renderedEpoch) {
    app!.querySelectorAll<HTMLElement>('[data-scroll-key]').forEach((element) => {
      element.scrollTop = 0;
    });
  }
  if (savedScroll) restoreScrollPositions(savedScroll);
  renderedEpoch = epoch;
  syncMobileTimer(screen === 'run' ? view : null);
  syncMobileDamage(screen === 'run' ? (view ?? null) : null);
  syncMobileVitals(screen === 'run' ? (view ?? null) : null);

  const damageId = damageFx?.id ?? 0;
  const overRun = screen === 'run' && view?.phase.kind === 'over';
  if (screen !== 'run' || overRun) {
    if (fxRoot.innerHTML) fxRoot.innerHTML = '';
    damageRendered = 0;
  } else if (damageId !== damageRendered) {
    damageRendered = damageId;
    fxRoot.innerHTML = damageOverlayHtml();
  }

  renderImmunity(screen === 'run' ? view : null);
  renderOpeningShield(screen === 'run' ? view : null);
  const countdownActive = screen === 'run'
    && Boolean(view)
    && view!.phase.kind === 'round'
    && !paused
    && performance.now() < countdownUntil;
  renderCountdown(
    countdownActive ? view!.level : 0,
    countdownActive ? Math.max(1, Math.ceil((countdownUntil - performance.now()) / 800)) : 0,
  );
}

function renderImmunity(view: RunView | null): void {
  const left = view && view.phase.kind === 'round'
    ? view.phase.board.guessImmuneMsLeft
    : 0;
  if (left <= 0) {
    if (immunityActive) {
      immunityRoot.innerHTML = '';
      immunityActive = false;
    }
    return;
  }
  if (!immunityActive) {
    immunityRoot.innerHTML = `
    <div class="immunity-banner" role="status" aria-live="polite">
      <span class="immunity-shield" aria-hidden="true">🛡</span>
      <span class="immunity-word">Immunity!</span>
      <span class="immunity-shield" aria-hidden="true">🛡</span>
      <span class="immunity-timer" aria-hidden="true"><i></i></span>
    </div>`;
    immunityActive = true;
  }
  const bar = immunityRoot.querySelector<HTMLElement>('.immunity-timer i');
  if (!bar) return;
  const ratio = Math.max(0, Math.min(1, left / 4_000));
  bar.style.width = `${(ratio * 100).toFixed(1)}%`;
  bar.style.opacity = `${(0.35 + ratio * 0.65).toFixed(2)}`;
}

function renderOpeningShield(view: RunView | null): void {
  if (!view || view.phase.kind !== 'round') {
    if (openingActive) {
      openingRoot.innerHTML = '';
      openingActive = false;
      openingTotalMs = 0;
    }
    return;
  }
  const left = view.phase.board.shieldMsLeft;
  if (left <= 0) {
    if (openingActive) {
      openingRoot.innerHTML = '';
      openingActive = false;
      openingTotalMs = 0;
    }
    return;
  }

  const headStart = view.items.some((item) => item.id === 'head-start' && item.equipped);
  const total = headStart ? 7_000 : Math.max(1_000, left);
  const label = headStart ? 'Head Start!' : 'Opening Shield!';

  if (!openingActive || total !== openingTotalMs) {
    openingRoot.innerHTML = `
    <div class="immunity-banner opening-banner" role="status" aria-live="polite">
      <span class="immunity-shield" aria-hidden="true">⚡</span>
      <span class="immunity-word">${label}</span>
      <span class="opening-seconds" aria-hidden="true">${Math.ceil(left / 1_000)}s</span>
      <span class="immunity-timer" aria-hidden="true"><i></i></span>
    </div>`;
    openingActive = true;
    openingTotalMs = total;
  }

  const ratio = Math.max(0, Math.min(1, left / openingTotalMs));
  const bar = openingRoot.querySelector<HTMLElement>('.opening-banner .immunity-timer i');
  if (bar) {
    bar.style.width = `${(ratio * 100).toFixed(1)}%`;
    bar.style.opacity = `${(0.35 + ratio * 0.65).toFixed(2)}`;
  }
  const seconds = openingRoot.querySelector<HTMLElement>('.opening-seconds');
  if (seconds) seconds.textContent = `${Math.ceil(left / 1_000)}s`;
}

function noticeHtml(): string {
  if (!notice) return '';
  return `<div class="toast ${notice.kind}" data-morph-key="toast">${escapeHtml(notice.text)}</div>`;
}

function renderCharacterUnlock(): string {
  if (!characterUnlock) return '';
  const def = CHARACTER_BY_ID.get(characterUnlock);
  if (!def) {
    nextCharacterUnlock();
    return '';
  }
  const items = def.items.map((id) => ITEM_BY_ID.get(id)?.name ?? id);
  const curses = def.curses.map((id) => curseName(id, readMeta().language));
  const kit = [
    ...items,
    ...curses,
  ].join(', ');
  return `
  <div class="unlock-overlay" data-morph-key="unlock-overlay" role="dialog" aria-modal="true" aria-labelledby="unlock-title">
    <div class="unlock-card">
      <p class="kicker">NEW CHARACTER UNLOCKED</p>
      <i class="character-portrait unlock-portrait ${characterPortraitClass(def.id)}" aria-hidden="true" style="${characterPortraitStyle(def.id)}"></i>
      <h2 id="unlock-title">${escapeHtml(def.name)}</h2>
      <p class="unlock-tagline">${escapeHtml(def.tagline)}</p>
      <p class="unlock-desc">${escapeHtml(def.description)}</p>
      <div class="unlock-stats">
        <span><b>${def.maxHp}</b> HP</span>
        <span><b>${def.armor}</b> ARMOR</span>
      </div>
      <p class="unlock-kit">${escapeHtml(kit || 'No starting items')}</p>
      <button class="btn primary big" data-action="dismiss-unlock">ADD TO ROSTER</button>
    </div>
  </div>`;
}

// ── keyword tooltips ───────────────────────────────────────────────────────

let tipEl: HTMLDivElement | null = null;
let tipTarget: HTMLElement | null = null;
let damageTipOpen = false;

const DAMAGE_TIP_SELECTOR = '.guess-damage, .board-divider';

/** True while the incoming-damage or multiplier tooltip is on screen. */
function isDamageTooltipOpen(): boolean {
  return damageTipOpen;
}

/** Clear competing damage feedback without re-rendering the page. */
function clearDamageFeedback(): void {
  if (damageTimer) {
    window.clearTimeout(damageTimer);
    damageTimer = undefined;
  }
  if (shakeTimer) {
    window.clearTimeout(shakeTimer);
    shakeTimer = undefined;
  }
  damageFx = null;
  damageRendered = 0;
  fxRoot.innerHTML = '';
  shake = false;
  clearArenaHit();
  app?.querySelector('.shell')?.classList.remove('shake');
}

function ensureTip(): HTMLDivElement {
  if (!tipEl) {
    tipEl = document.createElement('div');
    tipEl.className = 'kw-tooltip';
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
  }
  return tipEl;
}

function showTip(target: HTMLElement): void {
  const text = target.dataset.tip;
  if (!text) return;
  const el = ensureTip();
  tipTarget = target;
  el.textContent = text;
  el.classList.add('visible');
  damageTipOpen = Boolean(target.closest(DAMAGE_TIP_SELECTOR));
  if (damageTipOpen) clearDamageFeedback();

  const rect = target.getBoundingClientRect();
  const size = el.getBoundingClientRect();
  const gap = 10;
  let left = rect.left + rect.width / 2 - size.width / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - size.width - 8));
  let top = rect.top - size.height - gap;
  if (top < 8) top = rect.bottom + gap;
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

function hideTip(): void {
  tipEl?.classList.remove('visible');
  tipTarget = null;
  damageTipOpen = false;
}

document.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') {
    if (
      longPressTarget
      && Math.hypot(event.clientX - longPressStart.x, event.clientY - longPressStart.y) > 8
    ) {
      cancelLongPress();
    }
    return;
  }
  const target = (event.target as Element | null)?.closest<HTMLElement>('[data-tip]');
  if (!target) {
    if (tipTarget) hideTip();
    return;
  }
  if (target !== tipTarget) showTip(target);
});

window.addEventListener('scroll', hideTip, true);
window.addEventListener('resize', hideTip);

document.addEventListener('focusin', (event) => {
  const target = (event.target as Element | null)?.closest<HTMLElement>('[data-tip]');
  if (target) showTip(target);
});
document.addEventListener('focusout', hideTip);

function characterPortraitStyle(characterId: string): string {
  const sprite = characterSprite(characterId);
  return `--portrait:url('${sprite.portrait}')`;
}

function characterPortraitClass(characterId: string): string {
  return CHARACTER_BY_ID.get(characterId)?.sprite ?? 'runner';
}

function allOtherCharactersUnlocked(unlocked: readonly string[]): boolean {
  return CHARACTERS.every((character) => (
    character.retired
    || HIDE_UNTIL_ROSTER_COMPLETE.has(character.id)
    || unlocked.includes(character.id)
  ));
}

function characterHiddenFromSelect(id: string, unlocked: readonly string[]): boolean {
  return HIDE_UNTIL_ROSTER_COMPLETE.has(id) && !allOtherCharactersUnlocked(unlocked);
}

function characterCarouselRoster(unlocked: readonly string[] = readMeta().characters): CharacterDef[] {
  return CHARACTER_PICKER_ORDER
    .map((id) => CHARACTER_BY_ID.get(id))
    .filter((character): character is CharacterDef => (
      character !== undefined
      && !character.retired
      && !characterHiddenFromSelect(character.id, unlocked)
    ));
}

function characterCarouselIndexOf(id: string): number {
  const index = characterCarouselRoster().findIndex((character) => character.id === id);
  return index < 0 ? 0 : index;
}

function applyCharacterCarouselSelection(id: string): void {
  // Selection rule: only an unlocked centered card becomes selected. A locked
  // card may be centered, but the header and .active stay on the last unlocked
  // character, and NEW RUN still starts as that character. Clicking an unlocked
  // card selects it and also re-centers the carousel.
  if (!readMeta().characters.includes(id)) return;
  selectedCharacter = id;
  const tipId = id === 'pathfinder' || id === 'purgamist' ? id : null;
  characterTip = tipId && !readMeta().dismissedCharacterTips.includes(tipId) ? tipId : null;
  characterTipMute = false;
}

function moveCharacterCarousel(index: number): void {
  const roster = characterCarouselRoster();
  if (roster.length === 0) return;
  const next = ((index % roster.length) + roster.length) % roster.length;
  if (next === characterCarouselIndex) return;
  characterCarouselIndex = next;
  applyCharacterCarouselSelection(roster[next].id);
  render();
}

function centerCharacterCarouselOn(id: string): void {
  characterCarouselIndex = characterCarouselIndexOf(id);
}

function carouselIndexFromScroll(): number | null {
  const viewport = app!.querySelector<HTMLElement>('[data-carousel-scroller]');
  const cards = [...app!.querySelectorAll<HTMLElement>('.character-card')];
  if (!viewport || cards.length === 0) return null;
  const rect = viewport.getBoundingClientRect();
  if (rect.width === 0) return null;
  const center = rect.left + rect.width / 2;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  cards.forEach((card, index) => {
    const cardRect = card.getBoundingClientRect();
    const distance = Math.abs(cardRect.left + cardRect.width / 2 - center);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

let carouselScrollTimer: number | undefined;

function syncCharacterCarouselFromScroll(): void {
  if (screen !== 'title') return;
  const index = carouselIndexFromScroll();
  if (index !== null) moveCharacterCarousel(index);
}

function restoreCharacterCarousel(): void {
  const strip = app!.querySelector<HTMLElement>('[data-character-strip]');
  const thumb = strip?.querySelectorAll<HTMLElement>('.character-strip-thumb')[characterCarouselIndex];
  if (strip && thumb) {
    const stripRect = strip.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    if (stripRect.width > 0 && thumbRect.width > 0) {
      const left = strip.scrollLeft
        + (thumbRect.left - stripRect.left)
        - (stripRect.width - thumbRect.width) / 2;
      const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
      if (typeof strip.scrollTo === 'function') {
        strip.scrollTo({ left, behavior });
      } else {
        strip.scrollLeft = left;
      }
      return;
    }
  }
  const viewport = app!.querySelector<HTMLElement>('[data-carousel-scroller]');
  if (!viewport) return;
  const card = viewport.querySelectorAll<HTMLElement>('.character-card')[characterCarouselIndex];
  if (!card) return;
  const viewportRect = viewport.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  if (viewportRect.width === 0 || cardRect.width === 0) return;
  const left = viewport.scrollLeft
    + (cardRect.left - viewportRect.left)
    - (viewportRect.width - cardRect.width) / 2;
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof viewport.scrollTo === 'function') {
    viewport.scrollTo({ left, behavior });
  } else {
    viewport.scrollLeft = left;
  }
}

app.addEventListener('scroll', (event) => {
  const target = event.target as Element | null;
  if (!target?.matches?.('[data-carousel-scroller]')) return;
  if (carouselScrollTimer !== undefined) window.clearTimeout(carouselScrollTimer);
  carouselScrollTimer = window.setTimeout(() => {
    carouselScrollTimer = undefined;
    syncCharacterCarouselFromScroll();
  }, 140);
}, true);

function characterKitText(character: CharacterDef, language: ReturnType<typeof readMeta>['language']): string {
  const items = character.items
    .map((id) => ITEM_BY_ID.get(id)?.name ?? id);
  const curses = character.curses
    .map((id) => curseName(id, language));
  const foods = (character.startingFoods ?? [])
    .map((id) => `${FOOD_BY_ID.get(id)?.name ?? id} food`);
  return [...items, ...curses, ...foods].join(', ');
}

function characterHeroArt(character: CharacterDef): string {
  const painted = portraitUrl(character.id);
  if (painted) {
    return `<img class="character-hero-art painted" src="${painted}" alt="" draggable="false" />`;
  }
  return `<i class="character-hero-art sprite ${characterPortraitClass(character.id)}" aria-hidden="true" style="--art:url('${characterSprite(character.id).portrait}')"></i>`;
}

function characterStripArt(character: CharacterDef): string {
  const painted = portraitUrl(character.id);
  if (painted) {
    return `<i class="character-strip-art painted" aria-hidden="true" style="--art:url('${painted}')"></i>`;
  }
  return `<i class="character-strip-art sprite ${characterPortraitClass(character.id)}" aria-hidden="true" style="--art:url('${characterSprite(character.id).portrait}')"></i>`;
}

function renderPortraitPicker(roster: CharacterDef[], meta: ReturnType<typeof readMeta>): string {
  const index = characterCarouselIndex;
  const character = roster[index];
  const locked = !meta.characters.includes(character.id);
  const kit = characterKitText(character, meta.language);
  return `
  <div class="character-portrait-picker">
    <div class="character-hero ${locked ? 'locked' : ''}" data-id="${escapeHtml(character.id)}">
      ${characterHeroArt(character)}
      ${locked ? '<span class="character-lock-badge">LOCKED</span>' : ''}
    </div>
    <div class="character-hero-info">
      <div class="character-hero-name-row">
        <h3 class="character-hero-name">${escapeHtml(character.name)}</h3>
        <span class="character-hero-stats">${character.maxHp} HP · ${character.armor} ARMOR</span>
      </div>
      <p class="character-hero-tagline">${escapeHtml(character.tagline)}</p>
      ${locked
        ? `<p class="character-hero-kit locked">${escapeHtml(character.unlockHint ?? 'Locked')}</p>`
        : `<p class="character-hero-kit">${escapeHtml(kit || 'No starting items')}</p>`}
    </div>
    <div class="character-strip" data-character-strip role="tablist" aria-label="Character portraits">
      ${roster.map((thumb, thumbIndex) => {
        const thumbLocked = !meta.characters.includes(thumb.id);
        const active = thumbIndex === index;
        return `<button type="button" class="character-strip-thumb ${active ? 'active is-centered' : ''} ${thumbLocked ? 'locked' : ''}" data-action="character" data-id="${escapeHtml(thumb.id)}" role="tab" aria-selected="${active}" aria-label="Show ${escapeHtml(thumb.name)}" title="${escapeHtml(thumb.name)}${thumbLocked ? ` — ${escapeHtml(thumb.unlockHint ?? 'Locked')}` : ''}">
          ${characterStripArt(thumb)}
          <span class="character-strip-name">${escapeHtml(thumb.name)}</span>
        </button>`;
      }).join('')}
    </div>
    <div class="character-portrait-arrows">
      <button type="button" class="btn tiny ghost" data-action="character-prev" aria-label="Previous character">‹ PREV</button>
      <button type="button" class="btn tiny ghost" data-action="character-next" aria-label="Next character">NEXT ›</button>
    </div>
  </div>`;
}

function renderCharacterPicker(meta: ReturnType<typeof readMeta>): string {
  if (meta.characters.length <= 1) return '';
  let resetSelection = false;
  if (
    !meta.characters.includes(selectedCharacter)
    || CHARACTER_BY_ID.get(selectedCharacter)?.retired
    || characterHiddenFromSelect(selectedCharacter, meta.characters)
  ) {
    selectedCharacter = 'runner';
    resetSelection = true;
  }
  const roster = characterCarouselRoster(meta.characters);
  if (!characterCarouselActive || resetSelection) {
    characterCarouselActive = true;
    characterCarouselIndex = characterCarouselIndexOf(selectedCharacter);
  }
  if (characterCarouselIndex >= roster.length) {
    characterCarouselIndex = 0;
  }
  return `
  <div class="character-picker">
    <div class="character-head">
      <span class="panel-kicker">CHARACTER</span>
      <span class="character-current">${escapeHtml(CHARACTER_BY_ID.get(selectedCharacter)?.name ?? 'The Soldier')}</span>
    </div>
    <div class="character-carousel">
      <div class="character-grid" data-carousel-scroller>
        ${roster.map((character, index) => {
          const locked = !meta.characters.includes(character.id);
          const kit = characterKitText(character, meta.language);
          return `<button class="character-card ${character.id === selectedCharacter ? 'active' : ''} ${index === characterCarouselIndex ? 'is-centered' : ''} ${locked ? 'locked' : ''}" data-action="character" data-id="${escapeHtml(character.id)}" data-slide-index="${index}" ${locked ? 'disabled' : ''}>
            <i class="character-portrait ${characterPortraitClass(character.id)}" aria-hidden="true" style="${characterPortraitStyle(character.id)}"></i>
            <span class="character-name">${escapeHtml(character.name)}</span>
            <span class="character-tagline">${escapeHtml(character.tagline)}</span>
            <span class="character-stats">${character.maxHp} HP · ${character.armor} ARMOR</span>
            ${locked
              ? `<span class="character-lock">${escapeHtml(character.unlockHint ?? 'Locked')}</span>`
              : `<span class="character-kit">${escapeHtml(kit || 'No starting items')}</span>`}
          </button>`;
        }).join('')}
      </div>
    </div>
    ${renderPortraitPicker(roster, meta)}
  </div>`;
}

const CHARACTER_TIPS: Record<string, { kicker: string; title: string; lines: string[] }> = {
  pathfinder: {
    kicker: 'PATHFINDER TIP',
    title: 'Spam first, solve later.',
    lines: [
      'For players who like to open with four covering words, then solve from what is left.',
      'Spam four words that cover 20 letters. The blacklist blocks repeats, so vary your spam words.',
      'Try TUBES-WINDY-CHAMP-BLING or GATED-FORKS-IMPLY-BUNCH.',
    ],
  },
  purgamist: {
    kicker: 'PURGAMIST TIP',
    title: 'Scrub the alphabet clean.',
    lines: [
      'The Soapstone erases a random letter whenever you rest at an inn, or you can use it twice to erase letters of your choice.',
      'Purge A, E, I, O and U: only 14 dictionary words remain, all with Y as the vowel.',
    ],
  },
};

function renderCharacterTip(): string {
  const tip = characterTip ? CHARACTER_TIPS[characterTip] : undefined;
  if (!tip) return '';
  return `
  <div class="modal character-tip-modal" data-morph-key="character-tip">
    <div class="modal-card">
      <p class="panel-kicker">${escapeHtml(tip.kicker)}</p>
      <h2>${escapeHtml(tip.title)}</h2>
      ${tip.lines.map((line) => `<p class="muted">${escapeHtml(line)}</p>`).join('')}
      <button class="tutorial-check ${characterTipMute ? 'checked' : ''}" data-action="toggle-character-tip-mute" role="checkbox" aria-checked="${characterTipMute}">
        <span class="tutorial-box" aria-hidden="true">${characterTipMute ? '✓' : ''}</span>
        Don't remind me
      </button>
      <button class="btn primary big" data-action="dismiss-character-tip">GOT IT</button>
    </div>
  </div>`;
}

function clearTitleFadeTimer(): void {
  if (titleFadeTimer !== null) {
    window.clearTimeout(titleFadeTimer);
    titleFadeTimer = null;
  }
}

function removeTitleSkipListeners(): void {
  titleSkipCleanup?.();
  titleSkipCleanup = null;
}

function cancelTitleFade(): void {
  clearTitleFadeTimer();
  removeTitleSkipListeners();
}

function enterTitleMenu(): void {
  if (titleSplashDone) return;
  titleSplashDone = true;
  titleFadeStarted = true;
  cancelTitleFade();
  render();
}

function installTitleSkipListeners(): void {
  if (titleSkipCleanup) return;
  const onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Escape') return;
    enterTitleMenu();
  };
  const onClick = (): void => {
    enterTitleMenu();
  };
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('click', onClick);
  titleSkipCleanup = () => {
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('click', onClick);
  };
}

function beginTitleFade(): void {
  if (screen !== 'title' || titleSplashDone || titleFadeStarted) return;
  titleFadeStarted = true;
  dismissIntroSplash();
  render();
  installTitleSkipListeners();
  clearTitleFadeTimer();
  titleFadeTimer = window.setTimeout(() => {
    titleFadeTimer = null;
    enterTitleMenu();
  }, TITLE_FADE_TO_MENU_MS);
}

function beginTitleSplash(): void {
  if (titleSplashDone || titleFadeStarted) return;
  music.startTitle();
  startIntroSplash({ onFlashEnd: beginTitleFade });
}

function renderLanguageDialog(language: LanguageCode): string {
  if (!languagePickerOpen) return '';
  return `
  <div class="language-dialog" data-language-dialog>
    <div class="language-dialog-backdrop" data-action="close-language-picker"></div>
    <section class="language-dialog-card" role="dialog" aria-modal="true" aria-labelledby="language-dialog-title" aria-describedby="language-dialog-desc">
      <button class="btn tiny ghost language-dialog-close" data-action="close-language-picker" aria-label="Close language selector">✕</button>
      <p class="kicker" id="language-dialog-title">LANGUAGE</p>
      <p class="language-dialog-desc" id="language-dialog-desc">Spanish, Portuguese, Dutch, German, French and Italian are in beta. Answers use plain a-z; other text stays English.</p>
      <div class="language-options" role="radiogroup" aria-labelledby="language-dialog-title">
        ${SUPPORTED_LANGUAGES.map((code) => {
          const active = language === code;
          return `
            <button class="btn language-option${active ? ' selected' : ''}" data-action="language" data-language="${code}" role="radio" aria-checked="${active}">
              <span class="language-option-name">${LANGUAGE_OPTION_LABELS[code]}</span>
              ${active ? '<span class="language-option-check" aria-hidden="true">✓</span>' : ''}
            </button>`;
        }).join('')}
      </div>
    </section>
  </div>`;
}

function partnerPickerCopy(
  title: 'second' | 'third',
  language: LanguageCode,
): { heading: string; description: string } {
  const second = title === 'second';
  if (language === 'de') {
    return second
      ? {
        heading: 'Wähle eine zweite Sprache',
        description: 'Geheime Wörter und akzeptierte Vermutungen nutzen deine Startsprache plus diese Partnersprache. Nicht-englische Partner nutzen ihre 1.000 häufigsten Antworten.',
      }
      : {
        heading: 'Wähle eine dritte Sprache',
        description: 'Geheime Wörter und akzeptierte Vermutungen nutzen deine Startsprache plus beide Partnersprachen. Nicht-englische Partner nutzen ihre 1.000 häufigsten Antworten.',
      };
  }
  if (language === 'nl') {
    return second
      ? {
        heading: 'Kies een tweede taal',
        description: 'Geheime woorden en geaccepteerde gissingen gebruiken je rentaal plus deze partnertaal. Niet-Engelse partners gebruiken hun 1.000 meest voorkomende antwoorden.',
      }
      : {
        heading: 'Kies een derde taal',
        description: 'Geheime woorden en geaccepteerde gissingen gebruiken je rentaal plus beide partnertalen. Niet-Engelse partners gebruiken hun 1.000 meest voorkomende antwoorden.',
      };
  }
  if (language === 'es') {
    return second
      ? {
        heading: 'Elige un segundo idioma',
        description: 'Las respuestas secretas y las conjeturas aceptadas usarán tu idioma de partida más este idioma asociado. Los socios que no son inglés usan sus 1.000 respuestas más comunes.',
      }
      : {
        heading: 'Elige un tercer idioma',
        description: 'Las respuestas secretas y las conjeturas aceptadas usarán tu idioma de partida más ambos idiomas asociados. Los socios que no son inglés usan sus 1.000 respuestas más comunes.',
      };
  }
  if (language === 'pt') {
    return second
      ? {
        heading: 'Escolha um segundo idioma',
        description: 'As respostas secretas e os palpites aceitos usarão o seu idioma de corrida mais este idioma parceiro. Parceiros que não são inglês usam as suas 1.000 respostas mais comuns.',
      }
      : {
        heading: 'Escolha um terceiro idioma',
        description: 'As respostas secretas e os palpites aceitos usarão o seu idioma de corrida mais ambos os idiomas parceiros. Parceiros que não são inglês usam as suas 1.000 respostas mais comuns.',
      };
  }
  if (language === 'it') {
    return second
      ? {
        heading: 'Scegli una seconda lingua',
        description: 'Le risposte segrete e le ipotesi accettate useranno la tua lingua di gioco più questa lingua partner. I partner non inglesi usano le loro 1.000 risposte più comuni.',
      }
      : {
        heading: 'Scegli una terza lingua',
        description: 'Le risposte segrete e le ipotesi accettate useranno la tua lingua di gioco più entrambe le lingue partner. I partner non inglesi usano le loro 1.000 risposte più comuni.',
      };
  }
  if (language === 'fr') {
    return second
      ? {
        heading: 'Choisis une deuxième langue',
        description: 'Les réponses secrètes et les propositions acceptées utiliseront ta langue de partie plus cette langue partenaire. Les partenaires non anglais utilisent leurs 1 000 réponses les plus courantes.',
      }
      : {
        heading: 'Choisis une troisième langue',
        description: 'Les réponses secrètes et les propositions acceptées utiliseront ta langue de partie plus les deux langues partenaires. Les partenaires non anglais utilisent leurs 1 000 réponses les plus courantes.',
      };
  }
  return second
    ? {
      heading: 'Choose a second language',
      description: 'Secrets and accepted guesses will use your run language plus this partner language. Non-English partners use their 1,000 most common answers.',
    }
    : {
      heading: 'Choose a third language',
      description: 'Secrets and accepted guesses will use your run language plus both partner languages. Non-English partners use their 1,000 most common answers.',
    };
}

function renderPartnerPicker(view: RunView): string {
  const pick = view.partnerPick;
  if (!pick) return '';
  const copy = partnerPickerCopy(pick.title, view.language);
  return `
  <div class="language-dialog partner-dialog" data-partner-picker>
    <div class="language-dialog-backdrop" aria-hidden="true"></div>
    <section class="language-dialog-card partner-dialog-card" role="dialog" aria-modal="true" aria-labelledby="partner-dialog-title" aria-describedby="partner-dialog-desc">
      <p class="kicker" id="partner-dialog-title">CURSE PARTNER</p>
      <h2 class="partner-dialog-heading">${escapeHtml(copy.heading)}</h2>
      <p class="language-dialog-desc" id="partner-dialog-desc">${escapeHtml(copy.description)}</p>
      <div class="language-options" role="radiogroup" aria-labelledby="partner-dialog-title">
        ${pick.options.map((code, index) => `
          <button class="btn language-option partner-option" data-action="choose-partner" data-language="${code}" role="radio" aria-checked="false">
            <span class="partner-option-key" aria-hidden="true">${index + 1}</span>
            <span class="language-option-name">${LANGUAGE_OPTION_LABELS[code]}</span>
          </button>`).join('')}
      </div>
    </section>
  </div>`;
}

function focusPartnerPicker(): void {
  const dialog = app?.querySelector<HTMLElement>('[data-partner-picker]');
  if (!dialog) return;
  dialog.querySelector<HTMLElement>('.partner-option')?.focus();
}

function renderTitle(): string {
  const meta = readMeta();
  const saved = hasSave();
  const unlocked = Math.max(0, Math.min(ASCENSION_MAX, meta.ascension));
  const cleared = new Set(meta.ascensionClears[selectedCharacter] ?? []);
  const ascensionPicker = unlocked > 0
    ? `<div class="ascension-picker">
        <div class="ascension-head">
          <span class="panel-kicker">ASCENSION</span>
          <span class="ascension-current">${selectedAscension === 0 ? 'OFF' : `LEVEL ${selectedAscension}`}</span>
        </div>
        <div class="ascension-levels">
          ${Array.from({ length: Math.min(ASCENSION_MAX, unlocked) + 1 }, (_, level) => {
            const beaten = cleared.has(level);
            return `
            <button class="ascension-btn ${level === selectedAscension ? 'active' : ''} ${beaten ? 'beaten' : ''}" data-action="ascension" data-level="${level}"${beaten ? ' title="Cleared with this character"' : ''}>${level === 0 ? 'OFF' : level}</button>
          `;
          }).join('')}
        </div>
        <p class="ascension-note">${escapeHtml(ascensionSummary(selectedAscension))}</p>
      </div>`
    : '';
  const characterPicker = renderCharacterPicker(meta);
  const simpleWordsAvailable = meta.simpleWordsUnlocked && meta.language === 'en';
  const simpleWordsRow = simpleWordsAvailable
    ? `<div class="mode-row" data-mode="simple-words">
        <div class="mode-copy">
          <span class="mode-name">SIMPLE WORDS</span>
          <span class="mode-state">${simpleWords ? 'ON' : 'OFF'}</span>
        </div>
        <div class="ascension-levels mode-levels">
          <button class="ascension-btn ${simpleWords ? 'active' : ''}" data-action="simple-words" data-value="on">ON</button>
          <button class="ascension-btn ${simpleWords ? '' : 'active'}" data-action="simple-words" data-value="off">OFF</button>
        </div>
      </div>`
    : '';
  const sixModeAvailable = meta.sixModeUnlocked;
  const sixModeOn = sixModeAvailable && meta.sixMode;
  const sixModeRow = sixModeAvailable
    ? `<div class="mode-row" data-mode="six-mode">
        <div class="mode-copy">
          <span class="mode-name">6-MODE</span>
          <span class="mode-state">${sixModeOn ? 'ON' : 'OFF'}</span>
        </div>
        <div class="ascension-levels mode-levels">
          <button class="ascension-btn ${sixModeOn ? 'active' : ''}" data-action="six-mode" data-value="on">ON</button>
          <button class="ascension-btn ${sixModeOn ? '' : 'active'}" data-action="six-mode" data-value="off">OFF</button>
        </div>
      </div>`
    : '';
  const modeNote = simpleWordsAvailable && sixModeAvailable
    ? `Simple Words skips ${simpleWords ? '627' : '600+'} rare, irregular and loanword answers. 6-MODE makes every new run use six-letter puzzles.`
    : simpleWordsAvailable
      ? `Simple Words skips ${simpleWords ? '627' : '600+'} rare, irregular and loanword answers.`
      : sixModeAvailable
        ? 'Every new run uses six-letter puzzles. Hexile also adds 50% six-letter puzzles during normal runs.'
        : '';
  const hasModeOptions = Boolean(simpleWordsRow || sixModeRow);
  const modePicker = hasModeOptions
    ? `<div class="mode-picker ${(simpleWordsAvailable && simpleWords) || sixModeOn ? 'active' : ''}">
      <div class="ascension-head">
        <span class="panel-kicker">RUN OPTIONS</span>
      </div>
      ${simpleWordsRow}
      ${sixModeRow}
      ${modeNote ? `<p class="ascension-note">${modeNote}</p>` : ''}
    </div>`
    : '';
  const optionCount = (ascensionPicker ? 1 : 0) + (modePicker ? 1 : 0);
  const titleOptions = optionCount > 0
    ? `<div class="title-options ${optionCount === 1 ? 'single' : ''}">
    ${ascensionPicker}
    ${modePicker}
  </div>`
    : '';
  const simpleWordsBlocked = meta.language === 'en'
    && simpleWords
    && SIMPLE_WORDS_BLOCKED_CHARACTERS.has(selectedCharacter)
    ? '<p class="simple-words-blocked">Simple Words cannot be used with this character. Turn it off to start.</p>'
    : '';

  return `
  <div class="title-screen ${titleSplashDone ? 'loaded' : titleFadeStarted ? 'splash' : 'pending'}">
    <div class="title-music">${renderMusicControls()}</div>
    <div class="title-splash">
      <div class="title-mark" aria-hidden="true">
        <span class="ring r1"></span>
        <span class="ring r2"></span>
        <span class="ring r3"></span>
        <span class="mark-letter">B</span>
      </div>
      <p class="kicker">A WORD ROGUELIKE</p>
      <h1 class="logo">BLACK<span>LIST</span></h1>
      <p class="tagline">Every curse is a choice. Every word is a way through.</p>
    </div>
    <div class="title-card">
      <div class="title-actions">
        <button class="btn primary big" data-action="new-run">NEW RUN</button>
        ${saved ? `<button class="btn big" data-action="resume">CONTINUE</button>` : ''}
        <button class="btn ghost big" data-action="help">HOW TO PLAY</button>
        <button class="btn ghost big" data-action="stats">STATS</button>
        <button class="btn ghost big language-trigger" data-action="open-language-picker" aria-haspopup="dialog" aria-expanded="${languagePickerOpen}" aria-label="Language: ${LANGUAGE_OPTION_LABELS[meta.language]}" title="Language: ${languageDescription(meta.language)}">
          <span class="language-trigger-word" aria-hidden="true">LANG</span>
          <span class="language-trigger-code">${LANGUAGE_SHORT_LABELS[meta.language]}</span>
        </button>
      </div>
      ${titleOptions}
      ${simpleWordsBlocked}
      ${characterPicker}
    </div>
    <p class="title-foot">BLACKLIST · v0.1 · a pure-core word roguelike</p>
  </div>
  ${renderLanguageDialog(meta.language)}
  ${renderCharacterTip()}`;
}

function renderHelp(): string {
  return `
  <div class="help-screen">
    <div class="help-head">
      <button class="btn tiny ghost" data-action="back">← BACK</button>
      <p class="kicker">FIELD MANUAL</p>
      <h1>How to play</h1>
      <p class="tagline">Solve the word. Pay for every guess past the first. Do not run out of time or health.</p>
    </div>
    <div class="rules-grid">
      <article class="rule-card">
        <h3>The run</h3>
        <p>Twenty-four floors. The loop cycles <b>fight → shop → fight → curse</b>; fights, shops and curses each count as a floor, while events happen between floors and do not. Floor 15 is the <b>Miniboss</b>: see the intro, draft <b>1 curse</b>, then beat two words to gain a slot and a full heal, then choose one reward. Floor 22 is the last shop. Floor 23 shows the <b>Floor Boss</b> card, then the final three curse drafts, then the fight. Floor 24 is the <b>Mysterious Room</b>: claim victory. The counter stays at /24.</p>
      </article>
      <article class="rule-card">
        <h3>Damage</h3>
        <p>Your first guess each round is free. Every wrong guess after that is a <b>Hit (HP damage)</b>. Damage starts at <b>3</b>, plus bonuses from curses, bosses and items. Starting curses count toward curse damage, but subtract <b>1</b> per starting stack on the same layer, before multipliers. The first five guesses use a ×1 multiplier; from the <b>6th guess</b> on, damage is multiplied by the guess number minus 4. Armor soaks it first. A correct guess never hurts you, and autoguesses are always free. Autoguesses fit the row: a short word leaves a blank cell at the front, a long word is cut (the last letter, or the first if that makes a real word). Blanks and cut letters reveal nothing. The 20th guess solves the round automatically before it deals damage.</p>
      </article>
      <article class="rule-card">
        <h3>Armor</h3>
        <p>Armor is a pool of damage reduction. Each point soaks one point of an incoming hit before HP is touched. The pool refills at the start of every round.</p>
      </article>
      <article class="rule-card">
        <h3>The clock</h3>
        <p>There is no clock until you take <b>The Clock</b> curse. The first stack gives 5:00; each later stack cuts 40%. Reveal-time items show a count-up timer, while clock rounds show a count-down. If the clock reaches zero, the run ends immediately, even if armor remains.</p>
      </article>
      <article class="rule-card">
        <h3>Curses</h3>
        <p>Curses are permanent burdens: once taken, they stay for the rest of the run and make the climb harder. Vision curses hide tiles or letters; others change damage, shops, healing, slots, HP, gold or the clock. Some stack; boolean vision curses are one copy each. <b>Counter-Intelligence</b> shows correct/misplaced counts after the first vision curse.</p>
      </article>
      <article class="rule-card">
        <h3>Words you will see</h3>
        <p><b>Autocast</b>: the item casts a spell immediately and for free. It never enters your spell list, but it still counts as a spell cast. <b>Autoguess</b>: a free guess from an item or Phone a Friend. It never deals damage and does not spend a free guess, but it does add to the round's guess count. <b>Player guess</b>: manual guess only. <b>Reveal</b>: a guaranteed yellow letter. <b>Learn</b>: a letter that may be present or absent. <b>Rule Out</b>: a letter guaranteed not to be in the word.</p>
      </article>
      ${activeLanguage() === 'de' ? `<article class="rule-card">
        <h3>German letters</h3>
        <p>Ä, Ö and Ü count as A, O and U. ß counts as two letters (SS).</p>
      </article>` : ''}
      ${activeLanguage() === 'fr' ? `<article class="rule-card">
        <h3>French letters</h3>
        <p>Accents fold to their base letters. The ligatures œ and æ count as two letters (OE and AE).</p>
      </article>` : ''}
      ${activeLanguage() === 'it' ? `<article class="rule-card">
        <h3>Italian letters</h3>
        <p>Accents fold to their base letters (à/á to A, è/é to E, ì/í to I, ò/ó to O, ù/ú to U).</p>
      </article>` : ''}
      <article class="rule-card">
        <h3>Items & spells</h3>
        <p>Items work only while equipped. Spells stack. <b>Time Warp is gone</b>; Time Freeze stops the clock, or makes the next guess free when there is no clock. Time-based foods and remaining-time items are gated until The Clock is taken.</p>
      </article>
      <article class="rule-card">
        <h3>Ascension</h3>
        <p>Ascension drafts extra curses <b>before the run starts</b>. A1 drafts one, A2 drafts two, and higher levels draft more, up to A20.</p>
      </article>
      <article class="rule-card">
        <h3>Controls</h3>
        <p>Type letters, <b>Backspace</b> to delete, <b>Enter</b> to submit. <b>Space</b> or <b>Esc</b> pauses. Click the <b>MUSIC</b> name to cycle tracks; the mute button is separate. More Power only plays for bosses. Non-English keyboard layouts use the physical QWERTY key positions.</p>
      </article>
    </div>
    <div class="help-tutorials">
      <p class="panel-kicker">TUTORIALS</p>
      <p class="muted">Replay the first-run explanations.</p>
      <div class="help-tutorial-actions">
        <button class="btn" data-action="replay-tutorial" data-kind="shop">SHOP &amp; INVENTORY</button>
        <button class="btn" data-action="replay-tutorial" data-kind="curse">CURSE DRAFTING</button>
        <button class="btn" data-action="replay-tutorial" data-kind="silver">SILVER TILES</button>
        <button class="btn" data-action="replay-tutorial" data-kind="journal">THE JOURNAL</button>
        ${isPhoneLayout() ? '<button class="btn" data-action="replay-tutorial" data-kind="menus">ITEMS &amp; SPELLS</button>' : ''}
      </div>
    </div>
    <div class="help-actions">
      <button class="btn primary" data-action="back">GOT IT</button>
    </div>
  </div>`;
}

function renderMusicControls(): string {
  return `
  <div class="music-controls ${music.bossActive ? 'boss' : ''}" title="Music: ${escapeHtml(music.currentName)}">
    <span class="music-kicker">MUSIC</span>
    <button class="music-now" data-action="music-next" title="Click to change track">${escapeHtml(music.currentName)}</button>
    ${music.bossActive ? '<span class="music-boss">BOSS</span>' : ''}
    <button class="btn tiny ghost music-mute" data-action="music-mute" title="${music.mutedState ? 'Unmute music' : 'Mute music'}" aria-label="${music.mutedState ? 'Unmute music' : 'Mute music'}">${music.mutedState ? '🔇' : '🎵'}</button>
  </div>`;
}

function topEntries(counts: Record<string, number>, limit = 5): Array<[string, number]> {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

function copySaveCode(): void {
  const code = generateSaveCode();
  const fallback = (): void => {
    saveCodeStatus = {
      tone: 'info',
      text: 'Clipboard access is unavailable. The code is selected; copy it manually.',
    };
    render();
    const field = app?.querySelector<HTMLTextAreaElement>('[data-save-code-export]');
    field?.focus();
    field?.select();
  };
  if (!navigator.clipboard?.writeText) {
    fallback();
    return;
  }
  void navigator.clipboard.writeText(code).then(() => {
    saveCodeStatus = { tone: 'good', text: 'Save code copied.' };
    render();
  }, fallback);
}

function loadSaveCode(): void {
  const result = decodeSaveCode(saveCodeInput);
  if (!result.ok) {
    saveCodeStatus = { tone: 'bad', text: result.message };
    render();
    return;
  }
  saveCodeStatus = null;
  requestConfirm({
    title: 'Load this save code?',
    body: 'This replaces characters, ascension progress, mode unlocks, discoveries and totals. Active runs, run history and language stay; a mode the code locks is switched off.',
    confirmLabel: 'LOAD SAVE CODE',
    cancelLabel: 'CANCEL',
    danger: true,
    onConfirm: () => {
      const imported = importSaveProgress(result.progress);
      if (!imported) {
        saveCodeStatus = {
          tone: 'bad',
          text: 'Could not save progress in this browser. Nothing was changed.',
        };
        render();
        return;
      }
      saveCodeInput = '';
      selectedAscension = imported.selectedAscension;
      simpleWords = imported.simpleWords;
      saveCodeStatus = { tone: 'good', text: 'Save code loaded.' };
      render();
    },
  });
}

function renderSaveCodePanel(): string {
  const code = generateSaveCode();
  const status = saveCodeStatus;
  return `
    <section class="history-panel save-code-panel" aria-labelledby="save-code-title">
      <div class="save-code-head">
        <div>
          <p class="panel-kicker">SAVE CODE</p>
          <h2 id="save-code-title">Move progress between devices</h2>
        </div>
        <p class="save-code-copy">Copy one code to give your progress to another device, or paste a code to receive progress here.</p>
      </div>
      <div class="save-code-grid">
        <div class="save-code-block">
          <label class="save-code-label" for="save-code-export">GIVE A CODE</label>
          <textarea id="save-code-export" class="save-code-field" data-save-code-field data-save-code-export readonly rows="3" spellcheck="false" aria-describedby="save-code-hint">${escapeHtml(code)}</textarea>
          <button class="btn" data-action="copy-save-code">COPY CODE</button>
        </div>
        <div class="save-code-block">
          <label class="save-code-label" for="save-code-input">RECEIVE A CODE</label>
          <textarea id="save-code-input" class="save-code-field" data-save-code-field data-save-code-input rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Paste a BL1-... code" aria-describedby="save-code-hint">${escapeHtml(saveCodeInput)}</textarea>
          <button class="btn" data-action="load-save-code">LOAD CODE</button>
        </div>
      </div>
      <p class="hint save-code-hint" id="save-code-hint">Codes carry unlocks, discoveries and totals. Active runs, run history and language are never included.</p>
      <p class="save-code-status ${status?.tone ?? ''}" role="status" aria-live="polite">${status ? escapeHtml(status.text) : ''}</p>
    </section>`;
}

function renderStats(): string {
  const meta = readMeta();
  const winRate = meta.runs > 0 ? Math.round((meta.wins / meta.runs) * 100) : 0;
  const avgSolve = meta.totalSolves > 0 ? meta.totalSolveMs / meta.totalSolves : 0;
  const gearCounts = Object.fromEntries(
    Object.entries(meta.purchases)
      .filter(([id]) => ITEM_BY_ID.get(id)?.kind === 'gear'),
  );
  const favorites = topEntries(gearCounts);
  const curses = topEntries(meta.curseCounts);
  const history = meta.history.slice(0, 20);
  const discovered = new Set(meta.storyEncounters);
  const vignetteCodex = STORY_CHARACTERS.map((id) => {
    const character = CHARACTER_BY_ID.get(id);
    const events = VIGNETTE_EVENTS.filter((event) => event.story?.character === id);
    return `<div class="codex-character">
      <b>${escapeHtml(character?.name ?? id)}</b>
      <div class="codex-items">${events.map((event) => discovered.has(event.id)
        ? `<span class="codex-item found">${escapeHtml(event.name)}</span>`
        : '<span class="codex-item">???</span>').join('')}</div>
    </div>`;
  }).join('');
  const pairCodex = PAIR_EVENTS.map((event) => {
    const pair = event.story?.pair;
    const names = pair
      ? pair.map((id) => CHARACTER_BY_ID.get(id)?.name ?? id).join(' × ')
      : event.name;
    const found = discovered.has(event.id);
    return `<div class="codex-pair ${found ? 'found' : ''}">
      <span>${escapeHtml(names)}</span>
      <b>${found ? escapeHtml(event.name) : '???'}</b>
    </div>`;
  }).join('');

  return `
  <div class="stats-screen">
    <div class="help-head">
      <button class="btn tiny ghost" data-action="back">← BACK</button>
      <p class="kicker">FIELD RECORDS</p>
      <h1>Run history</h1>
      <p class="tagline">Every curse, every word, every mistake.</p>
    </div>

    <div class="stats-hero">
      <div><b>${meta.runs}</b><span>runs</span></div>
      <div><b>${meta.wins}</b><span>wins</span></div>
      <div><b>${winRate}%</b><span>win rate</span></div>
      <div><b>${meta.bestLevel || '—'}</b><span>best level</span></div>
      <div><b>${formatTime(avgSolve)}</b><span>avg solve</span></div>
      <div><b>${meta.ascension ? `A${meta.ascension}` : 'OFF'}</b><span>ascension</span></div>
    </div>

    ${renderSaveCodePanel()}

    <div class="stats-panels">
      <section class="stats-panel">
        <p class="panel-kicker">TOTALS</p>
        <dl class="stat-list">
          <div><dt>Time played</dt><dd>${formatTime(meta.totalPlayMs)}</dd></div>
          <div><dt>Rounds cleared</dt><dd>${meta.totalRounds}</dd></div>
          <div><dt>Solved</dt><dd>${meta.totalSolves}</dd></div>
          <div><dt>Guesses</dt><dd>${meta.totalGuesses}</dd></div>
          <div><dt>Gold earned</dt><dd>${meta.totalGold}</dd></div>
          <div><dt>Damage taken</dt><dd>${meta.totalDamage}</dd></div>
        </dl>
      </section>

      <section class="stats-panel">
        <p class="panel-kicker">MOST BOUGHT ITEMS</p>
        ${favorites.length
          ? `<ol class="favorite-list">${favorites.map(([id, count]) => `<li><span>${escapeHtml(ITEM_BY_ID.get(id)?.name ?? id)}</span><b>${count}</b></li>`).join('')}</ol>`
          : `<p class="empty-note">No items bought yet.</p>`}
      </section>

      <section class="stats-panel">
        <p class="panel-kicker">FAVORITE CURSES</p>
        ${curses.length
          ? `<ol class="favorite-list">${curses.map(([id, count]) => `<li><span>${escapeHtml(curseName(id, readMeta().language))}</span><b>${count}</b></li>`).join('')}</ol>`
          : `<p class="empty-note">No curses survived a run yet.</p>`}
      </section>
    </div>

    <section class="history-panel codex-panel">
      <div class="panel-head"><span class="panel-kicker">ENCOUNTERS</span><span class="count">${meta.storyEncounters.length} / 45</span></div>
      <div class="codex-grid">
        <div class="codex-group">
          <p class="codex-kicker">MID-QUEST</p>
          ${vignetteCodex}
        </div>
        <div class="codex-group">
          <p class="codex-kicker">TWO SEARCHES CROSS</p>
          ${pairCodex}
        </div>
      </div>
    </section>

    <section class="history-panel">
      <div class="panel-head"><span class="panel-kicker">RECENT RUNS</span><span class="count">${history.length}</span></div>
      ${history.length
        ? `<div class="history-list">${history.map((run) => {
          const result = run.result === 'victory' ? 'WIN' : 'LOSS';
          const solve = run.solves > 0 ? formatTime(run.solveMs / run.solves) : '—';
          const equipped = (run.equippedItems ?? run.items)
            .map((id) => ITEM_BY_ID.get(id)?.name ?? id);
          const equippedLabel = equipped.length > 0
            ? equipped.join(', ')
            : 'nothing equipped';
          return `<article class="history-row ${run.result}">
            <span class="history-result">${result}</span>
            <b>Level ${run.level}</b>
            <span>${run.curses.length} curse${run.curses.length === 1 ? '' : 's'} · ${run.items.length} item${run.items.length === 1 ? '' : 's'}</span>
            <span class="history-equipment" title="${escapeHtml(equippedLabel)}">Equipped: ${escapeHtml(equippedLabel)}</span>
            <span>${run.rounds} rounds · ${solve} avg solve</span>
            <span>+${run.goldEarned} gold · ${run.damageTaken} damage</span>
            <time>${new Date(run.at).toLocaleDateString()}</time>
          </article>`;
        }).join('')}</div>`
        : `<p class="empty-note">Play a run and its history will appear here.</p>`}
    </section>
  </div>`;
}

function renderTopbar(view: RunView): string {
  const actions = isPhoneLayout()
    ? `<div class="top-actions">
      ${renderMusicControls()}
      <button class="btn tiny ghost sound-btn" data-action="sound" title="${soundMuted ? 'Unmute game sounds' : 'Mute game sounds'}" aria-label="${soundMuted ? 'Unmute game sounds' : 'Mute game sounds'}">${soundMuted ? '🔇' : '🔊'}</button>
      <button class="btn tiny ghost phone-top-menu-toggle" data-action="toggle-phone-top-menu" aria-haspopup="menu" aria-expanded="${phoneTopMenuOpen}" aria-controls="phone-top-menu" aria-label="Game menu">☰</button>
    </div>
    ${phoneTopMenuOpen ? `<div class="phone-top-menu" id="phone-top-menu" role="menu" aria-label="Game menu">
      <button class="btn tiny" role="menuitem" data-action="pause" ${paused ? 'disabled' : ''}>⏸ PAUSE</button>
      <button class="btn tiny ghost" role="menuitem" data-action="help">RULES</button>
      <button class="btn tiny danger" role="menuitem" data-action="abandon">ABANDON</button>
    </div>` : ''}`
    : `<div class="top-actions">
      ${renderMusicControls()}
      <button class="btn tiny ghost sound-btn" data-action="sound" title="${soundMuted ? 'Unmute game sounds' : 'Mute game sounds'}" aria-label="${soundMuted ? 'Unmute game sounds' : 'Mute game sounds'}">${soundMuted ? '🔇' : '🔊'}</button>
      <button class="btn tiny" data-action="pause" ${paused ? 'disabled' : ''}>⏸ PAUSE</button>
      <button class="btn tiny ghost" data-action="help">RULES</button>
      <button class="btn tiny danger" data-action="abandon">ABANDON</button>
    </div>`;
  return `
  <header class="topbar">
    <div class="brand">BLACKLIST</div>
    <div class="top-stats">
      <div class="chip-stat gold" data-hud="gold" title="Gold">🪙 <b>${view.gold}</b></div>
      ${view.ascension > 0 ? `<div class="chip-stat ascension" title="Ascension modifiers are active">A${view.ascension}</div>` : ''}
      ${view.simpleWords && !view.simpleWordsSecret ? `<div class="chip-stat" title="Simple Words mode: rare and irregular answer words are excluded">SIMPLE</div>` : ''}
      <div class="chip-stat" title="Area">AREA ${roman(view.act + 1)}</div>
    </div>
    ${actions}
  </header>`;
}

const ACT_ENEMIES = [
  { name: 'The Orc', line: 'It keeps the names that got this far.' },
  { name: 'The Hollow Choir', line: 'Every voice wants a different word.' },
  { name: 'The Ash Revenant', line: 'It remembers everything you already tried.' },
  { name: 'The Pale Auditor', line: 'It is counting what you have left.' },
  { name: 'The Last Word', line: 'It has been waiting at the end of the list.' },
];

const ACT_COLORS = ['#e7b85a', '#8b6bd9', '#df615a', '#58b4c6', '#4fbf87'];

const ACT_ENEMY_STILLS: Record<number, { src: string; label: string; className: string }> = {
  2: { src: ashRevenantStill, label: 'The Ash Revenant', className: 'ash-revenant' },
  4: { src: lastWordStill, label: 'The Last Word', className: 'last-word' },
};

function enemyStillFor(view: RunView, bossId?: string) {
  if (bossId === 'floor-boss') {
    return {
      src: floorBossStill,
      label: BOSS_BY_ID.get('floor-boss')?.name ?? 'Floor Boss',
      className: 'floor-boss',
    };
  }
  if (bossId) return null;
  return ACT_ENEMY_STILLS[view.act] ?? null;
}

function arenaEnemy(view: RunView, bossId?: string) {
  const boss = bossId ? BOSS_BY_ID.get(bossId) : undefined;
  if (boss) {
    return { boss, name: boss.name, line: boss.description, color: bossColor(boss.id) };
  }
  const index = Math.max(0, Math.min(ACT_ENEMIES.length - 1, view.act));
  return { boss: undefined, ...ACT_ENEMIES[index], color: ACT_COLORS[index] };
}

function phaseLabel(view: RunView): string {
  const phase = view.phase;
  return phase.kind === 'round'
    ? `LEVEL ${view.level}`
    : phase.kind === 'summary'
      ? 'ROUND OVER'
      : phase.kind === 'reward'
        ? 'REWARD'
        : phase.kind === 'bossIntro'
          ? 'BOSS'
          : phase.kind === 'curse'
            ? 'CURSE'
            : phase.kind === 'shopChoice'
              ? 'SHOP OR INN'
              : phase.kind === 'shop'
                ? 'SHOP'
                : phase.kind === 'mysteriousRoom'
                  ? 'MYSTERIOUS ROOM'
                  : phase.kind === 'happening'
                    ? 'INTERRUPTION'
                    : phase.kind === 'purge'
                      ? 'SETUP'
                      : phase.kind === 'partner'
                        ? 'PARTNER'
                        : 'THE LIST';
}

function damageOverlayHtml(): string {
  if (!damageFx || !damageFx.showOverlay) return '';
  if (damageFx.hpLost > 0) {
    const absorbed = damageFx.armorSpent > 0
      ? `<span>${damageFx.armorSpent} armor absorbed</span>`
      : '';
    return `<div class="damage-overlay" data-seq="${damageFx.id}" aria-live="assertive">
      <b class="damage-big">${damageFx.hpLost} damage</b>
      ${absorbed}
    </div>`;
  }
  if (damageFx.incoming > 0) {
    return `<div class="damage-overlay blocked" data-seq="${damageFx.id}" aria-live="assertive">
      <b class="damage-big">BLOCKED</b>
      <span>${damageFx.incoming} damage stopped</span>
    </div>`;
  }
  return '';
}

function guessDamageHtml(board: BoardView): string {
  const safe = board.freeGuessesLeft > 0
    || board.noGuessDamage
    || board.shielded
    || board.guessImmuneMsLeft > 0;
  const value = safe ? 0 : board.nextGuessDamage;
  const fmt = (amount: number): string => (
    Number.isInteger(amount) ? String(amount) : amount.toFixed(1)
  );
  const labelTip = 'Your first guess each round is free. Every wrong guess after that is attacked by the monster. '
    + 'Armor reduces that damage first; whatever is left over becomes a Hit to HP.';
  const calcTip = safe
    ? 'Your next guess is free, so there is no damage to calculate.'
    : value <= 0 && board.noGuessDamage
      ? 'This boss takes no damage from guesses.'
      : [
        ...board.damageBreakdown.map((line) => (
          line.kind === 'mult'
            ? `${line.label} ×${fmt(line.amount)}`
            : `${line.label} ${line.amount >= 0 ? '+' : ''}${fmt(line.amount)}`
        )),
        `= ${value} damage`,
      ].join('\n');
  return `<div class="guess-damage ${safe ? 'safe' : ''}">
    <span class="guess-damage-label tip-dots" tabindex="0" data-tip="${escapeHtml(labelTip)}" aria-label="${escapeHtml(labelTip)}">INCOMING DAMAGE</span>
    <b class="guess-damage-value tip-dots" tabindex="0" data-tip="${escapeHtml(calcTip)}" aria-label="${escapeHtml(calcTip)}">${safe ? 'FREE' : `⚔️ ${value} ⚔️`}</b>
  </div>`;
}

function bossStateChips(entries: Array<[string, number]>): string {
  const chips = entries
    .filter(([key]) => key !== 'wokeGuess')
    .map(([key, value]) => {
      if (key === 'woke') return `<span>${value ? 'AWAKE' : 'ASLEEP'}</span>`;
      if (key === 'hits') return `<span>HITS ${value}</span>`;
      if (key === 'swarm') return `<span>SWARM ${value}</span>`;
      return `<span>${escapeHtml(key)} ${value}</span>`;
    });
  return chips.length > 0 ? `<div class="boss-state">${chips.join('')}</div>` : '';
}

function renderTimer(view: RunView, board: BoardView): string {
  if (board.timerMode === 'hidden') return '';
  const countUp = board.timerMode === 'countup';
  const time = countUp ? formatTime(board.elapsedMs) : formatTime(board.remainingMs);
  const label = countUp
    ? 'TIME'
    : board.timerFrozen
      ? 'FROZEN'
      : 'RUN ENDS IN';
  const pct = countUp || !board.timerStartMs || board.remainingMs === null
    ? 100
    : Math.max(0, Math.min(100, (board.remainingMs / board.timerStartMs) * 100));
  const urgent = !countUp && board.remainingMs !== null && board.remainingMs <= 15_000;
  const timerTip = countUp
    ? 'No clock limit. Time is shown because an equipped item cares about it.'
    : 'When this reaches zero the run ends, even if you still have armor.';
  return `<div class="timer ${urgent ? 'urgent' : ''} ${board.timerFrozen ? 'frozen' : ''}" tabindex="0" data-tip="${escapeHtml(timerTip)}" aria-label="${escapeHtml(timerTip)}">
    <span class="timer-label">${label}</span>
    <b>${time}</b>
    <div class="timer-bar"><i style="width:${pct}%"></i></div>
  </div>`;
}

function updateMobileTimerVisibility(): void {
  if (!isMobileLayout() || isPhoneLayout() || !mobileTimerTarget) {
    mobileTimerRoot.classList.remove('is-visible');
    mobileTimerRoot.setAttribute('aria-hidden', 'true');
    return;
  }
  const rect = mobileTimerTarget.getBoundingClientRect();
  const measurable = rect.height > 0 || rect.width > 0 || rect.top !== 0 || rect.bottom !== 0;
  const offscreen = measurable && (rect.bottom <= 0 || rect.top >= window.innerHeight);
  mobileTimerRoot.classList.toggle('is-visible', offscreen);
  mobileTimerRoot.setAttribute('aria-hidden', offscreen ? 'false' : 'true');
}

function syncMobileTimer(view: RunView | null): void {
  if (!isMobileLayout()) {
    mobileTimerTarget = null;
    mobileTimerRoot.innerHTML = '';
    updateMobileTimerVisibility();
    return;
  }
  const target = document.querySelector<HTMLElement>('.battle-rail .timer');
  mobileTimerTarget = target;
  const board = view && view.phase.kind === 'round' ? view.phase.board : null;
  if (!target || !board || board.timerMode === 'hidden') {
    mobileTimerRoot.innerHTML = '';
    updateMobileTimerVisibility();
    return;
  }
  const countUp = board.timerMode === 'countup';
  const time = countUp ? formatTime(board.elapsedMs) : formatTime(board.remainingMs);
  const label = countUp
    ? 'TIME'
    : board.timerFrozen
      ? 'FROZEN'
      : 'RUN ENDS IN';
  const pct = countUp || !board.timerStartMs || board.remainingMs === null
    ? 100
    : Math.max(0, Math.min(100, (board.remainingMs / board.timerStartMs) * 100));
  const urgent = !countUp && board.remainingMs !== null && board.remainingMs <= 15_000;
  mobileTimerRoot.innerHTML = `<div class="mobile-timer ${urgent ? 'urgent' : ''} ${board.timerFrozen ? 'frozen' : ''}">
    <span class="mobile-timer-label">${label}</span>
    <b>${time}</b>
    <i style="width:${pct}%"></i>
  </div>`;
  updateMobileTimerVisibility();
}

function updateMobileDamageVisibility(): void {
  if (!isMobileLayout() || isPhoneLayout() || !mobileDamageTarget) {
    mobileDamageRoot.classList.remove('is-visible');
    mobileDamageRoot.setAttribute('aria-hidden', 'true');
    return;
  }
  const rect = mobileDamageTarget.getBoundingClientRect();
  const measurable = rect.height > 0 || rect.width > 0 || rect.top !== 0 || rect.bottom !== 0;
  const offscreen = measurable && (rect.bottom <= 0 || rect.top >= window.innerHeight);
  mobileDamageRoot.classList.toggle('is-visible', offscreen);
  mobileDamageRoot.setAttribute('aria-hidden', offscreen ? 'false' : 'true');
}

function syncMobileDamage(view: RunView | null): void {
  if (!isMobileLayout()) {
    mobileDamageTarget = null;
    if (mobileDamageRoot.innerHTML) mobileDamageRoot.innerHTML = '';
    mobileDamageHtmlShown = '';
    updateMobileDamageVisibility();
    return;
  }
  const target = document.querySelector<HTMLElement>('.battle-rail .guess-damage');
  mobileDamageTarget = target;
  const board = view && view.phase.kind === 'round' ? view.phase.board : null;
  if (!target || !board) {
    if (mobileDamageRoot.innerHTML) mobileDamageRoot.innerHTML = '';
    mobileDamageHtmlShown = '';
    updateMobileDamageVisibility();
    return;
  }
  const html = guessDamageHtml(board);
  if (html !== mobileDamageHtmlShown) {
    mobileDamageHtmlShown = html;
    mobileDamageRoot.innerHTML = html;
  }
  updateMobileDamageVisibility();
}

const MOBILE_VITALS_FLOAT_BOTTOM = 40;

function updateMobileVitalsVisibility(): void {
  if (!isMobileLayout() || isPhoneLayout() || !mobileVitalsTarget) {
    mobileVitalsRoot.classList.remove('is-visible');
    mobileVitalsRoot.setAttribute('aria-hidden', 'true');
    return;
  }
  const rect = mobileVitalsTarget.getBoundingClientRect();
  const measurable = rect.height > 0 || rect.width > 0 || rect.top !== 0 || rect.bottom !== 0;
  // Float as soon as the HP bar is no longer comfortably readable, rather
  // than waiting for the whole name/HP/armor block to leave the viewport.
  const offscreen = measurable
    && (rect.bottom <= MOBILE_VITALS_FLOAT_BOTTOM || rect.top >= window.innerHeight);
  mobileVitalsRoot.classList.toggle('is-visible', offscreen);
  mobileVitalsRoot.setAttribute('aria-hidden', offscreen ? 'false' : 'true');
}

function syncMobileVitals(view: RunView | null): void {
  if (!isMobileLayout()) {
    mobileVitalsTarget = null;
    if (mobileVitalsRoot.innerHTML) mobileVitalsRoot.innerHTML = '';
    mobileVitalsHtmlShown = '';
    updateMobileVitalsVisibility();
    return;
  }
  // Only float the HP/armor readout during a fight. Shops and other phases
  // have their own layout, so a combat float would just cover the shop panel.
  const target = view?.phase.kind === 'round'
    ? document.querySelector<HTMLElement>('.mini-player .big-hp')
    : null;
  mobileVitalsTarget = target;
  if (!target || !view) {
    if (mobileVitalsRoot.innerHTML) mobileVitalsRoot.innerHTML = '';
    mobileVitalsHtmlShown = '';
    updateMobileVitalsVisibility();
    return;
  }
  const html = `<div class="mobile-vitals">${renderPlayerVitals(view)}</div>`;
  if (html !== mobileVitalsHtmlShown) {
    mobileVitalsHtmlShown = html;
    mobileVitalsRoot.innerHTML = html;
  }
  updateMobileVitalsVisibility();
}

const RAIL_NODE_LABELS: Record<NodeKind, string> = {
  round: 'Fight',
  shop: 'Shop',
  curse: 'Curse',
  happening: 'Event',
  boss: 'Boss',
  mysteriousRoom: 'Mysterious Room',
};

const RAIL_NODE_GLYPHS: Record<NodeKind, string> = {
  round: '◆',
  shop: '¤',
  curse: '✕',
  happening: '?',
  boss: '☠',
  mysteriousRoom: '✦',
};

interface RailFloor {
  level: number;
  kind: NodeKind | 'start';
  bossId?: BossId;
  /** A floor can hold both a fight and an event. */
  hasEvent: boolean;
}

/** Collapse the nodes on one floor into a single ladder entry. */
function railFloorAt(view: RunView, level: number): RailFloor | null {
  if (level === 0) return { level, kind: 'start', hasEvent: false };
  if (level < 0) return null;
  const nodes = view.nodes.filter((node) => node.level === level);
  if (nodes.length === 0) return null;
  const primary = nodes.find((node) => node.kind === 'boss')
    ?? nodes.find((node) => node.kind === 'round')
    ?? nodes.find((node) => node.kind === 'curse')
    ?? nodes.find((node) => node.kind === 'shop')
    ?? nodes.find((node) => node.kind === 'mysteriousRoom')
    ?? nodes.find((node) => node.kind === 'happening');
  if (!primary) return null;
  return {
    level,
    kind: primary.kind,
    bossId: primary.boss,
    hasEvent: primary.kind !== 'happening' && nodes.some((node) => node.kind === 'happening'),
  };
}

function railFloorName(floor: RailFloor): string {
  if (floor.kind === 'start') return 'Run start';
  if (floor.kind === 'boss') {
    return (floor.bossId ? BOSS_BY_ID.get(floor.bossId)?.name : undefined) ?? 'Boss';
  }
  return RAIL_NODE_LABELS[floor.kind];
}

function railFloorGlyph(floor: RailFloor): string {
  if (floor.kind === 'start') return '·';
  if (floor.kind === 'boss') return bossSigil(floor.bossId);
  return RAIL_NODE_GLYPHS[floor.kind];
}

function railFloorTip(floor: RailFloor): string {
  const name = railFloorName(floor);
  return floor.hasEvent ? `${name} + event` : name;
}

/** Zig-zag anchors, top to bottom: +3, +2, +1, current, one behind. */
const RAIL_NODE_POINTS = [
  { x: 222, y: 17 },
  { x: 36, y: 37 },
  { x: 198, y: 70 },
  { x: 52, y: 92 },
  { x: 204, y: 112 },
];

function renderLevelBadge(view: RunView): string {
  // The counter always reads x/24. The finale stays on floor 23 and the
  // Mysterious Room ends on 24, so a finished run reads 24/24.
  const highestLevel = view.nodes.reduce((max, node) => Math.max(max, node.level ?? 0), view.level);
  const slots = [3, 2, 1, 0, -1].map((offset) => {
    const level = view.level + offset;
    if (level < 0 || level > highestLevel || (level === 0 && view.level !== 0)) return null;
    return railFloorAt(view, level);
  });
  const visible = slots.flatMap((floor, slot) => (
    floor ? [{ floor, slot, point: RAIL_NODE_POINTS[slot] }] : []
  ));

  const segments = visible.slice(1).map((entry, index) => {
    const previous = visible[index - 1]?.point ?? visible[index].point;
    const from = visible[index].point;
    const to = entry.point;
    const next = visible[index + 2]?.point ?? to;
    // Catmull-Rom control points keep the curve flowing through each node.
    const cp1x = from.x + (to.x - previous.x) / 3.5;
    const cp1y = from.y + (to.y - previous.y) / 3.5;
    const cp2x = to.x - (next.x - from.x) / 3.5;
    const cp2y = to.y - (next.y - from.y) / 3.5;
    const state = entry.slot === 4 ? 'past' : 'future';
    return `<path class="rail-path ${state}" d="M${from.x} ${from.y}C${cp1x} ${cp1y} ${cp2x} ${cp2y} ${to.x} ${to.y}" />`;
  }).join('');

  const nodes = slots.map((floor, index) => {
    if (!floor) return '<g class="rail-node is-empty" aria-hidden="true"></g>';
    const point = RAIL_NODE_POINTS[index];
    const current = index === 3;
    const state = current ? 'current' : index > 3 ? 'past' : 'future';
    const radius = current ? 15 : floor.kind === 'boss' ? 13 : 11;
    const glyph = railFloorGlyph(floor);
    const tip = railFloorTip(floor);
    return `<g class="rail-node ${state} kind-${floor.kind}${floor.hasEvent ? ' has-event' : ''}"
      data-level="${floor.level}"
      data-tip="${escapeHtml(tip)}"
      tabindex="0"
      role="img"
      aria-label="${escapeHtml(tip)}"${current ? ' aria-current="step"' : ''}>
      ${current ? `<circle class="rail-node-halo" cx="${point.x}" cy="${point.y}" r="${radius + 7}" />
      <circle class="rail-node-core" cx="${point.x}" cy="${point.y}" r="${radius - 5}" />` : ''}
      <circle class="rail-node-dot" cx="${point.x}" cy="${point.y}" r="${radius}" />
      <text class="rail-node-glyph" x="${point.x}" y="${point.y}" dy="0.35em" text-anchor="middle">${glyph}</text>
      ${floor.hasEvent ? `<circle class="rail-node-event" cx="${point.x + radius * 0.68}" cy="${point.y - radius * 0.68}" r="3.4" />` : ''}
    </g>`;
  }).join('');

  const summary = slots.flatMap((floor) => {
    if (!floor) return [];
    const state = floor.level === view.level
      ? ', current'
      : floor.level < view.level ? ', cleared' : '';
    return [`${railFloorTip(floor)}${state}`];
  }).join(', ');

  return `<div class="rail-level" aria-label="Current level ${view.level} of ${MAX_LEVEL}">
    <div class="rail-level-top">
      <span class="rail-level-kicker">FLOOR</span>
      <span class="rail-level-value">${view.level}<i>/${MAX_LEVEL}</i></span>
    </div>
    <svg class="rail-map" viewBox="0 0 252 128" role="group" aria-label="${escapeHtml(`Nearby floors: ${summary}`)}">
      ${segments}
      ${nodes}
    </svg>
  </div>`;
}

interface SpriteAnimOptions {
  attacking?: boolean;
  orcDead?: boolean;
  walkDelay?: number;
  attackElapsed?: number;
  orcDeathDelay?: number;
}

function playerSpriteInner(view: RunView, options: SpriteAnimOptions = {}): string {
  const playerSprite = characterSprite(view.character);
  const playerDef = CHARACTER_BY_ID.get(view.character);
  const playerLabel = playerDef?.name ?? 'The Soldier';
  const now = performance.now();
  const walkDelay = options.walkDelay ?? -((now - spritesStartedAt) % WALK_MS);
  const attackElapsed = options.attackElapsed
    ?? (arenaAttack ? Math.max(0, now - arenaAttack.startedAt) : 0);
  return `<i
    class="character-sprite ${characterPortraitClass(view.character)} ${options.attacking ? 'attacking' : ''}"
    role="img"
    aria-label="${escapeHtml(playerLabel)}"
    style="${spriteStyle(playerSprite)};--walk-delay:${walkDelay}ms;--attack-delay:-${attackElapsed}ms"
  ></i>`;
}

function enemySpriteInner(
  view: RunView,
  bossId: string | undefined,
  options: SpriteAnimOptions = {},
): string {
  const enemyIsOrc = view.act === 0 && !bossId;
  const enemyStill = enemyStillFor(view, bossId);
  const now = performance.now();
  const walkDelay = options.walkDelay ?? -((now - spritesStartedAt) % WALK_MS);
  const attackElapsed = options.attackElapsed
    ?? (arenaAttack ? Math.max(0, now - arenaAttack.startedAt) : 0);
  if (enemyIsOrc) {
    const stateClass = options.orcDead ? 'dead' : options.attacking ? 'attacking' : '';
    return `<i
      class="character-sprite orc ${stateClass}"
      role="img"
      aria-label="The Orc"
      style="--walk:url('${orcWalk}');--attack:url('${orcAttack}');--death:url('${orcDeath}');--sprite-width:145%;--walk-delay:${walkDelay}ms;--attack-delay:-${attackElapsed}ms;--death-delay:${options.orcDeathDelay ?? 0}ms"
    ></i>`;
  }
  if (enemyStill) {
    return `<img
      class="enemy-still ${enemyStill.className}"
      src="${enemyStill.src}"
      alt=""
      role="img"
      aria-label="${escapeHtml(enemyStill.label)}"
    />`;
  }
  return enemySprite(bossId);
}

function arenaHitAttrs(hit: ArenaHitFx | null): string {
  if (!hit) return '';
  return ` data-arena-hit="${hit.id}" data-hit-attacker="${hit.attacker}" data-hit-target="${hit.target}" data-morph-key="arena-hit-${hit.id}"`;
}

function arenaHitSideClass(hit: ArenaHitFx | null, side: 'player' | 'enemy'): string {
  if (!hit) return '';
  const classes: string[] = [];
  if (hit.attacker === side) classes.push('arena-hit-attacker', `attacker-${hit.attacker}`);
  if (hit.target === side) classes.push('arena-hit-target');
  return classes.length > 0 ? ` ${classes.join(' ')}` : '';
}

function arenaPopHtml(hit: ArenaHitFx | null, side: 'player' | 'enemy'): string {
  if (!hit || hit.target !== side || hit.solved) return '';
  if (hit.hpLost > 0) {
    return `<span class="arena-pop" aria-hidden="true">-${hit.hpLost}</span>`;
  }
  return '<span class="arena-pop blocked" aria-hidden="true">BLOCKED</span>';
}

function renderPlayerVitals(view: RunView): string {
  const pct = Math.max(0, Math.min(100, (view.hp / Math.max(1, view.maxHp)) * 100));
  const armorPct = Math.max(0, Math.min(100, (view.armor / Math.max(1, view.maxArmor)) * 100));
  const playerDef = CHARACTER_BY_ID.get(view.character);
  const playerLabel = playerDef?.name ?? 'The Soldier';
  const hit = currentArenaHit();
  const vitalsHit = hit && hit.target === 'player' ? hit : null;
  const hitClasses = vitalsHit
    ? ` vitals-hit${vitalsHit.hpLost > 0 ? ' hp-hit' : ''}${vitalsHit.armorSpent > 0 || vitalsHit.hpLost === 0 ? ' armor-hit' : ''}`
    : '';
  const hitKey = vitalsHit ? ` data-morph-key="vitals-hit-${vitalsHit.id}"` : '';
  return `<div class="mini-player${hitClasses}"${hitKey}>
    <div class="fighter-head">
      <span class="fighter-name">${escapeHtml(playerLabel.toUpperCase())}</span>
      <b class="hp-numbers">${view.hp}<em>/${view.maxHp}</em></b>
    </div>
    <div class="big-hp" role="progressbar" aria-label="HP" aria-valuemin="0" aria-valuemax="${view.maxHp}" aria-valuenow="${view.hp}">
      <i style="width:${pct}%"></i>
      <span class="hp-gloss"></span>
    </div>
    <div class="armor-line" tabindex="0" data-tip="${escapeHtml(ARMOR_TIP)}" aria-label="${escapeHtml(ARMOR_TIP)}">
      <span class="armor-bar" role="progressbar" aria-label="Armor" aria-valuemin="0" aria-valuemax="${view.maxArmor}" aria-valuenow="${view.armor}">
        <i style="width:${armorPct}%"></i>
      </span>
      <span class="armor-text">ARMOR ${view.armor}/${view.maxArmor}</span>
    </div>
  </div>`;
}

function renderBattleRail(view: RunView, bossId?: string): string {
  const phase = view.phase;
  const enemy = arenaEnemy(view, bossId);
  const board = phase.kind === 'round' ? phase.board : null;
  const stateEntries = board ? Object.entries(board.bossState) : [];
  const low = view.hp <= view.maxHp * 0.3;
  const hit = Boolean(
    damageFx?.showOverlay && damageFx.hpLost > 0 && performance.now() - damageFx.at < 600,
  );
  const hitFx = currentArenaHit();
  const enemyIsOrc = view.act === 0 && !bossId;
  const now = performance.now();
  const walkDelay = -((now - spritesStartedAt) % WALK_MS);
  const attackElapsed = arenaAttack ? Math.max(0, now - arenaAttack.startedAt) : 0;
  const attackActive = Boolean(arenaAttack && attackElapsed < ATTACK_MS);
  const playerAttacking = attackActive && arenaAttack?.who === 'player';
  const orcDead = enemyIsOrc && orcDeathStartedAt !== null;
  const orcDeathElapsed = orcDead ? Math.max(0, now - (orcDeathStartedAt ?? now)) : 0;
  const orcDeathDelay = -Math.min(orcDeathElapsed, DEATH_MS - 1);
  const enemyAttacking = attackActive && arenaAttack?.who === 'enemy' && !orcDead;
  const facts = board
    ? [
        board.shielded ? `<span class="fact shield">IMMUNE ${formatTime(board.shieldMsLeft)}</span>` : '',
        board.gauntletTotal > 1 ? `<span class="fact gauntlet">PUZZLE ${board.gauntletIndex + 1}/${board.gauntletTotal}</span>` : '',
        view.items.some((item) => item.id === 'loose-tongue' && item.equipped) ? `<span class="fact free-speech">ANY WORD</span>` : '',
      ].filter(Boolean).join('')
    : '';

  return `
  <aside class="panel battle-rail ${low ? 'critical' : ''} ${hit ? 'hit' : ''}" style="--enemy:${enemy.color}" aria-label="Battle status">
    ${board ? renderTimer(view, board) : ''}
    ${board ? guessDamageHtml(board) : ''}
    <section class="mini-arena ${phase.kind === 'summary' ? 'settled' : ''}${hitFx ? ` arena-hit arena-hit-${hitFx.attacker}` : ''}" style="--enemy:${enemy.color}"${arenaHitAttrs(hitFx)}>
      <div class="mini-sky" aria-hidden="true"></div>
      <div class="mini-head">
        <span class="fighter-name">${escapeHtml(enemy.name)}</span>
        <span class="threat-tag">${enemy.boss ? 'BOSS' : 'HOSTILE'}</span>
      </div>
      ${bossStateChips(stateEntries)}
      <div class="mini-stage">
        <div class="mini-side player-side${arenaHitSideClass(hitFx, 'player')}">
          <div class="sprite player-sprite">
            ${playerSpriteInner(view, { attacking: playerAttacking, walkDelay, attackElapsed })}
          </div>
          <span class="mini-label">YOU</span>
          ${arenaPopHtml(hitFx, 'player')}
        </div>
        <div class="mini-center">
          <span class="mini-phase">${phaseLabel(view)}</span>
          <div class="mini-vs"><span>VS</span></div>
        </div>
        <div class="mini-side enemy-side${(hit || (enemyAttacking && !enemyIsOrc)) ? ' attacking' : ''}${arenaHitSideClass(hitFx, 'enemy')}">
          <div class="sprite enemy-sprite">
            ${enemySpriteInner(view, bossId, {
              attacking: enemyAttacking,
              orcDead,
              walkDelay,
              attackElapsed,
              orcDeathDelay,
            })}
          </div>
          <span class="mini-label">${enemy.boss ? 'BOSS' : 'FOE'}</span>
          ${arenaPopHtml(hitFx, 'enemy')}
        </div>
      </div>
      ${renderPlayerVitals(view)}
    </section>
    ${facts ? `<div class="mini-facts">${facts}</div>` : ''}
  </aside>`;
}

function renderShopRail(view: RunView): string {
  return `<aside class="panel shop-rail" aria-label="Shop">
    <div class="shop-rail-head">
      <span class="panel-kicker">SHOP</span>
      <b class="shop-rail-gold">🪙 ${view.gold}</b>
    </div>
    ${renderPlayerVitals(view)}
  </aside>`;
}

function renderCurseRail(view: RunView): string {
  return `<aside class="panel curse-rail" aria-label="Curse floor">
    <div class="shop-rail-head">
      <span class="panel-kicker">CURSE</span>
      <b class="shop-rail-floor">FLOOR ${view.level}</b>
    </div>
    ${renderPlayerVitals(view)}
  </aside>`;
}

function renderMysteriousRail(view: RunView): string {
  return `<aside class="panel mysterious-rail" aria-label="Mysterious Room">
    <div class="shop-rail-head">
      <span class="panel-kicker">MYSTERIOUS ROOM</span>
      <b class="shop-rail-floor">FLOOR ${view.level}</b>
    </div>
    ${renderPlayerVitals(view)}
  </aside>`;
}

const FINALE_ROOM_LINES: Record<string, Record<string, string>> = {
  runner: {
    carve: 'A name is written on the wall in fresh ink. It’s new.',
    burn: 'Smells of ash. Something’s missing—not you.',
  },
  shotcaller: {
    finish: 'Quiet blade. One tick. Silence.',
    break: 'Broken blade on shelf. Still clock above.',
  },
  pathfinder: {
    finish: 'A route drawn on the floor ends at a new door.',
    leave: 'Torn paper. None has a destination.',
  },
  purgamist: {
    restore: 'The wall alphabet gains a letter overnight.',
    erase: 'Every word feels one letter short.',
  },
  necromancer: {
    feed: 'A name is pressed in the shut book.',
    close: 'Cold book. Blank margin.',
  },
  gourmand: {
    finish: 'One setting, one warm plate.',
    leave: 'The empty table smells.',
  },
  farmer: {
    plant: 'A new green row crosses the floor.',
    release: 'Bare floor, rain-scented soil.',
  },
  'empty-armor': {
    open: 'An open visor. Breathing inside.',
    seal: 'The visor seals. One body fewer.',
  },
  werewolf: {
    wolf: 'Pack-scented room, moon underfoot.',
    human: 'Your handprint marks the wall.',
  },
  phoenix: {
    rise: 'Warm room. An ash feather falls.',
    ash: 'Cool room. Ash holds a shape.',
  },
};

const ROOM_ITEM_AFFINITY: Record<string, { item: string; line: string }> = {
  runner: { item: 'red-amulet', line: 'The amulet is warm. It remembers the gate.' },
  shotcaller: { item: 'silver-key', line: 'Key fits blade’s door.' },
  pathfinder: { item: 'nonsensical-map', line: 'Your hand drew the map. Always.' },
  purgamist: { item: 'nonsensical-map', line: 'Map and room lack a letter.' },
  necromancer: { item: 'red-amulet', line: 'Amulet stirs; book turns its page.' },
  gourmand: { item: 'red-amulet', line: 'Amulet smells like the first dish.' },
  farmer: { item: 'nonsensical-map', line: 'Map’s rows root underfoot.' },
  'empty-armor': { item: 'silver-key', line: 'The key fits the visor.' },
  werewolf: { item: 'red-amulet', line: 'Amulet beats—a buried heart.' },
  phoenix: { item: 'silver-key', line: 'The key is warm, once burned.' },
};

function renderMysteriousRoom(): string {
  const meta = readMeta();
  const counts = meta.mysteriousCounts;
  const character = host.current?.character ?? 'runner';
  const choice = meta.storyFinaleChoices[character];
  const finaleLine = choice ? FINALE_ROOM_LINES[character]?.[choice] : undefined;
  const affinity = ROOM_ITEM_AFFINITY[character];
  const brought = host.current?.loreBrought ?? {};
  const itemLine = affinity && brought[affinity.item] ? affinity.line : undefined;
  const portrait = portraitUrl(character, 'smug');
  const sprite = portrait
    ? `<img class="mysterious-sprite" src="${portrait}" alt="" aria-hidden="true" loading="lazy">`
    : `<i class="character-sprite mysterious-sprite ${characterPortraitClass(character)}" style="${spriteStyle(characterSprite(character))}" aria-hidden="true"></i>`;
  const items = MYSTERIOUS_ITEMS.map((id) => {
    const name = ITEM_BY_ID.get(id)?.name ?? id;
    const count = counts[id] ?? 0;
    return `<div class="mysterious-item" aria-label="${escapeHtml(`${name}: brought ${count} time${count === 1 ? '' : 's'}`)}">
      <span class="mysterious-emoji" aria-hidden="true">${itemIcon(id)}</span>
      <b class="mysterious-count">×${count}</b>
    </div>`;
  }).join('');
  return `<div class="phase-card mysterious-room">
    <p class="panel-kicker">MYSTERIOUS ROOM</p>
    <p class="muted mysterious-intro">You enter a strangely familiar room... Have you been here before?</p>
    <div class="mysterious-sprite-wrap">${sprite}</div>
    <div class="mysterious-items">${items}</div>
    ${finaleLine ? `<p class="mysterious-story">${escapeHtml(finaleLine)}</p>` : ''}
    ${itemLine ? `<p class="mysterious-item-line">${escapeHtml(itemLine)}</p>` : ''}
    <button class="btn primary big" data-action="claim-victory">CLAIM VICTORY</button>
  </div>`;
}

function phoneTimerHtml(view: RunView, board: BoardView): string {
  if (board.timerMode === 'hidden') return '';
  const countUp = board.timerMode === 'countup';
  const time = countUp ? formatTime(board.elapsedMs) : formatTime(board.remainingMs);
  const label = countUp
    ? 'TIME'
    : board.timerFrozen
      ? 'FROZEN'
      : 'RUN ENDS IN';
  const pct = countUp || !board.timerStartMs || board.remainingMs === null
    ? 100
    : Math.max(0, Math.min(100, (board.remainingMs / board.timerStartMs) * 100));
  const urgent = !countUp && board.remainingMs !== null && board.remainingMs <= 15_000;
  return `<div class="timer phone-hud-timer ${urgent ? 'urgent' : ''} ${board.timerFrozen ? 'frozen' : ''}">
    <span class="timer-label">${label}</span>
    <b>${time}</b>
    <div class="timer-bar"><i style="width:${pct}%"></i></div>
  </div>`;
}

function phoneDamageHtml(board: BoardView): string {
  const safe = board.freeGuessesLeft > 0
    || board.noGuessDamage
    || board.shielded
    || board.guessImmuneMsLeft > 0;
  const value = safe ? 0 : board.nextGuessDamage;
  const fmt = (amount: number): string => (
    Number.isInteger(amount) ? String(amount) : amount.toFixed(1)
  );
  return `<div class="guess-damage phone-hud-damage ${safe ? 'safe' : ''}">
    <span class="guess-damage-label">INCOMING</span>
    <b class="guess-damage-value">${safe ? 'FREE' : `⚔️ ${fmt(value)}`}</b>
  </div>`;
}

function renderPhoneArenaStrip(
  view: RunView,
  bossId: string | undefined,
  board: BoardView | null,
  resultLabel = '',
): string {
  const enemy = arenaEnemy(view, bossId);
  const hitFx = currentArenaHit();
  const now = performance.now();
  const attackElapsed = arenaAttack ? Math.max(0, now - arenaAttack.startedAt) : 0;
  const attackActive = Boolean(arenaAttack && attackElapsed < ATTACK_MS);
  const playerAttacking = attackActive && arenaAttack?.who === 'player';
  const enemyAttacking = attackActive && arenaAttack?.who === 'enemy';
  const stats = board
    ? `${phoneTimerHtml(view, board)}${phoneDamageHtml(board)}`
    : `<div class="phone-arena-result">${escapeHtml(resultLabel)}</div>`;
  return `<div class="phone-hud-row phone-arena-row">
    <div class="phone-arena-strip${hitFx ? ` arena-hit arena-hit-${hitFx.attacker}` : ''}" style="--enemy:${enemy.color}"${arenaHitAttrs(hitFx)}>
      <div class="phone-arena-actor player-actor${arenaHitSideClass(hitFx, 'player')}">
        <div class="sprite phone-arena-sprite player-sprite">
          ${playerSpriteInner(view, { attacking: playerAttacking, attackElapsed })}
        </div>
        ${arenaPopHtml(hitFx, 'player')}
      </div>
      <div class="phone-arena-enemy">
        <div class="phone-arena-actor enemy-actor${arenaHitSideClass(hitFx, 'enemy')}">
          <div class="sprite phone-arena-sprite enemy-sprite">
            ${enemySpriteInner(view, bossId, { attacking: enemyAttacking, attackElapsed })}
          </div>
          ${arenaPopHtml(hitFx, 'enemy')}
        </div>
        <div class="phone-arena-enemy-text">
          <span class="fighter-name">${escapeHtml(enemy.name)}</span>
          <span class="threat-tag">${enemy.boss ? 'BOSS' : 'HOSTILE'}</span>
        </div>
      </div>
      <div class="phone-arena-stats">${stats}</div>
    </div>
  </div>`;
}

function phoneUsableItems(view: RunView): ItemView[] {
  return view.items.filter((item) => {
    if (!item.equipped) return false;
    const def = ITEM_BY_ID.get(item.id);
    if (!def?.onUse) return false;
    if (def.uses !== undefined) {
      const used = item.data.uses ?? 0;
      if (used >= Math.max(1, Math.floor(def.uses))) return false;
    }
    if ((item.data._uses ?? 0) > 0) return false;
    return true;
  });
}

function renderPhoneFightHud(view: RunView): string {
  if (!isPhoneLayout() || view.phase.kind !== 'round') return '';
  const board = view.phase.board;
  const spellsCount = view.spells.length;
  return `<section class="phone-fight-hud" aria-label="Fight status">
    <div class="phone-hud-row phone-hud-map-row">
      <div class="phone-hud-floor">${renderLevelBadge(view)}</div>
      <div class="phone-hud-gold" aria-label="Gold: ${view.gold}"><span aria-hidden="true">🪙</span><b>${view.gold}</b></div>
    </div>
    ${renderPhoneArenaStrip(view, view.phase.boss, board)}
    <div class="phone-hud-row phone-hud-controls">
      <button class="phone-menu-toggle phone-hud-items-toggle" data-action="toggle-phone-items" data-tutorial="phone-items" aria-haspopup="true" aria-expanded="${phoneItemsOpen}">ITEMS</button>
      <div class="phone-hud-vitals">${renderPlayerVitals(view)}</div>
      <button class="phone-menu-toggle phone-hud-spells-toggle" data-action="toggle-phone-spells" data-tutorial="phone-spells" aria-haspopup="true" aria-expanded="${phoneSpellsOpen}">SPELLS${spellsCount ? ` <b>${spellsCount}</b>` : ''}</button>
    </div>
    ${phoneItemsOpen ? renderPhoneItemsMenu(view) : ''}
    ${phoneSpellsOpen ? renderPhoneSpellsMenu(view) : ''}
  </section>`;
}

function isPhoneVisitPhase(phase: RunView['phase']): boolean {
  return phase.kind === 'shop'
    || phase.kind === 'happening'
    || phase.kind === 'curse'
    || phase.kind === 'reward'
    || phase.kind === 'shopChoice'
    || phase.kind === 'bossIntro'
    || phase.kind === 'summary';
}

// Shop, events, curse drafts, and the post-fight summary reuse the fight HUD
// rows, but without the timer/incoming row or the reserved bottom usable-item bar.
function renderPhoneVisitHud(view: RunView): string {
  if (!isPhoneLayout() || !isPhoneVisitPhase(view.phase)) return '';
  const spellsCount = view.spells.length;
  const summary = view.phase.kind === 'summary' ? view.phase : null;
  const summaryLabel = summary?.outcome === 'solved'
    ? 'SOLVED'
    : summary?.outcome === 'timeout' ? "TIME'S UP" : 'FALLEN';
  return `<section class="phone-fight-hud phone-visit-hud" aria-label="Run status">
    <div class="phone-hud-row phone-hud-map-row">
      <div class="phone-hud-floor">${renderLevelBadge(view)}</div>
      <div class="phone-hud-gold" aria-label="Gold: ${view.gold}"><span aria-hidden="true">🪙</span><b>${view.gold}</b></div>
    </div>
    ${summary ? renderPhoneArenaStrip(view, summary.boss, null, summaryLabel) : ''}
    <div class="phone-hud-row phone-hud-controls">
      <button class="phone-menu-toggle phone-hud-items-toggle" data-action="toggle-phone-items" data-tutorial="phone-items" aria-haspopup="true" aria-expanded="${phoneItemsOpen}">ITEMS</button>
      <div class="phone-hud-vitals">${renderPlayerVitals(view)}</div>
      <button class="phone-menu-toggle phone-hud-spells-toggle" data-action="toggle-phone-spells" data-tutorial="phone-spells" aria-haspopup="true" aria-expanded="${phoneSpellsOpen}">SPELLS${spellsCount ? ` <b>${spellsCount}</b>` : ''}</button>
    </div>
    ${phoneItemsOpen ? renderPhoneItemsMenu(view) : ''}
    ${phoneSpellsOpen ? renderPhoneSpellsMenu(view) : ''}
  </section>`;
}

function renderPhoneItemsMenu(view: RunView): string {
  const items = view.items.length
    ? view.items.map((item) => renderItem(view, item)).join('')
    : `<p class="empty-note">No items yet. Shops and the Curse Broker fix that.</p>`;
  return `<div class="phone-dropdown phone-items-menu" role="menu" aria-label="Items">
    <div class="panel-head"><span class="panel-kicker">ITEMS</span><span class="count">${view.slots.used}/${view.slots.total}</span></div>
    <div class="phone-menu-list">${items}</div>
  </div>`;
}

function renderPhoneSpellsMenu(view: RunView): string {
  const stacks = new Map<string, { spell: SpellView; count: number }>();
  for (const spell of view.spells) {
    const entry = stacks.get(spell.id);
    if (entry) entry.count += 1;
    else stacks.set(spell.id, { spell, count: 1 });
  }
  const spells = stacks.size
    ? [...stacks.values()].map(({ spell, count }) => renderSpell(view, spell, count)).join('')
    : `<p class="empty-note">No spells. Food and item triggers make them.</p>`;
  return `<div class="phone-dropdown phone-spells-menu" role="menu" aria-label="Spells">
    <div class="panel-head"><span class="panel-kicker">SPELLS</span><span class="count">${view.spells.length}</span></div>
    <div class="phone-menu-list">${spells}</div>
  </div>`;
}

function renderPhoneItemBar(view: RunView): string {
  if (!isPhoneLayout() || view.phase.kind !== 'round') return '';
  const usable = phoneUsableItems(view);
  return `<div class="phone-item-bar" aria-label="Quick items">
    ${usable.length
      ? usable.map((item) => {
        const def = ITEM_BY_ID.get(item.id);
        return `<button class="btn phone-item-use" data-action="use" data-id="${escapeHtml(item.instance)}">
          <span aria-hidden="true">${itemIcon(item.id)}</span>${escapeHtml(def?.useLabel ?? def?.name ?? 'USE')}
        </button>`;
      }).join('')
      : ''}
  </div>`;
}

function renderFightAttackPopup(view: RunView, bossId?: string): string {
  if (!attackPopupOpen || !isPhoneLayout()) return '';
  const phase = view.phase;
  if (phase.kind !== 'round' && phase.kind !== 'summary') return '';
  const enemy = arenaEnemy(view, bossId);
  const board = phase.kind === 'round' ? phase.board : null;
  const stateEntries = board ? Object.entries(board.bossState) : [];
  const hitFx = currentArenaHit();
  const now = performance.now();
  const walkDelay = -((now - spritesStartedAt) % WALK_MS);
  const attackElapsed = arenaAttack ? Math.max(0, now - arenaAttack.startedAt) : 0;
  const playerAttacking = Boolean(arenaAttack && attackElapsed < ATTACK_MS && arenaAttack.who === 'player');
  const enemyAttacking = Boolean(arenaAttack && attackElapsed < ATTACK_MS && arenaAttack.who === 'enemy');
  return `<div class="fight-attack-popup" data-action="dismiss-attack-popup" role="dialog" aria-label="Attack">
    <div class="fight-attack-card">
      <span class="panel-kicker">${playerAttacking ? 'ATTACK' : 'HIT'}</span>
      <div class="mini-arena fight-attack-arena${hitFx ? ` arena-hit arena-hit-${hitFx.attacker}` : ''}" style="--enemy:${enemy.color}"${arenaHitAttrs(hitFx)}>
        <div class="mini-sky" aria-hidden="true"></div>
        <div class="mini-head">
          <span class="fighter-name">${escapeHtml(enemy.name)}</span>
          <span class="threat-tag">${enemy.boss ? 'BOSS' : 'HOSTILE'}</span>
        </div>
        ${bossStateChips(stateEntries)}
        <div class="mini-stage">
          <div class="mini-side player-side${arenaHitSideClass(hitFx, 'player')}">
            <div class="sprite player-sprite">
              ${playerSpriteInner(view, { attacking: playerAttacking, walkDelay, attackElapsed })}
            </div>
            <span class="mini-label">YOU</span>
            ${arenaPopHtml(hitFx, 'player')}
          </div>
          <div class="mini-center">
            <span class="mini-phase">${phaseLabel(view)}</span>
            <div class="mini-vs"><span>VS</span></div>
          </div>
          <div class="mini-side enemy-side${enemyAttacking ? ' attacking' : ''}${arenaHitSideClass(hitFx, 'enemy')}">
            <div class="sprite enemy-sprite">
              ${enemySpriteInner(view, bossId, { attacking: enemyAttacking, walkDelay, attackElapsed })}
            </div>
            <span class="mini-label">${enemy.boss ? 'BOSS' : 'FOE'}</span>
            ${arenaPopHtml(hitFx, 'enemy')}
          </div>
        </div>
      </div>
      <p class="fight-attack-hint">Tap to dismiss</p>
    </div>
  </div>`;
}

function renderMobileSpells(view: RunView): string {
  if (!isMobileLayout()) return '';
  if (view.spells.length === 0) {
    spellsDrawerOpen = false;
    return '';
  }
  const stacks = new Map<string, { spell: SpellView; count: number }>();
  for (const spell of view.spells) {
    const entry = stacks.get(spell.id);
    if (entry) entry.count += 1;
    else stacks.set(spell.id, { spell, count: 1 });
  }
  const spells = [...stacks.values()]
    .map(({ spell, count }) => renderSpell(view, spell, count))
    .join('');
  const spellsTabZ = spellsDrawerOpen ? MOBILE_OPEN_TAB_Z : MOBILE_SPELLS_TAB_Z;
  return `<div class="mobile-spells ${spellsDrawerOpen ? 'open' : ''}" data-morph-key="mobile-spells">
    <button class="mobile-spells-tab" style="--tab-offset:0px;--tab-z:${spellsTabZ};z-index:${spellsTabZ}" data-action="toggle-spells" data-tutorial="mobile-spells" aria-expanded="${spellsDrawerOpen}" aria-label="Spells" title="Spells">
      <span>SPELLS</span><b>${view.spells.length}</b>
    </button>
    <div class="mobile-spells-scrim" data-action="close-spells" aria-hidden="${spellsDrawerOpen ? 'false' : 'true'}"></div>
    <aside class="mobile-spells-drawer" aria-label="Spells" aria-hidden="${spellsDrawerOpen ? 'false' : 'true'}">
      <div class="panel-head"><span class="panel-kicker">SPELLS</span><span class="count">${view.spells.length}</span></div>
      <div class="spell-list" data-scroll-key="mobile-spells">${spells}</div>
    </aside>
  </div>`;
}

function renderMobileItemDrawers(view: RunView): string {
  if (!isMobileLayout()) return '';
  const owned = MOBILE_ITEM_TABS.filter((tab) => (
    view.items.some((item) => item.id === tab.id
      && ((tab.id !== 'the-list-glossary' && tab.id !== 'the-journal') || item.equipped))
  ));
  const hasSpellsTab = view.spells.length > 0;
  let nextOffset = hasSpellsTab ? mobileTabStep(MOBILE_TAB_HEIGHTS.spells) : 0;
  return owned.map((tab) => {
    const item = view.items.find((entry) => entry.id === tab.id)!;
    const open = isItemDrawerOpen(tab.key);
    const tabOffset = nextOffset;
    nextOffset += mobileTabStep(MOBILE_TAB_HEIGHTS.item);
    const tabZ = open ? MOBILE_OPEN_TAB_Z : MOBILE_ITEM_TAB_Z[tab.key];
    const itemName = escapeHtml(ITEM_BY_ID.get(tab.id)?.name ?? tab.id);
    return `<div class="mobile-item ${open ? 'open' : ''}" data-mobile-item="${tab.key}">
      <button class="mobile-item-tab" style="--tab-offset:${tabOffset}px;--tab-z:${tabZ};z-index:${tabZ}" data-action="toggle-${tab.key}" aria-expanded="${open}" aria-label="${itemName}" title="${itemName}">
        <span class="mobile-item-tab-emoji" aria-hidden="true">${itemIcon(tab.id)}</span>
      </button>
      <div class="mobile-item-scrim" data-action="close-${tab.key}" aria-hidden="${open ? 'false' : 'true'}"></div>
      <aside class="mobile-item-drawer" aria-label="${tab.title}" aria-hidden="${open ? 'false' : 'true'}">
        <div class="panel-head"><span class="panel-kicker">${tab.title}</span><span class="count">${escapeHtml(ITEM_BY_ID.get(item.id)?.name ?? item.id)}</span></div>
        <div class="mobile-item-body">${renderItem(view, item)}</div>
      </aside>
    </div>`;
  }).join('');
}

function renderChronicle(): string {
  if (chronicleEntries.length === 0) {
    return `<div class="chronicle" data-scroll-key="chronicle"><p class="empty-note">No actions recorded yet.</p></div>`;
  }
  const rows = chronicleEntries.slice().reverse().map((entry) => `
    <div class="chronicle-entry ${entry.kind}">
      <span class="chronicle-level">L${entry.level}</span>
      <span class="chronicle-text">${escapeHtml(entry.text)}</span>
    </div>`).join('');
  return `<div class="chronicle" data-scroll-key="chronicle" aria-label="Run chronicle" aria-live="polite">${rows}</div>`;
}

function renderSidePanel(view: RunView): string {
  const stacks = new Map<string, { spell: SpellView; count: number }>();
  for (const spell of view.spells) {
    const entry = stacks.get(spell.id);
    if (entry) entry.count += 1;
    else stacks.set(spell.id, { spell, count: 1 });
  }
  const spellEntries = [...stacks.values()];
  const spells = spellEntries.length
    ? spellEntries.map(({ spell, count }) => renderSpell(view, spell, count)).join('')
    : `<p class="empty-note">No spells. Food and item triggers make them.</p>`;
  const compactSpellRows = spellEntries.map(({ spell, count }) => {
    const def = SPELL_BY_ID.get(spell.id);
    const name = def?.name ?? spell.id;
    const description = def?.description ?? '';
    const canCast = def ? def.usable === 'any' || view.phase.kind === 'round' : false;
    return `<div class="spell-row" tabindex="0" data-tip="${escapeHtml(description)}" aria-label="${escapeHtml(`${name}\n${description}`)}">
      <span class="item-emoji" aria-hidden="true">${spellIcon(spell.id)}</span>
      <b>${escapeHtml(name)}</b>
      ${count > 1 ? `<span class="stack-badge">×${count}</span>` : ''}
      <button class="btn tiny item-use" data-action="cast" data-id="${escapeHtml(spell.instance)}" ${canCast ? '' : 'disabled'}>CAST</button>
    </div>`;
  }).join('');

  const blacklist = view.blacklist.length
    ? view.blacklist.map((word, index) => `<li><span>${String(index + 1).padStart(2, '0')}</span>${escapeHtml(word)}</li>`).join('')
    : `<li class="empty"><span>—</span>empty</li>`;

  const hasList = view.curses.some((curse) => curse.id === 'the-list');
  const blacklistLong = view.blacklist.length > 5;
  const blacklistTip = 'Blacklisted words can never be guessed again. The List adds the first guess of every round, and blacklisted words are never chosen as future answers. No limit.';
  const compactSpells = view.spells.length >= 4;
  const compactFloorplan = hasList || view.blacklist.length > 0 || view.curses.length > 4;

  const curseChips = view.curses.map((curse) => {
    const detail = curse.rules.length > 0
      ? curse.rules.join('\n')
      : curse.description;
    const partnerLine = curse.partners.length > 0
      ? `\n${curse.partners.length > 1 ? 'Partners' : 'Partner'}: ${curse.partners.map(languageName).join(', ')}`
      : '';
    const tip = `${curse.name}${curse.stacks > 1 ? ` ×${curse.stacks}` : ''}\n${detail}${partnerLine}`;
    return `<div class="curse-chip" tabindex="0" data-tip="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}"><b>${escapeHtml(curse.name)}</b>${curse.stacks > 1 ? `<em>×${curse.stacks}</em>` : ''}<span>${escapeHtml(curse.tags.join(' · '))}</span></div>`;
  }).join('');

  return `
  <aside class="panel side-panel">
    <section class="floorplan-panel${compactFloorplan ? ' collapsed' : ''}"${compactFloorplan ? ' tabindex="0" title="Hover or focus to expand the floor map"' : ''}>
      ${renderLevelBadge(view)}
    </section>
    <section class="spells-section" data-tutorial="spells">
      <div class="panel-head"><span class="panel-kicker">SPELLS</span><span class="count">${view.spells.length}</span></div>
      <div class="spell-list${compactSpells ? ' compact' : ''}">${compactSpells ? compactSpellRows : spells}</div>
    </section>
    <section>
      <div class="panel-head"><span class="panel-kicker">CURSES</span><span class="count">${view.curses.length}</span></div>
      <div class="curse-list">
        ${view.curses.length
          ? curseChips
          : `<p class="empty-note">No curses yet. The first draft comes after level 2.</p>`}
      </div>
    </section>
    ${view.purged.length ? `<section class="purged-panel">${renderPurgedLetters(view)}</section>` : ''}
    ${hasList ? `<section class="blacklist-panel${blacklistLong ? ' collapsed' : ''}" tabindex="0" data-tip="${escapeHtml(blacklistTip)}" aria-label="${escapeHtml(blacklistTip)}">
      <div class="panel-head"><span class="panel-kicker">BLACKLIST</span><span class="count">${view.blacklist.length}${blacklistLong ? ' · HOVER' : ''}</span></div>
      <ol class="blacklist" data-scroll-key="blacklist">${blacklist}</ol>
    </section>` : ''}
    ${view.revealed.length ? `<section>
      <div class="revealed">
        <span class="panel-kicker">${view.phase.kind === 'round' || view.phase.kind === 'summary' ? 'REVEALED THIS PUZZLE' : 'REVEALED'}</span>
        <div>${view.revealed.map(({ letter, status }) => `<span class="reveal-chip ${status}"><b>${escapeHtml(letter.toUpperCase())}</b><em>${status === 'present' ? 'IN WORD' : 'RULED OUT'}</em></span>`).join('')}</div>
      </div>
    </section>` : ''}
  </aside>`;
}

function renderCollectedLetters(view: RunView): string {
  return view.collectedReveals.length ? `<div class="revealed collected">
      <span class="panel-kicker">COLLECTED LETTERS</span>
      <div>${view.collectedReveals.map((letter) => `<span class="letter-chip" tabindex="0" data-tip="Permanently revealed for the rest of the run">${escapeHtml(letter.toUpperCase())}</span>`).join('')}</div>
    </div>` : '';
}

function renderPurgedLetters(view: RunView): string {
  return view.purged.length ? `<div class="purged" tabindex="0" data-tip="${escapeHtml(PURGED_TIP)}" aria-label="${escapeHtml(PURGED_TIP)}"><span class="panel-kicker">PURGED</span><div>${view.purged.map((letter) => `<span class="letter-chip" tabindex="0" data-tip="${escapeHtml(PURGED_TIP)}">${escapeHtml(letter.toUpperCase())}</span>`).join('')}</div></div>` : '';
}

function renderLetterLists(view: RunView): string {
  return `
    ${renderCollectedLetters(view)}
    ${renderPurgedLetters(view)}`;
}

function renderLetterLedger(view: RunView): string {
  if (!view.collectedReveals.length) return '';
  return `
  <section class="panel letter-ledger">${renderCollectedLetters(view)}
  </section>`;
}

function slotLabel(slots: number): string {
  if (slots <= 0) return 'NO ITEM SLOT';
  return `${slots} ITEM SLOT${slots === 1 ? '' : 'S'}`;
}

function renderItemsPanel(view: RunView): string {
  const shop = view.phase.kind === 'shop';
  const gear = view.items.filter((item) => item.slots > 0);
  const equippedGear = gear.filter((item) => item.equipped);
  const bagged = gear.filter((item) => !item.equipped);
  const compact = shop || view.items.length >= 4;
  const scrollable = (compact ? gear.length > 5 : view.items.length > 5)
    ? ' scrollable'
    : '';
  const seedline = `<div class="seedline">SEED ${escapeHtml(host.current?.seed ?? '')}</div>`;

  if (!compact) {
    const items = view.items.length
      ? view.items.map((item) => renderItem(view, item)).join('')
      : `<p class="empty-note">No items yet. Shops and the Curse Broker fix that.</p>`;
    return `
  <aside class="panel items-panel" data-tutorial="items-panel">
    <section class="rail-items">
      <div class="panel-head">
        <span class="panel-kicker">ITEMS</span>
        <span class="count">${view.slots.used}/${view.slots.total}${bagged.length ? ` · ${bagged.length} BAG` : ''}</span>
      </div>
      <div class="item-list${scrollable}" data-scroll-key="items">${items}</div>
    </section>
    ${seedline}
  </aside>`;
  }

  const canSell = shop && !view.curses.some((curse) => curse.id === 'chained');
  const freeSlots = Math.max(0, view.slots.total - equippedGear.length);
  const row = (item: ItemView) => {
    const def = ITEM_BY_ID.get(item.id);
    const description = def?.dynamicDescription?.(item.data) ?? def?.description ?? '';
    const name = escapeHtml(def?.name ?? item.id);
    const emoji = `<span class="item-emoji" aria-hidden="true">${itemIcon(item.id)}</span>`;
    if (!shop) {
      const usedThisRound = Boolean(def?.onUse) && (item.data._uses ?? 0) > 0;
      const canUseNow = !def?.useOnlyInRound || view.phase.kind === 'round';
      const disabled = usedThisRound || !canUseNow;
      const use = item.id === 'the-list-glossary'
        ? item.equipped
          ? '<button class="btn tiny item-use" data-action="open-list">OPEN</button>'
          : ''
        : item.id === 'the-journal'
          ? item.equipped
            ? `<button class="btn tiny item-use" data-action="open-journal" ${view.phase.kind === 'round' ? '' : 'disabled title="The journal is blank until the next fight."'}>READ</button>`
            : ''
          : item.equipped && def?.onUse
            ? `<button class="btn tiny item-use" data-action="use" data-id="${escapeHtml(item.instance)}" ${disabled ? 'disabled' : ''}${disabled ? ` title="${escapeHtml(!canUseNow ? 'Only usable during a fight.' : 'Already used this round.')}"` : ''}>${usedThisRound ? 'USED' : escapeHtml(def?.useLabel ?? 'USE')}</button>`
            : '';
      return `<div class="loadout-row ${item.equipped ? 'equipped' : 'bagged'}"
        tabindex="0" data-tip="${escapeHtml(description)}">
        ${emoji}<b>${name}</b><span class="slot-note">${slotLabel(item.slots)}</span>${use}
      </div>`;
    }
    const sellArmed = armedAction?.action === 'sell' && armedAction.id === item.instance;
    const sellAction = sellArmed ? 'confirm-sell' : 'arm-sell';
    const sellLabel = sellArmed
      ? `CONFIRM SELL · ${item.sellValue} G`
      : `SELL ${item.sellValue} G`;
    const open = item.id === 'the-list-glossary' && item.equipped
      ? '<button class="btn tiny item-use" data-action="open-list">OPEN</button>'
      : item.id === 'the-journal' && item.equipped
        ? `<button class="btn tiny item-use" data-action="open-journal" ${view.phase.kind === 'round' ? '' : 'disabled title="The journal is blank until the next fight."'}>READ</button>`
        : '';
    return `<div class="loadout-row ${item.equipped ? 'equipped' : 'bagged'}"
      draggable="true" tabindex="0"
      data-item="${escapeHtml(item.instance)}"
      data-action="${item.equipped ? 'unequip' : 'equip'}" data-id="${escapeHtml(item.instance)}"
      data-tip="${escapeHtml(description)}">
      ${emoji}<b>${name}</b><span class="slot-note">${slotLabel(item.slots)}</span>
      ${open}<button class="btn tiny item-sell" data-action="${sellAction}" data-id="${escapeHtml(item.instance)}" ${canSell ? '' : 'disabled'} aria-label="${sellArmed ? 'Confirm selling' : 'Sell'} ${name} for ${item.sellValue} gold">${sellLabel}</button>
    </div>`;
  };

  const empties = shop
    ? Array.from(
      { length: freeSlots },
      () => `<div class="loadout-row empty"><span class="item-emoji" aria-hidden="true">◌</span><b>EMPTY SLOT</b></div>`,
    ).join('')
    : '';

  return `
  <aside class="panel items-panel${shop ? ' loadout-panel' : ''}" data-tutorial="items-panel">
    <section class="rail-items">
      <div class="panel-head">
        <span class="panel-kicker">${shop ? 'LOADOUT' : 'ITEMS'}</span>
        <span class="count">${view.slots.used}/${view.slots.total}${shop ? ` · ${freeSlots} FREE` : ''}${bagged.length ? ` · ${bagged.length} BAG` : ''}</span>
      </div>
      ${shop ? `<p class="hint loadout-hint">Click or drag items to move them.${canSell ? '' : ' The Chained prevents selling.'}</p>` : ''}
      <div class="loadout-list${scrollable}" data-scroll-key="loadout">
        <div class="loadout-group"${shop ? ' data-drop="slot"' : ''}>
          <div class="loadout-group-head"><span class="panel-kicker">EQUIPPED</span><span class="count">${equippedGear.length}${shop ? `/${view.slots.total}` : ''}</span></div>
          ${equippedGear.map(row).join('')}${empties}
        </div>
        <div class="loadout-group"${shop ? ' data-drop="bag"' : ''}>
          <div class="loadout-group-head"><span class="panel-kicker">BAG</span><span class="count">${bagged.length}</span></div>
          ${bagged.length
            ? bagged.map(row).join('')
            : `<p class="empty-note">${shop ? 'Drag items here to bag them.' : 'Nothing in the bag.'}</p>`}
        </div>
      </div>
    </section>
    ${seedline}
  </aside>`;
}

function renderItem(view: RunView, item: ItemView): string {
  const def = ITEM_BY_ID.get(item.id);
  const name = def?.name ?? item.id;
  const description = def?.dynamicDescription?.(item.data) ?? def?.description ?? '';
  const data = Object.entries(item.data)
    .filter(([key, value]) => (
      (value !== 0 || key === 'fed')
      && !key.startsWith('_')
      && key !== 'readyAt'
      && key !== 'used'
      && key !== 'paid'
    ))
    .map(([key, value]) => (
      `<span class="data-chip">${escapeHtml(key === 'fed' ? 'FED' : key)} ${value}</span>`
    ))
    .join('');
  const spent = def?.initial?.used !== undefined && (item.data.used ?? 0) > 0;
  const usedThisRound = Boolean(def?.onUse) && (item.data._uses ?? 0) > 0;
  const usable = Boolean(def?.onUse);
  const canUseNow = !def?.useOnlyInRound || view.phase.kind === 'round';
  const useDisabled = usedThisRound || !canUseNow;
  const useTitle = !canUseNow
    ? 'Only usable during a fight.'
    : usedThisRound ? 'Already used this round.' : '';
  const rarityClass = def?.rarity === 'rare'
    ? 'rare'
    : def?.rarity === 'uncommon' ? 'uncommon' : '';
  return `
  <article class="item-card ${rarityClass} ${spent ? 'spent' : ''} ${!item.equipped && item.slots > 0 ? 'in-bag' : ''}" data-tip="${escapeHtml(description)}">
    <div class="item-top">
      <span class="item-emoji" aria-hidden="true">${itemIcon(item.id)}</span>
      <b>${escapeHtml(name)}</b>
      ${spent ? `<span class="item-state">SPENT</span>` : ''}
      ${usedThisRound ? `<span class="item-state">USED</span>` : ''}
      <span class="slot-note">${slotLabel(item.slots)}</span>
    </div>
    <p>${glossaryText(description)}</p>
    ${data ? `<div class="data-row">${data}</div>` : ''}
    ${!item.equipped && item.slots > 0 ? `<p class="bag-note">In the bag. Equip it in a shop.</p>` : ''}
    ${item.id === 'the-list-glossary'
      ? item.equipped
        ? '<button class="btn tiny" data-action="open-list">OPEN</button>'
        : ''
      : item.id === 'the-journal'
        ? item.equipped
          ? `<button class="btn tiny" data-action="open-journal" ${view.phase.kind === 'round' ? '' : 'disabled title="The journal is blank until the next fight."'}>READ</button>`
          : ''
        : usable
          ? `<button class="btn tiny" data-action="use" data-id="${escapeHtml(item.instance)}" ${useDisabled ? 'disabled' : ''}${useDisabled ? ` title="${escapeHtml(useTitle)}"` : ''}>${usedThisRound ? 'USED' : escapeHtml(def?.useLabel ?? 'USE')}</button>`
          : ''}
  </article>`;
}

function renderSpell(view: RunView, spell: SpellView, count: number): string {
  const def = SPELL_BY_ID.get(spell.id);
  const name = def?.name ?? spell.id;
  const description = def?.description ?? '';
  const canCast = def ? def.usable === 'any' || view.phase.kind === 'round' : false;
  return `
  <article class="spell-card">
    <div class="item-top">
      <span class="item-emoji" aria-hidden="true">${spellIcon(spell.id)}</span>
      <b>${escapeHtml(name)}</b>
      ${count > 1 ? `<span class="stack-badge">×${count}</span>` : ''}
      <span class="tag">SPELL</span>
    </div>
    <p>${glossaryText(description)}</p>
    <button class="btn tiny" data-action="cast" data-id="${escapeHtml(spell.instance)}" ${canCast ? '' : 'disabled'}>CAST</button>
  </article>`;
}

function tileRow(
  letters: string[],
  tiles?: string[],
  extraClass = '',
  wordLength = 5,
): string {
  const cells = Array.from({ length: wordLength }, (_, index) => {
    const rawLetter = letters[index] ?? '';
    const status = tiles?.[index] ?? '';
    const blank = status === 'blank' || rawLetter === ' ';
    const letter = blank ? '' : rawLetter;
    // Board tiles carry no corner check or dot markers; only the silver '~' and hidden '?' marks remain.
    const symbol = status === 'hit' ? '~' : status === 'hidden' ? '?' : '';
    const tutorial = status === 'hit' ? ' data-tutorial="silver-tile"' : '';
    return `<div class="tile ${blank ? 'blank' : (status || 'empty')} ${extraClass}"${tutorial}>
      <span class="tile-letter">${escapeHtml(letter)}</span>
      ${symbol ? `<span class="tile-mark">${symbol}</span>` : ''}
    </div>`;
  }).join('');
  return `<div class="board-row" style="grid-template-columns:repeat(${wordLength}, minmax(0, 1fr))">${cells}</div>`;
}

function renderBoard(board: BoardView): string {
  const rows: string[] = [];
  const guesses = board.guesses;
  const totalRows = Math.max(6, guesses.length + 1);

  // The engine starts multiplying damage at this row. Short Fuse moves the
  // boundary earlier; the divider is purely visual and never changes behavior.
  const firstMultiplied = Math.max(0, 5 - board.damageRampEarly);
  const dividerTip = 'Damage is multiplied after this guess. '
    + 'Wrong guesses below take ×2 damage, then ×3, ×4 and so on.'
    + (board.damageRampEarly > 0 ? ' Short Fuse moved this line earlier.' : '');

  for (let index = 0; index < totalRows; index++) {
    if (index === firstMultiplied) {
      rows.push(`<div class="board-divider" tabindex="0" data-tip="${escapeHtml(dividerTip)}" aria-label="${escapeHtml(dividerTip)}">
        <span class="board-divider-mark" aria-hidden="true">!</span>
        <span class="board-divider-rule" aria-hidden="true"></span>
        <span class="board-divider-icon" aria-hidden="true">⚔️</span>
        <span class="board-divider-rule" aria-hidden="true"></span>
        <span class="board-divider-mark" aria-hidden="true">!</span>
      </div>`);
    }
    if (index < guesses.length) {
      const guess = guesses[index];
      const counts = guess.counts
        ? `<div class="counts">${guess.counts.correct} in place · ${guess.counts.present} misplaced</div>`
        : '';
      rows.push(tileRow(guess.word.split(''), guess.tiles, '', board.wordLength) + counts);
    } else if (index === guesses.length) {
      rows.push(tileRow(input.split(''), undefined, 'input', board.wordLength));
    } else {
      rows.push(tileRow([], undefined, '', board.wordLength));
    }
  }

  return `
  <div class="board${board.wordLength === 6 ? ' word-6' : ''}" style="--board-cols:${board.wordLength}">${rows.join('')}</div>
  ${renderKeyboard(board)}`;
}

function renderKeyboard(board: BoardView): string {
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  return `<div class="keyboard">${rows.map((row, rowIndex) => {
    const keys = row.split('').map((letter) => {
      const status = board.keyboard[letter] ?? '';
      const hint = board.hints[letter];
      const hinted = hint ? 'hinted' : '';
      const title = status === 'purged'
        ? `${letter.toUpperCase()} · purged, can't be manually guessed`
        : status === 'hidden'
          ? `${letter.toUpperCase()} · hidden by a vision curse`
          : hint === 'present'
            ? `${letter.toUpperCase()} · revealed in the answer`
            : hint === 'absent'
              ? `${letter.toUpperCase()} · revealed not in the answer`
              : letter.toUpperCase();
      return `<button class="key ${status} ${hinted}" data-action="key" data-letter="${letter}" title="${title}" ${status === 'purged' ? 'disabled' : ''}>${letter}</button>`;
    }).join('');
    const tail = rowIndex === 2
      ? `<button class="key wide del" data-action="del" aria-label="Delete">DEL</button><button class="key wide enter" data-action="submit">ENTER</button>`
      : '';
    return `<div class="key-row">${keys}${tail}</div>`;
  }).join('')}</div>`;
}

function renderSummary(view: RunView, phase: Extract<PhaseView, { kind: 'summary' }>): string {
  const boss = phase.boss ? BOSS_BY_ID.get(phase.boss) : undefined;
  const miniboss = phase.boss === 'miniboss';
  const title = phase.outcome === 'solved' ? 'SOLVED' : phase.outcome === 'timeout' ? "TIME'S UP" : 'YOU DIED';
  const answers = phase.answers && phase.answers.length > 1
    ? `<div class="answer-list">${phase.answers.map((answer) => `<span>${escapeHtml(answer.toUpperCase())}</span>`).join('')}</div>`
    : '';
  return `
  <div class="phase-card summary ${phase.outcome}">
    <p class="panel-kicker">${boss
      ? `${miniboss ? 'MINIBOSS' : 'BOSS'} · ${escapeHtml(boss.name)}`
      : 'ROUND OVER'}</p>
    <h2>${title}</h2>
    <div class="answer-reveal">${escapeHtml(phase.answer.toUpperCase())}</div>
    ${answers}
    <div class="summary-facts">
      <div><b>${phase.guesses}</b><span>guesses</span></div>
      <div><b>${formatTime(phase.elapsedMs)}</b><span>on the clock</span></div>
      <div><b>${phase.outcome === 'solved' ? 'YES' : 'NO'}</b><span>solved</span></div>
      <div class="gold-fact"><b>+${phase.gold}</b><span>gold</span></div>
    </div>
    <p class="muted">${phase.outcome === 'solved'
      ? miniboss
        ? 'The Miniboss is down. You gain an item slot and a full heal. Choose one reward.'
        : boss
          ? 'The Floor Boss is down. Continue to the Mysterious Room to claim the run.'
          : 'The round is clear. Choose one reward and keep moving.'
      : phase.outcome === 'timeout'
        ? 'The clock took its cut, but the encounter still paid. No reward this time. The run continues if you do.'
        : 'The run is over. The save is gone.'}</p>
    ${phase.outcome !== 'died' ? `<button class="btn primary big" data-action="continue">${phase.rewardPending ? 'CLAIM REWARD →' : 'NEXT NODE →'}</button>` : ''}
  </div>`;
}

function renderReward(phase: Extract<PhaseView, { kind: 'reward' }>): string {
  const boss = phase.boss;
  const miniboss = phase.miniboss === true;
  const selectedId = pendingChoice?.kind === 'reward' ? pendingChoice.id : undefined;
  return `
  <div class="phase-card reward ${boss || miniboss ? 'boss-reward' : ''}">
    <p class="panel-kicker">${miniboss ? 'MINIBOSS REWARD' : boss ? 'BOSS REWARD' : 'REWARD'}</p>
    <h2>${miniboss ? 'Choose one prize' : boss ? 'Choose one reward' : 'Choose one'}</h2>
    <p class="muted">${miniboss
      ? 'Choose one: a rare meal or a rare item. You already gained an item slot and a full heal.'
      : boss
        ? 'Choose one. Rare items work while equipped, use one item slot each, and last for the rest of the run.'
        : 'Choose one: coins, a spell, or a meal. Rarely, a rare item.'}</p>
    <div class="reward-grid">
      ${phase.options.map((option) => {
        const def = option.kind === 'item' ? ITEM_BY_ID.get(option.def ?? '') : undefined;
        const icon = option.kind === 'item'
          ? itemIcon(option.def ?? '')
          : option.kind === 'spell'
            ? spellIcon(option.def ?? '')
            : option.kind === 'eat'
              ? foodIcon(option.def ?? '')
              : '🪙';
        const isRareItem = option.kind === 'item' && option.rarity === 'rare';
        const isRareFood = option.kind === 'eat' && option.rarity === 'rare';
        const rarityClass = isRareItem || isRareFood
          ? 'rare'
          : option.rarity === 'uncommon' ? 'uncommon' : '';
        const description = option.kind === 'eat'
          ? foodDescription(option.description)
          : option.description;
        const selected = selectedId === option.id;
        const slots = option.kind === 'item'
          ? def?.slots ?? (def?.kind === 'gear' ? 1 : 0)
          : option.kind === 'spell' || option.kind === 'eat' ? 0 : null;
        return `
        <button class="reward-card ${option.kind} ${rarityClass} ${selected ? 'selected' : ''}" data-action="select-reward" data-id="${escapeHtml(option.id)}" aria-pressed="${selected}" data-tip="${escapeHtml(description)}">
          <span class="reward-top">
            <span class="reward-icon" aria-hidden="true">${icon}</span>
            ${option.kind === 'spell'
              ? '<span class="tag spell-tag">SPELL</span>'
              : option.kind === 'eat'
                ? '<span class="tag food-tag">FOOD</span>'
                : slots !== null ? `<span class="slot-note">${slotLabel(slots)}</span>` : ''}
          </span>
          <b>${escapeHtml(option.label)}</b>
          <span>${glossaryText(description)}</span>
          <span class="card-select">${selected ? 'SELECTED' : 'SELECT'}</span>
        </button>`;
      }).join('')}
    </div>
    <div class="choice-confirm" role="status" aria-live="polite">
      <button class="btn primary" data-action="confirm-reward" ${selectedId ? '' : 'disabled'}>${selectedId ? 'CONFIRM REWARD' : 'SELECT A REWARD'}</button>
      <p class="hint">Tap a reward to inspect it. Nothing is claimed until you confirm.</p>
    </div>
  </div>`;
}

function offerInfo(offer: Offer): { name: string; description: string; slots: number; icon: string } {
  if (offer.kind === 'item') {
    const def = ITEM_BY_ID.get(offer.def);
    return {
      name: def?.name ?? offer.def,
      description: def?.description ?? '',
      slots: def?.slots ?? (def?.kind === 'gear' ? 1 : 0),
      icon: itemIcon(offer.def),
    };
  }
  if (offer.kind === 'spell') {
    const def = SPELL_BY_ID.get(offer.def);
    return { name: def?.name ?? offer.def, description: def?.description ?? '', slots: 0, icon: spellIcon(offer.def) };
  }
  const def = FOOD_BY_ID.get(offer.def);
  return { name: def?.name ?? offer.def, description: def?.description ?? '', slots: 0, icon: foodIcon(offer.def) };
}

function renderCurse(phase: Extract<PhaseView, { kind: 'curse' }>, view: RunView): string {
  const bossTotal = phase.total ?? 3;
  const bossStep = bossTotal - (phase.remaining ?? 1) + 1;
  const selectedId = pendingChoice?.kind === 'curse' ? pendingChoice.id : undefined;
  const language = activeLanguage();
  return `
  <div class="phase-card curse-draft">
    <p class="panel-kicker">${phase.boss
      ? `BOSS PREP · CURSE ${bossStep}/${bossTotal}`
      : phase.starting ? 'STARTING CURSE' : 'CURSE DRAFT'}</p>
    <h2>${phase.boss ? 'Choose a curse for the fight' : 'Choose a burden'}</h2>
    <p class="muted">${phase.boss
      ? 'The boss waits. Take this burden, then face what comes next.'
      : 'Every curse here affects every future encounter. You must take one.'}</p>
    <div class="curse-grid" data-tutorial="curse-grid">
      ${phase.options.map((id) => {
        const def = CURSE_BY_ID.get(id);
        if (!def) return '';
        const selected = selectedId === def.id;
        // Preview the stack the player would reach by taking this card, so a
        // second Bilingualism take reads as Trilingualism.
        const current = view.curses.find((curse) => curse.id === def.id)?.stacks ?? 0;
        const text = localizedCurseAtStacks(def, Math.min(def.maxStacks, current + 1), language);
        return `
        <button class="curse-card ${selected ? 'selected' : ''}" data-action="select-curse" data-id="${escapeHtml(def.id)}" data-tutorial="curse-card" aria-pressed="${selected}" data-tip="${escapeHtml(`${text.name}\n${text.rules.join('\n')}`)}" style="--enemy:${bossColor(def.art)}">
          <div class="curse-card-art" aria-hidden="true">${enemyArt(def.art)}</div>
          <span class="tag">${def.tags.join(' · ').toUpperCase()}</span>
          <b>${escapeHtml(text.name)}</b>
          <p>${escapeHtml(text.description)}</p>
          <ul>${text.rules.map((rule) => `<li>${escapeHtml(rule)}</li>`).join('')}</ul>
          <span class="curse-take">${selected ? 'SELECTED' : 'SELECT'}</span>
        </button>`;
      }).join('')}
    </div>
    <div class="choice-confirm" data-tutorial="curse-confirm" role="status" aria-live="polite">
      <button class="btn primary" data-action="confirm-curse" ${selectedId ? '' : 'disabled'}>${selectedId ? 'CONFIRM CURSE' : 'SELECT A CURSE'}</button>
      <p class="hint">Tap a curse to inspect it. Nothing is taken until you confirm.</p>
    </div>
  </div>`;
}

function renderCurseRemovalModal(view: RunView): string {
  if (view.pendingCurseRemoval <= 0) return '';
  const selectedId = pendingChoice?.kind === 'remove-curse' ? pendingChoice.id : undefined;
  return `
  <div class="modal" data-morph-key="curse-removal-modal">
    <div class="modal-card">
      <p class="panel-kicker">CURSE REMOVAL</p>
      <h2>Choose one burden</h2>
      <p class="muted">One stack is removed. Permanent stat losses already suffered are not refunded.</p>
      ${view.curses.some((curse) => curse.id === 'bilingualism' && curse.stacks > 1)
        ? '<p class="muted">Removing a stack from Trilingualism drops the most recently added partner.</p>'
        : ''}
      <div class="curse-removal-list">
        ${view.curses.map((curse) => {
          const selected = selectedId === curse.id;
          const partners = curse.partners.length > 0
            ? `<small>${curse.partners.length > 1 ? 'Partners' : 'Partner'}: ${escapeHtml(curse.partners.map(languageName).join(', '))}</small>`
            : '';
          return `
          <button class="btn ${selected ? 'selected' : ''}" data-action="select-remove-curse" data-id="${escapeHtml(curse.id)}" aria-pressed="${selected}">
            ${escapeHtml(curse.name)}${curse.stacks > 1 ? ` ×${curse.stacks}` : ''}${partners}
          </button>
        `;
        }).join('')}
      </div>
      <div class="choice-confirm" role="status" aria-live="polite">
        <button class="btn primary" data-action="confirm-remove-curse" ${selectedId ? '' : 'disabled'}>${selectedId ? 'CONFIRM REMOVAL' : 'SELECT A CURSE'}</button>
        <p class="hint">Tap a curse to mark it. Nothing is removed until you confirm.</p>
      </div>
    </div>
  </div>`;
}

function renderShopChoice(): string {
  return `
  <div class="phase-card shop-choice">
    <p class="panel-kicker">A LIGHT IN THE ROAD</p>
    <h2>Shop or rest?</h2>
    <p class="muted">A merchant has set out a stall beside an inn. The inn might leave you time for both.</p>
    <div class="shop-choice-grid">
      <button class="shop-choice-card" data-action="choose" data-id="shop">
        <span class="choice-glyph" aria-hidden="true">🛒</span>
        <b>Shop</b>
        <span>Spend gold on items, food, and spells. Rerolls start at 1g.</span>
      </button>
      <button class="shop-choice-card" data-action="choose" data-id="inn">
        <span class="choice-glyph" aria-hidden="true">🛏️</span>
        <b>Inn</b>
        <span>Gain +6 max HP, then heal to full. 30% chance the shop stays open.</span>
      </button>
    </div>
    <p class="hint">The inn grants +6 max HP and heals you to full. 30% of the time, you can visit the shop afterward.</p>
  </div>`;
}

function renderShop(view: RunView, phase: Extract<PhaseView, { kind: 'shop' }>): string {
  const coupon = phase.purchases === 0
    ? view.items.reduce((max, item) => {
      const def = ITEM_BY_ID.get(item.id);
      return item.equipped && def?.shopDiscount
        ? Math.max(max, def.shopDiscount)
        : max;
    }, 0)
    : 0;
  const offers = phase.offers.length
    ? phase.offers.map((offer) => {
      const info = offerInfo(offer);
      const isFood = offer.kind === 'eat';
      const description = isFood ? foodDescription(info.description) : info.description;
      const applies = offer.kind === 'item' || offer.kind === 'eat';
      const finalPrice = Math.max(1, offer.price - (applies ? coupon : 0));
      const cannotAfford = view.gold < finalPrice;
      const spellsFull = offer.kind === 'spell' && view.spells.length >= MAX_SPELLS;
      const unavailable = cannotAfford || spellsFull;
      const itemDef = offer.kind === 'item' ? ITEM_BY_ID.get(offer.def) : undefined;
      const def = itemDef
        ?? (offer.kind === 'eat' ? FOOD_BY_ID.get(offer.def) : undefined);
      const rarity = def?.shopRarity ?? def?.rarity;
      const isRare = rarity === 'rare';
      const isUncommon = !isRare && rarity === 'uncommon';
      const slotTip = isFood
        ? ` data-tip="${FOOD_SPACE_TIP}" tabindex="0" aria-label="${FOOD_SPACE_TIP}"`
        : '';
      const price = offer.sale && offer.originalPrice
        ? `<s>${offer.originalPrice} G</s> ${finalPrice} G`
        : applies && coupon > 0
          ? `<s>${offer.price} G</s> ${finalPrice} G`
          : `${offer.price} G`;
      return `
      <article class="offer-card ${isFood ? 'food' : offer.kind} ${unavailable ? 'unavailable' : ''} ${offer.sale ? 'sale' : ''} ${isRare ? 'rare' : isUncommon ? 'uncommon' : ''}"${isFood ? ' data-tutorial="food-offer"' : offer.kind === 'item' ? ' data-tutorial="item-offer"' : ''}>
        <div class="offer-top">
          <span class="item-emoji" aria-hidden="true">${info.icon}</span>
          <div class="offer-badges">
            ${offer.sale ? '<span class="tag sale-tag">50% OFF</span>' : ''}
            ${offer.kind === 'spell'
              ? '<span class="tag spell-tag">SPELL</span>'
              : isFood
                ? `<span class="tag food-tag"${slotTip}>FOOD</span>`
                : `<span class="slot-note">${slotLabel(info.slots)}</span>`}
          </div>
        </div>
        <h3>${escapeHtml(info.name)}</h3>
        <p>${glossaryText(description)}</p>
        <button class="btn primary" data-action="buy" data-id="${escapeHtml(offer.id)}" ${unavailable ? 'disabled' : ''}${spellsFull ? ` title="Spell slots full (${MAX_SPELLS}/${MAX_SPELLS})."` : ''}>BUY · ${price}</button>
      </article>`;
    }).join('')
    : `<p class="empty-note">The shelves are bare. Reroll or leave.</p>`;

  return `
  <div class="phase-card shop">
    ${coupon > 0 ? `<p class="hint coupon-hint">Coupon Book: the first item or food purchase costs ${coupon} less.</p>` : ''}
    <div class="offer-grid" data-tutorial="shop-offers">${offers}</div>
    <div class="shop-actions" data-tutorial="shop-actions">
      <button class="btn" data-action="reroll">REROLL · ${phase.rerollCost} G</button>
      <button class="btn ghost" data-action="continue">LEAVE →</button>
    </div>
    <p class="hint">Rearrange items in the loadout on the left. Shops carry items, foods, and one wildcard offer. Curses can remove item slots. Food is eaten on purchase. One item is always half price, and each reroll costs double the last. Rare items are very rare finds; each uses one item slot.</p>
  </div>`;
}

function happeningPreviews(
  phase: Extract<PhaseView, { kind: 'happening' }>,
  optionId: string,
): string {
  if (phase.happening === 'hollow-pocket' && optionId === 'gamble') {
    const curse = phase.previewCurse ? CURSE_BY_ID.get(phase.previewCurse) : undefined;
    const curseTextValue = curse ? localizedCurse(curse, activeLanguage()) : undefined;
    const curseTip = curseTextValue ? `${curseTextValue.name}\n${curseTextValue.rules.join('\n')}` : 'One random eligible curse.';
    return `<div class="preview-row">
      <span class="preview-chip curse" tabindex="0" data-tip="${escapeHtml(curseTip)}">
        <span class="preview-icon" aria-hidden="true">?</span>
        50% - ${escapeHtml(curseTextValue?.name ?? 'Random curse')}
      </span>
    </div>`;
  }
  if (phase.happening === 'forbidden-feast' && optionId === 'eat') {
    const food = phase.previewFood ? FOOD_BY_ID.get(phase.previewFood) : undefined;
    const curse = phase.previewCurse ? CURSE_BY_ID.get(phase.previewCurse) : undefined;
    const curseTextValue = curse ? localizedCurse(curse, activeLanguage()) : undefined;
    const foodTip = food
      ? `${food.name}\n${foodDescription(food.description)}`
      : 'One random rare food.';
    const curseTip = curseTextValue ? `${curseTextValue.name}\n${curseTextValue.rules.join('\n')}` : 'One random eligible curse.';
    return `<div class="preview-row">
      <span class="preview-chip" tabindex="0" data-tip="${escapeHtml(foodTip)}">
        <span class="preview-icon" aria-hidden="true">${food ? foodIcon(food.id) : '??'}</span>
        RARE - ${escapeHtml(food?.name ?? 'Random rare food')}
      </span>
      <span class="preview-chip curse" tabindex="0" data-tip="${escapeHtml(curseTip)}">
        <span class="preview-icon" aria-hidden="true">?</span>
        50% - ${escapeHtml(curseTextValue?.name ?? 'Random curse')}
      </span>
    </div>`;
  }
  if (phase.happening !== 'the-bargain' || optionId !== 'draw') return '';
  const item = phase.previewItem ? ITEM_BY_ID.get(phase.previewItem) : undefined;
  const curse = phase.previewCurse ? CURSE_BY_ID.get(phase.previewCurse) : undefined;
  const curseTextValue = curse ? localizedCurse(curse, activeLanguage()) : undefined;
  const itemTip = item ? `${item.name}\n${item.description}` : 'One random available item.';
  const curseTip = curseTextValue ? `${curseTextValue.name}\n${curseTextValue.rules.join('\n')}` : 'One random eligible curse.';
  return `<div class="preview-row">
    <span class="preview-chip" tabindex="0" data-tip="${escapeHtml(itemTip)}">
      <span class="preview-icon" aria-hidden="true">${item ? itemIcon(item.id) : '🎁'}</span>
      60% · ${escapeHtml(item?.name ?? 'Random item')}
    </span>
    <span class="preview-chip curse" tabindex="0" data-tip="${escapeHtml(curseTip)}">
      <span class="preview-icon" aria-hidden="true">✦</span>
      40% · ${escapeHtml(curseTextValue?.name ?? 'Random curse')}
    </span>
  </div>`;
}

function renderHappening(phase: Extract<PhaseView, { kind: 'happening' }>): string {
  const def = HAPPENING_BY_ID.get(phase.happening);
  const resolved = phase.resolved;
  if (def?.story) {
    const story = def.story;
    const player = host.current?.character;
    const pair = story.pair;
    let left = story.character;
    let right = story.speaker && story.speaker !== left ? story.speaker : story.partner;
    if (story.kind === 'vignette') {
      left = player ?? story.character;
      right = story.character;
    } else if (pair) {
      left = player && pair.includes(player) ? player : pair[0];
      right = pair[0] === left ? pair[1] : pair[0];
    }
    const companion = def.id === 'intro-runner' && parrotLeftPortrait
      ? { name: 'Evil Parrot', src: parrotLeftPortrait }
      : undefined;
    const leftName = CHARACTER_BY_ID.get(left)?.name ?? left;
    const rightName = companion ? companion.name : right ? CHARACTER_BY_ID.get(right)?.name ?? right : '';
    const sprite = (id: string | undefined): string => {
      const portrait = id ? portraitUrl(id) : undefined;
      if (portrait) {
        return `<img class="story-portrait story-sprite" src="${portrait}" alt="" aria-hidden="true" loading="lazy">`;
      }
      return id
        ? `<i class="character-sprite story-sprite ${characterPortraitClass(id)}" style="${spriteStyle(characterSprite(id))}" aria-hidden="true"></i>`
        : '';
    };
    const rightSprite = companion
      ? `<img class="story-portrait story-sprite" src="${companion.src}" alt="" aria-hidden="true" loading="lazy">`
      : sprite(right);
    const hasRight = Boolean(right || companion);
    const kicker = story.kind === 'pair'
      ? 'TWO SEARCHES CROSS'
      : story.kind === 'vignette'
        ? 'MID-QUEST'
        : story.kind === 'intro'
          ? 'BEFORE THE FIRST FLOOR'
          : `CHAPTER ${story.chapter ?? ''}`;
    return `
    <div class="phase-card happening story ${story.kind}">
      <p class="panel-kicker">${kicker}</p>
      <h2>${escapeHtml(def.name)}</h2>
      <div class="story-stage ${hasRight ? 'two' : ''}">
        <div class="story-figure">
          <span class="story-name">${escapeHtml(leftName)}</span>
          ${sprite(left)}
        </div>
        ${hasRight ? `<div class="story-figure right">
          <span class="story-name">${escapeHtml(rightName)}</span>
          ${rightSprite}
        </div>` : ''}
      </div>
      <p class="story-dialogue">${glossaryText(def.description)}</p>
      ${resolved
        ? `<div class="resolution ${resolved.success ? 'good' : 'bad'}">${escapeHtml(resolved.text)}</div><button class="btn primary big" data-action="continue">CONTINUE →</button>`
        : `<div class="option-list story-options">
          ${phase.options.map((option) => `
            <article class="happening-option story-option">
              <div>
                <b>${escapeHtml(option.label)}</b>
                <p>${glossaryText(option.description)}</p>
              </div>
              <button class="btn" data-action="choose" data-id="${escapeHtml(option.id)}">${story.kind === 'intro' ? 'BEGIN' : 'CHOOSE'}</button>
            </article>`).join('')}
        </div>`}
    </div>`;
  }
  return `
  <div class="phase-card happening">
    <p class="panel-kicker">AN INTERRUPTION</p>
    <h2>${escapeHtml(def?.name ?? phase.happening)}</h2>
    <p class="happening-desc">${glossaryText(def?.description ?? '')}</p>
    ${resolved
      ? `<div class="resolution ${resolved.success ? 'good' : 'bad'}">${escapeHtml(resolved.text)}</div><button class="btn primary big" data-action="continue">CONTINUE →</button>`
      : `<div class="option-list">
        ${phase.options.map((option) => {
          return `
          <article class="happening-option ${option.locked ? 'locked' : ''}">
            <div>
              <b>${escapeHtml(option.label)}</b>
              <p>${glossaryText(option.description)}</p>
              ${happeningPreviews(phase, option.id)}
              ${option.requiresSpell
                ? `<span class="warn">${option.locked
                  ? `NEEDS ${escapeHtml((SPELL_BY_ID.get(option.requiresSpell)?.name ?? option.requiresSpell).toUpperCase())}`
                  : 'TRADES ONE SPELL'}</span>`
                : option.requiresAnySpell
                  ? `<span class="warn">${option.locked ? 'NEEDS A SPELL' : 'TRADES A RANDOM SPELL'}</span>`
                  : ''}
              ${option.costGold ? `<span class="warn">Costs ${option.costGold} gold${option.fallbackPct ? ` · or ${Math.round(option.fallbackPct * 100)}% of your gold` : ''}</span>` : ''}
            </div>
            <div class="odds">
              ${option.outcomes.map((outcome) => `<span>${outcome.chancePct}% · ${escapeHtml(outcome.text)}</span>`).join('')}
            </div>
            <button class="btn" data-action="choose" data-id="${escapeHtml(option.id)}" ${option.locked ? 'disabled' : ''}>CHOOSE</button>
          </article>`;
        }).join('')}
      </div>`}
  </div>`;
}

function renderOver(phase: Extract<PhaseView, { kind: 'over' }>): string {
  const victory = phase.result === 'victory';
  const stats = phase.stats;
  const ascension = host.current?.ascension ?? 0;
  const unlocked = readMeta().ascension;
  const ascNote = victory
    ? unlocked > ascension
      ? `ASCENSION ${unlocked} UNLOCKED`
      : ascension > 0
        ? `ASCENSION ${ascension} CLEARED`
        : ''
    : ascension > 0
      ? `ASCENSION ${ascension}`
      : '';
  const missed = phase.answers && phase.answers.length > 1
    ? `<div class="answer-list">${phase.answers.map((answer) => `<span>${escapeHtml(answer.toUpperCase())}</span>`).join('')}</div>`
    : '';
  const reveal = !victory && phase.answer
    ? `<div class="over-answer">
        <span class="over-answer-label">${missed ? 'THE PUZZLES YOU MISSED' : 'THE WORD YOU MISSED'}</span>
        ${missed || `<b>${escapeHtml(phase.answer.toUpperCase())}</b>`}
      </div>`
    : '';
  const equipped = (phase.equippedItems ?? []).map((id) => {
    const def = ITEM_BY_ID.get(id);
    const name = def?.name ?? id;
    return { name, tip: `${name}\n${def?.description ?? ''}` };
  });
  const deathCharacter = host.current?.character ?? 'runner';
  const deathSprite = characterSprite(deathCharacter);
  const deathLabel = CHARACTER_BY_ID.get(deathCharacter)?.name ?? 'The Soldier';
  let defeatFighter = '';
  if (!victory) {
    const deathPortrait = portraitUrl(deathCharacter, 'defeated');
    if (deathPortrait) {
      defeatFighter = `<div class="over-fighter">
        <img class="over-portrait" src="${deathPortrait}" alt="${escapeHtml(deathLabel)} defeated">
      </div>`;
    } else {
      const deathElapsed = playerDeathStartedAt === null ? DEATH_MS : performance.now() - playerDeathStartedAt;
      const deathDelay = -Math.max(0, Math.min(deathElapsed, DEATH_MS));
      defeatFighter = `<div class="over-fighter" aria-hidden="true">
        <i class="character-sprite ${characterPortraitClass(deathCharacter)} dead" aria-label="${escapeHtml(deathLabel)}" style="${spriteStyle(deathSprite)};--death-delay:${deathDelay}ms"></i>
      </div>`;
    }
  }
  const simpleWordsAsk = !victory && simpleWordsAskOffered && !simpleWords && !simpleWordsPromptDismissed
    ? `<div class="simple-words-ask">
        <p><b>Want easier words next run?</b> Simple Words skips rare, irregular and loanword answers. You can still guess every word.</p>
        <div class="over-actions">
          <button class="btn primary" data-action="simple-words-yes">TURN ON SIMPLE WORDS</button>
          <button class="btn ghost" data-action="simple-words-no">NO THANKS</button>
        </div>
      </div>`
    : !victory && simpleWords
      ? `<p class="simple-words-on">SIMPLE WORDS IS ON FOR YOUR NEXT RUN</p>`
      : '';
  const nextRunGold = readMeta().nextRunGold;
  const nextRunGoldPopup = nextRunGold > 0
    ? `<div class="over-gold-bonus" role="status">
        <span class="over-answer-label">THE EIGHTH FLOOR REMEMBERS</span>
        <b>NEXT RUN: +${nextRunGold} GOLD</b>
      </div>`
    : '';
  return `
  <div class="over-screen ${victory ? 'victory' : 'defeat'}">
    ${defeatFighter}
    <p class="kicker">RUN OVER</p>
    <h1>${victory ? 'THE LIST IS YOURS' : 'THE LIST CLOSES'}</h1>
    <p class="tagline">${victory
      ? 'Twenty-four floors. Every curse. The words you gave up are the ones that carried you.'
      : 'The word that ended you is written below. It will not be so kind next time.'}</p>
    ${ascNote ? `<p class="ascension-result">${ascNote}</p>` : ''}
    ${simpleWordsAsk}
    ${reveal}
    ${nextRunGoldPopup}
    <div class="stats-grid">
      <div><b>${stats.rounds}</b><span>rounds</span></div>
      <div><b>${stats.guesses}</b><span>guesses</span></div>
      <div><b>${stats.bosses}</b><span>bosses</span></div>
      <div><b>${stats.goldEarned}</b><span>gold earned</span></div>
      <div><b>${stats.damageTaken}</b><span>damage taken</span></div>
      <div><b>${stats.timeouts}</b><span>timeouts</span></div>
    </div>
    ${equipped.length > 0 ? `<div class="over-loadout">
      <span class="over-answer-label">EQUIPPED AT THE END</span>
      <div>${equipped.map((entry) => `<span tabindex="0" data-tip="${escapeHtml(entry.tip)}">${escapeHtml(entry.name)}</span>`).join('')}</div>
    </div>` : ''}
    <div class="over-actions">
      ${victory
        ? `<button class="btn primary big" data-action="title">TITLE</button>`
        : `<button class="btn primary big" data-action="new-run" data-character="${escapeHtml(deathCharacter)}">NEW RUN</button>`}
      <button class="btn ghost big" data-action="stats">STATS</button>
      ${victory ? '' : `<button class="btn ghost big" data-action="title">TITLE</button>`}
    </div>
    <p class="hint">The active save was deleted. Meta record remains.</p>
  </div>`;
}

function renderDamageTutorial(): string {
  return `
  <div class="modal damage-tutorial" data-morph-key="damage-tutorial">
    <div class="modal-card">
      <p class="panel-kicker">DAMAGE</p>
      <h2>The monster hits back</h2>
      <ul class="damage-rules">
        <li>Your first guess each round is free. After that, a wrong guess is a <b>Hit (HP damage)</b>, and from the <b>6th guess</b> the damage climbs.</li>
        <li>Correct guesses and autoguesses never hurt you. Autoguesses fit the row: a short word leaves a blank cell in front; a long word is cut (the last letter, or the first if that makes a real word). Blanks and cut letters reveal nothing. The <b>20th guess</b> solves the round automatically.</li>
        <li><b>Armor absorbs damage first.</b> Only what gets through reaches HP.</li>
      </ul>
      <button class="tutorial-check ${damageTutorialMute ? 'checked' : ''}" data-action="toggle-damage-tutorial-mute" role="checkbox" aria-checked="${damageTutorialMute}">
        <span class="tutorial-box" aria-hidden="true">${damageTutorialMute ? '✓' : ''}</span>
        Don't remind me
      </button>
      <button class="btn primary big" data-action="dismiss-damage-tutorial">GOT IT</button>
    </div>
  </div>`;
}

interface TutorialStep {
  kicker: string;
  title: string;
  body: string;
  target: string;
}

const TUTORIALS: Record<TutorialKind, TutorialStep[]> = {
  shop: [
    {
      kicker: 'THE SHOP',
      title: 'Spend gold. Leave stronger.',
      body: 'Buy gear, food, and spells here. Pick an offer, then keep shopping until you leave.',
      target: '[data-tutorial="shop-offers"]',
    },
    {
      kicker: 'INVENTORY SLOTS',
      title: 'Equipped items work.',
      body: 'Your loadout shows used and total slots. Equipped gear is active; bagged gear is not. Click or drag items to move them.',
      target: '[data-tutorial="items-panel"]',
    },
    {
      kicker: 'FOOD',
      title: 'Food never takes a slot.',
      body: 'Food is eaten the moment you buy it and applies immediately. It cannot be equipped, sold, or saved.',
      target: '[data-tutorial="food-offer"]',
    },
    {
      kicker: 'ITEMS',
      title: 'Items take a slot.',
      body: 'Items use inventory slots while equipped. Rare items are still ordinary items with a slot.',
      target: '[data-tutorial="item-offer"]',
    },
    {
      kicker: 'SPELLS',
      title: 'Spells are your actions.',
      body: 'Spells you own live here. Cast them during a fight. There is no limit to how many spells you can hold, and shops can sell more.',
      target: '[data-tutorial="spells"]',
    },
    {
      kicker: "WHEN YOU'RE DONE",
      title: 'Reroll or leave.',
      body: 'Rerolls cost gold and double each time. Leave when your build is ready.',
      target: '[data-tutorial="shop-actions"]',
    },
  ],
  curse: [
    {
      kicker: 'CURSE DRAFT',
      title: 'Take one curse.',
      body: 'You must take one. A curse is permanent: it stays with you for the rest of the run and makes the climb harder.',
      target: '[data-tutorial="curse-grid"]',
    },
    {
      kicker: 'WHAT CURSES DO',
      title: 'Every curse twists a rule.',
      body: 'Each one raises the cost somewhere: damage, HP, slots, shops, healing, or the clock. Some stack; some do not.',
      target: '[data-tutorial="curse-card"]',
    },
    {
      kicker: 'CONFIRM',
      title: 'Select, then confirm.',
      body: 'Tap a curse to inspect its burden. Nothing is taken until you confirm.',
      target: '[data-tutorial="curse-confirm"]',
    },
  ],
  silver: [
    {
      kicker: 'SILVER TILES',
      title: 'In the word. Not pinned down.',
      body: 'A silver tile means that letter is in the word, but it does not tell you whether it belongs in that position. Try it elsewhere to narrow down where it goes.',
      target: '[data-tutorial="silver-tile"]',
    },
  ],
  journal: [
    {
      kicker: 'THE JOURNAL',
      title: 'A previous runner tried this word.',
      body: 'The Journal shows one full attempt at the current answer. Page 01 is always ADIEU, written out in full.',
      target: '[data-tutorial="journal-grid"]',
    },
    {
      kicker: 'READING THE COLORS',
      title: 'Every guess fits the colors before it.',
      body: 'Green letters stay in the same slot. A yellow letter always moves: in the next guess it becomes green if it lands in the right slot, or yellow again in a different wrong slot. The writer only chooses words that fit every clue so far.',
      target: '[data-tutorial="journal-row"]',
    },
    {
      kicker: 'INKED OVER',
      title: 'Later words are hidden. The colors are not.',
      body: 'After the opening pages, only the tiles remain. The attempt stops after six guesses and stays fixed until the answer changes.',
      target: '[data-tutorial="journal-legend"]',
    },
  ],
  menus: [
    {
      kicker: 'ITEMS',
      title: 'Your gear is in the top row.',
      body: 'Tap ITEMS at the top of the fight to open your gear. Equipped items are active; tap one to use or swap it. Tap ITEMS again or anywhere outside to close the menu.',
      target: '[data-tutorial="phone-items"]',
    },
    {
      kicker: 'SPELLS',
      title: 'Spells are your actions.',
      body: 'Tap SPELLS next to ITEMS to see every spell you own and cast one. You can hold as many as you find, and casting does not use an item slot.',
      target: '[data-tutorial="phone-spells"]',
    },
  ],
};

function renderJournalSample(wordLength: number): string {
  const six = wordLength === 6;
  const samples = six
    ? [
      { word: 'ADIEUS', marks: 'Y--Y--' },
      { word: 'BANGLE', marks: '-YY-YY' },
      { word: 'CLARET', marks: '-GG-GG' },
    ]
    : [
      { word: 'ADIEU', marks: 'Y----' },
      { word: 'MANGO', marks: '-YY--' },
      { word: 'SLANT', marks: '-GGGG' },
    ];
  const tileClass = (mark: string): string => (
    mark === 'G' ? 'correct' : mark === 'Y' ? 'present' : 'absent'
  );
  return `<div class="tutorial-sample" style="--sample-tiles:${six ? 6 : 5}" aria-hidden="true">
    ${samples.map(({ word, marks }) => `
      <div class="tutorial-sample-row">
        ${[...word].map((letter, index) => (
          `<span class="tutorial-sample-tile ${tileClass(marks[index])}">${letter.toUpperCase()}</span>`
        )).join('')}
      </div>`).join('')}
    <p class="tutorial-sample-caption">Sample answer: ${six ? 'PLANET' : 'PLANT'}</p>
  </div>`;
}

function renderTutorialArt(kind: TutorialKind, step: number, wordLength = 5): string {
  if (kind === 'journal') {
    if (step === 1) return renderJournalSample(wordLength);
    const chips = [
      ['🟩', 'STAYS'],
      ['🟨', 'MOVES'],
      ['⬛', 'GONE'],
    ] as const;
    return `<div class="tutorial-art journal" aria-hidden="true">
      ${chips.map(([icon, label], index) => (
        `<span class="tutorial-art-chip${index === step ? ' active' : ''}">${icon}<b>${label}</b></span>`
      )).join('')}
    </div>`;
  }
  if (kind === 'silver') {
    return `<div class="tutorial-art silver" aria-hidden="true">
      <span class="tutorial-art-card silver">A<b>SILVER</b></span>
      <span class="tutorial-art-card">?<b>POSITION</b></span>
    </div>`;
  }
  if (kind === 'curse') {
    const cardActive = step < 2 ? ' active' : '';
    const confirmActive = step === 2 ? ' active' : '';
    return `<div class="tutorial-art curse" aria-hidden="true">
      <span class="tutorial-art-card${cardActive}">☠<b>CURSE</b></span>
      <span class="tutorial-art-card${cardActive}">☠<b>CURSE</b></span>
      <span class="tutorial-art-card${cardActive}">☠<b>CURSE</b></span>
      <span class="tutorial-art-chip${confirmActive}">CONFIRM</span>
    </div>`;
  }
  if (kind === 'menus') {
    const chips = [
      ['🎒', 'ITEMS'],
      ['✨', 'SPELLS'],
    ] as const;
    return `<div class="tutorial-art shop" aria-hidden="true">
      ${chips.map(([icon, label], index) => (
        `<span class="tutorial-art-chip${index === step ? ' active' : ''}">${icon}<b>${label}</b></span>`
      )).join('')}
    </div>`;
  }
  const chips = [
    ['🛒', 'SHOP'],
    ['🎒', 'SLOTS'],
    ['🍎', 'FOOD'],
    ['📦', 'ITEMS'],
    ['✨', 'SPELLS'],
    ['↻', 'REROLL'],
  ] as const;
  return `<div class="tutorial-art shop" aria-hidden="true">
    ${chips.map(([icon, label], index) => (
      `<span class="tutorial-art-chip${index === step ? ' active' : ''}">${icon}<b>${label}</b></span>`
    )).join('')}
  </div>`;
}

function renderTutorial(): string {
  if (!tutorial) return '';
  const steps = TUTORIALS[tutorial.kind];
  const index = Math.max(0, Math.min(tutorial.step, steps.length - 1));
  const step = steps[index];
  const last = index === steps.length - 1;
  const staticMode = tutorial.mode === 'static';
  const wordLength = host.view()?.wordLength ?? 5;
  const body = tutorial.kind === 'journal' && index === 0
    ? `The Journal shows one full attempt at the current answer. Page 01 is always ${wordLength === 6 ? 'ADIEUS' : 'ADIEU'}, written out in full.`
    : step.body;
  const showArt = staticMode || (tutorial.kind === 'journal' && index === 1);
  return `<div class="tutorial-layer ${tutorial.mode}" data-morph-key="tutorial">
    <div class="tutorial-blocker"></div>
    ${staticMode ? '' : '<div class="tutorial-spotlight" aria-hidden="true"></div>'}
    <div class="tutorial-card" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
      <p class="panel-kicker">${escapeHtml(step.kicker)}</p>
      <h2 id="tutorial-title">${escapeHtml(step.title)}</h2>
      <p>${escapeHtml(body)}</p>
      ${showArt ? renderTutorialArt(tutorial.kind, index, wordLength) : ''}
      <div class="tutorial-actions">
        <button class="btn ghost tiny" data-action="tutorial-skip">SKIP</button>
        <div class="tutorial-nav">
          ${index > 0 ? '<button class="btn ghost" data-action="tutorial-back">BACK</button>' : ''}
          <button class="btn primary" data-action="tutorial-next">${last ? 'GOT IT' : 'NEXT'}</button>
        </div>
      </div>
      <p class="tutorial-count">${index + 1} / ${steps.length}</p>
    </div>
  </div>`;
}

function positionTutorial(): void {
  if (!tutorial || tutorial.mode !== 'spotlight') return;
  const layer = document.querySelector<HTMLElement>('.tutorial-layer');
  const spot = layer?.querySelector<HTMLElement>('.tutorial-spotlight');
  const step = TUTORIALS[tutorial.kind][tutorial.step];
  const target = step ? document.querySelector<HTMLElement>(step.target) : null;
  if (!layer || !spot || !target) {
    layer?.classList.add('no-target');
    return;
  }
  const apply = (): void => {
    const rect = target.getBoundingClientRect();
    spot.style.left = `${Math.max(4, rect.left - 6)}px`;
    spot.style.top = `${Math.max(4, rect.top - 6)}px`;
    spot.style.width = `${Math.max(0, Math.min(window.innerWidth - 8, rect.width + 12))}px`;
    spot.style.height = `${Math.max(0, rect.height + 12)}px`;
    layer.classList.toggle('top', rect.bottom > window.innerHeight * 0.6);
    layer.classList.remove('no-target');
  };
  const rect = target.getBoundingClientRect();
  if (rect.top < 16 || rect.bottom > window.innerHeight - 16) {
    target.scrollIntoView({ block: 'center', behavior: 'auto' });
    requestAnimationFrame(apply);
  } else {
    apply();
  }
}

function maybeStartTutorial(view: RunView): void {
  if (tutorial || damageTutorialOpen || characterUnlock || characterTip) return;
  const silverVisible = view.phase.kind === 'round'
    && view.phase.board.guesses.some((guess) => guess.tiles.includes('hit'));
  // Phones only: the item and spell menus hide in the top row, so explain them
  // on the second fight once the first shop has introduced the concepts.
  const phoneMenusDue = isPhoneLayout()
    && view.phase.kind === 'round'
    && view.stats.rounds === 1;
  const kind: TutorialKind | null = journalModalOpen
    ? 'journal'
    : view.phase.kind === 'shop'
      ? 'shop'
      : view.phase.kind === 'curse'
        ? 'curse'
        : phoneMenusDue
          ? 'menus'
          : silverVisible
            ? 'silver'
            : null;
  if (!kind) return;
  // Passive tips wait until every other overlay is gone so they cannot stack
  // over a modal, a focused input, or the pause menu.
  if ((kind === 'silver' || kind === 'menus') && (
    journalModalOpen
    || listModalOpen
    || paused
    || confirmPrompt
    || view.partnerPick
    || spellsDrawerOpen
    || parrotDrawerOpen
    || necroDrawerOpen
    || listDrawerOpen
    || journalDrawerOpen
    || phoneItemsOpen
    || phoneSpellsOpen
  )) {
    return;
  }
  if (readMeta().tutorialsSeen.includes(kind)) return;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  tutorial = {
    kind,
    step: 0,
    mode: isMobileLayout() ? 'static' : 'spotlight',
    replay: false,
  };
}

function closeTutorial(): void {
  if (!tutorial) return;
  markTutorialSeen(tutorial.kind);
  tutorial = null;
}

function advanceTutorial(delta: number): void {
  if (!tutorial) return;
  const next = tutorial.step + delta;
  if (next < 0) return;
  if (next >= TUTORIALS[tutorial.kind].length) {
    closeTutorial();
  } else {
    tutorial.step = next;
  }
  render();
}

function renderPurgeModal(view: RunView): string {
  if (view.pendingPurge <= 0) return '';
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const setup = view.phase.kind === 'purge';
  const purgeLabel = `${view.pendingPurge} purge${view.pendingPurge === 1 ? '' : 's'} pending`;
  const selectedLetter = pendingChoice?.kind === 'purge' ? pendingChoice.letter : undefined;
  return `
  <div class="modal" data-morph-key="purge-modal">
    <div class="modal-card">
      <p class="panel-kicker">${setup ? 'BEFORE THE FIRST FLOOR' : 'LETTER PURGE'}</p>
      <h2>${setup ? `Erase ${view.pendingPurge} letter${view.pendingPurge === 1 ? '' : 's'}` : 'Erase a letter'}</h2>
      <p class="muted">${setup ? 'No word has been drawn yet, so every letter is fair game. ' : ''}The letter will never appear in a future answer, and you can never manually guess it again. Autoguesses can still use it. Choose carefully. If a purge would leave no legal words, it is refused; pick another letter.</p>
      <div class="purge-grid">
        ${letters.map((letter) => `<button class="purge-key ${view.purged.includes(letter) ? 'used' : ''} ${selectedLetter === letter ? 'selected' : ''}" data-action="select-purge" data-letter="${letter}" aria-pressed="${selectedLetter === letter}" ${view.purged.includes(letter) ? 'disabled' : ''}>${letter.toUpperCase()}</button>`).join('')}
      </div>
      <div class="choice-confirm" role="status" aria-live="polite">
        <button class="btn primary" data-action="confirm-purge" ${selectedLetter ? '' : 'disabled'}>${selectedLetter ? 'CONFIRM PURGE' : 'SELECT A LETTER'}</button>
        <p class="hint">${purgeLabel}. Tap a letter to mark it. Nothing is purged until you confirm. ${setup ? 'The run begins after the last purge.' : 'The clock is paused while this is open.'}</p>
        ${view.items.some((item) => item.id === 'the-list-glossary' && item.equipped)
          ? '<button class="btn tiny ghost" data-action="open-list">📜 OPEN PURGAMANUAL</button>'
          : ''}
      </div>
    </div>
  </div>`;
}

function renderBossIntro(view: RunView, phase: Extract<PhaseView, { kind: 'bossIntro' }>): string {
  const boss = BOSS_BY_ID.get(phase.boss);
  if (!boss) return '';
  const timer = boss.timerFromCurse ? 'CURSED CLOCK' : boss.timerMs === null ? 'NO TIMER' : formatTime(boss.timerMs);
  const damage = boss.noGuessDamage
    ? 'NO GUESS DAMAGE'
    : boss.damageBonus
      ? `BASE DAMAGE +${boss.damageBonus}`
      : `BASE HIT ${boss.damage ?? 3}`;
  return `
  <div class="phase-card boss-intro" style="--enemy:${bossColor(boss.id)}">
    <p class="panel-kicker">BOSS ENCOUNTER · ACT ${roman(view.act + 1)}</p>
    <div class="boss-intro-art" aria-hidden="true">${enemyArt(boss.id)}</div>
    <h1>${escapeHtml(boss.name)}</h1>
    <p class="boss-intro-desc">${escapeHtml(boss.description)}</p>
    <div class="boss-intro-facts">
      <span>${damage}</span>
      <span>${timer}</span>
      <span>${boss.gauntlet ? `${boss.gauntlet.puzzles} WORDS` : 'ONE WORD'}</span>
    </div>
    <section class="boss-rulebox">
      <h3>WHAT CHANGES</h3>
      <ul>${boss.rules.map((rule) => `<li>${glossaryText(rule)}</li>`).join('')}</ul>
    </section>
    <button class="btn primary big" data-action="continue">FACE IT →</button>
  </div>`;
}

function phasePanel(view: RunView): string {
  const phase = view.phase;
  switch (phase.kind) {
    case 'purge':
      return `<section class="phase-card purge-setup">
        <p class="panel-kicker">BEFORE THE FIRST FLOOR</p>
        <h2>Erase what you can</h2>
        <p class="muted">No word has been drawn yet. Choose every letter to purge before the run begins.</p>
      </section>`;
    case 'partner':
      return `<section class="phase-card partner-setup">
        <p class="panel-kicker">BILINGUALISM</p>
        <h2>Choose a partner language</h2>
        <p class="muted">Answers may come from your language or the one you choose. Pick a partner to begin the climb.</p>
      </section>`;
    case 'round':
      return `<section class="board-panel">${renderBoard(phase.board)}</section>`;
    case 'summary':
      return renderSummary(view, phase);
    case 'reward':
      return renderReward(phase);
    case 'bossIntro':
      return renderBossIntro(view, phase);
    case 'curse':
      return renderCurse(phase, view);
    case 'shop':
      return renderShop(view, phase);
    case 'mysteriousRoom':
      return renderMysteriousRoom();
    case 'shopChoice':
      return renderShopChoice();
    case 'happening':
      return renderHappening(phase);
    case 'over':
      return renderOver(phase);
    default:
      return '';
  }
}

function listDefaultExcluded(view: RunView): string[] {
  const letters: string[] = [...view.purged];
  if (view.phase.kind === 'round') {
    for (const [letter, status] of Object.entries(view.phase.board.keyboard)) {
      if (status === 'absent') letters.push(letter);
    }
  }
  for (const entry of view.revealed) {
    if (entry.status === 'absent') letters.push(entry.letter);
  }
  return normalizeLetters(letters);
}

function listExcluded(): string[] {
  return normalizeLetters([listInputValue]);
}

function renderJournalModal(view: RunView): string {
  if (!journalModalOpen) return '';
  const rows = view.journal;
  const rowsHtml = rows.length
    ? rows.map((row, index) => {
      const tiles = row.tiles.map((tile, tileIndex) => {
        const letter = row.word?.[tileIndex];
        return `<span class="journal-tile ${tile}${letter ? '' : ' hidden'}">${letter ? escapeHtml(letter.toUpperCase()) : '·'}</span>`;
      }).join('');
      return `<div class="journal-entry" data-tutorial="journal-row">
        <span class="journal-index">${String(index + 1).padStart(2, '0')}</span>
        <div class="journal-tiles" style="--journal-tiles:${row.tiles.length}">${tiles}</div>
      </div>`;
    }).join('')
    : `<p class="empty-note">The page is blank until the next fight.</p>`;
  return `
  <div class="modal journal-modal" data-morph-key="journal-modal" role="dialog" aria-modal="true" aria-labelledby="journal-title">
    <div class="modal-card journal-card">
      <p class="panel-kicker">THE JOURNAL</p>
      <h2 id="journal-title">A previous runner's attempt</h2>
      <p class="muted">Only the opening words are legible. After that, only the colors remain. The ink is fixed until the answer changes.</p>
      <div class="journal-grid" data-tutorial="journal-grid">${rowsHtml}</div>
      <p class="hint journal-legend" data-tutorial="journal-legend"><span class="journal-tile correct">A</span> right letter, right slot · <span class="journal-tile present">B</span> right letter, wrong slot</p>
      <div class="choice-confirm">
        <button class="btn ghost" data-action="replay-tutorial" data-kind="journal">HOW IT WORKS</button>
        <button class="btn primary" data-action="dismiss-journal">CLOSE</button>
      </div>
    </div>
  </div>`;
}

function renderConfirmDialog(): string {
  if (!confirmPrompt) return '';
  const prompt = confirmPrompt;
  return `
  <div class="modal confirm-modal" data-morph-key="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
    <div class="modal-card confirm-card">
      <p class="panel-kicker">CONFIRM</p>
      <h2 id="confirm-title">${escapeHtml(prompt.title)}</h2>
      <p class="muted">${escapeHtml(prompt.body)}</p>
      <div class="choice-confirm">
        <button class="btn ghost" data-action="confirm-cancel">${escapeHtml(prompt.cancelLabel)}</button>
        <button class="btn ${prompt.danger ? 'danger' : 'primary'}" data-action="confirm-accept">${escapeHtml(prompt.confirmLabel)}</button>
      </div>
    </div>
  </div>`;
}

function renderListModal(view: RunView): string {
  if (!listModalOpen) return '';
  const excluded = listExcluded();
  const summary = summarizeWordList(view.answerPool, excluded);
  const sentence = wordListSentence(summary.count, summary.excluded);
  const samples = summary.samples.map((word) => word.toUpperCase()).join(', ');
  const result = summary.count === 0
    ? `<p class="list-empty">${escapeHtml(sentence)}</p>`
    : `<p class="list-possible">${escapeHtml(sentence)}</p>
       <p class="list-sample">${summary.samples.length === 1 ? 'Sample' : 'Samples'}: <b>${escapeHtml(samples)}</b></p>`;
  return `
  <div class="modal list-modal" data-morph-key="list-modal" role="dialog" aria-modal="true" aria-labelledby="list-title">
    <div class="modal-card list-card">
      <p class="panel-kicker">PURGAMANUAL</p>
      <h2 id="list-title">Possible words</h2>
      <p class="muted">Counts answer words that contain none of these letters. Positions, yellows, greens and guesses are ignored.</p>
      <div class="list-input-row">
        <input class="list-input" data-list-input type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="26" value="${escapeHtml(listInputValue)}" placeholder="Letters to exclude" aria-label="Excluded letters" />
        <button class="btn tiny ghost" data-action="list-reset">RESET</button>
      </div>
      <div class="list-result" data-list-count="${summary.count}" data-list-sample="${escapeHtml(summary.sample ?? '')}" data-list-samples="${escapeHtml(summary.samples.join(','))}">${result}</div>
      <div class="choice-confirm">
        <button class="btn primary" data-action="dismiss-list">CLOSE</button>
      </div>
    </div>
  </div>`;
}

function renderPauseOverlay(view: RunView): string {
  const clocked = view.curses.some((curse) => curse.id === 'clock');
  const title = clocked ? 'The clock is stopped' : 'Nothing is moving';
  const body = clocked
    ? 'Take your time. Nothing moves until you come back.'
    : 'Take a breath. The list can wait.';
  const letterCount = view.collectedReveals.length + view.purged.length;
  const infoBlock = isPhoneLayout()
    ? `<div class="pause-letters">
        <div class="panel-head">
          <span class="panel-kicker">COLLECTED &amp; PURGED</span>
          <span class="count">${letterCount}</span>
        </div>
        ${letterCount
          ? `<div class="letter-ledger">${renderLetterLists(view)}</div>`
          : `<p class="hint">No collected or purged letters yet.</p>`}
      </div>`
    : `<div class="pause-chronicle">
        <div class="panel-head">
          <span class="panel-kicker">CHRONICLE</span>
          <span class="count">${chronicleEntries.length}</span>
        </div>
        ${renderChronicle()}
      </div>`;
  return `
  <div class="pause-overlay" data-morph-key="pause-overlay">
    <div class="pause-card" data-scroll-key="pause">
      <span class="pause-icon" aria-hidden="true">⏸</span>
      <p class="panel-kicker">PAUSED</p>
      <h2>${title}</h2>
      <p class="muted">${body}</p>
      <div class="pause-actions">
        <button class="btn primary big" data-action="unpause">RESUME</button>
        <button class="btn ghost" data-action="help">RULES</button>
      </div>
      ${infoBlock}
      <p class="hint">Space or Esc also resumes.</p>
    </div>
  </div>`;
}

function renderRun(view: RunView): string {
  const phase = view.phase;
  const bossId = phase.kind === 'round' || phase.kind === 'summary' || phase.kind === 'bossIntro'
    ? phase.boss
    : undefined;
  const over = phase.kind === 'over';
  const phoneFight = phase.kind === 'round' && isPhoneLayout();
  const phoneVisit = isPhoneLayout() && isPhoneVisitPhase(phase);
  const phoneCompact = phoneFight || phoneVisit;
  const tense =
    phase.kind === 'round' &&
    phase.board.remainingMs !== null &&
    phase.board.remainingMs > 0 &&
    phase.board.remainingMs <= 15_000;

  return `
  <div class="shell ${shake ? 'shake' : ''} ${tense ? 'tense' : ''} ${phoneFight ? 'is-phone-fight' : ''} ${phoneVisit ? 'is-phone-visit' : ''}">
    ${tense ? `<div class="danger-vignette" aria-hidden="true"></div>` : ''}
    ${renderTopbar(view)}
    ${over
      ? `<main class="over-layout">${phasePanel(view)}</main>`
      : `<main class="layout${phoneFight ? ' is-phone-fight' : ''}${phoneVisit ? ' is-phone-visit' : ''}">
          ${phoneFight ? renderPhoneFightHud(view) : ''}
          ${phoneVisit ? renderPhoneVisitHud(view) : ''}
          ${phoneCompact ? '' : `<div class="rail-column">
            ${phase.kind === 'shop'
              ? `${renderShopRail(view)}${renderItemsPanel(view)}`
              : phase.kind === 'curse'
                ? `${renderCurseRail(view)}${renderItemsPanel(view)}`
                : phase.kind === 'mysteriousRoom'
                  ? `${renderMysteriousRail(view)}${renderItemsPanel(view)}`
                  : `${renderBattleRail(view, bossId)}${renderItemsPanel(view)}`}
            ${renderLetterLedger(view)}
          </div>`}
          <section class="center-column">${phasePanel(view)}</section>
          ${phoneCompact ? '' : renderSidePanel(view)}
          ${phoneFight ? renderPhoneItemBar(view) : ''}
        </main>`}
    ${!over && !phoneCompact ? renderMobileSpells(view) : ''}
    ${!over && !phoneCompact ? renderMobileItemDrawers(view) : ''}
    ${!over ? renderFightAttackPopup(view, bossId) : ''}
    ${damageTutorialOpen && !over ? renderDamageTutorial() : ''}
    ${renderPurgeModal(view)}
    ${renderCurseRemovalModal(view)}
    ${renderJournalModal(view)}
    ${renderListModal(view)}
    ${renderPartnerPicker(view)}
    ${paused && !over ? renderPauseOverlay(view) : ''}
  </div>`;
}

function syncMetaUnlocks(): void {
  const meta = readMeta();
  const unlocked = [
    (meta.foodCounts['double-cheeseburger'] ?? 0) >= 3 ? 'gourmand' : null,
    meta.purgedCount >= 6 ? 'purgamist' : null,
    (meta.purchases.necronomicon ?? 0) >= 1 ? 'necromancer' : null,
  ].filter((id): id is string => Boolean(id));
  for (const id of unlocked) {
    if (unlockCharacter(id)) queueCharacterUnlock(id);
  }
}

installEmbedFit();
syncMetaUnlocks();
render();
if (screen === 'title') beginTitleSplash();
trackGameLoaded(hasSave(), readMeta().runs);
