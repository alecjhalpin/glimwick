'use strict';
/* The case around the game: sizing, touch, keys, gamepad, sound unlock, and the help sheet. */
{
  const $ = id => document.getElementById(id), lcd = $('lcd'), small = document.createElement('canvas'); small.width = W; small.height = H;
  const big = lcd.getContext('2d', { alpha: false }), sheet = $('sheet'); let drawn = false;
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the picture is scaled up by a whole number, then fitted, so pixels stay even at any size */
  function fit() {
    const vw = innerWidth, vh = innerHeight, wide = vw >= vh, g = getComputedStyle($('glass')), px = k => parseFloat(g[k]) || 0;
    const padX = px('paddingLeft') + px('paddingRight') + px('borderLeftWidth') + px('borderRightWidth'), padY = px('paddingTop') + px('paddingBottom') + px('borderBottomWidth');
    const safe = getComputedStyle($('safe')), sides = (parseFloat(safe.paddingLeft) || 0) + (parseFloat(safe.paddingRight) || 0);
    const availW = wide ? vw - 280 - sides - padX : vw - padX, availH = wide ? vh - padY : vh - padY - Math.max(196, Math.min(300, vh * .36)), dpr = Math.min(4, devicePixelRatio || 1);
    let s = Math.max(1, Math.min(availW / W, availH / H)); const whole = Math.floor(s * dpr) / dpr; if (whole / s > .93) s = whole;
    const k = Math.max(1, Math.ceil(s * dpr - .01)); if (lcd.width !== W * k) { lcd.width = W * k; lcd.height = H * k; } lcd.style.width = W * s + 'px'; lcd.style.height = H * s + 'px';
    document.documentElement.style.setProperty('--gw', $('glass').offsetWidth + 'px'); show();
  }
  function show() { big.imageSmoothingEnabled = false; big.drawImage(small, 0, 0, lcd.width, lcd.height); drawn = true; }
  onFrame = show; addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!sheet.open) fit(); });

  /* every finger owns a zone: slide across the pad to steer, roll between A and B */
  const fingers = new Map(), keysDown = {}, padState = {}; let lit = '';
  function sync() {
    const on = {}; for (const f of fingers.values()) if (f.btn) on[f.btn] = 1; for (const k in keysDown) if (keysDown[k]) on[k] = 1; for (const k in padState) if (padState[k]) on[k] = 1;
    for (const b of BTN) input.set(b, !!on[b]);
    const key = Object.keys(on).join(); if (key === lit) return; lit = key; for (const id of ['a', 'b', 'start']) $(id).classList.toggle('on', !!on[id]);
    document.querySelectorAll('#arms [data-d]').forEach(p => p.setAttribute('fill', on[p.dataset.d] ? '#e2543f' : '#2b1a38'));
  }
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
  function aim(f, e) {
    if (f.zone === 'pad') { const [x, y, r] = mid($('cross')), dx = e.clientX - x, dy = e.clientY - y; if (Math.hypot(dx, dy) < r * .16) { f.btn = f.btn || null; return; } const ax = Math.abs(dx) * (f.btn === 'left' || f.btn === 'right' ? 1.2 : 1), ay = Math.abs(dy) * (f.btn === 'up' || f.btn === 'down' ? 1.2 : 1); f.btn = ax > ay ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; }
    if (f.zone === 'ab') { const [ax, ay] = mid($('a')), [bx, by] = mid($('b')); f.btn = Math.hypot(e.clientX - ax, e.clientY - ay) <= Math.hypot(e.clientX - bx, e.clientY - by) ? 'a' : 'b'; }
  }
  function down(zone) { return e => { if (e.pointerType === 'touch') document.body.dataset.touch = 1; if (e.button > 0) return; e.preventDefault(); const f = { zone, btn: zone === 'start' ? 'start' : null }; fingers.set(e.pointerId, f); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { } aim(f, e); sync(); }; }
  for (const [id, zone] of [['pad', 'pad'], ['ab', 'ab'], ['start', 'start']]) $(id).addEventListener('pointerdown', down(zone));
  addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (f) { aim(f, e); sync(); } });
  const up = e => { if (fingers.delete(e.pointerId)) sync(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  lcd.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.dataset.touch = 1; if (e.button > 0) return; e.preventDefault(); const r = lcd.getBoundingClientRect(); input._tap = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; });
  /* iOS: no double-tap zoom, no loupe, no pinch, no long-press menu on the case */
  for (const ev of ['touchstart', 'touchmove']) $('case').addEventListener(ev, e => { if (!e.target.closest('#more')) e.preventDefault(); }, { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(ev, e => { if (!e.target.closest || !e.target.closest('dialog')) e.preventDefault(); }, { passive: false });
  if (matchMedia('(pointer: coarse)').matches) document.body.dataset.touch = 1;

  const MAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyZ: 'a', Space: 'a', Enter: 'a', KeyX: 'b', Backspace: 'b', ShiftLeft: 'b', ShiftRight: 'b', Escape: 'start', KeyM: 'start' };
  addEventListener('keydown', e => { if (sheet.open || e.metaKey || e.ctrlKey || e.altKey) return; const b = MAP[e.code]; if (!b) return; if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.id === 'more') return; e.preventDefault(); keysDown[b] = true; sync(); Sound.boot(); });
  addEventListener('keyup', e => { const b = MAP[e.code]; if (b) { keysDown[b] = false; sync(); } });
  readPads = () => { let l = []; try { l = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { readPads = null; return; } const s = {}; let any = false; for (const g of l) { if (!g) continue; any = true; const q = i => g.buttons[i] && g.buttons[i].pressed, [x = 0, y = 0] = g.axes; if (q(0)) s.a = 1; if (q(1) || q(2)) s.b = 1; if (q(9) || q(8)) s.start = 1; if (q(12) || y < -.5) s.up = 1; if (q(13) || y > .5) s.down = 1; if (q(14) || x < -.5) s.left = 1; if (q(15) || x > .5) s.right = 1; } if (!any && !Object.keys(padState).length) return; for (const k of BTN) if (s[k]) padState[k] = 1; else delete padState[k]; sync(); };

  /* sound may only begin inside a gesture; iOS also needs waking after a call or a lock */
  for (const ev of ['pointerup', 'touchend', 'click']) addEventListener(ev, () => Sound.boot(), { capture: true, passive: true });
  const letGo = () => { fingers.clear(); for (const k in keysDown) keysDown[k] = false; sync(); };
  const away = () => { letGo(); if (playing && worldOn) save(); Sound.pause(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else if (Sound.ctx) Sound.boot(); }); addEventListener('pagehide', away); addEventListener('blur', letGo);

  /* help sheet and save codes */
  const said = t => { $('said').textContent = t; };
  $('more').addEventListener('click', () => { letGo(); if (playing && worldOn) save(); $('code').value = encodeSave(); said(''); $('where').textContent = cloud.state === 'on' ? 'Your journey is saved to your Claude account and to this browser. A code moves it anywhere else.' : 'Your journey is saved in this browser. Keep a code somewhere safe, or use one to move to another device.'; sheet.showModal(); sheet.scrollTop = 0; });
  $('close').addEventListener('click', () => sheet.close()); sheet.addEventListener('close', fit); sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  $('copy').addEventListener('click', async () => { const c = encodeSave(); if (!c) return said('There is nothing to copy yet. Begin a journey first.'); $('code').value = c; try { await navigator.clipboard.writeText(c); said('Copied.'); } catch (e) { $('code').focus(); $('code').select(); $('code').setSelectionRange(0, c.length); said('Selected. Choose Copy to keep it.'); } });
  $('load').addEventListener('click', () => { const s = decodeSave($('code').value); if (!s) return said('That code is not complete. Paste all of it, starting with GLIM1.'); s.at = Date.now(); savedNow = s; store.set(KEY, s); resume(JSON.parse(JSON.stringify(s))); pushCloud(s); said(`Loaded. ${s.name} is in ${MAPS[s.map].name}.`); });
  function resume(g) { layers.length = 0; worldOn = false; playing = false; battleNow = null; video.flash = video.shake = 0; main = game(g); }

  fit(); start(small);
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) { try { hot.snapshot(() => ({ g: playing && worldOn && save() ? savedNow : null })); if (hot.ready) hot.ready(d => { if (d && goodSave(d.g)) { savedNow = d.g; resume(JSON.parse(JSON.stringify(d.g))); } }); } catch (e) { } }
  joinCloud();
  if (self === top && /^https?:$/.test(location.protocol)) {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; $('home-note').hidden = !(ios && !navigator.standalone);
    const m = document.createElement('link'); m.rel = 'manifest'; m.href = 'manifest.webmanifest'; document.head.append(m); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  }
  $('mute-note').hidden = !document.body.dataset.touch;
}
