// What "How to play" says, in sections. `k` gives the key that does something, as the player has set it.

/** Hints that the game has shown, the latest first. A save from before they were kept holds only a mark for each, which says nothing. */
const hintsOf = g =>
  Object.entries(g?.hints || {})
    .filter(([, s]) => typeof s === 'string')
    .map(([, s]) => s)
    .reverse();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const list = L => `<dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;

export const HELP = [
  [
    'Controls',
    (g, k) => `<h3>With the mouse</h3>${list([
      ['Left click', 'Move, attack, talk, open, pick up'],
      ['Right click', 'Use the chosen skill or spell at the pointer'],
      ['Shift + click', 'Turn or attack without moving'],
      ['Mouse wheel', 'Zoom'],
      [`${k('pause')} + drag`, `Hold ${k('pause')} and drag with the left button to move the view. It returns when the character moves`],
    ])}
    <h3>With the keyboard</h3>${list([
      [`${k('up')} ${k('left')} ${k('down')} ${k('right')}`, 'Walk'],
      [k('foe'), 'Mark the next enemy. With Shift, the one before'],
      [k('thing'), 'Mark the next person or object'],
      [k('act'), 'Act on what is marked: attack, talk, open or pick up'],
      [`${k('hero1')} to ${k('hero4')}`, 'Choose which character to command'],
      [`${k('slot1')} to ${k('slot9')}`, 'Use a skill or spell from the bar'],
      [k('collect'), 'Pick up everything nearby'],
      [k('quaff'), 'Drink a healing potion'],
      [k('defend'), 'Defend, in a turn-based fight'],
      [k('auto'), 'Let the character choose the rest of a turn'],
      [k('swap'), 'Change to the weapon in reserve'],
      [k('style'), 'Change the attack style'],
      [k('pause'), 'End the turn. In free-flowing fights and outside fights, pause or carry on'],
      [k('hold'), 'Tell your companions to wait or follow'],
      [k('rest'), 'Make camp, to heal wounds and regain spells'],
      [`${k('inv')}, ${k('spells')}, ${k('map')}, ${k('journal')}`, 'Inventory, spells, map, journal'],
      [k('labels'), 'Show or hide item names'],
      ['Alt', 'Hold to name everything nearby that you can use'],
      [k('save'), 'Quick save'],
      ['Escape', 'Go back, or open the menu'],
    ])}
    <p>The keys can be changed under "Settings", "Keys".</p>
    <h3>In panels</h3><p>Tab goes to the next button, and Enter or Space presses it. Shift + F10, or the menu key, does what a right click does. ${k('hud')} goes to the buttons around the picture, and Escape goes back to the game.</p>
    <h3>Saving</h3><p>The game also saves by itself when you enter a level, when you rest, every three minutes outside a fight, and when you leave or close the window outside a fight.</p>`,
  ],
  [
    'Turn-based fights',
    (
      g,
      k,
    ) => `<p>At the start of each round, everybody rolls a ten-sided die for initiative, and quick weapons help. The lowest number goes first. The pictures along the top of the screen show the order.</p><p>A turn is one move and one action. The outline on the floor shows how far a character can go. Click inside it to move, or click an enemy to attack. A spell or a skill also uses the action: press its number, and then click a target. A character with an action left can also press ${k('defend')}, or click "Defend", to be harder to hit until their next turn. That ends the turn, so move first. Drinking one potion takes no action. Press ${k('pause')} to end the turn. Press ${k('auto')}, or click "Decide for me", to let the character choose.</p>
    <h3>Without a mouse</h3><p>Press ${k('foe')} until the enemy you want is marked, and then ${k('act')} to attack it. The character walks up to it first if that is needed. For a spell, mark a target and press the number of the spell. If you press the number first, ${k('foe')} and ${k('thing')} go through everybody it can be used on, and ${k('act')} casts it. Walk with ${k('up')}, ${k('left')}, ${k('down')} and ${k('right')}.</p>
    <h3>The other way to fight</h3><p>You choose how fights work when you begin a game, and you can change it under "Fights" in "Settings" whenever you are not in one.</p>`,
  ],
  [
    'Free-flowing fights',
    (g, k) =>
      `<p>The fight runs without stopping. You command one character, and press ${k('hero1')}, ${k('hero2')}, ${k('hero3')} or ${k('hero4')} to change to another. The others follow the rules you give them in the row above the bar: whom to attack, where to stand, how freely to use spells and when to drink a potion. Press ${k('pause')} to pause and give orders one by one, and hold Shift to add another order after the first. Under "Settings", you can also make the game pause by itself at dangerous moments, or slow the battle down.</p><h3>The other way to fight</h3><p>You choose how fights work when you begin a game, and you can change it under "Fights" in "Settings" whenever you are not in one.</p>`,
  ],
  [
    'Enemies',
    () =>
      `<h3>When the floor turns red</h3><p>Some enemies need time to prepare a dangerous attack. The part of the floor that it will strike is marked in red until it lands, so get everybody out of it. In a turn-based fight, it lands at the start of that enemy's next turn. In a free-flowing fight, your companions step aside by themselves, unless they are held or knocked down. An enemy that charges into a wall is stunned. A spell or a ritual can be broken by hurting whoever is performing it. The living may lose their nerve and run when enough of their friends have fallen, or when their leader dies. The dead never do.</p><h3>Knowing your enemy</h3><p>A strange creature is described only by how it looks, unless somebody in the party recognises it with an Intelligence or Wisdom check. You learn its weaknesses and tricks by seeing them. After you have killed one, you know how much damage its kind can take. After three, you also know its armour class, and the game shows your chance to hit it.</p><h3>Enemies with names</h3><p>From the Undercroft down, a few enemies have names of their own. Each carries a splinter of bell iron, which makes it stronger and gives it one or two marks, such as Burning or Thorned. Point at it to read what they mean. It leaves behind something magical and the splinter. Bastien Orr, the smith in Vessen, can improve what you are wearing, up to +4. The first improvement costs only gold, and the later ones need splinters too.</p><p>Odile Marrick, the reeve, pays a bounty for each of them. Ask her about bounties, and she will also tell you about any that you have missed on levels you have visited.</p>`,
  ],
  [
    'The dice',
    () =>
      `<p>To hit an enemy, you roll a twenty-sided die. The number you need is your hit number minus the target's armour class. A natural 20 always hits, and a natural 1 always misses. You can see every roll in the log at the bottom left of the screen, and turn the mouse wheel over it to look back. The number it says you needed already includes all of your bonuses.</p><p>Armour class goes down as it improves, so a low number is good. A saving throw is the number you must roll, or beat, to escape some harm, so a low number is good there too.</p>`,
  ],
  [
    'Magic',
    () =>
      `<p>Spells must be memorised in advance, and each one is used up when you cast it. Resting restores them, as long as nothing finds you while you sleep. A mage also knows two cantrips, and a cleric knows two orisons, which are small spells that never run out. In a free-flowing fight, they do not take the place of an attack. In a turn-based fight, they use the action. You choose them for a new character, and you can exchange them in "Spells and skills" whenever you are not in a fight.</p>`,
  ],
  [
    'The abbey',
    () =>
      `<h3>Traps and locks</h3><p>Click a marked trap, and a thief in the party will try to disarm it. Click a locked chest or door to look at its lock. Each dial hides a number from 1 to 6. Set them and try: the lock then tells how many numbers are right and how many are misplaced, which means that they belong on another dial. It does not tell which ones. After seven wrong guesses the lock jams. A thief who is good with locks has one or two more. "Break it open" always works, but half of the gold and every potion in a chest is lost, and breaking a door hurts a little and wakes whoever is behind it. The bar of a thief also has "Open Locks", "Find and Remove Traps", "Move Silently" and "Hide in Shadows". Thieves' skills use percentile dice, so the roll is from 1 to 100, and it must be no higher than the thief's skill. A roll of 96 or more sets the trap off. A thief who fails can try again after gaining a level.</p><h3>At the door</h3><p>The party stops in front of a closed door if there are enemies behind it. One person can listen, for free, and everybody can try one thing before the door opens: talking to those inside, or what their class can do. Then a fighter breaks the door in, a thief opens it without a sound, or the party simply opens it. Whatever worked helps in the fight behind the door. "Step back" leaves the door closed.</p><h3>Lamp oil</h3><p>Click a barrel with red hoops to set it alight from up to seven squares away. It uses the action of a turn. The explosion hurts everybody close to it, friends as well, and sets off other barrels. Fire spells and fire traps set it off too.</p><p>Smashing an ordinary barrel, crate or urn also uses the action of a turn.</p><h3>Small bells</h3><p>In the Ossuary and the Foundry, a small bell hangs beside some of the enemies. During a fight near it, it tolls every other round, and each time one more of the dead gets up beside it. Click the bell to strike it, which uses the action of a turn. The third strike silences it for good, and those who rose from it fall. You can also silence a bell before a fight, but every strike wakes the enemies who can hear it.</p><h3>Lore</h3><p>Every character has a lore score, shown in the inventory. When somebody in the party has enough of it, a magical item is identified as soon as you pick it up. Mages and thieves know the most.</p>`,
  ],
  [
    'Rest and the town',
    (g, k) =>
      `<h3>Camp</h3><p>Press ${k('rest')} to make camp. Your companions will sometimes want to talk beside the fire, and what you say to them matters later. A companion who comes to trust you completely gains +1 to hit and +1 on every saving throw.</p><p>Going on without resting pays. Every fight that the party wins makes later enemies worth 5% more experience, up to 25%. Resting takes this bonus away. Point at "Rest", at the lower right, to see how much it is.</p><h3>Your name in Vessen</h3><p>If you rob, cheat or hurt anybody, living or dead, Vessen thinks worse of you. If you help somebody or give something up, it thinks better of you. If it trusts you, the shops and the people at the inn ask 10% less. If it does not, they ask 10% more. Bastien asks everybody the same. Your journal says what people think of you, and lists what they have heard.</p>`,
  ],
  [
    'House rules',
    (g, k) =>
      `<p>Everybody has one talent point for each level up to the eighth, and you spend them for the whole party. Press ${k('talent')} to see the talents. Bosses have far more hit points than the rules allow. A round of a free-flowing fight lasts a little under two seconds. When you gain a level, your hit die never counts for less than half its value. You never run out of arrows. ${g.px ? '' : 'Levels that have been drained can come back when you rest. '}Every mage is a specialist, and so has one extra spell of each level. In a turn-based fight, a turn is one move and one action, and one potion can be drunk as well. In the oldest tabletop rules, a mage's cantrips and a priest's orisons are used up like other spells, and they do no real harm. Here they never run out, and most of them were written for this game.</p>`,
  ],
  [
    'Hints so far',
    g => {
      const L = hintsOf(g);
      return L.length
        ? `<p class="note">Every hint that has been shown in this game, the latest first.</p><ul class="told">${L.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`
        : '<p class="note">Now and then a hint appears near the bottom of the screen during a game. Each is shown once, and can be read again here.</p>';
    },
  ],
];
