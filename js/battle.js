'use strict';
/* Battles: two Glims side by side in pools of lamplight. Oil is the budget: each side starts
   with two, gains one a turn, and stronger moves cost more. */
const FLAME = sculpt(b => b.c('lamp').f(6, 8, 4), 13), ROCK = sculpt(b => b.c('rock').e(6, 6, 5, 4.4), 13), LAMP = sculpt(b => b.c('brass').p([2, 5, 10, 5, 12, 14, 0, 14], .05).v([3, 5, 6, -1, 9, 5], .9, .9).c('lamp').r(4, 7, 5, 5, 1).r(5, 8, 3, 3, 0), 15);
const DROP = sculpt(b => b.c('tide').p([5, 0, 9, 7, 5, 10, 1, 7], .1), 11);
const SCENES = { grass: ['gale', 'leaf', 'grass'], shore: ['tide', 'water', 'hay'], rock: ['hay', 'rock', 'path'], cave: ['ink', 'ink', 'stone'], moor: ['roofy', 'moss', 'hay'], wood: ['leaf', 'leaf', 'moss'], fen: ['plum', 'shade', 'moss'], indoors: ['wood', 'brown', 'wood'], fog: ['fog', 'shade', 'fog'] };
function backdrop(biome) {
  const [a, b, c] = (SCENES[biome] || SCENES.grass).map(n => P[n]), d = new Uint16Array(W * 98), night = biome === 'cave' || biome === 'wood';
  for (let y = 0; y < 98; y++) for (let x = 0; x < W; x++) {
    const by = BAYER[(y & 3) * 4 + (x & 3)]; let v = a + clamp(Math.round((night ? 3 - y / 46 : 1.25 - y / 40) + by * .9), 0, 3);
    const h1 = 50 + Math.sin(x * .045 + 1) * 7 + Math.sin(x * .13) * 3, h2 = 58 + Math.sin(x * .07 + 4) * 4;
    if (biome === 'shore') { if (y > 48) v = P.water + ((y * 3 + (x + y * 7 >> 3)) % 7 === 0 ? 0 : y < 51 ? 2 : 1); }
    else if (biome === 'indoors') { if (x % 40 < 7 && y > 26) v = b + (x % 40 === 0 || x % 40 === 6 ? 3 : x % 40 < 3 ? 1 : 2); else if (y > 26 && y < 60) v = a + ((x + y & 7) === 0 ? 2 : 1); }
    else if (biome === 'cave') { if (y < 20 + Math.abs(Math.sin(x * .19)) * 14 + hash(x >> 3, 1) * 8) v = b + 3; else if (y > h2 - 8) v = b + 2; }
    else if (biome === 'wood') { if (hash(x >> 3, 4) > .55 && x % 8 < 5) v = P.leaf + 3; else if (y > h1) v = P.leaf + 2; }
    else { if (y > h1) v = b + (y < h1 + 1.2 ? 1 : 2); if (y > h2) v = b + (y < h2 + 1.2 ? 0 : 1); }
    if (y > 65) { v = c + (night ? 2 : 1); if (y < 67) v = c + 3; else if (hash(x >> 1, y, 3) > .965 - (y - 65) * .0008) v = c + (hash(x, y) > .5 ? 0 : 2); }
    for (const cx of [42, 118]) { const q = ((x - cx) / 36) ** 2 + ((y - 87) / 8) ** 2; if (q < 1) v = q > .86 ? c + 2 : (q + by * .3 < .6 ? P.lamp : c); }
    d[y * W + x] = v;
  }
  return d;
}
let battleNow = null;
function* battle(o) {
  const foes = o.wild ? [o.wild] : o.team.map(([id, lv]) => makeGlim(id, lv, { knack: Array(4).fill(o.knack ?? (o.boss ? 6 : 3)) }));
  const mk = (g, mine) => ({ g, mine, mods: { might: 0, ward: 0, haste: 0 }, oil: 2, hp: g.hp, x: 0, y: 0, show: 1, sq: 1, solid: null, dis: 0, drow: 0, scale: 1 });
  const B = battleNow = { me: mk(G.party.find(g => g.hp > 0), true), foe: mk(foes[0], false), bg: backdrop(o.biome || map.biome), fx: null, hud: false, person: null, turn: 0, used: new Set() };
  B.me.show = B.foe.show = 0; let salves = o.boss ? 1 : 0;
  const M = B.me, F = B.foe, set1 = (s, g) => Object.assign(s, mk(g, s.mine), { show: 0 });
  const say1 = t => say(t, { auto: [42, 26, 14][settings.text] });
  const nm = s => (s.mine ? '' : o.wild ? 'Wild ' : 'Foe ') + nameOf(s.g);
  seen(F.g.id);
  const scene = addLayer(() => {
    const sh = video.shake > 0 ? (frame & 2 ? 1 : -1) * Math.min(3, Math.ceil(video.shake / 5)) : 0; if (video.shake > 0) video.shake--;
    fb.set(B.bg); if (sh) for (let y = 66; y < 98; y++) for (let x = 0; x < W; x++) fb[y * W + x] = B.bg[y * W + clamp(x + sh, 0, W - 1)];
    rect(0, 98, W, 46, P.ink + 3);
    if (B.person) spr(personSprite(B.person.who, 'down', 0), B.person.x, 39, { scale: 2 });
    for (const s of [F, M]) if (s.show) {
      const sp = glimSprite(s.g.id), bob = s.g.hp > 0 && s.g.st !== 'drowse' ? Math.sin((frame + (s.mine ? 0 : 40)) * .07) * .014 + 1 : 1, sy = s.sq * bob, k = s.scale;
      spr(sp, (s.mine ? 14 : 90) + s.x + sh * 2 + 28 * (1 - k), 36 + s.y + 53 * (1 - sy * k), { flip: s.mine, sy, solid: s.solid, dissolve: s.dis, scale: k });
      if (s.g.st === 'drowse') text('z', (s.mine ? 62 : 92) + (frame >> 4 & 3), 40 - (frame >> 3 & 7), P.ui + 3);
      if (s.g.st === 'scorch' && frame >> 4 & 1) spr(FLAME, (s.mine ? 20 : 126), 72, { scale: .7 });
    }
    if (B.fx) B.fx();
    if (B.hud) { plate(M, 1); plate(F, 81); }
  });
  function plate(s, x) {
    const g = s.g, mx = maxHp(g); s.hp += clamp(g.hp - s.hp, -Math.max(.6, mx / 45), Math.max(.6, mx / 45)); if (Math.abs(s.hp - g.hp) < .5) s.hp = g.hp;
    panel(x, 1, 78, 31); const n = nameOf(g); text(n, x + 6, 5, 3); text(g.lv, x + 72, 5, 2, 'r');
    glowBar(x + 6, 15, 66, s.hp / mx);
    for (let i = 0; i < 5; i++) { rect(x + 6 + i * 6, 23, 5, 4, 3); rect(x + 7 + i * 6, 24, 3, 2, i < s.oil ? P.lamp + 2 : 1); }
    if (s.mine) text(Math.max(0, Math.round(s.hp)) + '/' + mx, x + 73, 21, 2, 'r');
    else if (G.got[g.id] && o.wild) { rect(x + 66, 22, 5, 5, P.brass + 2); rect(x + 67, 23, 3, 3, P.lamp); }
    if (g.st) { const [t, pal] = STATUS[g.st]; rect(x + 2, 33, 25, 11, 3); rect(x + 3, 34, 23, 9, P[pal] + 1); text(t, x + 15, 35, 3, 'c'); }
  }
  const settle = function* () { let n = 0; while ((M.hp !== M.g.hp || F.hp !== F.g.hp) && n++ < 90) yield; };
  const enter = function* (s) {
    s.show = 1; s.solid = P.lamp; s.hp = s.g.hp; for (let i = 1; i <= 10; i++) { s.scale = i / 10; if (i === 6) Sound.cry(GLIMS[s.g.id].no); yield; } s.solid = null; s.scale = 1; yield* wait(8);
  };
  const tween = function* (n, f) { for (let i = 1; i <= n; i++) { f(i / n); yield; } };

  /* ---- opening ---- */
  yield* openWipe(); video.fade = 0;
  if (o.wild) {
    F.show = 1; F.solid = P.ink + 3; F.x = 70; yield* tween(26, t => F.x = 70 * (1 - t)); F.solid = null; Sound.cry(GLIMS[F.g.id].no); B.hud = true;
    yield* say1(o.intro || `A wild ${nameOf(F.g)} looks up!`);
  } else {
    B.person = { who: o.who, x: 170 }; yield* tween(24, t => B.person.x = 170 - 66 * t); yield* say1(`${o.name} wants to battle!`);
    yield* tween(12, t => B.person.x = 104 + 66 * t); B.person = null; yield* say1(`${o.name} lights ${nameOf(F.g)}!`); yield* enter(F); B.hud = true;
  }
  yield* say(`Shine, ${nameOf(M.g)}!`, { auto: 8 }); yield* enter(M);

  let result = null;
  while (!result) {
    B.turn++; B.used.add(M.g);
    const act = yield* chooseAction();
    let foeMove = ai();
    if (act.t === 'run') {
      const a = eff(M, 'haste'), b = eff(F, 'haste'); if (Math.random() < clamp(.55 + (a - b) / (a + b) + (act.tries || 0) * .2, .3, 1)) { sfx('back'); yield* say1('Got away safely.'); result = 'run'; break; }
      M.tries = (M.tries || 0) + 1; yield* say1('No way out!');
    }
    if (act.t === 'swap') { yield* say(`Rest now, ${nameOf(M.g)}.`, { auto: 8 }); yield* tween(8, t => M.scale = 1 - t * .9); set1(M, act.g); yield* say(`Shine, ${nameOf(M.g)}!`, { auto: 8 }); yield* enter(M); }
    if (act.t === 'item') { const it = ITEMS[act.it]; if (it.lamp) { if (yield* toss(act.it)) { result = 'caught'; break; } } else yield* say1(act.msg); }
    if (salves && F.g.hp < maxHp(F.g) * .3 && F.g.hp > 0) { salves--; foeMove = null; sfx('heal'); F.g.hp = Math.min(maxHp(F.g), F.g.hp + maxHp(F.g) * .5 | 0); yield* say1(`${o.name} used an Amber Salve.`); yield* settle(); }
    const first = act.t === 'move' && (!foeMove || eff(M, 'haste') >= eff(F, 'haste') * (.97 + Math.random() * .06)), seq = act.t === 'move' ? first ? [[M, F, act.m], [F, M, foeMove]] : [[F, M, foeMove], [M, F, act.m]] : [[F, M, foeMove]];
    for (const [s, t, m] of seq) { if (!m || s.g.hp <= 0 || t.g.hp <= 0) continue; yield* useMove(s, t, m); if (yield* checkDim()) break; }
    if (result) break;
    for (const s of [M, F]) if (s.g.hp > 0 && s.show) { if (s.g.st === 'scorch') { s.g.hp = Math.max(0, s.g.hp - Math.max(1, maxHp(s.g) / 12 | 0)); sfx('ember'); yield* say(`${nm(s)} is hurt by the scorch.`, { auto: 14 }); yield* settle(); yield* checkDim(); if (result) break; } s.oil = Math.min(5, s.oil + 1); }
  }
  /* ---- close ---- */
  if (result === 'win' && !o.wild) {
    B.person = { who: o.who, x: 170 }; yield* tween(18, t => B.person.x = 170 - 66 * t);
    yield* say(o.win || 'Well fought.', { name: o.name }); const c = o.coin || foes.reduce((a, g) => a + g.lv * 14, 0); G.coin += c; sfx('item'); yield* say(`You received ${c} coins.`);
  }
  yield* fadeOut(); dropLayer(scene); battleNow = null; video.shake = 0;
  if (result !== 'lose') { yield* growths(); }
  return result;

  /* ---- sums ---- */
  function eff(s, k) { const m = s.mods[k]; let v = statOf(s.g, { might: 1, ward: 2, haste: 3 }[k]) * (m >= 0 ? (2 + m) / 2 : 2 / (2 - m)); if (k === 'haste' && s.g.st === 'numb') v *= .5; if (k === 'might' && s.g.st === 'scorch') v *= .75; return v; }
  function damage(s, t, m, sure) { const A = eff(s, 'might'), D = eff(t, 'ward'), k = GLIMS[s.g.id].kinds, x = kindMult(m.k, GLIMS[t.g.id].kinds); return m.pow / 100 * A * A / (A + D) * 2.6 * (k.includes(m.k) ? 1.25 : 1) * x * (sure ? 1 : .9 + Math.random() * .12) + 1; }
  function ai() {
    const can = F.g.moves.map(m => MOVES[m]).filter(m => m.oil <= F.oil); if (!can.length) return MOVES.flicker;
    const sc = m => { if (m.pow) { const d = damage(F, M, m, true); return Math.min(d, M.g.hp) / M.g.hp * m.acc + (d >= M.g.hp ? 40 : 0); } const [k] = m.fx; if (k === 'heal') return F.g.hp < maxHp(F.g) * .45 ? 70 : 0; if (k === 'oil') return F.oil < 2 ? 30 : 0; if (STATUS[k]) return M.g.st ? 0 : 38; if (k === 'spill') return M.oil > 2 ? 26 : 4; const own = k.includes('+'), key = k.replace(/[+-]/g, ''); return own ? F.mods[key] < 2 && B.turn < 5 ? 30 : 0 : M.mods[key] > -2 ? 20 : 0; };
    const l = can.map(m => [sc(m), m]).sort((a, b) => b[0] - a[0]); return Math.random() < (o.wild ? .6 : o.boss ? .92 : .78) ? l[0][1] : pick(l)[1];
  }

  /* ---- turns ---- */
  function* chooseAction() {
    let cur = 0;
    for (;;) {
      cur = yield* grid(['Fight', 'Satchel', 'Swap', o.wild && !o.noRun ? 'Run' : 'Look'], { cur, noBack: true, head: `What will ${nameOf(M.g)} do?` });
      if (cur === 0) {
        const mv = M.g.moves.map(m => MOVES[m]); if (!mv.some(m => m.oil <= M.oil)) return { t: 'move', m: MOVES.flicker };
        const i = yield* grid(mv.map(m => ({ t: m.n, pal: KIND_PAL[m.k], off: m.oil > M.oil })), { cur: clamp(M.last || 0, 0, mv.length - 1), foot: i => { const m = mv[i], x = m.pow ? kindMult(m.k, GLIMS[F.g.id].kinds) : 1; kindTag(m.k, 6, 131); text(m.pow ? 'Power ' + m.pow : m.d.length > 24 ? 'Support' : m.d, 44, 132, 3); if (m.pow && G.got[F.g.id] && x !== 1) text(x > 1 ? 'strong' : 'weak', 118, 132, x > 1 ? P.leaf + 2 : P.red + 2, 'r'); for (let q = 0; q < m.oil; q++) { rect(150 - q * 7, 131, 6, 8, 3); rect(151 - q * 7, 133, 4, 5, M.oil >= m.oil ? P.lamp + 2 : P.stone + 1); } if (!m.oil) text('free', 155, 132, 2, 'r'); } });
        if (i >= 0) { M.last = i; return { t: 'move', m: mv[i] }; }
      } else if (cur === 1) { const r = yield* satchel({ battle: true, wild: !!o.wild }); if (r) return { t: 'item', ...r }; } else if (cur === 2) {
        const g = yield* partyScreen({ pick: 'Who will shine?', ok: g => g.hp > 0 && g !== M.g }); if (g) return { t: 'swap', g };
      } else if (o.wild && !o.noRun) return { t: 'run', tries: M.tries }; else { const g = GLIMS[F.g.id]; yield* say(`${g.n}: ${g.kinds.join(' and ')}.\nStrong against it: ${KINDS.filter(k => kindMult(k, g.kinds) > 1).join(', ') || 'nothing much'}.`); }
    }
  }
  function* useMove(s, t, m) {
    if (s.g.st === 'drowse') { if (s.drow-- <= 0) { s.g.st = null; yield* say1(`${nm(s)} woke up!`); } else { yield* say1(`${nm(s)} is fast asleep.`); return; } }
    if (s.g.st === 'numb' && Math.random() < .22) { sfx('spark'); yield* say1(`${nm(s)} is too numb to move!`); return; }
    s.oil -= m.oil; yield* say(`${nm(s)} used ${m.n}!`, { auto: 10 });
    const dir = s.mine ? 1 : -1;
    if (m.pow) yield* tween(6, k => s.x = dir * 14 * k); else yield* tween(10, k => s.y = -Math.sin(k * Math.PI) * 6);
    if (m.acc && Math.random() * 100 > m.acc) { sfx('miss'); yield* tween(8, k => { t.x = dir * 12 * Math.sin(k * Math.PI); s.x = dir * 14 * (1 - k); }); s.x = t.x = 0; yield* say1('It missed!'); return; }
    yield* moveFx(m, s, t); yield* tween(5, k => s.x = m.pow ? dir * 14 * (1 - k) : 0); s.x = 0;
    if (m.pow) {
      const x = kindMult(m.k, GLIMS[t.g.id].kinds), bright = Math.random() < .06; let d = Math.max(1, damage(s, t, m) * (bright ? 1.5 : 1) | 0); d = Math.min(d, t.g.hp);
      sfx(x > 1 ? 'strong' : x < 1 ? 'weak' : 'hit'); video.shake = x > 1 || bright ? 14 : 5; t.g.hp -= d;
      for (let i = 0; i < 12; i++) { t.solid = i >> 1 & 1 ? P.ui : null; t.x = i >> 1 & 1 ? dir * 2 : 0; yield; } t.solid = null; t.x = 0; yield* settle();
      if (bright) yield* say('A bright hit!', { auto: 14 }); if (x > 1) yield* say('It is strong against that!', { auto: 14 }); if (x < 1) yield* say('It barely flickers...', { auto: 14 });
      if (m.fx && m.fx[0] === 'drain') { s.g.hp = Math.min(maxHp(s.g), s.g.hp + Math.ceil(d / 2)); sfx('heal'); yield* settle(); }
      else if (m.fx && t.g.hp > 0 && Math.random() * 100 < m.fx[1]) yield* effect(m.fx[0], s, t, true);
    } else yield* effect(m.fx[0], s, t);
  }
  function* effect(k, s, t, quiet) {
    if (STATUS[k]) { if (t.g.st) { if (!quiet) yield* say1('But nothing happened.'); return; } t.g.st = k; if (k === 'drowse') t.drow = 1 + rnd(3); sfx('down'); yield* say1(`${nm(t)} ${STATUS[k][2]}`); return; }
    if (k === 'heal') { s.g.hp = Math.min(maxHp(s.g), s.g.hp + (maxHp(s.g) >> 1)); sfx('heal'); yield* settle(); yield* say1(`${nm(s)} glows brighter.`); return; }
    if (k === 'oil') { s.oil = Math.min(5, s.oil + 2); sfx('up'); yield* say1(`${nm(s)} topped up its oil.`); return; }
    if (k === 'spill') { t.oil = Math.max(0, t.oil - 2); sfx('down'); yield* say1(`${nm(t)}'s oil spilled!`); return; }
    const own = k.includes('+'), who = own ? s : t, key = k.replace(/[+-]/g, ''), n = (k.match(/[+-]/g) || []).length * (own ? 1 : -1), was = who.mods[key];
    who.mods[key] = clamp(was + n, -4, 4); if (who.mods[key] === was) { if (!quiet) yield* say1('It cannot go any further.'); return; }
    sfx(own ? 'up' : 'down'); yield* say(`${nm(who)}'s ${key[0].toUpperCase() + key.slice(1)} ${own ? n > 1 ? 'soared!' : 'rose.' : 'fell.'}`, { auto: 20 });
  }
  function* checkDim() {
    let any = false;
    for (const s of [F, M]) if (s.g.hp <= 0 && s.show) { any = true; s.g.st = null; sfx('dim'); Sound.cry(GLIMS[s.g.id].no, true); yield* tween(26, t => { s.sq = 1 - t * .5; s.dis = t; }); s.show = 0; s.sq = 1; s.dis = 0; yield* say1(`${nm(s)} went dim.`); }
    if (!any) return false;
    if (F.g.hp <= 0) {
      yield* reward(F.g); const nx = foes.find(g => g.hp > 0);
      if (!nx) result = 'win';
      if (nx && M.g.hp > 0 || nx && G.party.some(g => g.hp > 0)) { seen(nx.id); set1(F, nx); yield* say1(`${o.name} lights ${nameOf(nx)}!`); yield* enter(F); }
    }
    if (M.g.hp <= 0) {
      if (!G.party.some(g => g.hp > 0)) { result = result === 'win' ? 'win' : 'lose'; if (result === 'lose') yield* say('Your last light is out...'); return true; }
      if (result !== 'win') { const g = yield* partyScreen({ pick: 'Who will shine?', must: true, ok: g => g.hp > 0 }); set1(M, g); yield* say(`Shine, ${nameOf(g)}!`, { auto: 8 }); yield* enter(M); }
    }
    return true;
  }
  function* reward(f) {
    const st = GLIMS[f.id].st, y = (st[0] + st[1] + st[2] + st[3]) / 4 * f.lv / 6 * (o.wild ? 1.5 : 2.3) | 0, alive = G.party.filter(g => g.hp > 0);
    for (const g of alive) { const n = Math.max(1, B.used.has(g) ? y : y >> 1), was = g.lv; if (g === M.g) yield* say(`${nameOf(g)} gained ${n} light.`, { auto: 18 }); yield* gainXp(g, n, g === M.g); if (g.lv !== was && g === M.g) M.hp = g.hp; }
    B.used = new Set(M.g.hp > 0 ? [M.g] : []);
  }
  function* toss(it) {
    G.items[it]--; if (!G.items[it]) delete G.items[it]; yield* say(`You hold out a ${ITEMS[it].n}...`, { auto: 8 }); sfx('throw');
    const g = F.g; let lx = 30, ly = 60; const glow = { v: 0 };
    B.fx = () => { spr(LAMP, lx, ly); if (glow.v) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + frame * .04, r = 11 + glow.v; px(lx + 7 + Math.cos(a) * r, ly + 8 + Math.sin(a) * r, P.lamp + 1); } };
    yield* tween(26, t => { lx = 30 + 80 * t; ly = 60 - Math.sin(t * Math.PI) * 42 + 12 * t; }); F.solid = P.lamp;
    yield* tween(16, t => { F.scale = 1 - t * .92; F.y = 0; }); F.show = 0; F.solid = null; F.scale = 1; yield* wait(14);
    const p = clamp(GLIMS[g.id].rate * ITEMS[it].lamp * (1.05 - .8 * g.hp / maxHp(g)) * (g.st ? 1.4 : 1), .03, .97), q = Math.cbrt(p); let n = 0;
    while (n < 3 && Math.random() < q) { n++; sfx('shake'); yield* tween(12, t => { lx = 110 + Math.sin(t * Math.PI * 2) * 4; glow.v = n * 2; }); yield* wait(20); }
    if (n < 3) { F.show = 1; F.solid = P.lamp; sfx('miss'); yield* tween(10, t => F.scale = t); F.solid = null; B.fx = null; yield* say1(['It hopped straight back out!', 'It looked around, and left.', 'So close! It almost stayed.'][n]); return false; }
    Sound.play(null); sfx('caught'); yield* tween(60, () => glow.v = 6 + Math.sin(frame * .2) * 3); yield* say(`${nameOf(g)} has moved in!`); B.fx = null; const fresh = !G.got[g.id]; yield* reward(g);
    if (fresh) yield* say(`${nameOf(g)} was added to the Almanac.\f${GLIMS[g.id].d}`); g.st = null; yield* receiveGlim(g, true); return true;
  }
  function* moveFx(m, s, t) {
    const X = t.mine ? 42 : 118, Y = 66, sx = s.mine ? 60 : 100, big = m.oil + 1; let k = 0; const self = !m.pow && m.fx && (m.fx[0].includes('+') || m.fx[0] === 'heal' || m.fx[0] === 'oil');
    const cx = self ? (s.mine ? 42 : 118) : X; sfx(m.k); const n = 5 + big * 2, R = i => hash(i, B.turn, 31);
    const D = {
      ember: () => { for (let i = 0; i < n; i++) { const p = k * 1.6 - i * .09; if (p > 0 && p < 1) spr(FLAME, cx - 24 + R(i) * 38, Y + 14 - p * 40 - R(i + 9) * 8, { scale: .6 + R(i + 4) * .7 }); } },
      tide: () => { for (let i = 0; i < n; i++) { const p = clamp(k * 1.7 - i * .07, 0, 1); if (p > 0 && p < 1) spr(DROP, sx + (cx - sx) * p - 5, Y - 6 - Math.sin(p * Math.PI) * (20 + R(i) * 26) + R(i + 5) * 16); else if (p === 1) for (let q = 0; q < 2; q++) rect(cx - 20 + R(i + q * 7) * 40, Y + 18 - k * 14 * R(i + 3), 2, 2, P.tide + q); } },
      moss: () => { for (let i = 0; i < n; i++) { const p = clamp(k * 1.5 - i * .05, 0, 1), a = p * 7 + i; if (p > 0 && p < 1) { const x = sx + (cx - sx) * p + Math.cos(a) * 12, y = Y + Math.sin(a) * 14; rect(x, y, 5, 3, P.leaf + 1); rect(x + 1, y + 1, 3, 1, P.leaf); px(x + 5, y + 1, P.leaf + 3); } } if (k > .4) for (let i = 0; i < 40; i++) rect(cx - 24 + i * 1.2, Y + Math.sin(i * .28 + big) * 14, 2, 2, P.leaf + (i % 5 === 0 ? 3 : 2)); },
      gale: () => { for (let i = 0; i < n; i++) { const p = (k * 1.8 + R(i)) % 1, y = Y - 26 + i * 48 / n; for (let q = 0; q < 14; q++) rect(sx + (cx - sx) * p * 1.3 + q * 2 * Math.sign(cx - sx || 1), y + Math.sin(q * .4 + i) * 3, 2, 1, P.gale + (q > 9 ? 0 : 1)); } },
      stone: () => { for (let i = 0; i < n; i++) { const p = clamp(k * 2 - i * .1, 0, 1); if (p > 0) spr(ROCK, cx - 26 + R(i) * 40, -10 + (Y + 16 + R(i + 2) * 10) * p * p, { scale: .6 + R(i + 6) * .8 }); } if (k > .5) video.shake = 4; },
      spark: () => { if (frame & 2) for (let i = 0; i < big + 1; i++) { let x = cx - 10 + i * 9, y = 34; while (y < 88) { const nx = x + (hash(y, frame >> 1, i) - .5) * 20, ny = y + 9; lineTo(x, y, nx, ny, P.spark + 3, 3); lineTo(x, y, nx, ny, P.spark, 1); x = nx; y = ny; } } if (m.pow > 80 && k < .3 && frame & 4) video.flash = 1; else video.flash = 0; },
      shade: () => { const r = Math.sin(k * Math.PI) * (16 + big * 5); for (let y = -r | 0; y < r; y++) for (let x = -r | 0; x < r; x++) { const d = Math.hypot(x, y * 1.1); if (d < r && d > r * .3 - 4 + BAYER[(y & 3) * 4 + (x & 3)] * 10) px(cx + x, Y + y, P.shade + (d > r - 2 ? 1 : 3)); } },
      plain: () => { const r = 6 + k * 18; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .3; lineTo(cx + Math.cos(a) * r, Y + Math.sin(a) * r, cx + Math.cos(a) * (r + 6 + big * 2), Y + Math.sin(a) * (r + 6 + big * 2), P.lamp + (i & 1), 2); } },
    };
    B.fx = D[m.k]; const len = 22 + big * 5; for (let i = 0; i <= len; i++) { k = i / len; yield; } B.fx = null; video.flash = 0;
  }
}
function* openWipe() {
  for (let i = 0; i < 3; i++) { video.flash = 1; yield* wait(3); video.flash = 0; yield* wait(4); }
  let r = 120; const l = addLayer(() => { const cx = 80, cy = 72; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - cx, y - cy) + BAYER[(y & 3) * 4 + (x & 3)] * 8 > r) fb[y * W + x] = P.ink + 3; });
  while (r > -8) { r -= 5; yield; } yield* wait(6); dropLayer(l);
}

/* ---------- growing ---------- */
function* gainXp(g, n, loud) {
  if (g.lv >= 60) return; g.xp += n;
  while (g.lv < 60 && g.xp >= xpFor(g.lv + 1)) {
    const was = maxHp(g); g.lv++; g.hp += maxHp(g) - was; g.grown = true; sfx('level');
    if (loud) { const l = addLayer(() => { panel(88, 34, 70, 62); text('Level ' + g.lv, 96, 41, 3); ['Glow', 'Might', 'Ward', 'Haste'].forEach((s, i) => { text(s, 96, 53 + i * 10, 2); text(statOf(g, i), 150, 53 + i * 10, 3, 'r'); }); }); yield* say(`${nameOf(g)} reached level ${g.lv}!`); dropLayer(l); } else yield* say(`${nameOf(g)} reached level ${g.lv}!`, { auto: 30 });
    for (const [lv, m] of learnset(g.id)) if (lv === g.lv) yield* learn(g, m);
  }
}
function* learn(g, id) {
  const m = MOVES[id]; if (g.moves.includes(id)) return;
  if (g.moves.length < 4) { g.moves.push(id); sfx('item'); yield* say(`${nameOf(g)} learned ${m.n}!`); return; }
  yield* say(`${nameOf(g)} could learn ${m.n}, but four moves is a lampful.\f${m.n}: ${m.k}, ${m.pow ? 'power ' + m.pow : 'support'}, ${m.oil} oil. ${m.d}`);
  for (;;) {
    const l = yield* say('Forget which one?', { hold: true });
    const i = yield* choose([...g.moves.map(q => ({ t: MOVES[q].n, r: MOVES[q].pow ? String(MOVES[q].pow) : '-' })), 'Keep them all'], { w: 116, x: 44, y: 24 }); dropLayer(l);
    if (i < 0 || i === 4) { yield* say(`${nameOf(g)} did not learn ${m.n}.`); return; }
    const left = g.moves.filter((_, q) => q !== i).concat(id); if (!left.some(q => MOVES[q].pow && !MOVES[q].oil)) { yield* say('It should keep one attack that needs no oil.'); continue; }
    const old = MOVES[g.moves[i]].n; g.moves[i] = id; sfx('item'); yield* say(`${nameOf(g)} forgot ${old}, and learned ${m.n}!`); return;
  }
}
function* growths() {
  for (const g of G.party) { if (!g.grown) continue; delete g.grown; const e = GLIMS[g.id].evo; if (e && g.lv >= e[0] && g.hp > 0) yield* brighten(g, e[1]); }
}
function* brighten(g, to) {
  const from = g.id, was = nameOf(g); let who = from, sol = null, r = 0;
  const l = addLayer(() => { clear(P.ink + 3); for (let y = 0; y < 98; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - 80, (y - 56) * 1.2) + BAYER[(y & 3) * 4 + (x & 3)] * 10; if (d < 30 + r) fb[y * W + x] = P.lamp + (d < 14 + r ? 0 : d < 24 + r ? 1 : 2); } spr(glimSprite(who), 52, 26, { solid: sol }); });
  video.fade = 4; yield* fadeIn(); Sound.play(null); yield* say(`${was} is growing brighter!`, { auto: 40 }); sfx('grow'); let stop = false;
  for (let i = 0; i < 110 && !stop; i++) { r = i / 7; sol = P.ui; const per = Math.max(3, 14 - (i >> 3)); who = (i / per | 0) & 1 ? to : from; if (i > 12 && input.hit.b) stop = true; yield; }
  sol = null; if (stop) { who = from; r = 0; yield* say(`${was} decided to stay as it is.`); }
  else { who = to; g.id = to; const mx = maxHp(g); g.hp = mx; seen(to); G.got[to] = 1; video.flash = 1; yield* wait(6); video.flash = 0; sfx('caught'); Sound.cry(GLIMS[to].no); yield* wait(50); yield* say(`${was} became ${GLIMS[to].n}!\f${GLIMS[to].d}`); for (const [lv, m] of learnset(to)) if (lv <= g.lv && lv > g.lv - 6 && !g.moves.includes(m) && g.moves.length < 4) yield* learn(g, m); }
  yield* fadeOut(); dropLayer(l);
}
