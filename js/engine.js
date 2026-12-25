'use strict';
/* Glimwick engine: a 160x144 indexed framebuffer, palettes, font, input and UI coroutines.
   Every pixel is palette*4+shade (0 light .. 3 dark), so colour modes, fades and
   lantern-light are all lookups at the moment the frame is shown. */
const W = 160, H = 144, NONE = 65535, DARK = 512;
const fb = new Uint16Array(W * H);

const PALS = {
  ui:    ['fbf0d2', 'e8c68a', '96614e', '2b1a38'],
  grass: ['cfe08a', 'a5ca66', '6a9f55', '2b5247'],
  leaf:  ['a9cf62', '669c49', '34714d', '183d3d'],
  path:  ['f8e4b6', 'e8c78f', 'c0926a', '654648'],
  water: ['e0f7ef', '97d8de', '509fc7', '28528f'],
  stone: ['ebe4dc', 'bdb2b5', '80748b', '372d4a'],
  wood:  ['f1cc94', 'c58e5a', '815342', '35213a'],
  roofr: ['ffb890', 'e66844', 'a53545', '45183a'],
  roofb: ['bcdcf0', '729fd0', '4862a0', '27245a'],
  roofy: ['ffe79f', 'efb646', 'ae6e3a', '45253a'],
  fog:   ['f6f2ff', 'd3cbea', 'a097c9', '625896'],
  lamp:  ['fff7c8', 'ffd65f', 'f18d35', '6b2a40'],
  skin:  ['ffe6c9', 'f4b991', 'b9715e', '2b1a38'],
  tan:   ['e9b98c', 'c08457', '84503f', '2b1a38'],
  deep:  ['b9805d', '8a5441', '5b3337', '2b1a38'],
  red:   ['ffc2a0', 'e2543f', '9d2c43', '2b1a38'],
  blue:  ['bfe0f2', '5a8fd0', '37529a', '2b1a38'],
  green: ['d5e89a', '74a94f', '39714d', '2b1a38'],
  plum:  ['e4bfe0', 'a567ac', '693c80', '2b1a38'],
  ink:   ['a59bc0', '675b86', '43375f', '1f132c'],
  hay:   ['fff0ae', 'edc353', 'b17c3a', '452a3a'],
  brown: ['d9a274', 'a0634a', '693d40', '2b1a38'],
  white: ['ffffff', 'e9e1ee', 'aea3c4', '2b1a38'],
  ember: ['ffd79a', 'f58a49', 'c2413d', '3d1533'],
  tide:  ['d3f4f0', '69bfd3', '3a77ae', '1f2357'],
  moss:  ['dcec9c', '86b954', '43804c', '17363b'],
  gale:  ['f4f8f4', 'b4d6d8', '7597b4', '2f3563'],
  rock:  ['e6dccb', 'b6a08f', '7a6672', '312744'],
  spark: ['fffbd0', 'ffdf55', 'e39a2f', '55293f'],
  shade: ['cdbdec', '8a72c0', '513f8c', '1d1138'],
  brass: ['fff0b4', 'dfae4e', '9b6a37', '3c2233'],
  coral: ['ffd9c7', 'f58f7c', 'bb4c62', '3a1738'],
  pink:  ['ffe4e6', 'f4a5b8', 'bb608e', '3a1a44'],
  hp:    ['fff7c8', 'ffc83d', 'e0672f', '4a1f38'],
};
const P = {}; Object.keys(PALS).forEach((k, i) => P[k] = i * 4);
const hex = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4), 16)];
const RGB = Object.values(PALS).map(p => p.map(hex));
const POCKET = { moss: ['e3ecae', 'a9c06a', '5f7f4c', '22382f'], ash: ['f4f1ea', 'b9b4b0', '6f6a72', '211d28'] };

const video = { mode: 'colour', fade: 0, fadeTo: 0, flash: 0, tint: null, shake: 0, invert: false };
const lut = new Uint32Array(1024);
let lutKey = '';
function buildLut() {
  const key = [video.mode, video.fade, video.flash > 0 ? 1 : 0, video.tint, video.invert].join();
  if (key === lutKey) return; lutKey = key;
  const ink = [31, 19, 44], paper = [255, 249, 226], tint = video.tint;
  const pocket = POCKET[video.mode] && POCKET[video.mode].map(hex);
  for (let i = 0; i < RGB.length * 4; i++) {
    let s = i & 3; if (video.invert) s = 3 - s;
    let c = pocket ? pocket[s] : RGB[i >> 2][s];
    if (tint && !pocket && i >= 4) c = c.map((v, k) => v * (1 - tint[3]) + v * tint[k] / 255 * tint[3]);
    if (video.flash > 0) c = c.map((v, k) => v * .25 + paper[k] * .75);
    const f = Math.abs(video.fade) / 4, to = video.fade < 0 ? paper : pocket ? pocket[3] : ink;
    const out = c.map((v, k) => v * (1 - f) + to[k] * f);
    const night = pocket ? pocket[3] : [34, 22, 62];
    const dk = out.map((v, k) => v * .27 + night[k] * .73);
    lut[i] = 0xff000000 | out[2] << 16 | out[1] << 8 | out[0];
    lut[i + DARK] = 0xff000000 | dk[2] << 16 | dk[1] << 8 | dk[0];
  }
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);

/* ---------- drawing ---------- */
const clear = v => fb.fill(v);
function rect(x, y, w, h, v) {
  x |= 0; y |= 0; const x1 = Math.min(W, x + w | 0), y1 = Math.min(H, y + h | 0);
  for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < x1; i++) fb[j * W + i] = v;
}
const px = (x, y, v) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) fb[y * W + x] = v; };
function lineTo(x0, y0, x1, y1, v, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) | 0;
  for (let i = 0; i <= n; i++) rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, v);
}
function disc(cx, cy, r, v) { for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) if (x * x + y * y <= r * r) px(cx + x, cy + y, v); }
/* o: flip, shade (add to every shade), solid (draw as one value), rows (hide below), scale, dissolve 0..1 */
function spr(s, x, y, o) {
  x = Math.round(x); y = Math.round(y); o = o || 0;
  const k = o.scale || 1, sw = Math.round(s.w * k), sh = Math.round(s.h * (o.sy || 1) * k);
  for (let j = 0; j < sh; j++) {
    const Y = y + j; if (Y < 0 || Y >= H) continue;
    if (o.rows != null && j >= o.rows) break;
    const sj = Math.min(s.h - 1, j * s.h / sh | 0) * s.w;
    for (let i = 0; i < sw; i++) {
      const X = x + i; if (X < 0 || X >= W) continue;
      let si = Math.min(s.w - 1, i / k | 0); if (o.flip) si = s.w - 1 - si;
      let v = s.d[sj + si]; if (v === NONE) continue;
      if (o.dissolve && BAYER[(j & 3) * 4 + (i & 3)] + .5 < o.dissolve) continue;
      if (o.solid != null) v = o.solid; else if (o.shade) v = v & ~3 | Math.max(0, Math.min(3, (v & 3) + o.shade));
      fb[Y * W + X] = v;
    }
  }
}
function darken(cx, cy, r) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, y - cy) - r + BAYER[(y & 3) * 4 + (x & 3)] * 14;
    if (d > 0) fb[y * W + x] |= DARK;
  }
}

/* ---------- font: seven or eight rows per glyph, one base-32 digit per row ---------- */
const FONT = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh',
  I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hppljjh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid',
  R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv',
  a: '00e1fhf', b: 'gguhhhu', c: '00eggge', d: '11fhhhf', e: '00ehvge', f: '68s8888', g: '00fhhf1e', h: 'gguhhhh', i: '40c444e',
  j: '2062222c', k: 'ggikoki', l: 'c44444e', m: '00qllll', n: '00uhhhh', o: '00ehhhe', p: '00uhhugg', q: '00fhhf11', r: '00mpggg',
  s: '00fge1u', t: '88s8886', u: '00hhhhf', v: '00hhha4', w: '00hhlla', x: '00ha4ah', y: '00hhhf1e', z: '00v248v',
  0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
  '.': '00000cc', ',': '00000cc8', '!': '4444404', '?': 'eh12404', "'": 'cc80000', '"': 'aa00000', '-': '000e000', ':': '0cc0cc0',
  '/': '11248gg', '(': '2488842', ')': '8422248', '+': '044v440', '%': 'op248j3', '&': 'cik8lid', '>': '8cefec8', '*': '0ehlhe0',
  '_': '000000v', '=': '00v0v00', '^': '004ev00', '~': '00ve400', '#': 'aavavaa', '<': '26eue62',
};
const GLYPH = {};
for (const k in FONT) {
  const rows = [...FONT[k]].map(c => parseInt(c, 32)); let lo = 5, hi = 0;
  rows.forEach(r => { for (let b = 0; b < 5; b++) if (r >> (4 - b) & 1) { lo = Math.min(lo, b); hi = Math.max(hi, b); } });
  GLYPH[k] = { w: hi - lo + 1, rows: rows.map(r => r << lo) };
}
const tidy = s => String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[—–]/g, '-').replace(/…/g, '...').replace(/é/g, 'e');
const textW = s => { let w = 0; for (const c of tidy(s)) w += c === ' ' ? 3 : (GLYPH[c] || GLYPH['?']).w + 1; return w - 1; };
function text(s, x, y, v = 3, al) {
  s = tidy(s); if (al === 'r') x -= textW(s); else if (al === 'c') x -= textW(s) >> 1;
  for (const c of s) {
    if (c === ' ') { x += 3; continue; }
    const g = GLYPH[c] || GLYPH['?'];
    g.rows.forEach((r, j) => { for (let b = 0; b < g.w; b++) if (r >> (4 - b) & 1) px(x + b, y + j, v); });
    x += g.w + 1;
  }
  return x;
}
function wrap(s, w) {
  const out = [];
  for (const para of tidy(s).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (textW(t) > w && line) { out.push(line); line = word; } else line = t; }
    out.push(line);
  }
  return out;
}
/* paper slip with clipped corners and a lamp-gold inner rule */
function panel(x, y, w, h, fill = 0) {
  rect(x + 2, y, w - 4, h, 3); rect(x, y + 2, w, h - 4, 3); rect(x + 1, y + 1, w - 2, h - 2, 3);
  rect(x + 2, y + 1, w - 4, h - 2, fill); rect(x + 1, y + 2, w - 2, h - 4, fill);
  for (let i = 4; i < w - 4; i++) { px(x + i, y + 2, 1); px(x + i, y + h - 3, 1); }
  for (let j = 4; j < h - 4; j++) { px(x + 2, y + j, 1); px(x + w - 3, y + j, 1); }
  [[3, 3], [w - 4, 3], [3, h - 4], [w - 4, h - 4]].forEach(([a, b]) => px(x + a, y + b, 1));
}

/* ---------- sculptor: shaded, outlined solids that build the creature sprites ---------- */
function sculpt(fn, S = 56) {
  const d = new Uint16Array(S * S).fill(NONE); let pal = P.ui;
  const put = (x, y, v) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < S && y < S) d[y * S + x] = v; };
  function solid(f, x0, y0, x1, y1, t = 0, edge = true) {
    for (let y = Math.max(0, y0 | 0); y <= Math.min(S - 1, y1 + 1); y++) for (let x = Math.max(0, x0 | 0); x <= Math.min(S - 1, x1 + 1); x++) {
      const n = f(x, y); if (!n) continue;
      let s;
      if (edge && !(f(x - 1, y) && f(x + 1, y) && f(x, y - 1) && f(x, y + 1))) s = 3;
      else { const l = .52 - .27 * n[0] - .36 * n[1] + t + BAYER[(y & 3) * 4 + (x & 3)] * .09; s = l > .66 ? 0 : l > .36 ? 1 : 2; }
      put(x, y, pal + s);
    }
  }
  const b = {
    c(name) { pal = P[name]; return b; },
    e(cx, cy, rx, ry, rot = 0, t = 0, edge) {
      const a = rot * Math.PI / 180, C = Math.cos(a), N = Math.sin(a), R = Math.max(rx, ry) + 1;
      solid((x, y) => { const X = x - cx, Y = y - cy, u = (X * C + Y * N) / rx, v = (-X * N + Y * C) / ry; return u * u + v * v <= 1 ? [X / Math.max(rx, ry * .8), Y / Math.max(ry, rx * .6)] : null; }, cx - R, cy - R, cx + R, cy + R, t, edge); return b;
    },
    k(x1, y1, r1, x2, y2, r2, t = 0, edge) {
      const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1, R = Math.max(r1, r2) + 1;
      solid((x, y) => { const q = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L)), r = r1 + (r2 - r1) * q, X = x - x1 - dx * q, Y = y - y1 - dy * q; return X * X + Y * Y <= r * r ? [X / r, Y / r] : null; },
        Math.min(x1, x2) - R, Math.min(y1, y2) - R, Math.max(x1, x2) + R, Math.max(y1, y2) + R, t, edge); return b;
    },
    v(q, r0, r1, t = 0, edge) {
      const pts = [], n = 18; let x0 = 99, y0 = 99, x1 = 0, y1 = 0;
      for (let i = 0; i <= n; i++) { const s = i / n, m = 1 - s, x = m * m * q[0] + 2 * m * s * q[2] + s * s * q[4], y = m * m * q[1] + 2 * m * s * q[3] + s * s * q[5], r = r0 + (r1 - r0) * s; pts.push([x, y, r]); x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); }
      solid((x, y) => { let best = null, bd = 1; for (const p of pts) { const X = (x - p[0]) / p[2], Y = (y - p[1]) / p[2], D = X * X + Y * Y; if (D <= bd) { bd = D; best = [X, Y]; } } return best; }, x0, y0, x1, y1, t, edge); return b;
    },
    p(q, t = 0, edge) {
      let x0 = 99, y0 = 99, x1 = 0, y1 = 0; const n = q.length / 2;
      for (let i = 0; i < n; i++) { x0 = Math.min(x0, q[i * 2]); x1 = Math.max(x1, q[i * 2]); y0 = Math.min(y0, q[i * 2 + 1]); y1 = Math.max(y1, q[i * 2 + 1]); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = (x1 - x0) / 2 || 1, h = (y1 - y0) / 2 || 1;
      solid((x, y) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = q[i * 2 + 1], e = q[j * 2 + 1]; if (a > y !== e > y && x < (q[j * 2] - q[i * 2]) * (y - a) / (e - a) + q[i * 2]) c = !c; } return c ? [(x - cx) / w * .8, (y - cy) / h * .8] : null; }, x0, y0, x1, y1, t, edge); return b;
    },
    l(x0, y0, x1, y1, s = 3, w = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) for (let a = 0; a < w; a++) for (let c = 0; c < w; c++) put(Math.round(x0 + (x1 - x0) * i / n) + a, Math.round(y0 + (y1 - y0) * i / n) + c, pal + s); return b; },
    d(s, ...q) { for (let i = 0; i < q.length; i += 2) put(q[i], q[i + 1], pal + s); return b; },
    r(x, y, w, h, s) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, pal + s); return b; },
    /* little flame, the light every Glim carries */
    f(x, y, s = 5) { const k = pal; pal = P.lamp; b.p([x, y - s * 1.7, x + s * .75, y - s * .4, x + s * .55, y + s * .5, x, y + s * .8, x - s * .6, y + s * .5, x - s * .8, y - s * .3, x - s * .25, y - s * .7], .1); if (s > 3) b.e(x, y, s * .35, s * .45, 0, .5, false); pal = k; return b; },
    eye(x, y, kind = 'dot', s = 1) {
      const k = pal; pal = P.white;
      if (kind === 'dot') { b.r(x, y, 2 + (s > 1), 3 + (s > 1), 3); b.d(0, x, y); }
      if (kind === 'big' || kind === 'mad' || kind === 'calm') {
        const w = 4 + s, h = 5 + s; b.r(x, y, w, h, 3).r(x + 1, y - 1, w - 2, h + 2, 3).r(x + 1, y, w - 2, h, 0).r(x + 1, y + 1, w > 5 ? 3 : 2, h - 2, 3).d(0, x + 1, y + 1);
        if (kind === 'mad') b.l(x - 1, y - 2, x + w, y + 1, 3, 2); if (kind === 'calm') b.r(x, y - 1, w, 3, 3);
      }
      if (kind === 'glow') { pal = P.lamp; b.r(x, y, 3 + s, 2 + s, 3).r(x + 1, y, 1 + s, 1 + s, 0); }
      if (kind === 'shut') b.l(x, y, x + 1, y + 1).l(x + 1, y + 1, x + 3, y + 1).l(x + 3, y + 1, x + 4, y);
      if (kind === 'button') { b.r(x, y, 4, 4, 3).d(0, x + 1, y + 1, x + 2, y + 2); }
      pal = k; return b;
    },
    smile(x, y, w = 4) { const k = pal; pal = P.white; b.d(3, x, y, x + w, y); b.l(x + 1, y + 1, x + w - 1, y + 1); pal = k; return b; },
    blush(x, y) { const k = pal; pal = P.coral; b.r(x, y, 3, 2, 1); pal = k; return b; },
  };
  fn(b);
  return { w: S, h: S, d };
}

/* ---------- input ---------- */
const BTN = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select'];
const input = {
  raw: {}, held: {}, hit: {}, rep: {}, tap: null, _tap: null, _edge: {}, order: [],
  set(b, on) { if (on && !this.raw[b]) { this._edge[b] = true; this.order = [b, ...this.order.filter(k => k !== b)]; } this.raw[b] = on; },
  poll() {
    for (const b of BTN) {
      const on = !!this.raw[b] || !!this._edge[b]; this.hit[b] = on && !this.held[b] || !!this._edge[b];
      this.rep[b] = on ? (this.rep[b] || 0) + 1 : 0; this.held[b] = on; this._edge[b] = false;
    }
    this.tap = this._tap; this._tap = null;
  },
  dir() { return this.order.find(k => k !== 'a' && k !== 'b' && k !== 'start' && k !== 'select' && this.held[k]) || null; },
  menu(b) { const r = this.rep[b]; return this.hit[b] || r > 18 && r % 5 === 0; },
  eat() { for (const b of BTN) this.hit[b] = false; this.tap = null; },
};
const tapIn = (x, y, w, h) => input.tap && input.tap.x >= x && input.tap.y >= y && input.tap.x < x + w && input.tap.y < y + h;

/* ---------- coroutine helpers: the whole game is generators, one step per 1/60 s ---------- */
let frame = 0;
const layers = [];
const addLayer = f => { layers.push(f); return f; };
const dropLayer = f => { const i = layers.indexOf(f); if (i >= 0) layers.splice(i, 1); };
function* wait(n) { while (n-- > 0) yield; }
function* fadeOut(paper) { for (let i = 1; i <= 4; i++) { video.fade = paper ? -i : i; yield* wait(4); } }
function* fadeIn() { const s = Math.sign(video.fade); for (let i = Math.abs(video.fade) - 1; i >= 0; i--) { video.fade = i * s; yield* wait(4); } }
const rnd = n => Math.random() * n | 0;
const pick = a => a[rnd(a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const settings = { text: 1, sound: 1, music: 1, colour: 'colour', run: 0 };
/* speech box; text may hold several pages, split by \f or by length */
function* say(txt, o = {}) {
  const x = 0, w = W, h = 46, y = o.top ? 0 : H - h, lines = [];
  for (const pg of String(txt).split('\f')) { const l = wrap(pg, w - 18); while (l.length % 3) l.push(''); lines.push(...l); }
  let page = 0, n = 0, done = false, t = 0;
  const layer = addLayer(() => {
    panel(x, y, w, h);
    if (o.name) { const nw = textW(o.name) + 10; rect(6, y - 5, nw, 11, 3); rect(7, y - 4, nw - 2, 9, P.lamp + 1); text(o.name, 11, y - 3, 3); }
    let left = n | 0;
    for (let i = 0; i < 3; i++) { const l = lines[page * 3 + i] || ''; text(l.slice(0, left), 9, y + 9 + i * 11, 3); left -= l.length; if (left <= 0) break; }
    if (done && (o.hold ? false : t >> 4 & 1)) text('~', W - 14, y + h - 11, P.lamp + 2);
  });
  const pages = Math.ceil(lines.length / 3);
  for (page = 0; page < pages; page++) {
    n = 0; done = false; const total = lines.slice(page * 3, page * 3 + 3).join('').length;
    while (n < total) {
      yield; n += [.6, 1.2, 99][settings.text] * (input.held.a || input.held.b ? 2.5 : 1);
      if (input.tap) { n = total; input.tap = null; }
      if ((n | 0) % 3 === 0 && n < total) sfx('type');
    }
    done = true; if (o.hold && page === pages - 1) return layer;
    if (o.auto) { for (let i = 0; i < o.auto && !(input.hit.a || input.tap); i++) yield; input.eat(); continue; }
    do { yield; t++; } while (!(input.hit.a || input.hit.b || input.tap)); input.eat(); sfx('ok');
  }
  dropLayer(layer); return null;
}
/* pop-up list. items: strings or {t, r (right text), off}. returns index or -1 */
function* choose(items, o = {}) {
  items = items.map(i => typeof i === 'string' ? { t: i } : i);
  const lh = o.lh || 13, rows = Math.min(o.rows || 8, items.length);
  const w = o.w || Math.max(...items.map(i => textW(i.t) + (i.r ? textW(i.r) + 10 : 0))) + 24, h = rows * lh + 9;
  const x = o.x != null ? o.x : W - w, y = o.y != null ? o.y : H - 46 - h;
  let cur = clamp(o.cur || 0, 0, items.length - 1), top = 0;
  const layer = addLayer(() => {
    panel(x, y, w, h);
    for (let i = 0; i < rows; i++) {
      const it = items[top + i], iy = y + 7 + i * lh; if (!it) break;
      if (top + i === cur) { rect(x + 4, iy - 3, w - 8, lh - 1, P.lamp + 1); text('>', x + 7, iy, 3); }
      text(it.t, x + 14, iy, it.off ? 2 : 3); if (it.r) text(it.r, x + w - 8, iy, it.off ? 2 : 3, 'r');
    }
    if (top > 0) text('^', x + w - 9, y - 1, P.lamp + 2); if (top + rows < items.length) text('~', x + w - 9, y + h - 8, P.lamp + 2);
    if (o.draw) o.draw(cur);
  });
  let res = null;
  while (res === null) {
    yield;
    const p = cur;
    if (input.menu('up')) cur = (cur + items.length - 1) % items.length;
    if (input.menu('down')) cur = (cur + 1) % items.length;
    if (cur < top) top = cur; if (cur >= top + rows) top = cur - rows + 1;
    if (p !== cur) sfx('move');
    if (input.tap) {
      let got = false;
      for (let i = 0; i < rows; i++) if (tapIn(x, y + 4 + i * lh, w, lh)) { cur = top + i; got = true; res = cur; }
      if (!got && !o.noBack) res = -1;
      if (!got && o.noBack) input.tap = null;
    }
    if (input.hit.a) res = cur; else if ((input.hit.b || input.hit.start) && !o.noBack) res = -1;
    if (res !== null && res >= 0 && items[res].off) { sfx('no'); res = null; }
  }
  input.eat(); sfx(res < 0 ? 'back' : 'ok'); if (!o.keep) dropLayer(layer); else o.keep.layer = layer;
  return res;
}
function* ask(q, opts = ['Yes', 'No'], o = {}) { const l = yield* say(q, { hold: true, ...o }); const r = yield* choose(opts, { noBack: o.noBack }); dropLayer(l); return r; }
let sfx = () => {};
