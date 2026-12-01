# Story Quests — Event Catalog

Status: **implemented**

This document is the source of truth for the story-event system. Each event is implemented as a `HappeningDef` with a `story` block, so it reuses the existing event engine, save system, and UI.

## Event taxonomy

| Type | Count | Trigger | Sprite |
|---|---:|---|---|
| Floor 0 intro | 10 | Start of a run, once per browser session, skipped on the account's first run | Character |
| Personal quest | 50 | 5 per character; gated by Ascension and previous chapter | Character (+ optional memory figure) |
| Character meeting | 45 | One per unordered pair; at most one per run; unseen pairs preferred | Both characters |
| Mysterious Room line | 10 | Reaching floor 40 after that character's finale | Character + room items |

Total full events: **105** (10 intros + 50 personal + 45 meetings). The 10 room lines are UI narration, not separate happenings.

## ID conventions

- Intro: `intro-<character>`
- Personal: `story-<character>-a1` … `story-<character>-a5`
- Meeting: `meet-<character-a>-<character-b>` (alphabetical by internal id)
- Room line: keyed by character in the UI

Internal character ids:

| Display name | Internal id |
|---|---|
| The Soldier | `runner` |
| The Curseblade | `shotcaller` |
| The Pathfinder | `pathfinder` |
| The Purgamist | `purgamist` |
| The Acolyte | `necromancer` |
| The Gourmand | `gourmand` |
| The Farmer | `farmer` |
| The Empty Armor | `empty-armor` |
| The Werewolf | `werewolf` |
| The Phoenix | `phoenix` |

## Arc notes

The tower is the **Blacklist**, a filing system for what the world agreed to forget. The **First Entry** is the name of the First Listwalker, erased to seal the tower. Every character is a different kind of edit: witness, redaction, relocation, deletion, annotation, consumption, cultivation, replacement, transformation, burning. The story never confirms whether they are separate people or revisions of the same entry.

| Character | Search | The edit | Ambiguity |
|---|---|---|---|
| Soldier | The comrade behind the empty tag | Witness | The comrade may be the Soldier’s own erased name. |
| Curseblade | The master and the second name on the editor’s blade | Redaction | The **Omega Curse** is unwriting her name letter by letter; she may be becoming the next editor. |
| Pathfinder | The original route that does not loop | Relocation | The route may be the tower’s memory, not a real path. |
| Purgamist | A lover who may or may not have ever existed | Deletion | The lover may be real, a redaction, the Founder, or a story the Purgamist wrote to survive. The missing letter is **D**. |
| Acolyte | The Founder’s name inside the Necronomicon | Annotation | The book gives a different person each night; it may be the Acolyte. |
| Gourmand | The first taste of a meal they cannot remember | Consumption | The dish may be from their childhood, a stranger’s memory, or the tower’s invention. |
| Farmer | The field and home that were erased | Cultivation | The home may have been real, a story, or a place invented to keep working. |
| Empty Armor | The person who used to be inside the plate | Replacement | The armor may always have been empty, or the wearer may have been erased. |
| Werewolf | The self before the transformation | Transformation | The wolf may be the original self; the human may be the invention. |
| Phoenix | The life before the last burning | Burning | Each Phoenix may be a copy; the original may be gone. |

The Acolyte is the display rename for the internal `necromancer` id. The id stays for save compatibility.

## Bonus legend

Bonuses are stronger than the first story draft. All are in-run unless marked permanent.

| Code | Effect |
|---|---|
| `G8` | +8 gold |
| `G12` | +12 gold |
| `H8` | Heal 8 HP |
| `H12` | Heal 12 HP |
| `M1` | +1 max HP |
| `M2` | +2 max HP |
| `A1` | +1 max armor |
| `S1` | Gain a random spell |
| `Q1` | Queue 1 autoguess for the next round |
| `Q2` | Queue 2 autoguesses for the next round |
| `R1` | Permanently reveal 1 random letter |
| `I1` | +1 item slot |
| `D3` | Cap the next round's wrong-guess damage at 3 |
| `D5` | Cap the next round's wrong-guess damage at 5 |
| `Full` | Heal to full |
| `Relic` | Gain a random rare item |
| `Room` | Record a Mysterious Room epilogue choice |

## Master checklist

### Floor 0 intros — 10

- [x] `intro-runner` — The Soldier
- [x] `intro-shotcaller` — The Curseblade
- [x] `intro-pathfinder` — The Pathfinder
- [x] `intro-purgamist` — The Purgamist
- [x] `intro-necromancer` — The Acolyte
- [x] `intro-gourmand` — The Gourmand
- [x] `intro-farmer` — The Farmer
- [x] `intro-empty-armor` — The Empty Armor
- [x] `intro-werewolf` — The Werewolf
- [x] `intro-phoenix` — The Phoenix

### Personal quests — 50

#### The Soldier (`runner`)

- [x] `story-runner-a1` — The Empty Tag
- [x] `story-runner-a2` — The Count at the Gate
- [x] `story-runner-a3` — The Soldier Who Stayed
- [x] `story-runner-a4` — The Blade's Mark
- [x] `story-runner-a5` — The Name in the Static

#### The Curseblade (`shotcaller`)

- [x] `story-shotcaller-a1` — The Second Name
- [x] `story-shotcaller-a2` — The Master's Stance
- [x] `story-shotcaller-a3` — A Letter Missing
- [x] `story-shotcaller-a4` — The Grave With Her Name
- [x] `story-shotcaller-a5` — One Clue, One Shot

#### The Pathfinder (`pathfinder`)

- [x] `story-pathfinder-a1` — The First Route
- [x] `story-pathfinder-a2` — The List Catches Up
- [x] `story-pathfinder-a3` — The Rival at the Turn
- [x] `story-pathfinder-a4` — The Map in the Room
- [x] `story-pathfinder-a5` — The Last Turn

#### The Purgamist (`purgamist`)

- [x] `story-purgamist-a1` — The Blank Line
- [x] `story-purgamist-a2` — The Letter That Refused
- [x] `story-purgamist-a3` — The Soldier's Tag
- [x] `story-purgamist-a4` — The Short Alphabet
- [x] `story-purgamist-a5` — The Word That Was Never There

#### The Acolyte (`necromancer`)

- [x] `story-necromancer-a1` — The Book Writes Back
- [x] `story-necromancer-a2` — The Sleeper's Face
- [x] `story-necromancer-a3` — Your Name in the Margins
- [x] `story-necromancer-a4` — The Book Asks for a Memory
- [x] `story-necromancer-a5` — The Name That Isn't the Founder

#### The Gourmand (`gourmand`)

- [x] `story-gourmand-a1` — The First Taste
- [x] `story-gourmand-a2` — The Recipe Changes
- [x] `story-gourmand-a3` — The Parrot Remembers
- [x] `story-gourmand-a4` — The Feast of the Erased
- [x] `story-gourmand-a5` — The Last Bite

#### The Farmer (`farmer`)

- [x] `story-farmer-a1` — The First Row
- [x] `story-farmer-a2` — The Charm Harvest
- [x] `story-farmer-a3` — The Scarecrow's Face
- [x] `story-farmer-a4` — The Field That Moves
- [x] `story-farmer-a5` — The Last Seed

#### The Empty Armor (`empty-armor`)

- [x] `story-empty-armor-a1` — The Echo Inside
- [x] `story-empty-armor-a2` — The Name Scratched Out
- [x] `story-empty-armor-a3` — The Old Unit
- [x] `story-empty-armor-a4` — The Armor Remembers a Body
- [x] `story-empty-armor-a5` — The Choice to Fill Itself

#### The Werewolf (`werewolf`)

- [x] `story-werewolf-a1` — The Moon's Notes
- [x] `story-werewolf-a2` — The Pack That Isn't There
- [x] `story-werewolf-a3` — The Human Face
- [x] `story-werewolf-a4` — The Hunt That Remembers
- [x] `story-werewolf-a5` — The Choice to Turn

#### The Phoenix (`phoenix`)

- [x] `story-phoenix-a1` — The First Ash
- [x] `story-phoenix-a2` — The Copied Face
- [x] `story-phoenix-a3` — The Fire That Remembers
- [x] `story-phoenix-a4` — The Last Life
- [x] `story-phoenix-a5` — The Choice to Burn

### Character meetings — 45

Each meeting is shared by the pair. The player's character is whichever of the two is in the run; the other is the NPC. Both sprites appear.

| ID | Pair | Hook | Bonus A | Bonus B | Status |
|---|---|---|---|---|---|
| `meet-empty-armor-farmer` | Empty Armor / Farmer | The shell asks what grows; the Farmer plants a seed in the visor. | `M1` | `G8` | [x] |
| `meet-empty-armor-gourmand` | Empty Armor / Gourmand | The Gourmand serves a meal to an empty suit; the armor remembers a table. | `H8` | `G8` | [x] |
| `meet-empty-armor-necromancer` | Empty Armor / Acolyte | The Acolyte reads the armor's name; the page stays blank. | `S1` | `A1` | [x] |
| `meet-empty-armor-pathfinder` | Empty Armor / Pathfinder | The Pathfinder maps the armor's echo; it leads to the gate. | `Q1` | `G8` | [x] |
| `meet-empty-armor-phoenix` | Empty Armor / Phoenix | The Phoenix sees ash inside the armor; the armor remembers burning. | `H8` | `M1` | [x] |
| `meet-empty-armor-purgamist` | Empty Armor / Purgamist | The Purgamist finds a D scratched inside the plate; the armor can't read it. | `R1` | `M1` | [x] |
| `meet-empty-armor-runner` | Empty Armor / Soldier | The Soldier recognizes the old unit; the count at the gate comes back. | `A1` | `G8` | [x] |
| `meet-empty-armor-shotcaller` | Empty Armor / Curseblade | The Curseblade sees an omega mark on the plate; it was the Censor's. | `M1` | `Q1` | [x] |
| `meet-empty-armor-werewolf` | Empty Armor / Werewolf | The Werewolf smells no body; the armor smells like a memory. | `H8` | `G8` | [x] |
| `meet-farmer-gourmand` | Farmer / Gourmand | The Gourmand cooks the Farmer's letters; the Farmer recognizes the taste. | `H8` | `G8` | [x] |
| `meet-farmer-necromancer` | Farmer / Acolyte | The Acolyte wants to press a letter in the book; the Farmer says it will grow. | `S1` | `I1` | [x] |
| `meet-farmer-pathfinder` | Farmer / Pathfinder | The field is a map; the Pathfinder has been here before. | `Q1` | `G8` | [x] |
| `meet-farmer-phoenix` | Farmer / Phoenix | Ash fertilizes the field; the Phoenix sees a harvest they don't remember. | `M1` | `H8` | [x] |
| `meet-farmer-purgamist` | Farmer / Purgamist | The Purgamist purges a crop; the Farmer grows it back. | `R1` | `H8` | [x] |
| `meet-farmer-runner` | Farmer / Soldier | The Soldier remembers a field before the gate; the Farmer says it was never planted. | `M1` | `G8` | [x] |
| `meet-farmer-shotcaller` | Farmer / Curseblade | The blade cuts a row; the Farmer says the row was already missing. | `A1` | `Q1` | [x] |
| `meet-farmer-werewolf` | Farmer / Werewolf | The Werewolf smells the moon in the soil; the Farmer says it's just night. | `H8` | `G8` | [x] |
| `meet-gourmand-necromancer` | Gourmand / Acolyte | The Acolyte feeds a memory to the book; the Gourmand cooks it. | `S1` | `H8` | [x] |
| `meet-gourmand-pathfinder` | Gourmand / Pathfinder | The Pathfinder maps the smell; it loops back to the kitchen. | `Q1` | `G8` | [x] |
| `meet-gourmand-phoenix` | Gourmand / Phoenix | The Gourmand has cooked a Phoenix before; the Phoenix doesn't remember. | `G12` | `H8` | [x] |
| `meet-gourmand-purgamist` | Gourmand / Purgamist | The Purgamist purges a letter from the recipe; the dish changes. | `R1` | `H8` | [x] |
| `meet-gourmand-runner` | Gourmand / Soldier | The Soldier remembers a ration; the Gourmand remembers cooking it. | `H8` | `G8` | [x] |
| `meet-gourmand-shotcaller` | Gourmand / Curseblade | The blade smells like ink; the Gourmand wants to cook it. | `S1` | `G8` | [x] |
| `meet-gourmand-werewolf` | Gourmand / Werewolf | The Werewolf remembers blood; the Gourmand remembers a story about blood. | `H8` | `M1` | [x] |
| `meet-necromancer-pathfinder` | Acolyte / Pathfinder | The Acolyte finds a route in the margins; the Pathfinder recognizes it. | `Q1` | `S1` | [x] |
| `meet-necromancer-phoenix` | Acolyte / Phoenix | The Acolyte writes a Phoenix's death in the book; it happens again. | `M1` | `H8` | [x] |
| `meet-necromancer-purgamist` | Acolyte / Purgamist | The Purgamist purges a letter from the book; the Sleeper changes. | `R1` | `A1` | [x] |
| `meet-necromancer-runner` | Acolyte / Soldier | The Acolyte reads the tag; the book says the name is already dead. | `S1` | `M1` | [x] |
| `meet-necromancer-shotcaller` | Acolyte / Curseblade | The Acolyte recognizes the Censor's blade; the Curseblade recognizes the book. | `Q1` | `M1` | [x] |
| `meet-necromancer-werewolf` | Acolyte / Werewolf | The Acolyte reads the Werewolf's name; the book gives a different animal. | `H8` | `A1` | [x] |
| `meet-pathfinder-phoenix` | Pathfinder / Phoenix | The Pathfinder maps the Phoenix's rebirth; it loops. | `Q1` | `H8` | [x] |
| `meet-pathfinder-purgamist` | Pathfinder / Purgamist | The Purgamist purges a letter from the map; a path disappears. | `R1` | `G8` | [x] |
| `meet-pathfinder-runner` | Pathfinder / Soldier | The Pathfinder maps the Soldier's gate; the Soldier remembers a different gate. | `Q1` | `M1` | [x] |
| `meet-pathfinder-shotcaller` | Pathfinder / Curseblade | The blade cuts a shortcut; the Pathfinder follows it. | `Q1` | `A1` | [x] |
| `meet-pathfinder-werewolf` | Pathfinder / Werewolf | The Werewolf follows a scent; the Pathfinder maps it to the same turn. | `Q1` | `H8` | [x] |
| `meet-phoenix-purgamist` | Phoenix / Purgamist | The Purgamist tries to purge a letter from the Phoenix's name; it grows back. | `R1` | `H8` | [x] |
| `meet-phoenix-runner` | Phoenix / Soldier | The Soldier remembers a fire; the Phoenix remembers a battle. | `M1` | `G8` | [x] |
| `meet-phoenix-shotcaller` | Phoenix / Curseblade | The blade writes an ending; the Phoenix burns it. | `M1` | `S1` | [x] |
| `meet-phoenix-werewolf` | Phoenix / Werewolf | The Werewolf smells burnt fur; the Phoenix remembers a wolf. | `H8` | `A1` | [x] |
| `meet-purgamist-runner` | Purgamist / Soldier | The Purgamist sees the tag; the lover and the comrade share a letter. | `R1` | `G8` | [x] |
| `meet-purgamist-shotcaller` | Purgamist / Curseblade | The Purgamist sees the Curseblade's name losing a letter. | `R1` | `H8` | [x] |
| `meet-purgamist-werewolf` | Purgamist / Werewolf | The Purgamist purges a letter from a word; the Werewolf loses a smell. | `R1` | `M1` | [x] |
| `meet-runner-shotcaller` | Soldier / Curseblade | The tag is warm; the blade has the second name. | `M1` | `Q1` | [x] |
| `meet-runner-werewolf` | Soldier / Werewolf | The Werewolf smells the gate on the Soldier; the Soldier smells the field. | `H8` | `A1` | [x] |
| `meet-shotcaller-werewolf` | Curseblade / Werewolf | The Werewolf smells endings; the Curseblade's omega mark answers. | `M1` | `Q1` | [x] |

## Floor 0 intro narration

These are narration-only events. One button: **BEGIN**. No effects.

### `intro-runner`
The gate is behind you. You do not remember opening it. The parrot on your shoulder says a name that is not yours. You climb.

### `intro-shotcaller`
The blade is already in your hand. The Clock on your wrist is already ticking. Somewhere above, a master is waiting to be found — or to be finished.

### `intro-pathfinder`
You have run this route before. The map in your pocket says so. The map is in your handwriting. You do not remember drawing it.

### `intro-purgamist`
You carry a glossary with one blank line. You have been purging letters to fill it. The tower has one letter left to give you.

### `intro-necromancer`
The book is warm. It has been writing while you slept. The margin says: “You are late.” You turn the page.

### `intro-gourmand`
You remember a taste. You do not remember the meal. The tower smells like it. You are hungry.

### `intro-farmer`
You planted a field before the tower. The tower says you planted it here. The first row is already growing letters.

### `intro-empty-armor`
You wake inside the plate. There is no body. There is a name scratched inside the collar, and it is not yours.

### `intro-werewolf`
The moon is not here. You can still feel it. The pack is not here either. You can still hear it.

### `intro-phoenix`
You are ash. Then you are not. The fire remembers a face you do not. You climb to find it.

## Personal quest details

Each personal event has 2–3 dialogue options. `a5` is the finale: it records a Mysterious Room choice and grants a strong in-run bonus.

### The Soldier — *The Empty Tag*

| Event | Hook | Choices |
|---|---|---|
| `story-runner-a1` | The tag is blank except for a number that keeps changing. A voice says, “You left me on the list.” | Read the number aloud (`H8`) / Put it away (`G8`) |
| `story-runner-a2` | The gate from the other side. The Soldier was the one who closed it. | Count again (`M1`) / Close your eyes (`A1`) |
| `story-runner-a3` | A polished-armor double still stands guard. It says the name was removed to keep the Soldier alive. | Salute (`S1`) / Walk past (`G12`) |
| `story-runner-a4` | The tag reacts to the Curseblade's blade mark. The comrade and the master are connected. | Touch the mark (`Q2`) / Pull away (`M2`) |
| `story-runner-a5` | The Censor's static almost forms the name. It is the Soldier's own voice. | Carve the name (`Full`, `M2`, `Room`) / Burn the tag (`I1`, `Room`) |

### The Curseblade — *The Second Name*

| Event | Hook | Choices |
|---|---|---|
| `story-shotcaller-a1` | The blade whispers a name it refuses to finish. The omega mark is fresh. | Listen (`S1`) / Sheathe it (`A1`) |
| `story-shotcaller-a2` | A practice dummy bears the master's stance. Only the blade remembers him. | Copy the stance (`Q2`) / Break the dummy (`G12`) |
| `story-shotcaller-a3` | The Purgamist says the master's name is missing a letter. The blade reacts. | Let them read the blade (`R1`) / Refuse (`M2`) |
| `story-shotcaller-a4` | The first owner's grave is empty, with her own name on it. | Open it (`I1`) / Leave it (`A1`) |
| `story-shotcaller-a5` | The blade speaks the full name. It is the Soldier's missing comrade. | Let the blade finish (`Full`, `M2`, `Room`) / Break it (`A1`, `Relic`, `Room`) |

### The Pathfinder — *The First Route*

| Event | Hook | Choices |
|---|---|---|
| `story-pathfinder-a1` | A map in the Pathfinder's own handwriting. The route loops back to the start. | Follow it (`Q2`) / Fold it (`G12`) |
| `story-pathfinder-a2` | Their guesses appear on the wall before they make them. The List is a record, not a curse. | Erase them (`R1`) / Add to them (`M2`) |
| `story-pathfinder-a3` | A version of the Founder waits at a turn they don't remember. | Ask for the way (`S1`) / Race them (`G12`) |
| `story-pathfinder-a4` | The Nonsensical Map leads to the Mysterious Room. They mapped the tower's memory. | Redraw it (`A1`) / Tear it (`M2`) |
| `story-pathfinder-a5` | The route ends at the gate where the Soldier stood. | Finish the map (`I1`, `Relic`, `Room`) / Leave it unfinished (`Full`, `M2`, `Room`) |

### The Purgamist — *The Missing Letter*

| Event | Hook | Choices |
|---|---|---|
| `story-purgamist-a1` | The glossary has a blank line where the lover's name should be. | Read around it (`H12`) / Purge another letter (`G12`) |
| `story-purgamist-a2` | A purge fails. D writes itself on their hand. They remember a hand, not a face. | Let it stay (`R1`) / Scrub it (`M2`) |
| `story-purgamist-a3` | The Soldier's tag has the same D. The comrade and the lover share a letter. | Compare the tag (`Q2`) / Hide the glossary (`G12`) |
| `story-purgamist-a4` | A love letter in their own handwriting. The signature is missing. | Read the letter (`H12`, `M1`) / Burn it (`I1`) |
| `story-purgamist-a5` | They can restore D and speak the name, but the name might summon a stranger. | Restore D (`R1`, `M2`, `Room`) / Keep it erased (`A1`, `Relic`, `Room`) |

### The Acolyte — *The Annotation*

| Event | Hook | Choices |
|---|---|---|
| `story-necromancer-a1` | The book has written in the margin while the Acolyte slept. | Answer it (`S1`) / Close the book (`G12`) |
| `story-necromancer-a2` | The Sleeper's face surfaces in the pages. It is almost familiar. | Memorize it (`R1`) / Look away (`M2`) |
| `story-necromancer-a3` | The Acolyte's own name appears in the margins, in a hand that is not theirs. | Read it (`Q2`) / Cross it out (`G12`) |
| `story-necromancer-a4` | The book asks for a memory. It does not say which one. | Give a memory (`I1`) / Refuse (`A1`) |
| `story-necromancer-a5` | The book gives a name. It is not the Founder's. | Feed the last memory (`M2`, `Relic`, `Room`) / Close it forever (`A1`, `Full`, `Room`) |

### The Gourmand — *The Consumption*

| Event | Hook | Choices |
|---|---|---|
| `story-gourmand-a1` | A dish that tastes like the memory they have been chasing. | Eat (`H12`) / Save it (`G12`) |
| `story-gourmand-a2` | The recipe changes every time it is read. | Follow the new recipe (`S1`) / Cook it your way (`M2`) |
| `story-gourmand-a3` | The Evil Parrot says a name. The Gourmand recognizes the voice. | Listen (`R1`) / Feed the parrot (`I1`) |
| `story-gourmand-a4` | A feast where every dish is something the tower erased. | Eat everything (`H12`, `M1`) / Take the plate (`A1`) |
| `story-gourmand-a5` | The last bite is waiting. It looks like the first one. | Finish the dish (`Full`, `M2`, `Room`) / Leave the table (`I1`, `Relic`, `Room`) |

### The Farmer — *The Cultivation*

| Event | Hook | Choices |
|---|---|---|
| `story-farmer-a1` | The first row grows letters instead of crops. | Water it (`H12`) / Harvest it (`G12`) |
| `story-farmer-a2` | The charms are memory-objects. Each one fits a hand they don't remember. | Wear one (`S1`) / Bury it (`M2`) |
| `story-farmer-a3` | The scarecrow has a face the Farmer almost recognizes. | Speak to it (`I1`) / Turn away (`A1`) |
| `story-farmer-a4` | The field moves when they are not looking. The rows form a map. | Follow the rows (`Q2`) / Stand still (`G12`) |
| `story-farmer-a5` | One seed is left. It is warm. | Plant it (`Full`, `M2`, `Room`) / Let the field go (`A1`, `Relic`, `Room`) |

### The Empty Armor — *The Replacement*

| Event | Hook | Choices |
|---|---|---|
| `story-empty-armor-a1` | A voice echoes inside the shell. It might be the wearer. | Answer (`S1`) / Stay silent (`G12`) |
| `story-empty-armor-a2` | A name is scratched inside the collar. The letters move. | Read it (`R1`) / Scratch it further (`M2`) |
| `story-empty-armor-a3` | The Soldier recognizes the old unit. The gate comes back. | Ask about the gate (`Q2`) / Walk away (`G12`) |
| `story-empty-armor-a4` | The armor remembers a body. It does not fit. | Let it remember (`I1`) / Refuse the shape (`A1`) |
| `story-empty-armor-a5` | The visor is open. It could stay open. | Open the visor (`Full`, `M2`, `Room`) / Seal it (`A1`, `Relic`, `Room`) |

### The Werewolf — *The Transformation*

| Event | Hook | Choices |
|---|---|---|
| `story-werewolf-a1` | The moon has left notes scratched into the wall. | Read them (`R1`) / Burn them (`G12`) |
| `story-werewolf-a2` | The pack is not here. The howl still is. | Howl back (`S1`) / Stay quiet (`M2`) |
| `story-werewolf-a3` | A human face in the reflection. It knows the wolf. | Look (`Q2`) / Smash it (`G12`) |
| `story-werewolf-a4` | The hunt remembers a prey the Werewolf doesn't. | Run (`H12`) / Turn on the hunter (`A1`) |
| `story-werewolf-a5` | The moon is waiting for an answer. | Keep the wolf (`Full`, `M2`, `Room`) / Remember the human (`A1`, `Relic`, `Room`) |

### The Phoenix — *The Burning*

| Event | Hook | Choices |
|---|---|---|
| `story-phoenix-a1` | The first ash is still warm. It remembers being a hand. | Sift it (`H12`) / Scatter it (`G12`) |
| `story-phoenix-a2` | A copied face in the reflection. It is almost right. | Study it (`R1`) / Break the mirror (`M2`) |
| `story-phoenix-a3` | The fire remembers a name the Phoenix doesn't. | Touch it (`S1`) / Pull back (`A1`) |
| `story-phoenix-a4` | The last life is fading. It asks to be held. | Hold on (`Q2`) / Let go (`G12`) |
| `story-phoenix-a5` | The fire is ready to burn again. | Rise again (`Full`, `M2`, `Room`) / Stay ash (`I1`, `Relic`, `Room`) |

## Mysterious Room interactions

The room shows the three lore-item counters. After a character's finale, it also shows a character line. If the character brought the matching lore item, the line changes.

| Character | Item affinity | Line |
|---|---|---|
| Soldier | Red Amulet | “The amulet is warm. It remembers the gate.” |
| Curseblade | Silver Key | “The key fits a door the blade made.” |
| Pathfinder | Nonsensical Map | “The map is in your handwriting. It always was.” |
| Purgamist | Nonsensical Map | “The map is missing a letter. So is the room.” |
| Acolyte | Red Amulet | “The amulet stirs. The book turns a page by itself.” |
| Gourmand | Red Amulet | “The amulet smells like the first dish.” |
| Farmer | Nonsensical Map | “The map's rows are planted in the floor.” |
| Empty Armor | Silver Key | “The key is the right size for the visor.” |
| Werewolf | Red Amulet | “The amulet beats like a heart under the floor.” |
| Phoenix | Silver Key | “The key is warm. It has been burned before.” |

## Implementation notes

- Story events are opt-in via a `story` seed on `newRun`, so existing runs and random event rates are unchanged.
- Personal events are guaranteed story beats after the floor 3 round.
- Meetings are injected after the floor 11 round with a 50% chance, one per run.
- Intros are floor 0 nodes, once per session, skipped on the account's first run.
- The UI shows one or two character sprites for story events and hides the numeric odds for story choices.
- The Mysterious Room reads the finale choice and lore-item counts to choose its line.
