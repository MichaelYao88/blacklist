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
    'The Soldier guards a gate that should be dust. The armored line beyond won’t keep a count. Their pocket tag is warm. “One short,” they mutter. “Always one short.”',
    [
      { id: 'count', label: 'Count with them', description: 'Take the other end.', effects: [h(8)], text: 'The number holds a beat. Neither speaks.' },
      { id: 'ask', label: 'Ask who is missing', description: 'Look at the line’s gap.', effects: [r()], text: 'They say a familiar name. A letter stays.' },
      { id: 'open', label: 'Open the gate', description: 'Not locked. Only closed.', effects: [m(2)], text: 'The line moves. The Soldier stays.' },
    ]),
  vignette('runner', 'empty-salute', 'The Empty Salute',
    'The Soldier drills empty armor in a courtyard. Silent ranks move; the last won’t raise its arm. “Again,” they say, ever quieter.',
    [
      { id: 'stand', label: 'Stand in the line', description: 'Take its place.', effects: [a(1)], text: 'Full line. They salute you.' },
      { id: 'ask', label: 'Ask who the suit belonged to', description: 'The Soldier hesitates.', effects: [g(8)], text: 'They bribe you. Keep the coin.' },
      { id: 'dismiss', label: 'Dismiss the squad', description: 'Call off the drill.', effects: [q(2)], text: 'Armor falls. Two clean gaps hover.' },
    ]),
  vignette('runner', 'tag-name', 'The Name in the Tag',
    'The Soldier tries naming a blank tag; ink won’t stick. Three pages of failures. Their shoulder parrot watches, unblinking.',
    [
      { id: 'hold', label: 'Hold the tag steady', description: 'Let the ink land.', effects: [h(10)], text: 'A letter stays. They exhale.' },
      { id: 'ask', label: 'Ask whose name it is', description: 'The Soldier’s hand stops.', effects: [r()], text: 'Mine or his, they say. A letter settles.' },
      { id: 'wipe', label: 'Wipe it clean', description: 'Blank is still a tag.', effects: [m(2)], text: 'One laugh. The tag lightens.' },
    ]),

  // ── The Curseblade ──────────────────────────────────────────────────────
  vignette('shotcaller', 'dummy-name', 'The Name on the Dummy',
    'In a practice hall, the Curseblade is carving a name into a straw dummy. Each letter makes her wrist mark pulse, then changes. The straw bleeds.',
    [
      { id: 'hold', label: 'Hold the dummy steady', description: 'Let her finish.', effects: [r()], text: 'A letter holds. She stares at you in disbelief.' },
      { id: 'ask', label: 'Ask whose name it is', description: 'She turns the blade.', effects: [h(8)], text: '“Mine. Or the one I’m meant to finish.” Mark fades.' },
      { id: 'wipe', label: 'Wipe the name away', description: 'Give her a blank page.', effects: [g(8)], text: 'She laughs, pays; the straw relaxes.' },
    ]),
  vignette('shotcaller', 'clock', 'The Clock She Never Winds',
    'The Clock ticks in the Curseblade’s lap, unwound for days. Her wrist mark pulses with its second hand.',
    [
      { id: 'wind', label: 'Wind the Clock', description: 'Give her more time.', effects: [q(2)], text: 'Fast ticks. Two clean chances.' },
      { id: 'ask', label: 'Ask what happens when it stops', description: 'She eyes the hand.', effects: [m(2)], text: '“Then I’m finished,” she vows.' },
      { id: 'cover', label: 'Cover the Clock', description: 'Let her rest.', effects: [h(10)], text: 'Ticks hush; her eyes shut.' },
    ]),
  vignette('shotcaller', 'grave', 'The Grave With Her Name',
    'The Curseblade stands at an empty grave. Her name is on the stone, the date missing. “I keep coming back,” she says. “I don’t know if I’m early or late.”',
    [
      { id: 'dig', label: 'Dig', description: 'See what is buried.', effects: [i()], text: 'Empty scabbards. One fits your hand.' },
      { id: 'read', label: 'Read the stone', description: 'Look for a date.', effects: [r()], text: 'The date shifts. One letter stays fixed.' },
      { id: 'fill', label: 'Fill the grave', description: 'Seal it before it takes her.', effects: [a(1)], text: 'It sinks; her mark pales.' },
    ]),

  // ── The Pathfinder ──────────────────────────────────────────────────────
  vignette('pathfinder', 'loop', 'The Route That Loops',
    'The Pathfinder redraws a map on the floor, lines returning to one turn, scoring stone. “Same route. I must draw faster.”',
    [
      { id: 'trace', label: 'Trace the route', description: 'Trace it by hand.', effects: [q(2)], text: 'Two turns open, then it closes.' },
      { id: 'ask', label: 'Ask what is at the turn', description: 'They stop drawing.', effects: [m(2)], text: '“Didn’t look back.” Younger voice.' },
      { id: 'tear', label: 'Tear the map', description: 'Give them a blank floor.', effects: [g(8)], text: 'They stare at the stone. Then laugh.' },
    ]),
  vignette('pathfinder', 'list-wall', 'The List Catches Up',
    'A wall writes back mid-word, doubling the Pathfinder’s guesses: theirs, then its. “It’s not a curse,” they say. “It’s a draft.”',
    [
      { id: 'erase', label: 'Erase the wall', description: 'Break the record.', effects: [r()], text: 'The wall forgets one letter.' },
      { id: 'add', label: 'Add a word', description: 'Outwrite the wall.', effects: [m(2)], text: 'The wall misses one. They grin.' },
      { id: 'wait', label: 'Wait with them', description: 'Let the List finish.', effects: [h(10)], text: 'Wall runs dry; Pathfinder breathes.' },
    ]),
  vignette('pathfinder', 'rival-turn', 'The Rival at the Turn',
    'A version of the Founder argues at a forgotten turn. “You were always faster. You just never looked back.” The Pathfinder has heard it.',
    [
      { id: 'ask', label: 'Ask for the way', description: 'Let the Founder lead.', effects: [s()], text: 'They point. A spell waits.' },
      { id: 'race', label: 'Race them', description: 'You know this route.', effects: [g(12)], text: 'Pathfinder wins, prize already pocketed.' },
      { id: 'look', label: 'Tell them to look back', description: 'Break the loop.', effects: [m(2)], text: 'Founder turns. The turn closes.' },
    ]),

  // ── The Purgamist ───────────────────────────────────────────────────────
  vignette('purgamist', 'blank-line', 'The Blank Line',
    'The Purgamist’s glossary has one blank line. All letters fail. “It’s a copying error,” they say. “It has to be.”',
    [
      { id: 'suggest', label: 'Suggest a letter', description: 'Try D.', effects: [r()], text: 'It holds a beat, then is yours.' },
      { id: 'ask', label: 'Ask about the lover', description: 'Who was the name for?', effects: [h(10)], text: 'A hand, not a face. The line softens.' },
      { id: 'close', label: 'Close the book', description: 'Some names are private.', effects: [g(8)], text: 'A coin escapes the book’s spine.' },
    ]),
  vignette('purgamist', 'refused-letter', 'The Letter That Refused',
    'The Purgamist tries to purge D from a page. Ink won’t leave; it climbs their arm. “It’s not supposed to do that,” they say.',
    [
      { id: 'hold', label: 'Hold their hand', description: 'Let the letter finish.', effects: [m(2)], text: 'D settles. They look at you, absolved.' },
      { id: 'ask', label: 'Ask what the letter means', description: 'Whose name starts with D?', effects: [r()], text: 'They almost say it. One letter stays.' },
      { id: 'scrub', label: 'Scrub it off', description: 'Scrub it fast.', effects: [a(1)], text: 'Skin reddens. They relax.' },
    ]),
  vignette('purgamist', 'love-letter', 'The Love Letter',
    'The Purgamist writes someone a letter, purging and rewriting each line. The signature stays empty. “I’m getting closer,” they say.',
    [
      { id: 'read', label: 'Read the letter', description: 'See who it is for.', effects: [h(10)], text: 'The letter is warm. You know the hand, not the name.' },
      { id: 'add', label: 'Add a line', description: 'Write something true.', effects: [m(1)], text: 'They read it twice. The signature: a dash.' },
      { id: 'burn', label: 'Burn it', description: 'Leave it unfinished.', effects: [i()], text: 'Ash leaves room to carry something.' },
    ]),

  // ── The Acolyte ─────────────────────────────────────────────────────────
  vignette('necromancer', 'margin', 'The Book Writes Back',
    'The Acolyte argues with the book’s sleep-written margin note: their hand, not their words. “You are late,” it says. “I am always late.”',
    [
      { id: 'read', label: 'Read the margin', description: 'See what the book wants.', effects: [r()], text: 'A letter etches in memory.' },
      { id: 'reply', label: 'Write a reply', description: 'Answer the book.', effects: [s()], text: 'Accepted. A spell slips its binding.' },
      { id: 'close', label: 'Close the book', description: 'End the argument.', effects: [g(8)], text: 'They exhale. A coin joins the cover.' },
    ]),
  vignette('necromancer', 'sleeper-face', 'The Sleeper’s Face',
    'A face surfaces in the book. The Acolyte steadies it. “I almost know him.” Each blink changes the face.',
    [
      { id: 'look', label: 'Look at the face', description: 'Hold it with them.', effects: [r()], text: 'A letter stays. The face rests.' },
      { id: 'ask', label: 'Ask who it is', description: 'The Founder? The Sleeper?', effects: [m(2)], text: 'The Acolyte laughs. “You tell me.”' },
      { id: 'turn', label: 'Turn the page', description: 'Let the face go.', effects: [h(10)], text: 'The page blanks. They sigh.' },
    ]),
  vignette('necromancer', 'margin-name', 'The Name in the Margins',
    'The Acolyte’s name appears in the margins, in another hand. Crossing it out makes it clearer. “I don’t remember writing this.”',
    [
      { id: 'read', label: 'Read it', description: 'See its idea of them.', effects: [q(2)], text: 'Two unchosen words rise.' },
      { id: 'cross', label: 'Cross it out', description: 'You are not a note.', effects: [g(12)], text: 'Ink runs. Value stains the page.' },
      { id: 'add', label: 'Add a name', description: 'Write someone else.', effects: [m(2)], text: 'A new name appears. The first fades.' },
    ]),

  // ── The Gourmand ────────────────────────────────────────────────────────
  vignette('gourmand', 'changing-dish', 'The Dish That Changes',
    'The Gourmand cooks from a recipe that changes with every read. The counter and the pan disagree. “It’s always almost right,” they say.',
    [
      { id: 'taste', label: 'Taste it', description: 'See what it remembers.', effects: [h(12)], text: 'Warm, wrong. You recall a table.' },
      { id: 'ask', label: 'Ask what it should be', description: 'What is the first dish?', effects: [m(2)], text: 'They describe a meal you never ate—home.' },
      { id: 'add', label: 'Add an ingredient', description: 'Change the recipe.', effects: [s()], text: 'The dish sings. A spell rises.' },
    ]),
  vignette('gourmand', 'parrot-dish', 'The Parrot’s Memory',
    'The Evil Parrot names a dish the Gourmand can’t recall. They cook by sound. It corrects every try. “No. The other one.”',
    [
      { id: 'listen', label: 'Listen to the parrot', description: 'Let it finish.', effects: [r()], text: 'A letter sticks.' },
      { id: 'feed', label: 'Feed the parrot', description: 'Buy another word.', effects: [i()], text: 'It eats. Its cage has more room.' },
      { id: 'taste', label: 'Taste the result', description: 'See if it’s right.', effects: [h(10)], text: 'It’s strangely filling. Parrot’s smug.' },
    ]),
  vignette('gourmand', 'erased-feast', 'The Feast of the Erased',
    'Dishes of tower-erased things line a long table. The Gourmand hunts for the first they ever ate. “It’s here. I can smell it.”',
    [
      { id: 'eat', label: 'Eat with them', description: 'Remember all of it.', effects: [h(12), m(1)], text: 'Eat till the room spins. Enormous.' },
      { id: 'ask', label: 'Ask which dish is first', description: 'What do they seek?', effects: [a(1)], text: 'They point to an empty plate. It’s heavy.' },
      { id: 'take', label: 'Take a plate', description: 'One dish is enough.', effects: [g(12)], text: 'It’s valuable. The Gourmand is oblivious.' },
    ]),

  // ── The Farmer ──────────────────────────────────────────────────────────
  vignette('farmer', 'first-row', 'The First Row',
    'The Farmer plants letters. The first sprouts a word they didn’t plant. Replanted, it becomes another. “It’s the soil. It remembers.”',
    [
      { id: 'water', label: 'Water the row', description: 'Let it grow.', effects: [h(12)], text: 'Letters soften to leaves. Rooted.' },
      { id: 'harvest', label: 'Harvest it', description: 'Take what is ready.', effects: [g(12)], text: 'Syllables sell. The Farmer keeps the seed.' },
      { id: 'ask', label: 'Ask what they planted', description: 'What was the first word?', effects: [m(2)], text: 'They say their name, then doubt it.' },
    ]),
  vignette('farmer', 'scarecrow', 'The Scarecrow’s Face',
    'The Farmer talks to a scarecrow. Its face is almost theirs, not a stranger’s. “You’re not helping,” they say.',
    [
      { id: 'speak', label: 'Speak to it', description: 'Ask what it remembers.', effects: [i()], text: 'It opens its coat. There’s room.' },
      { id: 'ask', label: 'Ask whose face it is', description: 'The Farmer looks away.', effects: [r()], text: 'A letter settles in the straw, untouched.' },
      { id: 'turn', label: 'Turn it around', description: 'Let it face the field.', effects: [a(1)], text: 'Straw relaxes. Farmer straightens.' },
    ]),
  vignette('farmer', 'moving-field', 'The Field That Moves',
    'The field moves unwatched, its rows forming a map. The Farmer follows unseen. “It doesn’t like to be watched.”',
    [
      { id: 'follow', label: 'Follow the rows', description: 'See where they lead.', effects: [q(2)], text: 'Two turns open.' },
      { id: 'still', label: 'Stand still', description: 'Let the field come.', effects: [g(12)], text: 'A prize reaches your boots.' },
      { id: 'mark', label: 'Mark a row', description: 'Hold one line in place.', effects: [m(2)], text: 'The row holds. The Farmer approves.' },
    ]),

  // ── The Empty Armor ─────────────────────────────────────────────────────
  vignette('empty-armor', 'outline', 'The Body Outline',
    'The Empty Armor lies in a body-shaped outline, too small here, too large there. “I was this shape once,” it says. “I think.”',
    [
      { id: 'help', label: 'Help it up', description: 'Give it a shape.', effects: [m(2)], text: 'Plate fits. Outline fades.' },
      { id: 'ask', label: 'Ask who the outline is for', description: 'Whose body was it?', effects: [r()], text: 'Silence. One letter stays.' },
      { id: 'cover', label: 'Cover the outline', description: 'Let it rest.', effects: [h(10)], text: 'Armor rests. Room feels kinder.' },
    ]),
  vignette('empty-armor', 'collar', 'The Name in the Collar',
    'The Empty Armor tries to read the name in its collar. The letters move when looked at. “It says mine,” it says. “Or nine. Or none.”',
    [
      { id: 'read', label: 'Read it for them', description: 'Hold the letters still.', effects: [r()], text: 'One letter stays still.' },
      { id: 'scratch', label: 'Scratch it out', description: 'Erase what is left.', effects: [m(2)], text: 'Plate groans. It feels firmer.' },
      { id: 'write', label: 'Write a new name', description: 'Give it something to be.', effects: [a(1)], text: 'Collar closes on the new name. Taller.' },
    ]),
  vignette('empty-armor', 'salute', 'The Empty Salute',
    'The Empty Armor salutes someone who isn’t there, again and again. “I don’t know who,” it says. “But it feels important.”',
    [
      { id: 'salute', label: 'Salute back', description: 'Give it a witness.', effects: [a(1)], text: 'The salute lengthens. Plate settles.' },
      { id: 'ask', label: 'Ask who it was for', description: 'Whose salute is it?', effects: [r()], text: 'A name trails off. One letter stays.' },
      { id: 'lower', label: 'Lower its arm', description: 'Let it rest.', effects: [h(10)], text: 'Its arm lowers. The room quiets.' },
    ]),

  // ── The Werewolf ────────────────────────────────────────────────────────
  vignette('werewolf', 'moon-notes', 'The Moon’s Notes',
    'The Werewolf writes notes to the moon and eats them. “The moon keeps notes. I’m returning them.”',
    [
      { id: 'read', label: 'Read one', description: 'See what the moon said.', effects: [r()], text: 'A letter stays. The taste is paper and rain.' },
      { id: 'ask', label: 'Ask what the moon says', description: 'What is it writing back?', effects: [m(2)], text: 'It laughs. “I’m late.”' },
      { id: 'keep', label: 'Keep a note', description: 'Save one for later.', effects: [g(12)], text: 'It’s valuable. The Werewolf doesn’t ask for it.' },
    ]),
  vignette('werewolf', 'pack', 'The Pack That Isn’t There',
    'The Werewolf howls in an empty room. “They’re not here. But they were.” It smells of a pack that never existed.',
    [
      { id: 'howl', label: 'Howl with it', description: 'Answer the pack.', effects: [s()], text: 'The howl fetches a word.' },
      { id: 'ask', label: 'Ask about the pack', description: 'Who were they?', effects: [m(2)], text: 'Its description of a family shifts as it speaks.' },
      { id: 'close', label: 'Close the door', description: 'Let the howl end.', effects: [h(10)], text: 'Quiet. The Werewolf breathes.' },
    ]),
  vignette('werewolf', 'human-face', 'The Human Face',
    'The Werewolf studies its changing human reflection. “Not me,” it says. “Not me either.”',
    [
      { id: 'look', label: 'Look with it', description: 'Hold the face still.', effects: [q(2)], text: 'Two thoughts arrive unbidden.' },
      { id: 'ask', label: 'Ask who the face is', description: 'Which one is real?', effects: [r()], text: 'No answer. One letter stays in the reflection.' },
      { id: 'break', label: 'Break the mirror', description: 'Let the face go.', effects: [g(12)], text: 'Glass breaks. A prize falls from the frame.' },
    ]),

  // ── The Phoenix ─────────────────────────────────────────────────────────
  vignette('phoenix', 'first-ash', 'The First Ash',
    'The Phoenix sifts its own ashes for a keepsake. “A ring. A word. I don’t remember.” The ash is still warm.',
    [
      { id: 'sift', label: 'Sift with it', description: 'Touch the memory.', effects: [h(12)], text: 'Ash warms. A forgotten life stirs.' },
      { id: 'ask', label: 'Ask what it lost', description: 'What was the keepsake?', effects: [m(2)], text: 'It describes another’s hand.' },
      { id: 'scatter', label: 'Scatter the ash', description: 'Let it go.', effects: [g(12)], text: 'A knowing collector buys the ash.' },
    ]),
  vignette('phoenix', 'copied-face', 'The Copied Face',
    'The Phoenix redraws its face from memory. Each line it adds shifts another. “I’m getting closer. I think.”',
    [
      { id: 'hold', label: 'Hold the mirror', description: 'Give it a steady surface.', effects: [r()], text: 'A letter marks the error.' },
      { id: 'ask', label: 'Ask which face is real', description: 'The original or the copy?', effects: [m(2)], text: 'It laughs. “What of it?”' },
      { id: 'draw', label: 'Draw a line', description: 'Change the face.', effects: [s()], text: 'Sketch reshapes. A spell falls out.' },
    ]),
  vignette('phoenix', 'last-life', 'The Last Life',
    'The Phoenix writes a note to its next self. “Don’t trust the fire.” Crossed out: “Trust the fire.” The fire waits.',
    [
      { id: 'read', label: 'Read the note', description: 'Read what it keeps.', effects: [r()], text: 'A letter stays. It’s warm.' },
      { id: 'add', label: 'Add a line', description: 'Write something true.', effects: [m(2)], text: 'It rereads it. The fire dims.' },
      { id: 'stop', label: 'Stop the burning', description: 'Prolong this life.', effects: [h(12)], text: 'Fire settles. Phoenix startles.' },
    ]),
];

export const PAIR_EVENTS: HappeningDef[] = [
  pairScene(['runner', 'shotcaller'], 'The Gate and the Blade',
    'The Soldier counts heads at a gate that shouldn’t stand. The Curseblade carves a name. Neither looks up.\n\n“You’re one short,” she says.\n\n“I know.”\n\n“One short for a long time.”\n\nThe blade catches the mark. The tag goes warm.',
    [
      { id: 'count', label: 'Count together', description: 'Fix the headcount.', effects: [q(2)], text: 'It almost holds. Two clean turns open.' },
      { id: 'cut', label: 'Cut the mark out', description: 'The gate bleeds light.', effects: [m(2)], text: 'Mark lifts. Soldier feels taller.' },
      { id: 'leave', label: 'Walk away', description: '“Both unfinished.”', effects: [h(10)], text: 'Gate open. Blade quiet.' },
    ]),
  pairScene(['purgamist', 'runner'], 'The Same D',
    'The Purgamist stills at the tag. “Where did you get that?”\n\n“Mine or his,” the Soldier says. “I can’t recall.”\n\n“My book lacks a D. It starts a name I can almost say. Your tag has its shape.”\n\nThe Soldier flips it. A faint D.',
    [
      { id: 'compare', label: 'Compare the D', description: 'Line up the two blanks.', effects: [r()], text: 'A shared letter appears and stays.' },
      { id: 'story', label: 'Tell the story', description: 'Comrade and lover.', effects: [h(12)], text: 'The lamp dims. Both feel lighter.' },
      { id: 'hide', label: 'Hide the tag', description: 'Some names are private.', effects: [g(12)], text: 'Purgamist buys silence. Tag stays warm.' },
    ]),
  pairScene(['empty-armor', 'runner'], 'The Old Unit',
    '“That plate,” the Soldier says. “The old unit at the gate.”\n\nThe Empty Armor turns. “Was I there?”\n\n“Someone was. I counted. One short.”\n\n“My collar’s scratched name moves. I can’t read it,” the armor says.',
    [
      { id: 'salute', label: 'Salute the unit', description: 'Honor the count.', effects: [a(1)], text: 'It salutes back. Plate settles.' },
      { id: 'ask', label: 'Ask about the gate', description: 'Let the Soldier remember.', effects: [q(2)], text: 'Two names surface.' },
      { id: 'walk', label: 'Walk away', description: 'The unit is yours now.', effects: [g(12)], text: 'You leave. Their purse lightens.' },
    ]),
  pairScene(['necromancer', 'runner'], 'The Name in the Static',
    'The Acolyte reads the Soldier’s tag. The book says the name is dead. The Soldier says it’s wrong.\n\n“It has been wrong before,” the Acolyte says.\n\n“So have I.” The Soldier grips the tag.',
    [
      { id: 'answer', label: 'Let the book answer', description: 'Dead names still weigh.', effects: [s()], text: 'A spell falls out.' },
      { id: 'hold', label: 'Hold the tag', description: 'Soldier knows the name.', effects: [m(2)], text: 'Tag warms. Soldier stands taller.' },
      { id: 'close', label: 'Close the book', description: 'Some names stay open.', effects: [h(10)], text: 'The book shuts. Static fades.' },
    ]),
  pairScene(['pathfinder', 'runner'], 'The Gate Route',
    'The Pathfinder maps the Soldier’s gate. The Soldier remembers another. They agree on the count.\n\n“This is the way in,” the Pathfinder says.\n\n“I know. I need the way back.”',
    [
      { id: 'count', label: 'Compare the count', description: 'Make the number fit.', effects: [q(2)], text: 'A turn opens. A free guess waits.' },
      { id: 'height', label: 'Compare the height', description: 'The gate was taller.', effects: [m(2)], text: 'Soldier stands taller.' },
      { id: 'walk', label: 'Walk the route', description: 'See where it ends.', effects: [g(12)], text: 'The route ends at a cache neither buried.' },
    ]),
  pairScene(['purgamist', 'shotcaller'], 'A Letter Fading',
    'The Purgamist sees the Curseblade’s name losing a letter. The blade is editing her. They can almost read the gap.\n\n“You’re missing a letter,” they say.\n\n“I know.”\n\n“I can purge it. Or find it.”',
    [
      { id: 'read', label: 'Read the gap', description: 'The gap is a name.', effects: [r()], text: 'A letter settles in memory.' },
      { id: 'steady', label: 'Steady her hand', description: 'The Clock can wait.', effects: [h(12)], text: 'Blade breathes. Mark fades a shade.' },
      { id: 'ask', label: 'Ask the blade', description: 'Let it speak.', effects: [s()], text: 'The blade whispers a spell.' },
    ]),
  pairScene(['necromancer', 'shotcaller'], 'The Editor’s Apprentice',
    'The Acolyte knows the Censor’s blade. The Curseblade knows the book. Neither says the name.\n\n“He taught you,” the Acolyte says.\n\n“He edited me.” She turns the blade. “There’s a difference.”',
    [
      { id: 'ask', label: 'Ask about the master', description: 'The book has his page.', effects: [q(2)], text: 'A turn opens. A free guess waits.' },
      { id: 'close', label: 'Close the book', description: 'Masters stay missing.', effects: [m(2)], text: 'Blade quiets. The Clock slows.' },
      { id: 'read', label: 'Read the blade', description: 'Show the Acolyte the mark.', effects: [r()], text: 'The edge gains a letter—for good.' },
    ]),
  pairScene(['shotcaller', 'werewolf'], 'The Editor’s Scent',
    'Werewolf smells endings on Curseblade. Her mark answers; Clock ticks.\n\n“You want to be finished.”\n\n“I’ll finish it myself.”',
    [
      { id: 'smell', label: 'Let the wolf read the mark', description: 'The mark’s a name.', effects: [m(2)], text: 'Mark sharpens. Clock steadies.' },
      { id: 'clue', label: 'Ask for a clue', description: 'One clue is enough.', effects: [q(2)], text: 'Next word: a free guess.' },
      { id: 'cover', label: 'Cover the mark', description: 'Names stay hidden.', effects: [g(12)], text: 'Wolf loses the scent; Curseblade pays.' },
    ]),
  pairScene(['pathfinder', 'purgamist'], 'The Missing Turn',
    'Purgamist purges a map letter. Pathfinder remembers the missing path.\n\n“Put it back.”\n\n“I can’t,” Purgamist says. “It was never there.”',
    [
      { id: 'letter', label: 'Let the path go', description: 'Missing turns count.', effects: [r()], text: 'A letter settles in memory.' },
      { id: 'buy', label: 'Buy the map back', description: 'A route has worth.', effects: [g(12)], text: 'Purgamist buys the story. The route stays.' },
      { id: 'walk', label: 'Walk the missing turn', description: 'See where it goes.', effects: [q(2)], text: 'A turn opens on the blank map.' },
    ]),
  pairScene(['farmer', 'purgamist'], 'The Letter Harvest',
    'Purgamist purges a crop; Farmer regrows it. Thrice, silently.\n\n“You’re erasing the wrong thing.”\n\n“I’m erasing the only thing.”',
    [
      { id: 'letter', label: 'Let the Purgamist keep the letter', description: 'Blank lines are harvests.', effects: [r()], text: 'A letter remains in memory.' },
      { id: 'grow', label: 'Grow it again', description: 'Some things resist.', effects: [h(12)], text: 'It greens. The Farmer smiles.' },
      { id: 'plant', label: 'Plant a new row', description: 'Make room for more.', effects: [i()], text: 'A new row opens a pocket.' },
    ]),
  pairScene(['farmer', 'pathfinder'], 'Rows',
    'The Farmer doesn’t look up. “You’re in a row.”\n\nThe Pathfinder looks down. Furrows form a map.\n\n“I’ve been here before.”\n\n“Everyone says that.”',
    [
      { id: 'follow', label: 'Follow the furrows', description: 'See where they lead.', effects: [q(2)], text: 'A turn opens under the word.' },
      { id: 'pay', label: 'Pay for the row', description: 'A map has worth.', effects: [g(12)], text: 'Coin to Farmer; Pathfinder keeps route.' },
      { id: 'still', label: 'Stand still', description: 'Let the field come.', effects: [m(2)], text: 'Rows settle; you feel rooted.' },
    ]),
  pairScene(['empty-armor', 'necromancer'], 'The Name in the Collar',
    'The Acolyte reads the collar’s scratched name. The book writes it, crosses it out, then writes nothing.\n\n“It’s empty,” the Empty Armor says.\n\n“The book disagrees.”',
    [
      { id: 'read', label: 'Let the book read it', description: 'Ask the book.', effects: [s()], text: 'A spell flees struck lines.' },
      { id: 'close', label: 'Close the book', description: 'Leave some unread.', effects: [a(1)], text: 'Acolyte shuts book. Plate thickens.' },
      { id: 'write', label: 'Write a name', description: 'Give it a purpose.', effects: [m(2)], text: 'Collar closes on the new name. Taller.' },
    ]),
  pairScene(['gourmand', 'phoenix'], 'The Dish That Remembers',
    'The Gourmand has cooked a Phoenix before. The Phoenix doesn’t remember. The Gourmand remembers the plate.\n\n“What did it taste like?” the Phoenix asks.\n\n“Like starting over.”',
    [
      { id: 'taste', label: 'Taste the dish', description: 'See if it’s you.', effects: [g(12)], text: 'Phoenix buys another’s memory.' },
      { id: 'cook', label: 'Cook it together', description: 'Make a new memory.', effects: [h(12)], text: 'Dish is warm. Smells like starting over.' },
      { id: 'refuse', label: 'Refuse the plate', description: 'Some meals stay done.', effects: [m(2)], text: 'Phoenix refuses. The fire settles.' },
    ]),
  pairScene(['gourmand', 'werewolf'], 'The Taste of the Moon',
    'One remembers blood; one, its story. Same order.\n\n“Not the same,” says the Werewolf.\n\n“Never is,” says the Gourmand. “So I keep cooking it.”',
    [
      { id: 'eat', label: 'Eat the story', description: 'Let the memory feed you.', effects: [h(12)], text: 'Sweet, wrong. Wolf stops pacing.' },
      { id: 'pay', label: 'Pay for the story', description: 'A memory has worth.', effects: [m(1)], text: 'Gourmand pays. Wolf’s a bit human.' },
      { id: 'cook', label: 'Cook the moon', description: 'Make something new.', effects: [s()], text: 'The dish glows. A spell rises.' },
    ]),
  pairScene(['farmer', 'phoenix'], 'Ashes and Seeds',
    'Ash fertilizes the field. The Phoenix sees a harvest they forgot. The Farmer sees a crop that returns.\n\n“You’ve been here before,” the Farmer says.\n\n“I’ve died here before. It’s not the same.”',
    [
      { id: 'plant', label: 'Plant the ash', description: 'Let it grow.', effects: [m(2)], text: 'Green shoot; life roots in Phoenix.' },
      { id: 'eat', label: 'Eat the harvest', description: 'Taste the memory.', effects: [h(12)], text: 'First bite: a beginning.' },
      { id: 'scatter', label: 'Scatter the ash', description: 'Let the field decide.', effects: [g(12)], text: 'Wind takes the ash. Value remains.' },
    ]),
];

export const ENCOUNTER_EVENTS: HappeningDef[] = [...VIGNETTE_EVENTS, ...PAIR_EVENTS];
