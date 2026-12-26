# The Ninth Bell — Backlog

Only unfinished work belongs here. Finished work is in Git history and in `docs/releases/`.

Priorities: **P1** = blocking · **P2** = wanted · **P3** = future enhancement.

## The game

- **P2 — A layout for phones.** The game fits a phone held sideways, but the buttons are small and nothing zooms. It has not been tried on a real phone.
- **P2 — Classic rules that are still missing.** Saving throws are a percentage without a die that can be seen, and one number covers every kind of danger, where the classic rules have five. Enemies never lose their nerve: a morale roll with two six-sided dice, when half of them have fallen, would let some of them flee. Who moves first is rolled once for each fight and not for each round. Decide which of these make the game better before building them.
- **P3 — Rooms built around height.** Balconies along a wall, pits, and a third level. Bridges that can be walked under are left out, because two people could then stand on one square of the screen, which the pointer, the saved fights and the enemies do not allow for.
- **P3 — More spells, enemies and events.** Bring over the rest of the spells of the 3D version. Clerics could then choose their prayers as mages choose their spells.
- **P3 — Something that lasts between games.** At present only the number of games begun and finished is kept.
- **P3 — Companions with stories of their own.** People for hire have a line about themselves and short remarks on the way, but no quests.
- **P3 — Redraw the button pictures at the finer scale.** The pictures of actions, weapons and finds in `pixel/art.js` and `pixel/art-weapons.js` are still 13 by 13 letters with smoothed edges. Everything else was painted anew with twice as many dots in v4.0.0.

## Both versions

- **P2 — A start file for macOS.** The other projects have a double-click start file for Windows and one for macOS. This one has only `Play The Ninth Bell.bat`. Add `Play The Ninth Bell.command` (LF line endings, executable, full screen, its own browser profile) and one for the 3D version, include them in the release ZIP in `.github/workflows/release.yml`, and describe them in the README. They need a try on a Mac.
- **P3 — A release is lost if the workflow files change while it is being tested.** The `Release` workflow then gets "403 Resource not accessible by integration", and running it again does not help. It happened to v3.19.0, whose changes went out with v3.20.0. Make the workflow say so plainly, and let the next version carry the missing note.

## The 3D version

- **P3 — The test of the automatic pauses fails with `SEED=8`.** "each automatic pause obeys its own setting" in the tests of the 3D version passes with the usual seed and with 5, 11 and 21. It is not known whether the test or a pause is at fault.
- **P3 — Shorten the very long lines in `src/`.** About a third of the lines are longer than 200 characters and one in `src/ui.js` has over 6,000. Two sessions that touch the same line always conflict, and an error message points at a whole screenful. Do it one file at a time, only when no other session has unfinished work in that file, in a commit that changes nothing but line breaks. Start with `src/game.js`, `src/combat.js` and `src/ui.js`.
- **P3 — Move the inventory and shop out of `src/game.js`, and spells out of `src/combat.js`.** `src/game.js` holds the camera, input, saving, loot, the shop and quests; `src/combat.js` holds blows, enemy behaviour and every spell effect. Both can be cut the way `src/turns.js` and `src/tactics.js` already are. Remove the unused imports in `src/game.js`, `src/ui.js` and `src/tips.js` in the same pass.
- **P3 — A companion may end up standing in a wall after the tomb encounter.** One test run of the Ossuary encounters ended with a companion a step away from walkable floor, on the path of options 3, 3, 1 at `tomb`. It was seen once, before v1.2.1 changed how people walk round each other, and did not return with `SEED` 1 to 5.
- **P2 — Make the last two levels harder.** In simulated campaigns a party with two companions almost never loses anybody in the Foundry or against the Bellfounder, in either way of fighting, even with the hardier packs of v1.3.0. In a free-flowing fight the Bellfounder falls in well under a minute. Look at the damage and the phases of that fight first.
- **P3 — A reward for going on without resting.** Resting costs little, so most fights begin at full strength. A small bonus that grows with each fight and is lost at camp would make resting a decision.
- **P3 — Decide whether smashing a barrel or crate uses the action of a turn.** In a turn-based fight, setting fire to lamp oil does, and smashing an ordinary barrel does not.
