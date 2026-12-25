# The Ninth Bell — AI assistant instructions

These apply to every AI coding assistant working in this repository. They carry
over the working rules of David's other projects (LensLedger, WD-Wireless-Tools,
WaxFrame-Professional), so that he does not have to repeat them. When something
is not covered here, check how those repositories do it before asking him. Their
`CLAUDE.md` files are in the folders beside this one.

## Rule zero — never commit real personal or company information

Never put real personal or workplace information into this project without
asking first and waiting for an answer. That means his employer's name, sites,
client or colleague names, work email, internal systems, file paths that reveal
any of these, and credentials.

It covers everything that persists: source, comments, story text, test data,
docs, screenshots, commit messages and release notes. Treat the repository as
public even while it is private, because history goes public with it. If unsure
whether something is traceable, leave it out and ask.

## Working with David

- He designs; the code is the assistant's responsibility. Do not ask a question
  that can only be answered by reading code. Make the call and say what was
  assumed.
- **Fix what is broken.** A defect found while working is fixed and released,
  not offered as a question. Ask only about what the game should do, and before
  anything that cannot be undone.
- **No silent deferral.** Everything asked for goes in, or the report says what
  did not and why. An idea he raises mid-task goes into `docs/backlog.md` in the
  same turn. That file is the only task list.
- Open design choices ship as settings with a sensible default.
- Use the names the game shows on screen. Do not coin labels.
- He dictates by voice, so read odd words in context.
- End each report by saying whether anything is needed from him.
- Show him the text of any GitHub issue or pull request reply before posting it.

## Project structure

```
src/                  Game source: plain JavaScript modules, three.js, one stylesheet
build/build.mjs       Bundles everything into "The Ninth Bell.html"
build/serve.mjs       Development server that rebuilds on every page load
test/*.test.mjs       Tests, run with Node's test runner
test/sim/             Loader and simulated play used by the tests and for balance
character pictures/   Reference pictures of the characters
docs/releases/        One release note per version (vX.Y.Z.md)
docs/backlog.md       Unfinished work
```

`README.md` says which source file holds what.

- The game must run offline from one HTML file opened from disk. No CDN, no
  network requests, no server.
- **`The Ninth Bell.html` and `THIRD-PARTY-NOTICES.txt` are built files that are
  committed.** Never edit them by hand. Run `npm run build` after any change to
  `src/`, `build/`, `LICENSE` or the packages, and commit the result with it.
- Saved games from every released version must keep loading.
- The rules are described as classic tabletop rules. Do not name a published
  game or its publisher.
- `.bat` files need CRLF line endings, and inside an `if` block no `echo` line
  may end in a colon or contain an unescaped parenthesis.
- Comments record why something is the way it is or what breaks if it changes.
  They do not restate the code. Search the tests for a comment's text before
  deleting it.

## Verifying a change

Run `npm ci` once in a new worktree, then `npm test`. All tests must pass before
a commit. They take about two minutes.

A new behaviour or a fixed defect gets a test that would fail without it.

Open a browser only for changes to CSS or layout. Use the `ninthbell-test`
configuration in `.claude/launch.json` (port 5191), never port 5190, which is
his own. Stop it afterwards. Prefer reading text and computed styles to taking
screenshots, which use up his allowance.

## Several sessions at once

Other sessions are often working in this repository. Work in a worktree branched
from `origin/main`, and leave other sessions' worktrees and branches alone.

`main` is the only long-lived branch. Do not open pull requests from a local
session. To land work:

1. Commit, then `git fetch` and `git rebase origin/main`.
2. `The Ninth Bell.html` will conflict if another session landed first. Do not
   merge it. Resolve the source files, take either copy of the built file, and
   run `npm run build`.
3. Run `npm test` again, then `git push origin HEAD:main`. If the push is
   rejected, start again at step 1. Never force-push `main`.
4. Run `git pull --ff-only` in the primary folder, `The Ninth Bell`, because
   that is the copy he plays. If it has uncommitted changes or has diverged,
   stop and tell him.

Commit only the paths that belong to the task. The stash is shared between
worktrees, so do not use a bare `git stash`.

At the start of a session, run `git worktree prune -v` and compare
`git worktree list` with the folders in `.claude/worktrees/`. Report leftovers;
remove one only when it is certain that no session is using it and that `main`
has all of its commits.

Temporary files go in the session's scratchpad, never in the repository, on the
Desktop or in Downloads.

## Releases

**Every fix or feature that changes the game is released when it is done,
without asking.** He plays what is published. Changes to docs, tests or
workflows alone are pushed without a release.

Versions are `MAJOR.MINOR.PATCH`: MAJOR for a new edition of the game, MINOR for
new features, PATCH for fixes and small improvements. `package.json` is the
source of truth.

1. Take the current version from `origin/main`, not from the worktree, then run
   `npm version X.Y.Z --no-git-tag-version`. This updates `package-lock.json`
   too.
2. Write `docs/releases/vX.Y.Z.md`.
3. Update `README.md` if it describes something that changed.
4. Build, test, commit and land it on `main` as described above. If another
   session took the version number, move to the next one and rename the note.
5. The `Release` workflow sees a version without a tag, runs the tests, tags the
   commit, and publishes the ZIP, its `.sha256` and the note. **Do not tag or
   run `gh release create` by hand.** It publishes nothing if a test fails or the
   note is missing.
6. Wait for the workflow to finish and confirm the release has both files. Then
   report the version, one line on what changed, and the link.

The `.sha256` file lets a download be checked. The "Source code" archives beside
it are added by GitHub and are not the packaged game.

### Commit subject

```
The Ninth Bell vX.Y.Z — short summary of what changed
```

A commit that does not release uses a plain summary without a version.

### Release note

Written for whoever downloads the game: third person, facts only. No "I", "we"
or "you", nothing about who reported something or how it was found, no
screenshots or conversations mentioned, no apologies or jokes.

- First line: `# ` and a one-line summary, without the version, which GitHub
  already shows.
- `## What changed`, grouped by area of the game. Lead each line with what the
  player notices. For a new control, give its place, its exact label in quotes
  and its default.
- `## Verified`: the test result, and a browser check only if CSS changed.
- `## Files changed`.

`docs/releases/v1.0.1.md` predates this layout and is kept as published.
