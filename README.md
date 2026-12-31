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
Hire up to three companions at the inn, improve your weapons at the forge, and hear what the townspeople know.
</td>
<td width="50%" valign="top">
<img src="docs/images/halls.png" alt="A torchlit hall under the abbey, seen in first person"><br>
<b>Walk the halls by torchlight</b><br>
Six levels in first person, with traps, locked chests, hidden doors and notes from people who did not get out.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/images/fight.png" alt="A turn-based fight in a chapel, with statues, an altar and a bell"><br>
<b>Fight turn by turn</b><br>
Take cover behind tombs, kick oil barrels, set webs alight, and break the bell's seal before more of the dead rise.
</td>
<td width="50%" valign="top">
<img src="docs/images/conversation.png" alt="A conversation with Joss Tully, the innkeeper"><br>
<b>Talk your way through</b><br>
A roll of the dice decides whether it works. At the end there is a last choice, and the kinder ways out open only to those who found something on the way.
</td>
</tr>
</table>

## Highlights

- **A new dungeon in every game.** The levels are made fresh each time.
- **Six races, six classes, and eight pairs of classes** for characters who want to be two things at once.
- **Classic tabletop rules**, with the dice rolling where you can see them.
- **18 spells, 4 cantrips and 10 prayers** to choose from, and a tree of seven talents for every class.
- **33 weapons**, each with its own reach, damage and character.
- **Companions with stories of their own**, which are found on the levels below and can end in two ways.
- **Something carries over.** A finished game leaves a find behind for the next one.
- **Mouse, keyboard or touch.** It plays on a phone held sideways, too.

This list is about the pixel version. [The 3D version](#the-3d-version) differs.

> **Content:** the story deals with the death of children, with grief, and with violence by and against the undead. The 3D version shows a little blood.

## Quick Start

### In the browser

Open **[weirdave.github.io/The-Ninth-Bell](https://weirdave.github.io/The-Ninth-Bell/)**, choose "Pixel version" or "3D version", and then "New game". Nothing is installed. It is always the latest release.

### From the download, without internet

1. Download the ZIP from the [latest release](https://github.com/WeirDave/The-Ninth-Bell/releases/latest).
2. Extract it to any folder. `START HERE.html` in it says how to start on each system, and holds the whole manual for reading offline.
3. Open the start file for the system. The game opens full screen in its own window.
   - **Windows:** double-click **Play The Ninth Bell.bat**. If a message says "Windows protected your PC", click "More info" and "Run anyway". If Smart App Control blocks the file, open **The Ninth Bell.html** instead.
   - **macOS:** double-click **Play The Ninth Bell.command**. The first time, macOS refuses to open it, because Apple has not checked it. Close the message with "Done", open "System Settings", then "Privacy & Security", and click "Open Anyway" near the bottom. The button is there for about an hour after the first try. macOS may then ask for the password of the Mac, and once more whether to open it.
   - **Linux:** right-click **Play The Ninth Bell.sh** and choose "Run as a Program", or run it in a terminal.

On any other device, open **The Ninth Bell.html** in a browser.

A downloaded copy says on its title screen when a newer version is out. **Update The Ninth Bell**, in the same folder, installs it: the `.bat` file on Windows, `.command` on macOS and `.sh` on Linux. More about it is [in the manual](docs/user-manual.md#updating).

> **Saved games stay where they were made.** The web page, the start file and an opened HTML file each keep their own. The game saves by itself after every action. "Backup", under "Settings", [keeps a copy in a file](docs/user-manual.md#backup) and moves a game from one to another.

New to games like this? The **[Getting Started guide](docs/getting-started.md)** goes from the title screen to the first won fight, and [explains words](docs/getting-started.md#words-worth-knowing) such as "cantrip" or "saving throw".

## Controls

| In the halls | | In a fight | |
|---|---|---|---|
| `W` `A` `S` `D`, arrows, or click | Walk and turn | `W` `A` `S` `D` and `F`, or click | Move |
| `F` | Use what is in front | `1` to `9` | Choose an action |
| `Space` | Jump | `G` | Defend |
| `M` | Map | `Space` | End the turn |
| `J` | Journal | `Esc` | Go back, or menu |
| `Home` | Menu | `F1` to `F4`, or arrows | Choose a person |

Every key is listed in the [User Manual](docs/user-manual.md#keys-and-controls).

## Documentation

| Document | What is in it |
|---|---|
| **[Getting Started](docs/getting-started.md)** | Your first hour: a character, a party and the first fight |
| **[User Manual](docs/user-manual.md)** | Everything the game can do, with tables of classes, weapons, spells and talents |
| **[The 3D Version](docs/3d-version.md)** | How to play the 3D version, which has its own controls and rules |
| **[Development](docs/development.md)** | How to build and test the game, and what each source file does |
| **[Releases](https://github.com/WeirDave/The-Ninth-Bell/releases)** | What changed in each version |

## The 3D Version

The game exists a second time, in 3D and seen from above. It began as an isometric campaign, up to version 1.5.0, and still loads the saves from then. It tells the same story, but it is a game of its own:

| | Pixel version | 3D version |
|---|---|---|
| **Played with** | Mouse, keyboard or touch | Mouse and keyboard |
| **Fights** | Turn by turn | Turn by turn, or without stopping |
| **Classes** | 6, and 8 pairs of classes | 6, and 8 pairs of classes |
| **Weapons** | 33 | 34 |
| **Talents** | 44 | 44 |
| **Hit points and experience** | Higher hit points, quicker levels | As in the older tabletop rules |

A party can go from one version to the other and back, with its levels, talents, things, gold and story. See [Changing between the versions](docs/user-manual.md#changing-between-the-versions).

Use the start file with "3D" in its name, or choose "3D version" [in the browser](https://weirdave.github.io/The-Ninth-Bell/). See [The 3D Version](docs/3d-version.md).

## Privacy

There is no account, no telemetry and no server. Saved games stay on your own device, and in a [folder](docs/user-manual.md#the-save-folder) of your own if you choose one. The "Log" in the dev tools, which is for testing and off until it is switched on, also stays there. "Report a problem" writes the last part of what happened and the saved games to a file in your downloads. The form that it opens gets the version, the browser and the last error. Nothing is published until you submit it.

The web page asks only its own address whether a newer version is there. The downloaded game works without the internet. It uses it for one thing: when it starts, at most once an hour, it asks GitHub whether there is a newer version. No information about the player or the game is sent with the question. "Look for new versions", under "Settings" in each version, turns it off.

## Help and Support

- Start with the [User Manual](docs/user-manual.md), and its section on [problems and solutions](docs/user-manual.md#problems-and-solutions).
- Found something broken? [Open an issue](https://github.com/WeirDave/The-Ninth-Bell/issues) with the version number, which is at the lower right of the "Settings" screen. "Report a problem" under "Help" in the game opens the form and saves a log to your downloads. Drag that file into the box "Log file" of the form.
- For a security problem, see the [Security Policy](SECURITY.md).

## License

Released under the [MIT License](LICENSE). © R David Paine III.

The pixel version includes one font, and the 3D version includes three.js and five fonts. They keep their own licenses. See [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

This is an independent project. It is not affiliated with, or endorsed by, the publisher of any tabletop game.

---

<div align="center">

**The bell is still ringing. [Go and stop it.](https://weirdave.github.io/The-Ninth-Bell/)**

Made by [WeirDave](https://github.com/WeirDave).

</div>
