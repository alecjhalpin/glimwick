'use strict';
/* The walking world, the story, saving, and the frame loop. */
let G = null, map = null, art = null, actors = [], worldOn = false, banner = 0, artKey = '', playing = false;
const pl = { x: 0, y: 0, dir: 'down', ox: 0, oy: 0, step: 0, lift: 0, who: 'hero' };
const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, BACK = { up: 'down', down: 'up', left: 'right', right: 'left' }, SIDE = { up: 'n', down: 's', left: 'w', right: 'e' }, OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
const flag = f => !!G.flags[f], set = f => { G.flags[f] = 1; };
const seen = id => { G.seen[id] = 1; };
const newGame = () => ({ v: 1, name: 'Wren', coat: 'plum', map: 'home', x: 4, y: 5, dir: 'down', party: [], shelf: [], items: {}, coin: 300, flags: {}, seen: {}, got: {}, repel: 0, hearth: null, towns: {}, time: 0, at: 0 });

/* ---------- saving: this browser at once, and the player's own cloud copy when there is one ---------- */
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const KEY = 'glimwick.save', cloud = { doc: null, state: 'none', busy: false, next: null };
const goodSave = s => !!(s && s.v === 1 && MAPS[s.map] && Array.isArray(s.party) && s.party.every(g => GLIMS[g.id] && g.moves.every(m => MOVES[m])) && Array.isArray(s.shelf) && s.flags && s.items);
let savedNow = null;
function save() { if (!G || !playing) return false; Object.assign(G, { x: pl.x, y: pl.y, dir: pl.dir, map: map.id, at: Date.now() }); savedNow = JSON.parse(JSON.stringify(G)); const ok = store.set(KEY, savedNow); pushCloud(savedNow); return ok || cloud.state === 'on'; }
async function pushCloud(s) { cloud.next = s; if (!cloud.doc || cloud.busy) return; cloud.busy = true; while (cloud.next) { const d = cloud.next; cloud.next = null; try { await cloud.doc.set({ save: JSON.stringify(d), at: d.at }); cloud.state = 'on'; } catch (e) { cloud.state = 'off'; } await new Promise(r => setTimeout(r, 2500)); } cloud.busy = false; }
async function joinCloud() {
  try {
    const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    const doc = db.doc('data/users/' + id + '/glimwick'), snap = await doc.get(); let theirs = null; if (snap.exists) { try { theirs = JSON.parse(snap.data().save); } catch (e) { } }
    cloud.doc = doc; cloud.state = 'on'; const mine = store.get(KEY); if (goodSave(theirs) && !playing && (!goodSave(mine) || theirs.at > mine.at)) { savedNow = theirs; store.set(KEY, theirs); } else if (savedNow || goodSave(mine)) pushCloud(savedNow || mine);
  } catch (e) { cloud.state = 'off'; }
}
const keepSettings = () => store.set('glimwick.settings', settings);
const encodeSave = () => { const s = savedNow || store.get(KEY); return goodSave(s) ? 'GLIM1.' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))) : ''; };
function decodeSave(t) { try { t = t.replace(/\s+/g, ''); if (!t.startsWith('GLIM1.')) return null; const s = JSON.parse(decodeURIComponent(escape(atob(t.slice(6))))); return goodSave(s) ? s : null; } catch (e) { return null; } }

/* ---------- map ---------- */
const fogUp = () => map.gate && !flag(map.gate);
const inBuilding = (x, y) => map.buildings.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
const doorAt = (x, y) => map.buildings.find(b => x === b.door && y === b.y + b.h - 1);
const solidTile = (x, y) => { const r = map.tiles[y]; if (!r || r[x] === undefined) return true; if ((map.inside ? SOLID_IN : SOLID).has(r[x])) return true; if (fogUp() && map.fogTiles.some(f => f[0] === x && f[1] === y)) return true; return !!inBuilding(x, y) && !doorAt(x, y); };
const actorAt = (x, y) => actors.find(a => a.x === x && a.y === y || a.tx === x && a.ty === y);
const taken = o => o.it && flag('got:' + o.key) || o.once && flag(o.once);
function refresh() {
  const key = map.id + ['b1', 'b2', 'b3', 'b4', 'dawn'].map(f => +flag(f)).join(''); if (key !== artKey) { art = paintMap(map, G.flags); artKey = key; }
  actors = map.objects.filter(o => (!o.if || o.if()) && !taken(o)).map(o => ({ o, x: o.x, y: o.y, tx: o.x, ty: o.y, ox: 0, oy: 0, dir: o.d || 'down', step: 0, who: o.who, wait: 60 + rnd(120) }));
}
function enterMap(id, x, y, dir) {
  const name = map && map.name; map = MAPS[id]; Object.assign(pl, { x, y, dir: dir || pl.dir, ox: 0, oy: 0, step: 0, lift: 0 }); refresh(); video.tint = map.tint || null; Sound.play(map.music);
  if (map.name !== name && !map.inside) banner = 130; if (map.hearth) G.towns[map.hearth] = 1;
}
const openings = (m, side) => { const l = [], S = m.inside ? SOLID_IN : SOLID; if (side === 'n' || side === 's') { const y = side === 'n' ? 0 : m.h - 1; for (let x = 0; x < m.w; x++) if (!S.has(m.tiles[y][x])) l.push([x, y]); } else { const x = side === 'w' ? 0 : m.w - 1; for (let y = 0; y < m.h; y++) if (!S.has(m.tiles[y][x])) l.push([x, y]); } return l; };
const FOGPUFF = sculpt(b => b.c('fog').e(12, 14, 10, 8, 0, .1, false).e(7, 10, 6, 6, 0, .2, false).e(17, 9, 6, 6, 0, .2, false), 24);
const SHELF = sculpt(b => b.c('wood').r(1, 0, 30, 31, 3).r(2, 1, 28, 14, 2).r(2, 17, 28, 13, 2).r(1, 15, 30, 2, 0).c('brass').r(4, 5, 7, 10, 1).r(13, 5, 7, 10, 1).r(22, 5, 7, 10, 1).r(4, 20, 7, 10, 1).r(13, 20, 7, 10, 1).c('lamp').r(5, 7, 5, 6, 0).r(14, 7, 5, 6, 0).r(23, 7, 5, 6, 0).r(5, 22, 5, 6, 0).r(14, 22, 5, 6, 0), 32);
const greatLamp = lit => sculpt(b => { b.c('brass').p([14, 46, 42, 46, 46, 55, 10, 55], .05).p([12, 16, 44, 16, 40, 46, 16, 46], .05).p([10, 16, 28, 2, 46, 16], .1).c(lit ? 'lamp' : 'fog').r(17, 19, 22, 24, lit ? 1 : 2).r(20, 22, 16, 18, lit ? 0 : 1); if (lit) b.f(28, 32, 9); b.c('brass').l(28, 17, 28, 45, 3).c('brass').e(28, 3, 3, 3); });
const LAMPS = [greatLamp(false), greatLamp(true)];
function camera() { const w = map.w * T, h = map.h * T, cx = pl.x * T + pl.ox + 8, cy = pl.y * T + pl.oy + 8; return [w <= W ? (w - W) / 2 | 0 : clamp(Math.round(cx - W / 2), 0, w - W), h <= H ? (h - H) / 2 | 0 : clamp(Math.round(cy - H / 2), 0, h - H)]; }
function drawWorld() {
  const [cx, cy] = camera(), t = frame >> 3, aw = art.w, WB = P.water + 1; if (map.inside || map.w * T < W || map.h * T < H) clear(P.ink + 3);
  for (let y = 0; y < H; y++) { const my = y + cy; if (my < 0 || my >= art.h) continue; for (let x = 0; x < W; x++) { const mx = x + cx; if (mx < 0 || mx >= aw) continue; let v = art.base[my * aw + mx]; if (v === WB) { const q = my >> 2, s = (mx + q * 13 + (q & 1 ? t : -t) + 4096) % 28; if ((my & 3) === 1 && s < 6) v = P.water; else if ((my & 3) === 2 && s > 1 && s < 5) v = P.water + 2; } fb[y * W + x] = v; } }
  const list = [...actors.map(a => ({ a, y: a.y * T + a.oy })), { a: pl, y: pl.y * T + pl.oy + .5 }].sort((p, q) => p.y - q.y);
  for (const { a } of list) {
    const x = a.x * T + a.ox - cx, y = a.y * T + a.oy - cy; if (x < -40 || x > W + 40 || y < -50 || y > H + 50) continue; const o = a.o || {};
    if (o.it) { spr(PROP.item, x - 8, y - 16 - (frame >> 5 & 1)); continue; } if (o.sign) { spr(PROP.sign, x - 8, y - 16); continue; }
    if (o.prop === 'shelf') { spr(SHELF, x, y - 9, { scale: .75 }); continue; } if (o.prop === 'lamp') { spr(LAMPS[+flag('dawn')], x - 20, y - 40); continue; }
    if (o.glim) { spr(glimSprite(o.glim), x - 12, y - 26, { scale: .7, sy: 1 + Math.sin(frame * .05) * .02 }); continue; }
    if (a.lift) for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) px(x + 3 + i, y + 12 + j, P.grass + 3);
    spr(personSprite(a.who, a.dir, a.step), x, y - 10 - (a.lift || 0));
    if (a.wade !== false && !a.lift) { const gx = a.x + Math.round(a.ox / T), gy = a.y + Math.round(a.oy / T); if (isReed((map.tiles[gy] || [])[gx])) for (let j = 8; j < 15; j++) for (let i = 0; i < 16; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j, my = Y + cy, mx = X + cx; if (X < 0 || Y < 0 || X >= W || Y >= H || mx < 0 || mx >= aw || my >= art.h) continue; const v = art.base[my * aw + mx]; if (v >> 2 === P.leaf >> 2 || v >> 2 === P.moss >> 2) fb[Y * W + X] = v; } }
    if (a.emote) { panel(x + 1, y - 27, 14, 15); text(a.emote, x + 8, y - 23, P.red + 2, 'c'); }
  }
  for (let y = 0; y < H; y++) { const my = y + cy; if (my < 0 || my >= art.h) continue; for (let x = 0; x < W; x++) { const mx = x + cx; if (mx < 0 || mx >= aw) continue; const v = art.over[my * aw + mx]; if (v !== NONE) fb[y * W + x] = v; } }
  if (fogUp()) for (const [fx, fy] of map.fogTiles) for (let i = 0; i < 2; i++) spr(FOGPUFF, fx * T - cx - 4 + Math.sin(frame * .02 + fx * 2 + i * 3) * 4, fy * T - cy - 5 + i * 5 + Math.cos(frame * .017 + fy * 3 + i) * 3, { dissolve: .12 + i * .1 });
  if (map.dark) darken(pl.x * T + pl.ox + 8 - cx, pl.y * T + pl.oy + 4 - cy, map.dark + Math.sin(frame * .09) * 1.6);
  if (banner > 0) { if (worldOn) banner--; const k = Math.min(1, banner / 14, (130 - banner) / 14), w = textW(map.name) + 22; panel(4, -20 + 24 * k, w, 18, P.lamp); text(map.name, 15, -14 + 24 * k, 3); }
}

/* ---------- people wandering ---------- */
function tickActors() {
  for (const a of actors) {
    if (a.x !== a.tx || a.y !== a.ty) { a.t = (a.t || 0) + 1; const k = a.t / 20; a.ox = (a.tx - a.x) * T * k; a.oy = (a.ty - a.y) * T * k; a.step = a.t < 10 ? 1 + (a.foot & 1) : 0; if (a.t >= 20) { a.x = a.tx; a.y = a.ty; a.ox = a.oy = a.t = a.step = 0; a.foot = (a.foot || 0) + 1; } continue; }
    if (!a.o.wander || --a.wait > 0) continue; a.wait = 70 + rnd(160); const d = pick(Object.keys(DIR)), [dx, dy] = DIR[d], x = a.x + dx, y = a.y + dy; a.dir = d;
    if (Math.abs(x - a.o.x) > 2 || Math.abs(y - a.o.y) > 2 || solidTile(x, y) || actorAt(x, y) || x === pl.x && y === pl.y || map.tiles[y][x] === '^' || map.tiles[y][x] === 'e' || doorAt(x, y) || !map.inside && (x < 1 || y < 1 || x >= map.w - 1 || y >= map.h - 1)) continue; a.tx = x; a.ty = y;
  }
}
function* walk(a, dir, n, frames = 13) {
  for (let s = 0; s < n; s++) { const [dx, dy] = DIR[dir]; a.dir = dir; a.foot = (a.foot || 0) + 1; for (let i = 1; i <= frames; i++) { a.ox = dx * T * i / frames; a.oy = dy * T * i / frames; a.step = i < frames * .55 ? 1 + (a.foot & 1) : 0; yield; } a.x += dx; a.y += dy; a.tx = a.x; a.ty = a.y; a.ox = a.oy = 0; a.step = 0; }
}
function* walkTo(a) { let n = 0; while (Math.abs(a.x - pl.x) + Math.abs(a.y - pl.y) > 1 && n++ < 12) { const dx = pl.x - a.x, dy = pl.y - a.y; yield* walk(a, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up', 1); } face(a); }
function face(a) { const dx = pl.x - a.x, dy = pl.y - a.y; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; pl.dir = BACK[a.dir]; }
function* notice(a) { a.emote = '!'; sfx('notice'); yield* wait(34); a.emote = null; }

/* ---------- walking about ---------- */
function* world() {
  const layer = addLayer(drawWorld); worldOn = true; let turned = 0; const own = function* (g) { worldOn = false; const r = yield* g; input.eat(); worldOn = true; return r; };
  playing = true;
  for (;;) {
    yield; G.time++;
    if (input.hit.start || input.hit.select) { const r = yield* own(pauseMenu()); if (r === 'title') { dropLayer(layer); worldOn = false; return; } continue; }
    if (input.hit.a || input.tap) { input.tap = null; yield* own(interact()); continue; }
    const d = input.dir(); if (!d) { turned = 0; pl.step = 0; continue; }
    if (pl.dir !== d && !turned) { pl.dir = d; turned = 5; continue; } if (turned > 1) { turned--; pl.dir = d; continue; }
    pl.dir = d; const [dx, dy] = DIR[d], x = pl.x + dx, y = pl.y + dy;
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) { yield* own(cross(SIDE[d])); turned = 1; continue; }
    const c = map.tiles[y][x];
    if (c === '^') { if (d === 'down' && !solidTile(x, y + 1) && !actorAt(x, y + 1)) { sfx('throw'); for (let i = 1; i <= 24; i++) { pl.oy = 32 * i / 24; pl.lift = Math.sin(i / 24 * Math.PI) * 12; pl.step = 1; yield; } pl.y += 2; pl.oy = pl.lift = pl.step = 0; sfx('bump'); yield* own(arrive()); } else { if (frame % 24 === 0) sfx('bump'); } continue; }
    if (solidTile(x, y) || actorAt(x, y)) { if ((input.rep[d] || 0) % 26 === 6) sfx('bump'); pl.step = (frame >> 4 & 1); if (fogUp() && map.fogTiles.some(f => f[0] === x && f[1] === y) && input.hit[d]) yield* own(fogTalk()); continue; }
    const fast = !!input.held.b !== !!settings.run; turned = 1; yield* walk(pl, d, 1, fast ? 7 : 13); yield* own(arrive());
  }
}
const fogTalk = () => say(map.gate === 'starter' ? 'The fog lies right across the road. It is no place to go without a light.' : 'The fog pushes back, soft and heavy. While the beacon here is dark, nobody passes.');
function* arrive() {
  const c = map.tiles[pl.y][pl.x];
  if (map.inside && c === 'e') { const o = map.out; sfx('door'); yield* fadeOut(); enterMap(o.map, o.x, o.y, 'down'); yield* fadeIn(); save(); return; }
  const b = doorAt(pl.x, pl.y);
  if (b) {
    if (b.to === 'greatlamp' && !flag('rival3')) { const a = actors.find(q => q.who === 'perrin'); if (a) { Object.assign(a, { x: pl.x, y: pl.y + 3, tx: pl.x, ty: pl.y + 3 }); pl.dir = 'down'; yield* a.o.run(a.o); if (!flag('rival3')) return; pl.dir = 'up'; } }
    sfx('door'); yield* fadeOut(); const m = MAPS[b.to]; enterMap(b.to, m.exit.x, m.exit.y - 1, 'up'); yield* fadeIn(); save(); return;
  }
  for (const a of actors) { if (a.x !== a.tx || a.y !== a.ty) continue; const o = a.o; if (!o.see || o.trainer && flag('won:' + o.key)) continue; const [dx, dy] = DIR[a.dir]; for (let i = 1; i <= o.see; i++) { const x = a.x + dx * i, y = a.y + dy * i; if (x === pl.x && y === pl.y) { yield* notice(a); yield* walkTo(a); if (o.trainer) yield* trainer(a); else yield* o.run(o); return; } if (solidTile(x, y) || actorAt(x, y)) break; } }
  if (G.repel > 0 && --G.repel === 0) yield* say('The Fog Bell has gone quiet.');
  if (map.enc && G.party.length) { const wild = map.cave ? c === '.' : isReed(c); G.calm = (G.calm || 0) + 1; if (wild && !G.repel && G.calm > 4 && Math.random() < (map.rate || .12)) { G.calm = 0; yield* meet(roll(map.enc)); } }
}
function roll(table) { let n = rnd(table.reduce((a, e) => a + e[3], 0)); for (const e of table) if ((n -= e[3]) < 0) return makeGlim(e[0], e[1] + rnd(e[2] - e[1] + 1)); return makeGlim(table[0][0], table[0][1]); }
function* cross(side) {
  const g = map.guard && map.guard[side];
  if (g && !flag(g[1])) { const a = actors.find(q => q.o.key === map.id + ':' + g[0]); if (a) { const [dx, dy] = DIR[{ n: 'down', s: 'up', w: 'right', e: 'left' }[side]]; let k = 4; while (k > 1 && (solidTile(pl.x + dx * k, pl.y + dy * k))) k--; Object.assign(a, { x: pl.x + dx * k, y: pl.y + dy * k }); a.tx = a.x; a.ty = a.y; pl.dir = { n: 'down', s: 'up', w: 'right', e: 'left' }[side]; yield* notice(a); yield* walkTo(a); yield* a.o.run(a.o); if (!flag(g[1])) return; } }
  const to = map.edge[side]; if (!to) return; const mine = openings(map, side), i = mine.findIndex(q => q[0] === pl.x && q[1] === pl.y), there = openings(MAPS[to], OPP[side]), [x, y] = there[clamp(i, 0, there.length - 1)];
  yield* fadeOut(); enterMap(to, x, y); yield* fadeIn(); save();
}
function* interact() {
  const [dx, dy] = DIR[pl.dir]; let x = pl.x + dx, y = pl.y + dy, a = actorAt(x, y); const c = (map.tiles[y] || [])[x];
  if (!a && map.inside && c === 'k') a = actorAt(x + dx, y + dy);
  if (a) {
    if (a.x !== a.tx || a.y !== a.ty) return; const o = a.o;
    if (o.sign) { yield* say(o.sign); return; }
    if (o.it) { set('got:' + o.key); actors.splice(actors.indexOf(a), 1); yield* give(o.it, o.n); return; }
    if (o.glim) { sfx('ok'); yield* say(o.t); Sound.cry(GLIMS[o.glim].no); const r = yield* meet(makeGlim(o.glim, o.lv), { intro: 'It was never a scarecrow!' }); if (r === 'win' || r === 'caught') { set(o.once); refresh(); } return; }
    if (o.who) face(a); if (o.trainer) { yield* trainer(a); return; } if (o.run) { yield* o.run(o); return; }
    yield* say(typeof o.t === 'function' ? o.t() : o.t); return;
  }
  if (fogUp() && map.fogTiles.some(f => f[0] === x && f[1] === y)) { yield* fogTalk(); return; }
  if (c === '~' && !map.inside) {
    if (!G.items.rod || !map.fish || !G.party.length) { yield* say('The water is dark and very still.'); return; }
    let lit = true; const l = addLayer(() => { const [cx, cy] = camera(), X = x * T - cx + 5, Y = y * T - cy + 4 + Math.sin(frame * .08) * 2; lineTo(pl.x * T - cx + 8, pl.y * T - cy + 2, X + 3, Y, P.ink + 3); if (lit) spr(FLAME, X - 3, Y - 4, { scale: .8 }); });
    yield* say('You hang the lamp out over the water...', { auto: 60 }); yield* wait(40 + rnd(80)); const hit = Math.random() < .72; if (hit) { sfx('notice'); lit = false; yield* wait(20); } dropLayer(l); if (hit) yield* meet(roll(map.fish), { intro: 'Something came up to the light!', biome: 'shore' }); else yield* say('Nobody came. The lamp swings a little.'); return;
  }
  const look = map.inside && { b: 'Books on wicks, winds and knitting. One is just called "Damp".', h: 'The stove is warm. Something small is asleep behind it.', n: 'Rows of lanterns, polished and waiting.', w: 'A crate. It smells of rope.', p: 'It has been watered recently, and thanked.', d: 'A bed, very neatly made.', q: flag('b1') ? 'A brazier. The coals are glowing.' : 'A cold brazier.' }[c]; if (look) yield* say(look);
}
function* trainer(a) {
  const o = a.o, k = 'won:' + o.key; if (flag(k)) { yield* say(o.after, { name: o.name }); return; } yield* say(o.hi, { name: o.name });
  if (yield* duel(o)) { set(k); const free = !(o.x === pl.x && o.y === pl.y); if (free) Object.assign(a, { x: o.x, y: o.y, tx: o.x, ty: o.y, dir: o.d }); save(); }
}
function* duel(t, x = {}) { Sound.play(t.boss ? 'keeper' : 'battle'); worldOn = false; const r = yield* battle({ ...t, ...x }); if (r === 'lose') { yield* blackout(); return false; } Sound.play(map.music); yield* fadeIn(); return true; }
function* meet(g, x = {}) { Sound.play(x.music || 'battle'); const r = yield* battle({ wild: g, ...x }); if (r === 'lose') { yield* blackout(); return r; } Sound.play(map.music); yield* fadeIn(); return r; }
function healAll() { for (const g of G.party) { g.hp = maxHp(g); g.st = null; } }
function* blackout() {
  healAll(); const lost = Math.min(G.coin, G.coin * .1 | 0); G.coin -= lost; const h = G.hearth; if (h) enterMap('hearth_' + h, 4, 6, 'up'); else enterMap('home', 4, 5, 'up'); video.fade = 4; yield* fadeIn();
  yield* say(`Somebody found you in the fog and carried you back.${lost ? ` You dropped ${lost} coins on the way.` : ''}\fYour Glims are bright again.`); save();
}
function* give(id, n = 1) { const it = ITEMS[id]; G.items[id] = (G.items[id] || 0) + n; sfx('item'); yield* say(n > 1 ? `You got ${n} x ${it.n}!` : `You got the ${it.n}!`); }
function* receiveGlim(g, quiet) {
  seen(g.id); G.got[g.id] = 1; if (!quiet) { sfx('caught'); const l = addLayer(() => { panel(48, 22, 64, 64, P.lamp); spr(glimSprite(g.id), 52, 26); }); yield* say(`${GLIMS[g.id].n} is coming with you!`); dropLayer(l); }
  if (G.party.length < 5) G.party.push(g); else { g.hp = maxHp(g); G.shelf.push(g); yield* say(`You are carrying five already, so ${nameOf(g)} was sent to the shelf at the Hearth.`); }
}
function* restParty() { yield* fadeOut(true); healAll(); sfx('heal'); yield* wait(40); yield* fadeIn(); }

/* ---------- pause menu ---------- */
function* pauseMenu() {
  sfx('ok'); let cur = 0;
  for (;;) {
    const badge = addLayer(() => { const n = [1, 2, 3, 4].filter(i => flag('b' + i)).length; panel(0, 0, 82, 47); text(G.name, 8, 7, 3); text(G.coin + ' coins', 8, 18, 2); const m = G.time / 3600 | 0; text(`${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`, 74, 7, 2, 'r'); for (let i = 0; i < 4; i++) spr(LAMP, 7 + i * 17, 28, { solid: i < n ? null : P.stone + 1 }); });
    const it = [{ t: 'Glims', off: !G.party.length }, 'Satchel', { t: 'Almanac', off: !flag('starter') }, 'Save', 'Options', 'Title', 'Back'], i = yield* choose(it, { x: 92, y: 0, w: 68, cur, lh: 14 }); dropLayer(badge); if (i < 0 || i === 6) return; cur = i;
    if (i === 0) yield* partyScreen(); if (i === 1) yield* satchel(); if (i === 2) yield* almanac(); if (i === 4) yield* optionsMenu();
    if (i === 3) { const ok = save(); sfx(ok ? 'save' : 'no'); yield* say(ok ? 'Your journey is written down.' : 'This browser would not keep the save. Open the menu under the gear for a save code.'); }
    if (i === 5) { if ((yield* ask('Save, and go back to the title?')) === 0) { save(); yield* fadeOut(); playing = false; return 'title'; } }
  }
}

/* ---------- story ---------- */
const TRIO = ['wickit', 'kettlin', 'tufflet'];
const RIVAL = { wickit: ['kettlin', 'teacrag', 'samovast'], kettlin: ['tufflet', 'hedgeram', 'briarhorn'], tufflet: ['wickit', 'tallowick', 'candelarch'] };
function* fennTalk() {
  const F = { name: 'Fenn' };
  if (!flag('starter')) {
    yield* say(`There you are, ${G.name}. Sit. No, stand. There is no time for sitting.`, F); yield* say('All four beacons went dark this winter, and the Great Lamp with them. The fog has come up the beach and it is not going home.', F);
    yield* say('My knees will not climb a lighthouse. Yours will. But no one walks in the fog without a Glim.', F); yield* say('These three woke up on my table. One of them will want to go with you.', F);
    let i = 0;
    for (;;) {
      const show = addLayer(() => { rect(0, 0, W, 98, P.ink + 3); TRIO.forEach((id, k) => { const X = 2 + k * 53; panel(X, 20 - (k === i ? 6 : 0), 50, 58, k === i ? P.lamp : P.stone); spr(glimSprite(id), X + 2, 22 - (k === i ? 6 : 0), { scale: .83 }); text(GLIMS[id].n, X + 25, 84, k === i ? P.lamp : P.stone + 1, 'c'); }); });
      const hint = yield* say('Which light will you carry?', { hold: true });
      for (;;) { yield; const p = i; if (input.menu('left')) i = (i + 2) % 3; if (input.menu('right')) i = (i + 1) % 3; if (input.tap) { const k = clamp(input.tap.x / 54 | 0, 0, 2); if (input.tap.y < 98) { if (k === i) input.hit.a = true; i = k; } input.tap = null; } if (p !== i) sfx('move'); if (input.hit.a) break; } input.eat();
      dropLayer(hint); Sound.cry(GLIMS[TRIO[i]].no); yield* say(`${GLIMS[TRIO[i]].n}, a Glim of ${GLIMS[TRIO[i]].kinds[0]}. ${GLIMS[TRIO[i]].d}`); const r = yield* ask(`Will you take ${GLIMS[TRIO[i]].n}?`); dropLayer(show); if (r === 0) break;
    }
    const id = TRIO[i]; G.flags.trio = id; yield* receiveGlim(makeGlim(id, 5, { knack: [7, 7, 7, 7] })); set('starter');
    yield* say(`Then I am having ${GLIMS[RIVAL[id][0]].n}! We have known each other for four hours and it is already serious.`, { name: 'Perrin' }); yield* say('First one to a beacon wins. Wait, first, let us see who is brighter!', { name: 'Perrin' });
    const won = yield* battleFriendly(); yield* say(won ? 'Beginner\'s luck! I am ALSO a beginner. Where is MY luck?' : 'Ha! Do not look so sad. Yours has lovely eyes.', { name: 'Perrin' });
    yield* say('Enough, the pair of you. Take these lanterns. A tired Glim may choose to live in one, so battle it gently and then hold one out.', F); yield* give('tin', 6); yield* give('balm', 3);
    yield* say('And this Almanac. Write down everyone you meet. Now go north, to Saltmere, and shout at Marlo until he lights his beacon.', F); refresh(); healAll(); save(); return;
  }
  const next = ['Go north through Reedwalk to Saltmere. Marlo Brine keeps the beacon there, or did.', 'Saltmere is lit! I saw it from the roof. East now, up the Cinder Stair and through the Hollow, to Ottoline in Brasshollow.', 'Two! My knees feel younger. North over Thistle Moor is Galehead. Hold on to Wren, or hold on to something.', 'Three. The gulls are back. West of Galehead is Drownwood, and beyond it Duskfen. Nettie will be difficult. She always is.', 'All four! Then it is the Long Stair, and Vesper at the top. She was the best of us. Do not forget that when you meet her.'];
  if (flag('dawn')) yield* say(`Look at that. You can read a book on the beach. ${Object.keys(G.got).length < GLIM_IDS.length ? 'I hear that something with antlers has been seen up at the Great Lamp.' : 'And every Glim on the island is in your Almanac. I have nothing left to teach you. Tea?'}`, F); else yield* say(next[[1, 2, 3, 4].filter(n => flag('b' + n)).length], F);
}
function* battleFriendly() { const t = G.flags.trio; Sound.play('battle'); const r = yield* battle({ who: 'perrin', name: 'Perrin', team: [[RIVAL[t][0], 5]], knack: 0, win: 'Oh! Yours is good.', coin: 100, biome: 'indoors' }); healAll(); Sound.play(map.music); yield* fadeIn(); return r === 'win'; }
function* rival(n, o) {
  const N = { name: 'Perrin' }, mine = RIVAL[G.flags.trio || 'wickit'];
  if (n === 2) {
    yield* say(`${G.name}! Wait up! I went the other way round the rocks and there IS no other way round the rocks.`, N); yield* say('Saltmere looked wonderful from up here. I may have cried. Tell nobody. Battle me so that I stop thinking about it!', N);
    if (!(yield* duel({ who: 'perrin', name: 'Perrin', team: [['squabble', 12], ['filamote', 13], [mine[1], 15]], win: 'Still not my turn, then.', coin: 600 }))) return;
    yield* say('Take these. They keep the wild ones off while you think. The Hollow is dark, so stay near your own light.', N); yield* give('bell', 3); set('rival2');
  } else {
    yield* say(`Four beacons, ${G.name}. I counted them on the way up. I only had to stop twice. A lot more than twice.`, N); yield* say('I am not going in there with you. I would only talk. But you are not going in half-lit, so show me everything!', N);
    if (!(yield* duel({ who: 'perrin', name: 'Perrin', team: [['gullivant', 32], ['incandela', 32], ['owlibi', 33], ['clampion', 33], [mine[2], 35]], win: 'THAT is what I wanted to see.', coin: 3000 }))) return;
    healAll(); sfx('heal'); yield* say('There, I have patched up your Glims. Go and turn the lights on. I will be right here, being brave.', N); yield* give('elixir', 2); set('rival3');
  }
  yield* fadeOut(); refresh(); yield* fadeIn(); save();
}
function* keeperTalk(n, o) {
  const N = { name: o.name.split(' ').slice(n === 4 ? 1 : 0)[0] }, f = 'b' + n;
  if (flag(f)) {
    if (flag('dawn')) { if ((yield* ask('Back again! Shall we have a proper one, with all the lamps lit?', ['Yes', 'No'], N)) === 0) { const up = 42 + n * 2 - o.team.length; if (yield* duel({ ...o, team: o.team.map(([id], i) => [GLIMS[id].evo ? GLIMS[id].evo[1] : id, up + i]), win: 'Marvellous. Same time next week?', coin: 5000, boss: 1 })) save(); } return; }
    yield* say(o.after, N); return;
  }
  for (const t of o.hi) yield* say(t, N); if (!(yield* duel({ ...o, boss: 1 }))) return;
  yield* say(['', 'Right! Hold this taper. Hand steady. Now, TOGETHER.', 'You do it. I will hold my breath. I am very good at it.', 'Quick, quick, touch it to the wick and then grab my sleeve!', 'Go on, dear. I put it out. It ought to be somebody else who lights it.'][n], N);
  yield* beaconScene(n); set(f); refresh(); healAll(); yield* fadeIn(); yield* say(`The ${MAPS[map.out.map].name} beacon is burning!\fOut on the road, the fog has drawn back.`); yield* give('beacon' + n, 1);
  yield* give(['', 'brass', 'salve', 'storm', 'elixir'][n], [0, 5, 4, 5, 3][n]); yield* say(o.after, N); save();
}
/* a tower, a dark sea, and then the beam */
function skyScene(st) {
  const x0 = st.x || 80; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const by = BAYER[(y & 3) * 4 + (x & 3)]; let v = y < 92 ? P.shade + clamp(Math.round(3.2 - y / 70 - (st.dawn || 0) * 2.4 + by), 0, 3) : P.tide + clamp(Math.round(3 - (y - 92) / 90 - (st.dawn || 0) * 1.5 + by * .8), 0, 3); if (y < 80 && !st.dawn && hash(x, y, 8) > .9965) v = P.lamp + (frame + x * 9 >> 5 & 1); fb[y * W + x] = v; }
  if (st.beam) { const a = st.a || 0, len = 170 * st.beam; for (let y = 0; y < 98; y++) for (let x = 0; x < W; x++) { const dx = x - x0, dy = y - 34, r = Math.hypot(dx, dy); if (r > len || r < 6) continue; for (const q of [a, a + Math.PI]) { let d = Math.abs(Math.atan2(dy, dx) - q) % (Math.PI * 2); d = Math.min(d, Math.PI * 2 - d); if (d < .16 && BAYER[(y & 3) * 4 + (x & 3)] + .5 > r / len * .85 + d * 2) fb[y * W + x] = P.lamp + (d < .06 ? 0 : 1); } } }
  if (st.fog) for (let i = 0; i < 16; i++) spr(FOGPUFF, (i * 23 + Math.sin(frame * .012 + i) * 10 + frame * .06 * (i % 3 + 1)) % 200 - 30, 72 + (i * 37 % 44), { scale: 1.6 + i % 3 * .5, dissolve: clamp(1.05 - st.fog, .1, 1) });
  for (let y = 98; y < H; y++) for (let x = 0; x < W; x++) if (y > 112 + Math.pow(Math.abs(x - x0) / 46, 3) * 9 - (Math.abs(x - x0) < 24 ? 5 : 0)) fb[y * W + x] = P.ink + (y < 114 + Math.pow(Math.abs(x - x0) / 46, 3) * 9 ? 2 : 3);
  for (let y = 44; y < 110; y++) { const h = 7 + (y - 44) * .09, b = (y - 44) / 13 & 1; for (let i = -h | 0; i <= h; i++) px(x0 + i, y, (b ? P.roofr : P.white) + (Math.abs(i) > h - 1.2 ? 3 : i < -h * .3 ? 1 : 2)); }
  rect(x0 - 10, 41, 21, 3, P.brass + 2); rect(x0 - 6, 28, 13, 13, 3); rect(x0 - 5, 29, 11, 12, st.beam ? P.lamp + 1 : P.fog + 2); if (st.beam) rect(x0 - 3, 31, 7, 8, P.lamp); for (let i = 0; i < 8; i++) rect(x0 - i, 20 + i, i * 2 + 1, 1, P.roofr + (i > 6 ? 3 : 2)); rect(x0, 16, 1, 5, P.brass + 1);
}
function* beaconScene(n) {
  yield* fadeOut(); const st = { x: [80, 60, 92, 84, 70][n], fog: 1, a: -.1 }, l = addLayer(() => skyScene(st)); Sound.play(null); yield* fadeIn(); yield* wait(50); sfx('ember'); yield* wait(20); Sound.play('dawn');
  for (let i = 0; i < 300; i++) { st.beam = Math.min(1, i / 70); st.a = -.1 + i * .012; st.fog = 1 - Math.max(0, i - 40) / 200; yield; } yield* fadeOut(); dropLayer(l); Sound.play(map.music);
}
function* finale() {
  const V = { name: 'Vesper' };
  yield* say('Forty years I kept this lamp. I know every scratch on it. Come and look. You have earned a look.', V); yield* say('They told us that the beam keeps ships off the rocks. So it does. It also kept HER off, every night, for longer than anyone wrote down.', V); yield* say('She only wanted to come near it. I could not bear to be the one who chased her away. So I put it out.', V);
  yield* say('And now you have come with four tapers in your coat. I will not make it easy for you. It should not be easy.', V);
  if (!(yield* duel({ who: 'vesper', name: 'Vesper', team: [['owlibi', 36], ['stokemole', 37], ['flueline', 37], ['horolith', 38], ['murkmaw', 40]], win: 'You burn so steadily. I used to.', coin: 6000, boss: 1 }))) return;
  yield* say('Then it is done. Light it, if you... Wait. Do you hear that?', V); Sound.play(null); sfx('foghorn'); video.shake = 30; yield* wait(90); sfx('foghorn'); yield* wait(60); yield* say('She is here. She has never come this close. Please. Do not hurt her. Just let her see you.', V); healAll(); sfx('heal'); yield* say('Vesper cupped her hands around your lanterns. Your Glims are bright again.');
  yield* fadeOut(); const st = { x: 40, fog: 1 }; let show = 0; const l = addLayer(() => { skyScene(st); spr(glimSprite('leviamist'), 150 - show * 76, 44, { scale: 1.4 }); }); yield* fadeIn(); for (let i = 0; i <= 90; i++) { show = i / 90; yield; } Sound.cry(43, true); yield* say('It rose out of the harbour, as wide as the town, and it looked at the lamp in your hand.'); dropLayer(l);
  const r = yield* meet(makeGlim('leviamist', 40), { music: 'leviamist', noRun: true, biome: 'fog', intro: 'Leviamist leans down to look at you.' }); if (r === 'lose') return;
  if (r === 'caught') yield* say('The whole of the fog folded itself up, very small, and went to sleep in your lantern.'); else { yield* say('Leviamist blinked, slowly. It did not swim away.'); yield* say('It is not afraid of the light. It never was. It was only ever asked to leave.', V); }
  yield* say(`Light it, ${G.name}. And leave the harbour side unshuttered, so that she can see in.`, V); yield* ending();
}
function* ending() {
  yield* fadeOut(); const st = { x: 134, fog: 1, dawn: 0 }; let whale = 0, lines = null, ly = 0; Sound.play(null);
  const l = addLayer(() => { skyScene(st); if (whale) spr(glimSprite('leviamist'), 8 + Math.sin(frame * .01) * 5, 60 + (1 - whale) * 40 + Math.sin(frame * .03) * 2, { scale: .7, dissolve: 1 - whale }); if (lines) { for (let y = 0; y < H; y++) for (let x = 0; x < 112; x++) if (x < 108 || x + y & 1) fb[y * W + x] |= DARK; lines.forEach((t, i) => { const y = ly + i * 13; if (y > -10 && y < H) text(t, 55, y, i ? P.ui : P.lamp + 1, 'c'); }); } });
  yield* fadeIn(); yield* wait(60); sfx('ember'); Sound.play('dawn'); for (let i = 0; i < 420; i++) { st.beam = Math.min(1, i / 90); st.a = i * .01; st.fog = Math.max(0, 1 - i / 260); st.dawn = Math.min(1, Math.max(0, i - 120) / 300); if (i > 240) whale = Math.min(1, (i - 240) / 120); yield; }
  yield* say('The Great Lamp caught, and roared, and turned. All round the island, one after another, people opened their curtains.\fThe fog went out with the tide. One small piece of it stayed in the harbour, watching the light go round.');
  const top = G.party.map(g => `${nameOf(g)}  Lv ${g.lv}`); lines = ['GLIMWICK', '', 'Lamplighter', G.name, '', 'carried by', ...top, '', `${Object.keys(G.got).length} Glims found`, '', 'The beacons are kept by', 'Marlo, Ottoline, Wren', 'and Old Nettie Murk', '', 'The Great Lamp is kept by', 'Vesper, and a friend', '', '', 'Thank you for', 'leaving a light on.', '', 'The End']; ly = H;
  while (ly > -lines.length * 13 + 80) { st.a += .01; ly -= input.held.a || input.held.b || input.tap ? 2 : .42; yield; } for (let i = 0; i < 100; i++) { st.a += .01; yield; }
  set('dawn'); healAll(); yield* fadeOut(); dropLayer(l); G.hearth = G.hearth || 'lowlamp'; enterMap('home', 4, 5, 'up'); yield* fadeIn(); save(); yield* say('You slept until noon. Nobody minded.');
}
function* greatLampTalk() {
  if (!flag('dawn')) { yield* say('The Great Lamp. The glass is as cold as the sea.'); return; }
  if (flag('solan')) { yield* say('The Great Lamp turns, warm and patient. Far below, something large rolls over in the harbour.'); return; }
  yield* say('You put your hand on the warm glass. Somebody is standing on the other side of it.'); sfx('notice'); const r = yield* meet(makeGlim('solanthorn', 45), { music: 'final', biome: 'fog', intro: 'Solanthorn steps out of the light!' }); if (r === 'caught') set('solan'); else if (r === 'win') yield* say('It bowed, and went back into the light. Perhaps it will come out again.'); save();
}
function* hearthHost(id) {
  const N = { name: 'Host' }; if (!G.party.length) { yield* say('Come and get warm! No Glim yet? Then Master Fenn will be wanting you.', N); return; } G.hearth = id;
  const r = yield* ask('Welcome to the Hearth. Shall I warm your Glims through?', ['Please', 'No'], N); if (r === 0) { yield* restParty(); yield* say('All bright, and nobody burnt. Mind how you go.', N); save(); }
}
function* cart() {
  const N = { name: 'Carter' }, names = { lowlamp: 'Lowlamp', saltmere: 'Saltmere', brass: 'Brasshollow', gale: 'Galehead', dusk: 'Duskfen' }, ids = Object.keys(names).filter(k => G.towns[k] && k !== map.hearth);
  if (!ids.length) { yield* say('I drive between the Hearths. Once you have visited another one, I can take you there and back for nothing.', N); return; }
  const l = yield* say('Hop up! Where to?', { ...N, hold: true }), i = yield* choose([...ids.map(k => names[k]), 'Stay here'], { x: 78, y: 20 }); dropLayer(l); if (i < 0 || i === ids.length) return; sfx('door'); yield* fadeOut(); enterMap('hearth_' + ids[i], 6, 5, 'down'); G.hearth = ids[i]; yield* wait(30); yield* fadeIn(); save();
}

/* ---------- title ---------- */
const LOGO = (() => { const s = 'Glimwick', w = textW(s) + 2, d = new Uint8Array(w * 10); let x = 0; for (const c of s) { const g = GLYPH[c]; g.rows.forEach((r, j) => { for (let b = 0; b < g.w; b++) if (r >> (4 - b) & 1) d[j * w + x + b] = 1; }); x += g.w + 1; } return { w, d }; })();
function drawLogo(cx, y, k) {
  const x0 = cx - LOGO.w * k / 2 | 0; for (const [ox, oy, v] of [[-1, 0, P.ink + 3], [1, 0, P.ink + 3], [0, -1, P.ink + 3], [0, 1, P.ink + 3], [1, 2, P.ink + 3], [0, 0, 0]]) for (let j = 0; j < 9; j++) for (let i = 0; i < LOGO.w; i++) if (LOGO.d[j * LOGO.w + i]) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) px(x0 + i * k + b + ox, y + j * k + a + oy, v || P.lamp + (j * k + a < 7 ? 0 : j * k + a < 15 ? 1 : 2));
}
function* title() {
  playing = false; video.tint = null; Sound.play('title'); const st = { x: 137, fog: .4, beam: 1, a: 0 }, march = ['wickit', 'kettlin', 'tufflet', 'thimbit', 'squabble', 'sootkit', 'ticktoise', 'dandicub'];
  const l = addLayer(() => { st.a = frame * .006; skyScene(st); march.forEach((id, i) => { const x = W + 20 - (frame * .35 + 260 - i * 34) % 330; if (x > -40 && x < W) spr(glimSprite(id), x, 110 - Math.abs(Math.sin(frame * .12 + i)) * 2, { scale: .55 }); }); drawLogo(62, 14, 3); });
  video.fade = 4; yield* fadeIn(); const old = () => { const s = savedNow || store.get(KEY); return goodSave(s) ? s : null; };
  for (;;) {
    let t = 0; const p = addLayer(() => { if (t >> 5 & 1 ? false : true) { const s = document.body.dataset.touch ? 'Tap to begin' : 'Press Z or Enter'; text(s, 59, 58, P.ink + 3, 'c'); text(s, 58, 57, P.ui, 'c'); } });
    do { yield; t++; } while (!(input.hit.a || input.hit.start || input.tap)); input.eat(); dropLayer(p); sfx('ok');
    const s = old(), it = s ? ['Continue', 'New journey', 'Options'] : ['New journey', 'Options'], tag = s && addLayer(() => { panel(4, 112, 152, 28); text(`${s.name}, in ${MAPS[s.map].name}`, 12, 118, 3); const m = s.time / 3600 | 0; text(`${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`, 148, 118, 2, 'r'); text(`${Object.keys(s.got).length} Glims, ${[1, 2, 3, 4].filter(i => s.flags['b' + i]).length} beacons lit`, 12, 128, 2); });
    const i = yield* choose(it, { x: 10, y: 46, w: 92 }); if (tag) dropLayer(tag); const k = i < 0 ? '' : it[i];
    if (k === 'Options') yield* optionsMenu();
    if (k === 'Continue') { G = JSON.parse(JSON.stringify(s)); dress(); yield* fadeOut(); dropLayer(l); enterMap(G.map, G.x, G.y, G.dir); video.fade = 4; yield* fadeInWorld(); return; }
    if (k === 'New journey') { if (s && (yield* ask('A new journey will replace the saved one when it first saves. Begin?')) !== 0) continue; yield* fadeOut(); dropLayer(l); yield* intro(); return; }
  }
}
function* fadeInWorld() { const l = addLayer(drawWorld); yield* fadeIn(); dropLayer(l); }
function* intro() {
  G = newGame(); savedNow = null; Sound.play('cave'); const st = { x: 80, fog: 1 }, l = addLayer(() => skyScene(st)); yield* fadeIn();
  yield* say('There is an island called Glimwick, where lamplight sometimes wakes things up.\fA kettle. A thimble. A garden wall. People call them Glims.'); yield* say('For as long as anyone remembers, four beacons and one Great Lamp have kept the fog out at sea.\fThis winter, they went out.'); yield* fadeOut(); dropLayer(l);
  let c = 0; const coats = ['plum', 'tide', 'ember']; for (;;) { G.name = (yield* nameEntryLit('Who are you?', 'Robin')) || 'Robin'; const l2 = addLayer(() => { page('Your coat', 'plum'); coats.forEach((k, i) => { panel(6 + i * 51, 26, 47, 64, i === c ? P.lamp : P.stone); PEOPLE.hero.coat = PEOPLE.hero.hatPal = k; spr(personSprite('hero', 'down', i === c && frame >> 4 & 1 ? 1 : 0), 13 + i * 51, 33, { scale: 2 }); }); }), h = yield* say('Which coat is yours?', { hold: true });
    for (;;) { yield; const p = c; if (input.menu('left')) c = (c + 2) % 3; if (input.menu('right')) c = (c + 1) % 3; if (input.tap) { if (input.tap.y < 98) { const k = clamp(input.tap.x / 54 | 0, 0, 2); if (k === c) input.hit.a = true; c = k; } input.tap = null; } if (p !== c) sfx('move'); if (input.hit.a) break; } input.eat(); sfx('ok'); dropLayer(h); G.coat = coats[c]; dress(); const r = yield* ask(`${G.name}, in the ${['plum', 'sea-blue', 'marigold'][c]} coat?`, ['Yes', 'Change']); dropLayer(l2); if (r === 0) break; }
  yield* fadeOut(); enterMap('home', 4, 5, 'up'); yield* fadeInWorld(); const w = addLayer(drawWorld); yield* say(`${G.name}! ${G.name}, are you up? There is a man at the door with a lantern, and he is hopping.`, { name: 'Gran' }); dropLayer(w);
}
function* nameEntryLit(t, s) { video.fade = 0; return yield* nameEntry(t, s); }
const dress = () => { PEOPLE.hero.coat = PEOPLE.hero.hatPal = (G && G.coat) || 'plum'; };

/* ---------- frame loop ---------- */
function* game(back) {
  if (back) { G = back; dress(); enterMap(G.map, G.x, G.y, G.dir); video.fade = 4; yield* fadeInWorld(); yield* world(); }
  for (;;) { yield* title(); dress(); yield* world(); }
}
let readPads = null;
let main = game(), last = 0, acc = 0, ctx = null, img = null, out = null, calm = false, onFrame = null;
function step() { frame++; input.poll(); if (worldOn) tickActors(); main.next(); if (calm) video.shake = video.flash = 0; }
function render() { for (const l of layers.slice()) l(); buildLut(); if (!ctx) return; for (let i = 0; i < fb.length; i++) out[i] = lut[fb[i] & 1023]; ctx.putImageData(img, 0, 0); if (onFrame) onFrame(); }
function loop(t) { requestAnimationFrame(loop); if (document.hidden) { last = t; return; } if (readPads) readPads(); acc += Math.min(100, t - last); last = t; let n = 0; while (acc >= 16.2 && n < 6) { step(); acc -= 16.667; n++; } if (acc < -8) acc = 0; if (n) render(); Sound.pump(); }
Object.assign(settings, store.get('glimwick.settings') || {}); video.mode = settings.colour;
function start(canvas) { ctx = canvas.getContext('2d', { alpha: false }); img = ctx.createImageData(W, H); out = new Uint32Array(img.data.buffer); requestAnimationFrame(t => { last = t; loop(t); }); }
