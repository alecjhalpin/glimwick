'use strict';
/* The island. Outdoors, lowercase letters are people and things (see ob), digits are buildings
   with D for the door. Indoors, capital letters are people and things and e is the way out. */
const MAPS = {};
const area = (id, o) => { MAPS[id] = Object.assign({ id, ob: {}, b: {}, edge: {} }, o); };
const tr = (who, name, team, hi, win, after, o = {}) => ({ who, name, team, hi, win, after, d: 'down', see: 4, trainer: 1, ...o });

area('lowlamp', {
  name: 'Lowlamp', music: 'village', gate: 'starter', biome: 'grass', edge: { n: 'reedwalk' }, rows: `
TTTTTTTTTT__TTTTTTTTTT
TTP.......FF..,....PTT
TP..1111..__..2222..PT
T...1111..__..2222...T
T,..1D11..L_..22D2..,T
T....__...__....__...T
T..s_____________....T
T...,..._______..,...T
T..+++..___a___..+++.T
T..+,+..__...__..+,+.T
T.......__.,.__......T
T..3333.__...__.4444.T
T..3333.__L..__.4444.T
T..3D33.__...__.44D4.T
T...__..__...__...__.T
T...________________,T
TT..,...b.__....c.TTTT
~~~:::::::==:::::~~~~~
~~~~~~~~~~==~~~~~~~~~~
~~~~~~~~~~==~~~~~~~~~~`,
  b: { 1: { roof: 'roofr', to: 'home' }, 2: { roof: 'roofb', to: 'workshop' }, 3: { roof: 'roofy', style: 'hearth', to: 'hearth_lowlamp' }, 4: { roof: 'roofr', to: 'lowhouse' } },
  ob: {
    s: { sign: 'LOWLAMP\nThe last lit village. Mind the step.' },
    a: { who: 'boy', wander: 1, t: () => flag('starter') ? 'Your Glim is looking at me! Is it looking at me?' : 'The fog came right up to the road last night. Fenn says that only a Glim can walk through it.' },
    b: { who: 'elder', d: 'down', t: 'There were four beacons and one Great Lamp, when I was small. You could read a book on the beach at midnight.' },
    c: { who: 'woman', d: 'left', t: 'Glims happen when lamplight falls on something that has been loved for a long time. That is why so many of them are teapots.' },
  },
});
area('reedwalk', {
  name: 'Reedwalk', music: 'road', biome: 'grass', edge: { s: 'lowlamp', n: 'saltmere' }, enc: [['squabble', 3, 6, 36], ['lintle', 3, 6, 34], ['thimbit', 4, 6, 30]], rows: `
TTTTTTTTTT__TTTTTTTTTT
TT...,....__.....,..TT
T..""""...__..""""...T
T..""""...__..""""".,T
T..""""...__...""""..T
T.....,..___s........T
TTT^^^^^__TT^^^^^^TTTT
T......___........,..T
T..,..__a.....TT.....T
T....___.....TTT..i..T
T...__..""""..TT.....T
T...__.""""""....,...T
T..,__.""""""........T
T...__..""""...T.....T
TT..______________...T
TTT...,..TTT.....__..T
TTTT^^^^TTTT^^^^.__..T
T..............b.__..T
T.""""".....,....__..T
T.""""""...TT...__...T
T.""""""...TT..__.,..T
T..""""......___.....T
T.....,....___..""""TT
T...TT...___...""""""T
T.j.TT..__.....""""""T
T.......__..,...""""TT
TT....,..__.........TT
TTTTTTTTTT__TTTTTTTTTT`,
  ob: {
    s: { sign: 'REEDWALK\nNorth: Saltmere. South: Lowlamp.\nReeds rustle for a reason.' },
    a: tr('girl', 'Pip', [['lintle', 5]], 'I have one Glim and I have been waiting ALL DAY.', 'One was not enough!', 'Your Glim learns faster if you use it. That is the whole trick.', { d: 'down' }),
    b: tr('boy', 'Corin', [['squabble', 5], ['thimbit', 5]], 'Reedwalk rules: whoever blinks first has to battle!', 'I blinked during the battle, too.', 'Strong moves drink lamp oil. Save it up with a small one, then let go!', { d: 'left' }),
    i: { it: 'balm', n: 2 }, j: { it: 'tin', n: 3 },
  },
});
area('saltmere', {
  name: 'Saltmere', music: 'village', gate: 'b1', biome: 'shore', edge: { s: 'reedwalk', e: 'cinderstair' }, fish: [['anglet', 7, 11, 50], ['croakum', 7, 11, 36], ['kettlin', 8, 11, 6], ['clampion', 12, 14, 8]], rows: `
~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~TTTTTT
~~~~::::::~~~~~~::::..,..PTT
~~:::222:::::~:::...4444...T
~~::.222..::::::....4444...T
~~:..222...,..._....44D4.,.T
~~:..2D2......._......_....T
~~:...__..L...._......_....T
~~:...__________________FF__
~::..s__________________FF__
~::......__...L..__..PPTTTTT
~::.1111.__......__....,..TT
~::.1111.__..a...__.3333..TT
~::.1D11L__......__.3333..TT
~::..___.__..,...__.3D33..TT
~::..___________________..TT
~~:....b.__....,...c....,.TT
~~~:.....__..PP.........TTTT
~~~~::...__..T...d...TTTTTTT
~~~~~::..__......TTTTTTTTTTT
~~~~~~TTT__TTTTTTTTTTTTTTTTT`,
  b: { 1: { roof: 'roofy', style: 'hearth', to: 'hearth_saltmere' }, 2: { style: 'beacon', roof: 'roofb', flag: 'b1', to: 'beacon1' }, 3: { roof: 'roofb', to: 'salthouse' }, 4: { roof: 'roofr', to: 'netloft' } },
  ob: {
    s: { sign: 'SALTMERE BEACON\nKeeper: Marlo Brine.\nWipe your feet.' },
    a: { who: 'girl', wander: 1, t: 'Marlo has not come down from the beacon since it went out. He says that he is only resting his eyes.' },
    b: { who: 'sailor', d: 'left', t: () => flag('b1') ? 'Look at that beam! I can see my own boat. It is sinking. But I can SEE it.' : 'No beacon, no boats. No boats, no chips.' },
    c: { who: 'elder', d: 'down', t: 'Tide puts out Ember. Moss drinks up Tide. Ember burns Moss. The rest you learn by losing.' },
    d: { it: 'balm', n: 2 },
  },
});
area('cinderstair', {
  name: 'Cinder Stair', music: 'road', biome: 'rock', edge: { w: 'saltmere', e: 'hollow' }, guard: { e: ['d', 'rival2'] }, enc: [['cobblet', 9, 12, 28], ['coalby', 9, 12, 26], ['filamote', 9, 12, 24], ['gullivant', 15, 15, 5], ['squabble', 8, 11, 13], ['wickit', 9, 11, 4]], rows: `
##################################
#######...""""...########........#
####......"""""".....####..i.....#
###...,...""""""........##......##
##.......................^^...####
##..##.....,...____......##...####
#...###...._______a_.....##..#####
#...####.___....#__....###..######
#s...###__.....###__...###....####
_____..__..b...####__..####.._____
________.......####.__...##.._____
####....""""...####..__.....__..##
####...""""""..#####..__.c.__..###
####...""""""...####...______.####
#####...""""....#####...___..#####
######.......................#####
#####..O..,.....d....""""...######
#####......OO.......""""""..######
######.j...OO...OO..""""""########
##################################`,
  ob: {
    s: { sign: 'CINDER STAIR\nEast: the Hollow, and Brasshollow beyond it.\nLoose stones. Some of them are Glims.' },
    a: tr('miner', 'Dob', [['coalby', 10], ['cobblet', 11]], 'You there! Hold my lamp. No? Then we shall have to battle.', 'I should have held my own lamp.', 'Stone shrugs off Plain and Ember. Bring a Tide or a Moss up here.', { d: 'left' }),
    b: tr('woman', 'Maren', [['filamote', 11], ['lintle', 11]], 'I climb these stairs every morning for my health. And for this.', 'My health!', 'If a Glim is numb, use a Pepper Tonic. They pull such faces.', { d: 'down' }),
    c: tr('sailor', 'Hobb', [['squabble', 11], ['anglet', 11], ['croakum', 12]], 'I am lost. I was at sea on Tuesday.', 'Still lost, and now poorer.', 'Is that way the sea? Everybody points a different way.', { d: 'up' }),
    d: { who: 'perrin', d: 'left', if: () => !flag('rival2'), see: 7, run: function* (o) { yield* rival(2, o); } },
    i: { it: 'brass', n: 2 }, j: { it: 'match', n: 1 },
  },
});
area('hollow', {
  name: 'The Hollow', music: 'cave', cave: 1, dark: 46, biome: 'cave', edge: { w: 'cinderstair', e: 'brasshollow' }, guard: { e: ['b', 'cinch1'] }, rate: .075, enc: [['coalby', 12, 15, 28], ['cobblet', 12, 15, 28], ['sporling', 12, 15, 24], ['ticktoise', 13, 16, 8], ['murkling', 13, 15, 12]], rows: `
##############################
##......########......########
#...X....#####....a.....######
#........####............#####
##...__________......i..######
####_####...##___.....########
###__###..X..###__.###########
__________....####_####...####
_____..####...####____......##
###...######.#######__..X...##
####.########.######.__......#
###...#####....#####..__....##
##..j..###......#####..__..###
##.....##...~~...#####..___b__
###...###..~~~~...####...____c
####.####..~~~~...#####..#####
###....###..~~...######..#####
##......##......#######...####
##..X....###...######......###
##.......####.######...k...###
###....d..........###.....####
#####...#####....#############
##############################`,
  ob: {
    a: tr('snuffer', 'Snuffer', [['murkling', 13], ['sootkit', 14]], 'Lamp oil goes IN the barrels. Lamplighters go OUT of the cave.', 'You are dreadfully bright.', 'We are not wicked. We are just very, very tired of the light.', { see: 3 }),
    d: tr('snuffer', 'Snuffer', [['coalby', 14], ['murkling', 14]], 'Hush. The fog is trying to sleep.', 'Now you have woken it.', 'Dame Vesper hears it crying, you know. Every night.', { d: 'right' }),
    b: { who: 'cinch', d: 'left', if: () => !flag('cinch1'), see: 5, run: function* (o) {
      yield* say('Stop there. This tunnel is closed, on account of me standing in it.', { name: 'Cinch' });
      yield* say('Dame Vesper wants the beacons dark, and dark they shall be. I am very punctual about it.', { name: 'Cinch' });
      if (!(yield* duel({ who: 'cinch', name: 'Cinch', team: [['murkling', 15], ['hushlet', 15], ['sootkit', 16]], win: 'I shall have to write this up.', coin: 700, boss: 1 }))) return;
      yield* say('Fine! Go and light your little lamp. It only makes the fog lonelier.', { name: 'Cinch' });
      set('cinch1'); yield* fadeOut(); refresh(); yield* fadeIn(); yield* say('Cinch slipped away, and left some lanterns behind.'); yield* give('brass', 5);
    } },
    c: { who: 'snuffer', d: 'left', if: () => !flag('cinch1'), t: 'I am only here to hold the barrel.' },
    i: { it: 'salve', n: 1 }, j: { it: 'brass', n: 2 }, k: { it: 'wax', n: 1 },
  },
});
area('brasshollow', {
  name: 'Brasshollow', music: 'village', gate: 'b2', biome: 'rock', edge: { w: 'hollow', n: 'thistlemoor' }, rows: `
############__############
########....FF....########
####..222...__...4444..###
###...222...__...4444...##
##....222...__...4D44...##
##....2D2..L__....__....##
#......__..____s__.......#
#...____________.....,...#
###.__...__...........####
____a_...__.L..3333....###
______...__....3333....###
####.,...__....3D33..b..##
###......__.....__......##
##..1111.__________.....##
##..1111.____~~~~__..OO.##
##..1D11..__~~~~~~_...O.##
##...__...__~~~~~~_c...###
###..______L.~~~~......###
####....,.......,....#####
##########################`,
  b: { 1: { roof: 'roofy', style: 'hearth', to: 'hearth_brass' }, 2: { style: 'beacon', roof: 'roofy', flag: 'b2', to: 'beacon2' }, 3: { roof: 'roofr', to: 'clockhouse' }, 4: { roof: 'roofb', to: 'brasshouse' } },
  ob: {
    s: { sign: 'BRASSHOLLOW BEACON\nKeeper: Ottoline Grist.\nRing once. She will know.' },
    a: { who: 'miner', d: 'down', t: 'You came through the Hollow? On FOOT? Go to the Hearth, sit down, eat something.' },
    b: { who: 'girl', wander: 1, t: 'Everything here ticks. My gran ticks. We had her looked at.' },
    c: { who: 'man', d: 'left', t: () => flag('b2') ? 'Beacon is lit, clocks are right, tea is at four. Lovely.' : 'With the beacon out, every clock in town stopped at ten past nine. I have been late for a week.' },
  },
});
area('thistlemoor', {
  name: 'Thistle Moor', music: 'road', biome: 'moor', tint: [255, 222, 165, .55], edge: { s: 'brasshollow', n: 'galehead' }, enc: [['dandicub', 18, 22, 24], ['vaneling', 18, 22, 24], ['hushlet', 18, 22, 18], ['grandmoth', 19, 22, 12], ['cuirat', 19, 22, 12], ['tufflet', 18, 21, 5], ['ticktoise', 18, 21, 5]], rows: `
############__############
####....,...__....,...####
##..""""....__......""".##
#..""""""...__a....""""".#
#..""""""..___.....""""".#
#...""""..__..,.....""...#
#.,.......__.............#
###^^^^###__##^^^^^^^^####
#.........__.............#
#..i......___..,...PP....#
#..........___....PPPP.,.#
#..++++++...__....PPP....#
#..+""""+...__b..........#
#..+""""+..__............#
#..+""""+.__....""""""...#
#..++.+++.__...""""""""..#
#.....,...__...""""""""..#
#..~~.....__....""""""...#
#.~~~~....___............#
#.~~~~~...._____.........#
#..~~~~........___..+++..#
#...~~...,..c...__..+h+..#
#...............__..+....#
####^^^^^^###.TT__TT^^^^##
#...........j...__.......#
#..""""""....,..__.......#
#.""""""""....d__..TT....#
#.""""""""....__...TTT...#
#..""""""....__.....T.e..#
##..........__....,.....##
####........__........####
############__############`,
  ob: {
    a: tr('moor', 'Bracken', [['dandicub', 21], ['hedgeram', 22]], 'I keep sheep. Some of them are hedges.', 'Baa.', 'A Glim that grows changes its shape. Hold B if you like the old shape better.', { d: 'left' }),
    b: tr('woman', 'Tansy', [['grandmoth', 21], ['vaneling', 21]], 'The wind told me that you were coming. It also told me your shoe size.', 'It did not mention this.', 'Gale is quick, but Stone does not care.', { d: 'left' }),
    c: tr('man', 'Osric', [['cairnaby', 20], ['croakum', 20], ['cuirat', 21]], 'This is a perfectly good moor and you are standing on it.', 'Very well. Share it.', 'The scarecrow in that pen has moved since Thursday.', { d: 'right' }),
    d: tr('snuffer', 'Snuffer', [['murkling', 20], ['hushlet', 20]], 'I came up here for the quiet. Then you.', 'So much for the quiet.', 'They say the fog has a face. I hope that it is a nice one.', { d: 'right', see: 3 }),
    e: { it: 'salve', n: 2 }, i: { it: 'bell', n: 3 }, j: { it: 'wax', n: 1 },
    h: { glim: 'haystalk', lv: 24, once: 'haystalk', t: 'A scarecrow. It is breathing.' },
  },
});
area('galehead', {
  name: 'Galehead', music: 'village', gate: 'b3', biome: 'moor', tint: [255, 232, 195, .5], edge: { s: 'thistlemoor', w: 'drownwood' }, fish: [['anglet', 22, 26, 60], ['gullivant', 24, 27, 30], ['clampion', 24, 27, 10]], rows: `
~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~
~~####~~~~~222~~~~####~~~~
~####....#.222.#....####~~
###......s.222.......###~~
##...,.....2D2...,....##~~
##........L._..........##~
FF__________________...##~
FF______.....______.....##
####.....,.....__....4444#
###..3333......__....4444#
##...3333..,...__....44D4#
##...3D33......__.....__.#
##....__...a...__L....__.#
#.....___________________#
#..1111..__..,.......b.,.#
#..1111..__......+++++...#
#..1D11..__..PP..+,,,+..##
##..__...__.PPP..+++++.###
###.______L......c....####
#########__###############`,
  b: { 1: { roof: 'roofy', style: 'hearth', to: 'hearth_gale' }, 2: { style: 'beacon', roof: 'roofr', flag: 'b3', to: 'beacon3' }, 3: { roof: 'roofb', to: 'moonhouse' }, 4: { roof: 'roofr', to: 'galehouse' } },
  ob: {
    s: { sign: 'GALEHEAD BEACON\nKeeper: Wren Halloran.\nHold on to your hat.' },
    a: { who: 'boy', wander: 1, t: 'I let go of my kite in the spring, and it came back with a job.' },
    b: { who: 'moor', d: 'down', t: 'Drownwood is west of here. When it is dark there, stay close to your own light.' },
    c: { who: 'woman', d: 'left', t: () => flag('b3') ? 'You can see Duskfen from the cliff again. It looks damp.' : 'Wren used to fly off the beacon for fun. On purpose, I mean.' },
  },
});
area('drownwood', {
  name: 'Drownwood', music: 'cave', dark: 50, biome: 'wood', edge: { e: 'galehead', w: 'duskfen' }, tint: [150, 195, 225, .55], guard: { w: ['c', 'cinch2'] }, enc: [['sporling', 23, 26, 24], ['hushlet', 23, 26, 18], ['murkling', 23, 27, 22], ['sootkit', 23, 26, 22], ['toadstole', 25, 27, 9], ['owlibi', 26, 28, 5]], rows: `
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT
TT...""""TTTTT.....,TTTTT...j...TT
T...""""""TTT..."""...TTT.""""..TT
T...""""""TT..."""""...TT.""""".TT
TT...""""......"""""....T..""""..T
TTT......TTT....""".......TT....TT
TTTT.TTTTTTTT.......TTT..TTTT.TTTT
TT....TTT..TTTT..TTTTTT..TTT___TTT
T..i...T....TTT..TTTTTTT.TT__a____
T.......Y....T...TT....T...__.____
TT....TTTT.......T......TT__..TTTT
TTT.TTTTTTTT..b_____.._____..TTTTT
TT..TTT....T.__..TT___.TT...TTTTTT
T....T..""..__..TTTT..TTTT....TTTT
T........""__...TTT....TTTT....TTT
_c__..T."""_...TTT."""..TT..""".TT
____d__..""_TT.TT."""""....."""".T
TTTT..__..__TTTTT."""""..Y..""""TT
TTTTT..____..TTTT..""".......""..T
TTTT..........TT.......TTT......TT
TTTTT..."""..TTTTT...TTTTTTT..k.TT
TTTTTT."""..TTTTTTTTTTTTTTTTT..TTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT`,
  ob: {
    a: tr('snuffer', 'Snuffer', [['murkling', 25], ['toadstole', 25]], 'This wood was dark before it was fashionable.', 'It is still dark. So there.', 'Cinch is up ahead. He has a list. You are on it twice.', { d: 'left', see: 3 }),
    b: tr('snuffer', 'Snuffer', [['flueline', 25], ['murkling', 25], ['hushlet', 24]], 'Put that light out! You are waking the mushrooms.', 'Now the mushrooms are up.', 'Dame Vesper kept the Great Lamp once. Forty years. Ask her why she stopped.', { d: 'right' }),
    c: { who: 'cinch', d: 'right', if: () => !flag('cinch2'), see: 6, run: function* (o) {
      yield* say('You again. I have you down here as "delayed". I shall amend it to "stopped".', { name: 'Cinch' });
      if (!(yield* duel({ who: 'cinch', name: 'Cinch', team: [['owlibi', 27], ['toadstole', 27], ['flueline', 28], ['murkmaw', 29]], win: 'My list! It has gone everywhere!', coin: 1600, boss: 1 }))) return;
      yield* say('Three beacons lit, and still it cries. Do you never listen? No. You only ever shine.', { name: 'Cinch' });
      set('cinch2'); yield* fadeOut(); refresh(); yield* fadeIn(); yield* give('storm', 5);
    } },
    d: { who: 'snuffer', d: 'right', if: () => !flag('cinch2'), t: 'I am still only here to hold the barrel.' },
    i: { it: 'locket', n: 1 }, j: { it: 'wax', n: 1 }, k: { it: 'elixir', n: 1 },
  },
});
area('duskfen', {
  name: 'Duskfen', music: 'village', gate: 'b4', biome: 'fen', tint: [205, 190, 255, .45], edge: { e: 'drownwood', n: 'longstair' }, fish: [['fenmonger', 27, 30, 40], ['anglet', 25, 29, 40], ['lurelei', 28, 31, 20]], enc: [['croakum', 26, 29, 38], ['fenmonger', 28, 30, 22], ['murkling', 26, 28, 24], ['toadstole', 27, 30, 16]], rows: `
TTTTTTTTTTTT__TTTTTTTTTTTT
TTTY..~~~...FF...~~~..YTTT
TT...~~~~~..__..~~~~~...TT
T.222.~~~...__...~~~.....T
T.222....MM.__.MM...4444.T
T.222...MMM.__.MMM..4444.T
T.2D2...MM..__..MM..4D44.T
T..__.......L_.......__..T
T..____________________..T
T.s_______________________
~~~==~~~~~___~~~~~~_______
~~~==~~~~~___a~~~~~~~..TTT
T..__..Y..___.....~~~~..TT
T..__.....___..1111~~~..TT
T.MMMM..L.___..1111.~~...T
T.MMMMM...___..1D11.....YT
T..MMMM.b.___...__..MMM..T
TY..MM....________.MMMMM.T
TT.........____.....MMM.TT
TTTTTTTTTTTTTTTTTTTTTTTTTT`,
  b: { 1: { roof: 'roofy', style: 'hearth', to: 'hearth_dusk' }, 2: { style: 'beacon', roof: 'plum', flag: 'b4', to: 'beacon4' }, 4: { roof: 'roofb', to: 'duskhouse' } },
  ob: {
    s: { sign: 'DUSKFEN BEACON\nKeeper: Old Nettie Murk.\nKnock loudly. Then run.' },
    a: { who: 'witch', d: 'down', t: 'Nettie is a hundred and six. She says that it is mostly spite.' },
    b: { who: 'man', wander: 1, t: () => flag('b4') ? 'All four! Then there is only the Long Stair left, and herself at the top of it.' : 'You hear that? Like a whale, a long way down. It started on the night that the Great Lamp died.' },
  },
});
area('longstair', {
  name: 'The Long Stair', music: 'final', biome: 'rock', tint: [255, 196, 190, .5], edge: { s: 'duskfen' }, enc: [['cairnaby', 31, 33, 20], ['vaneglory', 31, 34, 16], ['horolith', 31, 34, 14], ['murkmaw', 31, 34, 16], ['stokemole', 31, 34, 16], ['incandela', 31, 34, 12], ['dandylord', 31, 34, 6]], rows: `
~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~222~~~~~~~~~~
~~#######222#######~~~
~####....222.....###~~
####.....2D2......###~
###...L..._...L....###
###......._.......####
####......_.......####
#####....__....#######
#######..__..#########
######...f_.....######
#####...__..""""..####
####...__..""""""..###
###...__...""""""..###
###..___.a..""""..####
####..____.......#####
#######.___########^##
#####...b___........##
###..""""..___.......#
##..""""""..._c__....#
##..""""""......___..#
###..""""....i...__.##
####^^^^####...d.__###
###.........##..__####
##..""""""...##.__..##
#..""""""""..#.__....#
#..""""""""....__....#
##..""""""....__..j.##
###...........__...###
#####...e.....__..####
######......___..#####
########...__...######
##########__##########`,
  b: { 2: { style: 'beacon', roof: 'roofr', flag: 'dawn', to: 'greatlamp' } },
  ob: {
    a: tr('witch', 'Hesper', [['murkmaw', 34], ['owlibi', 34], ['toadstole', 34]], 'Nobody climbs the Long Stair by accident.', 'Then climb it on purpose.', 'Four flames open the door at the top. You have them all in your coat.', { d: 'left' }),
    b: tr('miner', 'Old Dob', [['stokemole', 33], ['cairnaby', 33], ['horolith', 34]], 'You! You never did hold my lamp.', 'Best lamp I ever lost.', 'Mind the third step. It is not a step.', { d: 'right' }),
    c: tr('sailor', 'Hobb', [['gullivant', 32], ['lurelei', 32], ['clampion', 32]], 'This is DEFINITELY not the sea.', 'I can see it from here, though!', 'All that way up, and the sea was behind me.', { d: 'down' }),
    d: tr('snuffer', 'Snuffer', [['murkmaw', 32], ['flueline', 33]], 'The Dame asked not to be disturbed.', 'She will be SO disturbed.', 'Go on, then. Be kind to her.', { d: 'down', see: 3 }),
    e: tr('moor', 'Bracken', [['briarhorn', 33], ['dandylord', 32]], 'The sheep got up here. All of them. I do not know how.', 'Baa, again.', 'It is a fine view for a hedge.', { d: 'right' }),
    f: { who: 'perrin', d: 'down', if: () => !flag('rival3'), see: 5, run: function* (o) { yield* rival(3, o); } },
    i: { it: 'elixir', n: 1 }, j: { it: 'storm', n: 3 },
  },
});

/* ---------- indoors ---------- */
const room = (id, o) => area(id, { inside: 1, music: 'indoors', biome: 'indoors', ...o });
const hearth = (id, name, extra) => room('hearth_' + id, {
  name: name + ' Hearth', wall: 'roofr', music: 'hearth', hearth: id, rows: `
##########
#nn.hh.nn#
#.A....S.#
#kkk..kkk#
#........#
#.rrrr..p#
#.rrrr.C.#
#W.rr....#
####e#####`,
  ob: { A: { who: 'host', d: 'down', run: function* () { yield* hearthHost(id); } }, S: { who: 'shop', d: 'down', run: function* () { yield* shop(extra); } }, C: { who: 'carter', d: 'left', run: function* () { yield* cart(); } }, W: { prop: 'shelf', run: function* () { yield* shelfMenu(); } } },
});
hearth('lowlamp', 'Lowlamp', ['tin', 'balm', 'tonic']);
hearth('saltmere', 'Saltmere', ['tin', 'balm', 'tonic', 'bell']);
hearth('brass', 'Brasshollow', ['tin', 'brass', 'balm', 'salve', 'tonic', 'bell', 'match']);
hearth('gale', 'Galehead', ['brass', 'balm', 'salve', 'tonic', 'bell', 'match']);
hearth('dusk', 'Duskfen', ['brass', 'storm', 'salve', 'elixir', 'tonic', 'bell', 'match']);

room('home', { name: 'Home', rows: `
##########
#b.p.h..d#
#.......d#
#..tt....#
#..tt.A..#
#........#
#.rrr...p#
#.rrr....#
####e#####`,
  ob: { A: { who: 'gran', d: 'left', run: function* () {
    if (!flag('starter')) { yield* say("Up at last! Master Fenn has been knocking since six. He's in the workshop with the blue roof, and he says that it can't wait.", { name: 'Gran' }); return; }
    if (flag('dawn')) { yield* say('I left the lamp in the window every night, you know. Just in case it helped.', { name: 'Gran' }); }
    else yield* say('Sit down a minute. Your Glims, too. Even the damp one.', { name: 'Gran' });
    yield* restParty(); yield* say('There. Everyone is bright again. Off you go, and wear the scarf.', { name: 'Gran' });
  } } } });
room('workshop', { name: "Fenn's Workshop", wall: 'roofb', rows: `
##########
#nnn.bb.b#
#........#
#..F..P..#
#..ttt...#
#..ttt...#
#........#
#p.....ww#
####e#####`,
  ob: { F: { who: 'fenn', d: 'down', run: function* () { yield* fennTalk(); } }, P: { who: 'perrin', d: 'left', if: () => !flag('starter'), t: 'I have been here since five. Fenn says that is not how turns work.' } } });
room('lowhouse', { name: 'House', rows: `
##########
#b.b.h...#
#........#
#.tt..A..#
#.tt.....#
#......B.#
#p....rr.#
#.....rr.#
####e#####`,
  ob: { A: { who: 'man', d: 'left', t: 'In a battle, watch the oil. It fills by one each turn. The grandest move in the world is no use with an empty lamp.' }, B: { who: 'girl', wander: 1, t: 'You can carry five Glims. The rest wait on the shelf at any Hearth, and they gossip.' } } });
room('salthouse', { name: 'House', wall: 'roofb', rows: `
##########
#bb..h..b#
#........#
#.tt.....#
#.tt.A...#
#........#
#p...rrr.#
#w...rrr.#
####e#####`,
  ob: { A: { who: 'woman', d: 'down', t: () => flag('b1') ? 'My brother Marlo came to supper last night. First time since the winter. He had three helpings.' : 'My brother keeps the beacon. He took it hard when it went out. Go and be loud at him, would you?' } } });
room('netloft', { name: 'Net Loft', wall: 'white', rows: `
##########
#ww.nn.ww#
#w.......#
#....A...#
#.tt.....#
#.tt.....#
#......ww#
#p....www#
####e#####`,
  ob: { A: { who: 'sailor', d: 'down', run: function* () {
    if (G.items.rod) { yield* say('Stand by the water, press A, and be patient. Or be lucky. I have only ever been lucky.', { name: 'Tolliver' }); return; }
    yield* say('Too foggy to fish! But Glims are not fish. They will come to a light. Here, have my second-best one.', { name: 'Tolliver' });
    yield* give('rod', 1); yield* say('Face any water and press A.', { name: 'Tolliver' });
  } } } });
room('clockhouse', { name: 'Clockmaker', wall: 'roofy', rows: `
##########
#bnbnbnb.#
#........#
#kkk.....#
#.A......#
#....rr..#
#....rr..#
#w......p#
####e#####`,
  ob: { A: { who: 'elder', d: 'right', run: function* () {
    const n = Object.keys(G.got).length;
    if (flag('tockgift')) { yield* say('Is it keeping time? Four minutes slow, I expect. Be patient with it.', { name: 'Horace' }); return; }
    if (n < 10) { yield* say(`I have a Glim here who wants to see the world, but only with somebody curious. Come back when you have caught ten kinds. You have ${n}.`, { name: 'Horace' }); return; }
    yield* say(`${n} kinds! You are curious enough for two. Take this one, and wind it on Sundays.`, { name: 'Horace' });
    set('tockgift'); yield* receiveGlim(makeGlim('ticktoise', 20, { knack: [8, 8, 8, 8] }));
  } } } });
room('brasshouse', { name: 'House', wall: 'white', rows: `
##########
#b.h..bb.#
#........#
#....tt..#
#.A..tt..#
#........#
#rr.....p#
#rr...B..#
####e#####`,
  ob: { A: { who: 'woman', d: 'right', t: 'The Snuffers came for our lamp oil, very politely. One of them did the washing-up.' }, B: { who: 'boy', wander: 1, t: 'Spark hates Stone. Ottoline has both. I would bring something wet or something leafy.' } } });
room('moonhouse', { name: 'House', wall: 'roofb', rows: `
##########
#p.bb.h.d#
#.......d#
#..A.....#
#.....tt.#
#.....tt.#
#.rrr....#
#.rrr...w#
####e#####`,
  ob: { A: { who: 'girl', d: 'down', run: function* () {
    if (flag('locketdone')) { yield* say('I wear it every day now. The little moth inside says hello.', { name: 'Isla' }); return; }
    if (!G.items.locket) { yield* say('I dropped my locket in Drownwood when I ran from the fog. It was my mother\'s. There is a moth in the lid.', { name: 'Isla' }); return; }
    yield* say('My locket! You went into the wood for it? For ME?', { name: 'Isla' }); delete G.items.locket; set('locketdone');
    yield* say('Take these. My uncle makes them. They are much too good to use, so use them.', { name: 'Isla' }); yield* give('storm', 5); yield* give('wax', 2);
  } } } });
room('galehouse', { name: 'House', rows: `
##########
#bb.h.p.b#
#........#
#.ttt....#
#.ttt.A..#
#........#
#....rr..#
#w...rr..#
####e#####`,
  ob: { A: { who: 'moor', d: 'left', t: 'There is an old tale that the first Glim was a stag. Someone left a lamp out for a stranger, and in the morning it had walked off with the light on its head.' } } });
room('duskhouse', { name: 'House', wall: 'plum', rows: `
##########
#bbb.h.bb#
#........#
#.tt.....#
#.tt..A..#
#........#
#p..rr...#
#w..rr..p#
####e#####`,
  ob: { A: { who: 'elder', d: 'left', t: 'Vesper kept the Great Lamp for forty years. On the last night, she saw what it was that swam towards it, and how sad it was to be chased off by the beam. So she put the lamp out. She meant it kindly.' } } });

const keeper = (n, o) => ({ who: o.who, d: 'down', run: function* () { yield* keeperTalk(n, o); } });
room('beacon1', { name: 'Saltmere Beacon', wall: 'tide', floor: 'stone', music: 'cave', rows: `
###########
#q..uuu..q#
#...uKu...#
#gg.uuu.gg#
#gg.....gg#
#ggggg.ggg#
#....A....#
#.ggggggg.#
#.g..I..g.#
#.g.....g.#
#...ggg...#
#..B......#
#####e#####`,
  ob: {
    K: keeper(1, { who: 'marlo', name: 'Marlo Brine', team: [['anglet', 8], ['croakum', 9], ['teacrag', 11]], coin: 1200, hi: ['Shh. If you listen, you can hear the lamp not being lit.', 'I let it go out, you know. I looked away for a minute, and the fog was just there, like a guest. And I thought: what is the use?', 'You want to light it? Then show me one good reason. Show me with the loud one.'], win: 'Ha! There it is. I had forgotten the noise that hope makes.', after: 'Come up and see the beam any time. Wipe your feet.' }),
    A: tr('sailor', 'Bosun Tib', [['squabble', 8], ['anglet', 8]], 'Keeper is not in. I mean, he is in, but he is not IN.', 'Go on up. Be gentle. But loud.', 'He laughed yesterday. It was at me, but still.', { d: 'left' }),
    B: { who: 'girl', d: 'right', t: 'Marlo keeps Tide Glims. Moss and Spark are good against them. I am not supposed to tell you that.' },
    I: { it: 'salve', n: 1 },
  } });
room('beacon2', { name: 'Brasshollow Beacon', wall: 'roofy', floor: 'wood', music: 'cave', rows: `
###########
#q.wuuuw.q#
#..wuKuw..#
#...uuu...#
#wwww.wwww#
#........A#
#.wwwwwww.#
#.....w..I#
#wwww.w.ww#
#.......B.#
#.wwwwCww.#
#.........#
#####e#####`,
  ob: {
    K: keeper(2, { who: 'ottoline', name: 'Ottoline Grist', team: [['filamote', 16], ['cairnaby', 17], ['ticktoise', 17], ['incandela', 19]], coin: 2100, hi: ['Nine and ten, and that is the time you came in. It is also the time it was last week. I cannot fix it.', 'I have had this beacon in four hundred pieces and back again. There is nothing wrong with it. That is what is so AWFUL.', 'So it is not the machine. Perhaps it is me. Come on, then. Test the parts.'], win: 'Oh! It did not need mending. It needed COMPANY.', after: 'It ticks so nicely now. Do you hear? Do not answer. Listen.' }),
    A: tr('miner', 'Fettle', [['coalby', 16], ['ticktoise', 17]], 'Mind the crates. Mind the OTHER crates.', 'You did not mind the crates.', 'She has a big one that glows. It bites.', { d: 'left', see: 6 }),
    B: tr('man', 'Spindle', [['filamote', 16], ['cuirat', 17]], 'Appointments only! Do you have an appointment?', 'I shall write you in.', 'Four hundred pieces. I had to label them.', { d: 'left', see: 5 }),
    C: { who: 'girl', d: 'down', t: 'Numbness is horrid. Half as fast, and sometimes you just stand there. Take a Pepper Tonic.' },
    I: { it: 'match', n: 1 },
  } });
room('beacon3', { name: 'Galehead Beacon', wall: 'gale', floor: 'stone', music: 'cave', rows: `
###########
#q..uuu..q#
#vv.uKu.vv#
#vv.uuu.vv#
#v.......v#
#vvvv.vvvv#
#..A......#
#.vvvvvvv.#
#.v..I..v.#
#.vv...vv.#
#.........#
#vvv.C.vvv#
#.....B...#
#####e#####`,
  ob: {
    K: keeper(3, { who: 'wren', name: 'Wren Halloran', team: [['grandmoth', 23], ['gullivant', 23], ['dandylord', 24], ['vaneglory', 25]], coin: 3000, hi: ['Careful, there is no rail. There was a rail. I found it slowed me down.', 'When the beacon was lit I would jump, and the warm air would catch me. Every night for nine years.', 'Now there is no warm air. Do you know what that is like? No? Then come and BLOW ME OVER.'], win: 'Oh, I felt that. That was a proper gust. Quick, LIGHT IT, before I think about it!', after: 'I jumped last night! It caught me! I have a bruise the shape of the shed!' }),
    A: tr('moor', 'Heath', [['vaneling', 23], ['grandmoth', 23]], 'You need to be a bit off balance to work here.', 'Whoa. Whoa. Whoa.', 'She is not mad. She is just very well ventilated.', { d: 'right', see: 6 }),
    B: { who: 'woman', d: 'left', t: 'Gale Glims, every one. Bring Stone. Bring a LOT of Stone.' },
    C: tr('girl', 'Swift', [['gullivant', 23], ['incandela', 23]], 'I am next in line to be Keeper. Fight me for it! No? Fight me anyway!', 'I am still next in line.', 'When Wren jumps, I am the one who fetches the ladder.', { d: 'down', see: 3 }),
    I: { it: 'wax', n: 1 },
  } });
room('beacon4', { name: 'Duskfen Beacon', wall: 'plum', floor: 'wood', music: 'cave', dark: 40, rows: `
###########
#q..uuu..q#
#b..uKu..b#
#b..uuu..b#
#bbb...bbb#
#....A....#
#.bbbbbbb.#
#.b..I..b.#
#.b.bbb.b.#
#.........#
#bbbb.bbbb#
#..B......#
#####e#####`,
  ob: {
    K: keeper(4, { who: 'nettie', name: 'Old Nettie Murk', team: [['flueline', 29], ['toadstole', 29], ['haystalk', 30], ['lurelei', 30], ['dolmenace', 33]], coin: 4200, hi: ['Who is that? Speak up. I can see you perfectly well, I just want to hear you say it.', 'I put my own beacon out, dear. Nobody took it. Vesper asked me to, and she is my oldest friend, and she was crying.', 'I have wondered ever since if it was a kindness. Help an old woman make up her mind.'], win: 'Well! That settles that. You cannot comfort a thing by hiding from it.', after: 'Go up the Long Stair, dear. Tell Vesper that Nettie says to come home for supper.' }),
    A: tr('witch', 'Sable', [['owlibi', 29], ['murkmaw', 30]], 'It is not gloomy. It is ATMOSPHERIC.', 'You have ruined the atmosphere.', 'Ember is good against Shade. So is a good strong Gale.', { d: 'down', see: 3 }),
    B: { who: 'elder', d: 'right', t: 'I came in to read the meter in the spring. I cannot find the door. Do not tell me. I like it.' },
    I: { it: 'elixir', n: 1 },
  } });
room('greatlamp', { name: 'The Great Lamp', wall: 'shade', floor: 'stone', music: 'final', rows: `
#############
#vv..uuu..vv#
#v..uuLuu..v#
#v..uuuuu..v#
#v..uuVuu..v#
#v...uuu...v#
#vv...u...vv#
#vvvv.u.vvvv#
#vvvv.u.vvvv#
#..q..u..q..#
#.....u.....#
#..q..u..q..#
#.....u.....#
######e######`,
  ob: {
    V: { who: 'vesper', d: 'up', if: () => !flag('dawn'), run: function* (o) { yield* finale(o); } },
    L: { prop: 'lamp', run: function* () { yield* greatLampTalk(); } },
  } });

/* ---------- unpack ---------- */
for (const m of Object.values(MAPS)) {
  const rows = m.rows.split('\n').filter(r => r.length); m.w = Math.max(...rows.map(r => r.length)); m.h = rows.length;
  const isOb = c => m.inside ? c >= 'A' && c <= 'Z' : c >= 'a' && c <= 'z';
  m.objects = []; m.buildings = []; m.bad = rows.map((r, i) => r.length === m.w ? null : `${m.id} row ${i} is ${r.length} not ${m.w}`).filter(Boolean);
  const raw = rows.map(r => [...r.padEnd(m.w, m.inside ? '#' : 'T')]), box = {};
  raw.forEach((r, y) => r.forEach((c, x) => {
    if (/\d/.test(c)) { const b = box[c] = box[c] || { x0: x, x1: x, y0: y, y1: y }; b.x1 = Math.max(b.x1, x); b.x0 = Math.min(b.x0, x); b.y1 = Math.max(b.y1, y); }
    if (isOb(c) && !(c === 'D' && !m.inside)) { if (!m.ob[c]) m.bad.push(`${m.id} has no ${c}`); m.objects.push({ key: m.id + ':' + c, ...m.ob[c], x, y }); }
  }));
  for (const k in m.ob) if (!m.objects.some(o => o.key === m.id + ':' + k)) m.bad.push(`${m.id} never places ${k}`);
  for (const k in box) { const b = box[k], def = m.b[k]; let door = b.x0; for (let x = b.x0; x <= b.x1; x++) if (raw[b.y1][x] === 'D') door = x; m.buildings.push({ x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1, door, ...def }); }
  m.tiles = raw.map((r, y) => r.map((c, x) => isOb(c) ? (m.inside ? (raw[y][x - 1] === 'u' ? 'u' : '.') : m.enc && raw[y][x - 1] === '_' ? '_' : raw[y][x - 1] === '_' || raw[y][x + 1] === '_' ? '_' : '.') : /[\dD]/.test(c) && !m.inside ? '.' : c));
  m.fogTiles = []; m.tiles.forEach((r, y) => r.forEach((c, x) => { if (c === 'F') { m.fogTiles.push([x, y]); r[x] = '_'; } }));
  if (m.inside) m.tiles.forEach((r, y) => r.forEach((c, x) => { if (c === 'e') m.exit = { x, y }; }));
}
for (const m of Object.values(MAPS)) for (const b of m.buildings) if (MAPS[b.to]) MAPS[b.to].out = { map: m.id, x: b.door, y: b.y + b.h };
