<div align="center">

# The Ninth Bell

**Something is ringing under the abbey, and the dead are walking home.**

A pixel-art dungeon game for one player. Create a character, hire a party in a snowbound town,<br>
and go down to silence a bell that should not be there.

[![Latest Release](https://img.shields.io/github/v/release/WeirDave/The-Ninth-Bell?style=for-the-badge&color=7a4fb5)](https://github.com/WeirDave/The-Ninth-Bell/releases/latest)
[![Tests](https://img.shields.io/github/actions/workflow/status/WeirDave/The-Ninth-Bell/release.yml?branch=main&style=for-the-badge&label=Tests)](https://github.com/WeirDave/The-Ninth-Bell/actions/workflows/release.yml)
[![License](https://img.shields.io/github/license/WeirDave/The-Ninth-Bell?style=for-the-badge)](LICENSE)
[![Sponsor](https://img.shields.io/badge/Sponsor-%E2%9D%A4-ea4aaa?style=for-the-badge)](https://github.com/sponsors/WeirDave)

![Runs offline](https://img.shields.io/badge/runs-offline-5fa970?style=flat-square)
![No account](https://img.shields.io/badge/account-none-5fa970?style=flat-square)
![No telemetry](https://img.shields.io/badge/telemetry-none-5fa970?style=flat-square)
![One HTML file](https://img.shields.io/badge/size-one%20HTML%20file-6b7280?style=flat-square)

### [▶ Play it in your browser](https://weirdave.github.io/The-Ninth-Bell/)

[Getting Started](docs/getting-started.md) · [User Manual](docs/user-manual.md) · [Download](https://github.com/WeirDave/The-Ninth-Bell/releases/latest) · [Report a Bug](https://github.com/WeirDave/The-Ninth-Bell/issues)

<img src="docs/images/title.png" width="820" alt="The title screen: the great bell on its beam above the snowy town of Vessen at night, with the moon, and the abbey glowing on the hill">

</div>

---

## The Story

For three hundred years, the eight bells of the abbey told the town of Vessen when to get up, when to pray and when to go to bed. Now a ninth one is ringing, somewhere underneath, and the graves are opening. The town has sent for help. You are the help.

## What You Do

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/images/town.png" alt="The street of Vessen, with the forge, the inn, the shop, the school, the chapel and the abbey gate"><br>
<b>Gather a party in Vessen</b><br>
Hire up to three people at the inn, get better weapons at the forge, and find out what the town knows.
</td>
<td width="50%" valign="top">
<img src="docs/images/halls.png" alt="A torchlit hall under the abbey, seen in first person"><br>
<b>Walk the halls by torchlight</b><br>
Six levels, seen through your own eyes, with traps, locked chests, hidden doors and notes from people who didn't get out.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/images/fight.png" alt="A turn-based fight in a chapel, with statues, an altar and a bell"><br>
<b>Fight turn by turn</b><br>
The enemies wait while you think. Take cover behind tombs, kick oil barrels, set webs on fire, and break the bell's seal before more of the dead rise.
</td>
<td width="50%" valign="top">
<img src="docs/images/conversation.png" alt="A conversation with Joss Tully, the innkeeper"><br>
<b>Talk your way through</b><br>
The dice decide whether it works. There's a last choice at the end, and you only get the kinder ways out if you found something on the way.
</td>
</tr>
</table>

## New to This Kind of Game

You don't need to know anything about dice, spells or dungeons. You lead a small team, everybody in it has a job, and the game does all of the maths. A practice fight teaches you the basics, and "Suggest" shows you a good move whenever you're stuck, and tells you why.

**[Getting Started](docs/getting-started.md)** takes you from the title screen to your first win, one click at a time.

## Highlights

- **A different dungeon in every game.** The levels are made fresh each time.
- **Six races, six classes, and eight pairs of classes** if you want to be two things at once.
- **Classic tabletop rules**, with the dice rolling where you can see them.
- **18 spells, 4 cantrips and 10 prayers** to choose from, and a tree of seven talents for every class.
- **33 weapons**, each with its own reach, damage and character.
- **The people you hire have stories of their own.** You run into those on the levels below, and each can end in two ways.
- **You leave something behind.** Finish a game, and one of your finds turns up in the next one.
- **Mouse, keyboard or touch.** You can play it on a phone held sideways, too.

This list is about the pixel version. [The 3D version](#the-3d-version) is a bit different.

> **Content:** the story deals with the death of children, with grief, and with violence by and against the undead. The 3D version shows a little blood.

## Quick Start

### In the browser

This is the easiest way. There's nothing to install, and you always get the latest version.

1. Open **[weirdave.github.io/The-Ninth-Bell](https://weirdave.github.io/The-Ninth-Bell/)**.
2. Choose "Pixel version". (If you'd rather have 3D, choose "3D version".)
3. Click "New game".

### From the download, without internet

1. Download the ZIP from the [latest release](https://github.com/WeirDave/The-Ninth-Bell/releases/latest).
2. Extract the whole thing to any folder.
3. Open the start file for your computer. The game opens full screen in its own window.
   - **Windows:** double-click **Play The Ninth Bell.bat**. If you see "Windows protected your PC", click "More info" and "Run anyway". If Smart App Control blocks the file, open **The Ninth Bell.html** instead.
   - **macOS:** double-click **Play The Ninth Bell.command**. The first time, macOS won't open it, because Apple hasn't checked it. Close the message with "Done", open "System Settings", then "Privacy & Security", and click "Open Anyway" near the bottom. The button is only there for about an hour after you try. macOS may then ask for the password of your Mac, and once more whether you're sure.
   - **Linux:** right-click **Play The Ninth Bell.sh** and choose "Run as a Program", or run it in a terminal.

On anything else, open **The Ninth Bell.html** in a browser. `START HERE.html` in the same folder has all of this and the whole manual, so you can read it offline.

**Updating.** The title screen tells you when there's a newer version. Run **Update The Ninth Bell** in the same folder to get it: `.bat` on Windows, `.command` on macOS and `.sh` on Linux. There's more [in the manual](docs/user-manual.md#updating).

> **Your saved games stay where you made them.** The game saves by itself after every action, but the web page, the start file and an HTML file you opened each keep their own. To move a game from one to another, or just to keep a copy, use ["Backup"](docs/user-manual.md#backup) under "Settings".

## Controls

You can play the whole game with the mouse. If you prefer keys, these are the ones you'll use most:

| In the halls | | In a fight | |
|---|---|---|---|
| `W` `A` `S` `D`, arrows, or click | Walk and turn | `W` `A` `S` `D` and `F`, or click | Move |
| `F` | Use what's in front of you | `1` to `9` | Choose an action |
| `Space` | Jump | `G` | Defend |
| `M` | Map | `Space` | End the turn |
| `B` | Spells left, and whether to rest | `L` | What has happened |
| `J` | Journal | `Esc` | Go back, or menu |
| `Home` | Menu | `F1` to `F4`, or arrows | Choose a person |

All of them are in the [User Manual](docs/user-manual.md#keys-and-controls).

## Documentation

| Document | What's in it |
|---|---|
| **[Getting Started](docs/getting-started.md)** | **Start here if you're new.** Your first hour, one click at a time |
| **[User Manual](docs/user-manual.md)** | For looking things up: everything the game can do, with tables of classes, weapons, spells and talents |
| **[The 3D Version](docs/3d-version.md)** | How to play the 3D version, which has its own controls and rules |
| **[Development](docs/development.md)** | How to build and test the game, and what each source file does |
| **[Releases](https://github.com/WeirDave/The-Ninth-Bell/releases)** | What changed in each version |

## The 3D Version

There's a second version, in 3D and seen from above. It's the older one. It began as a campaign of its own, up to version 1.5.0, and it still loads your saves from then. The story is the same, but it plays differently:

| | Pixel version | 3D version |
|---|---|---|
| **Played with** | Mouse, keyboard or touch | Mouse and keyboard |
| **Fights** | Turn by turn | Turn by turn, or without stopping |
| **Classes** | 6, and 8 pairs of classes | 6, and 8 pairs of classes |
| **Weapons** | 33 | 34 |
| **Talents** | 44 | 44 |

You can take your party from one version to the other and back, with their levels, talents, things, gold and story. See [Changing between the versions](docs/user-manual.md#changing-between-the-versions).

Use the start file with "3D" in its name, or choose "3D version" [in the browser](https://weirdave.github.io/The-Ninth-Bell/). How it plays is in [The 3D Version](docs/3d-version.md).

## Privacy

**No account, no telemetry, no server.** Your saved games stay on your own device, and in a [folder](docs/user-manual.md#the-save-folder) of your own if you choose one. The dev tools have a "Log" for testing. It's off until you switch it on, and it stays on your device too. "Report a problem" saves a log and your saved games to a file in your downloads, and opens a form with your version, your browser, the last error and the last few things that happened in it. Nothing is published until you submit the form.

**The game uses the internet for one thing: to look for a newer version.** The web page asks its own address. The downloaded game asks GitHub when it starts, at most once an hour. Nothing about you or your game is sent with it. To turn it off, use "Look for new versions" under "Settings", in each version. The downloaded game works without the internet.

## Help and Support

- **If you're stuck,** the [User Manual](docs/user-manual.md) has a section on [problems and solutions](docs/user-manual.md#problems-and-solutions).
- **If something is broken,** [tell me about it](https://github.com/WeirDave/The-Ninth-Bell/issues), and include the version number. It's at the lower right of the "Settings" screen. "Report a problem" under "Help" in the game opens the form and saves a log to your downloads. Please drag that file into the box "Log file".
- **For a security problem,** see the [Security Policy](SECURITY.md).

## License

Released under the [MIT License](LICENSE). © R David Paine III.

The pixel version includes one font, and the 3D version includes three.js and five fonts. They keep their own licenses. See [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

This is an independent project. It is not affiliated with, or endorsed by, the publisher of any tabletop game.

---

<div align="center">

**[Check it out](https://weirdave.github.io/The-Ninth-Bell/) and [tell me what you think](https://github.com/WeirDave/The-Ninth-Bell/issues).**

Made by [WeirDave](https://github.com/WeirDave).

</div>
