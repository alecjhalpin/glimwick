'use strict';
/* World art: ground textures with wobbling edges, trees and buildings, and the people. */
const hash = (x, y, s = 0) => { let h = x * 374761393 + y * 668265263 + s * 982451653 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const T = 16;

/* ---------- props ---------- */
const PROP = {
  T: sculpt(b => b.c('wood').k(16, 26, 2.6, 16, 30, 3).c('leaf').e(16, 17, 12, 11).e(10, 15, 7, 7, 0, .04, false).e(20, 11, 8, 7, 0, .08, false).d(0, 12, 9, 13, 8, 19, 7, 20, 7, 9, 13, 24, 12).d(3, 14, 18, 15, 19, 21, 17, 22, 18, 10, 21, 18, 23, 19, 23), 32),
  P: sculpt(b => b.c('wood').k(16, 27, 2, 16, 30, 2.4).c('leaf').p([16, 12, 27, 28, 5, 28], -.12).p([16, 6, 25, 20, 7, 20], -.02).p([16, 0, 22, 12, 10, 12], .08), 32),
  Y: sculpt(b => b.c('ink').v([16, 30, 14, 20, 17, 8], 3, 1.6).v([15, 20, 8, 18, 6, 9], 1.8, 1).v([16, 16, 24, 14, 26, 6], 1.8, 1).v([17, 9, 19, 5, 15, 2], 1.3, .9).c('leaf').e(8, 22, 2, 3).e(23, 19, 2, 3.4), 32),
  O: sculpt(b => b.c('rock').e(16, 23, 8, 7).l(17, 20, 20, 23).l(12, 25, 14, 27), 32),
  L: sculpt(b => b.c('ink').k(16, 14, 1.2, 16, 30, 1.6).e(16, 30, 4, 1.8).c('brass').p([12, 3, 20, 3, 21, 13, 11, 13], .05).p([11, 3, 16, -1, 21, 3], .1).c('lamp').r(13, 5, 6, 7, 1).r(14, 6, 4, 5, 0), 32),
  l: sculpt(b => b.c('ink').k(16, 14, 1.2, 16, 30, 1.6).e(16, 30, 4, 1.8).c('brass').p([12, 3, 20, 3, 21, 13, 11, 13], .05).p([11, 3, 16, -1, 21, 3], .1).c('fog').r(13, 5, 6, 7, 2), 32),
  sign: sculpt(b => b.c('wood').k(16, 22, 1.4, 16, 30, 1.6).p([7, 14, 25, 14, 25, 23, 7, 23], .08).l(10, 17, 21, 17, 2).l(10, 20, 18, 20, 2), 32),
  item: sculpt(b => b.c('brass').p([11, 19, 21, 19, 23, 29, 9, 29], .05).v([12, 19, 16, 11, 20, 19], 1, 1).c('lamp').r(13, 21, 6, 6, 1).r(14, 22, 4, 4, 0), 32),
  X: sculpt(b => b.c('tide').p([9, 29, 7, 20, 11, 15, 14, 21, 13, 29], .1).p([13, 29, 13, 14, 17, 7, 21, 14, 20, 29], .1).p([19, 29, 21, 19, 25, 17, 25, 29], .05), 32),
  stump: sculpt(b => b.c('wood').k(16, 24, 6, 16, 27, 7).e(16, 21, 6, 3, 0, .2).e(16, 21, 3, 1.4, 0, 0, false), 32),
  brazier: sculpt(b => b.c('stone').p([10, 20, 22, 20, 20, 30, 12, 30]).c('brass').e(16, 19, 8, 3).c('ink').e(16, 18, 5, 1.6, 0, 0, false), 32),
};

/* ---------- tile codes ---------- */
const SOLID = new Set('TPYOLX~#+F'.split(''));
const SOLID_IN = new Set('#btkhdpwnqgzv'.split(''));
const isReed = c => c === '"' || c === 'M';

function groundOf(c, map) {
  if (map.inside) return 'floor';
  if (c === '_') return map.cave ? 'cavepath' : 'path';
  if (c === ':') return 'sand';
  if (c === '~') return 'water';
  if (c === 'M') return 'bog';
  if (c === '=') return 'water';
  if (map.cave) return 'cave';
  return 'grass';
}
function groundPx(m, x, y, map) {
  const h = hash(x, y, 1), tx = x >> 4, ty = y >> 4, k = hash(tx, ty, 3), lx = x & 15, ly = y & 15;
  switch (m) {
    case 'grass': {
      const a = (k * 97 | 0) % 9 + 2, c = (k * 61 | 0) % 10 + 2;
      if ((lx === a || lx === a + 2) && ly === c || lx === a + 1 && ly === c + 1) return P.grass + 2;
      if ((lx + 7 & 15) === a && (ly + 9 & 15) === c) return P.grass;
      return P.grass + 1;
    }
    case 'path': return P.path + (h > .985 ? 2 : h > .9 ? 1 : 0);
    case 'sand': return P.hay + (h > .97 ? 1 : 0);
    case 'cave': return P.rock + (h > .975 ? 1 : h < .02 ? 3 : 2);
    case 'cavepath': return P.rock + (h > .96 ? 2 : 1);
    case 'bog': return (x + (y >> 2) * 5) % 13 < 5 && y % 4 === 0 ? P.moss + 1 : P.moss + 2;
    case 'floor': {
      const f = map.floor || 'wood';
      if (f === 'stone') return P.stone + (lx === 0 || ly === 0 ? 2 : (tx + ty & 1) ? 1 : 0);
      return P.wood + (ly % 8 === 7 ? 2 : lx === ((y >> 3) & 1 ? 4 : 12) ? 2 : (y >> 3) % 2 ? 1 : 0);
    }
  }
}
function paintMap(map, flags) {
  const w = map.w, h = map.h, pw = w * T, ph = h * T;
  const base = new Uint16Array(pw * ph), over = new Uint16Array(pw * ph).fill(NONE);
  const at = (x, y) => map.tiles[clamp(y, 0, h - 1)][clamp(x, 0, w - 1)];
  const put = (x, y, v, o) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < pw && y < ph) (o ? over : base)[y * pw + x] = v; };
  const R = (x, y, ww, hh, v, o) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) put(x + i, y + j, v, o); };
  const stamp = (s, x, y, line = 1e9) => { for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const v = s.d[j * s.w + i]; if (v !== NONE) { put(x + i, y + j, v); if (y + j < line) put(x + i, y + j, v, true); } } };
  /* ground, looked up through a wobble so borders meander */
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    let sx = x, sy = y;
    if (!map.inside) { sx += Math.round(Math.sin(y * .39 + Math.sin(x * .11) * 2) * 1.6); sy += Math.round(Math.sin(x * .33 + Math.sin(y * .13) * 2) * 1.6); }
    const m = groundOf(at(sx >> 4, sy >> 4), map);
    if (m === 'water') { base[y * pw + x] = P.water + 1; continue; }
    base[y * pw + x] = groundPx(m, x, y, map);
  }
  const isW = v => v >= P.water && v < P.water + 4;
  if (!map.inside) for (let y = ph - 1; y > 3; y--) for (let x = 0; x < pw; x++) { /* banks and soft path rims */
    const i = y * pw + x, v = base[i], u = base[i - pw];
    if (isW(v) && !isW(u) && u !== P.stone + 3) { base[i] = P.stone + 3; if (y + 1 < ph && isW(base[i + pw])) base[i + pw] = P.water; }
    const pathish = v >> 2 === P.path >> 2, up = u >> 2 === P.grass >> 2;
    if (pathish && up) base[i] = P.path + 2;
  }
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const c = map.tiles[ty][tx], x = tx * T, y = ty * T, k = hash(tx, ty, 5);
    if (map.inside) { furnish(c, tx, ty); continue; }
    if (c === ',') for (let i = 0; i < 3; i++) { const fx = x + 2 + (hash(tx, ty, i + 9) * 11 | 0), fy = y + 2 + (hash(tx, ty, i + 19) * 11 | 0), pl = [P.pink, P.white, P.spark][(k * 3 + i | 0) % 3]; put(fx, fy - 1, pl); put(fx - 1, fy, pl + 1); put(fx + 1, fy, pl + 1); put(fx, fy + 1, pl + 1); put(fx, fy, P.lamp + 2); put(fx, fy + 2, P.leaf + 2); }
    if (c === '"') for (let i = 0; i < 6; i++) { const rx = x + 1 + (i % 3) * 5 + (i > 2 ? 2 : 0), ry = y + (i > 2 ? 15 : 8), s = i > 2 ? 0 : 1; for (let j = 0; j < 7; j++) { put(rx, ry - j, P.leaf + (j > 4 ? s : 2)); put(rx + 2, ry - j + 1, P.leaf + (j > 4 ? 0 : s + 1)); if (j < 4) put(rx + 1, ry - j, P.leaf + 3); } if ((i + tx) % 3 === 0) { put(rx, ry - 7, P.hay + 1); put(rx, ry - 8, P.hay + 1); } }
    if (c === '=') { const vert = at(tx, ty - 1) === '=' || at(tx, ty + 1) === '='; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const g = vert ? j : i, e = vert ? i : j; put(x + i, y + j, P.wood + (e === 0 || e === 15 ? 3 : g % 5 === 4 ? 2 : g % 5 === 0 ? 0 : 1)); } }
    if (c === '^') { for (let i = 0; i < 16; i++) { const e = i + tx * 3 & 7; R(x + i, y + 7, 1, 2, P.grass); R(x + i, y + 9, 1, 4 + (e > 5), P.path + 2); put(x + i, y + 13 + (e > 5), P.path + 3); } }
    if (c === '+') { R(x, y + 6, 16, 2, P.wood + 1); R(x, y + 8, 16, 1, P.wood + 3); R(x, y + 11, 16, 2, P.wood + 1); R(x, y + 13, 16, 1, P.wood + 3); R(x + 6, y + 2, 4, 13, P.wood + 3); R(x + 7, y + 3, 2, 11, P.wood); }
    if (c === '#') {
      const below = ty + 1 < h && at(tx, ty + 1) !== '#', g = map.cave ? P.stone : P.rock;
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const n = hash(x + i >> 1, y + j >> 1, 7), crack = Math.sin((x + i) * .7 + Math.sin((y + j) * .4) * 1.4);
        let s = below ? (j < 2 ? 0 : j > 13 ? 3 : crack > .72 ? 3 : crack > -.1 ? 1 : 2) : map.cave ? (n > .95 ? 2 : 3) : n > .97 ? 2 : n < .03 ? 0 : 1;
        if (!below) { if (at(tx - 1, ty) !== '#' && i < 2 || at(tx + 1, ty) !== '#' && i > 13) s = map.cave ? 2 : 3; if (at(tx, ty - 1) !== '#' && j < 2) s = map.cave ? 1 : j ? 0 : 3; }
        put(x + i, y + j, g + s);
      }
    }
    if ('TPYOX'.includes(c)) stamp(PROP[c], x - 8 + (c === 'T' ? Math.round(k * 2 - 1) : 0), y - 16, y);
    if (c === 'L') stamp(PROP[flags.dawn || map.lit !== false ? 'L' : 'l'], x - 8, y - 16, y);
  }
  function furnish(c, tx, ty) {
    const x = tx * T, y = ty * T, wp = P[map.wall || 'roofy'];
    if (c === '#') {
      const below = ty + 1 < h && at(tx, ty + 1) !== '#';
      if (!below) return R(x, y, 16, 16, P.ink + 3);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) put(x + i, y + j, j < 2 ? wp + 3 : j > 12 ? P.wood + (j === 13 ? 3 : 2) : wp + ((x + i >> 2) + (j >> 2) & 3 ? 0 : 1));
      if (tx % 4 === 2) { R(x + 4, y + 3, 8, 9, P.wood + 3); R(x + 5, y + 4, 6, 7, P.lamp + 1); R(x + 5, y + 4, 3, 3, P.lamp); R(x + 7, y + 4, 1, 7, P.wood + 3); }
    }
    if (c === 'b') { R(x, y - 6, 16, 21, P.wood + 3); for (let s = 0; s < 3; s++) { R(x + 1, y - 5 + s * 6, 14, 5, P.brown + 3); for (let i = 0; i < 6; i++) { const q = hash(tx * 7 + i, ty + s, 2); R(x + 2 + i * 2, y - 5 + s * 6 + (q > .5 ? 1 : 0), 2, 5 - (q > .5 ? 1 : 0), [P.red, P.blue, P.green, P.hay, P.plum][q * 5 | 0] + 1); } } }
    if (c === 't') { R(x, y + 1, 16, 9, P.wood + 3); R(x + (at(tx - 1, ty) === 't' ? 0 : 1), y + 2, 15, 7, P.wood); R(x, y + 10, 16, 3, P.wood + 2); R(x + 2, y + 13, 2, 3, P.wood + 3); R(x + 12, y + 13, 2, 3, P.wood + 3); if (tx % 2) { R(x + 5, y + 2, 5, 4, P.tide + 3); R(x + 6, y + 3, 3, 2, P.tide); } }
    if (c === 'k') { R(x, y, 16, 15, P.brass + 3); R(x, y + 1, 16, 6, P.brass); R(x, y + 7, 16, 7, P.brass + 2); R(x, y + 9, 16, 1, P.brass + 1); }
    if (c === 'h') { R(x - 1, y - 12, 18, 27, P.stone + 3); R(x, y - 11, 16, 12, P.stone + 1); R(x, y - 6, 16, 1, P.stone + 2); R(x + 7, y - 11, 1, 5, P.stone + 2); R(x + 2, y + 1, 12, 13, P.ink + 3); R(x - 1, y - 1, 18, 3, P.brass + 1); put(x, y, P.brass); }
    if (c === 'd') { const top = at(tx, ty - 1) !== 'd'; if (top) { R(x + 1, y, 14, 16, P.wood + 3); R(x + 2, y + 2, 12, 8, P.white); R(x + 2, y + 9, 12, 1, P.white + 2); R(x + 2, y + 10, 12, 6, P.tide + 1); } else { R(x + 1, y, 14, 15, P.wood + 3); R(x + 2, y, 12, 12, P.tide + 1); for (let i = 0; i < 4; i++) R(x + 2 + i * 3, y + 2 + i % 2 * 4, 2, 2, P.tide); R(x + 2, y + 12, 12, 2, P.wood + 1); } }
    if (c === 'p') { stamp(sculpt(b => b.c('roofr').p([4, 11, 12, 11, 11, 15, 5, 15]).c('leaf').e(5, 6, 3, 4, -30).e(11, 6, 3, 4, 30).e(8, 4, 3, 4), 16), x, y - 1); }
    if (c === 'r') { R(x, y, 16, 16, P.roofr + 2); const e = (dx, dy) => at(tx + dx, ty + dy) !== 'r'; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { if ((i + j & 7) === 0 || (i - j & 7) === 0) put(x + i, y + j, P.roofr + 1); if (e(-1, 0) && i < 2 || e(1, 0) && i > 13 || e(0, -1) && j < 2 || e(0, 1) && j > 13) put(x + i, y + j, P.hay + 1); } }
    if (c === 'e') { R(x + 1, y + 6, 14, 10, P.roofb + 3); R(x + 2, y + 7, 12, 8, P.roofb + 1); for (let i = 0; i < 6; i++) put(x + 5 + i, y + 9 + (i < 3 ? i : 5 - i), P.roofb); }
    if (c === 'w') { R(x + 1, y - 2, 14, 17, P.wood + 3); R(x + 2, y - 1, 12, 4, P.wood); R(x + 2, y + 3, 12, 11, P.wood + 1); R(x + 2, y + 5, 12, 1, P.stone + 2); R(x + 2, y + 11, 12, 1, P.stone + 2); }
    if (c === 'n') { R(x, y - 8, 16, 23, P.wood + 3); for (let s = 0; s < 2; s++) { R(x + 1, y - 7 + s * 11, 14, 10, P.wood + 2); for (let i = 0; i < 2; i++) { R(x + 2 + i * 7, y - 4 + s * 11, 5, 6, P.brass + 1); R(x + 3 + i * 7, y - 3 + s * 11, 3, 4, P.lamp); } R(x, y + 3 + s * 11, 16, 1, P.wood); } }
    if (c === 'q') { stamp(PROP.brazier, x - 8, y - 16); }
    if (c === 'z') { R(x, y, 16, 16, P.ink + 3); R(x + 2, y, 12, 16, P.stone + 1); R(x + 2, y + 5, 12, 1, P.stone + 3); R(x + 2, y + 11, 12, 1, P.stone + 3); R(x + 7, y, 1, 5, P.stone + 3); R(x + 10, y + 6, 1, 5, P.stone + 3); }
    if (c === 'g') { R(x, y, 16, 16, P.stone + 3); R(x + 1, y + 1, 14, 9, P.tide + 1); R(x + 2, y + 2, 5, 3, P.tide); R(x + 1, y + 11, 14, 4, P.brass + 1); }
    if (c === 'v') R(x, y, 16, 16, P.ink + 3);
    if (c === 'u') { for (let j = 0; j < 16; j++) R(x, y + j, 16, 1, P.stone + (j % 4 === 3 ? 3 : j % 4 === 0 ? 0 : 1)); }
  }
  /* buildings go on last so their eaves sit over the grass */
  for (const b of map.buildings || []) {
    const x = b.x * T, y = b.y * T, bw = b.w * T, bh = b.h * T, roof = P[b.roof || 'roofr'];
    if (b.style === 'beacon') { beacon(b, x, y, bw, bh); continue; }
    const wy = y + bh - 22, wall = P[b.wall || 'white'];
    R(x + 2, y + bh - 2, bw - 2, 3, P.grass + 3); R(x + 1, wy, bw - 2, 21, P.ink + 3); R(x + 2, wy, bw - 4, 20, wall + 1); R(x + 2, wy + 17, bw - 4, 3, P.stone + 2);
    for (let i = 0; i < b.w; i++) R(x + 2 + i * T, wy, 2, 20, P.wood + 2);
    const top = y - 9;
    for (let j = 0; j < wy - top + 4; j++) for (let i = -1; i < bw + 1; i++) {
      const edge = j === 0 || i < 0 || i >= bw || j >= wy - top + 3, row = j / 5 | 0, inset = j < 4 ? 4 - j : 0;
      if (i < inset - 1 || i >= bw + 1 - inset) continue;
      const s = edge || i === inset - 1 || i === bw - inset ? 3 : j < 2 ? 0 : j % 5 === 4 ? 2 : (i + (row & 1) * 4) % 8 === 0 ? 2 : j > wy - top - 4 ? 2 : 1;
      put(x + i, top + j, roof + s); if (top + j < y) put(x + i, top + j, roof + s, true);
    }
    const cx = x + bw - 15; R(cx, top - 5, 8, 11, P.stone + 3); R(cx + 1, top - 4, 6, 9, P.stone + 1); R(cx, top - 5, 8, 2, P.stone + 2); R(cx, top - 5, 8, 11, NONE, true);
    const dx = b.door * T, wx = [];
    for (let i = 0; i < b.w; i++) if (i !== b.door - b.x) wx.push(x + i * T + 4);
    for (const q of wx) { R(q, wy + 5, 9, 9, P.wood + 3); R(q + 1, wy + 6, 7, 7, P.lamp + 1); R(q + 1, wy + 6, 3, 3, P.lamp); R(q + 4, wy + 6, 1, 7, P.wood + 3); R(q + 1, wy + 9, 7, 1, P.wood + 3); }
    R(dx + 2, wy + 3, 12, 18, P.ink + 3); R(dx + 3, wy + 4, 10, 17, P.wood + 2); R(dx + 4, wy + 5, 3, 15, P.wood + 1); R(dx + 9, wy + 5, 3, 15, P.wood + 1); put(dx + 11, wy + 13, P.lamp);
    if (b.style === 'hearth') { /* a hanging lantern board */
      const sx = dx - 3, sy = wy - 12; R(sx, sy, 22, 12, P.brass + 3); R(sx + 1, sy + 1, 20, 10, P.brass + 1); R(sx + 1, sy + 1, 20, 1, P.brass);
      [[10, 2], [9, 3], [10, 3], [11, 3], [9, 4], [10, 4], [11, 4], [12, 4], [8, 5], [9, 5], [10, 5], [11, 5], [12, 5], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6], [9, 7], [10, 7], [11, 7]].forEach(([i, j]) => put(sx + i, sy + j + 1, P.red + (j > 4 && i > 8 && i < 12 ? 0 : 1)));
    }
  }
  function beacon(b, x, y, bw, bh) {
    const lit = b.flag && flags[b.flag], cx = x + bw / 2, bot = y + bh, stripe = P[b.roof || 'roofr'];
    for (let yy = y - 6; yy < bot; yy++) {
      const q = (yy - y + 6) / (bh + 6), half = 13 + q * 10, band = ((yy - y + 200) / 14 | 0) % 2;
      for (let i = -half | 0; i <= half; i++) { const e = i <= -half + 1 || i >= half - 1; put(cx + i, yy, (band ? stripe : P.white) + (e ? 3 : i < -half * .35 ? 0 : i < half * .4 ? 1 : 2)); }
    }
    R(cx - 19, y - 9, 38, 5, P.ink + 3); R(cx - 18, y - 8, 36, 2, P.brass + 1);
    R(cx - 11, y - 26, 22, 18, P.ink + 3); R(cx - 9, y - 25, 18, 16, lit ? P.lamp + 1 : P.fog + 2); R(cx - 6, y - 23, 8, 9, lit ? P.lamp : P.fog + 1); R(cx - 1, y - 25, 1, 16, P.ink + 3);
    for (let j = 0; j < 10; j++) R(cx - 3 - j * 1.1, y - 36 + j, 6 + j * 2.2, 1, stripe + (j === 0 || j === 9 ? 3 : 1)); R(cx - 1, y - 40, 2, 5, P.brass + 2);
    for (let j = -40; j < 0; j++) for (let i = -20; i < 20; i++) { const X = cx + i, Y = y + j; if (Y < 0) continue; const v = base[Y * pw + X]; if (j < -26 && Math.abs(i) <= 4 + (j + 36) * 1.1 || j >= -26 && j < -8 && Math.abs(i) < 11 || j >= -9) put(X, Y, v, true); }
    R(cx - 7, bot - 19, 14, 19, P.ink + 3); R(cx - 5, bot - 17, 10, 17, P.wood + 2); R(cx - 4, bot - 16, 3, 15, P.wood + 1); R(cx + 1, bot - 16, 3, 15, P.wood + 1);
    R(cx - 3, y + 16, 6, 8, P.ink + 3); R(cx - 2, y + 17, 4, 6, P.lamp + 1);
  }
  return { w: pw, h: ph, base, over };
}

/* ---------- people: 16x24, three facings, two steps ---------- */
const mir = r => r.map(s => s + [...s].reverse().join(''));
const BODY = {
  down: mir(['.....kkk', '....khhh', '...khhhh', '...khhhh', '...khHhH', '...kHsss', '...ksess', '...ksess', '....ksss', '....klll', '...kcclc', '..kcccCc', '..kscccc', '..kkcccc', '...kCCCC']),
  up: mir(['.....kkk', '....khhh', '...khhhh', '...khhhh', '...khhhh', '...khhhh', '...kHhhh', '...kHHhh', '....kHHH', '....klll', '...kcccc', '..kccccC', '..kscccC', '..kkcccc', '...kCCCC']),
  side: ['.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...kHHhhhhhhk...', '...kssHhhhhHk...', '...ksesshhHHk...', '...ksesssHHk....', '....ksssskk.....', '....kllllkk.....', '....kccclllk....', '....kcccCckk....', '....kcssCck.....', '....kcccCck.....', '....kCCCCCk.....'],
};
const LEGS = {
  front: [['...kttkkkkttk...', '...kbbk..kbbk...', '....kk....kk....'], ['...kttkkkkttk...', '...kbbk...kk....', '....kk..........']],
  side: [['.....kttttk.....', '....kbbbbk......', '.....kkkk.......'], ['....kttkttkk....', '...kbbk.kbbk....', '....kk...kk.....']],
};
const PEOPLE = {
  hero: { hair: 'brown', coat: 'plum', scarf: 'spark', hat: 'cap', hatPal: 'plum' },
  gran: { hair: 'white', coat: 'red', scarf: 'hay', hat: 'bun' }, fenn: { hair: 'white', coat: 'green', scarf: 'brass', hat: 'wide', hatPal: 'brown', beard: 1 },
  perrin: { hair: 'ember', coat: 'blue', scarf: 'white', hat: 'spikes', skin: 'tan' }, boy: { hair: 'hay', coat: 'red', scarf: 'white' }, girl: { hair: 'ink', coat: 'pink', scarf: 'white', hat: 'long', skin: 'deep' },
  man: { hair: 'ink', coat: 'green', scarf: 'hay', skin: 'deep' }, woman: { hair: 'ember', coat: 'tide', scarf: 'white', hat: 'long' }, elder: { hair: 'white', coat: 'brown', scarf: 'hay', beard: 1, skin: 'tan' },
  sailor: { hair: 'ink', coat: 'white', scarf: 'blue', hat: 'cap', hatPal: 'white', skin: 'tan' }, miner: { hair: 'brown', coat: 'hay', scarf: 'red', hat: 'cap', hatPal: 'spark', beard: 1 }, moor: { hair: 'red', coat: 'brown', scarf: 'green', hat: 'wide', hatPal: 'hay' },
  witch: { hair: 'white', coat: 'shade', scarf: 'moss', hat: 'wide', hatPal: 'ink' }, host: { hair: 'brown', coat: 'white', scarf: 'ember', hat: 'bun', skin: 'deep' }, shop: { hair: 'hay', coat: 'brass', scarf: 'red', skin: 'tan' }, carter: { hair: 'brown', coat: 'brown', scarf: 'hay', hat: 'wide', hatPal: 'green', beard: 1 },
  snuffer: { hair: 'ink', coat: 'ink', scarf: 'fog', hat: 'cone', hatPal: 'ink' }, cinch: { hair: 'white', coat: 'shade', scarf: 'red', hat: 'cone', hatPal: 'shade', skin: 'tan' }, vesper: { hair: 'white', coat: 'ink', scarf: 'plum', hat: 'cone', hatPal: 'plum', skin: 'skin', long: 1 },
  marlo: { hair: 'tide', coat: 'blue', scarf: 'white', hat: 'cap', hatPal: 'blue', beard: 1, skin: 'tan' }, ottoline: { hair: 'red', coat: 'brass', scarf: 'brown', hat: 'bun', skin: 'deep' }, wren: { hair: 'gale', coat: 'gale', scarf: 'red', hat: 'long' }, nettie: { hair: 'white', coat: 'moss', scarf: 'shade', hat: 'wide', hatPal: 'shade', skin: 'tan' },
};
const personSprite = (() => {
  const memo = {};
  return (who, face, step) => {
    const look = PEOPLE[who] || PEOPLE.man, key = [who, face, step, look.coat].join(); if (memo[key]) return memo[key];
    const w = 16, h = 24, d = new Uint16Array(w * h).fill(NONE), pal = n => P[n];
    const skin = pal(look.skin || 'skin'), hair = pal(look.hair), coat = pal(look.coat), scarf = pal(look.scarf);
    const map = { k: P.ui + 3, h: hair + 1, H: hair + 2, s: skin, S: skin + 1, e: P.ui + 3, c: coat + 1, C: coat + 2, l: scarf + 1, t: P.ink + 2, b: P.brown + 2 };
    const f = face === 'left' || face === 'right' ? 'side' : face, bob = step ? 1 : 0;
    const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = v; };
    const rows = (r, y, flip) => r.forEach((s, j) => [...s].forEach((c, i) => { if (c !== '.') put(flip ? 15 - i : i, y + j, map[c]); }));
    rows(LEGS[f === 'side' ? 'side' : 'front'][step ? 1 : 0], 20, step === 2 && f !== 'side'); rows(BODY[f], 5 + bob, false);
    const y0 = 5 + bob, hp = pal(look.hatPal || look.hair), R = (x, y, ww, hh, v) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) put(x + i, y0 + y + j, v); };
    if (look.beard && f !== 'up') { if (f === 'down') { R(5, 7, 6, 3, hair + 0); R(5, 9, 6, 1, hair + 1); R(4, 8, 1, 2, P.ui + 3); R(11, 8, 1, 2, P.ui + 3); R(7, 7, 2, 1, skin + 1); } else { R(4, 7, 4, 3, hair); R(4, 9, 4, 1, hair + 1); } }
    if (look.hat === 'long') { if (f !== 'side') { R(3, 7, 1, 5, P.ui + 3); R(12, 7, 1, 5, P.ui + 3); if (f === 'down') { R(4, 7, 1, 4, hair + 1); R(11, 7, 1, 4, hair + 1); } else R(4, 7, 8, 5, hair + 1), R(4, 11, 8, 1, hair + 2); } else { R(9, 7, 3, 5, hair + 1); R(12, 6, 1, 6, P.ui + 3); R(9, 12, 3, 1, P.ui + 3); } }
    if (look.hat === 'bun') { const bx = f === 'side' ? 8 : 6; R(bx, -3, 4, 1, P.ui + 3); R(bx - 1, -2, 6, 3, P.ui + 3); R(bx, -2, 4, 3, hair + 1); R(bx, -2, 2, 1, hair); }
    if (look.hat === 'cap') { R(3, 0, 10, 1, P.ui + 3); R(2, 1, 12, 3, P.ui + 3); R(3, 1, 10, 3, hp + 1); R(4, 1, 5, 1, hp); if (f === 'down') { R(3, 4, 10, 1, P.ui + 3); R(4, 3, 8, 1, hp + 2); } else if (f === 'side') { R(1, 3, 6, 2, P.ui + 3); R(2, 3, 5, 1, hp + 2); } }
    if (look.hat === 'wide') { R(4, -2, 8, 1, P.ui + 3); R(3, -1, 10, 4, P.ui + 3); R(4, -1, 8, 4, hp + 1); R(5, -1, 3, 2, hp); R(4, 2, 8, 1, scarf + 1); R(0, 3, 16, 2, P.ui + 3); R(1, 3, 14, 1, hp + 1); }
    if (look.hat === 'spikes') { [[4, -1], [7, -2], [10, -1], [12, 1]].forEach(([x, y]) => { R(x - 1, y, 3, 2, P.ui + 3); R(x, y + 1, 1, 3, hair + 1); R(x, y, 1, 1, hair); }); }
    if (look.hat === 'cone') { for (let j = 0; j < 8; j++) { const r = 1 + j * .72 | 0; R(8 - r - 1, j - 5, r * 2 + 2, 1, P.ui + 3); R(8 - r, j - 5, r * 2, 1, hp + (j === 6 ? 2 : 1)); put(8 - r, y0 + j - 5, hp); } R(2, 3, 12, 1, P.ui + 3); }
    if (face === 'right') { const m = new Uint16Array(d); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = m[y * w + 15 - x]; }
    return memo[key] = { w, h, d };
  };
})();
