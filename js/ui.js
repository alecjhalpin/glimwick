'use strict';
/* Menus and full-screen pages. Every list takes the pad, the keys, or a direct tap. */
function glowBar(x, y, w, f) { /* a candle that burns down from the right */
  f = clamp(f, 0, 1); const n = Math.ceil((w - 2) * f), c = f > .5 ? P.hp + 1 : f > .22 ? P.hp + 2 : P.red + 1;
  rect(x, y, w, 5, 3); rect(x + 1, y + 1, w - 2, 3, P.stone + 2); rect(x + 1, y + 1, n, 3, c); rect(x + 1, y + 1, n, 1, P.hp);
  if (f > 0 && f < 1) { px(x + n, y - 1, P.lamp + 2); px(x + n, y, P.lamp + 1); }
}
function kindTag(k, x, y) { const p = P[KIND_PAL[k]], w = 34; rect(x, y, w, 10, 3); rect(x + 1, y + 1, w - 2, 8, p + (k === 'shade' ? 0 : 1)); text(k, x + w / 2 + 1, y + 2, 3, 'c'); }
function* grid(items, o = {}) {
  items = items.map(i => typeof i === 'string' ? { t: i } : i); let cur = o.cur || 0; const y0 = o.head ? 113 : 101, lh = 14, cell = i => [4 + (i & 1) * 76, y0 + (i >> 1) * lh];
  const layer = addLayer(() => {
    panel(0, 98, W, 46); if (o.head) text(o.head, 8, 103, 3);
    items.forEach((it, i) => { const [x, y] = cell(i); if (i === cur) { rect(x + 1, y, 74, lh - 1, 3); rect(x + 2, y + 1, 72, lh - 3, P.lamp + 1); text('>', x + 5, y + 3, 3); } if (it.pal) { rect(x + 13, y + 4, 5, 5, 3); rect(x + 14, y + 5, 3, 3, P[it.pal] + 1); } text(it.t, x + (it.pal ? 21 : 14), y + 3, it.off ? 2 : 3); });
    if (o.foot) o.foot(cur);
  });
  let res = null;
  while (res === null) {
    yield; const p = cur, n = items.length;
    if (input.menu('left') || input.menu('right')) cur ^= 1; if (input.menu('up') || input.menu('down')) cur ^= 2;
    if (cur >= n) cur = p; if (cur !== p) sfx('move');
    if (input.tap) { let hit = -1; for (let i = 0; i < n; i++) { const [x, y] = cell(i); if (tapIn(x, y, 76, lh)) hit = i; } if (hit >= 0) { if (hit === cur || !o.foot) res = hit; cur = hit; if (res === null) sfx('move'); } else if (!o.noBack && input.tap.y < 98) res = -1; input.tap = null; }
    if (input.hit.a) res = cur; else if (input.hit.b && !o.noBack) res = -1;
    if (res >= 0 && res !== null && items[res].off) { sfx('no'); res = null; }
  }
  input.eat(); sfx(res < 0 ? 'back' : 'ok'); dropLayer(layer); return res;
}
function page(title, pal = 'lamp') { clear(P.ink + 3); for (let y = 15; y < H; y++) for (let x = 0; x < W; x++) if ((x >> 3) + (y >> 3) & 1) fb[y * W + x] = P.ink + 2; rect(0, 0, W, 14, P[pal] + 1); rect(0, 14, W, 1, P.ink + 3); text(title, 6, 4, 3); }
const mini = (id, x, y, o) => spr(glimSprite(id), x, y, { scale: .43, ...o });

function* partyScreen(o = {}) {
  let cur = 0, res, held = -1; const list = () => G.party;
  const rowY = i => 17 + i * 25;
  const layer = addLayer(() => {
    page(held >= 0 ? 'Swap with which?' : o.pick || 'Glims'); text(`${G.party.length}/5`, 154, 4, 3, 'r');
    list().forEach((g, i) => {
      const y = rowY(i), on = i === cur, no = o.ok && !o.ok(g); rect(3, y, 154, 24, on ? P.lamp + 1 : 3); rect(4, y + 1, 152, 22, no ? P.stone : on ? P.lamp : 0); if (i === held) rect(4, y + 1, 152, 22, P.brass);
      mini(g.id, 6, y, { solid: g.hp <= 0 ? P.stone + 2 : null }); text(nameOf(g), 36, y + 4, 3); text('Lv ' + g.lv, 152, y + 4, 2, 'r'); glowBar(36, y + 15, 62, g.hp / maxHp(g)); text(g.hp > 0 ? `${g.hp}/${maxHp(g)}` : 'dim', 152, y + 14, g.hp > 0 ? 3 : P.red + 2, 'r'); if (g.st) text(STATUS[g.st][0], 101, y + 14, P.red + 2);
    });
  });
  while (res === undefined) {
    yield; const n = list().length, p = cur; if (input.menu('up')) cur = (cur + n - 1) % n; if (input.menu('down')) cur = (cur + 1) % n; if (p !== cur) sfx('move');
    let go = input.hit.a; if (input.tap) { for (let i = 0; i < n; i++) if (tapIn(0, rowY(i), W, 25)) { cur = i; go = true; } if (tapIn(0, 0, W, 15) && !o.must) input.hit.b = true; input.tap = null; }
    if (input.hit.b) { if (held >= 0) { held = -1; sfx('back'); } else if (!o.must) { res = null; sfx('back'); } input.eat(); continue; }
    if (!go) continue; input.eat(); const g = list()[cur];
    if (o.pick) { if (o.ok && !o.ok(g)) { sfx('no'); continue; } sfx('ok'); res = g; continue; }
    if (held >= 0) { [G.party[held], G.party[cur]] = [G.party[cur], G.party[held]]; held = -1; sfx('ok'); continue; }
    sfx('ok'); const k = yield* choose(['Look closely', 'Change place', 'Name it', 'Back'], { x: 70, y: 60 });
    if (k === 0) yield* glimCard(g); if (k === 1) held = cur; if (k === 2) { const s = yield* nameEntry('Name for ' + GLIMS[g.id].n, nameOf(g)); g.nick = s && s !== GLIMS[g.id].n ? s : null; }
  }
  dropLayer(layer); return res;
}
function* glimCard(g) {
  let pg = 0; const S = GLIMS[g.id]; Sound.cry(S.no);
  const layer = addLayer(() => {
    page(nameOf(g), KIND_PAL[S.kinds[0]]); text('Lv ' + g.lv, 154, 4, 3, 'r'); panel(3, 18, 64, 62, P.lamp); spr(glimSprite(g.id), 7, 21); S.kinds.forEach((k, i) => kindTag(k, 3 + i * 36, 83));
    panel(71, 18, 86, 76);
    if (pg === 0) { text(`Glow`, 78, 25, 2); text(`${g.hp}/${maxHp(g)}`, 150, 25, 3, 'r'); glowBar(78, 35, 72, g.hp / maxHp(g)); ['Might', 'Ward', 'Haste'].forEach((s, i) => { text(s, 78, 45 + i * 11, 2); text(statOf(g, i + 1), 150, 45 + i * 11, 3, 'r'); }); const a = xpFor(g.lv), b = xpFor(g.lv + 1); text('Next', 78, 79, 2); rect(104, 80, 46, 5, 3); rect(105, 81, 44 * clamp((g.xp - a) / (b - a), 0, 1), 3, P.tide + 1); }
    else g.moves.forEach((id, i) => { const m = MOVES[id]; rect(77, 24 + i * 17, 5, 5, 3); rect(78, 25 + i * 17, 3, 3, P[KIND_PAL[m.k]] + 1); text(m.n, 86, 23 + i * 17, 3); text(m.pow ? 'pow ' + m.pow : 'support', 86, 31 + i * 17, 2); text(m.oil ? m.oil + ' oil' : 'free', 151, 31 + i * 17, 2, 'r'); });
    panel(3, 97, 154, 44); wrap(S.d, 142).slice(0, 3).forEach((l, i) => text(l, 9, 102 + i * 9, 3)); text(pg ? '< Stats' : 'Moves >', 150, 129, 2, 'r');
  });
  for (;;) { yield; if (input.hit.b) break; if (input.hit.a || input.tap || input.hit.left || input.hit.right) { pg++; sfx('move'); if (pg > 1) { if (input.hit.left || input.hit.right) pg = 0; else break; } input.eat(); } }
  input.eat(); sfx('back'); dropLayer(layer);
}

/* ---------- satchel ---------- */
function* satchel(o = {}) {
  let cur = 0;
  for (;;) {
    const ids = Object.keys(ITEMS).filter(i => G.items[i] && (!o.battle || !ITEMS[i].key && !ITEMS[i].repel && !ITEMS[i].level && (!ITEMS[i].lamp || o.wild)));
    const bg = addLayer(() => { page('Satchel', 'brass'); text(G.coin + ' coins', 154, 4, 3, 'r'); panel(3, 104, 154, 37); if (!ids.length) text('Nothing useful in here.', 12, 112, 3); });
    if (!ids.length) { do yield; while (!(input.hit.a || input.hit.b || input.tap)); input.eat(); dropLayer(bg); return null; }
    const i = yield* choose(ids.map(k => ({ t: ITEMS[k].n, r: ITEMS[k].key ? '' : 'x' + G.items[k] })), { x: 3, y: 17, w: 154, rows: 6, lh: 13, cur, draw: c => wrap(ITEMS[ids[c]].d, 140).slice(0, 2).forEach((l, q) => text(l, 11, 112 + q * 11, 3)) });
    if (i < 0) { dropLayer(bg); return null; } cur = i; const id = ids[i], it = ITEMS[id], done = r => { dropLayer(bg); return r; };
    if (it.key) { yield* say(it.d); dropLayer(bg); continue; }
    if (it.lamp) { if (o.battle) return done({ it: id }); yield* say('Save it for a Glim who needs a home.'); dropLayer(bg); continue; }
    if (it.repel) { G.repel = it.repel; take(id); sfx('item'); yield* say('The bell hums. Wild Glims will keep their distance.'); dropLayer(bg); continue; }
    const g = yield* partyScreen({ pick: `${it.n}: for whom?`, ok: g => it.revive ? g.hp <= 0 : it.level ? g.lv < 60 && g.hp > 0 : g.hp > 0 && (it.heal && g.hp < maxHp(g) || it.cure && !!g.st) });
    if (g) {
      take(id); let msg; if (it.level) { sfx('up'); yield* gainXp(g, xpFor(g.lv + 1) - g.xp, true); if (!o.battle) { yield* growths(); video.fade = 0; } dropLayer(bg); continue; }
      if (it.revive) { g.hp = Math.ceil(maxHp(g) * it.revive); msg = `${nameOf(g)} is lit again!`; } else { const was = g.hp; if (it.heal) g.hp = Math.min(maxHp(g), g.hp + it.heal); if (it.cure) g.st = null; msg = g.hp > was ? `${nameOf(g)} got ${g.hp - was} Glow back.` : `${nameOf(g)} feels much better.`; }
      sfx('heal'); if (o.battle) return done({ it: id, msg }); yield* say(msg);
    }
    dropLayer(bg);
  }
}
function take(id) { G.items[id]--; if (G.items[id] <= 0) delete G.items[id]; }

/* ---------- almanac ---------- */
function* almanac() {
  let cur = 0, top = 0; const n = GLIM_IDS.length, rows = 8;
  const layer = addLayer(() => {
    page('Almanac', 'coral'); text(`${Object.keys(G.got).length} of ${n}`, 154, 4, 3, 'r'); panel(3, 18, 88, 123); panel(94, 18, 63, 66, P.lamp);
    for (let i = 0; i < rows; i++) { const id = GLIM_IDS[top + i], y = 25 + i * 14; if (!id) break; if (top + i === cur) { rect(7, y - 3, 80, 13, P.lamp + 1); } text(String(top + i + 1).padStart(2, '0'), 11, y, 2); text(G.seen[id] ? GLIMS[id].n : '- - -', 27, y, 3); if (G.got[id]) { rect(80, y, 5, 6, P.brass + 2); rect(81, y + 1, 3, 4, P.lamp + 1); } }
    const id = GLIM_IDS[cur]; if (G.seen[id]) { spr(glimSprite(id), 97, 23, { solid: G.got[id] ? null : P.ink + 2 }); if (G.got[id]) GLIMS[id].kinds.forEach((k, i) => kindTag(k, 108, 90 + i * 12)); } else text('?', 125, 47, 3, 'c'); text(G.got[id] ? 'A: read' : '', 125, 130, P.ui, 'c');
  });
  for (;;) {
    yield; const p = cur; if (input.menu('up')) cur = (cur + n - 1) % n; if (input.menu('down')) cur = (cur + 1) % n; if (input.menu('left')) cur = Math.max(0, cur - rows); if (input.menu('right')) cur = Math.min(n - 1, cur + rows);
    let go = input.hit.a; if (input.tap) { for (let i = 0; i < rows; i++) if (tapIn(3, 22 + i * 14, 88, 14) && top + i < n) { if (cur === top + i) go = true; cur = top + i; } if (tapIn(94, 18, 63, 110)) go = true; if (tapIn(0, 0, W, 15)) input.hit.b = true; input.tap = null; }
    if (cur < top) top = cur; if (cur >= top + rows) top = cur - rows + 1; if (p !== cur) sfx('move');
    if (input.hit.b) break; const id = GLIM_IDS[cur]; if (go && G.got[id]) { input.eat(); Sound.cry(GLIMS[id].no); yield* say(GLIMS[id].d + (GLIMS[id].evo && !G.got[GLIMS[id].evo[1]] ? '\fIt looks as though it could grow brighter still.' : '')); } else if (go && G.seen[id]) { input.eat(); const at = Object.values(MAPS).filter(m => [...(m.enc || []), ...(m.fish || [])].some(e => e[0] === id)).map(m => m.name); yield* say(at.length ? `Seen around ${at.slice(0, 3).join(' and ')}.` : 'Nobody is sure where these live wild.'); }
  }
  input.eat(); sfx('back'); dropLayer(layer);
}

/* ---------- shop, shelf ---------- */
function* shop(stock) {
  const bg = addLayer(() => { panel(0, 0, 62, 17); text(G.coin + ' coins', 31, 5, 3, 'c'); });
  yield* say('Wicks, wax and small wonders! What will it be?', { name: 'Pell' });
  for (;;) {
    const m = yield* choose(['Buy', 'Sell', 'Leave'], { x: 104, y: 50 }); if (m < 0 || m === 2) break;
    let cur = 0;
    for (;;) {
      const ids = m === 0 ? stock : Object.keys(ITEMS).filter(i => G.items[i] && ITEMS[i].cost), price = id => m === 0 ? ITEMS[id].cost : ITEMS[id].cost >> 1; if (!ids.length) { yield* say('You have nothing that I can sell on.', { name: 'Pell' }); break; }
      const note = addLayer(() => panel(0, 98, W, 46));
      const i = yield* choose(ids.map(k => ({ t: ITEMS[k].n, r: String(price(k)), off: m === 0 && price(k) > G.coin })), { x: 14, y: 18, w: 146, rows: 5, cur, draw: c => { wrap(ITEMS[ids[c]].d, 142).slice(0, 2).forEach((l, q) => text(l, 9, 106 + q * 11, 3)); text('You have ' + (G.items[ids[c]] || 0), 9, 131, 2); } });
      dropLayer(note); if (i < 0) break; cur = i; const id = ids[i], max = m === 0 ? Math.min(99, G.coin / price(id) | 0) : G.items[id];
      const n = yield* amount(max, price(id)); if (!n) continue; if (m === 0) { G.coin -= n * price(id); G.items[id] = (G.items[id] || 0) + n; } else { G.coin += n * price(id); G.items[id] -= n; if (!G.items[id]) delete G.items[id]; } sfx('item');
    }
  }
  yield* say('Mind the fog!', { name: 'Pell' }); dropLayer(bg);
}
function* amount(max, price) {
  let n = 1; const l = addLayer(() => { panel(40, 50, 80, 40); text('How many?', 80, 56, 2, 'c'); text('<', 52, 68, 3); text(n, 80, 68, 3, 'c'); text('>', 104, 68, 3); text(n * price + ' coins', 80, 79, 2, 'c'); }); let r = null;
  while (r === null) { yield; const p = n; if (input.menu('up') || input.menu('right')) n++; if (input.menu('down') || input.menu('left')) n--; if (input.tap) { if (tapIn(40, 60, 28, 18)) n--; else if (tapIn(92, 60, 28, 18)) n++; else if (tapIn(40, 50, 80, 40)) r = n; else r = 0; input.tap = null; } n = n < 1 ? max : n > max ? 1 : n; if (p !== n) sfx('move'); if (input.hit.a) r = n; if (input.hit.b) r = 0; }
  input.eat(); dropLayer(l); return r;
}
function* shelfMenu() {
  for (;;) {
    const l = yield* say(`The shelf of resting lanterns.\n${G.shelf.length} Glims are dozing here.`, { hold: true }); const k = yield* choose(['Take one down', 'Put one up', 'Leave'], { x: 78, y: 48 }); dropLayer(l); if (k < 0 || k === 2) return;
    if (k === 0) {
      if (!G.shelf.length) { yield* say('The shelf is empty.'); continue; } if (G.party.length >= 5) { yield* say('You already carry five. Put one up first.'); continue; }
      const bg = addLayer(() => { page('Shelf', 'brass'); panel(94, 18, 63, 66, P.lamp); }); const i = yield* choose(G.shelf.map(g => ({ t: nameOf(g), r: String(g.lv) })), { x: 3, y: 18, w: 88, rows: 9, draw: c => { const g = G.shelf[c]; spr(glimSprite(g.id), 97, 23); GLIMS[g.id].kinds.forEach((q, j) => kindTag(q, 108, 90 + j * 12)); } }); dropLayer(bg);
      if (i >= 0) { const g = G.shelf.splice(i, 1)[0]; G.party.push(g); sfx('item'); yield* say(`${nameOf(g)} hops into your hand.`); }
    } else { if (G.party.length < 2) { yield* say('You should keep one light with you.'); continue; } const g = yield* partyScreen({ pick: 'Put which one up?', ok: g => G.party.some(q => q !== g && q.hp > 0) }); if (g) { G.party.splice(G.party.indexOf(g), 1); g.hp = maxHp(g); g.st = null; G.shelf.push(g); sfx('ok'); yield* say(`${nameOf(g)} settles down on the shelf.`); } }
  }
}
function* nameEntry(title, start = '') {
  const K = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', '-', "'"], C = 9; let s = start.slice(0, 10), cur = 0; const n = K.length + 2, pos = i => i < K.length ? [8 + (i % C) * 16, 44 + (i / C | 0) * 13, 16] : i === K.length ? [8, 124, 60] : [92, 124, 60];
  const l = addLayer(() => { page(title); panel(20, 19, 120, 18); text(s + (frame >> 4 & 1 ? '_' : ''), 80, 25, 3, 'c'); panel(3, 40, 154, 82); K.concat(['Rub out', 'Done']).forEach((k, i) => { const [x, y, w] = pos(i); if (i >= K.length) panel(x, y, w, 17, i === cur ? P.lamp + 1 : 0); else if (i === cur) rect(x + 1, y - 1, 13, 12, P.lamp + 1); text(k, x + (i >= K.length ? w / 2 : 7), y + (i >= K.length ? 5 : 1), 3, 'c'); }); });
  let end = false; const press = i => { if (i < K.length) { if (s.length < 10) { s += K[i]; sfx('ok'); } else sfx('no'); } else if (i === K.length) { s = s.slice(0, -1); sfx('back'); } else end = true; };
  while (!end) {
    yield; const p = cur; if (input.menu('right')) cur = (cur + 1) % n; if (input.menu('left')) cur = (cur + n - 1) % n; if (input.menu('down')) cur = cur >= K.length ? cur - K.length : cur + C >= K.length ? (cur % C < 4 ? K.length : K.length + 1) : cur + C; if (input.menu('up')) cur = cur >= K.length ? K.length - 1 - (cur === K.length ? 3 : 0) : cur < C ? n - 1 : cur - C; if (p !== cur) sfx('move');
    if (input.tap) { for (let i = 0; i < n; i++) { const [x, y, w] = pos(i); if (tapIn(x, y - 3, w, i < K.length ? 13 : 20)) { cur = i; press(i); break; } } input.tap = null; } else if (input.hit.a) press(cur); else if (input.hit.b) press(K.length); else if (input.hit.start) end = true;
  }
  input.eat(); sfx('ok'); dropLayer(l); return s.trim();
}
function* optionsMenu() {
  let cur = 0; const modes = ['colour', 'moss', 'ash'], names = { colour: 'Lamplight', moss: 'Pocket moss', ash: 'Pocket ash' };
  for (;;) {
    const bg = addLayer(() => page('Options', 'tide')); const i = yield* choose([{ t: 'Text speed', r: ['Gentle', 'Brisk', 'Instant'][settings.text] }, { t: 'Music', r: settings.music ? 'On' : 'Off' }, { t: 'Sounds', r: settings.sound ? 'On' : 'Off' }, { t: 'Colours', r: names[settings.colour] }, { t: 'Always run', r: settings.run ? 'On' : 'Off' }, 'Back'], { x: 6, y: 24, w: 148, lh: 17, cur }); dropLayer(bg);
    if (i < 0 || i === 5) break; cur = i; if (i === 0) settings.text = (settings.text + 1) % 3; if (i === 1) settings.music ^= 1; if (i === 2) settings.sound ^= 1; if (i === 3) video.mode = settings.colour = modes[(modes.indexOf(settings.colour) + 1) % 3]; if (i === 4) settings.run ^= 1; Sound.levels(); keepSettings();
  }
}
