# The Ninth Bell — Backlog

Only unfinished work belongs here. Finished work is in Git history and in `docs/releases/`.

Priorities: **P1** = blocking · **P2** = wanted · **P3** = future enhancement.

## The game

- **P3 — The game on a real phone.** The layout for phones has only been tried in a browser that imitates one. Still to be seen: full screen and turning sideways on Android, and the edges of the picture on an iPhone.

## Both versions

- **P3 — The start files on ordinary computers.** They were tried on test machines only. Still to be seen: the question macOS asks when a downloaded `.command` file is opened for the first time, against the wording in the README and the manual, and the 3D version on a Linux computer with a graphics card.
- **P2 — An updater for macOS and Linux.** `updater.ps1` is for Windows. On other computers the game says how to put the new files in by hand. WaxFrame-Professional has `Update-WaxFrame.command` to start from. The steps on the screen are in `pixel/update.js`.
- **P3 — The 3D version does not say when there is a newer version.** The updater replaces it together with the pixel game, but only the title of the pixel game tells.
- **P3 — A release is lost if the workflow files change while it is being tested.** The `Release` workflow then gets "403 Resource not accessible by integration", and running it again does not help. It happened to v3.19.0, whose changes went out with v3.20.0. Make the workflow say so plainly, and let the next version carry the missing note.

## The 3D version

- **P3 — Two windows of the 3D version can save over each other.** Both write the same autosave, and the last one wins. The pixel game stops in the older window: see `elsewhere` in `pixel/view.js`.
- **P3 — The test of the automatic pauses fails with `SEED=8`.** "each automatic pause obeys its own setting" in the tests of the 3D version passes with the usual seed and with 5, 11 and 21. It is not known whether the test or a pause is at fault.
- **P3 — Shorten the very long lines in `src/`.** About a third of the lines are longer than 200 characters and one in `src/ui.js` has over 6,000. Two sessions that touch the same line always conflict, and an error message points at a whole screenful. Do it one file at a time, only when no other session has unfinished work in that file, in a commit that changes nothing but line breaks. Start with `src/game.js`, `src/combat.js` and `src/ui.js`.
- **P3 — Move the inventory and shop out of `src/game.js`, and spells out of `src/combat.js`.** `src/game.js` holds the camera, input, saving, loot, the shop and quests; `src/combat.js` holds blows, enemy behaviour and every spell effect. Both can be cut the way `src/turns.js` and `src/tactics.js` already are. Remove the unused imports in `src/game.js`, `src/ui.js` and `src/tips.js` in the same pass.
- **P3 — A companion may end up standing in a wall after the tomb encounter.** One test run of the Ossuary encounters ended with a companion a step away from walkable floor, on the path of options 3, 3, 1 at `tomb`. It was seen once, before v1.2.1 changed how people walk round each other, and did not return with `SEED` 1 to 5.
- **P2 — Make the last two levels harder.** In simulated campaigns a party with two companions almost never loses anybody in the Foundry or against the Bellfounder, in either way of fighting, even with the hardier packs of v1.3.0. In a free-flowing fight the Bellfounder falls in well under a minute. Look at the damage and the phases of that fight first.
- **P3 — A reward for going on without resting.** Resting costs little, so most fights begin at full strength. A small bonus that grows with each fight and is lost at camp would make resting a decision.
- **P3 — Decide whether smashing a barrel or crate uses the action of a turn.** In a turn-based fight, setting fire to lamp oil does, and smashing an ordinary barrel does not.
