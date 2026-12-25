'use strict';
/* Chip sound: two pulse voices, a triangle bass and noise. All tunes are written here as
   chords plus a lead line; bass and arpeggio follow the chords. One token is an eighth note:
   note name + octave, "-" holds, "." rests. */
const Sound = (() => {
  let ac = null, master, mus, fxBus, waves = {}, noiseBuf, song = null, step = 0, next = 0, want = null, duck = 1;
  const N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const midi = t => 12 * (+t.slice(-1) + 1) + N[t[0]] + (t[1] === '#' ? 1 : t[1] === 'b' && t.length > 2 ? -1 : 0);
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const chord = c => { const m = /^([A-G])(b|#)?(m)?(7|s)?$/.exec(c), r = N[m[1].toLowerCase()] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0); return [r, r + (m[4] === 's' ? 5 : m[3] ? 3 : 4), r + 7, m[4] === '7' ? r + 10 : r + 12]; };
  const SONGS = {
    title: { bpm: 96, bar: 6, bass: 'x.....', arp: '.0.1.2', vol: .9, chords: 'Dm Bb F C Dm Gm A A Dm Bb F C Gm A Dm Dm',
      lead: 'a4 - d5 - f5 -  d5 - - - bb4 -  c5 - a4 - f4 -  g4 - - - . .  f4 - a4 - d5 -  bb4 - g4 - d5 -  c#5 - - - e5 -  a4 - - - . .  d5 - e5 - f5 -  g5 - f5 - d5 -  c5 - a4 - c5 -  e5 - - - c5 -  d5 - bb4 - g4 -  a4 - c#5 - e5 -  d5 - - - - -  - - . . . .' },
    village: { bpm: 104, bar: 6, bass: 'x...x.', arp: '..1.2.', chords: 'G C G D Em C D D G C G Em C D G G',
      lead: 'b4 - - d5 - g4  e4 - g4 c5 - -  b4 - a4 g4 - b4  a4 - - - . .  g4 - b4 e5 - d5  c5 - e5 g5 - -  f#5 - e5 d5 - c5  a4 - - - . .  d5 - - b4 - g4  c5 - b4 a4 - g4  d5 - g5 f#5 - d5  e5 - - b4 - -  c5 - e5 g5 - e5  d5 - c5 b4 - a4  g4 - - - - -  . . . . . .' },
    road: { bpm: 132, bar: 8, bass: 'x..xx.x.', arp: '0.1.2.1.', drum: 'k.h.s.hh', chords: 'D C G D D C Bm A D C G D Em C A D',
      lead: 'd5 . d5 e5 f#5 - a5 -  g5 - e5 - c5 - . .  b4 . d5 g5 - f#5 d5 -  a4 - - - . . a4 b4  d5 . d5 e5 f#5 - d5 -  e5 - g5 - e5 - c5 -  d5 - b4 - f#5 - e5 d5  c#5 - e5 - a4 - . .  a5 - f#5 - d5 - e5 f#5  g5 - e5 - c5 - d5 e5  d5 - b4 - g4 - b4 d5  f#5 - - e5 d5 - . .  g5 - e5 b4 e5 - g5 -  e5 - c5 g4 c5 - e5 -  a5 - g5 e5 c#5 - e5 -  d5 - - - . . . .' },
    cave: { bpm: 84, bar: 8, bass: 'x.......', arp: '..0...2.', vol: .8, chords: 'Em Em C C Am Am B7 B7',
      lead: 'e4 - - - . . b4 -  - - a4 - g4 - - -  c5 - - - . . . .  . . b4 - g4 - - -  a4 - - - . . e5 -  - - d5 - c5 - - -  b4 - - - . . d#5 -  - - . . . . . .' },
    hearth: { bpm: 88, bar: 6, bass: 'x.....', arp: '.1.2.3', vol: .8, chords: 'F C7 Dm Bb F Gm C7 F',
      lead: 'c5 - - a4 - f4  bb4 - - g4 - -  a4 - - f4 - d4  f4 - g4 a4 - bb4  c5 - f5 e5 - c5  d5 - - bb4 - g4  a4 - g4 e4 - g4  f4 - - - . .' },
    indoors: { bpm: 100, bar: 6, bass: 'x.....', arp: '..1..2', vol: .75, chords: 'C Am F G C Em F G',
      lead: 'e5 - - c5 - -  a4 - c5 e5 - -  f5 - e5 c5 - a4  b4 - - d5 - -  g5 - e5 c5 - g4  b4 - - e5 - -  c5 - a4 f4 - a4  g4 - - - . .' },
    battle: { bpm: 164, bar: 8, bass: 'x.x.x.xx', arp: '01210121', drum: 'k.h.s.h.', chords: 'Am Am F G Am C Dm E Am F G Am Dm Am E E',
      lead: 'a4 . a4 c5 - b4 a4 e5  - - d5 c5 b4 - g4 -  a4 - c5 - f5 - e5 -  d5 - b4 - g4 - b4 d5  e5 . e5 a5 - g5 e5 -  c5 - g5 - e5 - d5 c5  d5 - f5 - a5 - f5 d5  e5 - g#4 - b4 - . .  c6 - b5 a5 - e5 a5 -  a5 - f5 c5 - f5 a5 -  b5 - g5 d5 - g5 b5 -  c6 - a5 - e5 - . .  f5 . f5 a5 - f5 d5 -  e5 . e5 c5 - a4 c5 -  b4 - g#4 - e5 - d5 -  b4 - - - . . e4 g#4' },
    keeper: { bpm: 152, bar: 8, bass: 'xx.xx.xx', arp: '0.2.1.2.', drum: 'k.hks.hh', chords: 'Cm Ab Bb Cm Fm Cm G G Cm Ab Bb Eb Fm G Cm Cm',
      lead: 'c5 - eb5 - g5 - f5 eb5  c5 - - ab4 - c5 eb5 -  d5 - f5 - bb5 - ab5 f5  g5 - - - eb5 - c5 -  ab5 - f5 - c5 - f5 ab5  g5 - eb5 - c5 - eb5 g5  b4 - d5 - g5 - f5 d5  g4 - - - . . g4 b4  c5 . c5 eb5 . g5 c6 -  c6 - ab5 - eb5 - ab5 -  bb5 - f5 - d5 - f5 bb5  g5 - bb5 - eb5 - g5 -  f5 - ab5 - c6 - ab5 f5  g5 - f5 - d5 - b4 -  c5 - - - . . g4 -  c5 - - - . . . .' },
    final: { bpm: 112, bar: 6, bass: 'x..x..', arp: '012321', drum: 'k..s.h', chords: 'Bm G D A Bm Em F# F# Bm G D A G A Bm Bm',
      lead: 'b4 - d5 f#5 - -  g5 - f#5 d5 - b4  a4 - d5 f#5 - e5  c#5 - - e5 - -  d5 - f#5 b5 - -  g5 - e5 b4 - e5  c#5 - - a#4 - c#5  f#4 - - - . .  f#5 - - b5 - a5  g5 - - d5 - g5  f#5 - e5 d5 - a4  e5 - - c#5 - a4  b4 - d5 g5 - f#5  e5 - c#5 a4 - c#5  b4 - - - - -  . . . . . .' },
    leviamist: { bpm: 96, bar: 6, bass: 'x.xx.x', arp: '0.2.1.', drum: 'k..k.s', chords: 'Dm Dm Bb Bb Gm Gm A A Dm F Bb C Gm A Dm Dm',
      lead: 'd4 - - - f4 -  a4 - - - g4 f4  d5 - - - bb4 -  f4 - - - . .  g4 - bb4 - d5 -  g5 - - f5 - d5  e5 - - - c#5 -  a4 - - - . .  d5 - f5 - a5 -  c6 - - a5 - f5  bb5 - - - f5 d5  e5 - g5 - c5 -  bb4 - d5 - g5 -  a5 - g5 - e5 c#5  d5 - - - - -  . . . . . .' },
    dawn: { bpm: 100, bar: 6, bass: 'x...x.', arp: '.1.2.3', drum: '', chords: 'D A Bm G D G A A D A Bm F#m G A D D',
      lead: 'a4 - d5 - f#5 -  e5 - - - c#5 -  d5 - f#5 - b5 -  g5 - - - f#5 e5  f#5 - a5 - d5 -  b4 - d5 - g5 -  f#5 - - - e5 -  a4 - - - . .  a5 - - f#5 - d5  e5 - a5 - c#5 -  b5 - - f#5 - d5  c#5 - f#5 - a5 -  g5 - f#5 - e5 d5  e5 - - - c#5 -  d5 - - - - -  - - . . . .' },
  };
  for (const s of Object.values(SONGS)) { s.L = s.lead.trim().split(/\s+/); s.C = s.chords.split(' ').map(chord); }
  function boot() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { }
    ac = new AC(); master = ac.createGain(); master.gain.value = .55;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    mus = ac.createGain(); fxBus = ac.createGain(); mus.connect(master); fxBus.connect(master); levels();
    for (const d of [.125, .25, .5]) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(Math.PI * k * d); waves[d] = ac.createPeriodicWave(re, im); }
    noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const q = noiseBuf.getChannelData(0); let v = 0; for (let i = 0; i < q.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; q[i] = v; }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (want) play(want, true);
  }
  function levels() { if (!ac) return; mus.gain.setTargetAtTime(settings.music ? .5 * duck : 0, ac.currentTime, .05); fxBus.gain.setTargetAtTime(settings.sound ? .8 : 0, ac.currentTime, .02); }
  function tone(bus, type, f, t, len, vol, o = {}) {
    const os = ac.createOscillator(), g = ac.createGain();
    if (typeof type === 'number') os.setPeriodicWave(waves[type]); else os.type = type;
    os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.setTargetAtTime(vol * (o.sus ?? .55), t + .01, .06); g.gain.setTargetAtTime(0, t + len * .85, .025);
    os.connect(g); g.connect(bus); os.start(t); os.stop(t + len + .15);
  }
  function noise(bus, t, len, vol, f = 6000, type = 'highpass') { const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(g); g.connect(bus); s.start(t); s.stop(t + len + .02); }
  function play(name, force) {
    want = name; if (!ac || (song === SONGS[name] && !force)) return;
    song = SONGS[name] || null; step = 0; next = ac.currentTime + .08;
  }
  function pump() {
    if (!ac || !song || ac.state !== 'running') return;
    const s = song, dt = 30 / s.bpm; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .18) {
      const bars = s.C.length, i = step % (bars * s.bar), bar = i / s.bar | 0, k = i % s.bar, ch = s.C[bar], v = s.vol || 1;
      const n = s.L[i]; if (n && n !== '-' && n !== '.') { let len = 1; while (s.L[i + len] === '-') len++; tone(mus, .25, hz(midi(n)), next, dt * len * .95, .16 * v); }
      if (s.bass[k] === 'x') tone(mus, 'triangle', hz(36 + ch[k === 0 ? 0 : k % 4 === 0 ? 2 : 0]), next, dt * (s.bar === 6 && !s.drum ? 2.4 : 1), .34 * v, { sus: .8 });
      const a = s.arp[k]; if (a && a !== '.') tone(mus, .125, hz(60 + ch[+a]), next, dt * .8, .06 * v);
      const d = (s.drum || '')[k]; if (d === 'k') tone(mus, 'triangle', 150, next, .1, .4, { to: 45 }); if (d === 's') noise(mus, next, .11, .12, 1800); if (d === 'h') noise(mus, next, .035, .05, 8000);
      step++; next += dt;
    }
  }
  const FX = {
    move: t => tone(fxBus, .25, 620, t, .03, .12), ok: t => { tone(fxBus, .25, 660, t, .04, .16); tone(fxBus, .25, 990, t + .045, .06, .16); }, back: t => tone(fxBus, .25, 520, t, .08, .14, { to: 300 }), no: t => { tone(fxBus, .5, 170, t, .08, .16); tone(fxBus, .5, 150, t + .1, .1, .16); },
    type: t => tone(fxBus, .125, 480, t, .018, .05), bump: t => tone(fxBus, 'triangle', 110, t, .09, .4, { to: 60 }), door: t => { noise(fxBus, t, .12, .16, 900, 'lowpass'); tone(fxBus, 'triangle', 200, t + .05, .12, .3, { to: 120 }); },
    hit: t => { noise(fxBus, t, .14, .34, 900, 'lowpass'); tone(fxBus, .5, 240, t, .12, .2, { to: 70 }); }, strong: t => { noise(fxBus, t, .26, .45, 1500, 'lowpass'); tone(fxBus, .5, 380, t, .24, .24, { to: 50 }); }, weak: t => tone(fxBus, 'triangle', 190, t, .09, .35, { to: 110 }), miss: t => noise(fxBus, t, .16, .08, 3500),
    heal: t => [523, 659, 784, 1047].forEach((f, i) => tone(fxBus, .25, f, t + i * .07, .1, .13)), up: t => [392, 494, 587, 784].forEach((f, i) => tone(fxBus, .25, f, t + i * .06, .09, .15)), down: t => [587, 494, 392].forEach((f, i) => tone(fxBus, .25, f, t + i * .07, .09, .14)),
    level: t => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(fxBus, .25, f, t + i * .08, i > 4 ? .3 : .09, .17)), item: t => [659, 784, 988, 1319].forEach((f, i) => tone(fxBus, .5, f, t + i * .09, i > 2 ? .28 : .1, .13)), caught: t => [440, 554, 659, 880, 659, 880, 1109].forEach((f, i) => tone(fxBus, .25, f, t + i * .1, i > 5 ? .45 : .1, .16)),
    dim: t => tone(fxBus, .25, 420, t, .6, .2, { to: 55 }), throw: t => tone(fxBus, .125, 300, t, .22, .14, { to: 900 }), shake: t => { tone(fxBus, .5, 260, t, .05, .16); tone(fxBus, .5, 330, t + .06, .05, .16); }, notice: t => { tone(fxBus, .25, 880, t, .07, .2); tone(fxBus, .25, 1319, t + .08, .16, .2); },
    ember: t => { noise(fxBus, t, .35, .26, 700, 'lowpass'); noise(fxBus, t + .1, .25, .12, 2600); }, tide: t => { for (let i = 0; i < 5; i++) tone(fxBus, 'sine', 300 + i * 90, t + i * .05, .08, .2, { to: 900 - i * 80 }); }, moss: t => { for (let i = 0; i < 4; i++) noise(fxBus, t + i * .07, .05, .2, 2400); }, gale: t => { noise(fxBus, t, .45, .22, 1400, 'bandpass'); tone(fxBus, 'sine', 700, t, .4, .08, { to: 1500 }); },
    stone: t => { for (let i = 0; i < 3; i++) tone(fxBus, 'triangle', 130 - i * 20, t + i * .1, .1, .5, { to: 40 }); }, spark: t => { for (let i = 0; i < 6; i++) tone(fxBus, .125, 900 + (i % 2) * 900, t + i * .04, .035, .15); }, shade: t => { tone(fxBus, .5, 220, t, .5, .14, { to: 60 }); tone(fxBus, .5, 227, t, .5, .14, { to: 62 }); }, plain: t => tone(fxBus, .5, 330, t, .08, .16, { to: 160 }),
    grow: t => { for (let i = 0; i < 16; i++) tone(fxBus, .25, 260 * 2 ** (i / 12), t + i * .11, .09, .13); }, save: t => [784, 988, 1175].forEach((f, i) => tone(fxBus, .5, f, t + i * .08, .12, .12)), step: () => { }, foghorn: t => { tone(fxBus, .5, 92, t, 1.4, .26, { sus: .9, to: 84 }); tone(fxBus, 'triangle', 138, t, 1.4, .3, { sus: .9, to: 126 }); },
  };
  function cry(no, low) { if (!ac || ac.state !== 'running') return; let r = no * 7919 + 13; const q = () => (r = r * 48271 % 2147483647) / 2147483647, t = ac.currentTime + .01, base = (180 + q() * 520) * (low ? .7 : 1), n = 2 + q() * 3 | 0; let at = t; for (let i = 0; i < n; i++) { const f = base * (.7 + q() * .9), l = .06 + q() * .12; tone(fxBus, [.125, .25, .5][q() * 3 | 0], f, at, l, .17, { to: f * (.6 + q() * .9) }); at += l * .8; } }
  return {
    boot, play, pump, levels, cry, fx: n => { if (ac && ac.state === 'running' && FX[n]) FX[n](ac.currentTime + .005); }, SONGS,
    pause() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }, get on() { return !!ac && ac.state === 'running'; }, get ctx() { return ac; },
  };
})();
sfx = n => Sound.fx(n);
