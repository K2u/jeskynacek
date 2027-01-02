'use strict';
const Game = (() => {
  const VW = 384, VH = 216, GRAV = .28, RUN = 1.75;
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const shade = mkCanvas(VW, VH), sc = shade.getContext('2d');
  const LAST = LEVEL_NAMES.length - 1, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), sign = v => v < 0 ? -1 : 1;
  const hitBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const play = n => Sound.play(n);

  /* ---------- vstup ---------- */
  const held = new Set(), pressed = new Set();
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'atk', KeyZ: 'jump', KeyY: 'jump', KeyX: 'atk', KeyJ: 'atk', KeyC: 'thr', KeyK: 'thr', Enter: 'ok', KeyP: 'pause', Escape: 'pause', KeyM: 'mute' };
  const down = code => { const k = MAP[code]; if (!k) return false; Sound.init(); if (!held.has(k)) pressed.add(k); held.add(k); return true; };
  const up = code => { const k = MAP[code]; if (k) held.delete(k); };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.repeat ? MAP[e.code] : down(e.code)) e.preventDefault(); });
  addEventListener('keyup', e => up(e.code));
  const leave = () => { stickEnd(); held.clear(); fingers.clear(); paintTouch(); if (G.state === 'play') G.state = 'pause'; };
  addEventListener('blur', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  canvas.addEventListener('pointerdown', () => { Sound.init(); if (G.state !== 'play') pressed.add('ok'); });
  /* Dotyk: každý prst drží nejbližší tlačítko a dá se mezi nimi plynule přejíždět. */
  const touchBtns = [...document.querySelectorAll('#touch button')], fingers = new Map(), root = document.documentElement;
  const isTouch = () => root.classList.contains('touch');
  const paintTouch = () => { const on = new Set(fingers.values()); for (const b of touchBtns) b.classList.toggle('on', on.has(b)); };
  function nearest(x, y) { let best = null, bd = 22; for (const b of touchBtns) { const q = b.getBoundingClientRect(), d = Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)); if (d < bd) { bd = d; best = b; } } return best; }
  function finger(id, b) {
    const old = fingers.get(id); if (old === b) return;
    if (b) fingers.set(id, b); else fingers.delete(id);
    if (old && ![...fingers.values()].includes(old)) up(old.dataset.k);
    if (b) down(b.dataset.k); paintTouch();
  }
  /* Plovoucí joystick: základna se objeví pod palcem a při dlouhém tahu jede za ním. */
  const stickEl = document.getElementById('stick'), knob = stickEl.firstElementChild, REACH = 46;
  const stick = { id: null, x: 0, y: 0, rx: 0, ry: 0, keys: new Set() };
  function stickKeys(next) { for (const k of stick.keys) if (!next.includes(k)) held.delete(k); for (const k of next) if (!stick.keys.has(k)) { held.add(k); pressed.add(k); } stick.keys = new Set(next); }
  function stickMove(x, y) {
    let dx = x - stick.x, dy = y - stick.y; const d = Math.hypot(dx, dy);
    if (d > REACH) { const q = (d - REACH) / d; stick.x += dx * q; stick.y += dy * q; dx -= dx * q; dy -= dy * q; }
    stickEl.style.transform = `translate(${stick.x - stick.rx}px,${stick.y - stick.ry}px)`; knob.style.transform = `translate(${dx}px,${dy}px)`;
    const ax = Math.abs(dx), ay = Math.abs(dy), vert = ay > ax * 1.3;
    stickKeys(vert ? (ay > 22 ? [dy < 0 ? 'climb' : 'd'] : []) : ax > 11 ? [dx < 0 ? 'l' : 'r'] : []);
  }
  function stickStart(id, x, y) { stickEl.style.transform = ''; const q = stickEl.getBoundingClientRect(); stick.rx = q.left + q.width / 2; stick.ry = q.top + q.height / 2; stick.id = id; stick.x = x; stick.y = y; stickEl.classList.add('on'); stickMove(x, y); }
  function stickEnd() { stick.id = null; stickKeys([]); stickEl.classList.remove('on'); stickEl.style.transform = knob.style.transform = ''; }
  const enableTouch = () => { if (!isTouch()) { root.classList.add('touch'); fit(); } };
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') enableTouch();
    if (!isTouch() || e.target.closest('#sys')) return;
    const b = nearest(e.clientX, e.clientY); if (b) { e.preventDefault(); finger(e.pointerId, b); }
    else if (stick.id === null && e.clientX < innerWidth * .48 && e.clientY > innerHeight * .25) { Sound.init(); stickStart(e.pointerId, e.clientX, e.clientY); }
  });
  addEventListener('pointermove', e => { if (e.pointerId === stick.id) stickMove(e.clientX, e.clientY); else if (fingers.has(e.pointerId)) { const b = nearest(e.clientX, e.clientY); if (b) finger(e.pointerId, b); } });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === stick.id) stickEnd(); finger(e.pointerId, null); if (t === 'pointerup') Sound.init(); });
  addEventListener('touchstart', e => { if (!e.target.closest('#sys')) e.preventDefault(); }, { passive: false });
  addEventListener('contextmenu', e => { if (isTouch()) e.preventDefault(); });
  const fullBtn = document.querySelector('[data-a=full]'); fullBtn.hidden = !root.requestFullscreen;
  document.getElementById('sys').addEventListener('click', async e => {
    const a = e.target.dataset.a; Sound.init(); e.target.blur();
    if (a === 'pause' || a === 'mute') pressed.add(a);
    if (a === 'full') try { if (document.fullscreenElement) await document.exitFullscreen(); else { await root.requestFullscreen(); await screen.orientation.lock('landscape'); } } catch { /* zámek otočení neumí každý prohlížeč */ }
  });
  let padPrev = {};
  function pollPad() {
    const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!p) return;
    const b = i => p.buttons[i] && p.buttons[i].pressed, s = { l: b(14) || p.axes[0] < -.4, r: b(15) || p.axes[0] > .4, climb: b(12) || p.axes[1] < -.5, d: b(13) || p.axes[1] > .5, jump: b(0), atk: b(2), thr: b(1) || b(3), pause: b(9) };
    for (const k in s) { if (s[k] && !padPrev[k]) { held.add(k); pressed.add(k); } else if (!s[k] && padPrev[k]) held.delete(k); } padPrev = s;
  }

  /* ---------- stav ---------- */
  const G = { state: 'play', t: 0, cam: { x: 0, y: 60 } };
  ITEMS.flint = ZBRAN.s; document.querySelector('.thr').textContent = ZBRAN.n;
  /* Hra se spustí, až je postavička hotová; když obrázek chybí nebo je vadný, hraje Runa. */
  function withHero(start) {
    if (!location.hash.startsWith('#data:image/png')) return start();
    const img = new Image(); img.onerror = start;
    img.onload = () => { try { Object.assign(HERO, petHero(img, PARAM.get('kdo'))); } catch (e) { console.warn('Postavičku nejde použít', e); } start(); };
    img.src = location.hash.slice(1);
  }

  /* ---------- rozehraná hra: pokračuje se od posledního ohně, hotové a sebrané věci zůstanou ---------- */
  const KEY = 'runa-' + (DOMA || 'hra'), ohlas = (co, mise, vyhra) => { if (DOMA) parent.postMessage({ runa: co, mise, vyhra }, '*'); };
  let saved = null;
  const store = o => { saved = o; try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch { } };
  const keep = ks => Object.fromEntries(ks.map(k => [k, G[k]]));
  function saveAt() {
    const here = new Map(ents.map(e => [e.id, e]));
    const drops = ents.filter(e => e.type === 'food' && e.count && e.id === undefined).map(e => [e.k, Math.round(e.x), Math.round(e.y)]); // jídlo vypadlé z keřů
    store({ level: G.level, drops, gone: L.e.map((_, i) => i).filter(i => { const e = here.get(i); return !e || e.dead || e.used || e.lit; }), carry: keep(['score', 'lives', 'flints', 'lifeAt', 'food', 'idols', 'kills', 'time', 'check']) });
  }
  const nextCarry = () => ({ score: G.score, lives: G.lives, flints: Math.max(5, G.flints), lifeAt: G.lifeAt });
  function endGame(vyhra) { store(null); ohlas('konec', G.score, vyhra); }
  const again = () => DOMA ? ohlas('domu') : newGame(1);
  let L, art, p, ents, parts, shots, pops, boss, cam = G.cam;

  function newPlayer(x, y) { return { x: x - 5, y: y - 24, w: 10, h: 24, vx: 0, vy: 0, dir: 1, ground: false, coyote: 0, buf: 0, noVine: 0, swing: null, atk: 0, toss: 0, inv: 0, hurt: 0, slam: false, climb: false, on: null, drop: 0, run: 0, hp: 4, max: 4, hitset: new Set(), safe: { x: x - 5, y: y - 24 } }; }
  const SIZE = { ostnac: [20, 15, 1], skokan: [20, 16, 2], netopyr: [14, 12, 1], siskar: [16, 26, 2], hrebenac: [24, 12, 2], rohal: [30, 24, 4], kluzoun: [26, 17, 2], skvarek: [22, 17, 2], plivnik: [18, 27, 2], jiskra: [14, 15, 1], srsen: [18, 14, 1], krtos: [22, 17, 2], pavouk: [18, 16, 1], maska: [20, 26, 2], poustevnik: [24, 20, 2], jezovka: [22, 20, 3], medujka: [20, 22, 2], buren: [22, 12, 2] };
  const FLY = ['netopyr', 'hrebenac', 'jiskra', 'srsen', 'pavouk', 'maska', 'medujka', 'buren'];
  const PTS = { ostnac: 100, skokan: 150, netopyr: 120, siskar: 250, hrebenac: 250, rohal: 400, kluzoun: 180, skvarek: 300, plivnik: 200, jiskra: 150, srsen: 180, krtos: 220, pavouk: 150, maska: 300, poustevnik: 220, jezovka: 260, medujka: 220, buren: 240 };

  /* carry = co se přenáší z předchozího kola nebo z uložené hry, gone = čísla věcí, které už jsou pryč */
  function newGame(n = 1, carry = null, gone = [], drops = []) {
    G.level = n; L = buildLevel(n); for (const q of LV.skies) paintSky(q[1]); art = paintLevel(L); parts = []; shots = []; pops = []; boss = null;
    ents = L.e.map((e, id) => ({ ...e, id })).map(e => {
      if (SIZE[e.type]) { const [w, h, hp] = SIZE[e.type]; return { ...e, foe: true, x: e.x - w / 2, y: e.y - h, hx: e.x, hy: e.y - h, w, h, hp, dir: -1, vx: 0, vy: 0, t: hash(e.x) * 90 | 0, st: 0, flash: 0 }; }
      if (e.type === 'bub') return { ...e, bx: e.x, by: e.y, dx: 0, dy: 0, h: 8 };
      if (e.type === 'plat') return { ...e, bx: e.x, by: e.y, dx: 0, dy: 0, h: 8 };
      if (e.type === 'rune') return { ...e, dx: 0, dy: 0, h: 8, on: true };
      if (e.type === 'crumb') return { ...e, by: e.y, dx: 0, dy: 0, h: 8, t: 0 };
      if (e.type === 'stala') return { ...e, t: 0, vy: 0 };
      const d = { food: [14, 14], bush: [34, 22], flint: [12, 12], heart: [13, 13], idol: [18, 22], fire: [22, 26], shroom: [26, 14], sign: [34, 26], geyser: [14, 90], fball: [14, 14], swing: [8, 8], brazier: [26, 38] }[e.type];
      return { ...e, x: e.x - d[0] / 2, y: e.y - d[1], w: d[0], h: d[1], cx: e.x, by: e.y };
    });
    G.total = ents.filter(e => e.count).length + ents.filter(e => e.type === 'bush').length * 2;
    Object.assign(G, { state: 'play', score: 0, food: 0, idols: 0, flints: 5, lives: 3, time: 0, stop: 0, shake: 0, combo: 0, comboT: 0, dark: 0, fade: 1, banner: 200, kills: 0, check: { ...L.start }, deadT: 0, winT: 0, lifeAt: 5000, msg: null, rise: null, riseDone: false, herd: null, herdDone: false, gust: 0, flash: 0, flood: null, sky: null, skyT: 0, toast: null }, carry);
    if (LV.lifeStep && !(carry && carry.check)) G.lifeAt = G.score + LV.lifeStep; // bonus z minula životy nerozdává
    const off = new Set(gone);
    ents = ents.filter(e => { if (!off.has(e.id)) return true; if (e.type === 'brazier') openGate(e); else if (e.type === 'bush') e.used = true; else if (e.type === 'fire') e.lit = true; else return false; return true; });
    for (const [k, x, y] of drops) ents.push({ type: 'food', k, count: true, x, y, w: 14, h: 14, vx: 0, vy: 0, phys: true });
    p = newPlayer(G.check.x, G.check.y); cam.x = clamp(p.x - VW / 2, 0, LW * T - VW); cam.y = p.y - 130; Sound.song(zoneAt(p.x / T).song); saveAt();
  }

  /* ---------- svět ---------- */
  const tile = (x, y) => cell(L.g, Math.floor(x / T), Math.floor(y / T));
  const solid = (x, y) => solidV(tile(x, y));
  const boxSolid = (x, y, w, h) => { for (let b = Math.floor(y / T); b <= Math.floor((y + h - .01) / T); b++) for (let a = Math.floor(x / T); a <= Math.floor((x + w - .01) / T); a++) if (solidV(cell(L.g, a, b))) return true; return false; };
  function setTile(x, y, v) { L.g[y][x] = v; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (cell(L.g, x + a, y + b) !== WATER) drawCell(art.f, L.g, x + a, y + b); }
  function moveX(e) { if (!e.vx) return false; if (!boxSolid(e.x + e.vx, e.y, e.w, e.h)) { e.x += e.vx; return false; } e.x = e.vx > 0 ? Math.floor((e.x + e.w + e.vx) / T) * T - e.w : Math.ceil((e.x + e.vx) / T) * T; return true; }
  function moveY(e, planks = true) { // vrací 1 = dopad, -1 = strop
    const old = e.y + e.h, ny = e.y + e.vy;
    if (boxSolid(e.x, ny, e.w, e.h)) { if (e.vy >= 0) { e.y = Math.floor((ny + e.h) / T) * T - e.h; if (boxSolid(e.x, e.y, e.w, e.h)) e.y = ny - e.vy; e.vy = 0; return 1; } e.y = Math.ceil(ny / T) * T; e.vy = 0; return -1; }
    if (planks && e.vy >= 0 && !e.drop) { const r = Math.floor((ny + e.h) / T), t = r * T; if (old <= t + .01 && ny + e.h >= t) for (const q of [e.x + 1, e.x + e.w - 1]) if (cell(L.g, Math.floor(q / T), r) === PLANK) { e.y = t - e.h; e.vy = 0; return 1; } }
    e.y = ny; return 0;
  }

  const part = (x, y, vx, vy, col, life = 30, s = 2, g = .15) => { if (parts.length < 500) parts.push({ x, y, vx, vy, col, life, s, g }); };
  const burst = (x, y, n, cols, v = 2, g = .15) => { for (let i = 0; i < n; i++) part(x, y, rnd(-v, v), rnd(-v, v * .6), cols[Math.random() * cols.length | 0], rnd(15, 38), rnd(1, 3.5) | 0 || 1, g); };
  const pop = (x, y, s, col = '#ffe28a') => pops.push({ x, y, s, col, t: 50 });
  function score(n, x, y) { G.score += n; if (x !== undefined) pop(x, y, n); if (G.score >= G.lifeAt) { G.lifeAt += LV.lifeStep || 7000; G.lives++; play('life'); pop(p.x, p.y - 14, 'ŽIVOT +1', '#8ff0a8'); } }
  const dropFood = (x, y, k, count = false) => ents.push({ type: 'food', k, count, x: x - 7, y: y - 14, w: 14, h: 14, vx: rnd(-1.3, 1.3), vy: rnd(-4, -2.6), phys: true, wait: 18 });

  function breakAt(x, y) { // rozbije celý souvislý blok praskliny
    const q = [[x, y]]; let n = 0;
    while (q.length) { const [a, b] = q.pop(); if (cell(L.g, a, b) !== CRACK) continue; setTile(a, b, AIR); n++; burst(a * T + 8, b * T + 8, 9, ['#8b7f96', '#b9adbe', '#574d66'], 2.6); q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    if (n) { play('crack'); G.shake = 8; score(n * 10, x * T + 8, y * T); }
    return n;
  }
  function hitFoe(e, dmg, dir, silent) {
    if (e.dead || e.hid) return false;
    if (e.type === 'maska' && dmg < 2 && dir === -e.dir) { play('clang'); G.stop = 3; pop(e.x + 10, e.y - 6, 'ZEZADU!', '#d8caa0'); burst(e.x + 10, e.y + 12, 5, ['#d8caa0', '#fff'], 2); return false; }
    if (e.type === 'poustevnik' && e.hide && dmg < 2) { play('clang'); G.stop = 3; pop(e.x + 12, e.y - 6, 'V ULITĚ!', '#e0c8f0'); return false; }
    if (e.hot && dmg < 2) { play('clang'); G.stop = 3; pop(e.x + e.w / 2, e.y - 6, e.type === 'medujka' ? 'POD PROUDEM!' : 'ŽHAVÝ!', '#ffb53a'); burst(e.x + e.w / 2, e.y + 6, 5, ['#ffb53a', '#fff0b0'], 2); return false; }
    e.hp -= dmg; e.flash = 7; if (e.type !== 'netopyr' && !FLY.includes(e.type)) e.vx = dir * 1.5; G.stop = 4;
    burst(e.x + e.w / 2, e.y + e.h / 2, 7, ['#fff', '#ffe28a', '#ff9a4a'], 2.2);
    if (e.hp > 0) { if (!silent) play('hit'); return true; }
    e.dead = true; e.vy = -4; e.vx = dir * 2.4; e.rot = 0; G.stop = 6; G.shake = 3; G.kills++; play('kill');
    G.combo = G.comboT > 0 ? Math.min(G.combo + 1, 5) : 1; G.comboT = 130;
    score(PTS[e.type] * G.combo, e.x + e.w / 2, e.y - 6); if (G.combo > 1) pop(e.x + e.w / 2, e.y - 17, 'KOMBO ×' + G.combo, '#8fe8ff');
    if (hash(e.hx, e.hy) > .3) dropFood(e.x + e.w / 2, e.y + e.h, hash(e.hy, e.hx) * 6 | 0); else ents.push({ type: 'flint', x: e.x, y: e.y, w: 12, h: 12, cx: e.x + 6, vy: -3, vx: 0, phys: true, wait: 15 });
    return true;
  }
  function hurt(fromX, force) {
    if (boss && boss.st === 'dead') return; if ((p.inv && !force) || p.hp <= 0 || G.state !== 'play') return;
    p.hp--; p.inv = 95; p.hurt = 18; p.slam = p.climb = false; p.swing = null; p.atk = 0; p.vx = p.x + 5 < fromX ? -2.4 : 2.4; p.vy = -3.2; G.stop = 6; G.shake = 7; G.combo = 0; play('hurt'); burst(p.x + 5, p.y + 10, 10, ['#e0473f', '#fff'], 2.4);
    if (p.hp <= 0) { G.state = 'dead'; G.deadT = 0; p.vy = -5.5; p.vx *= .5; Sound.song(null); play('die'); }
  }
  function fallOut(water, lava) { // voda, láva a propasti: srdce dolů, návrat na pevnou zem
    if (lava) { play('sizzle'); burst(p.x + 5, p.y + 16, 22, ['#e8622c', '#ffb53a', '#fff0b0'], 3.2); }
    if (water) { play('splash'); burst(p.x + 5, p.y + 16, 18, ['#7fd0d8', '#dff8f8', '#3f8a9a'], 3); }
    hurt(p.x, true); if (p.hp > 0) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.hurt = 0; p.on = null; G.fade = .9; }
  }
  /* stoupající láva v komíně */
  function gateRise(v) { const q = LV.rise; for (let y = q.gy[0]; y <= q.gy[1]; y++) setTile(q.gx, y, v); }
  function resetRise() { if (LV.rise && !G.riseDone && G.rise !== null) { G.rise = null; gateRise(AIR); } }
  function updRise() {
    const q = LV.rise; if (!q || G.riseDone) return; const px = p.x + 5, foot = p.y + 24;
    if (G.rise === null) { if (px > q.x0 * T && px < (q.x1 + 1) * T && p.ground && foot <= q.trig + 1) { G.rise = q.from; gateRise(GATE); G.shake = 14; play('roar'); G.toast = ['LÁVA STOUPÁ! NAHORU!', 130]; } return; }
    if (px > (q.x1 + 1) * T + 6) { G.riseDone = true; G.toast = ['JSI V BEZPEČÍ!', 100]; return; }
    if (G.rise > q.stop) G.rise -= G.rise - foot > 150 ? 1.1 : .4; if (G.t % 40 === 0) G.shake = Math.max(G.shake, 2);
    if (G.t % 3 === 0) part(rnd(q.x0 * T, (q.x1 + 1) * T), G.rise, rnd(-.3, .3), rnd(-2.4, -1), '#ffb53a', 28, 2, .05);
    if (foot > G.rise + 5 && px > (q.x0 - 4) * T) { if (!p.inv) { play('sizzle'); hurt(px - p.dir); G.rise += 34; } if (G.state === 'play') { p.vy = -7.6; p.rise = false; p.slam = false; p.ground = false; } }
  }
  function respawn() {
    G.lives--; if (G.lives < 0) { G.state = 'over'; endGame(false); return; }
    if (saved) { saved.carry.lives = G.lives; store(saved); }
    const c = G.check; p = newPlayer(c.x, c.y); p.inv = 90; cam.x = p.x - VW / 2; cam.y = p.y - 120; shots = []; G.state = 'play'; G.fade = 1; G.flints = Math.max(G.flints, 3);
    if (boss) { boss = null; for (let y = LV.floor - 6; y < LV.floor; y++) setTile(ARENA - 1, y, AIR); }
    resetRise(); G.herd = null; G.gust = 0; G.flood = null; Sound.song(zoneAt(p.x / T).song);
  }

  /* ---------- 3. kolo: liány, vítr, stádo ---------- */
  const swingTip = (e, q = 1) => { const a = Math.sin(G.time * .035 + e.ph) * .7, v = Math.cos(G.time * .035 + e.ph) * .7 * .035; return { x: e.x + 4 + Math.sin(a) * e.len * q, y: e.by + Math.cos(a) * e.len * q, v: v * e.len * Math.cos(a) }; };
  function wind() { if (G.noWind) return 0; if (G.gust) return G.gust; const z = zoneAt((p.x + 5) / T); if (!z.wind) return 0; const q = Math.sin(G.time * .016); return Math.abs(q) < .35 ? 0 : -sign(q) * (Math.abs(q) - .35) / .65 * z.wind; }
  function updHerd() {
    const q = LV.chase; if (!q || G.herdDone) return; const px = p.x + 5;
    if (G.herd === null) { if (px > q.trig && px < q.end) { G.herd = Math.min(q.from, px - 200); G.shake = 10; play('roar'); G.toast = ['STÁDO! BĚŽ!', 120]; } return; }
    if (px > q.end + 20 && p.ground) { G.herdDone = true; G.toast = ['UFF, TO BYLO O CHLUP!', 120]; return; }
    G.herd += px - G.herd > 190 ? 2.6 : 1.38; if (G.herd > q.end - 30) G.herd = q.end - 30; if (G.t % 9 === 0) play('step'); G.shake = Math.max(G.shake, 1.5);
    part(G.herd + rnd(-60, 20), p.y + rnd(0, 30), rnd(-2, 0), rnd(-1.5, 0), '#b8a8c8', 26, 3, 0);
    if (px < G.herd + 16 && p.hp > 0) { if (!p.inv) hurt(px - 20); G.herd = Math.min(G.herd, px) - 70; if (G.state === 'play') { p.vx = 3; p.vy = -4; } }
  }
  function openGate(e) { e.lit = true; const [x, a, b] = e.gate; for (let y = a; y <= b; y++) { setTile(x, y, AIR); burst(x * T + 8, y * T + 8, 7, ['#9c8a72', '#5a4c44'], 2); } }
  /* příliv: voda stoupá a klesá, kdo v ní stojí, toho vymrští */
  const tideY = q => q.lo + (q.hi - q.lo) * (1 - Math.cos(G.time * q.spd)) / 2;
  function updTide() {
    const px = p.x + 5, foot = p.y + 24; let y = G.flood;
    if (!G.noTide) for (const q of LV.tides || []) if (px >= q.x0 * T && px < (q.x1 + 1) * T) y = tideY(q);
    if (y === null || y === undefined || foot - 4 <= y || p.hp <= 0) return;
    if (!p.inv) { play('splash'); burst(px, y, 14, ['#7fd0d8', '#dff8f8'], 2.6); hurt(px - p.dir); }
    if (G.state === 'play') { p.vy = -7.2; p.rise = false; p.slam = false; p.ground = false; p.on = null; }
  }
  function lightBrazier(e) { if (e.lit) return; openGate(e); play('fire'); play('stone'); G.shake = 9; G.toast = ['BRÁNA SE OTEVŘELA', 120]; score(200, e.cx, e.y); burst(e.cx, e.y + 8, 20, ['#e8622c', '#ffb53a', '#fff0b0'], 2.4, -.03); }

  /* ---------- hráčka ---------- */
  function updPlayer(inp) {
    for (const k of ['inv', 'hurt', 'drop', 'toss', 'coyote', 'buf', 'noVine']) if (p[k] > 0) p[k]--;
    const ax = p.hurt ? 0 : (inp.r ? 1 : 0) - (inp.l ? 1 : 0), cx = p.x + 5;
    if (inp.jumpP) p.buf = 7;
    const vine = tile(cx, p.y + 14) === VINE || (inp.d && tile(cx, p.y + 25) === VINE);
    if (!p.climb && vine && !p.noVine && ((inp.u && !ax) || (inp.d && !p.ground)) && !p.hurt && !p.slam) { p.climb = true; p.atk = 0; p.buf = 0; }
    if (p.swing) { // visí na houpající se liáně
      p.hang = Math.min(1, p.hang + .03); const q = p.swing, t = swingTip(q, p.hang); p.x = t.x - 5; p.y = t.y - 4; p.vx = p.vy = 0; p.ground = false; p.on = null; p.coyote = 0; p.atk = 0; if (ax) p.dir = ax;
      if (p.buf || inp.dP) { const jump = p.buf; p.swing = null; p.buf = 0; p.noVine = 26; p.vx = clamp(t.v * .8 + ax * 1.4, -3, 3); p.vy = jump ? -4.9 : 0; p.rise = !!jump; if (jump) play('jump'); }
      return;
    }
    if (p.climb) {
      p.x = Math.floor(cx / T) * T + 3; p.vx = 0; p.vy = inp.u ? -1.3 : inp.d ? 1.6 : 0; p.run += Math.abs(p.vy) * .08; p.on = null; p.coyote = 0;
      const r = moveY(p, false); if (r === 1) p.climb = false;
      if (tile(p.x + 5, p.y + 14) !== VINE) { p.climb = false; if (inp.u) p.vy = -4.9; }
      if (inp.hop || (ax && inp.u)) { p.climb = false; p.noVine = 20; p.rise = true; p.buf = 0; p.vy = -4.9; p.vx = ax * RUN; if (ax) p.dir = ax; play('jump'); }
      return;
    }
    // pohyb
    if (p.slam) p.vx = 0;
    else if (!p.hurt) { const tv = ax * RUN * (p.atk && p.ground ? .45 : 1) + wind() * (p.ground ? .3 : 1), k = p.ground ? (tile(cx, p.y + 26) === ICE ? .045 : .28) : .17; p.vx += (tv - p.vx) * k; if (Math.abs(p.vx) < .05) p.vx = 0; if (ax && !p.atk) p.dir = ax; }
    // dolů = propadnout dřevěnou lávkou
    if (inp.dP && p.ground && !p.on && !p.hurt && !boxSolid(p.x, p.y + 2, p.w, p.h) && [1, 9].some(q => tile(p.x + q, p.y + 25) === PLANK)) { p.drop = 12; p.ground = false; p.coyote = 0; p.vy = 1; }
    // skok
    if (p.buf && (p.ground || p.coyote) && !p.slam && !p.hurt) {
      p.buf = 0;
      { p.vy = -5.6; p.ground = false; p.on = null; p.coyote = 0; p.rise = true; play('jump'); for (let i = 0; i < 4; i++) part(cx, p.y + 24, rnd(-1, 1), rnd(-.5, 0), '#d8c4a8', 15, 2, 0); }
    }
    if (p.rise && !inp.jump && p.vy < -2.2) { p.vy = -2.2; p.rise = false; } if (p.vy >= 0) p.rise = false;
    // úder / dopad / hod
    if (inp.atkP && !p.hurt && !p.slam) {
      if (!p.ground && inp.d) { p.slam = true; p.atk = 0; p.vy = -2.5; p.slamT = 0; play('swing'); }
      else if (!p.atk || p.atk > 15) { p.atk = 1; p.hitset.clear(); play('swing'); }
    }
    if (inp.thrP && !p.hurt && !p.slam && !p.toss) { if (G.flints > 0) { G.flints--; p.toss = 14; shots.push({ x: cx + p.dir * 9, y: p.y + 7, w: 8, h: 8, vx: p.dir * 4.8 + p.vx * .3, vy: -.9, g: .07, kind: 'flint', t: 0 }); play(ZBRAN.snd); } else { pop(cx, p.y - 8, ZBRAN.none, '#c6d6d4'); p.toss = 14; } }
    if (p.atk) { p.atk++; if (p.atk >= 5 && p.atk <= 12) strike(); if (p.atk > 21) p.atk = 0; }
    // svislý pohyb
    p.vy = Math.min(p.vy + GRAV, p.slam ? 8 : 6.2); if (p.slam && ++p.slamT > 9) p.vy = 7.6;
    moveX(p);
    const foot = p.y + p.h, fell = p.vy; p.ground = false; const wasOn = p.on; p.on = null;
    let land = moveY(p) === 1;
    if (!land && p.vy >= 0 && !p.drop) for (const e of ents) if ((e.type === 'plat' || (e.type === 'crumb' && e.t < 32) || (e.type === 'rune' && e.on) || (e.type === 'bub' && e.on)) && p.x + 9 > e.x && p.x + 1 < e.x + e.w && foot <= e.y + 3 && p.y + p.h >= e.y - (wasOn === e ? 3 : 0)) { p.y = e.y - p.h; p.vy = 0; p.on = e; land = true; break; }
    if (land) {
      p.ground = true; p.coyote = 7;
      if (p.slam) slamLand(); else if (fell > 4.5) for (let i = 0; i < 5; i++) part(p.x + 5, p.y + 24, rnd(-1.6, 1.6), rnd(-.8, 0), '#d8c4a8', 16, 2, 0);
      if (!p.on && solid(p.x - 6, p.y + 26) && solid(p.x + 16, p.y + 26) && tile(p.x - 8, p.y + 20) !== SPIKE && tile(p.x + 18, p.y + 20) !== SPIKE) p.safe = { x: p.x, y: p.y };
    }
    if (p.ground && Math.abs(p.vx) > .3) { const o = p.run; p.run += Math.abs(p.vx) * .1; if ((o / 3 | 0) !== (p.run / 3 | 0)) { play('step'); part(p.x + 5, p.y + 23, -p.vx * .3, -.4, isSnow(p.x / T) ? '#fff' : '#d8b080', 12, 1, 0); } }
    // nebezpečný terén
    if (tile(p.x + 5, p.y + 20) === WATER) fallOut(true); else if (tile(p.x + 5, p.y + 20) === LAVA) fallOut(false, true);
    else if (p.y > LH * T + 10) fallOut(false);
    else if ((tile(p.x + 3, p.y + 22) === SPIKE || tile(p.x + 7, p.y + 22) === SPIKE) && !p.inv) { hurt(p.x + 5 - p.dir); p.vy = -5; }
  }
  function smashBush(e) { if (e.used) return; e.used = true; play('crack'); burst(e.cx, e.y + 10, 20, ['#c95f2e', '#e98a3c', '#ffd35c', '#a8442c'], 2.8, .08); const k = hash(e.cx) * 5 | 0; dropFood(e.cx, e.by - 6, k, true); dropFood(e.cx, e.by - 6, (k + 2) % 6, true); if (hash(e.cx, 2) > .5) ents.push({ type: 'flint', x: e.cx - 6, y: e.y, w: 12, h: 12, cx: e.cx, vy: -4, vx: .8, phys: true, wait: 18 }); }
  function strike() {
    const b = { x: p.dir > 0 ? p.x + 5 : p.x - 23, y: p.y - 9, w: 28, h: 34 };
    for (const e of ents) { if (p.hitset.has(e) || !e.w || !hitBox(b, e)) continue; if (e.foe && !e.dead) { p.hitset.add(e); hitFoe(e, 1, p.dir); } else if (e.type === 'bush') smashBush(e); else if (e.type === 'brazier') lightBrazier(e); }
    if (boss && !p.hitset.has(boss) && hitBox(b, boss)) { p.hitset.add(boss); hitBoss(1, p.dir); }
    for (const s of shots) if (s.kind !== 'flint' && s.kind !== 'wave' && s.kind !== 'flame' && s.kind !== 'bolt' && s.kind !== 'tent' && !s.gone && hitBox(b, s)) { s.gone = true; play('hit'); burst(s.x + 5, s.y + 5, 8, ['#fff', '#c0b0a0'], 2); score(20, s.x, s.y); }
    for (let y = Math.floor(b.y / T); y <= Math.floor((b.y + b.h - 4) / T); y++) for (let x = Math.floor(b.x / T); x <= Math.floor((b.x + b.w) / T); x++) if (cell(L.g, x, y) === CRACK && y * T < p.y + p.h - 2) breakAt(x, y);
  }
  function slamLand() {
    p.slam = false; G.shake = 9; play('slam'); const cx = p.x + 5, y = p.y + 24;
    for (let i = 0; i < 16; i++) part(cx, y, (i - 7.5) * .45, rnd(-1.6, 0), i % 2 ? '#f0dcc0' : '#b89878', 22, 2, .03);
    for (const q of [-9, 0, 9]) if (cell(L.g, Math.floor((cx + q) / T), Math.floor((y + 2) / T)) === CRACK) { breakAt(Math.floor((cx + q) / T), Math.floor((y + 2) / T)); p.ground = false; break; }
    const b = { x: cx - 36, y: y - 20, w: 72, h: 24 };
    for (const e of ents) if (e.w && hitBox(b, e)) { if (e.foe && !e.dead) hitFoe(e, 2, sign(e.x + e.w / 2 - cx)); else if (e.type === 'bush') smashBush(e); }
  }

  /* ---------- nepřátelé ---------- */
  function walk(e, sp) { e.vx += (e.dir * sp - e.vx) * .2; const ahead = e.dir > 0 ? e.x + e.w + 2 : e.x - 2; const v = tile(ahead, e.y + e.h + 3); if (moveX(e) || (e.onG && !solidV(v) && v !== PLANK) || tile(ahead, e.y + e.h - 3) === SPIKE) { e.dir *= -1; e.vx = 0; return true; } return false; }
  const toss = (x, y, kind, vx, vy, g = .15) => shots.push({ x: x - 5, y: y - 5, w: 10, h: 10, vx, vy, g, kind, t: 0 });
  function updFoe(e) {
    if (e.flash) e.flash--;
    if (e.dead) { e.vy += GRAV; e.x += e.vx; e.y += e.vy; e.rot += .2; if (e.y > LH * T + 40 || ++e.dt > 150) e.gone = true; e.dt = e.dt || 1; return; }
    const pcx = p.x + 5, ecx = e.x + e.w / 2, dx = pcx - ecx, dy = p.y + 12 - (e.y + e.h / 2); e.t++;
    if (Math.abs(ecx - cam.x - VW / 2) > 270 || Math.abs(e.y - cam.y - VH / 2) > 220) return;
    if (!FLY.includes(e.type)) { e.vy = Math.min(e.vy + GRAV, 6); e.onG = moveY(e) === 1; }
    if (e.type === 'ostnac') walk(e, .55);
    else if (e.type === 'skokan') {
      if (e.onG) { e.vx *= .6; if (Math.abs(dx) < 190) e.dir = sign(dx); if (++e.st > 62 && Math.abs(dx) < 190) { const q = tile(ecx + e.dir * 52, e.y + e.h + 4); e.st = 0; e.vy = -4.4; e.vx = solidV(q) ? e.dir * 1.6 : 0; } } moveX(e);
    } else if (e.type === 'netopyr') {
      if (!e.st) { if (Math.abs(dx) < 75 && dy > -10 && dy < 130) { e.st = 1; play('swing'); } }
      else { e.vx = clamp(e.vx + sign(dx) * .05, -1.35, 1.35); e.vy = clamp(e.vy + sign(dy + Math.sin(e.t * .07) * 24) * .06, -1.1, 1.3); if (moveX(e)) e.vx *= -.8; if (boxSolid(e.x, e.y + e.vy, e.w, e.h)) e.vy *= -1; else e.y += e.vy; e.dir = sign(e.vx); }
    } else if (e.type === 'siskar') {
      e.dir = sign(dx); e.vx *= .8; moveX(e); if (Math.abs(dx) < 185) { e.st++; if (e.st === 95) { const t = 48; toss(ecx, e.y + 2, 'cone', clamp(dx / t, -3, 3), clamp((dy + 10 - .5 * .15 * t * t) / t, -6, 1)); play('toss'); } if (e.st > 105) e.st = 0; }
    } else if (e.type === 'hrebenac') {
      e.x += e.dir * .95; if (Math.abs(e.x - e.hx) > 72) e.dir = sign(e.hx - e.x); e.y = e.hy + Math.sin(e.t * .05) * 12; if (e.st) e.st--; else if (Math.abs(dx) < 14 && dy > 20) { e.st = 110; toss(ecx, e.y + 16, 'rock', e.dir * .4, 0); play('toss'); }
    } else if (e.type === 'poustevnik') { // zblízka se na chvíli schová do ulity, pak vyrazí
      e.c = (e.c || 0) + 1; if (e.hide) { e.vx = 0; if (e.c > 55) { e.hide = false; e.c = 0; e.dir = sign(dx); } } else { walk(e, e.c < 70 && Math.abs(dx) < 110 ? 1.35 : .5); if (e.c > 95 && Math.abs(dx) < 62 && Math.abs(dy) < 40) { e.hide = true; e.c = 0; } }
    } else if (e.type === 'jezovka') { e.vx *= .6; moveX(e); if (Math.abs(dx) < 180 && Math.abs(dy) < 110 && ++e.st > 105) { e.st = 0; play('spit'); for (const a of [-2.75, -2.1, -1.57, -1.04, -.39]) toss(ecx + Math.cos(a) * 12, e.y + 6 + Math.sin(a) * 10, 'spine', Math.cos(a) * 2.3, Math.sin(a) * 2.3, .02); }
    } else if (e.type === 'medujka') { const q = e.t % 190; e.hot = q > 115; if (q === 116 && Math.abs(dx) < 170) play('zap'); e.x = e.hx - 10 + Math.sin(e.t * .012) * 22; e.y = e.hy + Math.sin(e.t * .031) * 24; if (e.hot && !p.inv && Math.hypot(dx, dy) < 27) hurt(ecx);
    } else if (e.type === 'buren') { const a = e.t * .022; e.dir = sign(Math.cos(a)); e.x = e.hx - 11 + Math.sin(a) * 104; e.y = e.hy + Math.abs(Math.cos(a)) * 46;
    } else if (e.type === 'srsen') { // 0 krouží, 1 míří, 2 střemhlav, 3 návrat
      e.c = (e.c || 0) + 1; if (e.st !== 2) e.dir = sign(dx);
      if (e.st === 0) { e.x = e.hx - 9 + Math.sin(e.t * .04) * 26; e.y = e.hy + Math.sin(e.t * .09) * 6; if (Math.hypot(dx, dy) < 105 && e.c > 40) { e.st = 1; e.c = 0; } }
      else if (e.st === 1) { e.x += G.t & 1 ? 1 : -1; if (e.c > 26) { const m = Math.hypot(dx, dy) || 1; e.st = 2; e.c = 0; e.vx = dx / m * 2.9; e.vy = dy / m * 2.9; play('swing'); } }
      else if (e.st === 2) { if (moveX(e) || boxSolid(e.x, e.y + e.vy, e.w, e.h) || e.c > 48) { e.st = 3; e.c = 0; } else e.y += e.vy; }
      else { e.x += (e.hx - 9 - e.x) * .04; e.y += (e.hy - e.y) * .04; if (e.c > 60) { e.st = 0; e.c = 0; e.t = 0; } }
    } else if (e.type === 'pavouk') { e.y = e.hy + 26 + (1 - Math.cos(e.t * .028)) * 20;
    } else if (e.type === 'maska') { if (e.t % 75 === 0) e.dir = sign(dx); if (Math.abs(dx) < 170 && Math.abs(dy) < 110) { e.vx = clamp((e.vx || 0) + sign(dx) * .02, -.62, .62); if (moveX(e)) e.vx *= -1; const vy = clamp(dy * .02, -.5, .5) + Math.sin(e.t * .06) * .3; if (!boxSolid(e.x, e.y + vy, e.w, e.h)) e.y += vy; }
    } else if (e.type === 'krtos') { // čeká pod zemí, vyskočí, chvíli honí a zase se zahrabe
      e.c = (e.c || 0) + 1; if (e.st === 0) { e.hid = true; e.vx = 0; if (Math.abs(dx) < 78 && Math.abs(dy) < 50 && e.c > 50) { e.st = 1; e.c = 0; } }
      else if (e.st === 1) { if (e.c % 3 === 0) part(ecx + rnd(-8, 8), e.y + e.h, rnd(-1, 1), rnd(-2, -1), '#8f7cb4', 18, 2); if (e.c > 30) { e.st = 2; e.c = 0; e.hid = false; e.vy = -4; e.dir = sign(dx); play('crack'); } }
      else { walk(e, 1); if (e.c > 130 && e.onG) { e.st = 0; e.c = 0; burst(ecx, e.y + e.h, 8, ['#8f7cb4', '#4b3a5e'], 1.6); } }
    } else if (e.type === 'jiskra') { const a = e.t * .035; e.x = e.hx - 7 + Math.cos(a) * 36; e.y = e.hy + Math.sin(a) * 30; e.dir = sign(dx); if (e.t % 6 === 0) part(ecx, e.y + 10, 0, .3, '#ffb53a', 18, 2, 0);
    } else if (e.type === 'plivnik') { e.dir = sign(dx); e.vx *= .7; moveX(e); if (Math.abs(dx) < 190 && Math.abs(dy) < 60) { if (++e.st === 90) { toss(ecx + e.dir * 12, e.y + 9, 'seed', e.dir * 2.1, 0, 0); play('spit'); } if (e.st > 104) e.st = 0; }
    } else if (e.type === 'skvarek') { const q = e.t % 210; e.hot = q > 120; walk(e, e.hot ? .7 : .4); if (q === 121) play('sizzle'); if (q === 150 && Math.abs(dx) < 180) { toss(ecx, e.y, 'fire2', sign(dx) * 1.1, -4.2); play('spit'); } if (e.hot && e.t % 8 === 0) part(ecx + rnd(-8, 8), e.y, 0, -.8, '#ffb53a', 20, 1, 0);
    } else if (e.type === 'rohal' || e.type === 'kluzoun') { // 0 hlídka, 1 příprava, 2 útok, 3 oddech
      const K = e.type === 'rohal' ? [34, 2.7, 75, 45] : [20, 2.2, 62, 34];
      e.c = (e.c || 0) + 1;
      if (e.st === 0) { walk(e, .45); if (Math.abs(dx) < 125 && Math.abs(dy) < 26) { e.st = 1; e.c = 0; e.dir = sign(dx); } }
      else if (e.st === 1) { e.vx *= .6; moveX(e); if (e.c % 6 === 0) part(ecx - e.dir * 12, e.y + e.h, -e.dir * 1.5, -1, '#fff', 15, 2); if (e.c > K[0]) { e.st = 2; e.c = 0; } }
      else if (e.st === 2) { if (walk(e, K[1]) || e.c > K[2]) { e.st = 3; e.c = 0; } } else { e.vx *= .8; moveX(e); if (e.c > K[3]) { e.st = 0; e.c = 0; } }
    }
    if (e.y > LH * T) { e.gone = true; return; }
    if (e.hid) return;
    const hb = { x: e.x + 2, y: e.y + 2, w: e.w - 4, h: e.h - 3 };
    if (hitBox(p, hb) && p.hp > 0) { if (p.slam) { hitFoe(e, 2, p.dir); p.slam = false; p.vy = -5.4; p.rise = false; p.inv = Math.max(p.inv, 14); play('bounce'); } else if (!p.inv) hurt(ecx); }
  }

  /* ---------- boss ---------- */
  function startBoss() {
    boss = LV.id === 4 ? { kind: 4, x: 0, y: 0, w: 56, h: 40, hp: 34, max: 34, dir: -1, st: 'enter', t: 0, flash: 0, n: 0, hx: (ARENA + 12) * T, hy: (LV.floor - 18) * T } : LV.id === 3 ? { kind: 3, x: 0, y: 0, w: 48, h: 40, hp: 30, max: 30, dir: -1, st: 'enter', t: 0, flash: 0, n: 0, hx: (ARENA + 12) * T, hy: (LV.floor - 18) * T } : LV.id === 2 ? { kind: 2, x: 0, y: 0, w: 46, h: 32, hp: 30, max: 30, dir: -1, st: 'hide', t: 0, flash: 0, n: 0, vx: (LV.vents[1] + 1) * T, hx: (LV.vents[1] + 1) * T, hy: LV.floor * T + 40 } : { x: (ARENA + 17) * T, y: LV.floor * T - 52, w: 68, h: 52, hp: 20, max: 20, dir: -1, vx: 0, vy: 0, st: 'roar', t: 0, flash: 0, n: 0, run: 0 };
    for (let y = LV.floor - 6; y < LV.floor; y++) setTile(ARENA - 1, y, GATE); G.shake = 12; Sound.song(LV.bossSong); play('roar');
  }
  function hitBoss(d, dir) {
    const b = boss; if (['dead', 'roar', 'hide', 'enter'].includes(b.st)) return;
    if (b.kind === 4 && (b.st === 'shock' || (b.st === 'shock0' && b.t > 14))) { play('zap'); G.stop = 3; pop(b.hx, b.hy - 40, 'POD PROUDEM!', '#ffe860'); return; }
    if (b.st === 'charge' && sign(p.x - b.x - b.w / 2) === b.dir) { play('clang'); G.stop = 3; p.vx = -dir * 2; burst(b.x + b.w / 2 + b.dir * 38, b.y + 24, 6, ['#fff', '#ffe28a'], 2); pop(b.x + b.w / 2, b.y - 8, 'TVRDÁ LEBKA!', '#c6d6d4'); return; }
    b.hp -= b.st === 'dizzy' ? d * 2 : d; b.flash = 7; G.stop = 5; G.shake = Math.max(G.shake, 4); play('hit'); burst(p.x + 5 + dir * 20, p.y + 8, 10, ['#fff', '#ffcf3d', '#80568a'], 2.8);
    if (b.hp <= 0) { b.hp = 0; b.st = 'dead'; b.t = 0; b.vx = 0; shots = []; G.stop = 22; G.shake = 20; Sound.song(null); play('roar'); score(5000, b.x + 34, b.y - 10); }
  }
  const wave = (x, d) => shots.push({ x: x - 7, y: LV.floor * T - 14, w: 14, h: 14, vx: d * 2.3, vy: 0, g: 0, kind: 'wave', t: 0 });
  const icicle = (x, delay) => shots.push({ x: x - 5, y: 5 * T, w: 10, h: 22, vx: 0, vy: 0, g: 0, kind: 'ice', t: 0, delay });
  function bossDeath(b) {
    const cx = b.x + b.w / 2;
    if (b.t < 110 && b.t % 9 === 0) { burst(b.x + rnd(0, b.w), b.y + rnd(0, b.h), 14, ['#fff', '#ffcf3d', '#e8622c', '#80568a'], 3.4); play('hit'); G.shake = 5; }
    if (b.t === 110) { b.hide = true; burst(cx, b.y + 26, 90, ['#fff', '#ffcf3d', '#6f9a4e', '#80568a'], 5); play('crack'); G.shake = 14; for (let i = 0; i < 12; i++) { dropFood(cx + (i - 6) * 5, Math.min(b.y + 30, LV.floor * T - 12), i % 6); const f = ents[ents.length - 1]; f.vx = (i - 5.5) * .55; f.vy = -5; } }
    if (b.t === 330) { G.state = 'win'; G.winT = 0; const pct = G.food / G.total; G.bonus = Math.round(pct * 3000) + G.idols * 1000 + Math.max(0, 300 - (G.time / 60 | 0)) * 10 + G.lives * 500; G.score += G.bonus; if (G.level < LAST) store({ level: G.level + 1, carry: nextCarry() }); else endGame(true); Sound.song(null); play('win'); }
  }
  /* Škvár: vynoří se z průduchu, plive oheň, pak se vrhne na hráčku a uvázne. */
  function updSkvar() {
    const b = boss, fury = b.hp <= b.max / 2, F = LV.floor * T, go = s => { b.st = s; b.t = 0; b.ox = b.hx; b.oy = b.hy; }, px = p.x + 5;
    b.t++; if (b.flash) b.flash--;
    const glide = (x, y, n) => { const q = Math.min(1, b.t / n), k = q * q * (3 - 2 * q); b.hx = b.ox + (x - b.ox) * k; b.hy = b.oy + (y - b.oy) * k; return q >= 1; };
    if (b.st === 'dead') bossDeath(b);
    else if (b.st === 'hide') {
      if (b.t === 1) { const c = LV.vents.map(v => (v + 1) * T).sort((a, c) => Math.abs(a - px) - Math.abs(c - px)); b.vx = b.n ? c[Math.random() < .65 ? 0 : 1] : (LV.vents[1] + 1) * T; b.hx = b.vx; b.hy = F + 40; }
      if (b.t % 3 === 0) part(b.vx + rnd(-12, 12), F - 1, rnd(-.6, .6), rnd(-3, -1.2), b.t % 2 ? '#ffb53a' : '#e8622c', 26, 3, .08); if (b.t % 12 === 0) G.shake = 3;
      if (b.t > (b.n ? fury ? 40 : 58 : 80)) { go('rise'); play('sizzle'); burst(b.vx, F - 4, 24, ['#e8622c', '#ffb53a', '#fff0b0'], 3.6); }
    } else if (b.st === 'rise') { b.dir = sign(px - b.vx); if (glide(b.vx, F - 76, 20)) go('aim'); }
    else if (b.st === 'aim') { b.dir = sign(px - b.hx); b.hy = F - 76 + Math.sin(b.t * .12) * 3; if (b.t > (fury ? 20 : 32)) { b.dbl = false; go(['spit', 'lunge0', 'quake', 'lunge0'][b.n++ % 4]); } }
    else if (b.st === 'spit') { b.dir = sign(px - b.hx); const k = fury ? 14 : 20, n = b.t / k; if (b.t % k === 0 && n <= (fury ? 4 : 3)) { const t = 50; toss(b.hx + b.dir * 30, b.hy + 4, 'fire2', clamp((px - b.hx - b.dir * 30) / t + (n - 2) * .5, -4.5, 4.5), -2.4); play('spit'); } if (b.t > k * 5) go('lunge0'); }
    else if (b.st === 'lunge0') { if (b.t === 1) { let tx = clamp(px, b.vx - 124, b.vx + 124); if (Math.abs(tx - b.vx) < 46) tx = b.vx + (sign(px - b.vx) * 46); b.tx = clamp(tx, ARENA * T + 26, (LW - 1) * T - 26); b.dir = sign(b.tx - b.vx); play('roar'); } glide(b.vx - b.dir * 22, F - 92, 16); if (b.t > (fury ? 30 : 42)) { go('lunge'); play('swing'); } }
    else if (b.st === 'lunge') { if (glide(b.tx, F - 15, 11)) { go('dizzy'); G.shake = 14; play('slam'); burst(b.tx, F - 4, 20, ['#a88e92', '#5c4a5a', '#ffb53a'], 3); if (fury) { wave(b.tx - 26, -1); wave(b.tx + 26, 1); } } }
    else if (b.st === 'dizzy') { b.hy = F - 15 + (b.t & 4 ? 1 : 0); if (b.t > (fury ? 88 : 115)) { if (fury && !b.dbl) { b.dbl = true; go('back'); } else go('sink'); } }
    else if (b.st === 'back') { if (glide(b.vx, F - 76, 20)) go('lunge0'); }
    else if (b.st === 'quake') { if (b.t < 26) glide(b.vx, F - 96, 24); else { if (b.t === 26) { b.ox = b.hx; b.oy = b.hy; } const q = Math.min(1, (b.t - 26) / 8); b.hy = b.oy + (F - 44 - b.oy) * q; if (b.t === 34) { G.shake = 12; play('slam'); wave(b.vx - 24, -1); wave(b.vx + 24, 1); } if (fury && b.t === 62) { play('slam'); wave(b.vx - 24, -1); wave(b.vx + 24, 1); } if (b.t > 76) go('sink'); } }
    else if (b.st === 'sink') { if (glide(b.vx, F + 40, 24)) { play('sizzle'); go('hide'); } }
    b.x = b.hx - b.w / 2; b.y = b.hy - b.h / 2;
    if (b.st === 'dead' || b.st === 'hide') return;
    const hb = { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 6 }, neck = { x: b.vx - 9, y: Math.min(b.hy + 10, F - 30), w: 18, h: 60 }, calm = ['dizzy', 'sink', 'back'].includes(b.st);
    if (hitBox(p, hb) && p.slam) { hitBoss(2, sign(px - b.hx)); p.slam = false; p.vy = -5.4; p.vx = sign(px - b.hx) * 2.4; p.inv = Math.max(p.inv, 26); play('bounce'); }
    else if (!p.inv && !calm && (hitBox(p, hb) || hitBox(p, neck))) hurt(hitBox(p, hb) ? b.hx : b.vx);
  }
  const bolt = (x, delay) => shots.push({ x: x - 7, y: LV.floor * T - 190, w: 14, h: 190, vx: 0, vy: 0, g: 0, kind: 'bolt', t: 0, delay });
  /* Vichrava: pírka z výšky, nálet po zemi, poryvy větru a pád, po kterém zůstane otřesená. */
  function updVichrava() {
    const b = boss, fury = b.hp <= b.max / 2, F = LV.floor * T, px = p.x + 5, L0 = ARENA * T, R0 = (LW - 1) * T, go = s => { b.st = s; b.t = 0; b.ox = b.hx; b.oy = b.hy; };
    b.t++; if (b.flash) b.flash--; if (b.st !== 'gust') G.gust = 0;
    const glide = (x, y, n) => { const q = Math.min(1, b.t / n), k = q * q * (3 - 2 * q); b.hx = b.ox + (x - b.ox) * k; b.hy = b.oy + (y - b.oy) * k; return q >= 1; };
    if (b.st === 'dead') { if (b.t < 110) b.hy = Math.min(F - 22, b.hy + 2); bossDeath(b); }
    else if (b.st === 'enter') { if (b.t === 1) { b.ox = b.hx; b.oy = b.hy; } if (b.t === 40) { play('thunder'); G.flash = 1; } if (glide((ARENA + 12) * T, F - 112, 75)) go('hover'); }
    else if (b.st === 'hover') { b.hx += clamp((px - b.hx) * .02, -1.5, 1.5); b.hy += (F - 112 + Math.sin(b.t * .08) * 6 - b.hy) * .08; if (b.t > (fury ? 34 : 54)) go(['feathers', 'drop0', 'swoop0', 'drop0', 'gust', 'drop0'][b.n++ % 6]); }
    else if (b.st === 'feathers') { const k = fury ? 20 : 28; if (b.t % k === 0 && b.t / k <= 3) { for (let i = -2; i <= 2; i++) toss(b.hx + i * 8, b.hy + 18, 'feather', i * .75 + clamp((px - b.hx) * .008, -1, 1), 1.5, .035); play('toss'); } if (b.t > k * 4) go('hover2'); }
    else if (b.st === 'hover2') { if (glide(b.ox, F - 112, 20)) go('hover'); }
    else if (b.st === 'swoop0') { if (b.t === 1) { b.dir = px < (L0 + R0) / 2 ? -1 : 1; play('roar'); } if (glide(b.dir > 0 ? L0 + 34 : R0 - 34, F - 24, 44) && b.t > (fury ? 58 : 72)) { go('swoop'); play('swing'); } }
    else if (b.st === 'swoop') { b.hx += b.dir * (fury ? 4.4 : 3.7); b.hy = F - 24; part(b.hx - b.dir * 30, F - 2, -b.dir, rnd(-2, 0), '#8fe8ff', 16, 2); if (b.hx < L0 + 32 || b.hx > R0 - 32) { b.hx = clamp(b.hx, L0 + 32, R0 - 32); if (fury && !b.dbl) { b.dbl = true; b.dir *= -1; go('turn'); } else { b.dbl = false; go('rise'); } } }
    else if (b.st === 'turn') { if (b.t > 34) { go('swoop'); play('swing'); } }
    else if (b.st === 'rise') { if (glide((ARENA + 12) * T, F - 112, 34)) go('hover'); }
    else if (b.st === 'gust') { glide((ARENA + 12) * T, F - 118, 24); if (b.t === 24) { b.gd = px < (L0 + R0) / 2 ? 1 : -1; play('gust'); } if (b.t > 24) { G.gust = b.gd * 1.15; if (b.t % 50 === 0) play('gust'); if (b.t % (fury ? 26 : 38) === 0) { const x = b.gd > 0 ? L0 + 4 : R0 - 4; toss(x, F - (b.t / 2 % 2 < 1 ? 12 : 44), 'rock', b.gd * 2.6, 0, 0); } } if (b.t > 190) { G.gust = 0; go('hover'); } }
    else if (b.st === 'drop0') { if (b.t < (fury ? 30 : 42)) { b.hx += clamp(px - b.hx, -3.4, 3.4); b.hx = clamp(b.hx, L0 + 30, R0 - 30); } b.hy += (F - 124 - b.hy) * .15; if (b.t === 2) play('roar'); if (b.t > (fury ? 48 : 64)) { go('drop'); b.vy = 2; } }
    else if (b.st === 'drop') { b.vy += .7; b.hy += b.vy; if (b.hy >= F - 22) { b.hy = F - 22; G.shake = 14; play('slam'); burst(b.hx, F - 4, 20, ['#8fe8ff', '#fff', '#5361bc'], 3); wave(b.hx - 26, -1); wave(b.hx + 26, 1); if (fury) { G.flash = 1; play('thunder'); for (let i = 0; i < 3; i++) bolt(L0 + 40 + ((b.n * 97 + i * 120) % 300), 50 + i * 14); } go('dizzy'); } }
    else if (b.st === 'dizzy') { if (b.t > (fury ? 90 : 118)) go('rise'); }
    b.x = b.hx - b.w / 2; b.y = b.hy - b.h / 2; if (b.st === 'dead' || b.st === 'enter') return;
    const hb = { x: b.x + 5, y: b.y + 5, w: b.w - 10, h: b.h - 8 };
    if (hitBox(p, hb)) { if (p.slam) { hitBoss(2, sign(px - b.hx)); p.slam = false; p.vy = -5.4; p.vx = sign(px - b.hx) * 2.6; p.inv = Math.max(p.inv, 26); play('bounce'); } else if (!p.inv && b.st !== 'dizzy' && b.st !== 'rise') hurt(b.hx); }
  }
  /* Medura: perly, chapadla ze země, příliv v aréně a výboj, po kterém klesne vybitá. */
  function updMedura() {
    const b = boss, fury = b.hp <= b.max / 2, F = LV.floor * T, px = p.x + 5, L0 = ARENA * T, R0 = (LW - 1) * T, go = s => { b.st = s; b.t = 0; b.ox = b.hx; b.oy = b.hy; };
    b.t++; if (b.flash) b.flash--;
    const glide = (x, y, n) => { const q = Math.min(1, b.t / n), k = q * q * (3 - 2 * q); b.hx = b.ox + (x - b.ox) * k; b.hy = b.oy + (y - b.oy) * k; return q >= 1; };
    const drift = (v, h = 108) => { b.hx = clamp(b.hx + clamp((px - b.hx) * .03, -v, v), L0 + 40, R0 - 40); b.hy += (F - h + Math.sin(G.t * .06) * 5 - b.hy) * .08; };
    const pearls = n => { for (let i = 0; i < n; i++) { const a = Math.atan2(p.y + 12 - b.hy, px - b.hx) + (i - (n - 1) / 2) * .3; toss(b.hx + Math.cos(a) * 26, b.hy + 16 + Math.sin(a) * 14, 'pearl', Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0); } play('toss'); };
    if (b.st === 'dead') { G.flood = null; if (b.t < 110) b.hy = Math.min(F - 22, b.hy + 1.5); bossDeath(b); }
    else if (b.st === 'enter') { if (b.t === 1) { b.ox = b.hx; b.oy = b.hy; } if (glide((ARENA + 12) * T, F - 108, 80)) go('hover'); }
    else if (b.st === 'hover') { drift(1); if (b.t > (fury ? 30 : 48)) go(['pearls', 'shock0', 'tent', 'shock0', 'flood', 'shock0'][b.n++ % 6]); }
    else if (b.st === 'pearls') { drift(.6); const k = fury ? 34 : 44; if (b.t % k === 0) pearls(fury ? 5 : 3); if (b.t > k * 3 + 10) go('hover'); }
    else if (b.st === 'tent') { drift(.5); const k = fury ? 46 : 60; if (b.t % k === 1 && b.t < k * (fury ? 3 : 2)) { for (const d of fury ? [-112, -56, 0, 56, 112] : [-72, 0, 72]) { const x = px + d; if (x > L0 + 8 && x < R0 - 8) shots.push({ x: x - 8, y: F - 74, w: 16, h: 74, vx: 0, vy: 0, g: 0, kind: 'tent', t: 0, delay: fury ? 34 : 42 }); } } if (b.t > k * (fury ? 3 : 2) + 40) go('hover'); }
    else if (b.st === 'flood') {
      drift(.35, 122); if (b.t === 1) { G.toast = ['PŘÍLIV! NA LÁVKU!', 110]; play('tide'); G.shake = 8; }
      const up = clamp((b.t - 70) / 50, 0, 1), dn = clamp((b.t - 270) / 45, 0, 1); G.flood = b.t > 70 ? F + 10 - 46 * (up - dn) : null;
      if (b.t > 120 && b.t < 260 && b.t % (fury ? 48 : 66) === 0) pearls(fury ? 3 : 2); if (b.t > 315) { G.flood = null; go('hover'); }
    }
    else if (b.st === 'shock0') { if (b.t < (fury ? 46 : 58)) drift(fury ? 2.1 : 1.6, 84); if (b.t === 15) play('zap'); if (b.t % 3 === 0) part(b.hx + rnd(-44, 44), b.hy + rnd(-30, 30), 0, -.4, '#ffe860', 14, 2, 0); if (b.t > (fury ? 64 : 82)) { go('shock'); play('thunder'); G.shake = 10; G.flash = .6; } }
    else if (b.st === 'shock') { b.r = Math.min(86, b.t * 7); if (!p.inv && Math.hypot(px - b.hx, p.y + 12 - b.hy) < b.r + 4 && b.t < 24) hurt(b.hx); if (b.t > 28) go('sink'); }
    else if (b.st === 'sink') { if (glide(b.hx, F - 20, 26)) { go('dizzy'); G.shake = 6; play('slam'); } }
    else if (b.st === 'dizzy') { if (b.t > (fury ? 84 : 106)) go('rise'); }
    else if (b.st === 'rise') { if (glide(b.hx, F - 108, 34)) go('hover'); }
    b.x = b.hx - b.w / 2; b.y = b.hy - b.h / 2; if (b.st === 'dead' || b.st === 'enter') return;
    const hb = { x: b.x + 5, y: b.y + 4, w: b.w - 10, h: b.h - 6 };
    if (hitBox(p, hb)) { if (p.slam && b.st !== 'shock' && b.st !== 'shock0') { hitBoss(2, sign(px - b.hx)); p.slam = false; p.vy = -5.4; p.vx = sign(px - b.hx) * 2.6; p.inv = Math.max(p.inv, 26); play('bounce'); } else if (!p.inv && !['dizzy', 'rise', 'sink'].includes(b.st)) hurt(b.hx); }
  }
  function updBoss() {
    if (boss.kind === 4) return updMedura();
    if (boss.kind === 2) return updSkvar(); if (boss.kind === 3) return updVichrava();
    const b = boss, fury = b.hp <= b.max / 2; b.t++; if (b.flash) b.flash--;
    const cx = b.x + b.w / 2, dx = p.x + 5 - cx, go = s => { b.st = s; b.t = 0; }, floor = LV.floor * T - b.h;
    if (b.st === 'roar') { G.shake = 2; if (b.t > 75) go('think'); }
    else if (b.st === 'think') { b.vx *= .8; b.dir = sign(dx); if (b.t > (fury ? 24 : 42)) go(['charge0', 'leap0', 'throw', 'charge0', 'throw', 'leap0'][b.n++ % 6]); }
    else if (b.st === 'charge0') { if (b.t % 5 === 0) part(cx - b.dir * 26, LV.floor * T - 2, -b.dir * rnd(1, 3), rnd(-2, -.5), '#e8f4fc', 20, 3); if (b.t > (fury ? 32 : 46)) go('charge'); }
    else if (b.st === 'charge') {
      b.vx = b.dir * (fury ? 3.9 : 3.2); b.run += .22; part(cx - b.dir * 30, LV.floor * T - 2, -b.dir, rnd(-2, 0), '#e8f4fc', 18, 3);
      if (b.x + b.vx < ARENA * T + 2 || b.x + b.w + b.vx > (LW - 1) * T - 2) { b.vx = 0; go('dizzy'); G.shake = 16; play('slam'); play('crack'); for (let i = 0; i < (fury ? 6 : 3); i++) icicle(rnd(ARENA * T + 30, (LW - 2) * T - 14), 30 + i * 12); }
    } else if (b.st === 'dizzy') { b.vx = 0; if (b.t > (fury ? 95 : 125)) go('think'); }
    else if (b.st === 'leap0') { if (b.t > 26) { go('leap'); b.vy = -6.6; b.vx = clamp(dx / 47, -4, 4); play('swing'); } }
    else if (b.st === 'leap') { b.vy += GRAV; b.y += b.vy; if (b.y >= floor) { b.y = floor; b.vy = 0; b.vx = 0; G.shake = 12; play('slam'); wave(cx - 30, -1); wave(cx + 30, 1); if (fury && !b.dbl) { b.dbl = true; go('leap0'); } else { b.dbl = false; go('think'); } } }
    else if (b.st === 'throw') { const k = fury ? 15 : 22; if (b.t % k === 0 && b.t / k <= (fury ? 4 : 3)) { const t = 52; toss(cx + b.dir * 30, b.y + 14, 'snow', clamp((dx - b.dir * 30) / t + (b.t / k - 2) * .55, -5, 5), -3.9); play('toss'); } if (b.t > k * 5) go('think'); }
    else if (b.st === 'dead') return bossDeath(b);
    b.x = clamp(b.x + b.vx, ARENA * T + 2, (LW - 1) * T - b.w - 2);
    const hb = { x: b.x + 8, y: b.y + 8, w: b.w - 16, h: b.h - 8 };
    if (hitBox(p, hb)) { if (p.slam) { hitBoss(2, sign(dx)); p.slam = false; p.vy = -5.4; p.vx = sign(dx) * 3; p.inv = Math.max(p.inv, 26); play('bounce'); } else if (!p.inv && b.st !== 'dizzy' && b.st !== 'roar') hurt(cx); }
  }

  /* ---------- předměty a střely ---------- */
  function updEnt(e) {
    if (e.foe) return updFoe(e);
    if (e.type === 'stala') {
      if (!e.t && Math.abs(p.x + 5 - e.x) < 20 && p.y > e.y && p.y < e.y + 200) { e.t = 1; play('step'); }
      if (e.t) { e.t++; if (e.t < 24) { if (e.t % 4 === 0) part(e.x, e.y + 2, rnd(-.5, .5), 0, '#968eb5', 20, 1); } else { e.vy = Math.min(e.vy + .3, 6.5); e.y += e.vy; if (hitBox(p, { x: e.x - 5, y: e.y, w: 10, h: 24 })) { hurt(e.x); e.gone = true; } if (solid(e.x, e.y + 25)) e.gone = true; if (e.gone) { play('crack'); burst(e.x, e.y + 20, 14, ['#968eb5', '#6a6386', '#c8c0e0'], 2.4); } } }
      return;
    }
    if (['plat', 'crumb', 'rune', 'bub'].includes(e.type)) return;
    if (e.type === 'swing') { if (!p.swing && !p.ground && !p.noVine && !p.slam && !p.hurt && p.hp > 0) for (const q of [1, .9, .8, .7, .6, .5]) { const t = swingTip(e, q); if (Math.abs(p.x + 5 - t.x) < 19 && t.y > p.y - 14 && t.y < p.y + 22) { p.swing = e; p.hang = q; p.buf = 0; play('toss'); break; } } return; }
    if (e.type === 'brazier') { if (e.lit && G.t % 7 === 0) part(e.cx + rnd(-6, 6), e.y + 4, 0, -.8, '#ffb53a', 28, 1, 0); return; }
    if (e.type === 'geyser') { // 0-105 klid, 105-130 bublá, pak tryská
      const q = e.always ? 150 : (G.time + e.ph) % 215; e.on = q > 130; if (q > 105 && G.t % 4 === 0) part(e.cx + rnd(-6, 6), e.by - 2, rnd(-.5, .5), rnd(-2, -.8), '#dff4f4', 22, 2, 0); if (q === 131 && Math.abs(e.cx - p.x) < 220) play('geyser');
      if (e.on && p.hp > 0 && !p.climb && hitBox(p, { x: e.x - 3, y: e.y, w: 20, h: e.h })) { p.vy = Math.max(p.vy - .8, -4.5); p.slam = false; p.ground = false; p.coyote = 0; p.rise = false; } return;
    }
    if (e.type === 'fball') { const q = (G.time + e.ph) % 165; e.up = q < 75; if (e.up) { const o = e.y; e.y = e.by - 4.1 * q + .5 * .11 * q * q; e.vy = e.y - o; if (q === 1 && Math.abs(e.cx - p.x) < 200) play('spit'); if (q % 4 === 0) part(e.cx, e.y + 8, 0, .2, '#ffb53a', 18, 2, 0); if (hitBox(p, { x: e.x + 2, y: e.y + 2, w: 10, h: 10 })) hurt(e.cx); } return; }
    if (e.phys) { e.vy = Math.min(e.vy + .2, 5); e.vx *= .985; if (moveX(e)) e.vx *= -.5; if (moveY(e) === 1) e.vx *= .6; e.cx = e.x + e.w / 2; if ([WATER, LAVA].includes(tile(e.cx, e.y + 8))) { e.phys = false; e.y -= 4; } if (e.y > LH * T) { e.y = p.safe.y; e.x = p.safe.x; } }
    if (e.wait) { e.wait--; return; }
    const touch = hitBox(p, e);
    if (e.type === 'food' && touch) { e.gone = true; const f = FOOD[e.k]; if (e.count) G.food++; score(f.v, e.x + 7, e.y); play('eat'); burst(e.x + 7, e.y + 7, 6, ['#ffe28a', '#fff'], 1.4, 0); }
    else if (e.type === 'flint' && touch) { e.gone = true; G.flints = Math.min(G.flints + 3, 15); play('flint'); pop(e.x + 6, e.y, '+3', '#c6e6ea'); }
    else if (e.type === 'heart' && touch && p.hp < p.max) { e.gone = true; p.hp++; play('life'); burst(e.x + 7, e.y + 7, 12, ['#ff9a8a', '#fff'], 2, 0); }
    else if (e.type === 'idol' && touch) { e.gone = true; G.idols++; play('idol'); score(500, e.x + 9, e.y); G.toast = ['TOTEM PŘEDKŮ ' + G.idols + '/3', 160]; burst(e.x + 9, e.y + 11, 26, ['#a8f0d8', '#3fae9a', '#ffe28a'], 2.6, 0); }
    else if (e.type === 'fire') { if (!e.lit && touch) { e.lit = true; G.check = { x: e.cx, y: e.by }; p.hp = Math.min(p.max, p.hp + 1); play('fire'); saveAt(); G.toast = ['OHEŇ HOŘÍ, TADY SE VRÁTÍŠ', 130]; burst(e.cx, e.by - 14, 24, ['#e8622c', '#ffb53a', '#fff0b0'], 2.4, -.03); } if (e.lit && G.t % 7 === 0) part(e.cx + rnd(-4, 4), e.by - 18, rnd(-.2, .2), -.8, '#ffb53a', 30, 1, 0); }
    else if (e.type === 'shroom') { if (e.sq) e.sq--; if (touch && p.vy > 0 && p.y + 24 < e.y + 12) { p.vy = -8.7; p.rise = false; p.slam = false; p.ground = false; e.sq = 12; play('bounce'); } }
    else if (e.type === 'sign' && touch) G.msg = isTouch() && e.msgT || e.msg;
  }
  function updPlats() {
    for (const e of ents) {
      if (e.type === 'plat') { const ox = e.x, oy = e.y, a = (1 - Math.cos(G.time * e.spd)) / 2; if (e.ax) e.x = e.bx + e.ax * a; if (e.ay) e.y = e.by + e.ay * a; if (e.r) { e.x = e.bx + Math.cos(G.time * e.spd + e.ph) * e.r; e.y = e.by + Math.sin(G.time * e.spd + e.ph) * e.r; } if (p.on === e) { const d = e.x - ox; if (!boxSolid(p.x + d, p.y - 1, p.w, p.h - 1)) p.x += d; if (!boxSolid(p.x, e.y - p.h, p.w, p.h - .5)) p.y = e.y - p.h; } }
      else if (e.type === 'bub') { const q = (G.time + e.ph) * e.spd % e.len, was = e.y; e.y = e.by - q; e.on = q > 8; if (e.y > was + 20) { if (p.on === e) { p.on = null; play('blop'); } burst(e.x + 16, was + 12, 8, ['#c8f8ff', '#68c8d8'], 1.8, 0); } else if (p.on === e && !boxSolid(p.x, e.y - p.h, p.w, p.h - .5)) p.y = e.y - p.h; }
      else if (e.type === 'rune') { const q = (G.time + e.ph) % 210; e.on = q < 145; e.blink = q > 105; }
      else if (e.type === 'crumb') { if (e.t || p.on === e) { e.t++; if (e.t === 2) play('step'); if (e.t === 32) { play('crack'); burst(e.x + 16, e.y + 5, 10, ['#8d7d78', '#c2b0a0'], 1.6); } if (e.t > 32) e.y += Math.min(6, (e.t - 32) * .3); if (e.t > 170) { e.t = 0; e.y = e.by; } } }
    }
  }
  function updShots() {
    for (const s of shots) {
      if (s.gone) continue; s.t++;
      if (s.kind === 'ice') { if (s.t < s.delay) continue; s.vy = Math.min(s.vy + .22, 6); }
      if (s.kind === 'bolt') { if (s.t === s.delay) { play('thunder'); G.shake = 6; } if (s.t > s.delay + 12) s.gone = true; else if (s.t >= s.delay && !p.inv && hitBox(p, s)) hurt(s.x + 7); continue; }
      if (s.kind === 'tent') { if (s.t === s.delay) { play('splash'); burst(s.x + 8, LV.floor * T - 2, 8, ['#d85c98', '#f4dca8'], 2); } if (s.t > s.delay + 30) s.gone = true; else if (s.t > s.delay + 3 && !p.inv && hitBox(p, { x: s.x + 3, y: s.y + 4, w: 10, h: 70 })) hurt(s.x + 8); continue; }
      if (s.kind === 'flame') { if (s.t > 75) s.gone = true; else if (!p.inv && hitBox(p, { x: s.x + 2, y: s.y + 3, w: s.w - 4, h: s.h - 3 })) hurt(s.x + 6); continue; }
      s.vy += s.g; s.x += s.vx; s.y += s.vy; const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      if (s.kind === 'flint' && ZBRAN.trail) part(cx, cy, rnd(-.4, .4), rnd(-.5, .3), ZBRAN.cols[s.t % 3], 14, 2, 0);
      if (s.kind === 'wave') { if (s.t % 3 === 0) part(cx, LV.floor * T - 3, rnd(-.5, .5), rnd(-2, -1), LV.id === 2 ? '#ffb53a' : LV.id === 3 ? '#8fe8ff' : '#e8f4fc', 14, 2); if (s.t > 85 || solid(cx + s.vx * 2, cy)) s.gone = true; }
      else if (solid(cx, s.y + s.h) || solid(cx, cy)) { s.gone = true; if (s.kind === 'flint') { play(ZBRAN.wall); const tx = Math.floor((cx + s.vx) / T), ty = Math.floor(cy / T); if (cell(L.g, tx, ty) === CRACK) breakAt(tx, ty); } else play('step'); if (s.kind === 'fire2' && boss && solid(cx, s.y + s.h + 2)) shots.push({ x: cx - 7, y: Math.floor((s.y + s.h + 2) / T) * T - 16, w: 14, h: 16, vx: 0, vy: 0, g: 0, kind: 'flame', t: 0 }); burst(cx, cy, 6, s.kind === 'fire2' ? ['#e8622c', '#ffb53a'] : s.kind === 'cone' ? ['#8a5a34', '#c08850'] : s.kind === 'flint' ? ZBRAN.cols : ['#e0f0f8', '#9fb4b8'], 1.7); }
      if (!s.gone && tile(cx, cy) === LAVA && s.kind !== 'wave') { s.gone = true; play('sizzle'); burst(cx, cy, 6, ['#ffb53a', '#e8622c'], 2); }
      if (s.t > 260) s.gone = true; if (s.gone) continue;
      if (s.kind === 'flint') { for (const e of ents) if (!e.dead && e.w && hitBox(s, e)) { if (e.foe) { hitFoe(e, 1, sign(s.vx)); s.gone = true; break; } if (e.type === 'bush' && !e.used) { smashBush(e); s.gone = true; break; } if (e.type === 'brazier' && !e.lit) { lightBrazier(e); s.gone = true; break; } } if (!s.gone && boss && boss.st !== 'dead' && hitBox(s, boss)) { s.gone = true; hitBoss(1, sign(s.vx)); } }
      else if (hitBox(p, { x: s.x + 1, y: s.y + 1, w: s.w - 2, h: s.h - 2 }) && !p.inv) { hurt(cx); if (s.kind !== 'wave') s.gone = true; }
    }
    shots = shots.filter(s => !s.gone);
  }

  /* ---------- krok hry ---------- */
  function updWorld() {
    G.time++; G.msg = null; if (G.comboT) G.comboT--; if (G.banner) G.banner--; if (G.toast && --G.toast[1] <= 0) G.toast = null;
    const won = boss && boss.st === 'dead', inp = {}; for (const k of ['l', 'r', 'd']) inp[k] = held.has(k); for (const k of ['d', 'atk', 'thr']) inp[k + 'P'] = pressed.has(k);
    inp.u = held.has('u') || held.has('climb'); inp.jump = held.has('u') || held.has('jump'); inp.jumpP = pressed.has('u') || pressed.has('jump'); inp.hop = pressed.has('jump');
    updPlats(); updPlayer(inp); if (G.state !== 'play') return;
    for (const e of ents) if (!e.gone) updEnt(e); ents = ents.filter(e => !e.gone); updShots();
    if (boss) { p.x = clamp(p.x, ARENA * T, (LW - 1) * T - 12); updBoss(); if (won) p.inv = 2; } else if (p.x > ARENA * T + 26) startBoss();
    if (!boss) Sound.song(zoneAt((p.x + 5) / T).song); updRise(); updHerd(); updTide();
  }
  function updFx() {
    for (const q of parts) { q.life--; q.vy += q.g; q.x += q.vx; q.y += q.vy; } parts = parts.filter(q => q.life > 0);
    for (const q of pops) { q.t--; q.y -= .45; } pops = pops.filter(q => q.t > 0);
    if (G.flash > 0) G.flash -= .06; if (G.fade > 0) G.fade = Math.max(0, G.fade - .03); if (G.shake > 0) G.shake -= .5;
    const dk = zoneAt((p.x + 5) / T).dark || 0; if (G.skyT > 0) G.skyT -= .02; G.dark += (dk - G.dark) * .05;
    let tx = p.x + 5 - VW / 2 + p.dir * 34, ty = p.y - 118; if (boss) { tx = ARENA * T; if (boss.kind === 3) ty -= 30; if (boss.kind === 4) ty = LV.floor * T - 172; } if (p.slam) ty += 14;
    cam.x += (clamp(tx, 0, LW * T - VW) - cam.x) * .075; cam.y += (clamp(ty, 0, LH * T - VH) - cam.y) * (p.vy > 5 ? .2 : .085);
  }
  function step() {
    G.t++; pollPad();
    if (pressed.has('mute')) Sound.toggle();
    const ok = pressed.has('ok') || pressed.has('u') || pressed.has('jump') || pressed.has('atk');
    if (G.state === 'pause') { if (pressed.has('pause') || pressed.has('ok')) G.state = 'play'; }
    else if (G.state === 'play') { if (pressed.has('pause')) G.state = 'pause'; else if (G.stop > 0) { G.stop--; return; /* stisky během zásahu se nezahodí */ } else { updWorld(); updFx(); } }
    else if (G.state === 'dead') { if (G.stop > 0) G.stop--; else { p.vy += .2; p.y += p.vy; p.x += p.vx; updFx(); if (++G.deadT > 95) respawn(); } }
    else if (G.state === 'over') { if (pressed.has('ok')) again(); }
    else if (G.state === 'win') { updFx(); G.winT++; if (G.winT > 200 && ok) { if (G.level < LAST) newGame(G.level + 1, nextCarry()); else again(); } }
    pressed.clear();
  }

  /* ---------- kreslení ---------- */
  function drawSky(sky, cx) { ctx.drawImage(sky.sky, 0, 0); const dy = Math.round((60 - clamp(cam.y, 0, 160)) * .12); for (const [c, f] of sky.layers) { const o = -Math.round(cx * f) % 768; ctx.drawImage(c, o, dy); if (o < 768 - VW) ctx.drawImage(c, o + 768, dy); if (dy < 0) { ctx.drawImage(c, 0, 215, 768, 1, 0, VH + dy, 768, -dy); } } }
  function drawWeather(kind) {
    if (!kind) return; if (kind === 'spore' || kind === 'ash') { for (let i = 0; i < 26; i++) { const sp = .3 + hash(i, 7) * .6, x = ((hash(i, 1) * 500 - cam.x * (.6 + hash(i, 3) * .5) + Math.sin(G.t * .02 + i) * 14) % 400 + 400) % 400 - 8, y = 220 - (hash(i, 2) * 230 + G.t * sp) % 226; ctx.fillStyle = kind === 'ash' ? ['#ffb53a', '#e8622c', '#a88e92'][i % 3] : ['#d8f0a0', '#f0c8d8', '#fff'][i % 3]; ctx.fillRect(x | 0, y | 0, 1 + (i % 4 === 0), 1 + (i % 4 === 0)); } return; }
    if (kind === 'rain') { const w = wind() * 5 - 1; ctx.fillStyle = '#a8b8e8a0'; for (let i = 0; i < 70; i++) { const y = (hash(i, 2) * 230 + G.t * (5 + hash(i, 7) * 3)) % 236 - 10, x = ((hash(i, 1) * 500 - cam.x * .8 + y * w * .2) % 400 + 400) % 400 - 8; for (let k = 0; k < 3; k++) ctx.fillRect(x + k * w * .4 | 0, y + k * 3 | 0, 1, 3); } return; }
    const snow = kind === 'snow'; for (let i = 0; i < (snow ? 60 : 16); i++) { const sp = .4 + hash(i, 7) * .9, x = ((hash(i, 1) * 500 - G.t * sp * (snow ? 1 : .6) - cam.x * (.6 + hash(i, 3) * .5) + Math.sin(G.t * .03 + i) * 10) % 400 + 400) % 400 - 8, y = (hash(i, 2) * 230 + G.t * sp * (snow ? 1 : .7)) % 226 - 5; ctx.fillStyle = snow ? '#f4faff' : ['#f2c14e', '#e98a3c', '#c4562c'][i % 3]; const s = snow ? 1 + (i % 3 === 0) : 2; ctx.fillRect(x | 0, y | 0, snow ? s : (G.t + i * 9) % 30 < 15 ? 3 : 2, s); } }
  function heroSprite() {
    if (G.state === 'dead' || p.hurt) return HERO.hurt[0]; if (boss && boss.st === 'dead' && boss.t > 110 && p.ground && !p.vx) return HERO.win[(G.t >> 3) & 1];
    if (p.swing) return HERO.climb[0];
    if (p.climb) return HERO.climb[(p.run | 0) & 1]; if (p.slam) return HERO.slam[0]; if (p.toss > 5) return HERO.toss[0];
    if (p.atk) return HERO.atk[p.atk < 4 ? 0 : p.atk < 6 ? 1 : p.atk < 10 ? 2 : 3]; if (!p.ground && !p.coyote) return p.vy < 0 ? HERO.jump[0] : HERO.fall[0];
    if (Math.abs(p.vx) > .3) return HERO.run[(p.run * 1.5 | 0) % 6]; return G.t % 170 < 7 ? HERO.blink[0] : HERO.idle[(G.t >> 5) & 1];
  }
  function drawEnt(e, X, Y) {
    if (e.hid) return;
    const x = e.x - X, y = e.y - Y; if (x < -70 || x > VW + 70) return; const cx = x + (e.w || 0) / 2, by = y + (e.h || 0);
    if (e.foe) { let f = 0; const t = e.t; if (e.type === 'ostnac') f = (t >> 3) % 3; else if (e.type === 'skokan') f = e.onG ? 0 : 1; else if (e.type === 'netopyr') f = e.st ? (t >> 2) & 1 : 2; else if (e.type === 'siskar') f = e.st > 65 && e.st < 95 ? 1 : 0; else if (e.type === 'hrebenac') f = [0, 1, 2, 1][(t >> 3) & 3]; else if (['jiskra', 'krtos', 'pavouk', 'maska'].includes(e.type)) f = (t >> 3) & 1; else if (e.type === 'poustevnik') f = e.hide ? 2 : (t >> 3) & 1; else if (e.type === 'jezovka') f = e.st > 82 ? 1 : 0; else if (e.type === 'medujka') f = (e.hot ? 2 : 0) + ((t >> 3) & 1); else if (e.type === 'buren') f = [0, 1, 2, 1][(t >> 3) & 3]; else if (e.type === 'srsen') f = (t >> 1) & 1; else if (e.type === 'plivnik') f = e.st > 72 ? 1 : 0; else if (e.type === 'skvarek') f = (e.hot ? 2 : 0) + ((t >> 3) & 1); else if (e.type === 'kluzoun') f = e.st === 2 ? 2 : (t >> 3) & 1; else f = e.st === 3 ? 0 : (t >> (e.st ? 2 : 4)) % 3;
      if (e.type === 'pavouk' && !e.dead) { ctx.fillStyle = '#c8e8e0'; ctx.fillRect(cx | 0, e.hy - 32 - Y | 0, 1, y - (e.hy - 32 - Y) + 4 | 0); }
      blit(ctx, FOES[e.type][f], cx + (e.st === 1 && (e.type === 'rohal' || e.type === 'kluzoun') ? G.t & 1 : 0), by + 1 + (e.type === 'netopyr' ? 1 : 0), e.dir < 0, e.flash > 2, e.dead ? e.rot : 0); if (e.type === 'hrebenac' && !e.st && !e.dead) blit(ctx, ITEMS.rock, cx, by + 9); return; }
    switch (e.type) {
      case 'food': blit(ctx, FOOD[e.k].s, cx, by + (e.phys ? 0 : Math.round(Math.sin(G.t * .07 + e.x)) - 1)); break;
      case 'bush': blit(ctx, ITEMS.bush[e.used ? 1 : 0], cx, by + 1); break;
      case 'flint': case 'heart': case 'idol': { blit(ctx, ITEMS[e.type], cx, by - 1 + Math.round(Math.sin(G.t * .08 + e.x) * 1.5)); if (e.type === 'idol' && G.t % 10 === 0) part(e.x + rnd(0, 18), e.y + rnd(0, 20), 0, -.4, '#a8f0d8', 24, 1, 0); break; }
      case 'fire': blit(ctx, ITEMS.fire[e.lit ? 1 + (G.t >> 3) % 3 : 0], cx, by + 1); break;
      case 'shroom': blit(ctx, ITEMS.shroom[e.sq ? 1 : 0], cx, by + 1); break;
      case 'swing': { const t = swingTip(e), ax = e.x + 4 - X, ay = e.by - Y; ctx.fillStyle = '#3a2a4a'; ctx.fillRect(ax - 34 | 0, ay - 5 | 0, 68, 7); ctx.fillStyle = '#5fd09a'; ctx.fillRect(ax - 34 | 0, ay - 6 | 0, 68, 2); for (let i = 0; i <= 56; i++) { const q = i / 56; ctx.fillStyle = i % 4 ? '#4f9a6a' : '#8fe8b0'; ctx.fillRect(ax + (t.x - X - ax) * q - 1 | 0, ay + (t.y + 6 - Y - ay) * q | 0, i % 9 ? 2 : 5, 3); } ctx.fillStyle = '#f4a8ff'; ctx.fillRect(t.x - X - 2 | 0, t.y - Y + 5 | 0, 5, 4); break; }
      case 'brazier': blit(ctx, ITEMS.brazier[e.lit ? 1 + (G.t >> 3 & 1) : 0], cx, by + 1); break;
      case 'rune': if (e.on && !(e.blink && G.t >> 2 & 1)) blit(ctx, ITEMS.rune, x, y); else if (!e.on) { ctx.fillStyle = '#7ff0d850'; for (let i = 0; i < 6; i++) ctx.fillRect(x + i * 8 + 2 | 0, y | 0, 4, 1); } break;
      case 'fball': if (e.up) blit(ctx, ITEMS.fire2, cx, by + 2, false, false, 0, 1, e.vy < 0 ? 1.15 : 1); break;
      case 'geyser': { const b = e.by - Y, q = e.on ? 1 : 0; ctx.fillStyle = '#4a3432'; ctx.fillRect(cx - 11 | 0, b - 3 | 0, 22, 4); ctx.fillStyle = '#c8a890'; ctx.fillRect(cx - 9 | 0, b - 4 | 0, 18, 2); if (q) for (let i = 0; i < 23; i++) { const w = 5 + i * .35 + Math.sin(G.t * .5 + i) * 1.5; ctx.fillStyle = (i + (G.t >> 1)) % 3 ? '#bfe8ecb0' : '#ffffffd0'; ctx.fillRect(cx - w | 0, b - 6 - i * 4 | 0, w * 2 | 0, 4); } break; }
      case 'sign': blit(ctx, ITEMS.sign, cx, by + 1); break;
      case 'stala': blit(ctx, ITEMS.stala, x + (e.t && e.t < 24 ? (G.t >> 1 & 1) * 2 - 1 : 0), y + 27); break;
      case 'plat': if (e.r) { const hx = e.hx - X, hy = e.hy + 4 - Y, mx = x + 24, my = y + 4; for (let i = 0; i <= 14; i++) { ctx.fillStyle = i % 2 ? '#b0a088' : '#e8dcc0'; ctx.fillRect(hx + (mx - hx) * i / 14 - 1 | 0, hy + (my - hy) * i / 14 - 1 | 0, 4, 4); } ctx.fillStyle = INK; ctx.fillRect(hx - 6 | 0, hy - 6 | 0, 12, 12); ctx.fillStyle = '#fff8e4'; ctx.fillRect(hx - 5 | 0, hy - 5 | 0, 10, 10); blit(ctx, ITEMS.bone, x, y); } else blit(ctx, ITEMS.raft, x, y); break;
      case 'bub': ctx.globalAlpha = .8; blit(ctx, ITEMS.bub, x, y + (p.on === e ? 1 : 0)); ctx.globalAlpha = 1; break;
      case 'crumb': blit(ctx, ITEMS.crumb, x + (e.t && e.t < 32 ? G.t % 3 - 1 : 0), y); break;
    }
  }
  function lavaCell(a, b, x, top, h = T) {
    ctx.fillStyle = '#c8401f'; ctx.fillRect(a, b + (top ? 3 : 0), T, h - (top ? 3 : 0)); ctx.fillStyle = '#e8622c'; const o = (x * 7 + (G.t >> 4)) % 12; ctx.fillRect(a + o, b + 8, 5, 2); ctx.fillRect(a + (o + 6) % 12, b + 12, 3, 2);
    if (top) for (let i = 0; i < T; i += 2) { const q = Math.round(Math.sin((x * T + i) * .11 + G.t * .035) * 1.6); ctx.fillStyle = '#ff8f36'; ctx.fillRect(a + i, b + 2 + q, 2, 4); ctx.fillStyle = '#ffe28a'; ctx.fillRect(a + i, b + 1 + q, 2, 2); }
  }
  function drawSkvar(X, Y) {
    const b = boss, F = LV.floor * T, x0 = b.vx, y0 = F + 20, mx = x0 + (b.hx - x0) * .2, my = Math.min(b.hy, F - 50) - 26, s = b.st === 'dead' ? (G.t & 2) - 1 : 0;
    for (let i = 0; i < 10; i++) { const q = i / 10, r = 1 - q, x = r * r * x0 + 2 * r * q * mx + q * q * b.hx, y = r * r * y0 + 2 * r * q * my + q * q * b.hy; blit(ctx, SKVAR.seg[(i + (G.t >> 3)) & 1], x - X + Math.sin(G.t * .08 + i) * 2 * r + s, y - Y, b.dir < 0, b.flash > 2); }
    if (b.st === 'lunge0' && G.t >> 2 & 1) { ctx.fillStyle = '#ffe28a'; ctx.fillRect(b.tx - X - 20 | 0, F - Y - 2, 40, 2); }
    blit(ctx, SKVAR.head[b.st === 'dizzy' || b.st === 'dead' ? 2 : ['spit', 'lunge0', 'lunge', 'quake'].includes(b.st) ? 1 : 0], b.hx - X + s, b.hy - Y, b.dir < 0, b.flash > 2);
    if (b.st === 'dizzy') for (let i = 0; i < 4; i++) { const a = G.t * .09 + i * TAU / 4; ctx.fillStyle = '#ffe28a'; ctx.fillRect(b.hx - X + Math.cos(a) * 20 | 0, b.hy - Y - 30 + Math.sin(a) * 5 | 0, 3, 3); }
  }
  function drawWorld() {
    const sh = G.shake > 0 ? G.shake * .35 : 0, X = Math.round(clamp(cam.x + rnd(-sh, sh), 0, LW * T - VW)), Y = Math.round(clamp(cam.y + rnd(-sh, sh), 0, LH * T - VH)), weather = zoneAt((X + VW / 2) / T).wx, sky = LV.skies.filter(q => X >= q[0] * T).pop()[1];
    if (G.sky !== sky) { G.sky0 = G.sky; G.sky = sky; G.skyT = G.sky0 ? 1 : 0; }
    drawSky(paintSky(G.sky), X); if (G.skyT > 0) { ctx.globalAlpha = G.skyT; drawSky(paintSky(G.sky0), X); ctx.globalAlpha = 1; } ctx.drawImage(art.back, X, Y, VW, VH, 0, 0, VW, VH);
    for (const e of ents) if (!e.foe && (e.type === 'bush' || e.type === 'sign' || e.type === 'stala')) drawEnt(e, X, Y);
    if (boss && boss.kind === 2 && !boss.hide) drawSkvar(X, Y);
    ctx.drawImage(art.front, X, Y, VW, VH, 0, 0, VW, VH);
    for (const e of ents) if (!(e.type === 'bush' || e.type === 'sign' || e.type === 'stala')) drawEnt(e, X, Y);
    if (G.herd !== null && (!G.herdDone || G.herd > X - 90)) for (let i = 4; i >= 0; i--) { const hx = G.herd - i * 34 - 14; let gy = 0; for (let y = 15; y < 30 && !gy; y++) if (solidV(cell(L.g, hx / T | 0, y)) && !solidV(cell(L.g, hx / T | 0, y - 1))) gy = y * T; blit(ctx, TURON[G.herdDone || G.herd >= LV.chase.end - 30 ? 0 : 1 + ((G.t >> 2) + i) % 2], hx - X, (gy || 23 * T) - Y + 1 - Math.abs(Math.sin(G.t * .2 + i)) * 4); }
    if (boss && boss.kind === 4 && !boss.hide) { const b = boss, off = ['dizzy', 'sink', 'dead', 'rise'].includes(b.st), hot = b.st === 'shock' || (b.st === 'shock0' && b.t > 14 && G.t >> 2 & 1); if (b.st === 'shock') for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = b.r + (i + (G.t >> 1)) % 3 * 4; ctx.fillStyle = i % 2 ? '#ffe860' : '#c8fff8'; ctx.fillRect(b.hx - X + Math.cos(a) * q - 2 | 0, b.hy - Y + Math.sin(a) * q - 2 | 0, 4, 4); } blit(ctx, MEDURA[off ? 4 : hot ? 3 : [0, 1, 0, 2][(G.t >> 4) & 3]], b.hx - X + (b.st === 'dead' ? (G.t & 2) - 1 : 0), b.hy - Y + 6, false, b.flash > 2); if (b.st === 'dizzy') for (let i = 0; i < 4; i++) { const a = G.t * .09 + i * TAU / 4; ctx.fillStyle = '#ffe28a'; ctx.fillRect(b.hx - X + Math.cos(a) * 26 | 0, b.hy - Y - 42 + Math.sin(a) * 5 | 0, 3, 3); } }
    if (boss && boss.kind === 3 && !boss.hide) { const b = boss, d = b.st === 'dizzy' || b.st === 'dead', f = d ? 3 : b.st === 'drop' ? 0 : b.st === 'swoop' ? 1 : [0, 1, 2, 1][(G.t >> (b.st === 'gust' ? 2 : 3)) & 3]; if (b.st === 'drop0' && G.t >> 2 & 1) { ctx.fillStyle = '#ffe28a'; ctx.fillRect(b.hx - X - 24 | 0, LV.floor * T - Y - 2, 48, 2); } if ((b.st === 'swoop0' || b.st === 'turn') && G.t >> 2 & 1) text(ctx, '!', b.hx - X, b.hy - Y - 58, '#ffe28a', .5, 2); blit(ctx, VICHRAVA[f], b.hx - X + (b.st === 'dead' ? (G.t & 2) - 1 : 0), b.hy - Y + 2, false, b.flash > 2); if (b.st === 'dizzy') for (let i = 0; i < 4; i++) { const a = G.t * .09 + i * TAU / 4; ctx.fillStyle = '#ffe28a'; ctx.fillRect(b.hx - X + Math.cos(a) * 20 | 0, b.hy - Y - 34 + Math.sin(a) * 5 | 0, 3, 3); } }
    if (boss && !boss.kind && !boss.hide) { const b = boss, x = b.x + b.w / 2 - X, y = b.y + b.h - Y + 1, k = { roar: 'roar', throw: 'roar', think: 'idle', charge0: 'ready', charge: 'walk', dizzy: 'dizzy', leap0: 'ready', leap: 'jump', dead: 'dizzy' }[b.st], f = BOSS[k]; blit(ctx, f[(k === 'walk' ? b.run : G.t / 12 | 0) % f.length | 0], x + (b.st === 'charge0' || b.st === 'dead' ? (G.t & 2) - 1 : 0), y, b.dir < 0, b.flash > 2); if (b.st === 'dizzy') for (let i = 0; i < 4; i++) { const a = G.t * .09 + i * TAU / 4; ctx.fillStyle = '#ffe28a'; ctx.fillRect(x + b.dir * 26 + Math.cos(a) * 18 | 0, y - 62 + Math.sin(a) * 5 | 0, 3, 3); } }
    if (G.state === 'dead' || !(p.inv && G.t >> 2 & 1)) { const s = heroSprite(); blit(ctx, s, p.x + 5 - X, p.y + 24 - Y, p.dir < 0); }
    if (p.atk >= 5 && p.atk <= 9) { const a = p.atk - 5, cx = p.x + 5 - X + p.dir * 4, cy = p.y + 9 - Y; ctx.fillStyle = a < 3 ? '#fff6d8' : '#ffd98a'; for (const ar of ZBRAN.arcs) for (let i = 0; i < 14; i++) { const an = -1.5 + i * .17; if (ZBRAN.glitter) ctx.fillStyle = ZBRAN.cols[(i + a) % 3]; if (i / 14 * 5 < a + 2) ctx.fillRect(cx + Math.cos(an) * ar * p.dir | 0, cy + Math.sin(an) * ar | 0, 1 + i / 5 | 0, 1 + i / 5 | 0); } }
    for (const s of shots) { const x = s.x + s.w / 2 - X, y = s.y + s.h - Y; if (s.kind === 'wave') { const h = 12 + (G.t & 3); for (let i = 0; i < 5; i++) { ctx.fillStyle = LV.id === 2 ? (i % 2 ? '#e8622c' : '#ffd35c') : LV.id === 3 ? (i % 2 ? '#6f7ce0' : '#8fe8ff') : i % 2 ? '#a8dcf0' : '#fff'; const q = h * (1 - Math.abs(i - 2) * .3); ctx.fillRect(x - 8 + i * 3 | 0, y - q | 0, 3, q | 0); } } else if (s.kind === 'tent') { const b = LV.floor * T - Y, q = s.t - s.delay; if (q < 0) { ctx.fillStyle = G.t >> 2 & 1 ? '#ff9cc0' : '#ffe28a'; ctx.fillRect(x - 9 | 0, b - 2, 18, 2); } else { const h = 74 * Math.min(1, q / 5, (31 - q) / 6); for (let i = 0; i < h; i += 3) { const w = 12 * (1 - i / 92), o = Math.sin(i * .09 + G.t * .25) * 3 * i / 74; ctx.fillStyle = INK; ctx.fillRect(x - w / 2 + o - 1 | 0, b - i - 3 | 0, w + 2 | 0, 3); ctx.fillStyle = i % 12 < 3 ? '#ffc8d8' : '#d85c98'; ctx.fillRect(x - w / 2 + o | 0, b - i - 3 | 0, w | 0, 3); } } } else if (s.kind === 'bolt') { const b = LV.floor * T - Y; if (s.t < s.delay) { ctx.fillStyle = G.t >> 2 & 1 ? '#8fe8ff' : '#ffe28a'; ctx.fillRect(x - 7 | 0, b - 2, 14, 2); } else for (let i = 0; i < 48; i++) { const q = Math.sin(i * 1.7 + s.x) * 5; ctx.fillStyle = '#8fe8ff'; ctx.fillRect(x + q - 3 | 0, b - i * 4 - 4, 6, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x + q - 1 | 0, b - i * 4 - 4, 2, 4); } } else if (s.kind === 'feather') blit(ctx, ITEMS.feather, x, y + 6, s.vx < 0, false, -s.vx * .25); else if (s.kind === 'flame') blit(ctx, ITEMS.flame[G.t >> 3 & 1], x, y + 1); else if (s.kind === 'ice') { if (s.t < s.delay) { ctx.fillStyle = G.t >> 2 & 1 ? '#e8524a' : '#ffe28a'; ctx.fillRect(x - 6 | 0, LV.floor * T - Y - 2, 12, 2); } else blit(ctx, ITEMS.ice, x, y); } else blit(ctx, ITEMS[s.kind], x, y + 2, s.vx < 0, false, s.kind === 'spine' ? 0 : s.t * .25); }
    // voda
    const x0 = X / T | 0, y0 = Y / T | 0; for (let y = y0; y <= y0 + 14; y++) for (let x = x0; x <= x0 + 24; x++) if (cell(L.g, x, y) === WATER) { const a = x * T - X, b = y * T - Y; ctx.globalAlpha = .78; ctx.fillStyle = '#2c5f6e'; const topW = cell(L.g, x, y - 1) !== WATER; ctx.fillRect(a, b + (topW ? 4 : 0), T, topW ? 12 : T); ctx.globalAlpha = 1; if (topW) for (let i = 0; i < T; i += 2) { const q = Math.round(Math.sin((x * T + i) * .13 + G.t * .05) * 1.5); ctx.fillStyle = '#3f8a93'; ctx.fillRect(a + i, b + 3 + q, 2, 3); ctx.fillStyle = '#a8e0d8'; ctx.fillRect(a + i, b + 2 + q, 2, 1); } }
    const seas = (LV.tides || []).map(q => [q.x0, q.x1, tideY(q)]); if (G.flood !== null) seas.push([ARENA, LW - 2, G.flood]);
    for (const [a, z, sy] of seas) for (let x = Math.max(a, x0); x <= Math.min(z, x0 + 24); x++) for (let y = Math.max(y0, sy / T | 0); y <= y0 + 14; y++) { if (solidV(cell(L.g, x, y))) break; const top = y === (sy / T | 0), b = (top ? sy : y * T) - Y; ctx.globalAlpha = .62; ctx.fillStyle = '#2878a0'; ctx.fillRect(x * T - X, b, T, (y + 1) * T - Y - b); ctx.globalAlpha = 1; if (top) for (let i = 0; i < T; i += 2) { const q = Math.round(Math.sin((x * T + i) * .12 + G.t * .06) * 1.6); ctx.fillStyle = '#e8ffff'; ctx.fillRect(x * T + i - X, b + q | 0, 2, 2); ctx.fillStyle = '#68c8d8'; ctx.fillRect(x * T + i - X, b + 2 + q | 0, 2, 2); } }
    for (let y = y0; y <= y0 + 14; y++) for (let x = x0; x <= x0 + 24; x++) if (cell(L.g, x, y) === LAVA) lavaCell(x * T - X, y * T - Y, x, cell(L.g, x, y - 1) !== LAVA);
    if (G.rise !== null) { const ly = G.rise - Y; for (let x = Math.max(x0, 157); x <= Math.min(x0 + 24, LV.rise.x1); x++) for (let y = Math.max(y0, G.rise / T | 0); y <= y0 + 14; y++) { const v = cell(L.g, x, y); if (y > 31 || solidV(v) || (x <= LV.rise.gx && y > 20)) continue; if (y === (G.rise / T | 0)) lavaCell(x * T - X, ly, x, true, (y + 1) * T - G.rise); else lavaCell(x * T - X, y * T - Y, x, false); } }
    for (const q of parts) { ctx.fillStyle = q.col; ctx.fillRect(q.x - X | 0, q.y - Y | 0, q.s, q.s); }
    if (weather === 'rain' && !boss && G.t % 520 === 0) { G.flash = 1; play('thunder'); } if (G.flash > 0) { ctx.fillStyle = `rgba(200,215,255,${G.flash * .22})`; ctx.fillRect(0, 0, VW, VH); }
    if (G.dark < .3) drawWeather(weather);
    if (G.dark > .02) { // tma v jeskyni s kužely světla
      sc.globalCompositeOperation = 'source-over'; sc.clearRect(0, 0, VW, VH); sc.fillStyle = `rgba(10,7,24,${G.dark})`; sc.fillRect(0, 0, VW, VH); sc.globalCompositeOperation = 'destination-out'; sc.fillStyle = 'rgba(0,0,0,.34)';
      const glow = (x, y, r) => { if (x < -r || x > VW + r) return; for (let i = 0; i < 4; i++) { sc.beginPath(); sc.arc(x, y, r * (1 - i * .2), 0, TAU); sc.fill(); } }; const fl = Math.sin(G.t * .2) * 1.5;
      glow(p.x + 5 - X, p.y + 8 - Y, 82 + fl); for (const k of L.crystals) glow(k.x - X, k.y - 8 - Y, 36 + Math.sin(G.t * .04 + k.x) * 3); for (const e of ents) if (e.type === 'brazier') glow(e.cx - X, e.y + 8 - Y, e.lit ? 90 : 34); else if (e.type === 'bub' && e.on) glow(e.x + 16 - X, e.y + 14 - Y, 26); else if (e.type === 'medujka') glow(e.x + 10 - X, e.y + 10 - Y, e.hot ? 48 : 26); else if (e.type === 'rune') glow(e.x + 24 - X, e.y + 4 - Y, 34); else if (e.type === 'idol') glow(e.x + 9 - X, e.y + 11 - Y, 30); 
      for (let y = y0; y <= y0 + 14; y++) for (let x = x0 - 1; x <= x0 + 25; x += 2) if (cell(L.g, x, y) === LAVA && cell(L.g, x, y - 1) !== LAVA) glow(x * T - X + 8, y * T - Y, 44 + Math.sin(G.t * .05 + x) * 4);
      sc.fillStyle = '#000'; if (G.rise !== null) sc.fillRect(157 * T - X, G.rise - Y - 4, (LV.rise.x1 - 156) * T, VH); sc.fillStyle = 'rgba(0,0,0,.34)'; if (G.rise !== null) for (let i = 1; i < 5; i++) sc.fillRect(157 * T - X, G.rise - Y - i * 16, (LV.rise.x1 - 156) * T, i * 16);
      sc.fillStyle = '#000'; let from = 0; for (const z of LV.zones) { if (!z.dark) sc.fillRect(from * T - X, 0, (z.to + 1 - from) * T, VH); from = z.to + 1; }
      ctx.drawImage(shade, 0, 0);
    }
    for (const q of pops) text(ctx, q.s, q.x - X, q.y - Y, q.col, .5);
  }
  const panel = (x, y, w, h) => { ctx.fillStyle = '#1b1424e6'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#c98f3a'; ctx.fillRect(x + 2, y + 2, w - 4, 1); ctx.fillRect(x + 2, y + h - 3, w - 4, 1); ctx.fillRect(x + 2, y + 2, 1, h - 4); ctx.fillRect(x + w - 3, y + 2, 1, h - 4); };
  function drawHud() {
    for (let i = 0; i < p.max; i++) blit(ctx, i < p.hp ? ITEMS.heart : ITEMS.heart0, 13 + i * 15, 19);
    blit(ctx, FOOD[4].s, 88, 21); text(ctx, G.food + '/' + G.total, 101, 9); blit(ctx, ITEMS.flint, 150, 19); text(ctx, G.flints, 159, 9);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = INK; ctx.fillRect(183 + i * 10, 7, 8, 11); ctx.fillStyle = i < G.idols ? '#5fe0c0' : '#4a3a50'; ctx.fillRect(184 + i * 10, 8, 6, 9); }
    text(ctx, '×' + Math.max(0, G.lives), 232, 9, '#8ff0a8'); text(ctx, String(G.score).padStart(6, '0'), VW - 8, 9, '#ffe28a', 1); if (Sound.muted) text(ctx, 'ZTLUMENO', VW - 8, 22, '#b9b2b5', 1);
    if (boss && boss.st !== 'dead') { text(ctx, LV.bossName, VW / 2, 190, '#f6e9cf', .5); ctx.fillStyle = INK; ctx.fillRect(91, 200, 202, 8); ctx.fillStyle = '#4a2a3a'; ctx.fillRect(92, 201, 200, 6); ctx.fillStyle = boss.hp <= boss.max / 2 ? '#f0803a' : '#d8433a'; ctx.fillRect(92, 201, 200 * boss.hp / boss.max, 6); ctx.fillStyle = '#ffb0a0'; ctx.fillRect(92, 201, 200 * boss.hp / boss.max, 1); }
    if (G.msg) { const w = Math.max(...G.msg.map(s => s.length)) * 6 + 22; panel(VW / 2 - w / 2 | 0, 32, w, 38); G.msg.forEach((s, i) => text(ctx, s, VW / 2, 42 + i * 13, '#f6e9cf', .5)); }
    else if (G.toast) text(ctx, G.toast[0], VW / 2, 42, '#a8f0d8', .5);
    if (G.banner > 0 && !G.msg) { const o = G.banner > 170 ? (G.banner - 170) * 9 : G.banner < 25 ? (G.banner - 25) * 12 : 0; text(ctx, LV.id + '. KOLO', VW / 2 + o, 70, '#ffe28a', .5); text(ctx, LV.name, VW / 2 - o, 86, '#fff', .5, 2); }
  }
  function drawWin() {
    const t = G.winT, pct = Math.round(G.food / G.total * 100); panel(72, 22, 240, 172); text(ctx, LV.winTitle, VW / 2, 34, '#ffe28a', .5, 2);
    const rows = [['JÍDLO', `${G.food}/${G.total} (${pct}%)`], ['TOTEMY', G.idols + '/3'], ['PŘÍŠERY', G.kills], ['ČAS', `${G.time / 3600 | 0}:${String((G.time / 60 | 0) % 60).padStart(2, '0')}`], ['BONUS', G.bonus], ['SKÓRE', G.score]];
    rows.forEach(([a, b], i) => { if (t > 20 + i * 18) { text(ctx, a, 92, 62 + i * 14, '#c9b8c0'); text(ctx, b, 292, 62 + i * 14, i === 5 ? '#ffe28a' : '#fff', 1); } });
    if (t > 145) { const r = (pct >= 90) + (pct >= 60) + (G.idols === 3); text(ctx, ['DOBRÁ PRÁCE!', 'VÝBORNĚ!', 'SKVĚLE!', 'ÚPLNĚ NEJLEPŠÍ!'][r], VW / 2, 152, ['#d8a070', '#d8e0e8', '#ffcf3d', '#7ff0d8'][r], .5, 2); }
    if (t > 200 && G.t >> 5 & 1) text(ctx, (isTouch() ? 'ŤUKNI: ' : 'ENTER: ') + (G.level < LAST ? 'DALŠÍ KOLO' : DOMA ? 'ZPÁTKY DOMŮ' : 'HRÁT ZNOVU'), VW / 2, 201, '#fff', .5);
  }
  function draw() {
    ctx.imageSmoothingEnabled = false;
    drawWorld(); if (G.state !== 'win') drawHud(); else drawWin();
    if (G.fade > 0) { ctx.fillStyle = `rgba(18,14,24,${G.fade})`; ctx.fillRect(0, 0, VW, VH); }
    if (G.state === 'pause') { ctx.fillStyle = '#120e18aa'; ctx.fillRect(0, 0, VW, VH); text(ctx, 'PAUZA', VW / 2, 80, '#ffe28a', .5, 3); text(ctx, isTouch() ? 'ŤUKNI: POKRAČOVAT' : 'P: POKRAČOVAT', VW / 2, 120, '#fff', .5); }
    if (G.state === 'over') { ctx.fillStyle = '#120e18cc'; ctx.fillRect(0, 0, VW, VH); text(ctx, 'KONEC HRY', VW / 2, 70, '#e8624a', .5, 3); text(ctx, 'SKÓRE ' + G.score, VW / 2, 112, '#ffe28a', .5); text(ctx, (isTouch() ? 'ŤUKNI DO OBRAZU: ' : 'ENTER: ') + (DOMA ? 'ZPÁTKY DOMŮ' : 'HRÁT ZNOVU'), VW / 2, 134, '#fff', .5); }
  }
  function fit() { const s = Math.min(innerWidth / VW, innerHeight / VH), k = s >= 2 && !isTouch() ? Math.floor(s * 2) / 2 : s; canvas.style.width = VW * k + 'px'; canvas.style.height = VH * k + 'px'; }
  if (matchMedia('(pointer:coarse)').matches) root.classList.add('touch');
  addEventListener('resize', fit); fit();
  if (PARAM.get('zvuk') === '0') Sound.toggle();
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { }
  let last = 0, acc = 0, auto = true;
  function frame(t) { requestAnimationFrame(frame); if (!auto) return; acc += Math.min(100, t - last); last = t; while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; } draw(); }
  withHero(() => {
    const kolo = DOMA ? 0 : +PARAM.get('kolo'); // jen na zkoušku: index.html?kolo=4
    if (kolo >= 1 && kolo <= LAST) newGame(kolo); else if (old && old.carry && old.level >= 1 && old.level <= LAST) newGame(old.level, old.carry, old.gone, old.drops); else newGame();
    requestAnimationFrame(t => { last = t; frame(t); });
  });
  /* háček pro testy a ladění z konzole */
  return { G, held, pressed, step, draw, newGame, get p() { return p; }, get L() { return L; }, get ents() { return ents; }, set ents(v) { ents = v; }, get boss() { return boss; }, get shots() { return shots; }, cam, manual() { auto = false; } };
})();
