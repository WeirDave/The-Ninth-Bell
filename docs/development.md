# Development

How to build, test and change The Ninth Bell, and what each source file does.

---

## Contents

- [Quick start](#quick-start)
- [Commands](#commands)
- [How it is put together](#how-it-is-put-together)
- [The pixel game](#the-pixel-game)
- [Dev tools](#dev-tools)
- [The 3D version](#the-3d-version)
- [The web page](#the-web-page)
- [The updater](#the-updater)
- [Releases](#releases)

---

## Quick start

[Node.js](https://nodejs.org/) is needed. The game itself has no other requirements.

```bash
git clone https://github.com/WeirDave/The-Ninth-Bell.git
cd The-Ninth-Bell
npm ci
npm run serve
```

Then open <http://localhost:5190>. It shows the web page: the choice of version, with the pixel game at <http://localhost:5190/pixel/> and the 3D version at <http://localhost:5190/3d/>. Each game is built again when its page is loaded.

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Writes `The Ninth Bell.html`, `The Ninth Bell 3D.html` and `THIRD-PARTY-NOTICES.txt` |
| `npm run serve` | Starts the development server |
| `npm test` | Runs all tests of both versions |
| `npm run format` | Lays out the code with Prettier. The tests on GitHub refuse code that is laid out differently |
| `npm run lint` | Looks for mistakes with ESLint |
| `node --test test/pixel-town.test.mjs` | Runs one test file |
| `npm run site` | Writes the web page to `site/` from the two built files |
| `node build/quests.mjs page.html` | Writes every conversation of the pixel game to one page, each text with exactly the answers that can stand under it. **It gives the whole story away.** |

The tests play the same generated levels every time. The environment variable `SEED` makes them play others, for example `SEED=7 npm test`.

## How it is put together

```text
The-Ninth-Bell/
├── pixel/                      The game: pixel art on one canvas, no packages
├── src/                        The 3D version: JavaScript modules, three.js, one stylesheet
├── build/                      Build script, development server, web page
├── test/                       Tests, run with Node's test runner
│   └── sim/                    Simulated play, for the tests and for balance (`table.mjs` plays many campaigns, `pixel-table.mjs` whole pixel games, `player.mjs` clicks and presses everything in the pixel game to find what breaks)
├── docs/                       Guides, and one release note per version
├── character pictures/         Reference pictures of the characters
├── The Ninth Bell.html         Built file: the whole game
├── The Ninth Bell 3D.html      Built file: the whole 3D version
├── Update The Ninth Bell.*     Start the updater of a downloaded copy
├── updater.ps1                 The updater for Windows
└── updater.sh                  The updater for macOS and Linux
```

- **Each version runs offline from one HTML file**, opened from disk. The only network request is the look for a newer version in `pixel/versions.js`, which a copy opened from disk makes when it starts. On the web page, the same file reads `version.json` beside the game instead, every five minutes. The game has to work the same without an answer.
- **The built files and the version are written by the release.** Leave `The Ninth Bell.html`, `The Ninth Bell 3D.html` and the version in `package.json` out of a pull request, or it conflicts with every other open one. Some tests read the built files, so run `npm run build` before them, and `git restore "The Ninth Bell.html" "The Ninth Bell 3D.html"` after them. See [Releases](#releases).
- **Saved games from every released version keep loading.**

## The pixel game

The canvas is 960 by 540 dots. Everything is placed in steps of 480 by 270, so half a step is the finest detail.

### Rules, without any drawing

| File | What it holds |
|---|---|
| `rules.js` | A fight, the actions and the finds |
| `foes.js` | The enemies, and who waits together. The 3D version takes the groups of its first five levels from here |
| `danger.js` | The setting "Enemies", and what it adds to them on each level |
| `goals.js` | What has to be done in the rooms with enemies, and the words for it |
| `weapons.js` | The ordinary and the rarer weapons, who can use them, and what each class does with them |
| `talents.js` | The talent trees |
| `mastery.js` | The masteries of level 8 |
| `late.js` | The finds of the last two levels, and the bell bronze of the forge |
| `feats.js` | What the masteries, the late finds and the bronze do in a fight. `rules.js` calls it |
| `extra-rules.js` | The extra rules of a new game |
| `magic.js` | The later spells, the cantrips and the prayers, with the pages they are chosen from |
| `mirror.js` | The undead copies in the Mirror Room, and what they cast |
| `approach.js` | What can be tried at the door of a room, and what it does to the fight |
| `doorstep.js` | How each result at a door is told, so that forty doors do not all tell it in the same words |
| `party.js` | Races, classes, dice, levels and people for hire |
| `sheet.js` | The numbers of a person with finds and improvements. The 3D version reads them through `src/sheet.js` |
| `classes.js` | Which two classes can go together |
| `market.js` | What can be done in Vessen |
| `treasure.js` | The table that finds are rolled on, and every magic weapon and armour on it |
| `chance.js` | The random number that a new game and a new character begin with |
| `dungeon.js` | Makes the levels and rooms |
| `endrooms.js` | The named rooms at the end of levels 1, 3 and 5 |
| `cistern.js` | The flooded chamber: its basin, its chest, and what the wheel does |
| `story.js` | Every conversation, event, note and ending |
| `tales.js` | The stories of the people for hire |
| `past.js` | What lasts between games |
| `keep.js` | Saved games as files, for both versions |
| `folder.js` | The save folder, for both versions |
| `check.js` | Repairs a damaged saved game, or refuses it |
| `visit.js` | The copies of a game that the dev tools show |
| `rescue.js` | The screen that is shown when the game fails, for both versions |
| `saga.js` | The saved game, and what each step does to it |
| `thief.js` | Finding things, traps and locks, as steps of the saved game |
| `undo.js` | Taking back a step |
| `threat.js` | Where an enemy could walk and strike in its next turn |
| `log.js` | The record of a fight, written from its events |
| `advise.js` | The suggested move and its reasons. Every reason comes from what was counted for that move |
| `practice.js` | How the practice fight in Pell's shop begins and ends |
| `skills.js` | The attempt at a door, as steps of the saved game |
| `listening.js` | The screen after listening at a door: the listener, and the list of who is inside |
| `locks.js` | The hidden code of a lock, what a guess tells, and a thief's chances |
| `traps.js` | The four kinds of trap |

### Screens

| File | What it draws |
|---|---|
| `view.js` | The fight, with input and saving |
| `help.js` | The help in the first fight, and "How to play". A goal without a line in `GOALS` gets a general one. |
| `lesson.js` | The practice fight in Pell's shop: its words, its room, and the lines that teach |
| `hint.js` | The panel "Suggested move" |
| `whois.js` | The box about whoever is pointed at in a fight |
| `other.js` | The way to the other version. The 3D version uses it as well |
| `journey.js` | A party that goes to the other version: the record that travels, and its way into and out of a saved game. The 3D version uses it as well |
| `crossing.js` | The page on which a party leaves for the 3D version, and is met when it comes from there |
| `pause.js` | The menu over the game, "Give up" and the record of the fight |
| `ground.js` | Where the squares of a fight lie on the screen, and which can be seen |
| `room.js` | The room of a fight |
| `walk.js` | The halls in first person |
| `masonry.js` | The pictures of walls, floors and wood in the halls |
| `mist.js` | Mist, smoke and water in the halls |
| `pace.js` | The choices of "Fight speed", for both versions |
| `chest.js` | The shape of a chest and how it opens |
| `omens.js` | What stands for each event in the halls |
| `smite.js` | The hammer of light of the spell Smite |
| `spellfx.js` | What spells and prayers look like in a fight: what flies, what is seen where it strikes, and the sound that goes with each |
| `vermin.js` | The small animal that runs from the torch in the halls |
| `map.js` | The large map |
| `journal.js` | The journal and what is written in it |
| `town.js`, `talk.js` | The town and what can be done in it, and conversations |
| `bigtalk.js` | A conversation and a note in large text, page by page |
| `street.js` | The six buildings of the town, and the brushes that everything there is painted with |
| `standing.js` | What Vessen thinks of the party, and what it changes |
| `notices.js` | The words on the notice board and of people who walk by |
| `character.js` | The page about one person |
| `spellbook.js` | The page "Spells": what everybody has left until a rest, and whether it is time for one |
| `known.js` | The pictures of what somebody can cast or use, for that page and the inn |
| `goods.js` | The potions, flasks and camping gear that each person carries, and the sums for the whole party |
| `doll.js` | Somebody with what they wear and their bag, and the box with the buttons, for that page and both shops |
| `growth.js` | A new level, and the page with the talents and ability scores |
| `opening.js` | The story before the game |
| `create.js` | The new character |
| `setup.js` | "Game setup", the page after the new character |
| `campaign.js` | The screens between the others |
| `found.js`, `hidden.js`, `sprung.js` | The screens for a find and for a lock, the scene in front of a hidden door, and the traps going off |
| `vista.js` | Where the moon, the abbey and the roofs behind the title are, for both versions |
| `belfry.js` | The picture of the title: the bell, which rings when it is clicked, and the view behind it |
| `screens.js` | The title and the settings, and the cards that several screens share |
| `shelf.js` | "Earlier games" |
| `extras.js` | "Extra rules" |
| `versions.js` | The look for a newer version, and the steps to update. Both versions of the game use it |
| `fresh.js` | The notice on the web page during a game that a newer version is out. Both versions of the game use it |
| `update.js` | The line on the title and the screen about a newer version |
| `slots.js` | "Load" and "Save": three games side by side, with their saves, and what is in the save folder |
| `helppage.js` | The page "Help" |
| `about.js`, `credits.js` | "About", what it says in both versions, and the addresses on GitHub that the game leads to |
| `keypage.js` | The page "Keys" |
| `backup.js` | "Backup" |
| `dev.js` | The dev tools: the password, the strip and the list of places |
| `playlog.js` | The log of what somebody does while they play. The last 1000 entries are always in memory, for both versions. The whole log is switched on in the dev tools |
| `report.js` | "Report a problem", for both versions: writes the log to a file and opens the form on GitHub, filled in. The names in its address are the ids in `.github/ISSUE_TEMPLATE/bug_report.yml` |

### Pictures, sound and tools

| File | What it does |
|---|---|
| `draw.js` | Tools shared by every screen |
| `bar.js` | The windows in the row at the bottom: portraits, the chosen person, supplies and the ways to the pages |
| `badges.js` | The small signs for what affects somebody in a fight |
| `window.js` | An even picture in windows of any size, and the full screen |
| `keys.js` | Which key does what |
| `focus.js` | The ring that the keys move from button to button |
| `large.js` | Large text |
| `letters.js` | The letters, also those with accents |
| `voice.js` | What a screen reader is told |
| `touch.js` | What fingers need |
| `motion.js` | Whether the picture may shake and sway |
| `night.js` | The dark of a night at the inn or in a camp |
| `outfit.js` | What stands in storerooms, workshops and the room where the smiths slept, by the name of the room |
| `sound.js`, `spellsound.js`, `arcana.js`, `blows.js`, `cunning.js`, `tumblers.js`, `creak.js`, `drip.js`, `footfall.js`, `clatter.js`, `muster.js`, `bronze.js`, `choir.js`, `music.js`, `drift.js`, `band.js` | Sounds, spells and prayers, the spells of a mage that are worked out sample by sample, blows and what a fighter and a paladin do, shots and throws and what a thief does, a lock that is solved, doors, dripping water, footsteps, dice, the call to arms before a fight, bells, the scores of the prayers, tunes, the music for walking about, which both versions share (`drift.js`), and the instruments that play the tunes |
| `art.js`, `art-people.js` | Colours |
| `icons.js` | The pictures on buttons, on the large map and in lists |
| `icons-late.js` | The pictures of the masteries, the late finds and the bronze |
| `shade.js` | Lights the pictures that are kept as letters |
| `noise.js` | Chance that is the same every time, for stains and rough stone |
| `model.js` | The tools that figures are painted with |
| `figures.js`, `arms.js`, `worn.js` | The party, what they hold, and what finds look like on them |
| `figures-pairs.js` | The sixteen outfits of multi-class characters, two for each pair of classes |
| `townsfolk.js`, `monsters.js`, `wild.js`, `smelted.js` | The people of Vessen, the enemies, and those of them who came up from the mines and out of the furnaces |
| `themes.js` | The pool of rooms: the name of each, what it was for, and which furniture and walls it has, and whether it has a floor plan of its own or lies in silence. `dungeon.js` takes the rooms of a level from it |
| `fittings.js` | The furniture of these rooms, as boxes and drums, for the halls and for fights |
| `skeleton.js` | The skeleton in an opened coffin, as a relief: cut into thin plates where it stands, and drawn point by point where it lies |
| `loot.js` | What can be searched in a room, what is in it, and the small things along the walls. All of it follows from the plan of the room, so a saved game only keeps what has been searched |
| `hangings.js` | What is on their walls, for the halls and for fights |
| `stands.js` | The candles and the hourglass |
| `faces.js` | The large faces in conversations |
| `scenes.js` | The pictures of what the party comes across |
| `solids.js` | The shapes of the dice and how they lie, for both versions |
| `die.js` | Every die |

## Dev tools

"Dev tools" is under "Help" and "About" in the pixel game, on the title and during a game. It asks for a password and then shows a strip over the game. It stays until "Exit", also after the page is loaded again, and is dragged by its name. A click on the name, or "Hide", leaves only the wheel. That is meant for phones, where the strip covers much of the game. The wheel lies beside the picture if there is room, and can be dragged as well. A click on it opens the strip again. The game remembers which of the two it was. While the log records, a dot stands beside the wheel.

| Button | What it does |
|---|---|
| "Rooms" | Lists the encounters, rooms and notes that the player has come across in any saved or finished game, and goes to one. "Also show what has not been met yet (spoilers)" is off at first, and adds everything else and a new copy of each level |
| "Log" | Only on the web page. "Record while playing", off at first, writes down what is clicked and pressed, which pages and rooms are open, every line of a fight, what is rolled, changed settings, the browser, slow pictures and errors. "Save to a file" hands it over, and "Delete the log" empties it. The button shows a dot while it records, and "Exit" stops it |
| "Start again" | The same visit from the beginning |
| "Back to my game" | Ends the visit |
| "Hide" | Leaves only the wheel |
| "Exit" | Closes the dev tools |

A visit is a copy of the game with a rested party, in front of the chosen place, as if nobody had been there. **Nothing of it is saved**: `store` and `inBook` in `view.js` write nothing while there is a visit. The level around an encounter or a note is made anew by the present version. A room is visited in the player's own level, as it was dug.

The log lies in the browser, in a database of its own (`ninthbell.log`), so that it takes no room from the saved games. **It is sent nowhere.** The name typed for a new hero is not written down, but names can be on the buttons that are clicked, in the lines of a fight and in the saved games, which are in the file as well. `node test/sim/readlog.mjs file.json` sums up a saved one: the time on each page, clicks that hit nothing, how every fight went, where nothing happened for a long time, slow pictures and errors. `--story` tells everything in order instead, and `--save game.json` writes the saved games to a file that "Backup" can load. For slow pictures, `worst` is the longest time between two pictures and `draw` the longest time that the game itself took for one: where `draw` is small, the time went to the browser or the computer. The first error after the page was opened brings the game along as it was at that moment, as `save`.

A new entry in `EVENTS` or `NOTES` appears in the list by itself. The password is kept as a salted PBKDF2 hash in `dev.js`. It only keeps the tools out of the way, because everything here is in a public file.

## The 3D version

| File in `src/` | What it holds |
|---|---|
| `story.js` | The people of Vessen, the quests and the texts that only this version has |
| `saga.js` | Turns the conversations, notes, bosses, tales and endings of `pixel/story.js` into the form this version uses. A change to that file changes both versions |
| `inn.js` | Hiring people, and the people who wait at the inn |
| `scenes.js`, `deep.js` | The encounters that only this version has |
| `finds.js`, `findprops.js` | Where the encounters of the pixel game are on the levels, and their scenery |
| `cat.js` | The abbey cat |
| `game.js` | The camera, the input, the levels, the party, saving and the course of a game |
| `playlog.js` | What this version writes into the log of `pixel/playlog.js` |
| `main.js` | Starts the program: the title, the options and the loop that draws |
| `world.js` | Turns a level into geometry, and answers what can be seen and walked on |
| `items.js` | Weapons, armour, named finds and treasure |
| `lore.js` | What the party can tell about a creature |
| `classes.js` | What each class chooses when a character is made |
| `methods.js` | The ways of using a weapon |
| `combat.js` | People and monsters, blows, conditions, and what enemies and companions decide |
| `casting.js` | Aiming a spell, paying for it, and what each one does |
| `goods.js` | Things on the floor, the inventory and the shops |
| `sheet.js` | The numbers of a person by the rules of the pixel game |
| `measure.js` | Fights by the rules of the pixel game: people, enemies, difficulty and experience. Every new game follows them. A game that was begun before v4.124.0 has a `diffId` of `merciful`, `standard` or `grim`, and keeps the older numbers of `rules.js` and `data.js` |
| `journey.js` | Translates a party and its story between this version and the record of `pixel/journey.js` |
| `pixfinds.js` | Everything that can be carried in the pixel version, as things of this version and back |
| `turns.js` | Turn-based fights |
| `battle.js`, `battleui.js` | How a fight goes, when and why it pauses, and what is shown of it |
| `orders.js` | Orders to the party |
| `tactics.js` | Boss fights and enemy tactics |
| `deeds.js` | What enemies do besides striking, such as a song, a bell for more of the dead or a burst of fire |
| `marks.js` | How the Prior, the Abbot and the founder fight: marks on the floor, the change at half strength, and who comes to help them. The numbers are those of the pixel version |
| `oddrooms.js` | The Quiet Room and the Mirror Room |
| `champions.js` | Named enemies, lamp oil and the smith's improvements |
| `renown.js` | The standing in Vessen, and the bounties |
| `learned.js` | Lore |
| `speech.js` | The short greetings, and the questions already asked |
| `talents.js` | Talents: the trees of `pixel/talents.js`, with other texts where they work differently here, and the talents of earlier versions |
| `feats.js` | What the talents do in a fight |
| `talentui.js` | The page with the talents |
| `ui.js`, `panels.js` | Everything that is drawn in HTML |
| `tips.js` | What the tooltips say |
| `helppage.js` | The page "Help" |
| `help.js`, `about.js`, `losses.js` | "How to play", "About", and what a new game says about losing |
| `keys.js`, `bykey.js`, `access.js` | Which key does what, playing without a mouse, and what a screen reader is told |
| `die.js` | The hit die of a new level |
| `camp.js` | Camps and the epilogue |
| `bells.js` | The small bells that call the dead in a fight |
| `hanger.js` | What holds the bell of the title to its beam |
| `vista.js` | Paints the view behind that bell, from the places in `pixel/vista.js` |
| `news.js` | The line on the title and the panel about a newer version |
| `magic.js` | The look of spells |
| `map.js` | The large map and the small round one: the parchment, the town and the levels drawn on it, the signs and the key |
| `mist.js` | The mist, dust and heat of each level |
| `graphics.js`, `motion.js` | The graphics settings, and how much may move by itself |
| `gfx.js`, `fx.js` | Textures and materials, and everything that flies, glows and bursts |
| `audio.js` | All sound |
| `town.js` | The layout and buildings of Vessen |
| `crypt.js`, `ossuary.js` | The furnishing of the Undercroft and the Ossuary |
| `mine.js`, `forge.js` | The furnishing of the mines, the Foundry and the bell |
| `rooms.js` | The old storeroom, the workshops and the sleeping room of the smiths |
| `doorway.js`, `doorui.js` | Locks, and what can be tried at a closed door: how it fits the levels and fights here, and the two screens. The rules are in `pixel/approach.js` and `pixel/locks.js` |
| `figure.js`, `face.js` | People, armour and clothes |
| `models.js`, `looks.js` | The figures that are built from them, and how each class and race looks |
| `sculpt.js` | The tools that bodies, cloth and hair are shaped with |
| `beast.js` | Monsters |
| `risen.js` | The dead of the Ossuary, and the Sexton |
| `brothers.js` | The friars of the Quiet Room |
| `smelted.js` | Those of the Foundry: its workers, living and dead, and what is made of slag and fire |
| `stance.js` | The way people and monsters stand and strike |
| `builder.js` | The tools that every model and piece of scenery is made with |
| `props.js` | Furniture and scenery |
| `icons.js` | The pictures of items and people |
| `util.js` | Dice, and small calculations that everything uses |

`npm run build` also writes `THIRD-PARTY-NOTICES.txt` from the licenses of the installed packages, and puts the same text at the end of the 3D version. The pixel version has the license of its one font, La Belle Aurore, at its end.

## The web page

`npm run site` puts the choice of version, `build/choose.html`, at the address itself, the pixel game under `pixel/` and the 3D version under `3d/`. Each game is marked with `data-beside`, the way to the other one. With that mark, each offers the other version in place of "Quit", because a web page cannot close its own tab. A copy on disk has no mark and offers the file beside it as well as "Quit": see `pixel/other.js`. All three pages have the same origin, so they see the same saved games.

It also adds what only a web page needs: the lines in the head for a link that is shared, and a manifest for the home screen of a phone. `build/pictures.mjs` makes the pictures for both, without any package: `cover.png` from `docs/images/title.png`, without its buttons, and the two icons from the bell in that file. The bell in the tab, in `pixel/page.html`, has to be the same one, and a test compares them. `version.json` holds the released version, and an open page that is older offers to reload. The downloaded game stays one file.

The `Release` workflow publishes the page at <https://weirdave.github.io/The-Ninth-Bell/> with every release.

## The updater

A page cannot replace its own file, so the title screen only says that there is a newer version. `Update The Ninth Bell.bat` starts `updater.ps1`, and the `.command` file for macOS and the `.sh` file for Linux start `updater.sh`. Both updaters do the same:

1. It reads the version of the copy from `<meta name="version">`, which `build.mjs` writes into `The Ninth Bell.html`. A copy without it is older than every release.
2. It takes the ZIP and its `.sha256` from the latest release, by the names that the `Release` workflow gives them.
3. It checks the checksum, the paths, the files listed in `$Needed` or `needed`, and the version inside.
4. It copies the old files to `Previous version`, replaces them one by one, and puts them back if that fails. Other files in the folder are left alone.

In a git clone it runs `git pull --ff-only` instead. **A file that players need must be in the `cp` line of `release.yml`**, or an update will not bring it. `updater.sh` may use nothing newer than bash 3.2, which macOS comes with.

`test/updater.test.mjs` runs both updaters against a small local server. `updater.ps1` needs PowerShell, `updater.sh` needs bash and `unzip`, and its tests are skipped on Windows. The `Tests` workflow runs them on Linux, and a release waits for it. The `macOS` workflow runs them and the tests of the start files on a Mac. No release waits for that one, because GitHub sometimes has no Mac free, so look at its result after a change to these files.

## Releases

Nobody gives a release its number. A pull request with a change for players adds a note, `docs/releases/next/<name>.md`, or `<name>.fix.md` if it only corrects something. Its first line is `# ` and the title. A check refuses a pull request that changes the version or the built files.

After every merge, the `Release` workflow tests `main`. If notes wait, `build/release.mjs` makes the next version: a new second number if anything is new, and a new third one for corrections alone. The workflow builds the game, commits the version, the note and the built files to `main`, and publishes the ZIP, its `.sha256` and the note. If something else is merged while the tests run, the later run releases both as one version. Start the workflow by hand on `main` if a version is there but was not published.

`build/policy.mjs` gives every page a Content-Security-Policy, so that only its own script runs. `build/guide.mjs` writes `START HERE.html` for the ZIP from `build/guide.html` and the three guides in `docs/`.

### Several pull requests at once

1. Before you start, look at which files the open pull requests change. Two changes to the same part of the game belong in one.
2. Branch from the newest `main`, and keep to one idea.
3. Merge `main` into the branch only if GitHub reports a conflict. It is then a real one: read both sides and keep what both wanted.
4. Merge as soon as the checks are green. The `macOS` check only matters for the start files and the updater.

A version is lost if the files in `.github/workflows` change on `main` in the moment between its commit and its tag, because GitHub then refuses the tag. The workflow says so. The next version holds the same changes, and `build/note.mjs` adds the missing note to its own.
