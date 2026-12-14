import { defineHappening, type HappeningDef } from '../core/types';
import { INTRO_EVENTS, PERSONAL_EVENTS } from './story';
import { ENCOUNTER_EVENTS } from './encounters';

const NORMAL_HAPPENINGS: HappeningDef[] = [
  defineHappening({
    id: 'scavenger',
    name: 'The Scavenger',
    description: 'A hooded figure offers a deal: dented parts.',
    options: [
      {
        id: 'reach',
        label: 'Reach into the bag',
        description: '40%: +1 slot. 60%: −10 HP.',
        outcomes: [
          { chancePct: 40, text: 'Strap found. +1 item slot.', effects: [{ type: 'slots', delta: 1 }] },
          { chancePct: 60, text: 'It bites. −10 HP.', effects: [{ type: 'damage', amount: 10 }] },
        ],
      },
      { id: 'leave', label: 'Decline', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'The Scavenger shrugs.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'clockmaker',
    name: 'The Clockmaker',
    description: 'Ticking workshop. Some wrong on purpose.',
    requiresClock: true,
    options: [
      {
        id: 'tune',
        label: 'Tune the clock',
        description: '70%: +15s per round. 30%: −10s per round.',
        outcomes: [
          { chancePct: 70, text: 'It sings. +15s/round.', effects: [{ type: 'timeBonus', ms: 15_000 }] },
          { chancePct: 30, text: 'It laughs. −10s/round.', effects: [{ type: 'timeBonus', ms: -10_000 }] },
        ],
      },
      { id: 'leave', label: 'Leave it ticking', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'You back out of it.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'blood-pact',
    name: 'The Blood Pact',
    description: 'Red ink. The signature is warm.',
    options: [
      {
        id: 'sign',
        label: 'Sign in blood',
        description: 'Random spell. −8 HP.',
        outcomes: [
          { chancePct: 100, text: 'It drinks. A new spell.', effects: [{ type: 'damage', amount: 8 }, { type: 'giveSpell', spell: 'random' }] },
        ],
      },
      { id: 'leave', label: 'Put the pen down', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'It shuts itself.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'merchant-gamble',
    name: "Merchant's Gamble",
    description: 'A merchant with a cup and three dice. He cheats.',
    options: [
      {
        id: 'play',
        label: 'Pay 5 gold and roll',
        description: '60%: a random item. 40%: nothing.',
        costGold: 5,
        outcomes: [
          { chancePct: 60, text: 'You win one item.', effects: [{ type: 'addRandomItem' }] },
          { chancePct: 40, text: 'He smiles at loaded dice.', effects: [] },
        ],
      },
      { id: 'leave', label: 'Walk away', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'He looks let down.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'feast',
    name: 'The Long Table',
    description: 'A table longer than the room. Everyone eats.',
    options: [
      {
        id: 'eat',
        label: 'Sit down and eat',
        description: 'Eat: heal and trigger on-eat items.',
        outcomes: [{ chancePct: 100, text: 'You eat until it stops.', effects: [{ type: 'eat', food: 'feast' }] }],
      },
      { id: 'leave', label: 'Keep walking', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'You keep walking.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'black-market',
    name: 'The Black Market',
    description: 'A stall with scratched-off labels.',
    options: [
      {
        id: 'spell',
        label: 'Buy a bottled spell',
        description: 'Gain a random spell.',
        costGold: 1,
        outcomes: [{ chancePct: 100, text: 'It’s warm. A new spell.', effects: [{ type: 'giveSpell', spell: 'random' }] }],
      },
      {
        id: 'armor',
        label: 'Buy a dented plate',
        description: '+1 max armor.',
        costGold: 5,
        outcomes: [{ chancePct: 100, text: 'Ugly, but it holds. +1 armor.', effects: [{ type: 'maxArmor', delta: 1 }] }],
      },
      { id: 'leave', label: 'Leave', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'You leave with your gold.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'letter-garden',
    name: 'The Letter Garden',
    description: 'Letters sprout from soil. Something’s buried.',
    options: [
      {
        id: 'pull',
        label: 'Pull a root',
        description: '50%: +1 slot. 50%: −{level} HP.',
        outcomes: [
          { chancePct: 50, text: 'Root yields a strap. +1 item slot.', effects: [{ type: 'slots', delta: 1 }] },
          { chancePct: 50, text: 'It tugs. −{level} HP.', effects: [{ type: 'damageLevel' }] },
        ],
      },
      {
        id: 'eat',
        label: 'Eat a letter',
        description: 'Recover 6 HP and trigger on-eat items.',
        outcomes: [{ chancePct: 100, text: 'Copper and rain.', effects: [{ type: 'heal', amount: 6 }, { type: 'eatRandom' }] }],
      },
    ],
  }),
  defineHappening({
    id: 'scrap-cart',
    name: 'The Scrap Cart',
    description: 'Dented goods, gnawed meals. Owner ignores you.',
    options: [
      {
        id: 'gear',
        label: 'Buy a random item',
        description: '8 gold: random item.',
        costGold: 8,
        outcomes: [{ chancePct: 100, text: 'You dig something up.', effects: [{ type: 'addRandomItem' }] }],
      },
      {
        id: 'meal',
        label: 'Buy a random meal',
        description: '4 gold: eat a random food.',
        costGold: 4,
        outcomes: [{ chancePct: 100, text: 'You eat what’s there.', effects: [{ type: 'eatRandom' }] }],
      },
      { id: 'leave', label: 'Walk past', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'The cart creaks on.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'echo-well',
    name: 'The Echo Well',
    description: 'A well repeats your last drop in your voice.',
    options: [
      {
        id: 'listen',
        label: 'Lower the bucket',
        description: '60%: random spell. 40%: −3 HP.',
        outcomes: [
          { chancePct: 60, text: 'The echo becomes a spell.', effects: [{ type: 'giveSpell', spell: 'random' }] },
          { chancePct: 40, text: 'The answer bites. −3 HP.', effects: [{ type: 'damage', amount: 3 }] },
        ],
      },
      {
        id: 'coins',
        label: 'Throw in coins',
        description: '3 gold. 60%: gain 9 gold. 40%: nothing.',
        costGold: 3,
        outcomes: [
          { chancePct: 60, text: 'Coins return with interest.', effects: [{ type: 'gold', amount: 9 }] },
          { chancePct: 40, text: 'The well keeps them. Rude.', effects: [] },
        ],
      },
    ],
  }),
  defineHappening({
    id: 'revisor',
    name: 'The Revisor',
    description: 'A thin, faceless red-pen wielder.',
    options: [
      {
        id: 'accept',
        label: 'Accept the edits',
        description: '70%: two random spells. 30%: -5 HP.',
        outcomes: [
          {
            chancePct: 70,
            text: 'Red ink favours you. Two spells.',
            effects: [
              { type: 'giveSpell', spell: 'random' },
              { type: 'giveSpell', spell: 'random' },
            ],
          },
          { chancePct: 30, text: 'Flaw found. -5 HP.', effects: [{ type: 'damage', amount: 5 }] },
        ],
      },
      {
        id: 'refuse',
        label: 'Refuse the edits',
        description: '+3 gold and move on.',
        outcomes: [{ chancePct: 100, text: 'You keep the valuable original.', effects: [{ type: 'gold', amount: 3 }] }],
      },
    ],
  }),
  defineHappening({
    id: 'redaction',
    name: 'The Redaction',
    description: 'A clerk with correction fluid, uninterested. For free, he will purge 1 or 2 random letters.',
    options: [
      {
        id: 'free',
        label: 'Let the clerk redact at random',
        description: 'Free. Purge 1 or 2 random letters.',
        outcomes: [{
          chancePct: 100,
          text: 'The clerk erases one or two random letters. They will never appear in a future answer.',
          effects: [{
            type: 'randomChoice',
            options: [
              [{ type: 'purgeRandomLetter' }],
              [{ type: 'purgeRandomLetter' }, { type: 'purgeRandomLetter' }],
            ],
          }],
        }],
      },
      {
        id: 'one',
        label: 'Erase one letter',
        description: '5 gold: purge one letter of your choice.',
        costGold: 5,
        outcomes: [{ chancePct: 100, text: 'The letter goes. Its words follow.', effects: [{ type: 'pendingPurge', count: 1 }] }],
      },
      {
        id: 'two',
        label: 'Erase two letters',
        description: '10 gold: purge two letters.',
        costGold: 10,
        outcomes: [{ chancePct: 100, text: 'Two letters vanish.', effects: [{ type: 'pendingPurge', count: 2 }] }],
      },
      {
        id: 'rest',
        label: 'Rest and let your items work',
        description: 'Trigger one eat. 10% chance to remove a random curse.',
        outcomes: [{
          chancePct: 100,
          text: 'You rest. Your pack shifts. A burden may go.',
          effects: [
            { type: 'eatBurst', count: 1 },
            { type: 'removeRandomCurse', chancePct: 10 },
          ],
        }],
      },
      { id: 'leave', label: 'Leave the paperwork', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'The clerk stamps and forgets you.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'confessional',
    name: 'The Confessional',
    description: 'Booth. Three prices, one promise: maybe.',
    requiresCurseCount: 1,
    options: [
      {
        id: 'small',
        label: 'Small offering',
        description: '5 gold: 45% chance to remove a random curse.',
        costGold: 5,
        outcomes: [
          { chancePct: 45, text: 'One curse is lifted.', effects: [{ type: 'removeRandomCurse' }] },
          { chancePct: 55, text: 'Silence. Nothing’s removed.', effects: [] },
        ],
      },
      {
        id: 'large',
        label: 'Large offering',
        description: '10 gold: 75% chance to remove a random curse.',
        costGold: 10,
        outcomes: [
          { chancePct: 75, text: 'One curse is broken.', effects: [{ type: 'removeRandomCurse' }] },
          { chancePct: 25, text: 'Your gold buys nothing here.', effects: [] },
        ],
      },
      {
        id: 'everything',
        label: 'Everything you have',
        description: '15 gold: remove a random curse.',
        costGold: 15,
        outcomes: [
          { chancePct: 100, text: 'One curse is broken.', effects: [{ type: 'removeRandomCurse' }] },
        ],
      },
      { id: 'leave', label: 'Walk away', description: 'Nothing happens.', outcomes: [{ chancePct: 100, text: 'You leave empty-handed.', effects: [] }] },
    ],
  }),
  defineHappening({
    id: 'detour',
    name: 'The Detour',
    description: 'A side road, a bakery sign, a new pocket.',
    options: [
      {
        id: 'slot',
        label: 'Take the extra pocket',
        description: '+1 item slot.',
        outcomes: [{ chancePct: 100, text: 'One more thing fits.', effects: [{ type: 'slots', delta: 1 }] }],
      },
      {
        id: 'bakery',
        label: 'Visit the Time Bakery',
        description: '+8 max HP and a Time Freeze spell.',
        outcomes: [{
          chancePct: 100,
          text: 'You get a slice of tomorrow and borrowed time.',
          effects: [
            { type: 'maxHp', delta: 8 },
            { type: 'giveSpell', spell: 'time-freeze' },
          ],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'crossroads',
    name: 'The Crossroads',
    description: 'Two roads: a shop, a quiet fire.',
    options: [
      {
        id: 'shop',
        label: 'Take the shop road',
        description: 'Open a shop right now.',
        outcomes: [{ chancePct: 100, text: 'Lanterns reveal a shop.', effects: [{ type: 'openShop' }] }],
      },
      {
        id: 'rest',
        label: 'Rest by the fire',
        description: 'Gain a Heal spell and a Time Freeze spell.',
        outcomes: [{
          chancePct: 100,
          text: 'You rest; two spells lie in ashes.',
          effects: [
            { type: 'giveSpell', spell: 'heal' },
            { type: 'giveSpell', spell: 'time-freeze' },
          ],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'trade',
    name: 'The Trade',
    description: 'A merchant: three ways to balance.',
    options: [
      {
        id: 'buy-slot',
        label: 'Buy a slot',
        description: 'Lose 10 gold: +1 item slot.',
        costGold: 10,
        outcomes: [{ chancePct: 100, text: 'Coins buy loadout room.', effects: [{ type: 'slots', delta: 1 }] }],
      },
      {
        id: 'sell-slot',
        label: 'Sell a slot',
        description: 'Lose 1 item slot: gain 20 gold.',
        outcomes: [{ chancePct: 100, text: 'Less room, a heavier purse.', effects: [{ type: 'slots', delta: -1 }, { type: 'gold', amount: 20 }] }],
      },
      {
        id: 'heal',
        label: 'Take the heals',
        description: 'Gain two Heal spells.',
        outcomes: [{ chancePct: 100, text: 'Two poultices, paper-wrapped.', effects: [{ type: 'giveSpell', spell: 'heal' }, { type: 'giveSpell', spell: 'heal' }] }],
      },
    ],
  }),
  defineHappening({
    id: 'bone-dice',
    name: 'Bone Dice',
    description: 'Two dice carved from a former oracle.',
    options: [
      {
        id: 'roll',
        label: 'Roll for a spell',
        description: '50%: random spell. 50%: −4 HP.',
        outcomes: [
          { chancePct: 50, text: 'Double six. A spell drops.', effects: [{ type: 'giveSpell', spell: 'random' }] },
          { chancePct: 50, text: 'Snake eyes. It bites. −4 HP.', effects: [{ type: 'damage', amount: 4 }] },
        ],
      },
      {
        id: 'leave',
        label: 'Leave the dice alone',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'They rattle on alone.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'curse-broker',
    name: 'The Curse Broker',
    description: 'A stall, a ledger of others’ burdens.',
    requiresCurseCount: 1,
    options: [
      {
        id: 'relic',
        label: 'Buy a rare item',
        description: '12 gold. The item uses 1 item slot.',
        costGold: 12,
        outcomes: [{
          chancePct: 100,
          text: 'He slides over a rare item.',
          effects: [{ type: 'addRandomRelic' }],
        }],
      },
      {
        id: 'remove',
        label: 'Remove a random curse',
        description: '15 gold.',
        costGold: 15,
        outcomes: [{
          chancePct: 100,
          text: 'He lets one burden evaporate.',
          effects: [{ type: 'removeRandomCurse' }],
        }],
      },
      {
        id: 'leave',
        label: 'Leave',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'He shuts the ledger.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'babification',
    name: 'Babification',
    description: 'A nursery rhyme crawls in. The room or you grow.',
    requiresCurseCount: 1,
    options: [
      {
        id: 'slots',
        label: 'Give up your pockets',
        description: 'Remove a random curse. Item slots drop to their starting value.',
        outcomes: [{
          chancePct: 100,
          text: 'Items spill as your pack turns child-size.',
          effects: [
            { type: 'removeRandomCurse' },
            { type: 'resetSlotsToStart' },
          ],
        }],
      },
      {
        id: 'armor',
        label: 'Give up your plating',
        description: 'Remove a random curse. Max armor drops to its starting value.',
        outcomes: [{
          chancePct: 100,
          text: 'The plate peels like a milk tooth; your frame remains.',
          effects: [
            { type: 'removeRandomCurse' },
            { type: 'resetArmorToStart' },
          ],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'the-bargain',
    name: 'The Bargain',
    description: 'Help and a new rule sit on a table.',
    weight: 2,
    options: [
      {
        id: 'draw',
        label: 'Draw one',
        description: '60%: random item. 40%: random curse.',
        outcomes: [
          {
            chancePct: 60,
            text: 'Something small and useful.',
            effects: [{ type: 'addPreviewItem' }],
          },
          {
            chancePct: 40,
            text: 'Something permanent and unpleasant.',
            effects: [{ type: 'addPreviewCurse' }],
          },
        ],
      },
      {
        id: 'leave',
        label: 'Walk away',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'You leave both.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'the-scales',
    name: 'The Scales',
    description: 'Two pans: what you could become, what you have.',
    options: [
      {
        id: 'grow',
        label: 'Tip the scale',
        description: 'Double max HP. Current HP is halved.',
        outcomes: [{
          chancePct: 100,
          text: 'The pan drops. Your body grows.',
          effects: [
            { type: 'maxHpMultiply', factor: 2 },
            { type: 'hpMultiply', factor: 0.5 },
          ],
        }],
      },
      {
        id: 'plate',
        label: 'Take the small plate',
        description: '+1 max armor.',
        outcomes: [{
          chancePct: 100,
          text: 'Thin plate under your coat.',
          effects: [{ type: 'maxArmor', delta: 1 }],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'sanctuary',
    name: 'The Sanctuary',
    description: 'A quiet room with a bed and sturdy shelf.',
    options: [
      {
        id: 'rest',
        label: 'Sleep until whole',
        description: 'Heal to full HP.',
        outcomes: [{
          chancePct: 100,
          text: 'You wake whole. The room forgets you.',
          effects: [{ type: 'healPercent', percent: 100 }],
        }],
      },
      {
        id: 'shelf',
        label: 'Take the shelf',
        description: '+1 item slot.',
        outcomes: [{
          chancePct: 100,
          text: 'You turn the shelf into a pack frame.',
          effects: [{ type: 'slots', delta: 1 }],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'kind-stranger',
    name: 'The Kind Stranger',
    description: 'A traveler holds out medicine and a purse.',
    options: [
      {
        id: 'medicine',
        label: 'Take the medicine',
        description: 'Gain two Heal spells.',
        outcomes: [{
          chancePct: 100,
          text: 'Warm poultices smell of rain.',
          effects: [
            { type: 'giveSpell', spell: 'heal' },
            { type: 'giveSpell', spell: 'heal' },
          ],
        }],
      },
      {
        id: 'purse',
        label: 'Take the purse',
        description: 'Gain 8 gold.',
        outcomes: [{
          chancePct: 100,
          text: 'Heavier than it looked.',
          effects: [{ type: 'gold', amount: 8 }],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'stone-door',
    name: 'The Stone Door',
    description: 'A heartbeat door. A shop sign points away.',
    options: [
      {
        id: 'heart',
        label: 'Press your hand to the door',
        description: '+6 max HP.',
        outcomes: [{
          chancePct: 100,
          text: 'The stone beats once; you answer harder.',
          effects: [{ type: 'maxHp', delta: 6 }],
        }],
      },
      {
        id: 'shop',
        label: 'Follow the shop sign',
        description: 'Open a shop right now.',
        outcomes: [{
          chancePct: 100,
          text: 'The sign leads to a shelf not there before.',
          effects: [{ type: 'openShop' }],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'coin-box',
    name: 'The Coin Box',
    description: 'Locked box, two prices on the lid.',
    options: [
      {
        id: 'heal',
        label: 'Buy the poultices',
        description: '1 gold: two Heal spells.',
        costGold: 1,
        outcomes: [{
          chancePct: 100,
          text: 'Two warm paper packets.',
          effects: [
            { type: 'giveSpell', spell: 'heal' },
            { type: 'giveSpell', spell: 'heal' },
          ],
        }],
      },
      {
        id: 'slot',
        label: 'Buy the pocket',
        description: '10 gold: +1 item slot.',
        costGold: 10,
        outcomes: [{
          chancePct: 100,
          text: 'Box opens: a roomy folded pocket.',
          effects: [{ type: 'slots', delta: 1 }],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'red-ledger',
    name: 'The Red Ledger',
    description: 'A ledger, two entries: one in green ink, one in red.',
    options: [
      {
        id: 'heal',
        label: 'Take the green entry',
        description: 'Gain a Heal spell.',
        outcomes: [{
          chancePct: 100,
          text: 'The green ink closes over your hands.',
          effects: [{ type: 'giveSpell', spell: 'heal' }],
        }],
      },
      {
        id: 'gold',
        label: 'Take the red entry',
        description: 'Lose 6 HP: gain 6 gold.',
        outcomes: [{
          chancePct: 100,
          text: 'Red ink takes; the ledger pays coins.',
          effects: [
            { type: 'damage', amount: 6, ignoreArmor: true },
            { type: 'gold', amount: 6 },
          ],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'endless-table',
    name: 'The Endless Table',
    description: 'Dishes arrive. Nobody eats.',
    options: [
      {
        id: 'eat',
        label: 'Eat everything',
        description: 'Trigger every on-eat effect 7 times.',
        outcomes: [{
          chancePct: 100,
          text: 'Seven courses in, items work.',
          effects: [{ type: 'eatBurst', count: 7 }],
        }],
      },
      {
        id: 'gold',
        label: 'Take the tip jar',
        description: 'Gain 7 gold.',
        outcomes: [{
          chancePct: 100,
          text: 'Seven coins, still warm.',
          effects: [{ type: 'gold', amount: 7 }],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'purge-the-letter',
    name: 'Purge the Letter',
    description: 'Two letters for erasure. Remove one.',
    options: [
      {
        id: 'leave',
        label: 'Set the list down',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'The list stays as it was.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'spell-tithe',
    name: 'The Spell Tithe',
    description: 'Collector trades knowledge or erasure for a random spell.',
    options: [
      {
        id: 'leave',
        label: 'Keep your spells',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'They shut the ledger.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'spellbroker',
    name: 'The Spellbroker',
    description: 'Ink-stained cuffs. The merchant wants your spells, not gold.',
    options: [
      {
        id: 'omen',
        label: 'Trade Omen',
        description: 'Lose Omen. Permanently learn a random letter.',
        requiresSpell: 'omen',
        outcomes: [{
          chancePct: 100,
          text: 'He pockets the Omen. Your book gains a letter.',
          effects: [
            { type: 'removeSpell', spell: 'omen' },
            { type: 'revealPermanentRandom' },
          ],
        }],
      },
      {
        id: 'phone-friend',
        label: 'Trade Phone a Friend',
        description: 'Lose Phone a Friend. Permanently learn a random letter.',
        requiresSpell: 'phone-friend',
        outcomes: [{
          chancePct: 100,
          text: 'He keeps the phone; one more letter stays.',
          effects: [
            { type: 'removeSpell', spell: 'phone-friend' },
            { type: 'revealPermanentRandom' },
          ],
        }],
      },
      {
        id: 'heal',
        label: 'Trade Heal',
        description: 'Lose Heal. Gain +10 max HP and heal 10 HP.',
        requiresSpell: 'heal',
        outcomes: [{
          chancePct: 100,
          text: 'He takes Heal; you grow sturdier.',
          effects: [
            { type: 'removeSpell', spell: 'heal' },
            { type: 'maxHp', delta: 10 },
            { type: 'heal', amount: 10 },
          ],
        }],
      },
      {
        id: 'immunity',
        label: 'Trade Immunity',
        description: 'Lose Immunity. Gain +5 armor.',
        requiresSpell: 'immunity',
        outcomes: [{
          chancePct: 100,
          text: 'Immunity buys a plate for your ribs.',
          effects: [
            { type: 'removeSpell', spell: 'immunity' },
            { type: 'maxArmor', delta: 5 },
            { type: 'armor', delta: 5 },
          ],
        }],
      },
      {
        id: 'restore',
        label: 'Trade Restore',
        description: 'Lose Restore. Gain +5 armor.',
        requiresSpell: 'restore',
        outcomes: [{
          chancePct: 100,
          text: 'Restore buys five more plates.',
          effects: [
            { type: 'removeSpell', spell: 'restore' },
            { type: 'maxArmor', delta: 5 },
            { type: 'armor', delta: 5 },
          ],
        }],
      },
      {
        id: 'leave',
        label: 'Keep your spells',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'He bows, steps aside.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'hollow-pocket',
    name: 'The Hollow Pocket',
    description: 'A hand offers a lighter load—or a darker pocket.',
    options: [
      {
        id: 'slot',
        label: 'Give up a slot',
        description: '-1 item slot.',
        outcomes: [{
          chancePct: 100,
          text: 'Part of your kit goes; the space closes.',
          effects: [{ type: 'slots', delta: -1 }],
        }],
      },
      {
        id: 'gamble',
        label: 'Reach into the dark',
        description: '50%: gain a specific random curse. 50%: nothing happens.',
        outcomes: [
          {
            chancePct: 50,
            text: 'The pocket is empty.',
            effects: [],
          },
          {
            chancePct: 50,
            text: 'Cold closes on your hand.',
            effects: [{ type: 'addPreviewCurse' }],
          },
        ],
      },
    ],
  }),
  defineHappening({
    id: 'forbidden-feast',
    name: 'The Forbidden Feast',
    description: 'Rare dish under silver. Something waits for payment.',
    options: [
      {
        id: 'eat',
        label: 'Eat the rare food',
        description: 'Gain a specific random rare food. 50%: also gain a specific random curse.',
        outcomes: [
          {
            chancePct: 50,
            text: 'The meal is worth it.',
            effects: [{ type: 'addPreviewFood' }],
          },
          {
            chancePct: 50,
            text: 'Worth it. Something follows.',
            effects: [
              { type: 'addPreviewFood' },
              { type: 'addPreviewCurse' },
            ],
          },
        ],
      },
      {
        id: 'leave',
        label: 'Walk away',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'You leave the cover.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'flesh-market',
    name: 'The Flesh Market',
    description: 'Ledger, not cleaver. He pays by the pound.',
    options: [
      {
        id: 'hp',
        label: 'Sell half your max HP',
        description: 'Lose half your max HP. Gain 2 gold per max HP lost.',
        outcomes: [{
          chancePct: 100,
          text: 'You sign. He measures you twice.',
          effects: [],
        }],
      },
      {
        id: 'armor',
        label: 'Sell all your armor',
        description: 'Lose all your max armor. Gain 4 gold per max armor lost.',
        outcomes: [{
          chancePct: 100,
          text: 'He weighs the plate. Pays silently.',
          effects: [],
        }],
      },
      {
        id: 'leave',
        label: 'Leave',
        description: 'Nothing happens.',
        outcomes: [{ chancePct: 100, text: 'You keep your body.', effects: [] }],
      },
    ],
  }),
  defineHappening({
    id: 'toll-collector',
    name: 'The Toll Collector',
    description: 'A thin man, ledger and empty hand. Every road has a debt.',
    options: [
      {
        id: 'pay',
        label: 'Pay 11 gold',
        description: 'Settle the debt and walk on.',
        costGold: 11,
        outcomes: [{
          chancePct: 100,
          text: 'Counts coins twice, closes ledger, steps aside.',
          effects: [],
        }],
      },
      {
        id: 'refuse',
        label: 'Refuse: draft an extra curse',
        description: 'Keep your gold. The debt is written as a permanent curse.',
        outcomes: [{
          chancePct: 100,
          text: 'Debt joins your curses. Choose one.',
          effects: [],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'peddlers-table',
    name: "The Peddler's Table",
    description: 'Three objects sit on velvet. The peddler taps two in silence.',
    options: [
      {
        id: 'red-amulet',
        label: 'Take the Red Amulet',
        description: 'A warm red stone that stirs when powerful things fall. It may matter later.',
        outcomes: [{
          chancePct: 100,
          text: 'You take the amulet. Too warm.',
          effects: [{ type: 'addItem', item: 'red-amulet' }],
        }],
      },
      {
        id: 'silver-key',
        label: 'Take the Silver Key',
        description: 'An ornate key with no lock in sight. It may matter later.',
        outcomes: [{
          chancePct: 100,
          text: 'You take the cold, balanced key.',
          effects: [{ type: 'addItem', item: 'silver-key' }],
        }],
      },
      {
        id: 'nonsensical-map',
        label: 'Take the Nonsensical Map',
        description: 'A map of impossible places. It may matter later.',
        outcomes: [{
          chancePct: 100,
          text: 'Your map’s route folds to you.',
          effects: [{ type: 'addItem', item: 'nonsensical-map' }],
        }],
      },
    ],
  }),
  defineHappening({
    id: 'unredaction',
    name: 'The Unredaction',
    description: 'A clerk with white ink and your redaction list.',
    options: [
      {
        id: 'curse',
        label: 'Take a curse instead',
        description: 'Draft a curse. The letters stay erased.',
        outcomes: [{
          chancePct: 100,
          text: 'Curse signed. White ink capped.',
          effects: [],
        }],
      },
    ],
  }),
];

export const STORY_HAPPENINGS: HappeningDef[] = [
  ...INTRO_EVENTS,
  ...PERSONAL_EVENTS,
  ...ENCOUNTER_EVENTS,
];

export const HAPPENINGS: HappeningDef[] = [...NORMAL_HAPPENINGS, ...STORY_HAPPENINGS];

export const HAPPENING_BY_ID = new Map(HAPPENINGS.map((h) => [h.id, h]));
