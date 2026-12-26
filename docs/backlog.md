# The Ninth Bell — Backlog

Only unfinished work belongs here. Finished work is in Git history and in `docs/releases/`.

Priorities: **P1** = blocking · **P2** = wanted · **P3** = future enhancement.

## The game

- **P2 — A layout for phones.** The game fits a phone held sideways, but the buttons are small and nothing zooms. It has not been tried on a real phone.
- **P2 — A d20 that is seen to roll.** When a choice in a scene can go well or badly, a large twenty-sided die tumbles across the screen and lands on a number before the outcome is told. Every chance in `pixel/story.js` is a multiple of 5, so each is already an exact roll on a d20 (75 is 6 or more) and the odds need not change. The number needed is not shown before the choice is made. A click skips the roll. Attacks in fights could use a smaller die later.
- **P2 — Barrels that everybody can use.** In a fight only fire sets a barrel off, so a party without a mage has no use for one. Anybody beside a barrel could spend their action to kick it: it rolls in a straight line, bursts against the first person or wall, and leaves oil that burns when fire touches it. To be decided first: whether everybody can, or only the strong.
- **P2 — Platforms that look as high as they are.** The rooms of the fights already have steps and platforms, with +10% to hit from above and -10% from below, and nobody can climb more than a step at once. They are drawn only 3 and 6 dots high (`rise` in `pixel/ground.js`), so the floor looks flat. Give the sides a clear edge, darker stone and stairs that look like stairs, and say "High ground" when a raised square is pointed at. Drawing them much higher would hide the squares behind them; `test/pixel-ground.test.mjs` measures that.
- **P3 — Rooms built around height.** After the platforms can be seen: balconies along a wall, pits, and a third level. Bridges that can be walked under are left out, because two people could then stand on one square of the screen, which the pointer, the saved fights and the enemies do not allow for.
- **P3 — More spells, enemies and events.** Bring over the rest of the spells of the 3D version. Clerics could then choose their prayers as mages choose their spells.
- **P3 — Something that lasts between games.** At present only the number of games begun and finished is kept.
- **P3 — Companions with stories of their own.** People for hire have a line about themselves and short remarks on the way, but no quests.

- **P3 — A test of character creation failed once, with dice nobody wrote down.** "The page of every class, alone or with another" in `test/pixel-town.test.mjs` uses `Math.random`, and failed in one run on 2026-12-25. It passed with 420 fixed series of dice. Give the test its dice from `SEED`, so that a failure can be repeated.

## Both versions

- **P2 — A start file for macOS.** The other projects have a double-click start file for Windows and one for macOS. This one has only `Play The Ninth Bell.bat`. Add `Play The Ninth Bell.command` (LF line endings, executable, full screen, its own browser profile) and one for the 3D version, include them in the release ZIP in `.github/workflows/release.yml`, and describe them in the README. They need a try on a Mac.
- **P3 — A release is lost if the workflow files change while it is being tested.** The `Release` workflow then gets "403 Resource not accessible by integration", and running it again does not help. It happened to v3.19.0, whose changes went out with v3.20.0. Make the workflow say so plainly, and let the next version carry the missing note.
- **P3 — Show the version in the game.** The version appears only in the name of the ZIP, so a bug report cannot read it off the screen.

## The 3D version

- **P3 — Shorten the very long lines in `src/`.** About a third of the lines are longer than 200 characters and one in `src/ui.js` has over 6,000. Two sessions that touch the same line always conflict, and an error message points at a whole screenful. Do it one file at a time, only when no other session has unfinished work in that file, in a commit that changes nothing but line breaks. Start with `src/game.js`, `src/combat.js` and `src/ui.js`.
- **P3 — Move the inventory and shop out of `src/game.js`, and spells out of `src/combat.js`.** `src/game.js` holds the camera, input, saving, loot, the shop and quests; `src/combat.js` holds blows, enemy behaviour and every spell effect. Both can be cut the way `src/turns.js` and `src/tactics.js` already are. Remove the unused imports in `src/game.js`, `src/ui.js` and `src/tips.js` in the same pass.
- **P3 — A companion may end up standing in a wall after the tomb encounter.** One test run of the Ossuary encounters ended with a companion a step away from walkable floor, on the path of options 3, 3, 1 at `tomb`. It was seen once, before v1.2.1 changed how people walk round each other, and did not return with `SEED` 1 to 5.
- **P2 — Make the last two levels harder.** In simulated campaigns a party with two companions almost never loses anybody in the Foundry or against the Bellfounder, in either way of fighting, even with the hardier packs of v1.3.0. In a free-flowing fight the Bellfounder falls in well under a minute. Look at the damage and the phases of that fight first.
- **P3 — A reward for going on without resting.** Resting costs little, so most fights begin at full strength. A small bonus that grows with each fight and is lost at camp would make resting a decision.
- **P3 — Decide whether smashing a barrel or crate uses the action of a turn.** In a turn-based fight, setting fire to lamp oil does, and smashing an ordinary barrel does not.
