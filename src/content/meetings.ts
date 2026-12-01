import { defineHappening, type CharacterId, type Effect, type HappeningDef } from '../core/types';
import type { StoryChoice } from './story';

type Pair = [CharacterId, CharacterId];

function meeting(
  pair: Pair,
  name: string,
  description: string,
  choices: StoryChoice[],
): HappeningDef {
  return defineHappening({
    id: `meet-${pair[0]}-${pair[1]}`,
    name,
    description,
    options: choices.map((choice) => ({
      id: choice.id,
      label: choice.label,
      description: choice.description,
      outcomes: [{ chancePct: 100, text: choice.text, effects: choice.effects }],
    })),
    story: {
      kind: 'meeting',
      character: pair[0],
      pair,
    },
  });
}

const g = (amount: number): Effect => ({ type: 'gold', amount });
const h = (amount: number): Effect => ({ type: 'heal', amount });
const m = (delta: number): Effect => ({ type: 'maxHp', delta });
const a = (delta: number): Effect => ({ type: 'maxArmor', delta });
const s = (): Effect => ({ type: 'giveSpell', spell: 'random' });
const q = (count: number): Effect => ({ type: 'queueRandomGuesses', count });
const r = (): Effect => ({ type: 'revealPermanentRandom' });
const i = (): Effect => ({ type: 'slots', delta: 1 });

export const MEETING_EVENTS: HappeningDef[] = [
  meeting(['empty-armor', 'farmer'], 'A Seed in the Visor',
    'The Farmer asks what grows inside a shell. The Empty Armor has no answer, so the Farmer plants a seed in the visor and waits.',
    [
      { id: 'wait', label: 'Wait for it to grow', description: 'Let the shell hold something living.', effects: [m(1)], text: 'A green thread curls through the visor. The plate feels less empty.' },
      { id: 'sell', label: 'Sell the seed', description: 'A seed is worth something.', effects: [g(8)], text: 'The Farmer pays for the story. The armor keeps the pot.' },
    ]),
  meeting(['empty-armor', 'gourmand'], 'A Meal for an Empty Suit',
    'The Gourmand sets a plate in front of the Empty Armor. The armor remembers a table, a chair, and a hand that is not there.',
    [
      { id: 'eat', label: 'Let it remember the meal', description: 'The memory is warm.', effects: [h(8)], text: 'The plate steams. The armor feels full for a moment.' },
      { id: 'take', label: 'Take the plate', description: 'The plate is worth more than the memory.', effects: [g(8)], text: 'The Gourmand sighs and pays for the plate.' },
    ]),
  meeting(['empty-armor', 'necromancer'], 'The Name in the Collar',
    'The Acolyte reads the name scratched inside the collar. The book writes a name, then crosses it out, then writes nothing.',
    [
      { id: 'read', label: 'Let the book read it', description: 'See what the book thinks.', effects: [s()], text: 'A spell falls out of the crossed-out page.' },
      { id: 'close', label: 'Close the book', description: 'Some names are not for reading.', effects: [a(1)], text: 'The Acolyte closes the book. The plate feels thicker.' },
    ]),
  meeting(['empty-armor', 'pathfinder'], 'The Hollow Route',
    'The Pathfinder maps the echo inside the armor. The route leads to a gate the armor does not remember.',
    [
      { id: 'follow', label: 'Follow the route', description: 'See where the echo goes.', effects: [q(1)], text: 'The echo leaves a turn behind for the next word.' },
      { id: 'fold', label: 'Fold the map', description: 'A route is only paper.', effects: [g(8)], text: 'The Pathfinder sells the map. The armor keeps the echo.' },
    ]),
  meeting(['empty-armor', 'phoenix'], 'The Ash Inside',
    'The Phoenix sees ash inside the armor. The armor remembers burning, but not who was inside.',
    [
      { id: 'warm', label: 'Let the ash warm you', description: 'Share the memory.', effects: [h(8)], text: 'The plate glows faintly. The Phoenix feels less alone.' },
      { id: 'cool', label: 'Let it cool', description: 'Ash is ash.', effects: [m(1)], text: 'The armor settles. Something inside it hardens.' },
    ]),
  meeting(['empty-armor', 'purgamist'], 'The Letter in the Plate',
    'The Purgamist finds a D scratched inside the plate. The armor cannot read it. The Purgamist can almost spell it.',
    [
      { id: 'letter', label: 'Let them keep the letter', description: 'D is part of a name.', effects: [r()], text: 'D settles into your memory for good.' },
      { id: 'scrub', label: 'Scrub it out', description: 'The armor does not need it.', effects: [m(1)], text: 'The plate tightens. The letter fades.' },
    ]),
  meeting(['empty-armor', 'runner'], 'The Old Unit',
    'The Soldier recognizes the old unit. The gate comes back: a count, a missing head, a closed door. The armor listens.',
    [
      { id: 'salute', label: 'Salute the unit', description: 'Honor the count.', effects: [a(1)], text: 'The Soldier returns the salute. The plate settles.' },
      { id: 'ask', label: 'Ask about the gate', description: 'Let the Soldier remember.', effects: [g(8)], text: 'The Soldier pays for the memory. The armor keeps the count.' },
    ]),
  meeting(['empty-armor', 'shotcaller'], 'The Editor’s Plate',
    'The Curseblade sees an omega mark on the plate. It was the Censor’s. The armor does not remember being worn by an editor.',
    [
      { id: 'mark', label: 'Let her read the mark', description: 'The blade knows its own.', effects: [m(1)], text: 'The mark sharpens. The armor feels a name forming.' },
      { id: 'cover', label: 'Cover it', description: 'Some marks should stay hidden.', effects: [q(1)], text: 'The plate hides the mark. A free guess waits for the next word.' },
    ]),
  meeting(['empty-armor', 'werewolf'], 'The Scent of a Body',
    'The Werewolf smells no body inside the armor. It smells a memory instead: old sweat, old fear, old rain.',
    [
      { id: 'listen', label: 'Let the wolf remember', description: 'The memory is not yours.', effects: [h(8)], text: 'The armor warms. The wolf stops circling.' },
      { id: 'turn', label: 'Turn away', description: 'Do not give it a scent.', effects: [g(8)], text: 'The Werewolf leaves something behind. The armor keeps it.' },
    ]),

  meeting(['farmer', 'gourmand'], 'The Harvest Table',
    'The Gourmand cooks the Farmer’s letters. The Farmer recognizes the taste. It is the first word they ever planted.',
    [
      { id: 'eat', label: 'Eat the first word', description: 'Remember the harvest.', effects: [h(8)], text: 'The taste is green and warm. The Farmer feels rooted.' },
      { id: 'sell', label: 'Sell the recipe', description: 'A first word is worth something.', effects: [g(8)], text: 'The Gourmand pays for the recipe. The Farmer keeps the seed.' },
    ]),
  meeting(['farmer', 'necromancer'], 'The Book and the Seed',
    'The Acolyte wants to press a letter in the book. The Farmer says it will grow. Neither is sure which one is right.',
    [
      { id: 'press', label: 'Press the letter', description: 'Let the book keep it.', effects: [s()], text: 'The pressed letter births a spell between the pages.' },
      { id: 'plant', label: 'Plant it', description: 'Let the field keep it.', effects: [i()], text: 'The seed opens a pocket in the soil.' },
    ]),
  meeting(['farmer', 'pathfinder'], 'Rows',
    'The Farmer does not look up. “You’re standing in a row.” The Pathfinder looks down. The furrows form a map.',
    [
      { id: 'follow', label: 'Follow the furrows', description: 'See where they lead.', effects: [q(1)], text: 'A turn opens under the next word.' },
      { id: 'pay', label: 'Pay for the row', description: 'A map is worth something.', effects: [g(8)], text: 'The Farmer takes the coin. The Pathfinder keeps the route.' },
    ]),
  meeting(['farmer', 'phoenix'], 'Ashes and Seeds',
    'Ash fertilizes the field. The Phoenix sees a harvest they don’t remember. The Farmer sees a crop that keeps coming back.',
    [
      { id: 'plant', label: 'Plant the ash', description: 'Let it grow.', effects: [m(1)], text: 'A green shoot opens. The Phoenix feels a life take root.' },
      { id: 'eat', label: 'Eat the harvest', description: 'Taste the memory.', effects: [h(8)], text: 'The first bite tastes like a beginning.' },
    ]),
  meeting(['farmer', 'purgamist'], 'The Letter Harvest',
    'The Purgamist purges a crop. The Farmer grows it back. They do this three times before either speaks.',
    [
      { id: 'letter', label: 'Let the Purgamist keep the letter', description: 'The blank line is a kind of harvest.', effects: [r()], text: 'A letter settles into your memory for good.' },
      { id: 'grow', label: 'Grow it again', description: 'Some things refuse to be erased.', effects: [h(8)], text: 'The crop returns greener. The Farmer smiles.' },
    ]),
  meeting(['farmer', 'runner'], 'The Field at the Gate',
    'The Soldier remembers a field before the gate. The Farmer says it was never planted. They stand in the same row anyway.',
    [
      { id: 'remember', label: 'Remember the field', description: 'Let the Soldier speak.', effects: [m(1)], text: 'The memory takes root. You feel taller.' },
      { id: 'pay', label: 'Pay for the story', description: 'A field is worth something.', effects: [g(8)], text: 'The Farmer pays for the memory. The Soldier keeps the row.' },
    ]),
  meeting(['farmer', 'shotcaller'], 'The Redaction Row',
    'The blade cuts a row. The Farmer says the row was already missing. The Curseblade looks at the omega mark.',
    [
      { id: 'cut', label: 'Let her cut the row', description: 'Some rows are redactions.', effects: [a(1)], text: 'The cut is clean. The plate settles into place.' },
      { id: 'seed', label: 'Plant a new row', description: 'Grow over the cut.', effects: [q(1)], text: 'A new row opens under the next word.' },
    ]),
  meeting(['farmer', 'werewolf'], 'The Moon in the Soil',
    'The Werewolf smells the moon in the soil. The Farmer says it’s just night. The wolf knows the difference.',
    [
      { id: 'howl', label: 'Howl at the field', description: 'Let the moon answer.', effects: [h(8)], text: 'The field shivers. The wolf feels whole.' },
      { id: 'sell', label: 'Sell the moon-soil', description: 'A strange crop.', effects: [g(8)], text: 'The Farmer pays for the strange soil.' },
    ]),

  meeting(['gourmand', 'necromancer'], 'The Last Supper',
    'The Acolyte feeds a memory to the book. The Gourmand cooks it. The dish smells like a page turning.',
    [
      { id: 'eat', label: 'Eat the page', description: 'Taste the memory.', effects: [s()], text: 'A spell rises with the steam.' },
      { id: 'save', label: 'Save the dish', description: 'A memory is worth something.', effects: [h(8)], text: 'The dish keeps. So does the memory.' },
    ]),
  meeting(['gourmand', 'pathfinder'], 'The Route to the Dish',
    'The Pathfinder maps the smell. The route loops back to the kitchen. The Gourmand has been cooking in a circle.',
    [
      { id: 'follow', label: 'Follow the smell', description: 'See where it leads.', effects: [q(1)], text: 'A turn opens. The kitchen is closer than it was.' },
      { id: 'pay', label: 'Buy the map', description: 'A route is worth something.', effects: [g(8)], text: 'The Pathfinder pays for the meal.' },
    ]),
  meeting(['gourmand', 'phoenix'], 'The Dish That Remembers',
    'The Gourmand has cooked a Phoenix before. The Phoenix doesn’t remember. The Gourmand remembers the plate.',
    [
      { id: 'taste', label: 'Taste the dish', description: 'See if it’s you.', effects: [g(12)], text: 'The Phoenix pays for the memory. It is not theirs.' },
      { id: 'cook', label: 'Cook it together', description: 'Make a new memory.', effects: [h(8)], text: 'The dish is warm. The kitchen smells like starting over.' },
    ]),
  meeting(['gourmand', 'purgamist'], 'The Missing Ingredient',
    'The Purgamist purges a letter from the recipe. The dish changes. The Gourmand takes a bite and remembers a different meal.',
    [
      { id: 'letter', label: 'Let the letter go', description: 'The dish is still a dish.', effects: [r()], text: 'A letter settles into your memory.' },
      { id: 'cook', label: 'Cook it anyway', description: 'A missing ingredient is still an ingredient.', effects: [h(8)], text: 'The dish is strange and filling.' },
    ]),
  meeting(['gourmand', 'runner'], 'The Soldier’s Ration',
    'The Soldier remembers a ration. The Gourmand remembers cooking it. They disagree about the year.',
    [
      { id: 'share', label: 'Share the ration', description: 'Eat the memory together.', effects: [h(8)], text: 'The ration is dry and warm. It tastes like a line held.' },
      { id: 'buy', label: 'Buy the recipe', description: 'A memory is worth something.', effects: [g(8)], text: 'The Gourmand pays for the story.' },
    ]),
  meeting(['gourmand', 'shotcaller'], 'The Taste of Ink',
    'The Curseblade’s blade smells like ink. The Gourmand wants to cook it. The blade wants to write the recipe.',
    [
      { id: 'cook', label: 'Cook the ink', description: 'Taste the ending.', effects: [s()], text: 'The steam spells a word. A spell is in it.' },
      { id: 'refuse', label: 'Refuse the blade', description: 'Some things should not be eaten.', effects: [g(8)], text: 'The Gourmand pays for the story. The blade stays sheathed.' },
    ]),
  meeting(['gourmand', 'werewolf'], 'The Taste of the Moon',
    'The Werewolf remembers blood. The Gourmand remembers a story about blood. They order the same thing.',
    [
      { id: 'eat', label: 'Eat the story', description: 'Let the memory feed you.', effects: [h(8)], text: 'The meal is sweet and wrong. The wolf stops pacing.' },
      { id: 'pay', label: 'Pay for the story', description: 'A memory is worth something.', effects: [m(1)], text: 'The Gourmand pays. The wolf feels a little more human.' },
    ]),

  meeting(['necromancer', 'pathfinder'], 'The Map in the Book',
    'The Acolyte finds a route in the margins. The Pathfinder recognizes it. It is the route they drew before they forgot.',
    [
      { id: 'follow', label: 'Follow the margin', description: 'See where the book leads.', effects: [q(1)], text: 'A turn opens between the pages.' },
      { id: 'spell', label: 'Let the book keep it', description: 'A route is a kind of spell.', effects: [s()], text: 'The route folds into a spell.' },
    ]),
  meeting(['necromancer', 'phoenix'], 'The Ash Annotation',
    'The Acolyte writes a Phoenix’s death in the book. The Phoenix dies. Then the page turns, and they are back.',
    [
      { id: 'read', label: 'Read the new page', description: 'See what the book wrote.', effects: [m(1)], text: 'The page says you are still here. You believe it.' },
      { id: 'heal', label: 'Close the book', description: 'Do not read your own ending.', effects: [h(8)], text: 'The fire settles. The Acolyte looks away.' },
    ]),
  meeting(['necromancer', 'purgamist'], 'The Missing Word',
    'The Purgamist purges a letter from the book. The Sleeper changes. The Acolyte does not know if the face is the same.',
    [
      { id: 'letter', label: 'Let the letter go', description: 'The Sleeper is still the Sleeper.', effects: [r()], text: 'The missing letter becomes yours to keep.' },
      { id: 'armor', label: 'Close the book', description: 'Some pages should stay whole.', effects: [a(1)], text: 'The cover hardens like a plate.' },
    ]),
  meeting(['necromancer', 'runner'], 'The Name in the Static',
    'The Acolyte reads the Soldier’s tag. The book says the name is already dead. The Soldier says the book is wrong.',
    [
      { id: 'spell', label: 'Let the book answer', description: 'A dead name still has weight.', effects: [s()], text: 'A spell falls out of the argument.' },
      { id: 'hold', label: 'Hold the tag', description: 'The Soldier knows the name.', effects: [m(1)], text: 'The tag warms. The Soldier stands straighter.' },
    ]),
  meeting(['necromancer', 'shotcaller'], 'The Editor’s Apprentice',
    'The Acolyte recognizes the Censor’s blade. The Curseblade recognizes the book. They do not say the master’s name.',
    [
      { id: 'ask', label: 'Ask about the master', description: 'The book has a page for him.', effects: [q(1)], text: 'A turn opens in the conversation. A free guess waits.' },
      { id: 'close', label: 'Close the book', description: 'Some masters should stay missing.', effects: [m(1)], text: 'The blade quiets. The Clock slows.' },
    ]),
  meeting(['necromancer', 'werewolf'], 'The Book of Beasts',
    'The Acolyte reads the Werewolf’s name. The book gives a different animal. The Werewolf laughs without humor.',
    [
      { id: 'read', label: 'Read the new name', description: 'See what the book decided.', effects: [h(8)], text: 'The name is wrong. The laugh is real.' },
      { id: 'armor', label: 'Close the book', description: 'The wolf knows what it is.', effects: [a(1)], text: 'The fur bristles. The plate feels thicker.' },
    ]),

  meeting(['pathfinder', 'phoenix'], 'The Route Through Fire',
    'The Pathfinder maps the Phoenix’s rebirth. The route loops. The Phoenix has died here before.',
    [
      { id: 'follow', label: 'Follow the loop', description: 'See where it starts.', effects: [q(1)], text: 'A turn opens in the smoke.' },
      { id: 'heal', label: 'Stop at the ashes', description: 'Rest here.', effects: [h(8)], text: 'The ash is warm. The Pathfinder catches their breath.' },
    ]),
  meeting(['pathfinder', 'purgamist'], 'The Missing Turn',
    'The Purgamist purges a letter from the map. A path disappears. The Pathfinder remembers taking it.',
    [
      { id: 'letter', label: 'Let the path go', description: 'A missing turn is still a turn.', effects: [r()], text: 'A letter settles into your memory.' },
      { id: 'pay', label: 'Buy the map back', description: 'A route is worth something.', effects: [g(8)], text: 'The Purgamist pays for the story. The Pathfinder keeps the route.' },
    ]),
  meeting(['pathfinder', 'runner'], 'The Gate Route',
    'The Pathfinder maps the Soldier’s gate. The Soldier remembers a different gate. They agree on the count.',
    [
      { id: 'count', label: 'Compare the count', description: 'Make the number fit.', effects: [q(1)], text: 'A turn opens at the gate. A free guess waits.' },
      { id: 'height', label: 'Compare the height', description: 'The gate was taller.', effects: [m(1)], text: 'The Soldier stands straighter.' },
    ]),
  meeting(['pathfinder', 'shotcaller'], 'The Blade’s Shortcut',
    'The blade cuts a shortcut. The Pathfinder follows it. The route ends somewhere neither of them drew.',
    [
      { id: 'follow', label: 'Follow the cut', description: 'See where it ends.', effects: [q(1)], text: 'A turn opens. The blade hums.' },
      { id: 'armor', label: 'Mark the cut', description: 'A shortcut is a kind of armor.', effects: [a(1)], text: 'The mark holds. The plate settles.' },
    ]),
  meeting(['pathfinder', 'werewolf'], 'The Moon Route',
    'The Werewolf follows a scent. The Pathfinder maps it to the same turn. The moon is not on the map.',
    [
      { id: 'scent', label: 'Follow the scent', description: 'See where the wolf goes.', effects: [q(1)], text: 'A turn opens under the nose.' },
      { id: 'heal', label: 'Rest at the turn', description: 'The moon is not here.', effects: [h(8)], text: 'The wolf lies down. The Pathfinder breathes.' },
    ]),

  meeting(['phoenix', 'purgamist'], 'The Letter That Burns',
    'The Purgamist tries to purge a letter from the Phoenix’s name. It grows back. The fire remembers the shape.',
    [
      { id: 'letter', label: 'Let the letter burn', description: 'A name can survive fire.', effects: [r()], text: 'The letter is yours now.' },
      { id: 'heal', label: 'Let the fire settle', description: 'The name is still there.', effects: [h(8)], text: 'The Phoenix cools. The Purgamist closes the book.' },
    ]),
  meeting(['phoenix', 'runner'], 'The Soldier Who Burned',
    'The Soldier remembers a fire. The Phoenix remembers a battle. The memories do not agree on who was saved.',
    [
      { id: 'remember', label: 'Remember the fire', description: 'Let the Soldier speak.', effects: [m(1)], text: 'The memory takes root. The Phoenix feels steadier.' },
      { id: 'pay', label: 'Pay for the story', description: 'A memory is worth something.', effects: [g(8)], text: 'The Soldier pays. The Phoenix keeps the warmth.' },
    ]),
  meeting(['phoenix', 'shotcaller'], 'The Last Word',
    'The blade writes an ending. The Phoenix burns it. The blade writes another. The omega mark flickers.',
    [
      { id: 'burn', label: 'Burn the ending', description: 'Refuse the last word.', effects: [m(1)], text: 'The ending curls. The Phoenix stands taller.' },
      { id: 'spell', label: 'Read the ending', description: 'A last word is still a word.', effects: [s()], text: 'The ending becomes a spell.' },
    ]),
  meeting(['phoenix', 'werewolf'], 'The Fire and the Fur',
    'The Werewolf smells burnt fur. The Phoenix remembers a wolf. Neither remembers the hunt.',
    [
      { id: 'heal', label: 'Warm the wolf', description: 'Share the fire.', effects: [h(8)], text: 'The wolf stops shivering. The Phoenix feels less alone.' },
      { id: 'armor', label: 'Let the fur settle', description: 'Some memories are warmth.', effects: [a(1)], text: 'The fur lies flat. The plate feels thicker.' },
    ]),

  meeting(['purgamist', 'runner'], 'The Same D',
    'The Purgamist sees the tag. The lover and the comrade share a letter. Neither can confirm the person.',
    [
      { id: 'letter', label: 'Compare the D', description: 'The letter is the same.', effects: [r()], text: 'D settles into your memory for good.' },
      { id: 'pay', label: 'Buy the memory', description: 'A name is worth something.', effects: [g(8)], text: 'The Purgamist pays for the story. The Soldier keeps the tag.' },
    ]),
  meeting(['purgamist', 'shotcaller'], 'A Letter Fading',
    'The Purgamist sees the Curseblade’s name losing a letter. The blade is editing her. The Purgamist can almost read the gap.',
    [
      { id: 'read', label: 'Read the gap', description: 'The missing letter is a name.', effects: [r()], text: 'A letter settles into your memory.' },
      { id: 'heal', label: 'Steady her hand', description: 'The Clock can wait.', effects: [h(8)], text: 'The Curseblade breathes. The mark fades a shade.' },
    ]),
  meeting(['purgamist', 'werewolf'], 'The Missing Scent',
    'The Purgamist purges a letter from a word. The Werewolf loses a smell. The word was someone’s name.',
    [
      { id: 'letter', label: 'Let the scent go', description: 'A missing smell is still a memory.', effects: [r()], text: 'The letter is yours to keep.' },
      { id: 'hold', label: 'Hold the memory', description: 'The wolf remembers the shape.', effects: [m(1)], text: 'The wolf breathes easier.' },
    ]),

  meeting(['runner', 'shotcaller'], 'The Tag and the Blade',
    'The tag is warm. The blade has the second name. They do not say the name out loud.',
    [
      { id: 'mark', label: 'Show the blade mark', description: 'Let her see the tag.', effects: [m(1)], text: 'The tag steadies. The blade quiets.' },
      { id: 'count', label: 'Ask for a clue', description: 'One clue is enough.', effects: [q(1)], text: 'A free guess waits for the next word.' },
    ]),
  meeting(['runner', 'werewolf'], 'The Old Scent',
    'The Werewolf smells the gate on the Soldier. The Soldier smells the field. They are both memories of the same road.',
    [
      { id: 'gate', label: 'Talk about the gate', description: 'The count is still there.', effects: [h(8)], text: 'The Soldier breathes. The wolf stops circling.' },
      { id: 'field', label: 'Talk about the field', description: 'The road is still there.', effects: [a(1)], text: 'The memory settles like a plate.' },
    ]),
  meeting(['shotcaller', 'werewolf'], 'The Editor’s Scent',
    'The Werewolf smells endings on the Curseblade. The omega mark answers. The Clock ticks louder.',
    [
      { id: 'smell', label: 'Let the wolf read the mark', description: 'The mark is a kind of name.', effects: [m(1)], text: 'The mark sharpens. The Clock steadies.' },
      { id: 'clue', label: 'Ask for a clue', description: 'One clue is enough.', effects: [q(1)], text: 'A free guess waits for the next word.' },
    ]),
];
