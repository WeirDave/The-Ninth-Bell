# More Adventures — Ideas and Plan

What has been decided, what is only an idea, and how the code gets there. Nothing here has been built yet.

Audited against v4.148.0. Line numbers will drift, so search for the names.

**Status: waiting.** The current game is still being polished. No game code is touched for this until that work is in `main`. See [Before starting](#before-starting).

---

## Contents

- [Ideas](#ideas)
- [Goals](#goals)
- [Audit: how rooms work today](#audit-how-rooms-work-today)
- [Audit: how the town and the story work today](#audit-how-the-town-and-the-story-work-today)
- [The design](#the-design)
- [The steps](#the-steps)
- [Who works on what](#who-works-on-what)
- [Risks](#risks)
- [Open questions](#open-questions)
- [Before starting](#before-starting)
- [Giving an idea for a room](#giving-an-idea-for-a-room)

---

## Ideas

### The series

| Idea | State |
|---|---|
| A series of adventures, each in a town of its own | Decided |
| The same party goes from one adventure to the next. The party is the constant, as Poirot is in his mysteries. There is no travelling investigator who hires a new party | Decided |
| Every adventure is made for a range of levels, like the modules for Dungeons & Dragons: "for levels 8 to 10". Everything in it is made for a party of those levels | Decided |
| The point is the adventure and not the levels: a mystery, riddles and using your head, with great fights along the way | Decided |
| Each title follows one pattern: "The Case of the ..." | Favoured |
| A name for the series that fits any party. "The Brave Adventurer" was the first idea, but a [platformer on Steam](https://steambase.io/games/brave-adventurer) from 2023 has that name | Open |
| The player names the party, and the titles use that name | Suggested, not decided |
| Mysteries in the manner of Agatha Christie: a closed town, suspects with secrets, clues, and a scene where the party accuses somebody | The mystery is decided, the accusation is not |

### The next town: witches, in summer

The original ideas:

- **The brooms.** A witches' room, where the witches have stolen everybody's broom. It has to be a summer game.
- **The children.** The sinister version: one king witch has stolen all the children, as in Hansel and Gretel.
- **The cats.** All the cats have disappeared, because they now live as familiars with a horde of witches.

Suggestions that build on them, none of them decided:

- All three in one case, each worse than the last: first the brooms, then the cats, then one child. The child should be rescued, because Vessen is already about children who died.
- Working title: *The Case of the Missing Cats*.
- The twist: the cats were not stolen. They left by themselves, to side with the witches or to guard the town from something worse.
- One respected person in town is a witch. The clue is the only house that still has its broom.
- Midsummer Night is the deadline. Long evenings, dry fields and bonfires, and nothing that looks like Vessen in the snow.

### Rooms

| Room | What it is | State |
|---|---|---|
| The broom room | Hundreds of stolen brooms hang from the ceiling. Some wake up and fight | The brooms are the original idea, the fight is a suggestion |
| The cat witnesses | With the right spell, the party can question a cat. It is rude, and tells only part of what it knows | Suggestion |

---

## Goals

1. **A room is one file.** An idea for a room becomes one file, and nothing else has to change unless the room needs a new rule or a new picture.
2. **A town is one folder.** Its street, people, story, levels and endings are in it, and the engine does not know its name.
3. **Vessen does not change.** The same seed gives the same levels, every old save loads, and nobody who plays notices anything.
4. **A party can go on** to the next adventure after an ending.
5. **An adventure fits its levels**, and is won by thinking as much as by fighting.

---

## Audit: how rooms work today

A room is a grid of 11 by 10 squares (`GW`, `GH` in `rules.js`). There are 73 rooms in the pool, and two more that belong to events.

### Where the parts of a room are

| Part | Where | Notes |
|---|---|---|
| Name, purpose, furniture, pictures on the walls | `POOL` in `themes.js` | One line for an ordinary room. This part already works well |
| Floor plan | `ROOMS` (16 that any room can get) and `ODD_ROOMS` (`library`, `crooked`) in `dungeon.js` | A room with a plan of its own names it with `plan` |
| Rooms at the end of a level, and Old Marrow's Lair | `END_ROOMS` and `PLANS` in `endrooms.js`, **and** the `end` list in `themes.js` | One room in two files, joined by its name |
| Rooms that belong to an event | `HOMES` in `dungeon.js` | The Choir School and the Old Cistern |
| Enemies | `packFor` in `foes.js`, or `pack` in `themes.js` or `endrooms.js` | |
| What has to be done | `goals.js`, or `goal` in `themes.js` | `seal`, `slay`, `prior`, `candles`, `glass` |
| How furniture is drawn | `PIECES` in `fittings.js` | |
| How wall pictures are drawn | `hangings.js` | |
| Special furniture of four quiet rooms | `USE` in `outfit.js`, by the name of the room | |
| Words of an event | `EVENTS` in `story.js` | |
| What an event looks like in the halls | `OMENS` in `omens.js`, `PAINT` in `scenes.js` | |

### What gets in the way

- **The name of a room is its identity.** `themeOf(name)` looks up everything by the text on the screen, and saves hold that name. Renaming a room breaks it in old saves.
- **Special rooms are written into the engine.**
  - The Old Cistern has hooks in `dungeon.js`, `saga.js`, `walk.js`, `room.js`, `loot.js` and `visit.js`.
  - The Mirror Room has hooks in `saga.js`, `campaign.js` and `listening.js`.
  - The Quiet Room has hooks in `saga.js`, `view.js`, `approach.js`, `skills.js` and `campaign.js`.
- **One end room for each level number.** `END_ROOMS` has the level as its key, so a second adventure has no place in it.

### Rules that every floor has to follow

`sound()` in `dungeon.js` refuses a floor that breaks one of these. A new room has to follow them too:

- At least 78 of the 110 squares are free (64 in the Crooked Room), and all of them can be reached.
- Every door has its square free, with space for four people behind it and at least 12 squares for enemies.
- The thing that the goal is about can be reached, and is at least 3 squares from every door.
- Three candles are at least 4 squares apart.

Raised floors are switched off (`RAISED` is `false`), so the `c.up` calls in the plans do nothing.

### Adding a room changes the dice

The rooms of a level are dealt from a shuffled list. One more room in a list changes which rooms **new** levels get, for every seed. Levels in a save are not affected, because they are stored whole. Tests that look for a certain room on a certain seed may need another seed.

---

## Audit: how the town and the story work today

About 45 files in `pixel/` mention Vessen or the abbey. Most of them only in comments or a sentence. These are the ones that matter:

| What is fixed | Where |
|---|---|
| Six levels | `DEPTHS` in `dungeon.js`, `DEEPEST` in `saga.js`, `BUDGET` in `foes.js`, loops to 6 in `deal` in `story.js`, `EVENTS_AT` and `NOTES_AT` in both `dungeon.js` and `saga.js` |
| A boss on every second level | `isBoss` in `dungeon.js` |
| Three areas, and which level is in which | `areaOf` in `dungeon.js` **and** again in `foes.js`, `LEVELS` in `story.js` |
| The look and sound of an area | `masonry.js`, `walk.js`, `room.js`, `mist.js`, `hangings.js`, `hidden.js`, `vermin.js`, `loot.js`, `locks.js`, `drift.js`, `music.js`, `saga.js` |
| Names of the levels | `LEVEL_NAME` in `dungeon.js`, and `LEVELS` in `story.js`, which wins |
| The six houses, and who is in them | `HOUSES`, `PERSONS`, `PLACES` in `street.js`; `KEEPER`, `ROOM`, `LIFE`, `INSIDE`, `AT_HOME` in `town.js` |
| Snow, night and the abbey on its hill | `street.js`, `town.js`, `abbey.js`, `arrival.js`, `vista.js`, `belfry.js` |
| The line "what to do now" | `GOALS` in `story.js`: code, and not data |
| Where that line sends the party | `goalPlace` in `market.js` looks for the names of people **in the finished sentence** |
| Quests and the history in the journal | `journal.js`, by the flags `prior`, `corvane`, `founder` and others |
| The last scene | `girl`, `seat` and `toRope` in `saga.js`, by the event `ysolde` |
| The notice board and remarks in the street | `notices.js` |
| What is left for the next game | `past.js` |
| The word "Vessen" as the name of where a party is | `backup.js`, `slots.js`, `screens.js`, `view.js`, `standing.js`, `journey.js` |

`story.js` has 4,909 lines, with 44 events, 29 notes, 8 people to talk to and 3 bosses. All of it is about Vessen, but the last 300 lines or so are general helpers.

### What already helps

- **Conversations, events, notes, bosses and endings are data** in one format, with conditions and effects.
- **Every level holds its `area`**, and much of the drawing already falls back to `undercroft` for one that it does not know.
- **A party can already leave its game.** `journey.js` writes people, levels, talents, things and gold into a checked record, and builds a new game round it. The way to the next adventure can use the same record.
- **The rules know nothing about the story.** Fights, classes, weapons, magic and treasure can stay as they are.

### What a second adventure needs that does not exist

- **A way on after an ending.** `mayLeave` in `journey.js` refuses a party whose story is over. That is right for the 3D version and wrong for a next town.
- **Room to grow.** The highest level is 8 (`XP` in `party.js`), and a party has it at the end of Vessen. In 24 simulated games with two, three and four people, everybody finished at level 8. On average they came to the six levels of the abbey at about 1, 2.5, 4, 5.5, 7 and 8.
- **Experience for thinking that counts at high levels.** Events already give 40 to 80 (`fx.xp` in `story.js` and `tales.js`), and locks and doors a little. But level 8 alone takes 1,200 more than level 7, so these sums mean little by then. Each adventure needs sums made for its own levels.
- **Flags that do not collide.** `S.flags` is one flat list, and `prior` or `boss2` would mean something else in the next town.
- **Which adventure a save belongs to.** No save says so.

### The 3D version

It has a town, levels and furnishing of its own, and reads `story.js`, `foes.js`, `themes.js`, `endrooms.js` and `saga.js` from `pixel/`. So **those files have to keep exporting what they export now**. New adventures are only for the pixel version at first, and "3D version" is not offered in them.

---

## The design

### Content is shared, and an adventure chooses from it

Rooms, enemies, events, notes and areas each stay in **one list for the whole game, with ids that are never used twice**. Only what differs between towns is looked up by adventure.

This matters because functions such as `themeOf(name)` and `talkOf(id)` are called from many places that know nothing about the current game. With one shared list they keep working as they are, and there is no hidden "current adventure" that can be wrong while a save is loading.

### A room

One file in `pixel/rooms/`, and one line in `pixel/rooms/index.js`. The fields are the ones that `themes.js` has now, with the floor and the enemies beside them:

```js
// pixel/rooms/broom-loft.js
export default {
  id: 'broom-loft',          // never changes, and is what a save will hold
  n: 'The Broom Loft',       // can change
  told: 'Every broom in town hangs from this ceiling.',
  area: 'witchwood',
  kind: 'crypt',             // crypt, vault, quiet, boss or end
  long: 'crates',            // in place of a tomb
  tall: 'twist',             // in place of a pillar
  wall: ['tools', 'jars'],
  // The floor, if it has one of its own: a picture of it, or a function as in ROOMS.
  // . free   # pillar   = tomb, lying   | tomb, standing   o barrel   * the thing the goal is about
  plan: [
    '...........',
    '.#...#...#.',
    '...........',
    '...........',
    '.#...*...#.',
    '...........',
    '...........',
    '.#...#...#.',
    '...........',
    '...........',
  ],
  goal: 'slay',
  pack: ['broom', 'broom', 'broom', 'witch'],
};
```

Everything except `id`, `n`, `area` and `kind` can be left out. A special room adds `hooks`: functions that the engine calls at fixed moments, in place of asking "is this the cistern?". The cistern, the mirror and the silence show which are needed: when a level is made, when the party enters, when a fight begins, and when the room is drawn.

`themeOf` takes an id or an old name, so that old saves load.

### The levels of an adventure

- **Vessen is for levels 1 to 8.** It is the long first one, in which a party grows up. That does not change.
- **Each later one covers two or three levels.** The witches are for levels 8 to 10. The 3D version already has levels 9 and 10, so their numbers are a place to start.
- **The range is on the title and where the adventure is chosen**, such as "For levels 8 to 10".
- **Enemies, treasure, locks and prices are made for the range**, and do not follow the party up or down. That is what makes an adventure for strong people feel like one.
- **A party below the range** is told so, and can go back or go in all the same. **A party above it** is told that it will be easy.
- **No need to fight for levels.** Solving a riddle, finding a clue and getting to the truth give experience like a fight does. Whoever follows the story has the right level for the end, and nobody has to look for more enemies.

### Riddles and the mystery

Each adventure after Vessen has:

- **A question** that the party is there to answer, and that can be worked out from what it finds.
- **Clues** in rooms and conversations, which the journal collects. An important one can be found in more than one way, so that a failed roll never ends the mystery.
- **Rooms that are solved and not won.** They need a new kind of goal, `solve`, beside those in `goals.js`. The cistern and the locks are what there is of this so far.
- **Help for whoever is stuck**, as "Suggest" does in a fight: a hint first, and the answer last.

### An adventure

```text
pixel/adventures/
├── index.js          The list of adventures, and adventureOf(S)
└── vessen/
    ├── index.js      Title, the levels of the party it is for, which level is in which area and has which boss
    ├── story.js      People, bosses, events, notes, endings
    ├── goals.js      What to do now, as { place, t }, so that nobody has to read the sentence
    ├── journal.js    Quests and history
    ├── notices.js    The notice board and remarks
    ├── street.js     Houses, people in the street, the sky and the weather
    └── finale.js     The last scene
```

`pixel/story.js` stays, holds the helpers, and passes on the exports that the 3D version and the tests use.

- **A game says where it is:** `S.adventure`. `load` gives an old save `'vessen'`.
- **An area is one entry** with its stone, light, mist, music, vermin and locks, in place of a line in each of twelve files.
- **The services stay the same in every town:** somewhere to sleep, to buy, to improve weapons, to be healed and to learn. A town says who runs each and what the house looks like. The rules in `market.js` do not change.
- **Flags of the next town** begin with its name, such as `witch.brooms`. Those of Vessen stay as they are, because they are in saves. `journey.js` and the save check have to accept the point in such a name.

---

## The steps

Each step is a pull request of its own that can be released, and leaves the game complete. Rooms come first: they are useful at once, and do not depend on the rest.

### 1. A safety net

Before anything moves, record what the game does now:

- Every level of 50 seeds, as a checksum.
- Whole games played by `test/sim/`, with the same result on the same seed.
- A save from several old versions, loaded and compared.
- The pictures of the street, each house and one hall in each area.

**Done when** a test fails if any of these changes. Steps 2 to 4 must not change a single checksum.

### 2. One file for each room

1. Write the registry and the reader for floor pictures, with the checks of `sound()`.
2. Move the 73 rooms over, **in the same order**, because the order decides the dice.
3. Join the end rooms with their themes.
4. Turn the cistern, the mirror, the silence and the choir school into hooks.
5. Write a tool that shows one room by itself: `npm run room broom-loft` builds it, checks it with every arrangement of doors, and saves a picture of it in a fight and in the halls.
6. Describe it in `docs/development.md`.

**Done when** a new room needs one file and one line, and the tool shows it.

### 3. Areas and levels as data

One entry for each area. The number of levels, the bosses and the strength of each level come from the adventure. The second `areaOf` goes.

**Done when** no file outside the areas and adventures names `undercroft`, `ossuary` or `foundry`, apart from the 3D version.

### 4. Vessen in its own folder

`S.adventure` in saves, the save check and the record of `journey.js`. Then story, journal, notices, street and last scene move. `GOALS` returns the place together with the sentence.

**Done when** a search for "Vessen" in the engine finds only comments.

### 5. A tiny second town, as proof

One street with two houses, one level, three rooms, one boss and one ending. It can only be reached through the dev tools.

**Done when** it can be played from beginning to end, and nothing outside its folder had to change for it. Whatever did have to change goes back to step 3 or 4.

### 6. Going on with the same party

Raise the highest level from 8 to 10, with talents, spells and experience for it, and with the record of `journey.js` and the 3D version in agreement.

After an ending, "Go on to the next town" makes a new game from the party's record. The choice of adventure is on the title. Needs answers to the [open questions](#open-questions).

### 7. The witches

Story first, as a text to read and agree on, then rooms, enemies, street and music.

---

## Who works on what

Steps 1 and 2.1 are done by one agent, because everything else stands on them. After that, each agent has files that nobody else touches, in a worktree of its own.

| Step | Agent | Its files |
|---|---|---|
| 2 | Rooms | `pixel/rooms/`, `themes.js`, `endrooms.js`, room plans in `dungeon.js` |
| 2 | Hooks (after Rooms) | `cistern.js`, `mirror.js`, and the places that ask for a special room |
| 2 | Room tool | `build/`, its tests, `docs/development.md` |
| 3 | Look of areas | `masonry.js`, `walk.js`, `room.js`, `mist.js`, `vermin.js`, `hangings.js`, `hidden.js`, `loot.js`, `locks.js`, `drift.js`, `music.js` |
| 3 | Levels and enemies | `dungeon.js`, `foes.js`, `goals.js` |
| 4 | Saves (first, alone) | `saga.js`, `check.js`, `journey.js`, `slots.js`, `backup.js` |
| 4 | Words | `story.js`, `journal.js`, `notices.js`, `past.js` |
| 4 | Street | `street.js`, `town.js`, `market.js`, `abbey.js`, `arrival.js` |

Nobody commits the two built HTML files from a worktree. They are built once, when the work is put together, because they conflict every time.

---

## Risks

| Risk | What is done about it |
|---|---|
| Old saves break | Ids beside names, defaults in `load`, and the old saves of step 1 in the tests |
| Levels change for the same seed | The checksums of step 1. Rooms keep their order |
| The 3D version breaks, because it reads files of the pixel version | The old files pass on the same exports. Its tests run in every step |
| Clashes with the polishing of the current game | Nothing starts until that is in `main`, and each step is short |
| The engine is made more general than anybody needs | Step 5 comes before the large second story. Nothing is built for a third town |
| Too many agents in one file | The table above. `saga.js`, `town.js` and `dungeon.js` each have one owner at a time |

---

## Open questions

None of these holds up steps 1 to 5.

1. **Starting with the second town.** Recommended: a ready-made party of the right level, or a new hero who is raised to it.
2. **What goes along.** Recommended: everything that is carried, and most of the gold. A very rich party has nothing left to buy.
3. **The name of the series**, and whether the player names the party.
4. **The 3D version.** Recommended: it stays with Vessen.
5. **The accusation.** Is there a scene where the party accuses somebody, and what happens if it is wrong?
6. **Short adventures for low levels.** Vessen covers levels 1 to 8, so one for levels 3 to 5 would only be for a new party. Is that wanted?

---

## Before starting

- [ ] The polishing of the current game is in `main`.
- [ ] Pull request 52, "The opening is the letter that Odile sent", is merged or closed. It changes `story.js`, `town.js`, `saga.js` and `check.js`, and conflicted with `main` when this was written.
- [ ] This audit is compared with `main` again, because the files will have changed.
- [ ] All tests pass before the first change.

---

## Giving an idea for a room

One sentence is enough. Whatever is missing gets a sensible answer, which is shown before it is built. These help the most:

1. **What is it?** What was the room for, and what does the party see first?
2. **What is the trick?** What is different here from every other room?
3. **Who is in it?** Enemies, somebody to talk to, or nobody?
4. **How is it over?** Defeat everybody, find something, solve something, or get out?
5. **Where?** Which town, and early or late? That says which levels it is for.

New ideas are added to [Rooms](#rooms) first, so that none is lost.

| What the idea needs | How much work |
|---|---|
| Furniture, walls, enemies and goals that exist | One file |
| A new piece of furniture or picture on the wall | One file and a drawing |
| A new enemy | One file, and its rules, figure and sounds |
| A new rule, such as the silence or the mirror | One file with hooks, and tests for the rule |
