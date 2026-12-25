'use strict';
/* ---------- kinds: what each is strong against, and what shrugs it off ---------- */
const KINDS = ['plain', 'ember', 'tide', 'moss', 'gale', 'stone', 'spark', 'shade'];
const KIND_PAL = { plain: 'hay', ember: 'ember', tide: 'tide', moss: 'moss', gale: 'gale', stone: 'rock', spark: 'spark', shade: 'shade' };
const STRONG = { plain: [], ember: ['moss', 'shade'], tide: ['ember', 'stone'], moss: ['tide', 'stone'], gale: ['moss', 'shade'], stone: ['ember', 'gale', 'spark'], spark: ['tide', 'gale'], shade: ['spark', 'plain'] };
const WEAK = { plain: ['stone', 'shade'], ember: ['tide', 'stone', 'ember'], tide: ['moss', 'tide'], moss: ['ember', 'gale', 'moss'], gale: ['stone', 'spark'], stone: ['moss', 'tide'], spark: ['moss', 'stone', 'spark'], shade: ['ember', 'shade'] };
const kindMult = (k, kinds) => kinds.reduce((m, t) => m * (STRONG[k].includes(t) ? 1.6 : WEAK[k].includes(t) ? .6 : 1), 1);

/* ---------- moves: name, kind, power, accuracy, oil, effect, note ---------- */
const MOVES = {};
const mv = (id, n, k, pow, acc, oil, fx, d) => MOVES[id] = { id, n, k, pow, acc, oil, fx: fx || null, d };
mv('flicker', 'Flicker', 'plain', 22, 100, 0, null, 'A last, oil-less glimmer.');
mv('nudge', 'Nudge', 'plain', 36, 100, 0, null, 'A firm little shove.');
mv('headlong', 'Headlong', 'plain', 62, 95, 1, null, 'Charges without looking.');
mv('clatter', 'Clatter', 'plain', 86, 95, 2, null, 'Hits like a dropped drawer of spoons.');
mv('lastwick', 'Last Wick', 'plain', 118, 90, 4, null, 'Burns the lot in one go.');
const tier = (k, a, b, c, d, fb, fc) => {
  mv(k + 0, a[0], k, 36, 100, 0, null, a[1]); mv(k + 1, b[0], k, 60, 98, 1, fb, b[1]);
  mv(k + 2, c[0], k, 85, 95, 2, fc, c[1]); mv(k + 3, d[0], k, 116, 90, 4, null, d[1]);
};
tier('ember', ['Singe', 'A lick of flame.'], ['Candlecut', 'A thin hot blade of light.'], ['Hearthburst', 'A fireplace, all at once.'], ['Kilnfall', 'White heat from above.'], ['scorch', 10], ['scorch', 25]);
tier('tide', ['Spatter', 'Cold drops, well aimed.'], ['Undertow', 'Drags at the feet.'], ['Boil Over', 'The pot finally goes.'], ['Spring Tide', 'The sea comes to visit.'], ['haste-', 25], ['might-', 20]);
tier('moss', ['Nettle', 'Stings and itches.'], ['Bramblewhip', 'A long thorny lash.'], ['Leech Root', 'Drinks back half the harm.'], ['Overgrowth', 'A hundred years of ivy.'], ['ward-', 20], ['drain', 50]);
tier('gale', ['Flurry', 'Quick slaps of wind.'], ['Crosswind', 'Comes from both sides.'], ['Updraft', 'Up, and then down.'], ['Tempest', 'All the weather there is.'], ['haste+', 20], ['ward-', 25]);
tier('stone', ['Pebble', 'Small. Fast. Rude.'], ['Rockjaw', 'Bites like a quarry.'], ['Landslip', 'The hillside lets go.'], ['Menhir Drop', 'One very large stone.'], ['ward-', 20], ['haste-', 30]);
tier('spark', ['Static', 'A woolly-jumper shock.'], ['Filament', 'A wire drawn hot.'], ['Arc Lash', 'Lightning on a leash.'], ['Thunderhead', 'The whole cloud.'], ['numb', 15], ['numb', 25]);
tier('shade', ['Gloam', 'Dims the edges.'], ['Smother', 'A hand over the flame.'], ['Nightfall', 'Evening, very suddenly.'], ['Blackout', 'Nothing at all, loudly.'], ['might-', 20], ['spill', 40]);
mv('brace', 'Brace', 'stone', 0, 0, 0, ['ward+', 100], 'Raises own Ward.');
mv('kindle', 'Kindle', 'ember', 0, 0, 1, ['might++', 100], 'Sharply raises own Might.');
mv('tailwind', 'Tailwind', 'gale', 0, 0, 1, ['haste++', 100], 'Sharply raises own Haste.');
mv('rattle', 'Rattle', 'plain', 0, 95, 0, ['ward-', 100], "Lowers the foe's Ward.");
mv('glower', 'Glower', 'shade', 0, 95, 0, ['might-', 100], "Lowers the foe's Might.");
mv('lull', 'Lullaby', 'gale', 0, 70, 2, ['drowse', 100], 'Sends the foe to sleep.');
mv('dazzle', 'Dazzle', 'spark', 0, 85, 1, ['numb', 100], 'Numbs the foe.');
mv('smoulder', 'Smoulder', 'ember', 0, 85, 1, ['scorch', 100], 'Scorches the foe.');
mv('mend', 'Mend', 'moss', 0, 0, 3, ['heal', 100], 'Restores half of own Glow.');
mv('fogbank', 'Fogbank', 'shade', 0, 95, 1, ['spill', 100], "Spills two of the foe's oil.");
mv('topup', 'Top Up', 'plain', 0, 0, 0, ['oil', 100], 'Pours in two extra oil.');

/* ---------- the forty-four Glims ---------- */
const GLIMS = {}, GLIM_IDS = [];
const gl = (id, n, kinds, st, rate, evo, sup, d) => { GLIMS[id] = { id, n, kinds: kinds.split(' '), st, rate, evo, sup, d, no: GLIM_IDS.length + 1 }; GLIM_IDS.push(id); };
/*                                          glow might ward haste */
gl('wickit', 'Wickit', 'ember', [44, 52, 42, 50], .35, [16, 'tallowick'], ['smoulder', 'kindle'], 'A beetle that slept beneath a lamplit candle and woke up with one of its own.');
gl('tallowick', 'Tallowick', 'ember', [60, 68, 56, 62], .25, [32, 'candelarch'], ['smoulder', 'kindle'], 'It keeps two candles so that it can always lend one.');
gl('candelarch', 'Candelarch', 'ember stone', [78, 94, 80, 72], .15, null, ['smoulder', 'kindle'], 'Its antlers hold five flames. It counts them each night, and never sleeps at four.');
gl('kettlin', 'Kettlin', 'tide', [48, 46, 56, 38], .35, [16, 'teacrag'], ['brace', 'rattle'], 'A hermit crab that moved into a kettle. It whistles when it is embarrassed.');
gl('teacrag', 'Teacrag', 'tide', [64, 60, 74, 48], .25, [32, 'samovast'], ['brace', 'rattle'], 'Barnacles collect on the pot. It scrubs all of them off but its favourites.');
gl('samovast', 'Samovast', 'tide ember', [84, 82, 98, 58], .15, null, ['brace', 'mend'], 'It can pour for forty guests, and will be hurt if fewer come.');
gl('tufflet', 'Tufflet', 'moss', [50, 48, 48, 44], .35, [16, 'hedgeram'], ['rattle', 'mend'], 'Clipped on Sundays. By Tuesday there are birds in it again.');
gl('hedgeram', 'Hedgeram', 'moss', [68, 64, 62, 54], .25, [32, 'briarhorn'], ['rattle', 'mend'], 'It grows its own walls and resents every gate.');
gl('briarhorn', 'Briarhorn', 'moss stone', [90, 86, 82, 64], .15, null, ['brace', 'mend'], 'Whole gardens have followed one home and refused to go back.');
gl('lintle', 'Lintle', 'gale', [42, 38, 40, 46], .6, [13, 'grandmoth'], ['lull', 'rattle'], 'Pocket fluff that caught the light. The buttons are borrowed.');
gl('grandmoth', 'Grandmoth', 'gale plain', [66, 60, 62, 74], .3, null, ['lull', 'tailwind'], 'Its wings are lace doilies. It has opinions about your scarf.');
gl('squabble', 'Squabble', 'gale', [40, 46, 36, 52], .6, [15, 'gullivant'], ['tailwind', 'rattle'], 'A chick that argues with the tide, the wind, and other chicks.');
gl('gullivant', 'Gullivant', 'gale tide', [62, 74, 54, 78], .3, null, ['tailwind', 'glower'], 'It has never sailed, but wears the hat and tells the stories.');
gl('thimbit', 'Thimbit', 'plain', [42, 46, 46, 44], .6, [17, 'cuirat'], ['brace', 'rattle'], 'It found a thimble, put it on, and at once felt braver.');
gl('cuirat', 'Cuirat', 'plain stone', [64, 76, 74, 58], .3, null, ['brace', 'kindle'], 'A knight of the sewing box, sworn to a darning needle.');
gl('croakum', 'Croakum', 'tide moss', [54, 42, 46, 36], .5, [22, 'fenmonger'], ['topup', 'lull'], 'It sits quite still so that you will not notice the hat.');
gl('fenmonger', 'Fenmonger', 'tide moss', [88, 66, 72, 46], .25, null, ['topup', 'mend'], 'It sells turnips by moonlight. Nobody knows what it does with the coins.');
gl('cobblet', 'Cobblet', 'stone', [46, 50, 60, 24], .5, [18, 'cairnaby'], ['brace', 'glower'], 'A garden wall came down, and this got up.');
gl('cairnaby', 'Cairnaby', 'stone', [64, 66, 80, 34], .3, [34, 'dolmenace'], ['brace', 'glower'], 'Walkers add a stone for luck. It would rather have another scarf.');
gl('dolmenace', 'Dolmenace', 'stone shade', [92, 92, 106, 36], .12, null, ['brace', 'fogbank'], 'It has stood on the hill for ages. It was not always this hill.');
gl('filamote', 'Filamote', 'spark', [38, 50, 36, 62], .5, [21, 'incandela'], ['dazzle', 'topup'], 'It hums one note, and gets brighter if you hum it back.');
gl('incandela', 'Incandela', 'spark ember', [58, 82, 56, 82], .25, null, ['dazzle', 'topup'], 'It hangs in empty ballrooms, waiting for someone to ask it to dance.');
gl('ticktoise', 'Ticktoise', 'stone spark', [54, 44, 64, 28], .4, [27, 'horolith'], ['brace', 'dazzle'], 'Slow, but only by four minutes a day.');
gl('horolith', 'Horolith', 'stone spark', [82, 74, 98, 36], .18, null, ['brace', 'dazzle'], 'The chimes on its back have never been wrong, though the town has.');
gl('sootkit', 'Sootkit', 'shade', [40, 54, 38, 60], .45, [24, 'flueline'], ['glower', 'smoulder'], 'It comes down the chimney, looks at you, and goes back up.');
gl('flueline', 'Flueline', 'shade ember', [62, 84, 56, 82], .22, null, ['glower', 'smoulder'], 'A cat with a chimney of its own is a cat that answers to nobody.');
gl('hushlet', 'Hushlet', 'shade gale', [48, 48, 46, 50], .45, [25, 'owlibi'], ['lull', 'glower'], 'Its feathers make no sound. Its feelings about bedtime do.');
gl('owlibi', 'Owlibi', 'shade gale', [68, 78, 64, 80], .2, null, ['lull', 'fogbank'], 'Wherever it was last night, it can prove it was somewhere else.');
gl('sporling', 'Sporling', 'moss', [50, 44, 48, 40], .5, [23, 'toadstole'], ['lull', 'rattle'], 'It sprouts where candle wax has dripped on a log.');
gl('toadstole', 'Toadstole', 'moss shade', [70, 78, 62, 68], .22, null, ['lull', 'fogbank'], 'Count your buttons after it has gone. Then count your shoes.');
gl('coalby', 'Coalby', 'ember stone', [50, 54, 52, 32], .5, [24, 'stokemole'], ['smoulder', 'brace'], 'It digs by warmth, and always comes up beneath somebody\'s bed.');
gl('stokemole', 'Stokemole', 'ember stone', [80, 84, 76, 44], .22, null, ['smoulder', 'kindle'], 'It keeps the stove in its belly fed, and is cross on Mondays.');
gl('anglet', 'Anglet', 'tide', [44, 52, 42, 50], .5, [26, 'lurelei'], ['dazzle', 'rattle'], 'It carries a little light so that the deep will not be lonely.');
gl('lurelei', 'Lurelei', 'tide shade', [72, 86, 66, 62], .2, null, ['dazzle', 'fogbank'], 'Sailors follow the lantern. It is only trying to give it back.');
gl('vaneling', 'Vaneling', 'gale spark', [42, 52, 42, 60], .45, [26, 'vaneglory'], ['tailwind', 'dazzle'], 'It points wherever it likes and lets the wind sort it out.');
gl('vaneglory', 'Vaneglory', 'gale spark', [64, 86, 62, 84], .2, null, ['tailwind', 'kindle'], 'It says that it does not follow the weather. It says the weather follows it.');
gl('dandicub', 'Dandicub', 'moss gale', [46, 50, 40, 54], .45, [28, 'dandylord'], ['lull', 'tailwind'], 'Blow on its tail and make a wish. It will want to know what you wished.');
gl('dandylord', 'Dandylord', 'moss gale', [72, 82, 64, 78], .2, null, ['lull', 'kindle'], 'It dresses for dinner. In spring, some of it leaves early.');
gl('clampion', 'Clampion', 'tide stone', [64, 72, 88, 42], .25, null, ['brace', 'kindle'], 'Undefeated since the last tide, and very ready to talk about it.');
gl('haystalk', 'Haystalk', 'moss shade', [76, 78, 66, 54], .15, null, ['glower', 'fogbank'], 'The crows are not afraid of it. They are its friends, which is worse.');
gl('murkling', 'Murkling', 'shade', [46, 50, 44, 50], .4, [29, 'murkmaw'], ['fogbank', 'glower'], 'Not a Glim that found the light, but one that lost it.');
gl('murkmaw', 'Murkmaw', 'shade', [86, 80, 70, 48], .18, null, ['fogbank', 'mend'], 'It swallows lamps and is still hungry, because light is not what it misses.');
gl('leviamist', 'Leviamist', 'shade tide', [116, 88, 88, 60], .1, null, ['fogbank', 'lull'], 'It rose from the harbour on the night that the Great Lamp went out. It has been calling for it ever since.');
gl('solanthorn', 'Solanthorn', 'ember spark', [92, 98, 80, 96], .08, null, ['kindle', 'dazzle'], 'The first Glim, they say: born when someone left a light on for a stranger.');

function learnset(id) {
  const g = GLIMS[id], [a, b] = g.kinds, two = b || 'plain', p = { plain: ['nudge', 'headlong', 'clatter', 'lastwick'] };
  const t = (k, i) => k === 'plain' ? p.plain[i] : k + i;
  const first = a === 'plain' ? b || 'plain' : a, other = a === 'plain' ? 'plain' : two;
  return [[1, 'nudge'], [3, g.sup[0]], [6, t(first === 'plain' ? 'gale' : first, 0)], [11, t(first, 1)], [15, t(other, 1)], [20, g.sup[1]], [25, t(first, 2)], [31, t(other, 2)], [38, t(first, 3)], [45, t(other, 3)]].filter((m, i, l) => l.findIndex(q => q[1] === m[1]) === i);
}
const xpFor = l => Math.floor(.85 * l * l * l);
function stat(base, lv, i) { return i === 0 ? Math.floor(13 + lv * 1.7 + base * lv / 44) : Math.floor(5 + base * lv / 50); }
function makeGlim(id, lv, o = {}) {
  const g = { id, lv, xp: xpFor(lv), knack: o.knack || Array.from({ length: 4 }, () => rnd(9)), moves: learnset(id).filter(m => m[0] <= lv).map(m => m[1]).slice(-4), st: null, nick: null };
  if (!g.moves.some(m => MOVES[m].pow && !MOVES[m].oil)) g.moves[0] = learnset(id).filter(m => m[0] <= lv && MOVES[m[1]].pow && !MOVES[m[1]].oil).pop()[1];
  g.hp = maxHp(g); return g;
}
const statOf = (g, i) => stat(GLIMS[g.id].st[i] + g.knack[i], g.lv, i);
const maxHp = g => statOf(g, 0);
const nameOf = g => g.nick || GLIMS[g.id].n;

/* ---------- things for the satchel ---------- */
const ITEMS = {
  tin: { n: 'Tin Lantern', cost: 100, lamp: 1, d: 'A plain lantern. A tired Glim may choose to live in it.' },
  brass: { n: 'Brass Lantern', cost: 300, lamp: 1.6, d: 'A warmer lantern. Glims find it harder to refuse.' },
  storm: { n: 'Storm Lantern', cost: 700, lamp: 2.4, d: 'It has never once blown out.' },
  balm: { n: 'Beeswax Balm', cost: 120, heal: 30, d: 'Restores 30 Glow.' },
  salve: { n: 'Amber Salve', cost: 350, heal: 90, d: 'Restores 90 Glow.' },
  elixir: { n: 'Sunrise Jar', cost: 1100, heal: 999, cure: 1, d: 'Restores all Glow and cures anything.' },
  tonic: { n: 'Pepper Tonic', cost: 150, cure: 1, d: 'Cures scorches, numbness and drowsiness.' },
  match: { n: 'Long Match', cost: 700, revive: .5, d: 'Relights a Glim that has gone dim.' },
  bell: { n: 'Fog Bell', cost: 200, repel: 120, d: 'Wild Glims keep away for 120 steps.' },
  wax: { n: 'Royal Wax', cost: 0, level: 1, d: 'Raises a Glim by one level.' },
  rod: { n: 'Lamp Rod', key: 1, d: 'Hang the light over water and see who comes.' },
  locket: { n: 'Silver Locket', key: 1, d: 'It has a tiny moth inside the lid.' },
  beacon1: { n: 'Tide Taper', key: 1, d: 'Lit from the Saltmere beacon.' }, beacon2: { n: 'Cog Taper', key: 1, d: 'Lit from the Brasshollow beacon.' },
  beacon3: { n: 'Gale Taper', key: 1, d: 'Lit from the Galehead beacon.' }, beacon4: { n: 'Dusk Taper', key: 1, d: 'Lit from the Duskfen beacon.' },
};
const STATUS = { scorch: ['SCR', 'ember', 'is scorched!'], numb: ['NMB', 'spark', 'has gone numb!'], drowse: ['ZZZ', 'gale', 'fell asleep!'] };
