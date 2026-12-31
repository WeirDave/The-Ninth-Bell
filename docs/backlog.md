# The Ninth Bell — Backlog

Only unfinished work belongs here. Finished work is in Git history and in `docs/releases/`.

Priorities: **P1** = blocking · **P2** = wanted · **P3** = future enhancement.

## The game

- **P3 — The game on a real phone.** The layout for phones has only been tried in a browser that imitates one. Still to be seen: full screen and turning sideways on Android, and the edges of the picture on an iPhone.

- **P3 — Seasonal updates.** Clothes and decorations for a time of the year, such as red caps in December, that go away again afterwards. The red cap with a white bobble that gnomes wore up to v4.48.5 can be taken from there (`gnomeCap` in `pixel/figures.js`).

- **P2 — The pixel version plays like a console game.** The two versions share the best of each other's scenes and content, and differ in how they look and in how they are controlled. The pixel version is to lean on the keys, with less need for the mouse. A cursor is on a button wherever the keys are used, and `F` or `Enter` and `Esc` mean "yes" and "back". In a fight, `W` `A` `S` `D` walk, and the arrows and `F1` to `F4` choose. Ideas for more: menus and shops as lists that the arrows run through, and a gamepad.

- **P3 — Experience for a lock.** At a table, only the thief who picks a lock gains the experience for it. Here the whole party gains it, because one player leads all four and nobody comes or goes. To be decided whether the thief should gain more than the others.

## Both versions

- **P3 — The start files on a real Mac and on Linux.** They were tried on test machines only. The steps for the first start on macOS follow the guide that Apple publishes, but nobody has seen them on a Mac. The 3D version has not been tried on a Linux computer with a graphics card.
- **P2 — The same content in both versions.** The two should differ only in how they are presented and controlled, and both follow the rules of the pixel version. Classes, talents and everything that can be carried are the same since v4.119.0, and a party can travel. The people at the inn are made in the same way since v4.122.0, and a new game has the same numbers since v4.124.0. Which enemies there are, the levels and the encounters still differ.
- **P2 — The potions of the 3D version in the pixel version.** The 3D version has seven: healing, strong healing, great strength, speed, invisibility, an antidote and fire resistance. The pixel version has healing potions only, so Pell has little on his shelf. To be decided: which of them suit its fights, their prices, and how they fit on the bar.
- **P2 — The locks of the 3D version.** They still show for each number whether it is right. The pixel version has a hidden code since v4.85.0, where a guess only tells how many numbers are right and how many are misplaced. The 3D version takes over the rules of `pixel/locks.js`, and `src/locks.js` goes.
- **P2 — What Vessen thinks of the party, in the 3D version.** The pixel version has it: `pixel/standing.js`, and `fx.fame`, `fx.mark`, `liked` and `wary` in `pixel/story.js`. The 3D version leaves all of these out.
