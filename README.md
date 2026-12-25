# The Ninth Bell

A game of small, dangerous fights in pixel art. Four people go down under an abbey where a bell is ringing that should not be. Every run has a new map, new crypts and different finds, and the fights are turn-based, played by classic tabletop rules.

**To play:** double-click `Play The Ninth Bell.bat`. It opens full screen in its own window. Alt+F4 closes it. No internet connection is needed. Opening `The Ninth Bell.html` directly in a browser also works, but that browser keeps its own separate saves.

The 3D version, which was the whole game up to version 1.5.0, is still included. See "The 3D version" below.

## How a run goes

A run is nine steps, from left to right, and the map shows all of them from the start. The places that can be chosen next have their names on them, and each has a card below the map that shows who is there and what can be won. Click a card, or its place on the map, to go there. Point at any other stop to see what it holds.

- **Crypt.** Strike the bell three times to break its seal. More of the dead arrive each time it tolls. The reward is one of three.
- **Guarded Vault.** Everybody in it must fall. These fights are harder, and one of the finds is shown on the map beforehand.
- **Camp.** Rest, pray or study.
- **Smith.** Improves weapons and armour for gold, up to three times each, and sells healing potions.
- **Something in the Dark.** A decision. The chance of success is shown beside each choice.
- **Prior Aldous** waits at the ninth step.

Won fights also give talent points: two for a crypt and three for a guarded vault. "Talents" at the bottom of the screen, or the T key, opens the four trees, one for each person, with seven talents in each. A talent needs one of those above it that lead to it. The bottom row costs two points, and each person can learn only one of the two there. Whatever has been learned can be taken back until the next fight is won.

Before each fight, choose four of Corvin's eight spells. In a fight, everybody can move and take one action each turn. The game goes from one character to the next as each of them acts. The arrow keys, Tab, the arrows beside the name at the lower left, or a click on a portrait choose somebody else first. When nobody can do anything more, the turn ends by itself. Pillars, tombs and barrels give cover from arrows, striking from the far side or from above is easier, and fire spreads and burns friends as well as enemies. Pointing at a target shows the chance to hit and who would be caught before anything is decided. Keys 1 to 8 choose an action, Space ends the turn, M switches the sound, and Esc goes back.

The run is saved after every action, including in the middle of a fight. "Continue" on the title screen resumes it. There is one saved run at a time.

The title screen has three settings: "When everybody falls" ("Try the fight again" by default, or "The run is over"), "Speed of the fights" ("Normal" by default), and "Sound" ("On" by default).

## The 3D version

Double-click `Play The Ninth Bell 3D.bat`. It is a single-player campaign with turn-based or free-flowing fights and an isometric 3D view. Games saved with version 1.5.0 or earlier continue here. Both launchers keep their saves in `%LOCALAPPDATA%\TheNinthBell`.

"Graphics" under "Settings" offers High and Ultra. The default is Ultra, which draws at a higher resolution than the screen and uses sharper shadows. High matches the resolution of the screen and runs faster.

Fights can be played in two ways. The choice is made with "Fights" when a new game begins, and can be changed under "Settings" whenever no fight is going on. Turn-based is the default, and games saved before the choice existed load as turn-based.

- **Turn-based.** Everybody rolls a ten-sided die for initiative at the start of each round, and the lowest total goes first. A turn is one move and one action, and one potion can be drunk as well. The outline on the floor shows how far a character can go. "Defend" (F) uses the action and ends the turn, and improves armour class by 4 until that character's next turn. Space ends the turn, and "Decide for me" lets the character choose.
- **Free-flowing.** The fight runs without stopping. One character is commanded directly, and the others follow the rules in the row above the bar: "Attacks", "Position", "Spells" and "Potions". Space pauses the game, and orders can then be given one by one. Hold Shift to add another order after the first. "Settings" has four optional pauses, for when enemies attack, someone is badly hurt, someone is waiting for an order, or an enemy prepares a dangerous attack. All four are off by default.

Press F1, F2 or F3, or click a portrait, to choose who to command. After a fight, press E to pick up everything nearby. Mages have two cantrips that never run out. The bar at the bottom of the screen holds the skills and spells of whoever is being commanded. A thief has "Hide in Shadows", "Move Silently", "Open Locks" and "Find and Remove Traps", and a ranger has "Track". Anything taken off the bar can be put back in "Spells and skills".

The Undercroft and the Ossuary each contain three hand-made encounters, and the mines and the Foundry contain two each. Some choices need an ability check; the number needed on a d20 is shown beside the choice, and the most able member of the party makes the roll. Outcomes are listed in the Journal under "What you have done". In games saved before these encounters were added, they appear only on levels that have not been visited yet.

Each level from the Undercroft to the Foundry holds one to three enemies with names of their own. Each has one or two marks that change how it fights, listed on its card when it is pointed at. It leaves a magical item and a splinter of bell iron. Bastien Orr, the smith in Vessen, improves worn weapons, armour and shields up to +4 for gold and splinters: click something that is being worn in his shop. Odile Marrick, the reeve, pays a bounty for each one, and names those that were missed on levels already visited. Barrels with red hoops hold lamp oil and can be set alight by clicking them. Levels that a saved game has already visited have neither.

What the party does for the town, and to it, changes its standing in Vessen, which runs from 1 to 20 and begins at 10. Each point above 10 takes 1.5% off every price, and each point below adds as much. "My name in Vessen" in the Journal lists what counts. A magical item is identified as it is picked up if somebody in the party has enough lore, a score shown in the inventory that grows with each level, fastest for mages and thieves.

The first arrival in Vessen opens with a view of the whole town. Any key or click skips it. The town itself is laid out and modelled in `src/town.js`.

The Undercroft is furnished and modelled in `src/crypt.js`: burial walls, shelves of urns, and rooms that each had a use. In a saved game that has already visited the Undercroft, the walls, stone and light are the new ones, but the rooms keep the layout they had.

The Ossuary is furnished and modelled in `src/ossuary.js`, with the same tools: bone walls, pillars and chandeliers, and rooms where the monks cleaned, sorted, recorded and prayed over the dead. The same rule holds for a saved game that has already visited it.

The mines, the Foundry and the bell are furnished in `src/mine.js` and `src/forge.js`. A level that a saved game has already visited keeps its layout.

The floor turns red where a dangerous attack is about to land. Characters choose a talent at levels 3, 5, 7 and 9, with the "Choose a talent" button beside the portrait. Resting in a dungeon makes a camp, where companions tell their stories, and what is said there changes the ending. "Settings" also has "Text size" (Normal by default), "Dungeon mist" (Off, Light or Heavy; Light by default), "Camera shake" (On by default), and "Floor squares" (Clear by default, or Faint or Off), which draws the edges of the squares on dungeon floors. The mist is only for looks and changes no rule.

A marked trap is safe to step on, and its outline shows through walls. Everybody walks round it, unless the way round is more than about twelve squares longer.

When a character notices something, a mark appears over their head and a notice appears near the middle of the screen. Click the notice to dismiss it. Hold Space and drag with the left mouse button to move the view. A tap of Space still ends the turn, or pauses. The log at the lower left shows the latest messages. Turn the mouse wheel over it to look back.

## Changing the game

With Node installed: `npm install`, then `npm run build` writes both `The Ninth Bell.html` and `The Ninth Bell 3D.html`, `npm run serve` starts a development server with the 3D version at `/3d`, and `npm test` checks both.

The game is in `pixel/`. The rules of a fight are in `pixel/rules.js`, and the map, its stops, rewards and saved runs in `pixel/run.js`. The talents are listed in `pixel/talents.js`. None of these draws anything. The fight is drawn by `pixel/view.js`, every other screen by `pixel/screens.js`, with shared tools in `pixel/draw.js`, sounds in `pixel/sound.js`, and the pictures and letters in `pixel/art.js`.

The 3D version is in `src/`. Its encounters are written in `src/scenes.js` and `src/deep.js`. Turn-based fights are in `src/turns.js`. Boss fights and enemy tactics are in `src/tactics.js`, named enemies, lamp oil and the smith's improvements in `src/champions.js`, the standing in Vessen and the bounties in `src/renown.js`, lore in `src/learned.js`, talents in `src/talents.js`, camps and the epilogue in `src/camp.js`, the look of spells in `src/magic.js`, and the mist, dust and heat of each level in `src/mist.js`. People, armour and clothes are modelled in `src/figure.js` and `src/face.js`, monsters in `src/beast.js`, and the way they stand and strike is in `src/stance.js`. `src/builder.js` holds the tools that every model and piece of scenery is made with.

`npm run build` also writes `THIRD-PARTY-NOTICES.txt` from the licenses of the installed packages, and puts the same text at the end of the 3D version.

## License

The game is released under the MIT License; see `LICENSE`. The 3D version includes three.js and five fonts, which keep their own licenses; see `THIRD-PARTY-NOTICES.txt`.

This is an independent project. It is not affiliated with, or endorsed by, the publisher of any tabletop game.
