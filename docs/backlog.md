# The Ninth Bell — Backlog

Only unfinished work belongs here. Finished work is in Git history and in `docs/releases/`.

Priorities: **P1** = blocking · **P2** = wanted · **P3** = future enhancement.

## The game

- **P3 — The game on a real phone.** The layout for phones has only been tried in a browser that imitates one. Still to be seen: full screen and turning sideways on Android, and the edges of the picture on an iPhone.
- **P3 — "Full screen" with a mouse.** The page asks the browser for it as it should, but the change to a full screen and back has not been seen on an ordinary computer.
- **P3 — "Go back to the rope" after the window was closed.** The button on the last page is gone once the game is closed there. The state before the choice would have to be kept in the saved game.
- **P3 — A cleric alone.** In simulated campaigns a cleric without companions never wins the last fight at the first try, and on "Stronger" some of them do not finish at all.
- **P3 — Weak rewards.** Bell bronze for clerics and mages, the Boots of the Short Way and the talent "Nobody Was Here" change the outcome of fights least.
- **P3 — Gold that is left over.** A party can finish with up to about 1,400 gold and nothing to spend it on.
- **P3 — Tests that depend on their dice.** With `SEED=12` two tests fail and with `SEED=21` one, in `pixel-tales` and `pixel-thief`. The numbers they start from need a wider choice, not the game.

## Both versions

- **P3 — The start files on ordinary computers.** They were tried on test machines only. Still to be seen: the question macOS asks when a downloaded `.command` file is opened for the first time, against the wording in the README and the manual, and the 3D version on a Linux computer with a graphics card.
- **P2 — An updater for macOS and Linux.** `updater.ps1` is for Windows. On other computers the game says how to put the new files in by hand. WaxFrame-Professional has `Update-WaxFrame.command` to start from. The steps on the screen are in `pixel/update.js`.
- **P3 — The 3D version does not say when there is a newer version.** The updater replaces it together with the pixel game, but only the title of the pixel game tells.

## The 3D version

- **P3 — Shorten the very long lines in `src/`.** About a third of the lines are longer than 200 characters and one in `src/ui.js` has over 6,000. Two sessions that touch the same line always conflict, and an error message points at a whole screenful. Do it one file at a time, only when no other session has unfinished work in that file, in a commit that changes nothing but line breaks. Start with `src/game.js`, `src/combat.js` and `src/ui.js`.
- **P3 — Move the inventory and shop out of `src/game.js`, and spells out of `src/combat.js`.** `src/game.js` holds the camera, input, saving, loot, the shop and quests; `src/combat.js` holds blows, enemy behaviour and every spell effect. Both can be cut the way `src/turns.js` and `src/tactics.js` already are. Remove the unused imports in `src/game.js`, `src/ui.js` and `src/tips.js` in the same pass.
- **P2 — The bells over the doors.** In the pixel game a small bell in a room tolls and brings more of the dead until it is struck. The 3D version tells the same story but has no such bells in its fights. The texts that speak of them are left out or changed in `src/saga.js`, in `ELSEWHERE`.
- **P2 — Make the last two levels harder.** In simulated campaigns a party of three almost never loses anybody in the Foundry or against the Bellfounder, in either way of fighting, even with the hardier packs of v1.3.0. In a free-flowing fight the Bellfounder falls in well under a minute. Look at the damage and the phases of that fight first. Since v4.31.0 a party can have four people, which makes this more pressing.
- **P3 — Blessings after half the pay.** The 3D version halves the pay for "Keep half" as the pixel game does, but blessings do not become free after the first.
- **P3 — The goal line of the last levels.** The pixel game no longer says more than the party knows. The line and the marker in `src/story.js` still do.
- **P3 — A reward for going on without resting.** Resting costs little, so most fights begin at full strength. A small bonus that grows with each fight and is lost at camp would make resting a decision.
- **P3 — Decide whether smashing a barrel or crate uses the action of a turn.** In a turn-based fight, setting fire to lamp oil does, and smashing an ordinary barrel does not.
