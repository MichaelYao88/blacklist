import { defineHappening, type CharacterId, type Effect, type HappeningDef } from '../core/types';
import type { StoryChoice } from './story';

type Pair = [CharacterId, CharacterId];

function encounter(
  id: string,
  name: string,
  description: string,
  story: { kind: 'vignette'; character: CharacterId } | { kind: 'pair'; pair: Pair },
  choices: StoryChoice[],
): HappeningDef {
  return defineHappening({
    id,
    name,
    description,
    options: choices.map((choice) => ({
      id: choice.id,
      label: choice.label,
      description: choice.description,
      outcomes: [{ chancePct: 100, text: choice.text, effects: choice.effects }],
    })),
    story: story.kind === 'vignette'
      ? { kind: 'vignette', character: story.character }
      : { kind: 'pair', character: story.pair[0], pair: story.pair },
  });
}

function vignette(
  npc: CharacterId,
  slug: string,
  name: string,
  description: string,
  choices: StoryChoice[],
): HappeningDef {
  return encounter(
    `vignette-${npc}-${slug}`,
    name,
    description,
    { kind: 'vignette', character: npc },
    choices,
  );
}

function pairScene(
  pair: Pair,
  name: string,
  description: string,
  choices: StoryChoice[],
): HappeningDef {
  return encounter(
    `pair-${pair[0]}-${pair[1]}`,
    name,
    description,
    { kind: 'pair', pair },
    choices,
  );
}

const g = (amount: number): Effect => ({ type: 'gold', amount });
const h = (amount: number): Effect => ({ type: 'heal', amount });
const m = (delta: number): Effect => ({ type: 'maxHp', delta });
const a = (delta: number): Effect => ({ type: 'maxArmor', delta });
const s = (): Effect => ({ type: 'giveSpell', spell: 'random' });
const q = (count: number): Effect => ({ type: 'queueRandomGuesses', count });
const r = (): Effect => ({ type: 'revealPermanentRandom' });
const i = (): Effect => ({ type: 'slots', delta: 1 });

export const VIGNETTE_EVENTS: HappeningDef[] = [
  // ── The Soldier ─────────────────────────────────────────────────────────
  vignette('runner', 'gate-count', 'The Count at the Gate',
    'The Soldier stands at a gate that should not still be standing. A line of armored figures waits on the other side, but every time the Soldier counts them, the number changes. The tag in their pocket is warm. “One short,” they mutter. “Always one short.”',
    [
      { id: 'count', label: 'Count with them', description: 'Take the other end of the line.', effects: [h(8)], text: 'For a moment the number holds. Neither of you says it aloud.' },
      { id: 'ask', label: 'Ask who is missing', description: 'Look at the empty space in the line.', effects: [r()], text: 'They say a name you almost know. One letter stays with you.' },
      { id: 'open', label: 'Open the gate', description: 'The gate is not locked. It is only closed.', effects: [m(2)], text: 'The line moves. The Soldier does not follow.' },
    ]),
  vignette('runner', 'empty-salute', 'The Empty Salute',
    'The Soldier drills a squad of empty armor in a courtyard. The suits move together, perfect and silent. One suit at the end refuses to raise its arm. The Soldier keeps saying “again,” quieter each time.',
    [
      { id: 'stand', label: 'Stand in the line', description: 'Take the empty suit’s place.', effects: [a(1)], text: 'The line is complete. The Soldier salutes you.' },
      { id: 'ask', label: 'Ask who the suit belonged to', description: 'The Soldier does not answer at first.', effects: [g(8)], text: 'They pay you to stop asking. You keep the coin.' },
      { id: 'dismiss', label: 'Dismiss the squad', description: 'Tell them the drill is over.', effects: [q(2)], text: 'The armor falls. Two clean openings remain in the air.' },
    ]),
  vignette('runner', 'tag-name', 'The Name in the Tag',
    'The Soldier is trying to write a name on the blank tag. The ink slides off every time. They have filled three pages with failed attempts. The parrot on their shoulder watches without blinking.',
    [
      { id: 'hold', label: 'Hold the tag steady', description: 'Give the ink somewhere to land.', effects: [h(10)], text: 'A single letter stays. The Soldier exhales.' },
      { id: 'ask', label: 'Ask whose name it is', description: 'The Soldier’s hand stops.', effects: [r()], text: 'They say it is mine. Or his. The letter settles into your memory.' },
      { id: 'wipe', label: 'Wipe it clean', description: 'A blank tag is still a tag.', effects: [m(2)], text: 'The Soldier laughs once. The tag is lighter.' },
    ]),

  // ── The Curseblade ──────────────────────────────────────────────────────
  vignette('shotcaller', 'dummy-name', 'The Name on the Dummy',
    'In a practice hall, the Curseblade is carving a name into a straw dummy. Every time she finishes a letter, a thin mark on her wrist pulses and the letter changes. She has been at it long enough for the straw to bleed.',
    [
      { id: 'hold', label: 'Hold the dummy steady', description: 'Let her finish one letter.', effects: [r()], text: 'A letter holds. She looks at you as if you have done something impossible.' },
      { id: 'ask', label: 'Ask whose name it is', description: 'She turns the blade.', effects: [h(8)], text: '“Mine. Or the one I’m supposed to finish.” The mark fades a shade.' },
      { id: 'wipe', label: 'Wipe the name away', description: 'Give her a blank page.', effects: [g(8)], text: 'She laughs. The straw relaxes. She pays you for the mercy.' },
    ]),
  vignette('shotcaller', 'clock', 'The Clock She Never Winds',
    'The Curseblade sits with the Clock in her lap. It is still ticking. She has not wound it in days. The mark on her wrist pulses in time with the second hand.',
    [
      { id: 'wind', label: 'Wind the Clock', description: 'Give her more time.', effects: [q(2)], text: 'The ticking quickens. Two clean chances open.' },
      { id: 'ask', label: 'Ask what happens when it stops', description: 'She watches the second hand.', effects: [m(2)], text: '“Then I’m finished.” She says it like a promise.' },
      { id: 'cover', label: 'Cover the Clock', description: 'Let her rest.', effects: [h(10)], text: 'The ticking softens. She closes her eyes.' },
    ]),
  vignette('shotcaller', 'grave', 'The Grave With Her Name',
    'The Curseblade stands at an empty grave. The stone has her name on it, but the date is missing. She holds a shovel she has not used. “I keep coming back,” she says. “I don’t know if I’m early or late.”',
    [
      { id: 'dig', label: 'Dig', description: 'See what is buried.', effects: [i()], text: 'The grave is full of empty scabbards. One fits your hand.' },
      { id: 'read', label: 'Read the stone', description: 'Look for a date.', effects: [r()], text: 'The date changes as you watch. One letter stays fixed.' },
      { id: 'fill', label: 'Fill the grave', description: 'Close it before it closes her.', effects: [a(1)], text: 'The stone sinks. Her mark fades a shade.' },
    ]),

  // ── The Pathfinder ──────────────────────────────────────────────────────
  vignette('pathfinder', 'loop', 'The Route That Loops',
    'The Pathfinder is redrawing a map on the floor. Every line returns to the same turn. They have worn a groove in the stone. “It’s the same route,” they say. “I just need to draw it faster.”',
    [
      { id: 'trace', label: 'Trace the route', description: 'Follow it with your finger.', effects: [q(2)], text: 'The line loops. Two turns open before it closes.' },
      { id: 'ask', label: 'Ask what is at the turn', description: 'They stop drawing.', effects: [m(2)], text: '“The place I didn’t look back.” They sound younger.' },
      { id: 'tear', label: 'Tear the map', description: 'Give them a blank floor.', effects: [g(8)], text: 'They stare at the empty stone. Then they laugh.' },
    ]),
  vignette('pathfinder', 'list-wall', 'The List Catches Up',
    'The Pathfinder is writing guesses on a wall. The wall is writing them back before they finish. Each new word appears twice: their hand, then the wall’s. “It’s not a curse,” they say. “It’s a draft.”',
    [
      { id: 'erase', label: 'Erase the wall', description: 'Break the record.', effects: [r()], text: 'One letter stays erased. The wall forgets it.' },
      { id: 'add', label: 'Add a word', description: 'Write faster than the wall.', effects: [m(2)], text: 'The wall misses one. The Pathfinder grins.' },
      { id: 'wait', label: 'Wait with them', description: 'Let the List finish.', effects: [h(10)], text: 'The wall runs out of words. The Pathfinder breathes.' },
    ]),
  vignette('pathfinder', 'rival-turn', 'The Rival at the Turn',
    'A version of the Founder waits at a turn the Pathfinder doesn’t remember. They are already arguing. “You were always faster,” the Founder says. “You just never looked back.” The Pathfinder has heard this before.',
    [
      { id: 'ask', label: 'Ask for the way', description: 'Let the Founder lead.', effects: [s()], text: 'They point. A spell is waiting where they point.' },
      { id: 'race', label: 'Race them', description: 'You know this route.', effects: [g(12)], text: 'The Pathfinder wins. The prize was always in their pocket.' },
      { id: 'look', label: 'Tell them to look back', description: 'Break the loop.', effects: [m(2)], text: 'The Founder turns. The turn closes behind them.' },
    ]),

  // ── The Purgamist ───────────────────────────────────────────────────────
  vignette('purgamist', 'blank-line', 'The Blank Line',
    'The Purgamist is reading a glossary with one blank line. They have tried every letter in the alphabet. The line stays blank. “It’s a copying error,” they say. “It has to be.”',
    [
      { id: 'suggest', label: 'Suggest a letter', description: 'Try D.', effects: [r()], text: 'The letter holds for a moment. Then it is yours.' },
      { id: 'ask', label: 'Ask about the lover', description: 'Who was the name for?', effects: [h(10)], text: 'They describe a hand, not a face. The blank line softens.' },
      { id: 'close', label: 'Close the book', description: 'Some names are private.', effects: [g(8)], text: 'They close the book. A coin slips out of the spine.' },
    ]),
  vignette('purgamist', 'refused-letter', 'The Letter That Refused',
    'The Purgamist is trying to purge D from a page. The ink will not leave. Instead it writes itself on their hand, then their wrist, then their sleeve. “It’s not supposed to do that,” they say.',
    [
      { id: 'hold', label: 'Hold their hand', description: 'Let the letter finish.', effects: [m(2)], text: 'D settles. They look at you as if you have forgiven them.' },
      { id: 'ask', label: 'Ask what the letter means', description: 'Whose name starts with D?', effects: [r()], text: 'They almost say it. One letter stays with you.' },
      { id: 'scrub', label: 'Scrub it off', description: 'Erase it before it spreads.', effects: [a(1)], text: 'The skin reddens. The Purgamist breathes easier.' },
    ]),
  vignette('purgamist', 'love-letter', 'The Love Letter',
    'The Purgamist is writing a letter to someone. They finish a line, purge a word, then write it again. The letter is different every time. The signature line stays empty. “I’m getting closer,” they say.',
    [
      { id: 'read', label: 'Read the letter', description: 'See who it is for.', effects: [h(10)], text: 'The letter is warm. You cannot remember the name, but you remember the hand.' },
      { id: 'add', label: 'Add a line', description: 'Write something true.', effects: [m(1)], text: 'The Purgamist reads it twice. The signature line fills with a dash.' },
      { id: 'burn', label: 'Burn it', description: 'Let the story stay unfinished.', effects: [i()], text: 'The ash leaves room for something they can carry.' },
    ]),

  // ── The Acolyte ─────────────────────────────────────────────────────────
  vignette('necromancer', 'margin', 'The Book Writes Back',
    'The Acolyte is arguing with a margin note. The book wrote it while they slept. The handwriting is theirs, but the words are not. “You are late,” the note says. “I am always late,” the Acolyte answers.',
    [
      { id: 'read', label: 'Read the margin', description: 'See what the book wants.', effects: [r()], text: 'A letter etches itself into your memory.' },
      { id: 'reply', label: 'Write a reply', description: 'Answer the book.', effects: [s()], text: 'The book accepts it. A spell falls out of the binding.' },
      { id: 'close', label: 'Close the book', description: 'End the argument.', effects: [g(8)], text: 'The Acolyte exhales. A coin is pressed into the cover.' },
    ]),
  vignette('necromancer', 'sleeper-face', 'The Sleeper’s Face',
    'A face surfaces in the pages. The Acolyte holds the book open with both hands, trying to keep it still. “Almost,” they say. “I almost know him.” The face changes every time they blink.',
    [
      { id: 'look', label: 'Look at the face', description: 'Hold it with them.', effects: [r()], text: 'A letter stays. The face settles for a breath.' },
      { id: 'ask', label: 'Ask who it is', description: 'The Founder? The Sleeper?', effects: [m(2)], text: 'The Acolyte laughs. “I was hoping you’d tell me.”' },
      { id: 'turn', label: 'Turn the page', description: 'Let the face go.', effects: [h(10)], text: 'The page goes blank. The Acolyte breathes.' },
    ]),
  vignette('necromancer', 'margin-name', 'The Name in the Margins',
    'The Acolyte’s own name appears in the margins, in a hand that is not theirs. They are trying to cross it out. Every line they draw makes the name clearer. “I don’t remember writing this,” they say.',
    [
      { id: 'read', label: 'Read it', description: 'See what the book thinks they are.', effects: [q(2)], text: 'Two words they did not choose surface.' },
      { id: 'cross', label: 'Cross it out', description: 'You are not a note.', effects: [g(12)], text: 'The ink runs. Something valuable stains the page.' },
      { id: 'add', label: 'Add a name', description: 'Write someone else.', effects: [m(2)], text: 'The margin fills with a second name. The first one fades.' },
    ]),

  // ── The Gourmand ────────────────────────────────────────────────────────
  vignette('gourmand', 'changing-dish', 'The Dish That Changes',
    'The Gourmand is cooking a dish from a recipe that changes every time they read it. The ingredients on the counter are different from the ones in the pan. “It’s almost right,” they say. “It’s always almost right.”',
    [
      { id: 'taste', label: 'Taste it', description: 'See what it remembers.', effects: [h(12)], text: 'The taste is warm and wrong. You remember a table.' },
      { id: 'ask', label: 'Ask what it should be', description: 'What is the first dish?', effects: [m(2)], text: 'They describe a meal you have never eaten. It sounds like home.' },
      { id: 'add', label: 'Add an ingredient', description: 'Change the recipe.', effects: [s()], text: 'The dish sings. A spell rises with the steam.' },
    ]),
  vignette('gourmand', 'parrot-dish', 'The Parrot’s Memory',
    'The Evil Parrot is saying a dish name the Gourmand doesn’t remember. The Gourmand is trying to cook it from the sound. The parrot keeps correcting them. “No,” it says. “The other one.”',
    [
      { id: 'listen', label: 'Listen to the parrot', description: 'Let it finish.', effects: [r()], text: 'A letter sticks in your memory.' },
      { id: 'feed', label: 'Feed the parrot', description: 'Buy another word.', effects: [i()], text: 'The parrot eats. Its cage has more room than before.' },
      { id: 'taste', label: 'Taste the result', description: 'See if the parrot is right.', effects: [h(10)], text: 'The dish is strange and filling. The parrot looks smug.' },
    ]),
  vignette('gourmand', 'erased-feast', 'The Feast of the Erased',
    'A long table is set with dishes made from things the tower erased. The Gourmand is moving from plate to plate, looking for the first one they ever ate. “It’s here,” they say. “I can smell it.”',
    [
      { id: 'eat', label: 'Eat with them', description: 'Remember all of it.', effects: [h(12), m(1)], text: 'You eat until the room stops spinning. You feel enormous.' },
      { id: 'ask', label: 'Ask which dish is first', description: 'What are they looking for?', effects: [a(1)], text: 'They point to an empty plate. The plate is heavier than it looks.' },
      { id: 'take', label: 'Take a plate', description: 'One dish is enough.', effects: [g(12)], text: 'The plate is worth something. The Gourmand does not notice.' },
    ]),

  // ── The Farmer ──────────────────────────────────────────────────────────
  vignette('farmer', 'first-row', 'The First Row',
    'The Farmer is planting letters in a row. The first one grows into a word they didn’t plant. They pull it up and plant it again. It grows into a different word. “It’s the soil,” they say. “It remembers.”',
    [
      { id: 'water', label: 'Water the row', description: 'Let it grow.', effects: [h(12)], text: 'The letters soften into leaves. The Farmer feels rooted.' },
      { id: 'harvest', label: 'Harvest it', description: 'Take what is ready.', effects: [g(12)], text: 'The letters sell by the syllable. The Farmer keeps the seed.' },
      { id: 'ask', label: 'Ask what they planted', description: 'What was the first word?', effects: [m(2)], text: 'They say their own name. Then they say they are not sure.' },
    ]),
  vignette('farmer', 'scarecrow', 'The Scarecrow’s Face',
    'The Farmer is talking to a scarecrow. The scarecrow has a face they almost recognize. It is not a stranger’s face. It might be theirs. “You’re not helping,” the Farmer says.',
    [
      { id: 'speak', label: 'Speak to it', description: 'Ask what it remembers.', effects: [i()], text: 'The scarecrow opens its coat. There is room inside.' },
      { id: 'ask', label: 'Ask whose face it is', description: 'The Farmer looks away.', effects: [r()], text: 'A letter settles into the straw. The Farmer does not pick it up.' },
      { id: 'turn', label: 'Turn it around', description: 'Let it face the field.', effects: [a(1)], text: 'The straw relaxes. The Farmer stands straighter.' },
    ]),
  vignette('farmer', 'moving-field', 'The Field That Moves',
    'The field moves when the Farmer is not looking. The rows rearrange into a map. The Farmer is trying to follow it without being seen. “It doesn’t like to be watched,” they whisper.',
    [
      { id: 'follow', label: 'Follow the rows', description: 'See where they lead.', effects: [q(2)], text: 'Two turns open under your feet.' },
      { id: 'still', label: 'Stand still', description: 'Let the field come to you.', effects: [g(12)], text: 'The rows bring something valuable to your boots.' },
      { id: 'mark', label: 'Mark a row', description: 'Hold one line in place.', effects: [m(2)], text: 'The row stays. The Farmer looks at you with respect.' },
    ]),

  // ── The Empty Armor ─────────────────────────────────────────────────────
  vignette('empty-armor', 'outline', 'The Body Outline',
    'The Empty Armor is lying in a body-shaped outline on the floor. It is trying to fit. The outline is too small in some places, too large in others. “I was this shape once,” the armor says. “I think.”',
    [
      { id: 'help', label: 'Help it up', description: 'Give it a shape.', effects: [m(2)], text: 'The plate settles. The outline fades.' },
      { id: 'ask', label: 'Ask who the outline is for', description: 'Whose body was it?', effects: [r()], text: 'The armor is silent. One letter stays with you.' },
      { id: 'cover', label: 'Cover the outline', description: 'Let it rest.', effects: [h(10)], text: 'The armor lies still. The room feels kinder.' },
    ]),
  vignette('empty-armor', 'collar', 'The Name in the Collar',
    'The Empty Armor is trying to read the name scratched inside its collar. The letters move when it looks directly at them. It has been trying for a long time. “It says mine,” it says. “Or nine. Or none.”',
    [
      { id: 'read', label: 'Read it for them', description: 'Hold the letters still.', effects: [r()], text: 'One letter stops moving. It stays.' },
      { id: 'scratch', label: 'Scratch it out', description: 'Erase what is left.', effects: [m(2)], text: 'The plate groans. The armor feels more solid.' },
      { id: 'write', label: 'Write a new name', description: 'Give it something to be.', effects: [a(1)], text: 'The collar closes around the new name. The armor stands taller.' },
    ]),
  vignette('empty-armor', 'salute', 'The Empty Salute',
    'The Empty Armor is practicing a salute to someone who isn’t there. It raises its arm, holds it, lowers it. Then it does it again. “I don’t know who I’m saluting,” it says. “But it feels important.”',
    [
      { id: 'salute', label: 'Salute back', description: 'Give it a witness.', effects: [a(1)], text: 'The armor holds the salute longer. The plate settles.' },
      { id: 'ask', label: 'Ask who it was for', description: 'Whose salute is it?', effects: [r()], text: 'It says a name it cannot finish. One letter stays.' },
      { id: 'lower', label: 'Lower its arm', description: 'Let it rest.', effects: [h(10)], text: 'The armor lowers its arm. The room is quiet.' },
    ]),

  // ── The Werewolf ────────────────────────────────────────────────────────
  vignette('werewolf', 'moon-notes', 'The Moon’s Notes',
    'The Werewolf is writing notes to the moon and eating them. The notes are small, careful, almost polite. “The moon keeps notes,” it says. “I’m returning them.”',
    [
      { id: 'read', label: 'Read one', description: 'See what the moon said.', effects: [r()], text: 'A letter stays with you. The note tastes like paper and rain.' },
      { id: 'ask', label: 'Ask what the moon says', description: 'What is it writing back?', effects: [m(2)], text: 'The Werewolf laughs. “That I’m late.”' },
      { id: 'keep', label: 'Keep a note', description: 'Save one for later.', effects: [g(12)], text: 'The note is worth something. The Werewolf does not ask for it back.' },
    ]),
  vignette('werewolf', 'pack', 'The Pack That Isn’t There',
    'The Werewolf howls into an empty room. It waits. Nothing answers. It howls again. “They’re not here,” it says. “But they were.” The room smells like a pack that never existed.',
    [
      { id: 'howl', label: 'Howl with it', description: 'Answer the pack.', effects: [s()], text: 'The howl returns with a word in its mouth.' },
      { id: 'ask', label: 'Ask about the pack', description: 'Who were they?', effects: [m(2)], text: 'The Werewolf describes a family. The description changes as it speaks.' },
      { id: 'close', label: 'Close the door', description: 'Let the howl end.', effects: [h(10)], text: 'The room goes quiet. The Werewolf breathes.' },
    ]),
  vignette('werewolf', 'human-face', 'The Human Face',
    'The Werewolf is staring at a human reflection. It is trying to remember the face. The face keeps changing. “That’s not me,” it says. “That’s not me either.”',
    [
      { id: 'look', label: 'Look with it', description: 'Hold the face still.', effects: [q(2)], text: 'Two thoughts arrive before you can stop them.' },
      { id: 'ask', label: 'Ask who the face is', description: 'Which one is real?', effects: [r()], text: 'The Werewolf does not answer. One letter stays in the reflection.' },
      { id: 'break', label: 'Break the mirror', description: 'Let the face go.', effects: [g(12)], text: 'The glass breaks. Something valuable falls out of the frame.' },
    ]),

  // ── The Phoenix ─────────────────────────────────────────────────────────
  vignette('phoenix', 'first-ash', 'The First Ash',
    'The Phoenix is sifting through its own ashes. It is looking for a keepsake. “There was something,” it says. “A ring. A word. I don’t remember.” The ash is still warm.',
    [
      { id: 'sift', label: 'Sift with it', description: 'Touch the memory.', effects: [h(12)], text: 'The ash warms. You feel a life you don’t remember.' },
      { id: 'ask', label: 'Ask what it lost', description: 'What was the keepsake?', effects: [m(2)], text: 'It describes a hand. The hand is not its own.' },
      { id: 'scatter', label: 'Scatter the ash', description: 'Let it go.', effects: [g(12)], text: 'The ash sells to a collector who knows what it is.' },
    ]),
  vignette('phoenix', 'copied-face', 'The Copied Face',
    'The Phoenix is redrawing its own face from memory. The sketch is almost right. Every time it adds a line, another line changes. “I’m getting closer,” it says. “I think.”',
    [
      { id: 'hold', label: 'Hold the mirror', description: 'Give it a steady surface.', effects: [r()], text: 'A letter appears where the face is wrong.' },
      { id: 'ask', label: 'Ask which face is real', description: 'The original or the copy?', effects: [m(2)], text: 'The Phoenix laughs. “Does it matter?”' },
      { id: 'draw', label: 'Draw a line', description: 'Change the face.', effects: [s()], text: 'The sketch takes a new shape. A spell falls out of it.' },
    ]),
  vignette('phoenix', 'last-life', 'The Last Life',
    'The Phoenix is writing a note to its next self. The note is short. “Don’t trust the fire,” it says. Then it crosses that out and writes, “Trust the fire.” The fire is already waiting.',
    [
      { id: 'read', label: 'Read the note', description: 'See what it wants to remember.', effects: [r()], text: 'A letter stays with you. The note is warm.' },
      { id: 'add', label: 'Add a line', description: 'Write something true.', effects: [m(2)], text: 'The Phoenix reads it twice. The fire dims.' },
      { id: 'stop', label: 'Stop the burning', description: 'Keep this life a little longer.', effects: [h(12)], text: 'The fire settles. The Phoenix looks surprised.' },
    ]),
];

export const PAIR_EVENTS: HappeningDef[] = [
  pairScene(['runner', 'shotcaller'], 'The Gate and the Blade',
    'The Soldier counts heads at a gate that should not still be standing. The Curseblade cuts a name into the stone. Neither looks up.\n\n“You’re one short,” she says.\n\n“I know.”\n\n“You’ve been one short for a long time.”\n\nThe blade catches the gate’s mark. The Soldier’s tag goes warm.',
    [
      { id: 'count', label: 'Count together', description: 'Make the number come out right.', effects: [q(2)], text: 'The number almost holds. Two clean turns open in the line.' },
      { id: 'cut', label: 'Cut the mark out', description: 'The gate bleeds light.', effects: [m(2)], text: 'The mark comes away. The Soldier feels taller.' },
      { id: 'leave', label: 'Walk away', description: '“Then we’re both unfinished.”', effects: [h(10)], text: 'The gate stays open. The blade stays quiet.' },
    ]),
  pairScene(['purgamist', 'runner'], 'The Same D',
    'The Purgamist sees the tag and goes very still. “Where did you get that?”\n\n“It was mine,” the Soldier says. “Or his. I can’t remember.”\n\n“There’s a D missing from my book.” The Purgamist traces the blank line. “The first letter of a name I can almost say. Your tag has the same shape.”\n\nThe Soldier turns the tag over. On the back, faintly, a D.',
    [
      { id: 'compare', label: 'Compare the D', description: 'Line up the two blanks.', effects: [r()], text: 'The same letter appears in both. It stays with you.' },
      { id: 'story', label: 'Tell the story', description: 'The comrade and the lover.', effects: [h(12)], text: 'They talk until the lamp burns low. Both feel lighter.' },
      { id: 'hide', label: 'Hide the tag', description: 'Some names are private.', effects: [g(12)], text: 'The Purgamist pays for the silence. The tag stays warm.' },
    ]),
  pairScene(['empty-armor', 'runner'], 'The Old Unit',
    '“That plate,” the Soldier says. “That’s the old unit. The one at the gate.”\n\nThe Empty Armor turns. “Was I there?”\n\n“Someone was.” The Soldier’s hand goes to the tag. “I counted heads. I came up one short.”\n\n“I have a name scratched inside the collar,” the armor says. “I can’t read it. The letters keep moving.”',
    [
      { id: 'salute', label: 'Salute the unit', description: 'Honor the count.', effects: [a(1)], text: 'The armor returns the salute. The plate settles.' },
      { id: 'ask', label: 'Ask about the gate', description: 'Let the Soldier remember.', effects: [q(2)], text: 'Two names surface from the count.' },
      { id: 'walk', label: 'Walk away', description: 'The unit is yours now.', effects: [g(12)], text: 'You leave them standing. Their purse is lighter.' },
    ]),
  pairScene(['necromancer', 'runner'], 'The Name in the Static',
    'The Acolyte reads the Soldier’s tag. The book says the name is already dead. The Soldier says the book is wrong.\n\n“It has been wrong before,” the Acolyte says.\n\n“So have I.” The Soldier holds the tag tighter.',
    [
      { id: 'answer', label: 'Let the book answer', description: 'A dead name still has weight.', effects: [s()], text: 'A spell falls out of the argument.' },
      { id: 'hold', label: 'Hold the tag', description: 'The Soldier knows the name.', effects: [m(2)], text: 'The tag warms. The Soldier stands straighter.' },
      { id: 'close', label: 'Close the book', description: 'Some names should stay open.', effects: [h(10)], text: 'The Acolyte closes the book. The static fades.' },
    ]),
  pairScene(['pathfinder', 'runner'], 'The Gate Route',
    'The Pathfinder maps the Soldier’s gate. The Soldier remembers a different gate. They agree on the count.\n\n“This is the way in,” the Pathfinder says.\n\n“I know the way in,” the Soldier says. “I need the way back.”',
    [
      { id: 'count', label: 'Compare the count', description: 'Make the number fit.', effects: [q(2)], text: 'A turn opens at the gate. A free guess waits.' },
      { id: 'height', label: 'Compare the height', description: 'The gate was taller.', effects: [m(2)], text: 'The Soldier stands straighter.' },
      { id: 'walk', label: 'Walk the route', description: 'See where it ends.', effects: [g(12)], text: 'The route ends at a cache neither of them buried.' },
    ]),
  pairScene(['purgamist', 'shotcaller'], 'A Letter Fading',
    'The Purgamist sees the Curseblade’s name losing a letter. The blade is editing her. The Purgamist can almost read the gap.\n\n“You’re missing a letter,” they say.\n\n“I know.”\n\n“I can purge it. Or I can find it.”',
    [
      { id: 'read', label: 'Read the gap', description: 'The missing letter is a name.', effects: [r()], text: 'A letter settles into your memory.' },
      { id: 'steady', label: 'Steady her hand', description: 'The Clock can wait.', effects: [h(12)], text: 'The Curseblade breathes. The mark fades a shade.' },
      { id: 'ask', label: 'Ask the blade', description: 'Let it speak.', effects: [s()], text: 'The blade whispers a word. A spell is in it.' },
    ]),
  pairScene(['necromancer', 'shotcaller'], 'The Editor’s Apprentice',
    'The Acolyte recognizes the Censor’s blade. The Curseblade recognizes the book. They do not say the master’s name.\n\n“He taught you,” the Acolyte says.\n\n“He edited me.” She turns the blade. “There’s a difference.”',
    [
      { id: 'ask', label: 'Ask about the master', description: 'The book has a page for him.', effects: [q(2)], text: 'A turn opens in the conversation. A free guess waits.' },
      { id: 'close', label: 'Close the book', description: 'Some masters should stay missing.', effects: [m(2)], text: 'The blade quiets. The Clock slows.' },
      { id: 'read', label: 'Read the blade', description: 'Let the Acolyte see the mark.', effects: [r()], text: 'A letter appears along the edge. It stays with you.' },
    ]),
  pairScene(['shotcaller', 'werewolf'], 'The Editor’s Scent',
    'The Werewolf smells endings on the Curseblade. The mark on her wrist answers. The Clock ticks louder.\n\n“You want to be finished,” the Werewolf says.\n\n“I want to finish it myself.”',
    [
      { id: 'smell', label: 'Let the wolf read the mark', description: 'The mark is a kind of name.', effects: [m(2)], text: 'The mark sharpens. The Clock steadies.' },
      { id: 'clue', label: 'Ask for a clue', description: 'One clue is enough.', effects: [q(2)], text: 'A free guess waits for the next word.' },
      { id: 'cover', label: 'Cover the mark', description: 'Some names should stay hidden.', effects: [g(12)], text: 'The wolf loses the scent. The Curseblade pays for the silence.' },
    ]),
  pairScene(['pathfinder', 'purgamist'], 'The Missing Turn',
    'The Purgamist purges a letter from the map. A path disappears. The Pathfinder remembers taking it.\n\n“Put it back,” the Pathfinder says.\n\n“I can’t.” The Purgamist looks at the blank space. “It was never there.”',
    [
      { id: 'letter', label: 'Let the path go', description: 'A missing turn is still a turn.', effects: [r()], text: 'A letter settles into your memory.' },
      { id: 'buy', label: 'Buy the map back', description: 'A route is worth something.', effects: [g(12)], text: 'The Purgamist pays for the story. The Pathfinder keeps the route.' },
      { id: 'walk', label: 'Walk the missing turn', description: 'See where it goes.', effects: [q(2)], text: 'A turn opens where the map is blank.' },
    ]),
  pairScene(['farmer', 'purgamist'], 'The Letter Harvest',
    'The Purgamist purges a crop. The Farmer grows it back. They do this three times before either speaks.\n\n“You’re erasing the wrong thing,” the Farmer says.\n\n“I’m erasing the only thing.”',
    [
      { id: 'letter', label: 'Let the Purgamist keep the letter', description: 'The blank line is a kind of harvest.', effects: [r()], text: 'A letter settles into your memory for good.' },
      { id: 'grow', label: 'Grow it again', description: 'Some things refuse to be erased.', effects: [h(12)], text: 'The crop returns greener. The Farmer smiles.' },
      { id: 'plant', label: 'Plant a new row', description: 'Make room for something else.', effects: [i()], text: 'The new row opens a pocket in the soil.' },
    ]),
  pairScene(['farmer', 'pathfinder'], 'Rows',
    'The Farmer does not look up. “You’re standing in a row.”\n\nThe Pathfinder looks down. The furrows form a map.\n\n“I’ve been here before.”\n\n“Everyone says that.”',
    [
      { id: 'follow', label: 'Follow the furrows', description: 'See where they lead.', effects: [q(2)], text: 'A turn opens under the next word.' },
      { id: 'pay', label: 'Pay for the row', description: 'A map is worth something.', effects: [g(12)], text: 'The Farmer takes the coin. The Pathfinder keeps the route.' },
      { id: 'still', label: 'Stand still', description: 'Let the field come to you.', effects: [m(2)], text: 'The rows settle around your feet. You feel rooted.' },
    ]),
  pairScene(['empty-armor', 'necromancer'], 'The Name in the Collar',
    'The Acolyte reads the name scratched inside the collar. The book writes a name, then crosses it out, then writes nothing.\n\n“It’s empty,” the Empty Armor says.\n\n“The book says otherwise.”',
    [
      { id: 'read', label: 'Let the book read it', description: 'See what the book thinks.', effects: [s()], text: 'A spell falls out of the crossed-out page.' },
      { id: 'close', label: 'Close the book', description: 'Some names are not for reading.', effects: [a(1)], text: 'The Acolyte closes the book. The plate feels thicker.' },
      { id: 'write', label: 'Write a name', description: 'Give the armor something to be.', effects: [m(2)], text: 'The collar closes around the new name. The armor stands taller.' },
    ]),
  pairScene(['gourmand', 'phoenix'], 'The Dish That Remembers',
    'The Gourmand has cooked a Phoenix before. The Phoenix doesn’t remember. The Gourmand remembers the plate.\n\n“What did it taste like?” the Phoenix asks.\n\n“Like starting over.”',
    [
      { id: 'taste', label: 'Taste the dish', description: 'See if it’s you.', effects: [g(12)], text: 'The Phoenix pays for the memory. It is not theirs.' },
      { id: 'cook', label: 'Cook it together', description: 'Make a new memory.', effects: [h(12)], text: 'The dish is warm. The kitchen smells like starting over.' },
      { id: 'refuse', label: 'Refuse the plate', description: 'Some meals should stay finished.', effects: [m(2)], text: 'The Phoenix pushes the plate away. The fire settles.' },
    ]),
  pairScene(['gourmand', 'werewolf'], 'The Taste of the Moon',
    'The Werewolf remembers blood. The Gourmand remembers a story about blood. They order the same thing.\n\n“It isn’t the same,” the Werewolf says.\n\n“It never is,” the Gourmand says. “That’s why I keep cooking it.”',
    [
      { id: 'eat', label: 'Eat the story', description: 'Let the memory feed you.', effects: [h(12)], text: 'The meal is sweet and wrong. The wolf stops pacing.' },
      { id: 'pay', label: 'Pay for the story', description: 'A memory is worth something.', effects: [m(1)], text: 'The Gourmand pays. The wolf feels a little more human.' },
      { id: 'cook', label: 'Cook the moon', description: 'Make something new.', effects: [s()], text: 'The dish glows. A spell rises from the plate.' },
    ]),
  pairScene(['farmer', 'phoenix'], 'Ashes and Seeds',
    'Ash fertilizes the field. The Phoenix sees a harvest they don’t remember. The Farmer sees a crop that keeps coming back.\n\n“You’ve been here before,” the Farmer says.\n\n“I’ve died here before,” the Phoenix says. “It’s not the same thing.”',
    [
      { id: 'plant', label: 'Plant the ash', description: 'Let it grow.', effects: [m(2)], text: 'A green shoot opens. The Phoenix feels a life take root.' },
      { id: 'eat', label: 'Eat the harvest', description: 'Taste the memory.', effects: [h(12)], text: 'The first bite tastes like a beginning.' },
      { id: 'scatter', label: 'Scatter the ash', description: 'Let the field decide.', effects: [g(12)], text: 'The wind carries the ash. Something valuable remains.' },
    ]),
];

export const ENCOUNTER_EVENTS: HappeningDef[] = [...VIGNETTE_EVENTS, ...PAIR_EVENTS];
