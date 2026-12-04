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
    'The gate is behind you. You do not remember opening it. The parrot on your shoulder says a name that is not yours. You climb.',
    'You take the first step. The parrot goes quiet.',
  ),
  intro(
    'shotcaller',
    'The Clock Already Ticking',
    'The blade is already in your hand. The Clock on your wrist is already ticking. Somewhere above, a master is waiting to be found — or to be finished.',
    'You climb. The Clock does not wait.',
  ),
  intro(
    'pathfinder',
    'The Map in Your Handwriting',
    'You have run this route before. The map in your pocket says so. The map is in your handwriting. You do not remember drawing it.',
    'You fold the map and run.',
  ),
  intro(
    'purgamist',
    'One Blank Line',
    'You carry a glossary with one blank line. You have been purging letters to fill it. The tower has one letter left to give you.',
    'You open the glossary. The blank line waits.',
  ),
  intro(
    'necromancer',
    'The Book Was Writing',
    'The book is warm. It has been writing while you slept. The margin says: “You are late.” You turn the page.',
    'The page turns itself back.',
  ),
  intro(
    'gourmand',
    'A Taste Without a Meal',
    'You remember a taste. You do not remember the meal. The tower smells like it. You are hungry.',
    'You follow the smell.',
  ),
  intro(
    'farmer',
    'The First Row',
    'You planted a field before the tower. The tower says you planted it here. The first row is already growing letters.',
    'You kneel. The soil is warm.',
  ),
  intro(
    'empty-armor',
    'No Body Inside',
    'You wake inside the plate. There is no body. There is a name scratched inside the collar, and it is not yours.',
    'The visor opens on the dark.',
  ),
  intro(
    'werewolf',
    'The Moon Is Not Here',
    'The moon is not here. You can still feel it. The pack is not here either. You can still hear it.',
    'You answer the howl.',
  ),
  intro(
    'phoenix',
    'Ash, Then Not',
    'You are ash. Then you are not. The fire remembers a face you do not. You climb to find it.',
    'The fire follows you up.',
  ),
  intro(
    'tracer',
    'The Scratched Tag',
    'The tag in your pocket has a name scratched out. All that is left is “-STONY”. The journal in your hands has a page for this place. You climb.',
    'You open the journal. The first line is already written.',
  ),
];

export const PERSONAL_EVENTS: HappeningDef[] = [
  // ── The Soldier ─────────────────────────────────────────────────────────
  personal('runner', 1, 'The Empty Tag',
    'The tag is blank except for a number that keeps changing. Tonight it reads 1. A voice from the stairwell says, “You left me on the list.”',
    [
      { id: 'read', label: 'Read the number aloud', description: 'The tower answers in someone else’s voice.', effects: [heal(8)], text: 'The number steadies. You feel less alone.' },
      { id: 'pocket', label: 'Put it away', description: 'Keep walking.', effects: [gold(8)], text: 'You keep the tag in your pocket. A coin appears in the other.' },
    ]),
  personal('runner', 2, 'The Count at the Gate',
    'You remember the gate from the wrong side. You counted heads. You came up one short. The gate did not close itself.',
    [
      { id: 'count', label: 'Count again', description: 'Make the number come out different.', effects: [maxHp(1)], text: 'This time the count is even. You do not believe it.' },
      { id: 'close', label: 'Close your eyes', description: 'Let the gate stay closed.', effects: [maxArmor(1)], text: 'The plate settles over your ribs.' },
    ]),
  personal('runner', 3, 'The Soldier Who Stayed',
    'A polished-armor double stands guard at a door you do not remember. It wears your face. It says the name was removed to keep you alive.',
    [
      { id: 'salute', label: 'Salute', description: 'Honor the version that stayed.', effects: [spell()], text: 'It returns the salute. Something bright passes between you.' },
      { id: 'past', label: 'Walk past', description: 'It is not your post anymore.', effects: [gold(12)], text: 'It does not stop you. Its purse is heavier than yours.' },
    ]),
  personal('runner', 4, 'The Blade’s Mark',
    'The tag grows warm near a mark cut into the wall. The mark is the same shape as the Curseblade’s blade. The comrade and the master are connected.',
    [
      { id: 'touch', label: 'Touch the mark', description: 'Let the memory through.', effects: [autoguess(2)], text: 'Two words surface before you can stop them.' },
      { id: 'pull', label: 'Pull away', description: 'Some doors should stay shut.', effects: [maxHp(2)], text: 'You breathe. The tag cools.' },
    ]),
  personal('runner', 5, 'The Name in the Static',
    'The Censor’s static parts. For one breath the name is almost there. It is your voice saying it, not the comrade’s. The tag is warm enough to write on.',
    [
      { id: 'carve', label: 'Carve the name back into the tag', description: 'Accept who you were.', effects: [full(), maxHp(2)], text: 'The name is yours. The room will remember it.' },
      { id: 'burn', label: 'Burn the tag', description: 'Remain The Soldier.', effects: [slot()], text: 'The tag curls into ash. The ash makes room for something else.' },
    ]),

  // ── The Curseblade ──────────────────────────────────────────────────────
  personal('shotcaller', 1, 'The Second Name',
    'The blade whispers a name it refuses to finish. A thin mark on your wrist is fresh. The Clock is already counting.',
    [
      { id: 'listen', label: 'Listen', description: 'Let the blade speak.', effects: [spell()], text: 'A word falls out of the whisper and into your hand.' },
      { id: 'sheathe', label: 'Sheathe it', description: 'Not yet.', effects: [maxArmor(1)], text: 'The blade goes quiet. The mark stays.' },
    ]),
  personal('shotcaller', 2, 'The Master’s Stance',
    'A practice dummy bears the master’s stance. Only the blade remembers him. You realize your memories of the master have been edited.',
    [
      { id: 'copy', label: 'Copy the stance', description: 'Learn what the blade remembers.', effects: [autoguess(2)], text: 'Two openings appear in the next word.' },
      { id: 'break', label: 'Break the dummy', description: 'Refuse the lesson.', effects: [gold(12)], text: 'The dummy splits. Something valuable was hidden inside.' },
    ]),
  personal('shotcaller', 3, 'A Letter Missing',
    'The Purgamist says the master’s name is missing a letter. The blade reacts before you do.',
    [
      { id: 'read', label: 'Let them read the blade', description: 'The blade may answer.', effects: [reveal()], text: 'A letter settles into your mind for good.' },
      { id: 'refuse', label: 'Refuse', description: 'The name is yours to finish.', effects: [maxHp(2)], text: 'You close your hand around the hilt. The Clock slows.' },
    ], 'purgamist'),
  personal('shotcaller', 4, 'The Grave With Her Name',
    'The first owner’s grave is empty. The name on the stone is yours. The blade was meant for someone else.',
    [
      { id: 'open', label: 'Open it', description: 'See what was buried.', effects: [slot()], text: 'The grave is full of empty scabbards. One fits.' },
      { id: 'leave', label: 'Leave it', description: 'The dead can keep their name.', effects: [maxArmor(1)], text: 'You turn away. The mark on your wrist fades a shade.' },
    ]),
  personal('shotcaller', 5, 'One Clue, One Shot',
    'The blade speaks the full name. It is the Soldier’s missing comrade. You have been chasing your teacher’s crime.',
    [
      { id: 'finish', label: 'Let the blade finish', description: 'Become the last word.', effects: [full(), maxHp(2)], text: 'The mark closes. The blade is quiet. For now.' },
      { id: 'break', label: 'Break it', description: 'Keep your unfinished name.', effects: [maxArmor(1), relic()], text: 'The blade snaps. Something rare falls out of the hilt.' },
    ]),

  // ── The Pathfinder ──────────────────────────────────────────────────────
  personal('pathfinder', 1, 'The First Route',
    'A map in your own handwriting. The route loops back to the start. You do not remember drawing it.',
    [
      { id: 'follow', label: 'Follow it', description: 'Trust the hand that drew it.', effects: [autoguess(2)], text: 'Two turns open before you take them.' },
      { id: 'fold', label: 'Fold it', description: 'A map is only paper.', effects: [gold(12)], text: 'You sell the paper to a collector who does not ask questions.' },
    ]),
  personal('pathfinder', 2, 'The List Catches Up',
    'Your guesses appear on the wall before you make them. The List is not a curse. It is the record of the first climb.',
    [
      { id: 'erase', label: 'Erase them', description: 'Break the record.', effects: [reveal()], text: 'One letter stays erased from your future.' },
      { id: 'add', label: 'Add to them', description: 'Write faster than the wall.', effects: [maxHp(2)], text: 'The wall runs out of room. You do not.' },
    ]),
  personal('pathfinder', 3, 'The Rival at the Turn',
    'A version of the Founder waits at a turn you don’t remember. “You were always faster,” they say. “You just never looked back.”',
    [
      { id: 'ask', label: 'Ask for the way', description: 'Let them lead.', effects: [spell()], text: 'They point. A spell is waiting where they point.' },
      { id: 'race', label: 'Race them', description: 'You know this route.', effects: [gold(12)], text: 'You win. The prize was always in your pocket.' },
    ]),
  personal('pathfinder', 4, 'The Map in the Room',
    'The Nonsensical Map leads to the Mysterious Room. You mapped the tower’s memory, not its floors.',
    [
      { id: 'redraw', label: 'Redraw it', description: 'Make the memory fit.', effects: [maxArmor(1)], text: 'The new line is shorter. The plate fits better.' },
      { id: 'tear', label: 'Tear it', description: 'Some routes should end.', effects: [maxHp(2)], text: 'The paper tears. You feel lighter.' },
    ]),
  personal('pathfinder', 5, 'The Last Turn',
    'The route ends at the gate where the Soldier stood. You can finish the map, or leave it unfinished.',
    [
      { id: 'finish', label: 'Finish the map', description: 'Accept the path back.', effects: [slot(), relic()], text: 'The last line is a door. Something rare is behind it.' },
      { id: 'leave', label: 'Leave it unfinished', description: 'Keep running.', effects: [full(), maxHp(2)], text: 'You stop. The route stops with you.' },
    ]),

  // ── The Purgamist ───────────────────────────────────────────────────────
  personal('purgamist', 1, 'The Blank Line',
    'The glossary has a blank line where your lover’s name should be. You have been purging letters to fill it.',
    [
      { id: 'read', label: 'Read around it', description: 'Let the missing name breathe.', effects: [heal(12)], text: 'The blank line does not hurt as much.' },
      { id: 'purge', label: 'Purge another letter', description: 'One more edit.', effects: [gold(12)], text: 'The letter comes away clean. The blank line grows.' },
    ]),
  personal('purgamist', 2, 'The Letter That Refused',
    'A purge fails. D writes itself on your hand. You remember a hand, not a face.',
    [
      { id: 'stay', label: 'Let it stay', description: 'D is part of the name.', effects: [reveal()], text: 'D settles into your memory for good.' },
      { id: 'scrub', label: 'Scrub it', description: 'You do not need the letter.', effects: [maxHp(2)], text: 'The skin reddens. You feel more solid.' },
    ]),
  personal('purgamist', 3, 'The Soldier’s Tag',
    'The Soldier’s tag has the same D. The comrade and the lover may be the same absence.',
    [
      { id: 'compare', label: 'Compare the tag', description: 'Line up the two blanks.', effects: [autoguess(2)], text: 'Two words fit the shape of the name.' },
      { id: 'hide', label: 'Hide the glossary', description: 'Some names are private.', effects: [gold(12)], text: 'You close the book. A coin slips out of the spine.' },
    ], 'runner'),
  personal('purgamist', 4, 'The Short Alphabet',
    'A love letter in your own handwriting. The signature is missing. The handwriting changes each time you read it.',
    [
      { id: 'read', label: 'Read the letter', description: 'Remember the lover.', effects: [heal(12), maxHp(1)], text: 'The letter is warm. You feel whole in a way you cannot explain.' },
      { id: 'burn', label: 'Burn it', description: 'Keep the story unfinished.', effects: [slot()], text: 'The ash leaves room for something you can carry.' },
    ]),
  personal('purgamist', 5, 'The Word That Was Never There',
    'You can restore D and speak the name, but the name might summon a stranger. The tower waits.',
    [
      { id: 'restore', label: 'Restore D', description: 'Speak the name.', effects: [reveal(), maxHp(2)], text: 'The alphabet gains a letter. The room adds a line.' },
      { id: 'erase', label: 'Keep it erased', description: 'Keep the lover as a story.', effects: [maxArmor(1), relic()], text: 'The blank line stays. A rare thing grows around it.' },
    ]),

  // ── The Acolyte ─────────────────────────────────────────────────────────
  personal('necromancer', 1, 'The Book Writes Back',
    'The book has written in the margin while you slept. The handwriting is yours, but the words are not.',
    [
      { id: 'answer', label: 'Answer it', description: 'Write back.', effects: [spell()], text: 'The book accepts the answer. A spell falls out.' },
      { id: 'close', label: 'Close the book', description: 'Not yet.', effects: [gold(12)], text: 'The cover shuts. A coin is pressed into the binding.' },
    ]),
  personal('necromancer', 2, 'The Sleeper’s Face',
    'The Sleeper’s face surfaces in the pages. It is almost familiar. The book wants you to look away.',
    [
      { id: 'memorize', label: 'Memorize it', description: 'Hold the face.', effects: [reveal()], text: 'A letter etches itself into your mind.' },
      { id: 'away', label: 'Look away', description: 'Let the Sleeper sleep.', effects: [maxHp(2)], text: 'The page goes blank. You breathe easier.' },
    ]),
  personal('necromancer', 3, 'Your Name in the Margins',
    'Your own name appears in the margins, in a hand that is not yours. The book is annotating you.',
    [
      { id: 'read', label: 'Read it', description: 'See what the book thinks you are.', effects: [autoguess(2)], text: 'Two words you did not choose surface.' },
      { id: 'cross', label: 'Cross it out', description: 'You are not a note.', effects: [gold(12)], text: 'The ink runs. Something valuable stains the page.' },
    ]),
  personal('necromancer', 4, 'The Book Asks for a Memory',
    'The book asks for a memory. It does not say which one. The page is already open.',
    [
      { id: 'give', label: 'Give a memory', description: 'Feed the book.', effects: [slot()], text: 'Something leaves. Something else fits.' },
      { id: 'refuse', label: 'Refuse', description: 'Keep what is yours.', effects: [maxArmor(1)], text: 'The book shuts. The plate grows heavier.' },
    ]),
  personal('necromancer', 5, 'The Name That Isn’t the Founder',
    'The book gives a name. It is not the Founder’s. It might be yours. It might be the next entry.',
    [
      { id: 'feed', label: 'Feed the last memory', description: 'Finish the annotation.', effects: [maxHp(2), relic()], text: 'The book closes on a name. A rare thing is pressed between the pages.' },
      { id: 'close', label: 'Close it forever', description: 'Leave the page blank.', effects: [maxArmor(1), full()], text: 'The book goes cold. You feel entirely yourself.' },
    ]),

  // ── The Gourmand ────────────────────────────────────────────────────────
  personal('gourmand', 1, 'The First Taste',
    'A dish that tastes like the memory you have been chasing. It is warm. It is almost right.',
    [
      { id: 'eat', label: 'Eat', description: 'Take the memory in.', effects: [heal(12)], text: 'The taste fills you. For a moment, you remember a table.' },
      { id: 'save', label: 'Save it', description: 'A memory is worth something.', effects: [gold(12)], text: 'You wrap the dish. Someone pays well for the smell.' },
    ]),
  personal('gourmand', 2, 'The Recipe Changes',
    'The recipe changes every time you read it. The ingredients are all things the tower erased.',
    [
      { id: 'follow', label: 'Follow the new recipe', description: 'Cook what the tower wants.', effects: [spell()], text: 'The dish sings. A spell rises with the steam.' },
      { id: 'own', label: 'Cook it your way', description: 'Use what you remember.', effects: [maxHp(2)], text: 'The dish is wrong and perfect. You feel stronger.' },
    ]),
  personal('gourmand', 3, 'The Parrot Remembers',
    'The Evil Parrot says a name. You recognize the voice. It is not yours, and it is not the parrot’s.',
    [
      { id: 'listen', label: 'Listen', description: 'Let the parrot finish.', effects: [reveal()], text: 'A letter sticks in your memory.' },
      { id: 'feed', label: 'Feed the parrot', description: 'Buy another word.', effects: [slot()], text: 'The parrot eats. Its cage has more room than before.' },
    ]),
  personal('gourmand', 4, 'The Feast of the Erased',
    'A feast where every dish is something the tower erased. The table is longer than the room.',
    [
      { id: 'eat', label: 'Eat everything', description: 'Remember all of it.', effects: [heal(12), maxHp(1)], text: 'You eat until the room stops spinning. You feel enormous.' },
      { id: 'plate', label: 'Take the plate', description: 'One dish is enough.', effects: [maxArmor(1)], text: 'The plate is heavier than it looks.' },
    ]),
  personal('gourmand', 5, 'The Last Bite',
    'The last bite is waiting. It looks like the first one. The table is set for one.',
    [
      { id: 'finish', label: 'Finish the dish', description: 'Remember the meal.', effects: [full(), maxHp(2)], text: 'The taste settles. The room will remember it.' },
      { id: 'leave', label: 'Leave the table', description: 'Some meals are better unfinished.', effects: [slot(), relic()], text: 'You take the plate. Something rare is under it.' },
    ]),

  // ── The Farmer ──────────────────────────────────────────────────────────
  personal('farmer', 1, 'The First Row',
    'The first row grows letters instead of crops. The soil is warm. The letters are already spelling something.',
    [
      { id: 'water', label: 'Water it', description: 'Let it grow.', effects: [heal(12)], text: 'The letters soften into leaves. You feel rooted.' },
      { id: 'harvest', label: 'Harvest it', description: 'Take what is ready.', effects: [gold(12)], text: 'The letters sell by the syllable.' },
    ]),
  personal('farmer', 2, 'The Charm Harvest',
    'The charms are memory-objects. Each one fits a hand you do not remember. One of them is still warm.',
    [
      { id: 'wear', label: 'Wear one', description: 'Carry the memory.', effects: [spell()], text: 'The charm clicks. A spell grows out of it.' },
      { id: 'bury', label: 'Bury it', description: 'Let it become soil.', effects: [maxHp(2)], text: 'The ground takes it. You feel steadier.' },
    ]),
  personal('farmer', 3, 'The Scarecrow’s Face',
    'The scarecrow has a face you almost recognize. It is not a stranger’s face. It might be yours.',
    [
      { id: 'speak', label: 'Speak to it', description: 'Ask what it remembers.', effects: [slot()], text: 'The scarecrow opens its coat. There is room inside.' },
      { id: 'turn', label: 'Turn away', description: 'It is only straw.', effects: [maxArmor(1)], text: 'You walk on. The straw watches.' },
    ]),
  personal('farmer', 4, 'The Field That Moves',
    'The field moves when you are not looking. The rows form a map. The map is in your handwriting.',
    [
      { id: 'follow', label: 'Follow the rows', description: 'See where they lead.', effects: [autoguess(2)], text: 'Two turns open under your feet.' },
      { id: 'still', label: 'Stand still', description: 'Let the field come to you.', effects: [gold(12)], text: 'The rows bring something valuable to your boots.' },
    ]),
  personal('farmer', 5, 'The Last Seed',
    'One seed is left. It is warm. The field is waiting for an answer.',
    [
      { id: 'plant', label: 'Plant it', description: 'Grow what comes next.', effects: [full(), maxHp(2)], text: 'The seed opens. The room smells like a beginning.' },
      { id: 'release', label: 'Let the field go', description: 'Not every harvest is yours.', effects: [maxArmor(1), relic()], text: 'The field folds into a single rare thing.' },
    ]),

  // ── The Empty Armor ─────────────────────────────────────────────────────
  personal('empty-armor', 1, 'The Echo Inside',
    'A voice echoes inside the shell. It might be the wearer. It might be the plate.',
    [
      { id: 'answer', label: 'Answer', description: 'Let it know you are here.', effects: [spell()], text: 'The echo sharpens into a word you can use.' },
      { id: 'silent', label: 'Stay silent', description: 'Some echoes are traps.', effects: [gold(12)], text: 'The silence settles. A coin rolls out of a joint.' },
    ]),
  personal('empty-armor', 2, 'The Name Scratched Out',
    'A name is scratched inside the collar. The letters move when you try to read them.',
    [
      { id: 'read', label: 'Read it', description: 'Hold the letters still.', effects: [reveal()], text: 'One letter stops moving. It stays.' },
      { id: 'scratch', label: 'Scratch it further', description: 'Erase what is left.', effects: [maxHp(2)], text: 'The plate groans. You feel more solid.' },
    ]),
  personal('empty-armor', 3, 'The Old Unit',
    'The Soldier recognizes the old unit. The gate comes back: a count, a missing head, a closed door.',
    [
      { id: 'ask', label: 'Ask about the gate', description: 'Let the Soldier remember.', effects: [autoguess(2)], text: 'Two names surface from the count.' },
      { id: 'walk', label: 'Walk away', description: 'The unit is yours now.', effects: [gold(12)], text: 'You leave the Soldier standing. Their purse is lighter.' },
    ], 'runner'),
  personal('empty-armor', 4, 'The Armor Remembers a Body',
    'The armor remembers a body. It does not fit. The plate shifts, trying to make room.',
    [
      { id: 'remember', label: 'Let it remember', description: 'Give the body a shape.', effects: [slot()], text: 'The plate opens a pocket you did not know it had.' },
      { id: 'refuse', label: 'Refuse the shape', description: 'Stay empty.', effects: [maxArmor(1)], text: 'The plate hardens. The memory fades.' },
    ]),
  personal('empty-armor', 5, 'The Choice to Fill Itself',
    'The visor is open. It could stay open. Something could climb in.',
    [
      { id: 'open', label: 'Open the visor', description: 'Let someone in.', effects: [full(), maxHp(2)], text: 'The plate fills with a shape that might be you.' },
      { id: 'seal', label: 'Seal it', description: 'Stay a shell.', effects: [maxArmor(1), relic()], text: 'The visor locks. Something rare is caught inside.' },
    ]),

  // ── The Werewolf ────────────────────────────────────────────────────────
  personal('werewolf', 1, 'The Moon’s Notes',
    'The moon has left notes scratched into the wall. The handwriting is not yours. The claw marks are.',
    [
      { id: 'read', label: 'Read them', description: 'Let the moon speak.', effects: [reveal()], text: 'A letter settles into the scratches.' },
      { id: 'burn', label: 'Burn them', description: 'The moon is not here.', effects: [gold(12)], text: 'The notes curl. Something valuable was hidden under them.' },
    ]),
  personal('werewolf', 2, 'The Pack That Isn’t There',
    'The pack is not here. The howl still is. It is coming from your own throat.',
    [
      { id: 'howl', label: 'Howl back', description: 'Answer the pack.', effects: [spell()], text: 'The howl returns with a word in its mouth.' },
      { id: 'quiet', label: 'Stay quiet', description: 'Do not wake it.', effects: [maxHp(2)], text: 'The howl fades. You feel more yourself.' },
    ]),
  personal('werewolf', 3, 'The Human Face',
    'A human face in the reflection. It knows the wolf. It might be the one who made it.',
    [
      { id: 'look', label: 'Look', description: 'Meet the face.', effects: [autoguess(2)], text: 'Two thoughts arrive before you can stop them.' },
      { id: 'smash', label: 'Smash it', description: 'Break the mirror.', effects: [gold(12)], text: 'The glass breaks. Something valuable falls out of the frame.' },
    ]),
  personal('werewolf', 4, 'The Hunt That Remembers',
    'The hunt remembers a prey you don’t. The scent is familiar. The fear is not yours.',
    [
      { id: 'run', label: 'Run', description: 'Follow the hunt.', effects: [heal(12)], text: 'The run feels like coming home.' },
      { id: 'turn', label: 'Turn on the hunter', description: 'End it here.', effects: [maxArmor(1)], text: 'The hunter breaks. Its hide fits over your ribs.' },
    ]),
  personal('werewolf', 5, 'The Choice to Turn',
    'The moon is waiting for an answer. The wolf is waiting for permission. The human is waiting to be remembered.',
    [
      { id: 'wolf', label: 'Keep the wolf', description: 'Choose the body you have.', effects: [full(), maxHp(2)], text: 'The moon answers. The room smells like the pack.' },
      { id: 'human', label: 'Remember the human', description: 'Choose the body you lost.', effects: [maxArmor(1), relic()], text: 'The fur recedes. Something rare is left in your hand.' },
    ]),

  // ── The Phoenix ─────────────────────────────────────────────────────────
  personal('phoenix', 1, 'The First Ash',
    'The first ash is still warm. It remembers being a hand. It might remember being yours.',
    [
      { id: 'sift', label: 'Sift it', description: 'Touch the memory.', effects: [heal(12)], text: 'The ash warms. You feel a life you don’t remember.' },
      { id: 'scatter', label: 'Scatter it', description: 'Let it go.', effects: [gold(12)], text: 'The ash sells to a collector who knows what it is.' },
    ]),
  personal('phoenix', 2, 'The Copied Face',
    'A copied face in the reflection. It is almost right. The fire made a mistake somewhere.',
    [
      { id: 'study', label: 'Study it', description: 'Find the difference.', effects: [reveal()], text: 'A letter appears where the face is wrong.' },
      { id: 'break', label: 'Break the mirror', description: 'You are not a copy.', effects: [maxHp(2)], text: 'The glass breaks. The face does not return.' },
    ]),
  personal('phoenix', 3, 'The Fire That Remembers',
    'The fire remembers a name you don’t. It is not the Founder’s. It might be the one who lit you.',
    [
      { id: 'touch', label: 'Touch it', description: 'Let it speak.', effects: [spell()], text: 'The flame shapes a word in your hand.' },
      { id: 'back', label: 'Pull back', description: 'Some names burn.', effects: [maxArmor(1)], text: 'You pull away. The heat settles into the plate.' },
    ]),
  personal('phoenix', 4, 'The Last Life',
    'The last life is fading. It asks to be held. The fire is already looking for a new shape.',
    [
      { id: 'hold', label: 'Hold on', description: 'Keep this life a little longer.', effects: [autoguess(2)], text: 'Two words surface from the dying flame.' },
      { id: 'release', label: 'Let go', description: 'Make room for the next.', effects: [gold(12)], text: 'The life leaves something valuable behind.' },
    ]),
  personal('phoenix', 5, 'The Choice to Burn',
    'The fire is ready to burn again. It will take a memory with it. It always does.',
    [
      { id: 'rise', label: 'Rise again', description: 'Pay the price.', effects: [full(), maxHp(2)], text: 'You burn. You return. The room remembers the light.' },
      { id: 'ash', label: 'Stay ash', description: 'Keep this life.', effects: [slot(), relic()], text: 'You stay. The ashes cool into something rare.' },
    ]),
];
