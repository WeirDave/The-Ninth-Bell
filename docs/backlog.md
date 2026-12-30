# The Ninth Bell — Backlog

Only unfinished work belongs here. Finished work is in Git history and in `docs/releases/`.

Priorities: **P1** = blocking · **P2** = wanted · **P3** = future enhancement.

## The game

- **P3 — The game on a real phone.** The layout for phones has only been tried in a browser that imitates one. Still to be seen: full screen and turning sideways on Android, and the edges of the picture on an iPhone.

- **P3 — Seasonal updates.** Clothes and decorations for a time of the year, such as red caps in December, that go away again afterwards. The red cap with a white bobble that gnomes wore up to v4.48.5 can be taken from there (`gnomeCap` in `pixel/figures.js`).

- **P2 — The pixel version plays like a console game.** The two versions share the best of each other's scenes and content, and differ in how they look and in how they are controlled. The pixel version is to lean on the keys, with less need for the mouse. A cursor is on a button wherever the keys are used, and `F` or `Enter` and `Esc` mean "yes" and "back". In a fight, `W` `A` `S` `D` walk, and the arrows and `F1` to `F4` choose. Ideas for more: menus and shops as lists that the arrows run through, and a gamepad.

- **P3 — Experience for a lock.** At a table, only the thief who picks a lock gains the experience for it. Here the whole party gains it, because one player leads all four and nobody comes or goes. To be decided whether the thief should gain more than the others.

- **P2 — Choices that change how the party is seen.** Choices already cost or earn hit points, gold, experience, blessings and items, some are remembered later, and four endings depend on the last one. There is no alignment that changes with them: the pixel version has none, and in the 3D version it is chosen once and has no effect on the story. To be decided: whether kind and cruel, honest and dishonest choices add up over a game, whether that is shown to the player, and what it changes, such as prices, greetings, who joins at the inn, and the last pages.

## Both versions

- **P3 — The start files on a real Mac and on Linux.** They were tried on test machines only. The steps for the first start on macOS follow the guide that Apple publishes, but nobody has seen them on a Mac. The 3D version has not been tried on a Linux computer with a graphics card.
- **P2 — The same content in both versions.** The two should differ only in how they are presented and controlled, and both follow the rules of the pixel version. Classes, talents, items, enemies and levels still differ.
- **P2 — The locks of the 3D version.** They still show for each number whether it is right. The pixel version has a hidden code since v4.85.0, where a guess only tells how many numbers are right and how many are misplaced. The 3D version takes over the rules of `pixel/locks.js`, and `src/locks.js` goes.
- **P3 — One party for both versions.** A party that was made in one version can go on in the other. It needs the same content in both first, at least for everything a character can be, know or carry.
