# BLACKLIST

A word roguelike about the burdens you choose.

A 24-floor curse run. The blacklist and the clock start disabled. Floors cycle fight → shop → fight → curse; fights, shops and curses each count as a floor, while events happen between floors and do not. Floor 15 is the Miniboss: see the intro, draft 1 curse, then beat two words to gain a slot and a full heal, then choose one reward. Floor 22 is the last shop. Floor 23 shows the Floor Boss card, then the final three curse drafts, then the fight. Floor 24 is the Mysterious Room: claim victory. The floor counter stays at /24. One active save, and defeat wipes it.

**Play:** https://michaelayao88.github.io/blacklist/

![BLACKLIST](docs/preview.png)

---

## What is in the vertical slice

- Wordle-style scoring with duplicate-letter handling
- A 24-floor curse run: the Miniboss waits on floor 15, the Floor Boss card appears on floor 23, the fight starts on floor 23, and the Mysterious Room is on floor 24; the counter shows /24; no starting clock, no starting blacklist
- Round loop: `round → 42% event → shop`, then `round → 42% event → curse`
- Floors cycle fight → shop → fight → curse; curses count as floors and events do not. The Miniboss opens with its intro, then demands 1 curse draft before its fight, and floor 22 is the final shop before the finale; floor 23 shows the Floor Boss card, then opens the three final curse drafts, then the fight starts on the same floor
- Curse drafts draw from one equal-weight pool; The List and The Clock get a 5x weight until they first appear in a draft, then normal
- Curse drafts no longer use rarity tiers. Every eligible curse has the same base chance, so the only bias is the List/Clock boost
- The title screen has a **Language** button that shows the current language code (**EN**, **ES**, **PT**, **NL**, **DE**, **FR**, **IT**) and opens a scrollable selector for **English**, **Español (beta)**, **Português (beta)**, **Nederlands (beta)**, **Deutsch (beta)**, **Français (beta)** and **Italiano (beta)**. Spanish, Portuguese, Dutch, German, French and Italian add their own answer pools and accepted-guess dictionaries; accents (and ñ) are folded to plain a-z letters, Dutch IJ counts as two letters (I and J), German ä/ö/ü count as a/o/u and ß counts as two letters (SS), French œ/æ count as two letters (OE/AE), and the rest of the interface/content stays in English for now
- **Bilingualism** is a curse that lets round answers come from your run language plus one language you choose from a mandatory picker, while accepting guesses from just those dictionaries. Taking a second stack turns it into **Trilingualism** and adds one more chosen partner. Non-English partners draw secrets from their 1,000 most common answers; the English partner uses the full English answer list
- **Hexile** is a curse that gives every new puzzle a 50% chance to be six letters instead of five; the roll is made separately for each gauntlet word. Six-letter puzzles use dedicated six-letter answer and accepted-guess dictionaries for every language, including chosen Bilingualism/Trilingualism partners, and keep the normal five-letter behavior when the roll fails
- The title screen has a **6-MODE** toggle that stays hidden until the player has taken the Hexile curse at least once; the unlock persists across runs. When it is on, every new run starts with six-letter puzzles and skips the Hexile coin flip; the setting persists between sessions
- Removing one stack from **Trilingualism** drops the most recently added partner; the curse disappears only when its last stack is removed
- Hover or focus a curse in the HUD to read its rules
- Floor 15 is the Miniboss: see the intro, draft 1 curse, then beat two words. It deals **+5 base damage**, and beating it grants **+1 item slot**, a full heal, and a choice between a random rare food and a random rare item
- Floor 22 is the final shop. Floor 23 shows the Floor Boss card, then opens the three final curse drafts, then the fight starts. It deals **+10 base damage**. Bosses ignore the **Second Wind** curse, and each boss word starts with the normal free guess
- **The Peddler's Table** is where you pick one of the Red Amulet, Silver Key or Nonsensical Map. The Mysterious Room on floor 34 remembers only those event picks: each chosen item adds one to its cross-run counter, and the room shows the three counters before you **Claim victory**
- **Second Wind** is a retired curse: after you solve a word, a second word appears with one free guess. It no longer appears in new curse drafts
- Each word in a **Second Wind** or boss gauntlet counts as its own solve for solve-triggered items, solve gold and run stats
- The Toll is only offered through level 24; The Tax and The Chained are only offered through level 20, and The Tax is also excluded from the final boss drafts
- Base encounter damage is **3 + 1.3 per curse stack, rounded down**, plus **+1 for every 60 gold spent this run**; **starting curses count as normal curse stacks, then subtract 1 per starting stack on the same layer, before multipliers**, while Heavy Hand multiplies the base by **1.5 per stack**. After the fifth guess in each puzzle, each later wrong guess increases the damage multiplier (**×2, ×3, ×4...**), counting autoguesses; the warning appears as soon as the safe guess limit is reached, and the multiplier resets on Second Wind and each boss puzzle. Every paid wrong guess adds **+1 per occupied item slot above 5**
- A round is solved automatically on its **20th guess**, including autoguesses; the 20th guess cannot deal damage
- Autoguesses fit the row: a short word leaves a blank cell at the front, a long word is cut (the last letter, or the first if that makes a real word). Blanks and cut letters reveal nothing
- The first/second/third/fourth/fifth position curses hide their tile **50% of the time**. Letter-blind curses (**Take the L**, **A-Aron**, **TS Curse**, **IP Theft**, **Hard R**, **Without the D**, **E Curse**) hide each matching tile **80% of the time**
- **Silver tiles** mean the letter is in the word, but they do not confirm whether it belongs in that position
- The blacklist is disabled and hidden until **The List** curse is taken; The List is a single curse, never stacks, and arrives stocked with the first guess from every earlier round
- The clock is disabled until **The Clock** curse is taken; the first stack gives 5:00 and each further stack shrinks it by 40%. If the clock reaches zero, the run ends immediately
- The Clockmaker event only appears once The Clock exists
- **Phone a Friend** delivers a one-, two-, or three-word catchphrase, quietly adds 5 seconds, and spams his words across the screen; the **Pizza Pzazz** set shows a pizza/sparkle callout instead of the word spam. He can call one of the **gyatt** or **ratio** singles instead of a phrase
- **Time Freeze** gives a free, unobscured guess that does not count towards solve-count items (Hat Trick, Bloom, Growth Spurt, etc.); the clock stays frozen until your next own guess, and autoguesses or friend guesses do not end it; Time Freeze and Immunity lock until your next guess
- Within-X solve items count **player guesses only**; solve gold is a random 4-8, independent of guess count and auto-guesses
- Curse Collector, Curse Bulwark and Reliquary trigger on gaining a curse ("Whenever you gain a curse: Gain …"). Curse Collector grants +6 max HP and heals 6
- Ascension A1-A20 add extra curse drafts **before floor 1**: A1 drafts one, A2 drafts two, and A20 drafts twenty. These count as starting curses for damage
- Reach **floor 8** in a completed run (defeat or victory) to bank **+7 gold** for the next run. The run-over screen shows the pop-up; abandoning a run forfeits it
- **Simple Words** hides 600+ rare, irregular and loanword answers from both normal and boss answer pools; every word is still accepted as a guess. It stays hidden until your first death before level 8, then appears as a title-screen toggle (default off) and as a post-loss offer. The offer only appears on deaths before level 8, at most once every 20 runs. Your very first run starts with it quietly on and switches it off after you beat the Miniboss. **The Curseblade and Purgamist cannot start a run with Simple Words on**; their answer pools ignore the exception list if an older save already has it enabled
- Shops with rerolls that start at 1g and double in price: three items, two foods and one wildcard; the wildcard is always food or a spell, never an item, and one random offer is always 50% off. When your item slots are full, one item offer is replaced by food. **Shop Upgrade** permanently adds two more wildcards: one item/food/spell and one item/food
- Every spell offered in a shop has a 4g base price; the half-price sale can land on it
- Four item slots by default. Only equipped items are active, and each shop puts a compact ranked loadout of item emoji and names in the left item panel
- **Loose Tongue**, a 12g uncommon item that lets you guess five-letter nonsense for free-form probes
- Spells stack by type and are capped at six held at once; they come from food, item triggers and the shop wildcard slot. At six, new spells are refused with a notification and shop spell offers are grayed out
- **Restore** clears the blacklist, refills armor, and ignores vision curses - including position curses - for the rest of the round; **Contrapuntal** gains 1 item slot and turns into a random rare item if you cast all six spell types
- Happenings with visible odds and persistent consequences
- **Purge the Letter** offers two random letters: the first has a 100% chance to purge and the second has an 80% chance; you may also leave
- Short item, spell and offer text with hover tooltips for keywords like autocast, autoguess, player guess, free guess, reveal, learn, rule out, purged, incoming damage, hit, armor, blacklist, rare item and timeout
- Revealed letters stay marked on the keyboard and in a Revealed panel for the puzzle; permanent food/item reveals are listed separately as collected letters; random reveals lean toward letters that are not in the answer; letter-reveal foods are permanent for the run
- Vision-hidden letters show the hatched hidden key only when the letter has no other visible status; visible results, reveals and rule-outs take priority over that layer
- Every finished encounter pays gold; solves offer coins, usually a spell, and only rarely an item or a meal
- Opening shields such as **Head Start** (7s, rare) make guesses in their window **Immune to damage** and show a floating timer banner with the remaining seconds; the first guess still spends the round's free guess
- Rarity uses cumulative floors: 40% pulls from rare, uncommon or common, 45% pulls from uncommon or common, and 15% pulls from common only. If a tier is empty, it falls back to the entire pool
- Rare items you currently own will not appear again in shops or rewards. They are ordinary item finds, no longer boss-only rewards
- Defeat reveals the answer you missed (all of them, on bosses)
- 104 items (88 shop items + 12 rare items + 4 character-only items), 6 spells, 81 foods, 34 random happenings and 105 story events
- New foods include **U-nagi**, **Donut Holes**, **One Bo Hue**, **Die Coke**, the **Overhealer** pair, and tradeoff meals that move HP, armor and slots around
- Every run starts with an Omen spell
- **Hat Trick** is a common item: solve in 3 player guesses for 5 gold, then 6, 7, and so on (+1 per trigger); its card shows the live payout
- **Mimic Mouth** pays 5 gold and autocasts a free random spell on the first wrong guess with 5 revealed letters each round
- **Field Kit** Rules Out exactly 4 letters guaranteed not in the word; **Doggy Bag** Rules Out 2 and queues another for the next 2 rounds after every food
- Letter foods cover A, B, C, D, E, F, G, H, I, J, K, L, O, P, Q, T, U, W, X, and Y+N; every letter food is rare, unique, and stops appearing once all its letters are permanently revealed. A-Steak and B-Fsteak reveal whether their letter is in the answer
- New solve rewards (3 player guesses or fewer): **Brace** (6g, +1 max armor), **Bloom** (+5 max HP, +1 per trigger)
- **Four-Leaf Clover** has a 20% chance of a random spell when you eat or cast
- **Nest Egg** pays 3 gold whenever a shop opens
- **Frozen Durian** grants +1 Time Freeze every 3 foods eaten or solves
- **Muffin Tin** is a 3g uncommon food: each food you eat after it, until you leave the shop, gives +1 max armor; the armor is permanent
- **Chilaquiles** is a 2g food that doubles the next two sales
- **Spell Pepper** is a 3g food that doubles your next spell
- Every shop node offers a choice: visit the shop, or rest at the inn to gain +6 max HP, heal to full HP, and move on; 30% of the time the shop stays open afterward
- **Hearty Stew** is a 4g food that grants 1-2 casts of Heal; **Hagelslag** gives +3 max HP and heals 20% of missing HP
- **Bulwark** is an 8g item: every 11 damage blocked by armor, autocast a free random spell
- **Ricochet** is a 7g item: every 10 armor lost, autoguess a random word
- **Scattershot** is a 10g uncommon item that autocasts a free random spell once per round after a guess sharing no letters with the previous guess
- **Yellow1** is an 11g uncommon item that autoguesses once per round on your player guess with exactly one yellow and no green; **Green1** is an 11g uncommon item that does the same for exactly one green and no yellow. Neither counts ally or auto-guesses
- **Second Hand** and **Counterclockwise** (formerly Engine) are 8g items that cross-cast spells on cast at 80%
- **Last Cast** only reacts to spells you cast manually; autocast spells never trigger it
- **Genie Summon** is an 8g uncommon item: after 3 total guesses each round, autocast a free random spell
- **Combustion Engine** is a 10g rare item with a 3x appearance weight: after you autocast a spell, it has a 25% chance to autocast a free random spell. It does not retrigger itself, and autocast chains cap at 10 spells per step
- **Encore** now costs 7g and fits its autoguess to the row
- **Panacea Pouch** (formerly Spellhoarder) is a 9g item: every 3rd spell cast casts Heal
- **Omen** ignores letters whose only revealing tile was hidden by a position curse, so it can still find them
- **Heal** raises max HP by 1, then heals half of the new max HP
- **Vowel Tithe** is an 8g item: each spell cast has a 25% chance to cast Omen
- **Wild Magic** is a 9g item: each spell cast has a 25% chance to cast a random spell and a 25% chance to autoguess a random word
- **Acquired Taste** is a 7g uncommon item: each different food you eat this run gives +4 max HP
- Item triggers show a compact proc pop-up with the actual result (for example **Yellow1** calling an autoguess or **Grey Market** paying gold); item procs queue 2 seconds apart and stay up 3 seconds longer; once-per-round items show **SPENT** after they fire
- The revealed-letter panel persists between screens; in shops it is labelled **REVEALED**
- On desktop the item list sits under the battle rail on the left; on mobile it stays at the bottom of the sidebar. Shops use a compact ranked loadout with empty-slot rows, and with four or more items the compact rows stay visible while each item's description moves into a hover/focus tooltip
- With four or more spells, the spell list switches to compact rows and each description moves into a hover/focus tooltip
- On mobile the round timer floats in a small, slightly translucent fixed box once the original timer card scrolls out of view, and the spell list moves into a left-edge **SPELLS** tab that opens over the board
- **Grey Market** is a 7g item: every all-grey guess pays 2 gold, whether you made it or an ally did; an all-dark guess that pays nothing hides a letter
- **Photosynthesis** is a 10g item: on solve, +2 max HP and heal 20% max HP
- **Stopped Clock** is a 6g item: casting Time Freeze grants +5 max HP, once per round
- **Adrenaline** is a 10g item: dropping below 50% HP grants +3 max HP and +1 max armor, re-arming after healing above 50%
- **Guardian Angel** is an 8g item: after every 10 HP damage taken, autocast a free Immunity
- **Immunity** blocks the next hurting guess and any guess for 4 seconds after it
- **Mending Plate** is a rare item: +1 max armor per 8 HP healed
- **Heartstone** is a 15g rare item: autocast a free Heal at the start of every round
- **Necronomicon** is a rare item: use it during a fight for a free random gift, once per round. It grows stronger whenever you lose max HP from any effect: fed thresholds unlock at 0, 13, 39, 79, 129, 189 and 259 max HP lost. Whisper and Twin Whispers autoguess Mythos words such as RYLEH, CTHUL and DAGON; the autoguesses fit the row (short pads, long cuts). If you stay silent for 66 seconds in a fight, the book sometimes whispers a clue and takes 13% of your max HP.
- **Growth Spurt** gives +3 max HP when you solve in 4 player guesses or fewer
- **Growth Chart** is an 8g item: every 3 max HP gained grants +1 Time Freeze, at most once per max HP gain
- **Midas Touch** has a 30% chance to double every gold gain
- **Oracle Skull** is a 12g uncommon item: every heal autocasts a free Omen
- **Loyalty Card** is a 12g uncommon item: +1 item slot after every 10 shop purchases
- **Placebo** is a 4g item that heals exactly 1 HP on each player guess
- **Pen Club** pays a random 1-5 gold for guesses starting with PEN; **Gourmand** gains +1 max HP on eat or spell cast; **Understudy** is a 7g item that grants 1 Restore on your first autoguess each round
- **Old McDonald's** is a 4g unique food: EIEIO is guessed for free once, at the start of the next round (short words pad, long words cut)
- **Big Eggplant** is a 4g uncommon food that trades 3 max armor for an item slot; **Jumbo Hot Dog** is a 6g uncommon food that trades 10 max HP for an item slot
- **Shop Upgrade** is a 14g rare unique food: future shops gain two wildcard offers, one item/food/spell and one item/food
- Shops can show up to 2 copies of the same entry; every loadout item has its own sell button
- Solve gold is a random 4-8 per solve, independent of guess count
- **The Endless Table** fires every on-eat effect 7 times or pays 7 gold
- **Counter-Intelligence** is a 12g common-rarity unique item with an uncommon shop banner and a 3x appearance weight while a vision curse is active; it is no longer guaranteed in a shop and shows correct/misplaced counts
- **Encore** is unique and appears three times as often as an average common item; **Poppy Seeds** is a 6g common-rarity food that shows an uncommon shop banner
- **Without U** is a 7g common-rarity unique food that permanently purges U and shows an uncommon shop banner; **Purge the D** is also common-rarity with an uncommon shop banner
- **Reveal the D** is an 18g rare food; **Pay Respects to F** is an 8g common-rarity food with an uncommon banner that permanently purges F
- **A-Steak** is a 17g rare food that learns whether A is in the answer every round; **GG Gum** is a 12g rare food that does the same for G
- **Black Market Ledger** is an 8g item: every shop purchase or event arrival has a 50% chance to add a random spell
- **The Spellbroker** event trades your spells for permanent value: Omen or Phone a Friend becomes a random permanent letter, Heal becomes +10 max HP and a 10 HP heal, and Immunity or Restore becomes +5 armor
- **The Spell Tithe** event trades one random spell for either permanent knowledge of a specific letter or a permanent purge of a specific letter; the trades are locked when you have no spells
- **The Flesh Market** event sells half your max HP for 2 gold per point lost or all your max armor for 4 gold per point lost, and locks whichever body part you cannot spare
- **The Peddler's Table** event offers one of three future objects: **The Red Amulet**, **The Silver Key**, or **The Nonsensical Map**. They are not sold in shops, and the Red Amulet stirs when the Miniboss falls, whether equipped or not
- **The Unredaction** event offers two purged letters to restore or a curse draft instead; it only appears when at least two letters are purged
- **Fortune Cookie** is a 2g food with a hidden 5× appearance weight: it queues one autoguess for the next round
- **The Waffle** is a 6g rare food: +24s per round
- **Momentum** is a 10g uncommon item: every 8 player guesses grants +1 max armor
- **Ballast** is a 10g uncommon item: every autoguess grants +3 max HP
- **Ultra Instinct** is a 23g rare item: every autoguess grants +1 armor; **Muscle Memory** is a 14g uncommon item: every autoguess or overheal grants +2 max HP
- **Firebreak** and **Phoenix Ashes** are The Phoenix's character-only items. Firebreak reduces damage by 1 for each green or yellow letter in the current guess. Phoenix Ashes heals to full and pays 2 gold for each trigger whenever The Phoenix solves at exactly 1 HP
- **Curseblade** is The Curseblade's signature item: round start autoguesses a word whose own feedback leaves only one possible answer. It stops at the first unique clue worth 2 points or less (green = 2, yellow = 1), then relaxes through 3, 4, 5 and 6. If no unique clue exists, it rerolls the puzzle word and tries again, up to a bounded number of attempts; after that it stays still instead of giving a misleading clue. It also starts the damage multiplier 3 guesses earlier. The same scoring runs against the active answer pool, including six-letter and Bilingualism partner pools.
- **Long Fuse** is an uncommon character-only item: the damage multiplier starts 1 guess later
- **H&P** is an 11g uncommon item: any guess with H or P grants +1 max HP and heals 1
- **Zed Plate** is a 9g uncommon item: a player guess with Z grants +1 max armor
- **Gilded** is a 9g uncommon item: a player guess with G grants +1 gold
- **X Marks** is a 10g rare item: a player guess with X grants +1 gold and +1 max armor
- **Trailblazer** is a 7g item: round start reveals 2 letters, and the first player guess pays 1 gold for every 4 letters revealed
- **Onion**, **Beets** and **Chard**, **Empty Mouth**, **Empty Orb**, **Empty Phone**, **Detour**, **Dark Echo**, **Black Eye**, **Palindrome**, **Oasis 15**, **Shellshock**, **Echo Chamber**, **Panic Button**, and **Wild Magic** are the new autoguess/autocast items
- **Detour** is a 10g item that autoguesses once per round after a player guess sharing no letters with the previous guess
- **Black Eye** is an 8g item: a hit that deals HP damage has an 80% chance to autoguess a random word; **Thorn Crown** is a 14g item with an 80% chance to autocast a free random spell instead
- **Turtle Shell** is an 8g item that reduces every hit armor does not soak by 40%; **Pain au Chocolat** is a 14g rare unique food that halves only the first such hit
- **Second Skin** is a 9g uncommon item: the first time armor hits 0 each round, restore half your max armor
- **Moon Cake** is a 29g rare unique food: autocast a free Omen at the start of every round (a Gourmand's Potluck doubles it to two Omens)
- **Empty Orb** is a 7g item that autocasts a free Omen when a round starts with no spells; **Empty Phone** is the 9g Phone a Friend version that does the same
- **Enoki** is a 4g food: +3 max HP and one autoguess next round
- **Corn** is a 3g food: +2 max HP and learns whether C, O, R and N are in the word for the next two rounds
- **Iron Ration** is a 12g rare food: +2 max armor. **One Bo Hue** is a 4g uncommon food; **Plating** is uncommon and learns whether P, L, A, T and E are in the word for the next two rounds; **Taco Pizza Party** is rare
- **Gravy** is a 5g food: learns whether G, R, A, V and Y are in the word for the next two rounds, with a 5% chance to remove a random curse
- **Golden Carrot** is a 14g rare food: vision curse trigger chances drop from 50% to 30% and from 80% to 60%. No slot
- **Clean Slate** gives +1 max HP or +1 max armor when its condition triggers, once per round
- **Double Dip** is Kase's new name; it keeps the +1 max armor and queued-answer autoguess (fitted to the row)
- **The Naked Curse** is a level-20+ curse that removes all max armor; curse drafts offer two choices
- Blacklisted words are never chosen as round targets; if a late run runs out of legal targets, the List releases one
- The run-over screen and run history record the items you had equipped, and the stats page shows them per run
- Random guesses pull from a 214-word pool chosen for non-native speakers, including **patsy**, **wharf**, **rajah**, **guppy**, **glyph**, **lymph**, **gaunt**, **jaunt**, **vaunt**, **lurid**, **torus**, **bough**, **caput**, **etude**, and **butte**; **Dark Echo** avoids letters from your first guess
- Every spell cast plays an animated pop-up, including item autocasts; spell pop-ups appear 2 seconds apart, and every pop-up stays visible for 5 seconds
- **Cyrniki** is a 3g food: heal 50% of missing HP, then 50% a spell / 50% a shop reroll
- **Babification** removes a random curse, but you must choose between resetting item slots or max armor to their starting values
- **Short Fuse** is a curse that stacks up to 4 times: each stack starts the damage multiplier 1 guess earlier
- **Wasting** is a curse that multiplies current max HP by 0.4 per stack
- **Triggerless** is a common level-20+ curse: item and food autoguesses and autocasts fail 50% of the time
- **Regurgitation** is an uncommon level-20+ curse: food reveals fail 50% of the time
- **The Tax** reduces encounter gold by 40% and is unique; **The Sleeper** adds +2 damage per revealed letter in your first player guess, per stack; **The Curse Broker** charges 12g for a rare item or 15g to remove a random curse; **The Confessional** sells 45/75/100% random curse removal for 5/10/15g
- **The Detour** offers a slot, or a trip to the Time Bakery for +8 max HP and a Time Freeze; **The Crossroads** offers a shop or a Heal plus Time Freeze; **The Trade** trades gold for a slot, a slot for gold, or two Heal spells
- **The Hollow Pocket** offers -1 item slot, or a 50% chance at a specific random curse
- **The Forbidden Feast** offers a specific random rare food, with a 50% chance of also gaining a specific random curse; you can walk away instead
- The Soldier and Orc idle in their walk loops; free guesses and the winning guess play the Soldier's attack, other guesses alternate Orc → Soldier, a fatal guess is always the Orc, and the Orc collapses from the winning blow and stays down until the next round starts
- Defeat drops the Soldier into their death animation on the run-over screen
- The pause menu includes a color-coded **CHRONICLE** of gameplay actions: guesses, rounds, damage, spells, item triggers, gold, food, shop purchases and curses
- Purge is an event (The Redaction) and foods (Poppy Seeds, rare Inkcap, Purge the D, Pay Respects to F); its rest option triggers an eat and a 10% random curse removal
- One exact-state autosave slot. Defeat clears it. Victory clears it and updates meta stats.
- A **STATS** page tracks run history (last 50 runs), win rate, best level, average solve time, most-bought items and favorite curses, play time, gold and damage totals
- The top bar shows gold and area; a persistent slanted floor trail at the top of the battle rail shows the current floor, one cleared floor below it, and the next three floors above, in every phase. Hover or focus a node to see its type
- Clock-gated items such as **Meal Timer** never appear in shops or rewards until **The Clock** curse exists
- Compact battle rail on the left: a persistent slanted floor trail, round timer with a hover tooltip for the time limit, an incoming-damage chip with separate hovers for the rule and the named damage modifiers (base, curses, curses such as The Sleeper, gold spent, extra slots, multiplier), a hoverable armor bar explaining how armor soaks hits, a side-view mini arena with your character facing the act's monster (or boss), player HP and armor
- Shop floors replace the battle rail with a larger **SHOP** card showing the current gold and the character-vs-monster strip; curse floors use the same treatment with **CURSE** and the floor number. The offers or curse draft stay in the center
- Damage numbers slam into the centre of the screen as `N damage`, with a block message when armor or immunity eats the hit; the first hit of a run opens a one-time damage tutorial with a persistent **Don't remind me** option
- A dotted divider with `!` marks and crossed swords sits where damage starts multiplying (the 6th guess, or earlier with Short Fuse); hover or focus it to see the ×2, ×3, ×4 progression
- Free guesses show a **FREE GUESS!** pop-up naming the source, such as **First player guess** or **Time Freeze**
- Spells and the blacklist sit on the right; the item list sits under the battle rail on desktop and at the bottom of the right column on mobile
- Pause (Space or Esc), independent music/SFX mutes, synthesized SFX, keyboard and on-screen keyboard, colorblind symbols, reduced-motion-friendly CSS
- Non-English keyboard layouts fall back to physical QWERTY key positions and show a one-time notice
- Soundtrack opens every run on Dark Synthwave and rerolls to a random regular track every 7 levels (repeats allowed). Click the **MUSIC** control to cycle manually. More Power is reserved for bosses and is not in the carousel. Music sits below the SFX mix.

Not in this version: daily seeds, Ascension above A20, dordle grids, Antiwordle, liar clues, Green Warden. The state and seed plumbing is already there for those.

---

## Music

Music defaults to **Dark Synthwave**. Click the **MUSIC** control on the title screen or top bar to cycle through the twelve regular tracks; the mute button is separate. **More Power** is locked to bosses and is not available in the carousel.

**Liborio Conti** — free to use, no attribution required, via [no-copyright-music.com](https://www.no-copyright-music.com/):

- More Power
- Chip Tunes (Chiptune)
- Dark Score
- Dangerous

**Sub_Clair** — via [Pixabay](https://pixabay.com/users/sub_clair-55456531/) under the Pixabay Content License:

- Dark
- Dark Synthwave
- Trap Instrumental
- Rap Trap Instrumental

**SlimeyFox** — via [Pixabay](https://pixabay.com/users/slimeyfox-6041778/) under the Pixabay Content License:

- HyperMafia Golden Gun

**alex-morgan** — via [Pixabay](https://pixabay.com/users/alex-morgan-54692529/) under the Pixabay Content License:

- Dark Electronic

**APALONBeats** — via [Pixabay](https://pixabay.com/users/apalonbeats-54803662/) under the Pixabay Content License:

- Dark Trap

**JonasBlakewood** — via [Pixabay](https://pixabay.com/users/jonasblakewood-48502311/) under the Pixabay Content License:

- Trap - Trap Beat

**DELOSound** — via [Pixabay](https://pixabay.com/users/delosound-46524562/) under the Pixabay Content License:

- Synthwave Retro 80s

## Characters

- **The Soldier** is the default: 18 HP, 7 armor, 12 gold, the **Evil Parrot**, and no starting curses.
- **The Curseblade** unlocks when The Soldier reaches the first curse screen. They start with the **Curseblade**, **The Clock** curse, **S and D already purged**, 5 HP, 4 armor and 0 gold.
- **The Pathfinder** unlocks after making **5 player guesses in under a minute**. They start with **Head Start**, **Long Fuse**, **The List** curse, 21 HP, 3 armor and 9 gold.
- **The Purgamist** unlocks after purging **6 letters** across any runs. They start with the **Purgamanual** glossary and a **Soapstone**, the **Without the D** curse, 29 HP, 2 armor and 17 gold. The Soapstone purges a random letter whenever you rest at an inn, or you can use it twice to purge letters of your choice. They no longer start with free purges.
- **The Acolyte** unlocks after buying the **Necronomicon** once from a shop. They start with the **Necronomicon**, **The Sleeper** curse, 31 HP, 4 armor and 16 gold.
- **The Gourmand** unlocks after eating 3 **Double Cheeseburgers** across any runs. They start with **Potluck**, the **Evil Parrot**, **Porcupine's Dilemma** curse, **Shop Upgrade** already eaten, 25 HP, 2 armor and 6 gold.
- **Evil Parrot** is a 16g item that cannot be bought and sells for 8. It gives continuous hints during a fight; the first hint each round is free, then it steals 1g, 2g, 3g... The suggestion will not be the answer word unless it is the only one left. Bribe it for an immediate hint with a cracker costing 🪙.
- **Purgamanual** is a free one-slot glossary tool carried by The Purgamist. While equipped, open it any time to count how many answers avoid a set of ruled-out letters and see two sample words.
- **The Farmer** unlocks after winning any run. They start with the **Onion**, **Beets** and **Chard** charms, **Early Bird**, the **Clumsy** curse, 17 HP, 3 armor and 2 gold. Each charm autoguesses its word at round start (short pads, long cuts), starts at 3g sell value, and gains 1g per shop visit.
- **The Empty Armor** unlocks after winning a run on **Ascension 1**. It starts with **Bulwark**, the **Slow Mending** curse, 1 HP, 13 armor, one extra item slot and 6 gold.
- **The Werewolf** unlocks after winning runs with **2 different characters**. It starts with **Dark Echo**, **Doggy Bag**, the **Weak Plate** and **Tight Slots** curses, 69 HP, no armor and 6 gold.
- **The Phoenix** unlocks after dying on the final floor. They start with **Firebreak**, **Phoenix Ashes**, the **Heavy Hand** curse, 12 HP, no armor and 10 gold.
- **The Tracer** is unlocked by default for now. She starts with **The Journal**, the **Sparse Shelves** curse, 14 HP, 3 armor and 10 gold. The Journal shows a previous runner's attempt at the current answer; the opening words are legible, while later rows show only their green/yellow tiles. Its pages stay fixed until the answer changes.
- **The Bilinguist** is unlocked by default. They start with the **Bilingualism** curse, 50 HP, 5 armor and only 2 gold, and must pick a partner language before the first floor.
- Once any character is unlocked, the title screen shows all twelve selectable character cards in a 6-column desktop grid (locked cards list their unlock hint). Unlocks persist across runs and a large popup announces each new character.

## Story

Each of the original ten characters has a five-part personal quest, one chapter per Ascension level. Chapters are guaranteed story events, and they are tracked per character across runs. The title screen shows how many chapters you have seen for the selected character. The Tracer currently has a floor-0 intro only.

Every run has one guaranteed encounter after floor 11: a universal **mid-quest vignette** featuring one of the other characters, or a deeper **pair scene** when your character is one of the two. Encounters are repeatable, unseen ones are weighted heavily, and the last encounter is avoided. The stats page tracks discovered vignettes and pair scenes. All story events show character sprites and hide numeric odds. The full event catalog, narration, and bonus list live in [`docs/story-quests.md`](docs/story-quests.md).

Each character gets a short narration-only intro on floor 0. The intro appears once per browser session, including on the account’s first run. Reaching the Mysterious Room after a character’s fifth chapter adds a character-specific epilogue line, and bringing that character’s associated lore item changes the line again.

## Sprites

The Soldier and Orc sprites are from **Tiny RPG Character Asset Pack 01** by [Zerie](https://zerie.itch.io/tiny-rpg-character-asset-pack), used under the pack's free asset license. The Pathfinder (Maze Runner) uses the **Sci-Fi Hero** pack by [Printer Not Found](https://printer-not-found.itch.io/sci-fi-hero) (CC0). The Acolyte is from [CreativeKind's Necromancer (Free)](https://creativekind.itch.io/necromancer-free), and the Farmer is from [Kettoman's free farmer base pack](https://kettoman.itch.io/free-pixel-character-base-pack-32x32-top-down-farmer-animations). The Purgamist uses the **Kitsune** sprite and the Gourmand uses the **Karasu** (Tengu) sprite from **Free Yokai Pixel Sprite Sheets** by [Free Game Assets / CraftPix](https://free-game-assets.itch.io/free-yokai-pixel-sprite-sheets), used under the pack's free asset license. The Empty Armor uses the silver knight from [Fantasy Knight](https://aamatniekss.itch.io/fantasy-knight-free-pixelart-animated-character) by aamatniekss, The Phoenix uses the [Evil Wizard](https://luizmelo.itch.io/evil-wizard) pack by LuizMelo (CC0), and The Curseblade uses the [FemaleKnight](https://retsuto.itch.io/femaleknight) pack by Retsuto under its free asset license. The Werewolf uses the dark blue non-default variant from [Free Werewolf Sprite Sheets](https://free-game-assets.itch.io/free-werewolf-sprite-sheets-pixel-art) by Free Game Assets / CraftPix under its free asset license. The Tracer uses the Bridge Heroine and The Bilinguist currently uses the Terrible Knight from the **Legacy Collection** by [ansimuz](https://ansimuz.itch.io/gothicvania-patreon-collection), used under the pack's free asset license. The character assets are included only as part of this game and may not be extracted or redistributed as standalone assets.

---

## Run rules

| Thing | Value |
|---|---|
| Starting HP | 15 for The Soldier; preset characters override this |
| Starting armor | 7 points for The Soldier; preset characters override this |
| Starting item slots | 4 (only equipped items count; rare items use one item slot each) |
| Free guesses per round | 1; timed immunity blocks damage in its window, but the first guess still spends the free guess |
| Starting gold | 12 |
| Starting spells | Omen |
| Blacklist | disabled until The List curse; unlimited once active |
| Normal timer | none until The Clock curse |
| Clock curse | first stack 5:00, each later stack -40%, floor 0:30 |
| Miniboss | floor 15, 2 words, 1 curse draft, +5 base damage |
| Floor Boss | boss card on floor 23, final curse drafts and fight on floor 23; floor 22 is the last shop; shared clock if active |
| Base damage | `3 + floor(1.3 × curse stacks) − starting curse stacks`, then Heavy Hand and other multipliers |
| Paid guess damage | curse-scaled base; after the fifth guess in each puzzle each later wrong guess increases the multiplier (`×2, ×3, ×4...`), counting autoguesses |
| Boss damage | Miniboss +5 base, Floor Boss +10 base, plus curses |
| Timeout | ends the run immediately; armor, immunity and boss mechanics cannot prevent it |
| Armor | a pool that soaks damage point-for-point before HP; refills each round |
| Solve gold | random `4-8`, plus `solveGoldBonus` (Midas Touch can double any gain) |
| Timeout gold | none; running out of time ends the run |
| Solve reward | a flat 5 gold plus a spell (65%) or food (35%); an item is an 8% find |
| Rare item source | rare-tier shop/reward finds and the Curse Broker; owned rare items never appear again |
| Shop reroll | starts at 1 gold, doubles after each use |

### Ascension

Ascension adds extra curse drafts **before floor 1**. It does not change stats. All of those curses count as starting curses: they add normal curse damage, but each starting stack subtracts **1** on the same layer, before multipliers.

| Level | Modifier |
|---|---|
| A1 | Draft 1 extra curse before the run starts |
| A2 | Draft 2 extra curses before the run starts |
| A3-A20 | Draft 3-20 extra curses before the run starts |

Beating a run unlocks the next Ascension, up to A20.

The answer pool excludes the blacklist, already-used answers and purged letters. If purging would leave no legal answer, the game restores a random purged letter and explains why.

---

## Development

```bash
npm install
npm run dev        # Vite dev server
npm test           # core + headless UI tests
npm run build      # typecheck + production build
npm run preview    # preview the production build
```

The site deploys automatically from `main` through `.github/workflows/pages.yml`. The itch.io demo is published by `.github/workflows/itch.yml`.

---

## itch.io

Pushes to `main` build the game and upload it to itch.io with [butler](https://itch.io/docs/butler/) on the `html5` channel. GitHub Pages keeps its own workflow. The configured project is [mikelyaps.itch.io/blacklist](https://mikelyaps.itch.io/blacklist).

Vite's `base` is `./`, so script and stylesheet URLs are relative to the page. The same build loads on GitHub Pages (`/blacklist/`) and inside an itch.io iframe at whatever path itch serves.

The build includes a minimal web app manifest with `"display": "standalone"` but no orientation hint. On itch.io and GitHub Pages the game does not request fullscreen or lock the screen orientation, so it runs inline inside the itch.io embed. The embed's own fullscreen and orientation behavior is not controlled by butler or this repo: set **Mobile friendly** and the embed fullscreen options in the itch.io project dashboard (Edit game → Embed options).

The workflow reads the target from repository variables `vars.ITCH_USER` and `vars.ITCH_GAME` and the API key from the `BUTLER_API_KEY` secret. It zips the files inside `dist/` (so `index.html` is the archive root, not `dist/index.html`) and pushes that zip to `ITCH_USER/ITCH_GAME:html5`.

The job skips the upload and stays green until these are set under repository **Settings → Secrets and variables → Actions**:

| Name | Where | Value |
|---|---|---|
| `BUTLER_API_KEY` | Secret | Key from `butler login`, or an itch.io API key whose source is `wharf` |
| `ITCH_USER` | Variable | itch.io username (`mikelyaps`) |
| `ITCH_GAME` | Variable | Project slug (`blacklist`) |

Create the key with `butler login` ([login docs](https://itch.io/docs/butler/login.html)). On Linux the key is written to `~/.config/itch/butler_creds`. Paste that value into the `BUTLER_API_KEY` secret and do not commit it. The project kind is HTML, which is what the `html5` channel plays.

## Wavedash

Desktop embeds that are shorter or narrower than 1280×800 keep the desktop layout and scale it to the frame, so the title screen, encounters, and combat stay inside the Wavedash player without page scrolling. Windows at least 1280×800, and viewports 860px wide or narrower, keep the previous layout. Phones and tablets still use the mobile layout.

Desktop play on Wavedash also tries to enter fullscreen on the player's first **NEW RUN** or **CONTINUE** click. The request runs inside that click so the browser treats it as a user gesture. It uses `Wavedash.requestFullscreen(true)` when the injected SDK exposes it, and otherwise `document.documentElement.requestFullscreen()`. Failures are ignored so a blocked fullscreen prompt never stops the run. Wavedash owns the fullscreen element, so a native Fullscreen API call from inside the game iframe cannot enlarge the host player; if the SDK method is missing or the host declines the request, the scaled embed layout is what keeps the game usable.

This path is limited to Wavedash (`window.Wavedash` / `window.WavedashJS`, or a `wavedash.com` / `wavedashcdn.com` host) and a desktop pointer. Touch devices, itch.io, and GitHub Pages keep the previous inline behavior. Fullscreen is requested at most once per session, so leaving fullscreen with Esc does not force the player back in on later clicks. Wavedash already shows its own fullscreen controls, so the game does not add a second toggle.

On Wavedash, Esc leaves fullscreen before the game receives the key. After that exit the client re-renders from the current run state so the HUD, pause overlay, and typing stay usable. **Space** and the **PAUSE** button still pause.

Verify on an uploaded Wavedash build (`wavedash dev` does not embed the game in a Wavedash page, so SDK fullscreen resolves false there):

1. Open the game on desktop in the Wavedash player. The title screen, encounters, and combat should fit the embed without page scrolling.
2. Click **NEW RUN** or **CONTINUE**. Fullscreen is best-effort: Wavedash owns the player chrome, so the host may keep the game in the embed. The scaled layout is what keeps the run usable either way.
3. If the player does enter fullscreen, press Esc. Fullscreen should end and the run should still accept typing, pause, and menus.
4. Click around the run. Use Wavedash's own fullscreen control if you want the larger player.
5. Repeat on a phone or tablet: the first tap should not force fullscreen.
6. Open the same build on itch.io or GitHub Pages and confirm **NEW RUN** does not request fullscreen.

## Analytics

Production builds send anonymous [PostHog](https://posthog.com/) events from `src/ui/analytics.ts`. `npm test` and `npm run dev` do not send anything. Do Not Track (`1` or `yes`) opts the browser out. The client does not call `identify`, does not record sessions, and does not autocapture clicks or typed words.

Every event carries super properties `site` and `platform`:

- `itch` when the page host is `*.itch.zone` or `*.itch.io`, or the referrer or parent frame is itch.io
- `github-pages` when the page host is `*.github.io`
- `local` for a localhost preview of the production build
- `other` for any other host

| Event | When | Properties |
|---|---|---|
| `game_loaded` | The shell has rendered | `has_save`, `prior_runs` |
| `run_started` | A new run begins | `run_number`, `run_id`, `character`, `ascension` |
| `run_ended` | The run is won or lost | `result` (`won` or `lost`), `ended_by` (`cleared`, `timeout`, or `hp`), `level`, `gauntlet_floors` (24), `duration_ms`, `run_number`, `run_id`, `character`, `ascension` |
| `run_resumed` | A saved run continues | `run_number`, `run_id`, `level`, `character`, `ascension` |
| `run_abandoned` | Abandon, or replace an active run | `reason` (`abandon` or `replaced`), `level`, `run_number`, `run_id`, `character`, `ascension` |
| `boss_reached` | The miniboss or floor boss starts | `boss`, `level`, `run_number`, `run_id`, `character`, `ascension` |
| `event_choice` | A happening resolves | `happening`, `option`, `success`, `level`, `run_number`, `run_id` |

`run_number` is how many runs this browser has started, the same counter as the stats page. A continued save sends `run_resumed` and keeps that number. `duration_ms` is the run's recorded play time. Floors 1-22 are the base run; floor 23 is the Floor Boss card, the final curse drafts, and the fight; the Mysterious Room is level 24, so a win reports `level` 24.

Finish rate is `run_ended` over `run_started`. A second run is `run_started` with `run_number` of 2 or more. Players who come back on a later day show up in a retention insight on `game_loaded`. Itch and GitHub Pages are separate origins, so break those charts down by `site`.

To drop IP addresses, enable **Discard client IP data** in the PostHog project privacy settings.

---

## Architecture

The core is a pure reducer:

```ts
step(state, command) → { state, events }
view(state) → RunView
```

- `src/core/` has no DOM, browser, content or framework imports.
- Time only arrives through `tick` commands.
- Randomness only comes from the seeded RNG stored in `RunState`.
- State is plain JSON. No `Date.now`, `Math.random`, `structuredClone`, `Set`/`Map` in serialized state.
- The UI replays events and renders absolute post-change views.
- Boss presentation masks are applied inside the core, so a client cannot accidentally reveal the truth.

```
src/
  core/        portable engine, types, RNG, scoring, host adapter
  content/     items, spells, curses, bosses, foods, happenings
  data/        generated word lists
  ui/          vanilla DOM client
  game.ts      core instance wired to content
```

### Reusing the core

The web client is one adapter around `CoreHost`:

```ts
import { createCore } from './core/engine';
import { CONTENT } from './content';

const core = createCore(CONTENT);
const result = core.newRun({ seed: 'daily-2026-01-01' });
const view = core.view(result.state);
```

For React, keep the same core and replace `src/ui/`. For Unity, run the compiled JS through a JS runtime, or port the reducer using `src/core/types.ts`, `src/content/` and the command/event contract as the specification. There are no rule rewrites required.

`src/core/host.ts` provides an injectable `SaveStore`; the web app uses `localStorage`, tests use `MemoryStore`.

The purity test in `tests/engine.test.ts` fails if any file under `src/core/` touches browser globals or ambient randomness.

---

## Word data

- Answer and allowed-guess lists: [cfreshman's Wordle lists](https://gist.github.com/cfreshman/a03ef2cba789d8cf00c08f767e0fad7b) (answers) and [allowed guesses](https://gist.github.com/cfreshman/cdcdf777450c5b5301e439061d29694c).
- Spanish beta answers come from the CREA-frequency-ranked list in [vermicida/palabros](https://github.com/vermicida/palabros), filtered to plain 5-letter words and screened for names, demonyms, loanwords and profanity. Accepted Spanish guesses come from [an-array-of-spanish-words](https://github.com/words/an-array-of-spanish-words) plus the open Spanish 5-letter list from [Wordle Global](https://github.com/Hugo0/wordle).
- The Spanish name/surname screening uses [olea/lemarios](https://github.com/olea/lemarios). Run `node scripts/build-spanish-words.mjs` to rebuild the Spanish pack.
- After rebuilding any locale, run `node scripts/add-common-locale-words.mjs` to restore common words that name/brand/loanword screens can accidentally hide (`bloem`, `klein`, `tempo`, `photo`, and similar).
- Six-letter packs for Hexile and 6-MODE use the 2018 50k frequency list from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, derived from OpenSubtitles (CC BY-SA 4.0). Subtitle frequencies over-represent proper names, so candidates are screened against the MIT [random-name list](https://github.com/dominictarr/random-name) and a language dictionary allowlist: Princeton WordNet 3.0 for English and the same broad dictionaries used for the five-letter packs for the other languages. Answers are the 2,304 most common six-letter dictionary words that survive screening, matching the five-letter answer-pool size. English accepted six-letter guesses are the union of the screened six-letter frequency slice and the screened six-letter words from the public-domain ENABLE (Enhanced North American Benchmark Lexicon) list by Alan Beale and M. Cooper. The other languages' accepted guesses are the union of the screened frequency slice and each language's screened broad dictionary: [an-array-of-spanish-words](https://github.com/words/an-array-of-spanish-words) (MIT) for Spanish, [fserb/pt-br](https://github.com/fserb/pt-br) lexico and conjugações (MIT) minus its negativas blocklist for Portuguese, [OpenTaal 2.20.23](https://github.com/OpenTaal/opentaal-wordlist) (BSD-3-Clause) for Dutch, [enz/german-wordlist](https://github.com/enz/german-wordlist) (CC0 1.0) minus its blacklist for German, the [Grammalecte/Dicollecte lexique v7.7](https://grammalecte.net/) (MPL-2.0) for French, and [napolux/paroleitaliane](https://github.com/napolux/paroleitaliane) (MIT) minus its badwords list for Italian. Run `node scripts/build-six-letter-words.mjs` to rebuild `answers6.json`, `valid6.json`, `hard6.json`, `nonnative6.json` and `simple-excluded6.json` for every language (the English build unions ENABLE into `valid6.json`, and the other builds union their broad dictionaries). To expand only the accepted guesses, run `node scripts/expand-six-letter-valid-en.mjs` for English or `node scripts/expand-six-letter-valid-locales.mjs` for the other languages. The derived six-letter ranking carries CC BY-SA 4.0 obligations; the game code license is unchanged.
- Portuguese beta answers are the 1,600 most common screened five-letter headwords from the MIT-licensed [fserb/pt-br](https://github.com/fserb/pt-br) lexicon (Copyright 2021 Fernando Serboncini; [MIT license](https://github.com/fserb/pt-br/blob/master/LICENSE)), ranked by its ICF frequency data. Accepted Portuguese guesses add five-letter conjugated verb forms from the same repository, then fold accents/cedillas and screen `listas/negativas`, names, demonyms, loanwords and profanity. Run `node scripts/build-portuguese-words.mjs` to rebuild the Portuguese pack.
- Dutch beta answers are the 1,600 most common screened five-letter forms from [OpenTaal's Dutch word list 2.20.23](https://github.com/OpenTaal/opentaal-wordlist) (© OpenTaal, https://opentaal.org; BSD-3-Clause), ranked with the 2018 `nl_50k` frequency list from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, derived from OpenSubtitles (CC BY-SA 4.0). Accepted Dutch guesses come from OpenTaal's approved lemmas plus unapproved inflections, minus the unapproved name list; IJ is treated as two letters and accents are folded. Run `node scripts/build-dutch-words.mjs` to rebuild the Dutch pack. The derived `src/data/nl` answer ranking carries CC BY-SA 4.0 obligations; the game code license is unchanged.
- German beta answers are frequency-ranked five-letter forms from [enz/german-wordlist](https://github.com/enz/german-wordlist) (CC0 1.0, used by Tanglet), screened with the upstream blacklist and an explicit name/brand/profanity list. Ranking uses the 2018 `de_50k` frequency list from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, derived from OpenSubtitles (CC BY-SA 4.0). ä/ö/ü fold to a/o/u as one letter and ß folds to ss as two letters before the five-letter check; forms are deduplicated after folding. Run `node scripts/build-german-words.mjs` to rebuild the German pack. The derived `src/data/de` answer ranking carries CC BY-SA 4.0 obligations; the game code license is unchanged.
- French beta answers are the 1,600 highest-indice screened five-letter forms from [Grammalecte / Dicollecte's Lexique des formes fléchies du français v7.7](https://www.grammalecte.net/dic/lexique-grammalecte-fr-v7.7.zip) (Olivier R. / Grammalecte; MPL-2.0, file-level copyleft). Answers are ranked with the lexique's own frequency indice and total occurrences; no Lexique 3.83, wordfreq, ODS, Le Mot or SUTOM list is used. œ/æ expand to oe/ae and accents fold before the five-letter check, then forms are deduplicated. Run `node scripts/build-french-words.mjs` to rebuild the French pack. The derived `src/data/fr` word files keep the MPL-2.0 attribution; the game code license is unchanged.
- Italian beta answers are the 1,600 most common screened five-letter forms from [napolux/paroleitaliane](https://github.com/napolux/paroleitaliane) (MIT, Copyright 2016 Francesco Napoletano), ranked with the 2018 `it_50k` frequency list from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, derived from OpenSubtitles (CC BY-SA 4.0). The 60k common list supplies answer candidates and the 280k inflected list supplies valid guesses; the upstream badwords list and a small explicit name/profanity screen are subtracted. Accents fold before the five-letter check and forms are deduplicated. No coniugazione_verbi.txt, parole_uniche.txt, Parole curated list, AnagramSolver, or GPL-3 Hunspell it_IT data is used. Run `node scripts/build-italian-words.mjs` to rebuild the Italian pack. The derived `src/data/it` answer ranking carries CC BY-SA 4.0 obligations; the game code license is unchanged.
- Profanity and slur filtering is applied when generating `src/data/answers.json` and `src/data/valid.json`.
- `src/data/hard.json` is generated by `scripts/build-hard.mjs` using a deterministic letter-frequency/duplicate-letter heuristic. It is a difficulty ranking, not a full solver.
- The Phone a Friend list is original joke vocabulary, not game data.

Run `node scripts/build-hard.mjs` after changing the answer list.

---

## License

The code is **source-available** under the [PolyForm Noncommercial License 1.0.0](LICENSE), not open source.

- Free for personal, educational, research, hobby, and other noncommercial use.
- **Commercial use requires a separate written license.** See [COMMERCIAL.md](COMMERCIAL.md).
- Music, audio, and word-data terms are listed separately in [NOTICE](NOTICE).
- Versions published before 17 November 2026 were released under MIT; those copies remain under MIT as recorded in the repository history.

Commercial terms are negotiable, including flat fees or revenue sharing. Open an issue with the subject **Commercial license** to start a conversation.
