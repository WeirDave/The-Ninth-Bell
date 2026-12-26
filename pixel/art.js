// Pictures as text: one letter is one pixel, and PAL says which colour it is.
export const FONT = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 0000000000 0000000000 0000000000 0000000000 0000000000 0000000000 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44'.split(' ');
export const PAL = { s: 'e0ac82', S: 'a8704f', m: 'd6dce6', n: '98a2b4', M: '586078', w: 'f6f2e6', r: 'c83a3a', R: '7a1f2c', g: '4f9a54', G: '2a5a3c', b: '5a5ac8', B: '34307c', y: 'f0c050', Y: 'a87428', l: '96623a', L: '5c3a28', o: 'ece2c4', O: 'a89a7c', e: 'ff5030', h: '7a4a2a', x: '1a1420', c: 'c2ccd8', t: 'c4bcb4', T: '6c6470', f: 'ff8a28', F: 'fff0a0', u: '9cb07a', U: '5c7050', k: '3c3448', v: 'a060f0', V: 'f0d8ff', a: '58c8f8', p: 'ff7a28', q: '8a9a3a', Q: 'c8d868' };
/** More colours, for the enemies of the Ossuary and the Foundry. */
export const PAL_FOES = {
  j: 'c4ecf4', J: '5f97b4', // ice and drowned skin
  K: '5a474c', E: 'a8321c', // cooling slag, and the glow under it
  C: 'f0d898', // tallow
  A: '56307e', // the abbot's vestments
  H: 'cc8a44', Z: '7e4c28', // the bronze that the bellfounder wears
};
export const FLAME = ['....y....', '...yy....', '...yYy...', '..yYYy.y.', '.yYwYYyy.', '.yYwwYYy.', 'yYYwwwYy.', 'yYwwwwYYy', '.yYwwwYy.', '..yYYYy..'];
export const FIRE = { y: 'f0641e', Y: 'ffa62e', w: 'ffe98a' };
// Pictures for the buttons, thirteen squares across, except for "move".
export const ICON = {
  sword: '...........mm/..........mwm/.........mwm./........mwm../.......mwm.../......mwm..../.y...mwm...../..y.mwm....../..Yynm......./...Yy......../..lLYy......./.lL..Y......./lL...........',
  bash: '..MMMMM....../.MrrwrrM...../.MrrwrrM..y../.MwwwwwM...y./.MwwwwwMyyyyy/.MrrwrrM...y./.MrrwrrM..y../..MrwrM....../...MrM......./....M......../............./............./.............',
  challenge: '.........y.../........y..y./..lll......y./.lyyyl..yy.../lyyyyyl...yy./lyyyyyll...../.lyyylll.yyy./..lllll....../...ll....y.../....l.....y../............./............./.............',
  // Larger than the others, because a foot needs toes to be told from a keyhole. The lower right is left free for the number of steps.
  move: '.........oo.o.../.........oo.o.o./..............o./.........oooo..o/.........oooooo./.........oooooo./..........ooooo./...o.oo....oooo./.o.o.oo....oooo./.o.........oooo./o..oooo.....oo../.oooooo........./.oooooo........./.ooooo........../.oooo.........../.oooo.........../.oooo.........../..oo............',
  ready: '....yyyyy..../..yy.....yy../.y....w....y./.y....w....y./y.....w.....y/y.....w.....y/y.....wwww..y/y...........y/.y.........y./.y.........y./..yy.....yy../....yyyyy..../.............',
  bow: '....lll....../......ll...../.w......l..../..w.....l..../...w.....l.../....w....l.m./ooooooooooomm/....w....l.m./...w.....l.../..w.....l..../.w......l..../......ll...../....lll......',
  dagger: '............./.........mm../........mwm../.......mwm.../......mwm..../..y..mwm...../..Yymwm....../...Yyn......./..lLYy......./.lL..Y......./............./...rr......../..rr.........',
  hide: '............./....GGGG...../...GggggG..../..GggggggG.../..GgxxxxgG.../..GxwxxwxG.../..GxxxxxxG.../..GgxxxxgG.../.GgggxxgggG../.GggggggggG../GggggggggggG./GGGGGGGGGGGG./.............',
  mace: '........nn.../.......nmmn../......nmmmmn./......nmmmmn./.......nmmn../......lLnn.../.....lL....../....lL......./...lL......../..lL........./.lL........../yY.........../.............',
  cure: '............./....rrrr...../....rwwr...../....rwwr...../.rrrrwwrrrr../.rwwwwwwwwr../.rwwwwwwwwr../.rrrrwwrrrr../....rwwr...../....rwwr...../....rrrr...../............./.............',
  bless: '......y....../..y...y...y../...y.....y.../.....www...../....wyyyw..../yy.wyyyyyw.yy/....wyyyw..../.....www...../...y.....y.../..y...y...y../......y....../............./.............',
  turn: '......w....../......w....../.y...www...y./..y...w...y../......w....../.....www...../....wwwww..../......w....../..y...w...y../.y....w....y./......w....../.....yyy...../....yyyyy....',
  ember: '......p....../.....pp....../.....pfp...../....pffp.p.../...pfFfpp..../...pfFFfp..../..pfFwFffp.../..pfFwwFfp.../..pfFwwFfp.../...pfFFfp..../....pppp...../.....ss....../....sSS......',
  missile: '............./.bbbbbbbaaw../............./............./...bbbbbbbaaw/............./............./.bbbbbbbaaw../............./............./............./............./.............',
  sleep: '.....vv....../...vVV......./..vVV...VVVV./..vVV.....V../.vVV.....V.../.vVV....VVVV./.vVV........./..vVV......../..vVVV....v../...vVVVVVv.../.....vvv...../............./.............',
  // The oil is as dark as the button, so the pale outline is what makes the drop visible.
  grease: '......n....../......n....../.....nxn...../.....nxn...../....nxxxn..../...nxxxxxn.../..nxxxxxxxn../..nxwxxxxxn../..nxwxxxxxn../..nxwwxxxkn../..nxxxxxkkn../...nxxxxxn.../....nnnnn....',
  web: 'wwwwwwwwwwwww/ww.n...n...n./w.wn..n...n../wnnw.n...n.../w...wn..n..../w..nnwn.n..../w.n..nw.n..../wn.....wn..../w...nnnnwn.../w..n....nw.../w.n.......w../wn.........../w............',
  // What a find is, on the page about somebody.
  worn_weapon: '............./..m.......m../..mm.....mm../...mw...wm.../....mw.wm..../.....mwm...../....wm.mw..../..y.m...m.y../...yy...yy.../...Yy...yY.../..L..Y.Y..L../.L.........L./.............',
  worn_armour: '............./..mm.....mm../.mwmm...mmnM./.mwmmmmmmmnM./.mm.mwmmn.nM./....mwmmn..../....mwmmn..../....mmmnM..../....yYyYy..../....mwmnM..../...mwmmnnM.../...mm...nM.../.............',
  worn_hands: '............./....m.m.m..../...mwmwmwm.../...mwmwmwm.../...mnmnmnm.m./...mmmmmmmmw./...mwmmmmnmm./...mmmmmnmn../....mmmmnn.../....yyyyyY.../...mwmmmmnM../...mmmmmnnM../.............',
  worn_feet: '............./...lll......./...llL..lll../...llL..llL../...llL..llL../...llL..llL../...llL..llL../..lllL..llL../.llllL.lllL../.llllLllllL../.LLLLLllllL../......LLLLL../.............',
  worn_neck: '............./...yy.yyy..../..y.......y../..y.......y../..y.......y../...y.....y.../....y...y..../.....y.y...../.....yyy...../....yaaay..../....yawaY..../.....yaY...../......Y......',
  worn_ring: '............./.....aaa...../....aawaa..../....aaaaa..../.....yyy...../...yyYYYyy.../..yy.....yY../..y.......Y../..y.......Y../..yy.....yY../...yyyyyYY.../.....YYY...../.............',
  worn_carried: '.....yyy...../....y...y..../....y...y..../...yyyyyyy.../....kfffk..../...kfFFFfk.../...kfFwFfk.../...kfFwFfk.../...kfFFFfk.../....kfffk..../...yyyyyyy.../...YYYYYYY.../.............',
  mirror: '............./.....VV....../.aa..VV..aa../.aa.....aa.../....VVVV...../aaa.VVVV.aaa./aaa.VVVV.aaa./aaa.VVVV.aaa./aaa.VVVV.aaa./....VVVV...../............./............./.............',
  haste: '............./..y...y...y../..yy..yy..yy./...yy..yy..yy/....yy..yy..y/....yy..yy..y/...yy..yy..yy/..yy..yy..yy./..y...y...y../............./............./............./.............',
  bolt: '.......aaaw../......aaw..../.....aaw...../....aaw....../...aaaaaaw.../......aaw..../.....aaw...../....aaw....../...aaw......./...aw......../..aw........./..w........../.............',
  fireball: 'p..p........./.p..pp......./..pp.pf....../p..ppffpp..../.pp.pffffpp../..ppfffFFfp../...pffFFFffp./...pfFFwwFfp./...pfFFwwFfp./...pffFFFfp../....pfffffp../.....ppppp.../.............',
  seal: '......y....../.....yYy...../....yYwYy..../....yYwYy..../....yYwYy..../...yYYwYYy.../...yYYYYYy.../..yYYYYYYYy../..yyyyyyyyy../......v....../.....vVv...../......v....../.............',
};
Object.assign(ICON, {
  potion: '....lll....../....lll....../....www....../....wrw....../....wrw....../...wrrrw...../..wrrrrrw..../.wrrrrrrrw.../.wrwrrrrRw.../.wrrrrrRRw.../.wRrrrRRRw.../..wwwwwww..../.............',
  gold: '............./.....yyyy..../...yywwwyyy../..yywyyyyyYy./..ywyyYYyyYy./..ywyYyyyyYy./..yyyyYYyyYy./..yyyyyyyYyy./...yyYYYYyy../.....yyyy..../..yyyy...yyy./.yywyyY.yywyY/..YYYY...YYY.',
  salve: '............./...tttttt..../..tTTTTTTt.../..tttttttt.../..wwwwwwww.../..wwwrrwww.../..wwwrrwww.../..wrrrrrrw.../..wrrrrrrw.../..wwwrrwww.../..wwwrrwww.../..tttttttt.../.............',
  fight: '...ooooooo.../..ooooooooo../.ooooooooooo./.oxxxoooxxxo./.oxxxoooxxxo./.oxxxoooxxxo./.oooooxooooo./..ooooxoooo../...ooooooo.../...oxoxoxo.../...ooooooo.../....OOOOO..../.............',
  vault: '............./..yyyyyyyyy../.yllllyllllY./.yllllyllllY./.yLLLLyLLLLY./.yyyyyyyyyyY./.yLLLYxYLLLY./.yllllxllllY./.yllllyllllY./.yLLLLyLLLLY./.YYYYYYYYYYY./............./.............',
  camp: '......p....../.....pp....../....pfp.p..../....pffpp..../...pffFfp..../..pffFFffp.../..pfFwFFfp.../..pfFwwFfp.../...pfFFfp..../.ll.pppp.lll./..lllllllll../..LLlllllLL../.lL.......LL.',
  smith: '............./............./.nnnnnnnnnn../mmmmmmmmmmnn./.nnnnnnnnMMM./...nnnnnMM.../....nnnM...../....nnnM...../....nnnM...../...nnnnnM..../..nnnnnnnM.../..MMMMMMMM.../.............',
  event: '....VVVV...../..VVvvvvVV.../..Vv....vV.../..Vv....vV.../........vV.../.......vV..../.....VvV...../.....Vv....../.....Vv....../............./.....VV....../.....VV....../.............',
  boss: '.y....y....y./.yy..yyy..yy./.yyyyyYyyyyy./.yYyyrrryyYy./.YYYYYYYYYYY./..uuuuuuuuu../..ueeuuueeu../..ueeuuueeu../..uuuuuuuuU../...uxxxxxU.../...uwxwxwU.../....UUUUU..../.............',
});
// The marks on the large map, which has the question mark and the rooms from the list above.
Object.assign(ICON, {
  map_lit: '......y....../.....yyy...../....yyyyy..../...yyyyyyy.../..yFFFFFFFy../..yFFfffFFy../..yFfwwwfFy../..yFfwwwfFy../..yFFfffFFy../..yFFFFFFFy../..yyyyyyyyy../...yyyyyyy.../.............',
  map_lantern: '......T....../.....TTT...../....TTTTT..../...TTTTTTT.../..TxxxxxxxT../..TxxxxxxxT../..TxxxTxxxT../..TxxxTxxxT../..TxxxxxxxT../..TxxxxxxxT../..TTTTTTTTT../...TTTTTTT.../.............',
  map_up: '...g........./..ggg....www./.ggggg...nnn./...g.....nnn./...g..wwwnnn./...g..nnnnnn./......nnnnnn./...wwwnnnnnn./...nnnnnnnnn./...nnnnnnnnn./wwwnnnnnnnnn./nnnnnnnnnnnn./nnnnnnnnnnnn.',
  map_down: '.........a.../.www.....a.../.nnn.....a.../.nnn...aaaaa./.nnnwww.aaa../.nnnnnn..a.../.nnnnnn....../.nnnnnnwww.../.nnnnnnnnn.../.nnnnnnnnn.../.nnnnnnnnnwww/.nnnnnnnnnnnn/.nnnnnnnnnnnn',
  map_note: '............./..oooooooo.../.oOooooooOo../.oOoooooooo../..ooLLLLLoo../..ooooooooo../..ooLLLLLoo../..ooooooooo../..ooLLLoooo../..ooooooooo../.oooooooooOo./.OOOOOOOOOOo./.............',
  map_chest: '............./..lllllllll../.lylllllllyl./.lylllllllyl./.lylllllllyl./.yyyyywyyyyy./.LyLLyxyLLyL./.lyllyyyllyl./.lylllllllyl./.lylllllllyl./.LyLLLLLLLyL./............./.............',
  map_trap: '............./............./..w...w...w../..m...m...m../..m...m...m../.mmn.mmn.mmn./.mmn.mmn.mmn./.mmn.mmn.mmn./rrrrrrrrrrrrr/RRRRRRRRRRRRR/............./............./.............',
  map_opened: '.lllllllllll./.lyLLLLLLLyl./.lyLLLLLLLyl./.yyyyyyyyyyy./.xxxxxxxxxxx./.xxxxxxxxxxx./.xxxxxxxxxxx./.yyyyyyyyyyy./.lylllllllyl./.lylllllllyl./.LyLLLLLLLyL./............./.............',
  map_vault: '............./....mmmmm..../...mm...mm.../...mm...mm.../...mm...mm.../..yyyyyyyyy../..yyyyyyyyy../..yyyyxyyyy../..yyyxxxyyy../..yyyyxyyyy../..yyyyxyyyy../..YYYYYYYYY../.............',
  map_won: '............./...........g./..........gg./.........ggg./........ggg../.g.....ggg.../.gg...ggg..../.ggg.ggg...../..ggggg....../...ggg......./....g......../............./.............',
  map_secret: '....VVVVV..../...VvvvvvV.../..VvlLlLlvV../..VvlLlLlvV../..VvlLlLlvV../..VvnnnnnvV../..VvlLlLlvV../..VvlLlylvV../..VvlLlLlvV../..VvnnnnnvV../..VvlLlLlvV../..VvlLlLlvV../.............',
});
// Talents and the actions they bring. The others borrow the picture of the action they improve.
Object.assign(ICON, {
  whirl: '.....mmmm..../...mm....mm../..m........w./.m....yy..ww./.m...yyyy.www/m....yyyy..../m.....yy....m/....yyyy....m/www.yyyy...m./.ww..yy....m./.w........m../..mm....mm.../....mmmm.....',
  pin: '...........l./..........ll./.........lww./........lw.../.......lw..../......lw...../.....lw....../.m..lw......./.mmlw......../.mmm........./.mmmm..xx..../.TTTTTTTTTT../..TtTTtTTtT..',
  volley: '..w....w...w./..l....l...l./..l.w..l...l./..l.l..l...l./.mlml..l.w.l./.mmml.mlml.l./..m.l.mmmlmlm/...mlm.m.lmmm/...mmm..mlmm./....m...mmm../.........m.../.yy.yy.yy.yy./..yy.yy.yy...',
  smite: '..y...y...y../...y..y..y.../....yyyyy..../...nnnnnnn.../..nmmmmmmmn../yynmwwwwwmnyy/..nmmmmmmmn../...nnnnnnn.../....yylyy..../...y..l..y.../..y...l...y../......l....../......L......',
  miracle: '....yyyyy..../...y.....y.../....yyyyy..../............./..rr.....rr../.rrrr...rrrr./.rwrrrrrrrrr./.rwrrrrrrrRr./..rrrrrrrRr../...rrrrrRr.../....rrrRr..../.....rRr...../......r......',
  light: '....FwwwF..../....FwwwF..../....FwwwF..../....FwwwF..../....FwwwF..../....FwwwF..../....FwwwF..../....FwwwF..../...yFwwwFy.../..yyFwwwFyy../.yyFFwwwFFyy./yyyFFFFFFFyyy/..yyyyyyyyy..',
  memory: '............./.bbbbb.bbbbb./bwwwwwbwwwwwb/bwTTTwbwTTTwb/bwwwwwbwwwwwb/bwTTTwbwTTTwb/bwwwwwbwwwwwb/bwTTTwbwTTTwb/bwwwwwbwwwwwb/bbbbbwbwbbbbb/BBBBBbbbBBBBB/.....BBB...../.............',
  inferno: '......p....../.....pp...p../.p...pfp..pp./.pp.pffp.pfp./pfp.pfFfppfp./pffppfFFffffp/pfFfpfFFFfFfp/pfFFffwFFFFfp/pfFwFFwwFwFfp/.pfFwwwwwFfp./.ppfFwwwFfpp./...pfffffp.../.............',
  twin: '......a....../.....awa...../.....awa...../...aawwwaa.../.aawwwwwwwaa./...aawwwaa.../.....awa.v.../.....awa.v.../......avvVvv./..v......v.../.vVv.....v.../..v........../.............',
  wall: '.nnnnnnnnnnn./.nrrrrwrrrrn./.nrrrrwrrrrn./.nrrrrwrrrrn./.nwwwwwwwwwn./.nwwwwwwwwwn./.nrrrrwrrrrn./.nrrrrwrrrrn./..nrrrwrrrn../..nrrrwrrrn../...nrrwrrn.../....nnwnn..../......n......',
  cleave: '...mmm......./..mwwwm..y.../.mwwwwm...y../.mwwwwlL..y../.mwwwlLwm..y./..mwlLwwwm.y./...lLmwwwm.y./..lL..mwwm.y./.lL....mm.y../lL........y../L.......yy.../.....yyy...../.............',
  tough: '............./..nnn...nnn../.nmmmn.nmmmn./nmrrrmnmrrrmn/nmrwrrmrrrrmn/nmrwrrrrrrrmn/nmrrrrrrrrRmn/.nmrrrrrrRmn./..nmrrrrRmn../...nmrrRmn.../....nmRmn..../.....nmn...../......n......',
  riposte: 'm...........m/wm.........mw/.wm.......mw./..wm.....mw../...wm...mw.../....wm.mw..../.....wyw...../....mwywm..../.y.mw...wm.y./.yyw.....wyy./..yy.....yy../.lL.y...y.Ll./lL.........Ll',
  unbroken: '......y....../..y...y...y../...y.....y.../....nnnnn..../...nmmmmmn.../.y.nmmmmmn.y./...nxxmxxn.../...nmmmmmn.../y..nmmxmmn..y/...nmmxmmn.../....nmxmn..../..rrrnnnrrr../.rrrrrrrrrrr.',
  fleet: '....lll....../....lll....../....lll...w../yy..lll..ww../....llL.www../yyy.lllwwww../....lllwww.../yy..llllw..../....lllllll../yyy.lllllllL./....LLLLLLLL./............./.............',
  deathblow: '...ooooooo.../..ooooooooo../.ooooooooooo./.oxxxoooxxxo./.oxrxoooxrxo./.oxxxoooxxxo./.oooooxooooo./..ooooxoooo../...ooooooo.../..moxoxoxom../.mw.ooooo.wm./mw...OOO...wm/w...........w',
  circle: '......r....../.....rrr...../.rr...r...rr./rrrr.ggg.rrrr/.rr.g...g.rr./...g.rrr.g.../...g.rwr.g.../...g.rrr.g.../.rr.g...g.rr./rrrr.ggg.rrrr/.rr...r...rr./.....rrr...../......r......',
});
Object.assign(ICON, {
  lay: '......y....../...y..y..y.../....y...y..../............./..s.s.s....../..s.s.s.s..../..s.s.s.s..../s.sssssss..../ssssssssS..../.sssssssS..../..ssssSS...../..bbbbbb...../..BBBBBB.....',
  blade: '..........mm./.........mwm./........mwwm./.......mwwm../......mwwm.../.....mwwm..../....mwwm...../.y.mwwm....../..yywm......./..Yyy......../.gG..y......./gG.........../G............',
  mark: '......r....../....rrrrr..../..rr..r..rr../..r.......r../.r....r....r./.r...rwr...r./rrr.rwwwr.rrr/.r...rwr...r./.r....r....r./..r.......r../..rr..r..rr../....rrrrr..../......r......',
  ambush: '..rr........./..rRr......../...rr......mm/...r......mwm/..r......mwm./........mwm../...r...mwm.../..rRr.mwm..../..rrymwm...../...r.yy....../....lLyy...../...lL......../..lL.........',
  hunt: '............./.OO.......OO./.OoO.....OoO./.OooOOOOOooO./.OoooooooooO./.OoyxooooyxO./.OooooooooooO/..OooooooooO./...OoooooO.../....OxxxO..../....OoxoO..../.....OOO...../.............',
});
/** Colour and size of everything that flies, except arrows. */
export const SHOT = { fireball: ['#ffa62e', 5], ember: ['#ff8a28', 3], missile: ['#8fb4ff', 2], web: ['#dfe4ee', 4], grease: ['#8a9a3a', 4], stone: ['#a8a0a0', 3], dust: ['#c8b8ff', 3], frost: ['#a8e0ff', 4] };
