# The 3D Version

Up to version 1.5.0, The Ninth Bell was a single-player campaign with an isometric 3D view. That game is still included. Games saved with version 1.5.0 or earlier continue here.

It tells the same story as the pixel game, with one main character and companions instead of a party that is made at the start. Each game has its own saves, but a party can go [from one to the other](user-manual.md#changing-between-the-versions) and back. Its guides are [Getting Started](getting-started.md) and the [User Manual](user-manual.md).

New to such games? [Words worth knowing](getting-started.md#words-worth-knowing) explains the usual words, such as "class", "level", "hit points" and "undead". Some of them work differently here: see [Words that differ here](#words-that-differ-here).

---

## Contents

- [Starting it](#starting-it)
- [Controls](#controls)
- [Two ways to fight](#two-ways-to-fight)
- [The party](#the-party)
- [Below the abbey](#below-the-abbey)
- [Vessen](#vessen)
- [Settings](#settings)
- [Saved games](#saved-games)
- [Words that differ here](#words-that-differ-here)

---

## Starting it

This version needs a mouse and a keyboard. It cannot be played by touch; the pixel version can.

| Where | How |
|---|---|
| **Windows** | Double-click `Play The Ninth Bell 3D.bat` in the extracted ZIP. |
| **macOS** | Double-click `Play The Ninth Bell 3D.command` in the extracted ZIP. The [first time](user-manual.md#starting-the-game), macOS has to be told to open it. |
| **Linux** | Run `Play The Ninth Bell 3D.sh` in the extracted ZIP. |
| **Any computer** | Open `The Ninth Bell 3D.html` in a browser. |
| **Web page** | Open [weirdave.github.io/The-Ninth-Bell](https://weirdave.github.io/The-Ninth-Bell/) and choose "3D version". |

"Pixel version" on the title screen and in the pause menu leads to the other version, and the party can come along. See [Changing between the versions](user-manual.md#changing-between-the-versions).

While the game loads, a bell swings on the screen, and a bar counts how much of the graphics is ready. Some browsers prepare the graphics again on every visit, which can take longer on some computers.

A new game tells the story first, and then asks for a character. "Choose for me" makes a whole character at once, and the choices that suit a first game are marked "Recommended". Before "Begin", the game lists everything that can be lost for good.

The first arrival in Vessen opens with a view of the whole town. Any key or click skips it.

A computer without a saved setting for "Graphics" gets one when the title first appears, from the time that a few pictures take. It can be changed at any time.

---

## Controls

The same list is in the game, under "How to play". All of it but the mouse, `Escape`, `Alt` and `Shift` can be changed under "Settings", "Keys".

| Key | What it does |
|---|---|
| Left click | Move, attack, talk, open, pick up |
| Right click | Use the chosen skill or spell at the pointer |
| `F1` to `F4`, or a portrait | Choose which character to command |
| `1` to `9` | Use a skill or spell from the bar |
| `W` `A` `S` `D`, or the arrow keys | Walk |
| `T`, with `Shift` for the one before | Mark the next enemy |
| `Y`, with `Shift` for the one before | Mark the next person or object |
| `Enter` | Act on what is marked: attack, talk, open or pick up |
| `E` | Pick up everything nearby |
| `Q` | Drink a healing potion |
| `F` | Defend, in a turn-based fight |
| `N` | Let the character choose the rest of a turn |
| `X` | Change to the weapon in reserve |
| `Z` | Change the attack style |
| `G` | Tell the companions to wait or follow |
| `R` | Make camp |
| `Space` | End the turn. In free-flowing fights and outside fights, pause or carry on. |
| `Space` + drag | Move the view |
| `Shift` + click | Turn or attack without moving |
| `I` `B` `M` `J` | Inventory, spells, map, journal |
| `L` | Show or hide item names |
| `Alt` | Hold to name everything nearby that can be used |
| Mouse wheel | Zoom. Over the log at the lower left, look back through it. |
| `F5` | Quick save |
| `F6` | Go to the buttons around the picture, and back |
| `Tab` | Open the map. In a panel, go to the next button. |
| `Escape` | Go back one step, or open the menu |

**Without a mouse.** Press `T` until the enemy is marked, and `Enter` to attack it. The character walks up to it first if that is needed. For a spell, mark a target and press the number of the spell. If the number is pressed first, `T` and `Y` go through everybody it can be used on, and `Enter` casts it. A mark goes away when the mouse moves.

**What to do now** is written under the gold, at the left, whenever no fight is going on. Click it to open the journal.

"How to play" also keeps every hint that has been shown in the game, under "Hints so far".

The speaker at the upper right turns all sound off and on.

"Quit" in the pause menu saves the game and goes back to the title. A downloaded copy has another "Quit" there, which closes the window.

### Help

"Help" is on the title screen, and in the pause menu. "User manual", "Report a problem" and "Get help" open a page on GitHub in a new tab, which needs the internet. The game stays open.

| Card | Where it leads |
|---|---|
| **How to play** | The same page as "How to play" on the title screen and in the pause menu |
| **User manual** | This guide |
| **Report a problem** | Saves a log to your downloads, with a name such as `The Ninth Bell - Report - 2026-12-31 14.05.txt`, and opens the form for reporting an error. Drag the file into the box "Log file" there, because no page can attach it by itself. It holds what was clicked and what happened last, errors, the settings, the browser and the saved games. Everybody can read what is on the form. It needs a free GitHub account. After "Something went wrong", use the button of the same name on that screen, before anything else: the log begins anew when the page is loaded again. |
| **Get help** | Where to find answers to common problems, and where to ask |
| **About** | Who made the game, under which license, and what it sends. "Licenses" there opens the licenses on GitHub. |

---

## Two ways to fight

The choice is made with "Fights" when a new game begins. It can be changed under "Settings" whenever no fight is going on.

### Turn-based (the default)

- Everybody rolls a ten-sided die for initiative at the start of each round, and the lowest total goes first.
- A turn is **one move and one action**, and one potion can be drunk as well.
- The outline on the floor shows how far a character can go.
- **"Defend"** (`F`) uses the action and ends the turn. It improves armour class by 4 until that character's next turn.
- **"Decide for me"** lets the character choose.

### Free-flowing

- The fight runs without stopping. One character is commanded directly.
- The others follow the rules in the row above the bar: "Attacks", "Position", "Spells" and "Potions".
- `Space` pauses the game, and orders can then be given one by one. Hold `Shift` to add another order after the first.
- "Settings" has four optional pauses, all off by default: when enemies attack, when somebody is badly hurt, when somebody is waiting for an order, and when an enemy prepares a dangerous attack.

### The practice fight

As soon as somebody has been hired, and until the party first goes down to the abbey, Pell Garrow asks for help at his stall between the well and the inn: a skeleton stands behind it. "We will fight it. Tell us what to do." begins a fight in which a line explains one thing at a time. In a turn-based fight it is under the order of turns. In a free-flowing fight the game pauses for each line, and `Space` goes on. A second skeleton comes in later.

Nothing can be lost in it. Hit points, spells and potions are afterwards what they were before, and a party that falls may try again. It gives no experience. Pell thanks a party that wins with one healing potion. "We know how to fight. Bastien can deal with it." turns it down for good. The game is saved before this fight and not during it.

### In both

- **Experience for going on.** Each fight that the party wins without resting makes later enemies worth 5% more experience, up to 25%. Enemies who are talked round or laid to rest at a door bring the same bonus. Resting takes the bonus away. Point at "Rest", at the lower right, to see how much it is.
- **Barrels, crates and urns.** Smashing one uses the action of a turn in a turn-based fight, and so does setting fire to lamp oil.

**When the floor turns red,** a dangerous attack is about to land there. Get everybody out of it.

---

## The party

- **The same numbers as in the pixel version.** Hit points, armour class, damage, experience and the strength of enemies follow the [pixel version](user-manual.md), up to level 8. "Enemies" on the page where a character is made has the same three choices: Gentle, **Ordinary** and Stronger. It cannot be changed later. Nobody can die for good: whoever falls gets up after a fight that is won. If the whole party falls, it is carried back to Vessen and loses half of its gold.
- **A game that was begun before v4.124.0** keeps the older rules and its difficulty until it ends, with levels up to 10, specialised fighters and fighting styles.
- **Four people.** The party is the main character and up to three others, hired or companions.
- **Hiring.** The game begins with 160 gold. Joss Tully stands outside the inn, the Eighth Bell: choose "Who is looking for work?", or click the inn. Eight people wait there, and others take their place after each trip into the abbey. Their dice decide what they are, as in the [pixel version](user-manual.md#the-inn). "Hire" shows the fee.
- **A suggested party.** The inn marks the people who do what nobody in the party does yet: somebody in front, a healer, a mage and a thief. "Hire these three" hires them all.
- **Nobody goes down alone.** At least two people have to be alive to go through the abbey door, down any stairs, or into a fight with Prior Aldous, Old Marrow, Abbot Corvane or Halvard Morrow. If the gold does not reach for anybody at the inn, the cheapest comes along for no fee. The way up is always open.
- **Spells come first.** The party cannot leave the town while the main character has a new spell to choose, or while there is room for more spells to memorise. The game opens the page where that is done.
- **Letting somebody go.** "Let go" is in the same window, under "Your party". It is also at the top of the inventory (`I`), for the person whose picture is chosen there, and asks first. The whole fee comes back until the party leaves the town. Somebody who has served waits at the inn afterwards and comes along again for nothing. They keep what they wear, and the pack stays with the party. In the abbey, "Let go" is only in the inventory, and not during a fight or for the last living companion.
- **Companions** ask for no fee. Two of them are in Vessen from the start, and others are found on the way.
- **Skills and spells** of whoever is being commanded are in the bar at the bottom. Anything taken off the bar can be put back in "Spells and skills".
- **Two classes.** "Two classes" on the page where a character is made shows the same pairs as in the [pixel version](user-manual.md#two-classes), such as a fighter and mage. Until one of them is chosen, the page says which class the character still has. Humans have one class only. Somebody with two classes can do what both can and has the talents of both, but needs half as much experience again for every level. They wear the armour of the class with the lighter one, and half a mage has half as many spells. Half a cleric uses only the weapons of a cleric.
- **Mages** have two cantrips, and **clerics** two orisons. These are small spells that never run out.
- **Thieves** have "Hide in Shadows", "Move Silently", "Open Locks" and "Find and Remove Traps". **Rangers** have "Track".
- **Talents** are those of the [pixel version](user-manual.md#talents), with the same trees and costs. Everybody has one point for each level up to the eighth, and the player spends them for the whole party. "Talent" beside a portrait, "Talents" at the lower right or `U` opens the page. A talent can be taken back until the next fight is won. Some of them [work differently](#talents-that-work-differently) here.
- **Talents of earlier versions** stay with whoever has learned them. Each has cost one point, and they cannot be chosen any more.
- **Camp.** Resting in a dungeon makes a camp, where companions tell their stories. What is said there changes the ending. Somebody who was hired begins to talk after a few fights, and their story leads to a place on one of the levels.
- **Lore** grows with each level, fastest for mages and thieves. A magical item is identified as it is picked up if somebody has enough of it.

### Talents that work differently

Spells, skills and the way of fighting are not the same in both versions, so these talents have been adapted. The page "Talents" describes each of them as it works here.

| Talent | In the 3D version |
|---|---|
| Sculpt Spell | Spells never hurt friends here, so the areas are a quarter wider instead |
| Stronger Spells | One more die for every spell of a mage that does harm. Magic Missile sends out two more bolts instead |
| Master of Fire | Fire does half as much damage again, and burning oil and fire traps do not hurt the party |
| Whirlwind | It improves "Sweep", which every fighter has: it reaches further and is ready again after three rounds |
| Bull Rush | It improves "Knockdown", which throws the enemy back |
| Steady Hand | Shots and throws hit 10% more often |
| Improved Backstab | A Backstab multiplies the damage once more |
| Healing Hands | Healing spells heal 4 more, and the first one after every rest is not used up |
| Skills with a wait, such as "Volley" or "Smite" | They are ready again after three or four rounds |
| Talents that give a second action | In a free-flowing fight, they shorten the wait or make the character faster for a moment |

---

## Below the abbey

### At the door

The party stops in front of a closed door if there are enemies behind it. "Step back" (`Escape`) leaves it closed. Doors of empty rooms open by themselves, and so do all doors during a fight. Many rooms also have an open way in, without a door.

- **One person can listen** at each door, for free. A thief is asked first.
- **Everybody can try one thing** before the door opens: talk to those inside, or use the skill of their class.
- **To open the door**, a fighter breaks it in, a thief opens it without a sound, or the party uses "Simply open it". Then the party goes in.
- **The keys** `1` to `9` choose from the list. The number needed on a d20 is shown beside each choice.

What each choice brings is the same as in the pixel version. See the table under [At the Door](user-manual.md#at-the-door). Nobody can be talked into leaving if one of them is a boss, a named enemy, or the keeper of something that the story needs.

### Locks

Click a locked chest or door. Each dial hides a number from 1 to 6: three dials in the Undercroft, four in the Ossuary and the mines, and five in the Foundry.

1. Set the numbers with the mouse, the arrow keys or the number keys.
2. "Try these numbers" (`Enter`) shows which are right (green) and wrong (red).
3. The lock opens as soon as every number is known, and the party gains experience.

After three wrong tries the lock jams. A thief has a light hand, so some wrong tries do not count. How many is shown on the screen, and depends on "Open locks" of the thief and on the lock. Some locks hold a needle.

**"Break it open"** always works and needs no thief. A chest loses half of its gold and every potion. A door costs whoever breaks it a few hit points, and wakes everybody behind it.

### What else is there

- **Encounters.** Each level from the Undercroft to the Foundry holds several hand-made encounters, 20 of them the same as in the pixel game. Levels visited with version 4.30.2 or earlier stay as they were, without those 20. Where a choice needs an ability check, the number needed on a d20 is shown beside it. Outcomes are listed in the Journal under "What you have done".
- **Notes.** Books and papers on lecterns tell what happened in the abbey. Some of them open new answers in conversations, and one of the four endings.
- **Named enemies.** Each level from the Undercroft to the Foundry holds one to three. Each has one or two marks that change how it fights, listed on its card. It leaves a magical item and a splinter of bell iron.
- **Small bells.** In the Ossuary and the Foundry, a small bell hangs beside some of the enemies. During a fight near it, it tolls every other round, and each time one more of the dead gets up beside it. They leave nothing behind. Click the bell to strike it, which uses the action of a turn. The third strike silences it for good, and those who rose from it fall. Levels visited with an earlier version have no small bells.
- **Lamp oil.** Barrels with red hoops can be set alight by clicking them.
- **Traps.** A marked trap is safe to step on, and everybody walks round it unless the way round is much longer.
- **Notices.** When a character notices something, a mark appears over their head and a notice near the middle of the screen. Click the notice to dismiss it.

---

## Vessen

- **Finding the way.** A board with its name hangs over the door of each important building. While the inn, the forge, the school, the infirmary or the abbey is out of the picture, a signpost at the edge of the screen points to it.
- **The map.** `M`, or a click on the small round map, opens the large map. It names the buildings and the people. The key under it explains the signs, and the red arrow is the main character.
- **What to do now.** The first lines of the Journal say what the party should do next.
- **Weapons of the pixel version.** Bastien Orr sells all of them, such as the spear, the crossbow, the whip and the blowgun. Everything that a party can find in the pixel version works here too, and leggings and greaves have a place of their own in the inventory. Some of it has been adapted, and its description says what it does here. A crossbow shoots every second round.
- **The smith.** Bastien Orr improves worn weapons, armour and shields up to +4, for gold and splinters. Click something that is being worn in his shop.
- **Bounties.** Odile Marrick, the reeve, pays for each named enemy, and names those that were missed on levels already visited.
- **Standing.** What the party does for the town, and to it, changes its standing, from 1 to 20. It begins at 10. Each point above 10 takes 1.5% off every price, and each point below adds as much. "My name in Vessen" in the Journal lists what counts.

---

## Settings

The settings that the pixel version has as well come first, with the same names and in the same order. Those that only this version has follow under "Only in the 3D version", from "Volume of everything" on.

| Setting | Choices (the default is in bold) | What it does |
|---|---|---|
| **Fight speed** | Slow · **Normal** · Fast · Very fast | How quickly fights are shown. In "Free-flowing" fights, a faster speed also leaves less time to react. |
| **Sound** | 0 to 100% | How loud the sound effects are |
| **Music** | 0 to 100% | How loud the music is |
| **Mist in the halls** | **Light** · Heavy · Off | Only for looks |
| **Shaking and flashing** | On · Off | Off: nothing blinks, shakes or sways, and the camera goes only where the player takes it. Enemies outside the picture are not followed. Until one is chosen, this follows the setting of the operating system. |
| **Look for new versions** | **On** · Off | A copy opened from disk asks when it starts, at most once an hour, whether there is a newer version. The title then says so, and a click on the line shows what is new and how to update. The web page has no such setting: it looks by itself, and during a game a notice at the top offers "Reload now", which saves the game and goes on from there in the new version. It is not shown in a fight. |
| **Full screen** | **On** · Off | Whether the game fills the screen when it is begun, continued or loaded from the title. Shown only where the browser allows it. |
| **Text size** | **Normal** · Large · Largest | Applies to every panel, the bar at the bottom and the names in the picture. What no longer fits can be scrolled to. |
| **Keys** | | Which key does what. If another action has the new key already, the two change places. "Use the original keys" brings all of them back. |
| **Volume of everything** | 0 to 100% | Makes sound and music louder or quieter together |
| **Fights** | **Turn-based** · Free-flowing | See [above](#two-ways-to-fight) |
| **Graphics** | Low · Medium · High · Ultra | Ultra draws at a higher resolution than the screen, with sharper shadows. High matches the screen. Medium and Low draw fewer points, with simpler light and shadows, and run faster. The first choice depends on the computer. |
| **Frame limit** | **None** · 60 a second · 30 a second | A limit keeps a computer cooler and quieter |
| **Camera shake** | **On** · Off | Has no effect while "Shaking and flashing" is "Off" |
| **Floor squares** | **Clear** · Faint · Off | Draws the edges of the squares on dungeon floors |

---

## Saved games

The game saves by itself when a level is entered, when the party rests, every three minutes outside a fight, and when the window is left or closed outside a fight. `F5` saves at any other time.

With a start file, saves are kept [in the folder `TheNinthBell`](user-manual.md#saved-games), beside those of the pixel game. On the web page and in an opened HTML file, they are kept in that browser, on that device.

The saves are the same as in the [pixel version](user-manual.md#saved-games): three games side by side, each with an autosave and three saves of its own. "New game" takes the next empty place, and asks only if all three are taken. "Load game" shows the saves of all three, and "Save" in the pause menu asks before a slot is replaced. When an older save is loaded, the autosave from before is kept as "Earlier autosave". Only the last one is kept for each game. Saves from before there were three games are "Game 1".

Every save can also be written into [a folder on the computer](user-manual.md#the-save-folder).

A slot that cannot be read says "This save cannot be read", and has a button that writes it to a file. The other slots can still be loaded.

If the game fails, or the graphics stop after the computer has slept, a screen offers "Load the last autosave", "Reload the game", "Save to a file" and "Report a problem". The last one saves the log with this error, so use it before the page is loaded again.

"Load game" on the title screen has these buttons below the saved games:

- **Save to a file** writes all saved games to one file. The browser asks where to put it, or puts it with its downloads if it cannot ask. It is also under "Save" and "Load game" in the pause menu.
- **Share** opens the share menu of the device with the same file, to give it to an app such as Dropbox. It is also in the pause menu, and is there only if the browser can share files.
- **Load from a file** puts them back in their slots, and asks first. Slots that the file does not have stay as they are. A file with a single game goes to the place of that game, or to an empty one.

A file with saved games of the 3D version cannot be loaded in the pixel game, or the other way round. A file with a [party](user-manual.md#changing-between-the-versions) can.

If the game goes on in a second window or tab, the first one stops and shows "Open in another window", so that it cannot save over it. "Go on here" returns to the title screen, where "Continue" loads the latest autosave. A fight that was under way in the first window is not in it.

Encounters, named enemies and barrels of lamp oil appear only on levels that a saved game had not visited before they were added. Levels visited earlier keep the layout they had.

---

## Words that differ here

Everything else is under [Words worth knowing](getting-started.md#words-worth-knowing).

| Word | In the 3D version |
|---|---|
| **Cantrip** | A small spell of a mage that never runs out. A mage has two ready, and not one. In a turn-based fight it uses the action. |
| **Companion** | Somebody with a story who joins for no fee. People from the inn are called hired. |
| **Initiative** | Who acts first. Everybody rolls a ten-sided die in every round, and the lowest total goes first. Quick weapons help. |
| **Memorise** | To choose the spells that can be cast until the next rest. Each one is used up when it is cast. |
| **Orison** | The cantrip of a cleric. A cleric has two ready. |
| **Prayer** | A spell of a cleric. It is memorised like the spells of a mage, and used up when it is cast. |
| **Rest** | `R` makes camp. It heals wounds and brings back spells. Arrows never run out. |
| **Saving throw** | A number to reach with a twenty-sided die, so lower is better. In the pixel version it is a percentage, and higher is better. |
