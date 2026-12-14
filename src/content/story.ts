import { defineHappening, type CharacterId, type Effect, type HappeningDef } from '../core/types';

export type StoryChoice = {
  id: string;
  label: string;
  description: string;
  effects: Effect[];
  text: string;
};

type StoryEventInput = {
  id: string;
  name: string;
  description: string;
  character: CharacterId;
  kind: 'intro' | 'personal';
  chapter?: number;
  pair?: [CharacterId, CharacterId];
  speaker?: CharacterId;
  choices: StoryChoice[];
};

function storyEvent(input: StoryEventInput): HappeningDef {
  return defineHappening({
    id: input.id,
    name: input.name,
    description: input.description,
    options: input.choices.map((choice) => ({
      id: choice.id,
      label: choice.label,
      description: choice.description,
      outcomes: [{ chancePct: 100, text: choice.text, effects: choice.effects }],
    })),
    story: {
      kind: input.kind,
      character: input.character,
      chapter: input.chapter,
      pair: input.pair,
      speaker: input.speaker,
    },
  });
}

function intro(
  character: CharacterId,
  name: string,
  description: string,
  outcome: string,
): HappeningDef {
  return storyEvent({
    id: `intro-${character}`,
    name,
    description,
    character,
    kind: 'intro',
    choices: [{
      id: 'begin',
      label: 'BEGIN',
      description: 'Climb.',
      effects: [],
      text: outcome,
    }],
  });
}

function personal(
  character: CharacterId,
  chapter: number,
  name: string,
  description: string,
  choices: StoryChoice[],
  speaker?: CharacterId,
): HappeningDef {
  return storyEvent({
    id: `story-${character}-a${chapter}`,
    name,
    description,
    character,
    kind: 'personal',
    chapter,
    speaker: speaker ?? character,
    choices,
  });
}

const gold = (amount: number): Effect => ({ type: 'gold', amount });
const heal = (amount: number): Effect => ({ type: 'heal', amount });
const maxHp = (delta: number): Effect => ({ type: 'maxHp', delta });
const maxArmor = (delta: number): Effect => ({ type: 'maxArmor', delta });
const spell = (): Effect => ({ type: 'giveSpell', spell: 'random' });
const autoguess = (count: number): Effect => ({ type: 'queueRandomGuesses', count });
const reveal = (): Effect => ({ type: 'revealPermanentRandom' });
const slot = (): Effect => ({ type: 'slots', delta: 1 });
const cap = (amount: number): Effect => ({ type: 'damageCapNextRound', amount });
const full = (): Effect => ({ type: 'setHpToMax' });
const relic = (): Effect => ({ type: 'addRandomRelic' });

export const STORY_CHARACTERS: CharacterId[] = [
  'runner',
  'shotcaller',
  'pathfinder',
  'purgamist',
  'necromancer',
  'gourmand',
  'farmer',
  'empty-armor',
  'werewolf',
  'phoenix',
  'tracer',
];

export const INTRO_EVENTS: HappeningDef[] = [
  intro(
    'runner',
    'The Gate Behind You',
    'The gate is behind you, unremembered. Your shoulder parrot speaks another’s name. You climb.',
    'You step. The parrot hushes.',
  ),
  intro(
    'shotcaller',
    'The Clock Already Ticking',
    'The blade is drawn. The Clock ticks on your wrist. Above, a master waits to be found — or finished.',
    'Up. The Clock won’t wait.',
  ),
  intro(
    'pathfinder',
    'The Map in Your Handwriting',
    'Your pocket map says you ran this route. The handwriting’s yours; the memory isn’t.',
    'You fold the map and run.',
  ),
  intro(
    'purgamist',
    'One Blank Line',
    'Your glossary’s one blank line takes purged letters. The tower has one left to give.',
    'Open it. The blank line waits.',
  ),
  intro(
    'necromancer',
    'The Book Was Writing',
    'You slept; the warm book wrote. Margin: “You are late.” You turn the page.',
    'It turns back.',
  ),
  intro(
    'gourmand',
    'A Taste Without a Meal',
    'You recall a taste, not the meal. The tower smells the same. Hungry.',
    'You follow the smell.',
  ),
  intro(
    'farmer',
    'The First Row',
    'You planted a field before the tower — here, it says. Row one grows letters.',
    'Kneel in warm soil.',
  ),
  intro(
    'empty-armor',
    'No Body Inside',
    'You wake in the plate, bodiless. The name scratched inside the collar isn’t yours.',
    'Visor opens: dark.',
  ),
  intro(
    'werewolf',
    'The Moon Is Not Here',
    'No moon, but you feel it. No pack, but you hear it.',
    'You answer the howl.',
  ),
  intro(
    'phoenix',
    'Ash, Then Not',
    'Ash, then not. Fire recalls a face you don’t. Climb, find it.',
    'The fire follows you up.',
  ),
  intro(
    'tracer',
    'The Scratched Tag',
    'Pocket tag’s scratched-out name leaves “-STONY”. Journal in hand: a page for this place. You climb.',
    'Journal open. Line one’s prewritten.',
  ),
];

export const PERSONAL_EVENTS: HappeningDef[] = [
  // ── The Soldier ─────────────────────────────────────────────────────────
  personal('runner', 1, 'The Empty Tag',
    'Blank tag; changing number: 1 tonight. A stairwell voice says, “You left me on the list.”',
    [
      { id: 'read', label: 'Read the number aloud', description: 'Tower uses another’s voice.', effects: [heal(8)], text: 'Number steadies. Less alone.' },
      { id: 'pocket', label: 'Put it away', description: 'Keep walking.', effects: [gold(8)], text: 'Tag pocketed. Coin appears in the other.' },
    ]),
  personal('runner', 2, 'The Count at the Gate',
    'Wrong side of the gate. You counted heads: one short. It didn’t shut itself.',
    [
      { id: 'count', label: 'Count again', description: 'Make the count differ.', effects: [maxHp(1)], text: 'Count’s even. You don’t believe it.' },
      { id: 'close', label: 'Close your eyes', description: 'Let the gate stay closed.', effects: [maxArmor(1)], text: 'Plate settles on ribs.' },
    ]),
  personal('runner', 3, 'The Soldier Who Stayed',
    'Polished-armor double with your face guards a forgotten door. Name cut to save you, it says.',
    [
      { id: 'salute', label: 'Salute', description: 'Honor what stayed.', effects: [spell()], text: 'It salutes. Light passes between you.' },
      { id: 'past', label: 'Walk past', description: 'Not your post now.', effects: [gold(12)], text: 'It won’t stop you. Its purse wins.' },
    ]),
  personal('runner', 4, 'The Blade’s Mark',
    'The tag warms by a wall mark shaped like the Curseblade’s blade. Comrade and master are linked.',
    [
      { id: 'touch', label: 'Touch the mark', description: 'Let the memory through.', effects: [autoguess(2)], text: 'Two words surface unbidden.' },
      { id: 'pull', label: 'Pull away', description: 'Leave doors shut.', effects: [maxHp(2)], text: 'Breathe. It cools.' },
    ]),
  personal('runner', 5, 'The Name in the Static',
    'Censor’s static parts. Your voice nearly names it, not the comrade’s. Tag’s warm and writable.',
    [
      { id: 'carve', label: 'Carve the name back into the tag', description: 'Accept who you were.', effects: [full(), maxHp(2)], text: 'The room remembers your name.' },
      { id: 'burn', label: 'Burn the tag', description: 'Remain The Soldier.', effects: [slot()], text: 'The tag curls to ash. Something else fits.' },
    ]),

  // ── The Curseblade ──────────────────────────────────────────────────────
  personal('shotcaller', 1, 'The Second Name',
    'Blade whispers half a name. Your wrist mark is fresh. Clock already counts.',
    [
      { id: 'listen', label: 'Listen', description: 'Let the blade speak.', effects: [spell()], text: 'A word falls from whisper to hand.' },
      { id: 'sheathe', label: 'Sheathe it', description: 'Not yet.', effects: [maxArmor(1)], text: 'Blade quiets. Mark stays.' },
    ]),
  personal('shotcaller', 2, 'The Master’s Stance',
    'A dummy bears the master’s stance. Only the blade remembers. Your memories were edited.',
    [
      { id: 'copy', label: 'Copy the stance', description: 'Learn its memories.', effects: [autoguess(2)], text: 'Next word opens twice.' },
      { id: 'break', label: 'Break the dummy', description: 'Refuse the lesson.', effects: [gold(12)], text: 'The dummy splits, revealing loot.' },
    ]),
  personal('shotcaller', 3, 'A Letter Missing',
    'Purgamist: master’s name lacks a letter. Blade reacts first.',
    [
      { id: 'read', label: 'Let them read the blade', description: 'The blade may answer.', effects: [reveal()], text: 'Your mind keeps a letter.' },
      { id: 'refuse', label: 'Refuse', description: 'Finish your name.', effects: [maxHp(2)], text: 'You grip the hilt. The Clock slows.' },
    ], 'purgamist'),
  personal('shotcaller', 4, 'The Grave With Her Name',
    'First owner’s empty grave bears your name. The blade was for another.',
    [
      { id: 'open', label: 'Open it', description: 'See what was buried.', effects: [slot()], text: 'Empty scabbards. One fits.' },
      { id: 'leave', label: 'Leave it', description: 'The dead keep it.', effects: [maxArmor(1)], text: 'Your wrist mark fades a shade.' },
    ]),
  personal('shotcaller', 5, 'One Clue, One Shot',
    'The blade names the Soldier’s lost comrade. You chase your teacher’s crime.',
    [
      { id: 'finish', label: 'Let the blade finish', description: 'Become the last word.', effects: [full(), maxHp(2)], text: 'Mark shut. Blade quiet—for now.' },
      { id: 'break', label: 'Break it', description: 'Stay unfinished.', effects: [maxArmor(1), relic()], text: 'Blade snaps. Hilt yields a rarity.' },
    ]),

  // ── The Pathfinder ──────────────────────────────────────────────────────
  personal('pathfinder', 1, 'The First Route',
    'Your handwriting maps a loop. You don’t recall drawing it.',
    [
      { id: 'follow', label: 'Follow it', description: 'Trust that hand.', effects: [autoguess(2)], text: 'Two turns open ahead.' },
      { id: 'fold', label: 'Fold it', description: 'A map is only paper.', effects: [gold(12)], text: 'You sell the paper to a silent collector.' },
    ]),
  personal('pathfinder', 2, 'The List Catches Up',
    'Guesses hit the wall first. The List is the first climb’s record, not a curse.',
    [
      { id: 'erase', label: 'Erase them', description: 'Break the record.', effects: [reveal()], text: 'Your future loses a letter.' },
      { id: 'add', label: 'Add to them', description: 'Outwrite the wall.', effects: [maxHp(2)], text: 'The wall fills. You don’t.' },
    ]),
  personal('pathfinder', 3, 'The Rival at the Turn',
    'A Founder’s version waits at a forgotten turn. “You were faster, never looking back.”',
    [
      { id: 'ask', label: 'Ask for the way', description: 'Let them lead.', effects: [spell()], text: 'They point. A spell waits there.' },
      { id: 'race', label: 'Race them', description: 'You know this route.', effects: [gold(12)], text: 'You win. It was in your pocket.' },
    ]),
  personal('pathfinder', 4, 'The Map in the Room',
    'Nonsensical Map finds Mysterious Room—tower memory, not floors.',
    [
      { id: 'redraw', label: 'Redraw it', description: 'Make the memory fit.', effects: [maxArmor(1)], text: 'Shorter line. Plate fits better.' },
      { id: 'tear', label: 'Tear it', description: 'Some routes should end.', effects: [maxHp(2)], text: 'Torn paper lifts you.' },
    ]),
  personal('pathfinder', 5, 'The Last Turn',
    'The route ends at the Soldier’s gate. Finish the map or leave it.',
    [
      { id: 'finish', label: 'Finish the map', description: 'Accept the path back.', effects: [slot(), relic()], text: 'Last line: a door to something rare.' },
      { id: 'leave', label: 'Leave it unfinished', description: 'Keep running.', effects: [full(), maxHp(2)], text: 'You stop. So does it.' },
    ]),

  // ── The Purgamist ───────────────────────────────────────────────────────
  personal('purgamist', 1, 'The Blank Line',
    'Your lover’s name is a glossary blank. You purge letters to fill it.',
    [
      { id: 'read', label: 'Read around it', description: 'Let it breathe.', effects: [heal(12)], text: 'The blank hurts less.' },
      { id: 'purge', label: 'Purge another letter', description: 'One more edit.', effects: [gold(12)], text: 'It peels off. The blank line grows.' },
    ]),
  personal('purgamist', 2, 'The Letter That Refused',
    'Purge fails. D writes on your hand. Hand, not face.',
    [
      { id: 'stay', label: 'Let it stay', description: 'D is part of the name.', effects: [reveal()], text: 'D stays in your memory.' },
      { id: 'scrub', label: 'Scrub it', description: 'No letter needed.', effects: [maxHp(2)], text: 'Red skin. You feel solid.' },
    ]),
  personal('purgamist', 3, 'The Soldier’s Tag',
    'Soldier’s tag has that D. Comrade, lover: one absence?',
    [
      { id: 'compare', label: 'Compare the tag', description: 'Line up the two blanks.', effects: [autoguess(2)], text: 'Two words fit the name.' },
      { id: 'hide', label: 'Hide the glossary', description: 'Some names are private.', effects: [gold(12)], text: 'Book shut, its spine drops a coin.' },
    ], 'runner'),
  personal('purgamist', 4, 'The Short Alphabet',
    'An unsigned love letter. Your handwriting changes each time you read it.',
    [
      { id: 'read', label: 'Read the letter', description: 'Remember the lover.', effects: [heal(12), maxHp(1)], text: 'The letter’s warm. You feel whole—somehow.' },
      { id: 'burn', label: 'Burn it', description: 'Leave it open.', effects: [slot()], text: 'Ash leaves room to carry more.' },
    ]),
  personal('purgamist', 5, 'The Word That Was Never There',
    'Restore D. Speak the name; a stranger may come. The tower waits.',
    [
      { id: 'restore', label: 'Restore D', description: 'Speak the name.', effects: [reveal(), maxHp(2)], text: 'Alphabet gains D; room adds a line.' },
      { id: 'erase', label: 'Keep it erased', description: 'Keep it a story.', effects: [maxArmor(1), relic()], text: 'The blank line stays; rarity grows.' },
    ]),

  // ── The Acolyte ─────────────────────────────────────────────────────────
  personal('necromancer', 1, 'The Book Writes Back',
    'While you slept, the margin filled. Your hand, not your words.',
    [
      { id: 'answer', label: 'Answer it', description: 'Write back.', effects: [spell()], text: 'Accepted. A spell falls out.' },
      { id: 'close', label: 'Close the book', description: 'Not yet.', effects: [gold(12)], text: 'Cover shuts. Coin in the binding.' },
    ]),
  personal('necromancer', 2, 'The Sleeper’s Face',
    'The Sleeper’s face, almost familiar. The book says look away.',
    [
      { id: 'memorize', label: 'Memorize it', description: 'Hold the face.', effects: [reveal()], text: 'A letter etches your mind.' },
      { id: 'away', label: 'Look away', description: 'Let the Sleeper sleep.', effects: [maxHp(2)], text: 'Page blanks. You exhale.' },
    ]),
  personal('necromancer', 3, 'Your Name in the Margins',
    'Your name appears in another’s hand. The book annotates you.',
    [
      { id: 'read', label: 'Read it', description: 'See the book’s verdict.', effects: [autoguess(2)], text: 'Two words rise unbidden.' },
      { id: 'cross', label: 'Cross it out', description: 'You are not a note.', effects: [gold(12)], text: 'Ink runs. Something valuable stains.' },
    ]),
  personal('necromancer', 4, 'The Book Asks for a Memory',
    'The book asks for a memory. Which? The page is open.',
    [
      { id: 'give', label: 'Give a memory', description: 'Feed the book.', effects: [slot()], text: 'One leaves. Another fits.' },
      { id: 'refuse', label: 'Refuse', description: 'Keep what is yours.', effects: [maxArmor(1)], text: 'Book shuts. Plate weighs more.' },
    ]),
  personal('necromancer', 5, 'The Name That Isn’t the Founder',
    'A name: not the Founder’s. Perhaps yours—or the next entry.',
    [
      { id: 'feed', label: 'Feed the last memory', description: 'Finish the annotation.', effects: [maxHp(2), relic()], text: 'The book closes on a name and a rare thing.' },
      { id: 'close', label: 'Close it forever', description: 'Leave the page blank.', effects: [maxArmor(1), full()], text: 'The book cools. You feel whole.' },
    ]),

  // ── The Gourmand ────────────────────────────────────────────────────────
  personal('gourmand', 1, 'The First Taste',
    'A dish tasting of the memory you seek. Warm, almost right.',
    [
      { id: 'eat', label: 'Eat', description: 'Take the memory in.', effects: [heal(12)], text: 'The taste fills you. A table returns.' },
      { id: 'save', label: 'Save it', description: 'Memory has value.', effects: [gold(12)], text: 'You wrap it. Its smell sells well.' },
    ]),
  personal('gourmand', 2, 'The Recipe Changes',
    'Each read rewrites the recipe with tower-erased ingredients.',
    [
      { id: 'follow', label: 'Follow the new recipe', description: 'Feed the tower.', effects: [spell()], text: 'Dish sings. A spell rises with steam.' },
      { id: 'own', label: 'Cook it your way', description: 'Use what you remember.', effects: [maxHp(2)], text: 'Wrong, perfect. You feel stronger.' },
    ]),
  personal('gourmand', 3, 'The Parrot Remembers',
    'The Evil Parrot says a name. A familiar voice, not yours or its.',
    [
      { id: 'listen', label: 'Listen', description: 'Let the parrot finish.', effects: [reveal()], text: 'A letter sticks.' },
      { id: 'feed', label: 'Feed the parrot', description: 'Buy another word.', effects: [slot()], text: 'The parrot eats. Its cage grows.' },
    ]),
  personal('gourmand', 4, 'The Feast of the Erased',
    'A feast of tower-erased dishes. The table outgrows the room.',
    [
      { id: 'eat', label: 'Eat everything', description: 'Remember all of it.', effects: [heal(12), maxHp(1)], text: 'You eat till the room stills. Enormous.' },
      { id: 'plate', label: 'Take the plate', description: 'One dish is enough.', effects: [maxArmor(1)], text: 'Heavier than it looks.' },
    ]),
  personal('gourmand', 5, 'The Last Bite',
    'The last bite waits, like the first. Table for one.',
    [
      { id: 'finish', label: 'Finish the dish', description: 'Remember the meal.', effects: [full(), maxHp(2)], text: 'Taste settles. Room remembers.' },
      { id: 'leave', label: 'Leave the table', description: 'Leave it unfinished.', effects: [slot(), relic()], text: 'Plate taken. A rarity beneath.' },
    ]),

  // ── The Farmer ──────────────────────────────────────────────────────────
  personal('farmer', 1, 'The First Row',
    'Row one: letters, not crops. Warm soil. Already spelling something.',
    [
      { id: 'water', label: 'Water it', description: 'Let it grow.', effects: [heal(12)], text: 'Letters soften to leaves. Rooted.' },
      { id: 'harvest', label: 'Harvest it', description: 'Take what is ready.', effects: [gold(12)], text: 'Sold by the syllable.' },
    ]),
  personal('farmer', 2, 'The Charm Harvest',
    'Memory-charms. Each fits a hand you forgot. One is still warm.',
    [
      { id: 'wear', label: 'Wear one', description: 'Carry the memory.', effects: [spell()], text: 'Charm clicks. A spell grows.' },
      { id: 'bury', label: 'Bury it', description: 'Let it become soil.', effects: [maxHp(2)], text: 'Ground takes it. Steadier.' },
    ]),
  personal('farmer', 3, 'The Scarecrow’s Face',
    'Scarecrow’s face: half-familiar. Not a stranger’s. Yours?',
    [
      { id: 'speak', label: 'Speak to it', description: 'Ask what it remembers.', effects: [slot()], text: 'Its coat opens. Room inside.' },
      { id: 'turn', label: 'Turn away', description: 'It is only straw.', effects: [maxArmor(1)], text: 'Straw watches you go.' },
    ]),
  personal('farmer', 4, 'The Field That Moves',
    'The rows shift unwatched, forming a map in your handwriting.',
    [
      { id: 'follow', label: 'Follow the rows', description: 'See where they lead.', effects: [autoguess(2)], text: 'Two turns yawn open.' },
      { id: 'still', label: 'Stand still', description: 'Let the field come.', effects: [gold(12)], text: 'Something valuable finds you.' },
    ]),
  personal('farmer', 5, 'The Last Seed',
    'A warm seed remains. The field wants a reply.',
    [
      { id: 'plant', label: 'Plant it', description: 'Grow what comes next.', effects: [full(), maxHp(2)], text: 'A seed opens. The room smells new.' },
      { id: 'release', label: 'Let the field go', description: 'Not yours to reap.', effects: [maxArmor(1), relic()], text: 'The field folds into rarity.' },
    ]),

  // ── The Empty Armor ─────────────────────────────────────────────────────
  personal('empty-armor', 1, 'The Echo Inside',
    'A voice echoes in the shell: the wearer, or the plate.',
    [
      { id: 'answer', label: 'Answer', description: 'Let it know you are here.', effects: [spell()], text: 'An echo forms a usable word.' },
      { id: 'silent', label: 'Stay silent', description: 'Some echoes are traps.', effects: [gold(12)], text: 'Silence. A coin rolls from a joint.' },
    ]),
  personal('empty-armor', 2, 'The Name Scratched Out',
    'A name scratched inside the collar squirms when read.',
    [
      { id: 'read', label: 'Read it', description: 'Hold the letters still.', effects: [reveal()], text: 'One letter stays.' },
      { id: 'scratch', label: 'Scratch it further', description: 'Erase what is left.', effects: [maxHp(2)], text: 'Plate groans. You feel solid.' },
    ]),
  personal('empty-armor', 3, 'The Old Unit',
    'Soldier recalls the gate: a count, a missing head, a closed door.',
    [
      { id: 'ask', label: 'Ask about the gate', description: 'Let the Soldier remember.', effects: [autoguess(2)], text: 'The count names two.' },
      { id: 'walk', label: 'Walk away', description: 'The unit is yours now.', effects: [gold(12)], text: 'The Soldier stands, purse lighter.' },
    ], 'runner'),
  personal('empty-armor', 4, 'The Armor Remembers a Body',
    'The armor remembers a body; its plate shifts for room.',
    [
      { id: 'remember', label: 'Let it remember', description: 'Give the body a shape.', effects: [slot()], text: 'The plate opens a hidden pocket.' },
      { id: 'refuse', label: 'Refuse the shape', description: 'Stay empty.', effects: [maxArmor(1)], text: 'Plate hardens. Memory fades.' },
    ]),
  personal('empty-armor', 5, 'The Choice to Fill Itself',
    'The visor is open; something may climb in.',
    [
      { id: 'open', label: 'Open the visor', description: 'Let someone in.', effects: [full(), maxHp(2)], text: 'A shape fills the plate. You?' },
      { id: 'seal', label: 'Seal it', description: 'Stay a shell.', effects: [maxArmor(1), relic()], text: 'The visor locks in a rarity.' },
    ]),

  // ── The Werewolf ────────────────────────────────────────────────────────
  personal('werewolf', 1, 'The Moon’s Notes',
    'The moon’s notes scratch the wall. Not your hand; your claws.',
    [
      { id: 'read', label: 'Read them', description: 'Let the moon speak.', effects: [reveal()], text: 'Scratches take a letter.' },
      { id: 'burn', label: 'Burn them', description: 'The moon is not here.', effects: [gold(12)], text: 'Curling notes reveal a valuable item.' },
    ]),
  personal('werewolf', 2, 'The Pack That Isn’t There',
    'The pack is gone. Your own throat howls.',
    [
      { id: 'howl', label: 'Howl back', description: 'Answer the pack.', effects: [spell()], text: 'The howl mouths a word back.' },
      { id: 'quiet', label: 'Stay quiet', description: 'Do not wake it.', effects: [maxHp(2)], text: 'The howl fades. You’re you.' },
    ]),
  personal('werewolf', 3, 'The Human Face',
    'A reflected human face knows the wolf—and maybe made it.',
    [
      { id: 'look', label: 'Look', description: 'Meet the face.', effects: [autoguess(2)], text: 'Two thoughts arrive unbidden.' },
      { id: 'smash', label: 'Smash it', description: 'Break the mirror.', effects: [gold(12)], text: 'Glass breaks; loot falls from the frame.' },
    ]),
  personal('werewolf', 4, 'The Hunt That Remembers',
    'The hunt remembers prey you don’t. Familiar scent, alien fear.',
    [
      { id: 'run', label: 'Run', description: 'Follow the hunt.', effects: [heal(12)], text: 'The run is home.' },
      { id: 'turn', label: 'Turn on the hunter', description: 'End it here.', effects: [maxArmor(1)], text: 'Hunter’s hide fits your ribs.' },
    ]),
  personal('werewolf', 5, 'The Choice to Turn',
    'The moon wants an answer, the wolf permission, the human memory.',
    [
      { id: 'wolf', label: 'Keep the wolf', description: 'Choose the body you have.', effects: [full(), maxHp(2)], text: 'Moon answers; air smells of pack.' },
      { id: 'human', label: 'Remember the human', description: 'Choose the body you lost.', effects: [maxArmor(1), relic()], text: 'Fur recedes. A rarity is in hand.' },
    ]),

  // ── The Phoenix ─────────────────────────────────────────────────────────
  personal('phoenix', 1, 'The First Ash',
    'Warm first ash remembers being a hand—perhaps yours.',
    [
      { id: 'sift', label: 'Sift it', description: 'Touch the memory.', effects: [heal(12)], text: 'Ash warms. You feel a lost life.' },
      { id: 'scatter', label: 'Scatter it', description: 'Let it go.', effects: [gold(12)], text: 'Ash sells to a savvy collector.' },
    ]),
  personal('phoenix', 2, 'The Copied Face',
    'Reflection: a copied face, almost right. Fire erred.',
    [
      { id: 'study', label: 'Study it', description: 'Find the difference.', effects: [reveal()], text: 'A letter appears where the face errs.' },
      { id: 'break', label: 'Break the mirror', description: 'You are not a copy.', effects: [maxHp(2)], text: 'Glass breaks. No face returns.' },
    ]),
  personal('phoenix', 3, 'The Fire That Remembers',
    'Fire knows a lost name—not the Founder’s. It may be who lit you.',
    [
      { id: 'touch', label: 'Touch it', description: 'Let it speak.', effects: [spell()], text: 'Flame hands you a word.' },
      { id: 'back', label: 'Pull back', description: 'Some names burn.', effects: [maxArmor(1)], text: 'Pull away. Heat settles into the plate.' },
    ]),
  personal('phoenix', 4, 'The Last Life',
    'Fading, the last life asks to be held. Fire seeks a new shape.',
    [
      { id: 'hold', label: 'Hold on', description: 'Keep this life a bit.', effects: [autoguess(2)], text: 'Flame dies. Two words rise.' },
      { id: 'release', label: 'Let go', description: 'Make room for the next.', effects: [gold(12)], text: 'It leaves valuables behind.' },
    ]),
  personal('phoenix', 5, 'The Choice to Burn',
    'The fire will burn again. It always takes a memory.',
    [
      { id: 'rise', label: 'Rise again', description: 'Pay the price.', effects: [full(), maxHp(2)], text: 'You burn, return. The room glows.' },
      { id: 'ash', label: 'Stay ash', description: 'Keep this life.', effects: [slot(), relic()], text: 'You stay. Ash cools to rarity.' },
    ]),
];
