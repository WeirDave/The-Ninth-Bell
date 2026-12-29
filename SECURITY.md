# Security Policy

## Reporting a vulnerability

If you find a security vulnerability in The Ninth Bell, **please report it privately** — do not open a public issue, since a public issue tips off potential attackers before a fix is out.

Use GitHub's **private vulnerability reporting**: go to the [Security tab](https://github.com/WeirDave/The-Ninth-Bell/security) and click **Report a vulnerability**. This opens a private channel visible only to the maintainer.

Please include:

- What the vulnerability is and where it lives (file / feature / version).
- Steps to reproduce, or a minimal proof of concept.
- The game version, which is in the name of the downloaded ZIP.

Confirmed issues are patched on a priority basis and credited in the release notes unless you ask otherwise.

## Supported versions

Only the **latest released version** is supported for security fixes. If you're running an older version, update before reporting.

## Scope and design notes

The Ninth Bell is a **single-player game in one HTML file** that runs from disk:

- It has no account, no server and no telemetry. It needs no internet connection.
- A copy opened from disk asks the GitHub API for the list of releases when it starts, at most once an hour. It only reads version numbers and the first line of each release note, and shows them as plain text. "Look for new versions", under "Settings" in each version, turns this off. The web page never asks GitHub. It reads the version number from a file at its own address, `version.json`, and offers to reload when that is newer.
- `Update The Ninth Bell` starts `updater.ps1` on Windows and `updater.sh` on macOS and Linux. It downloads the latest release from GitHub over HTTPS, compares it with its published SHA-256, refuses unsafe paths and links in the ZIP, and only then replaces the files of the game. The checksum lies beside the ZIP, so it shows a damaged download, not a compromised release.
- Saved games are kept in the browser's local storage. The start files give the game its own browser profile in a folder named `TheNinthBell`: in `%LOCALAPPDATA%` on Windows, `~/Library/Application Support` on macOS and `~/.local/share` on Linux.
- The most relevant classes of vulnerability are script injection through text the player types or through a saved game, and anything in the start files that runs a program other than the browser, and anything that makes the updater install something other than a release of this repository.

## Dependency tracking

three.js and the fonts are bundled into `The Ninth Bell 3D.html` at build time, and one of the fonts into `The Ninth Bell.html`. Their versions are in `package-lock.json`, and their licenses are in `THIRD-PARTY-NOTICES.txt`.
