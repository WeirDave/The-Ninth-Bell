# The Ninth Bell — Backlog

Only unfinished work belongs here. Finished work is in Git history and in `docs/releases/`.

Priorities: **P1** = blocking · **P2** = wanted · **P3** = future enhancement.

- **P2 — A start file for macOS.** The other projects have a double-click start file for Windows and one for macOS. This one has only `Play The Ninth Bell.bat`. Add `Play The Ninth Bell.command` (LF line endings, executable, full screen, its own browser profile), include it in the release ZIP in `.github/workflows/release.yml`, and describe it in the README. It needs a try on a Mac.
- **P3 — Show the version in the game.** The version appears only in the name of the ZIP, so a bug report cannot read it off the screen.
- **P2 — A walk can jam against a bystander.** A character who walks straight into somebody standing on their route is pushed back every frame and never arrives, until another place is clicked. `path` in `src/world.js` does not know about people, and `separate` in `src/combat.js` does the pushing.
