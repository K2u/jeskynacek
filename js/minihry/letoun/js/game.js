'use strict';
const $ = id => document.getElementById(id), cv = $('c'), cx = cv.getContext('2d'), stage = $('stage');
const W = 320; let H = 240;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => Math.round(n).toLocaleString('cs-CZ');
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
function rng(s) { return () => hash(s++, 17, 5); }

/* ---------- profil ---------- */
// Spuštěno z Jeskyňáčka (?profil=…): vlastní uložený profil, konec hry se hlásí ven a nová hra se bere až s další konzolí.
const PARAM = new URLSearchParams(location.search), DOMA = PARAM.get('profil');
const ohlas = (co, mise) => { if (DOMA) parent.postMessage({ letoun: co, mise }, '*'); };
const KEY = DOMA ? 'srsen-' + DOMA : 'srsen-profil-1';
try { localStorage.removeItem('srsen-profil-test'); } catch { } // úklid po zrušeném zkušebním režimu
const fresh = () => ({ money: 12000, hull: 100, own: {}, sel: null, next: 0, cur: 0, kills: 0, body: 0, seed: rnd(900) | 0 });
let prof = null;
try { prof = JSON.parse(localStorage.getItem(KEY)); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prof)); } catch { } };

// Body do rekordu v Jeskyňáčkovi: za každý sestřelený cíl podle jeho ceny. Připíšou se po misi, i po prohrané.
const bodyZa = e => Math.round(e.F.cash / 50), bodu = () => (prof.body || 0) + G.body;
// Smrt je konečná, pokud nečeká náhradní letoun. Ten přichází bez výbavy, účet a postup zůstávají.
function afterDeath() {
  const n = prof.own.letoun || 0; if (!n) return fresh();
  return { ...prof, body: bodu(), hull: 100, sel: null, own: n > 1 ? { letoun: n - 1 } : {} };
}

/* ---------- stav ---------- */
let mode = 'hangar', G = null, terrain = null, scroll = 0, time = 0;
const keys = new Set(), ptr = { on: false, x: 160, y: 190 };
const heading = (vx, vy) => Math.atan2(vx, -vy);

function startMission(i) {
  const M = MISSIONS[i], D = DIFF, r = rng(1000 + i * 77);
  setFoes(i); terrain = makeTerrain(i, 11 + i * 13 + (prof.seed || 0) * 10); // každá nová hra má jiný terén
  const ev = []; let t = 2.5;
  while (t < M.len) { // vlny houstnou ke konci mise
    const k = t / M.len, type = M.air[Math.min(M.air.length - 1, r() * (1 + k * M.air.length) | 0)], mir = r() < .5, e = { t, type, mir };
    if (type === 'dart' || type === 'hunter') { const ps = ['ess','side','dive','turn']; if (i >= 3) ps.push('back'); e.path = ps[r() * ps.length | 0]; e.n = (type === 'dart' ? 4 : 2) + (r() * (1 + i * .35) | 0); }
    else e.n = type === 'kami' ? 3 + (i >> 1) : type === 'rotor' ? 1 + (r() * (1.6 + i * .2) | 0) : 1;
    e.x = .2 + r() * .6; ev.push(e); t += (type === 'bomber' ? 4.2 : 3.1) - k * .9 - i * .06;
  }
  const gr = [], bases = BASES.filter((_, k) => (k + i) % 3); let s = 60; const end = M.len * 34;
  while (s < end) {
    const B = bases[r() * bases.length | 0], left = r() < .5, row = -s, mid = roadX(((row % TL) + TL) % TL);
    const cxx = mid > 160 ? 55 + r() * 20 : 265 - r() * 20;
    for (const [type, dx, dy] of B) gr.push({ s: s - dy, type: M.set[type], x: clamp(cxx + dx, 16, 304) });
    if (i && r() < .65) for (let q = 0; q < 2 + (i > 4); q++) gr.push({ s: s + 50 + q * 26, type: M.set.M, road: 1 });
    s += 120 - i * 4 + r() * 50;
  }
  gr.sort((a, b) => a.s - b.s);
  scroll = 0;
  const sh = (prof.own.stit || 0) * 50;
  G = { i, M, D, ev, gr, t: 0, hpk: D.hp * (1 + i * .16), foes: [], shots: [], bul: [], fx: [], parts: [], drops: [], decals: [], clouds: [], arcs: [], earn: 0, body: 0, kills: 0, total: 0, seen: 0, shake: 0, flash: 0, boss: null, warn: 0, done: 0, dead: 0, pay: i < prof.next ? .5 : 1,
    p: { x: 160, y: H + 30, vx: 0, hull: prof.hull, sh, shMax: sh, inv: 2.5, hurt: 9, cd: 0, cdF: 0, cdV: 0, cdS: 0, bank: 0, intro: 1 } };
  ptr.x = 160; ptr.y = H * .78; keys.clear();
  mode = 'fly'; radio('Mise ' + (i + 1) + ': ' + M.n); Snd.music('fly'); uiFly();
}
let radioT = 0; function radio(s, d = 3) { $('radio').textContent = s; radioT = d; }

/* ---------- pomocné efekty ---------- */
function boom(x, y, n, ground) {
  G.fx.push({ x, y, n, t: 0, g: ground }); Snd.play('boom' + n); if (!calm) G.shake = Math.max(G.shake, [0, 2, 6][n]);
  for (let i = 0; i < [5, 12, 30][n]; i++) { const a = rnd(TAU), v = rnd(20, 60 + n * 40); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.3, .9), c: ['#ffe27a','#ff8a1e','#5a4a44','#d8cdb8'][rnd(4) | 0], s: rnd() < .3 ? 2 : 1 }); }
}
const spark = (x, y, c = '#fff3b0') => { for (let i = 0; i < 2; i++) G.parts.push({ x, y, vx: rnd(-50, 50), vy: rnd(-60, 20), t: .15, c, s: 1 }); };
function bullet(x, y, a, v, dmg = 9) { if (G.bul.length < 260) G.bul.push({ x, y, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, dmg }); }
const toP = (x, y) => heading(G.p.x - x, G.p.y - y);
function fireFoe(e, kind) {
  const a = toP(e.x, e.y), v = 88 + G.i * 6; Snd.play('shoot');
  if (kind === 'aim') bullet(e.x, e.y, a, v);
  else if (kind === 'twin') { bullet(e.x - 7, e.y + 6, a, v + 12); bullet(e.x + 7, e.y + 6, a, v + 12); }
  else if (kind === 'fan') for (let i = -1; i < 2; i++) bullet(e.x, e.y, a + i * .32, v - 14);
  else if (kind === 'wall') for (const d of [-20, -7, 7, 20]) bullet(e.x + d, e.y + 10, Math.PI + d * .012, v);
}
function addFoe(type, x, y, o = {}) {
  const F = FOE[type], e = { type, F, x, y, hp: F.hp * G.hpk, r: F.r, t: 0, cd: rnd(.5, 1.4) * (F.fire || 1), hit: 0, a: Math.PI, ...o }; e.max = e.hp;
  G.foes.push(e); if (!o.minion) G.total++; return e;
}
function spawn(e) {
  const mx = v => e.mir ? 1 - v : v;
  if (e.path) { for (let i = 0; i < e.n; i++) addFoe(e.type, -50, -50, { path: PATHS[e.path].map(p => [mx(p[0]) * W, p[1] * H]), u: 0, wait: i * .32 }); if (e.path === 'back' && prof.own.zamer) { radio('Pozor, jdou zezadu!', 1.6); Snd.play('alarm'); } }
  else for (let i = 0; i < e.n; i++) addFoe(e.type, clamp(e.x * W + (i - (e.n - 1) / 2) * 56, 24, W - 24), -24 - i * 16, { ph: i * 2, hold: rnd(.16, .34) });
}
function spline(P, u) {
  const n = P.length - 1, q = clamp(u, 0, .9999) * n, i = q | 0, t = q - i, p = k => P[clamp(k, 0, n)];
  const f = c => { const a = p(i-1)[c], b = p(i)[c], d = p(i+1)[c], e = p(i+2)[c]; return .5 * (2*b + (d-a)*t + (2*a-5*b+4*d-e)*t*t + (3*b-a-3*d+e)*t*t*t); };
  return [f(0), f(1)];
}
function kill(e) {
  e.dead = true; G.kills++; G.body += bodyZa(e); const c = e.F.cash * .55 * G.pay * (1 + G.i * .07); G.earn += c;
  boom(e.x, e.y, e.r > 13 ? 1 : 0, e.F.g); if (e.r > 20) { boom(e.x - 16, e.y + 4, 1); boom(e.x + 16, e.y - 4, 1); }
  if (e.F.g) G.decals.push({ x: e.x, y: e.y });
  if (e.F.blast) for (const o of G.foes) if (!o.dead && o.F.g && Math.hypot(o.x - e.x, o.y - e.y) < 52) o.fuse = .18;
  // od 4. mise může z letadel vypadnout Tříšť, z velkých častěji
  if (G.i >= 3 && !e.F.g && rnd() < (e.r > 13 ? .06 : .008)) { G.drops.push({ x: e.x, y: e.y, k: 'bomb' }); return; }
  const q = rnd(); if (q < (e.F.small ? .5 : .09)) G.drops.push({ x: e.x, y: e.y, k: 'crate' }); else if (q > .965) G.drops.push({ x: e.x, y: e.y, k: 'repair' }); else if (q > .93 && G.p.shMax) G.drops.push({ x: e.x, y: e.y, k: 'cell' });
}
function hurtFoe(e, d) { if (e.dead) return; e.hp -= d; e.hit = .05; if (e.hp <= 0) e === G.boss ? bossDown() : kill(e); }
function hurt(d) {
  const p = G.p; if (p.inv > 0 || G.done || G.dead) return; d *= G.D.dmg * Math.min(1, .55 + G.i * .07); p.hurt = 0;
  if (p.sh > 0) { const k = Math.min(p.sh, d); p.sh -= k; d -= k; p.ring = .25; Snd.play('shield'); }
  if (d > 0) { p.hull -= d; p.red = .25; Snd.play('hurt'); if (!calm) G.shake = Math.max(G.shake, 4); }
  if (p.hull <= 0) { p.hull = 0; G.dead = .01; G.after = afterDeath(); if (!prof.own.letoun) ohlas('konec', bodu()); try { localStorage.setItem(KEY, JSON.stringify(G.after)); } catch { } boom(p.x, p.y, 2); radio('', 0); }
}
function trist() {
  if (!G || !(prof.own.trist > 0) || G.done || G.dead) return; prof.own.trist--; G.flash = .5; Snd.play('boom2'); if (!calm) G.shake = 8;
  for (const b of G.bul) spark(b.x, b.y, '#ffb0d8'); G.bul = []; for (const e of [...G.foes]) if (e.y > -10) hurtFoe(e, e === G.boss ? 320 : 200); G.p.inv = Math.max(G.p.inv, 1); hud();
}
function cycle(n, dir = 1) { const o = WEAPONS.filter(w => prof.own[w.id]); if (!o.length) return; const i = o.findIndex(w => w.id === prof.sel); prof.sel = (n !== undefined ? o[n] || o[i] : o[(i + dir + o.length) % o.length]).id; Snd.play('click'); hud(); }

/* ---------- boss ---------- */
function spawnBoss() {
  const B = BOSS[G.M.boss], e = { type: G.M.boss, F: B, boss: 1, x: 160, y: -70, r: B.r, hp: B.hp * G.D.hp, t: 0, hit: 0, a: Math.PI, k: 0, at: 1.5, sub: 0, spin: 0 }; e.max = e.hp;
  G.foes.push(e); G.boss = e; radio(B.n, 2.5); Snd.music('boss');
}
function bossStep(e, dt) {
  const y0 = e.F.y; e.t += dt; if (e.y < y0) { e.y += 34 * dt; return; }
  const s = e.sway = (e.sway || 0) + dt, mv = e.F.mv; let tx = 160 + Math.sin(s * .55) * (e.type === 'hammer' ? 62 : 90), ty = y0 + Math.sin(s * 1.1) * 9;
  if (mv === 'swing') { tx = 160 + Math.sin(s * .9) * 92; ty = y0 + Math.cos(s * 1.8) * 16; }
  if (mv === 'eight') { tx = 160 + Math.sin(s * .7) * 84; ty = y0 + 14 + Math.sin(s * 1.4) * 24; }
  if (mv === 'dash') { if (!(s % 3.4 > dt)) e.goal = clamp(G.p.x, 50, 270); tx = e.goal || 160; } // přelety nad hráče
  if (mv === 'dive') { const u = s % 8; ty = y0 + (u > 5.5 ? Math.sin((u - 5.5) / 2.5 * Math.PI) * H * .22 : 0); tx = 160 + Math.sin(s * .4) * 70; }
  const k = 1 - Math.exp(-dt * 2.6); e.x += clamp((tx - e.x) * k, -150 * dt, 150 * dt); e.y += (ty - e.y) * k;
  const rage = e.hp < e.max * .4 ? 1.45 : 1, v = 84 + G.i * 4; e.at -= dt * rage * G.D.rate;
  if (e.beam) { e.beam.t += dt; if (e.beam.t > 2.1) e.beam = null; else if (e.beam.t > .9 && e.beam.xs.some(d => Math.abs(G.p.x - e.x - d) < 9) && G.p.y > e.y) hurt(55 * dt); }
  if (e.at > 0) return;
  const A = e.F.atk[e.k % e.F.atk.length], a = toP(e.x, e.y); let n = 0, gap = .15;
  if (A === 'aimed') { n = 7; gap = .17; for (const s of [-1, 1]) bullet(e.x + s * e.r * .7, e.y + 12, toP(e.x + s * e.r * .7, e.y + 12), v + 26); }
  if (A === 'fan') { n = 4; gap = .55; const q = 3 + (G.i >> 2); for (let i = -q; i <= q; i++) bullet(e.x, e.y + 14, Math.PI + i * .24 + (e.sub & 1) * .12, v); }
  if (A === 'ring') { n = 2; gap = .8; const q = 16 + G.i; for (let i = 0; i < q; i++) bullet(e.x, e.y, (i + (e.sub & 1) / 2) / q * TAU, v - 16); }
  if (A === 'spiral') { n = 34; gap = .085; e.spin += .29; for (const s of [0, TAU / 3, TAU / 3 * 2]) bullet(e.x, e.y, e.spin + s, v - 8); }
  if (A === 'spawn') { n = 3; gap = .4; if (G.foes.length < 10) addFoe(e.type === 'whale' ? 'dart' : 'kami', e.x + (e.sub - 1) * 24, e.y + 20, { minion: 1, ph: e.sub, ...(e.type === 'whale' ? { path: PATHS[['ess','dive','turn'][e.sub % 3]].map((p, i) => i ? [p[0] * W, Math.max(p[1], .3) * H] : [e.x, e.y + 20]), u: 0, wait: 0 } : {}) }); }
  if (A === 'sweep') { n = 26; gap = .09; const q = Math.sin(e.sub / 25 * Math.PI * 3) * .95; bullet(e.x - e.r * .8, e.y + 8, Math.PI + q, v + 18); bullet(e.x + e.r * .8, e.y + 8, Math.PI - q, v + 18); }
  if (A === 'wall') { n = 3; gap = 1; const hole = clamp(G.p.x + rnd(-70, 70), 40, 280); for (let x = 14; x < 320; x += 17) if (Math.abs(x - hole) > 27) bullet(x, e.y + 6, Math.PI, v - 12); }
  if (A === 'cross') { n = 22; gap = .13; e.spin -= .16; for (let i = 0; i < 4; i++) bullet(e.x, e.y, e.spin + i * TAU / 4, v + 6); }
  if (A === 'sting') { n = 3; gap = .5; for (let i = 0; i < 5; i++) bullet(e.x, e.y - 30, toP(e.x, e.y - 30) + (i - 2) * .05, v - 10 + i * 16); }
  if (A === 'broad') { n = 6; gap = .36; for (const d of [-1, 1]) for (let i = 0; i < 3; i++) bullet(e.x + d * 30, e.y - 24 + i * 18, Math.PI - d * (.18 + i * .22 + (e.sub & 1) * .1), v + 8); }
  if (A === 'beam') { n = 1; gap = 2.4; e.beam = { t: 0, xs: [-69, 69, 0] }; Snd.play('alarm'); }
  if (A !== 'beam' && A !== 'spawn') Snd.play('shoot');
  if (++e.sub >= n) { e.sub = 0; e.k++; e.at = A === 'beam' ? 2.4 : 1.15; } else e.at = gap;
}
function bossDown() {
  const e = G.boss; e.dead = true; G.kills++; G.body += bodyZa(e); G.earn += e.F.cash * .6 * G.pay; G.bul = []; G.done = .01; G.wreck = { type: e.type, x: e.x, y: e.y, r: e.r, t: 0 };
  for (const f of G.foes) if (!f.dead && !f.F.g && !f.boss) { f.dead = true; boom(f.x, f.y, 0); }
  radio('Cíl zničen. Vrať se na základnu.', 4); hud();
}

/* ---------- krok hry ---------- */
function step(dt) {
  const p = G.p; G.t += dt; const SP = 34; scroll += SP * dt;
  if (radioT > 0 && (radioT -= dt) <= 0) $('radio').textContent = '';
  // pohyb hráče
  if (!G.dead) {
    let dx = 0, dy = 0;
    if (G.done) { dy = G.done > 2.6 ? -260 * (G.done - 2.4) : 0; }
    else if (p.intro) { dy = -70; if (p.y < H * .8) p.intro = 0; }
    else {
      const k = (a, b) => keys.has(a) || keys.has(b), kx = (k('ArrowRight','KeyD') ? 1 : 0) - (k('ArrowLeft','KeyA') ? 1 : 0), ky = (k('ArrowDown','KeyS') ? 1 : 0) - (k('ArrowUp','KeyW') ? 1 : 0);
      if (kx || ky) { ptr.on = false; const q = kx && ky ? .75 : 1; dx = kx * 185 * q; dy = ky * 165 * q; }
      else if (ptr.on) { dx = clamp((ptr.x - p.x) * 14, -330, 330); dy = clamp((ptr.y - p.y) * 14, -330, 330); }
    }
    p.vx = lerp(p.vx, dx, 1 - Math.exp(-dt * 18)); p.vy = lerp(p.vy || 0, dy, 1 - Math.exp(-dt * 18));
    p.x = clamp(p.x + p.vx * dt, 16, W - 16); p.y += p.vy * dt; if (!p.intro && !G.done) p.y = clamp(p.y, 30, H - 22);
    p.bank = lerp(p.bank, clamp(p.vx / 190, -1, 1), 1 - Math.exp(-dt * 10));
    p.inv -= dt; p.hurt += dt; p.red = (p.red || 0) - dt; p.ring = (p.ring || 0) - dt;
    if (p.hurt > 3 && p.sh < p.shMax) p.sh = Math.min(p.shMax, p.sh + 5 * dt);
    if (p.hull < 35 && rnd() < dt * 14) G.parts.push({ x: p.x + rnd(-6, 6), y: p.y + 10, vx: 0, vy: 50, t: .6, c: '#4a4440', s: 2 });
    G.beam = null; G.arcs = [];
    if (!p.intro && !G.done) shoot(dt); // střílí se samo, hráč jen letí a volí zbraň
  }
  // události
  if (!G.boss) {
    while (G.ev[G.seen] && G.ev[G.seen].t <= G.t) spawn(G.ev[G.seen++]);
    while (G.gr.length && G.gr[0].s <= scroll) { const g = G.gr.shift(); addFoe(g.type, g.road ? roadX((((-20 - scroll) % TL) + TL) % TL) : g.x, -20, { road: g.road }); }
    if (G.t > G.M.len + 2 && !G.warn) { G.warn = .01; radio('Blíží se velký cíl!', 2.6); Snd.play('alarm'); }
    if (G.warn && (G.warn += dt) > 3) spawnBoss();
  }
  // nepřátelé
  for (const e of G.foes) {
    if (e.dead) continue; e.hit -= dt;
    if (e.boss) { bossStep(e, dt); }
    else {
      e.t += dt;
      if (e.fuse && (e.fuse -= dt) <= 0) { kill(e); continue; }
      if (e.F.g) { e.y += SP * dt; if (e.road) { e.y += 16 * dt; const nx = roadX((((e.y - scroll) % TL) + TL) % TL); e.a = heading(nx - e.x, .85); e.x = nx; } if (e.y > H + 24) e.gone = 1; }
      else if (e.path) {
        if ((e.wait -= dt) > 0) continue;
        if (!e.len) { e.len = 0; for (let i = 1; i < e.path.length; i++) e.len += Math.hypot(e.path[i][0] - e.path[i-1][0], e.path[i][1] - e.path[i-1][1]); }
        e.u += e.F.sp * (1 + G.i * .03) * dt / e.len; const [x, y] = spline(e.path, e.u), vx = x - e.x, vy = y - e.y; if (Math.abs(vx) + Math.abs(vy) > .01 && e.x > -49) e.a = heading(vx, vy); e.x = x; e.y = y; if (e.u >= 1) e.gone = 1;
      } else if (e.type === 'kami') {
        if (e.y < p.y - 12) { const w = toP(e.x, e.y); let d = ((w - e.a + Math.PI) % TAU + TAU) % TAU - Math.PI; e.a += clamp(d, -1.5 * dt, 1.5 * dt); }
        e.x += Math.sin(e.a) * e.F.sp * dt; e.y -= Math.cos(e.a) * e.F.sp * dt; if (rnd() < dt * 25) G.parts.push({ x: e.x, y: e.y - 6, vx: 0, vy: 0, t: .4, c: '#cfc5b8', s: 1 }); if (e.y > H + 20 || e.x < -30 || e.x > W + 30) e.gone = 1;
      } else if (e.type === 'rotor') { const hold = H * e.hold; e.y += (e.y < hold || e.t > 12 ? 42 : 4) * dt; e.x = clamp(e.x + Math.sin(e.t * 1.3 + e.ph) * 34 * dt, 18, W - 18); if (e.y > H + 24) e.gone = 1; }
      else { e.y += e.F.sp * dt; e.x += Math.sin(e.t * .6) * 10 * dt; if (e.y > H + 34) e.gone = 1; }
      if (e.F.fire && !G.dead && !G.done && e.y > 4 && e.y < H * .72 && (e.cd -= dt * G.D.rate * (.72 + G.i * .085)) <= 0) { e.cd = e.F.fire * rnd(.8, 1.3); fireFoe(e, e.F.shot); }
    }
    if (!e.F.g && !e.dead && !G.dead && !G.done && p.inv <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 8) { hurt(e.boss ? 30 : 16); if (!e.boss) hurtFoe(e, 90); p.inv = .5; }
  }
  // střely hráče
  for (const s of G.shots) {
    if (s.k === 'vosa') {
      if (!s.to || s.to.dead || s.to.gone) s.to = near(s.x, s.y, e => e.y < H);
      if (s.to) { const w = heading(s.to.x - s.x, s.to.y - s.y), d = ((w - s.a + Math.PI) % TAU + TAU) % TAU - Math.PI; s.a += clamp(d, -6 * dt, 6 * dt); }
      s.vx = Math.sin(s.a) * 210; s.vy = -Math.cos(s.a) * 210; if ((s.life -= dt) < 0) s.off = 1; if (rnd() < .5) G.parts.push({ x: s.x, y: s.y, vx: 0, vy: 20, t: .25, c: '#ffd9a0', s: 1 });
    }
    if (s.k === 'puma') { s.t += dt; s.y -= 120 * dt * (1 - s.t); if (s.t > .55) { s.off = 1; boom(s.x, s.y, 1, 1); for (const e of G.foes) if (!e.dead && e.F.g && Math.hypot(e.x - s.x, e.y - s.y) < 32 + e.r * .5) hurtFoe(e, 75); } continue; }
    if (s.k === 'raketa') { s.vy -= 500 * dt; if (rnd() < .7) G.parts.push({ x: s.x, y: s.y + 5, vx: rnd(-6, 6), vy: 30, t: .35, c: '#b8aca0', s: 1 }); }
    s.x += s.vx * dt; s.y += s.vy * dt; if (s.y < -12 || s.x < -10 || s.x > W + 10 || s.y > H + 20) { s.off = 1; continue; }
    for (const e of G.foes) if (!e.dead && !(e.wait > 0) && e.y > -14 - e.r * .5 && Math.abs(e.x - s.x) < e.r + 1 && Math.abs(e.y - s.y) < e.r + 3) { s.off = 1; spark(s.x, s.y); hurtFoe(e, s.d); if (s.k === 'raketa') G.fx.push({ x: s.x, y: s.y, n: 0, t: .1 }); else Snd.play('hit'); break; }
  }
  // střely nepřátel
  for (const b of G.bul) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < -8 || b.x > W + 8 || b.y < -8 || b.y > H + 8) b.off = 1; else if (!G.dead && Math.abs(b.x - p.x) < 6 && Math.abs(b.y - p.y) < 9 && p.inv <= 0) { b.off = 1; hurt(b.dmg); } }
  for (const d of G.drops) { d.y += 30 * dt; if (d.y > H + 10) d.off = 1; else if (!G.dead && Math.hypot(d.x - p.x, d.y - p.y) < 21) { d.off = 1; Snd.play('cash'); if (d.k === 'crate') { G.earn += 1000 * G.pay; radio('Náklad +' + fmt(1000 * G.pay), 1); } else if (d.k === 'bomb') { const n = prof.own.trist || 0; if (n < 5) { prof.own.trist = n + 1; radio('Tříšť +1', 1.2); } else { G.earn += 1000 * G.pay; radio('Tříští máš plno, +' + fmt(1000 * G.pay), 1.2); } hud(); } else if (d.k === 'repair') p.hull = Math.min(100, p.hull + 15); else p.sh = Math.min(p.shMax, p.sh + 50); } }
  for (const f of G.fx) { f.t += dt * [2.1, 1.5, 1][f.n]; f.y += (f.g ? SP : 12) * dt; }
  for (const q of G.parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; }
  for (const d of G.decals) d.y += SP * dt;
  if (rnd() < dt * .22) G.clouds.push({ x: rnd(-60, W - 60), y: -90, n: rnd(3) | 0, v: rnd(52, 74) }); for (const c of G.clouds) c.y += c.v * dt;
  G.foes = G.foes.filter(e => !e.dead && !e.gone); G.shots = G.shots.filter(s => !s.off); G.bul = G.bul.filter(s => !s.off); G.drops = G.drops.filter(s => !s.off);
  G.fx = G.fx.filter(f => f.t < 1); G.parts = G.parts.filter(q => q.t > 0).slice(-400); G.decals = G.decals.filter(d => d.y < H + 20); G.clouds = G.clouds.filter(c => c.y < H);
  G.shake = Math.max(0, G.shake - dt * 14); G.flash = Math.max(0, G.flash - dt);
  if (G.wreck) { const w = G.wreck; w.t += dt; w.y += 10 * dt; if (w.t < 2 && rnd() < dt * 11) boom(w.x + rnd(-w.r, w.r), w.y + rnd(-w.r, w.r) * .7, rnd(2) | 0); if (w.t > 2 && !w.end) { w.end = 1; boom(w.x, w.y, 2); boom(w.x - w.r * .7, w.y + 8, 2); boom(w.x + w.r * .7, w.y - 8, 2); G.flash = .35; } }
  if (G.done && (G.done += dt) > 4.4) return finish(true);
  if (G.dead && (G.dead += dt) > 2.4) return finish(false);
  if ((time * 60 | 0) % 4 === 0) hud();
}
function near(x, y, ok) { let b = null, bd = 1e9; for (const e of G.foes) if (!e.dead && !(e.wait > 0) && e.y > 0 && ok(e)) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; }
// zvolená zbraň střílí, jen když má co trefit
function autoAim() {
  const p = G.p, s = prof.sel;
  if (s === 'oblouk') return !!near(p.x, p.y, e => !e.F.g);
  if (s === 'pumy') return !!near(p.x, p.y - 55, e => e.F.g && Math.hypot(e.x - p.x, e.y - p.y + 55) < 40);
  return !!near(p.x, p.y, e => e.y < p.y && Math.abs(e.x - p.x) < e.r + 15);
}
function shoot(dt) {
  const p = G.p, o = prof.own; p.cd -= dt; p.cdF -= dt; p.cdV -= dt; p.cdS -= dt;
  if (p.cd <= 0) { p.cd = .1; for (const s of [-7, 7]) G.shots.push({ k: 'k', x: p.x + s, y: p.y - 10, vx: 0, vy: -380, d: 2.4 }); p.muz = .04; Snd.play('gun'); }
  if (o.vejir && p.cdF <= 0) { p.cdF = .2; for (const a of [-.42, -.2, .2, .42]) G.shots.push({ k: 'v', x: p.x + a * 30, y: p.y - 4, vx: Math.sin(a) * 300, vy: -Math.cos(a) * 300, d: 3 }); }
  if (o.vosy && p.cdV <= 0) { p.cdV = .75; for (const s of [-1, 1]) G.shots.push({ k: 'vosa', x: p.x + s * 15, y: p.y, a: s * .7, d: 13, life: 2.4 }); Snd.play('rocket'); }
  if (!autoAim()) return;
  if (prof.sel === 'harpuna' && p.cdS <= 0) { p.cdS = .3; for (const s of [-13, 13]) G.shots.push({ k: 'raketa', x: p.x + s, y: p.y - 2, vx: 0, vy: -90, d: 13 }); Snd.play('rocket'); }
  if (prof.sel === 'pumy' && p.cdS <= 0) { p.cdS = .34; G.shots.push({ k: 'puma', x: p.x, y: p.y - 12, t: 0 }); Snd.play('bomb'); }
  if (prof.sel === 'oblouk') { const e = near(p.x, p.y, q => !q.F.g); if (e) { G.arcs.push(e); e.hit = .03; spark(e.x, e.y, '#bff8ff'); hurtFoe(e, 85 * dt); Snd.play('arc'); } }
  if (prof.sel === 'jehla') { G.beam = 1; Snd.play('beam'); for (const e of [...G.foes]) if (!(e.wait > 0) && e.y < p.y && e.y > -10 && Math.abs(e.x - p.x) < e.r + 3) { spark(p.x, e.y + e.r * .6, '#ffe9a0'); hurtFoe(e, 145 * dt); } }
}

/* ---------- vykreslení ---------- */
const S = (s, x, y, img = s.c) => cx.drawImage(img, Math.round(x - s.w / 2), Math.round(y - s.h / 2));
function drawGround() { const o = Math.floor(scroll) % TL; let y = o - TL; while (y < H) { if (y + TL > 0) cx.drawImage(terrain, 0, y); y += TL; } }
function flame(x, y, l, w = 2) { cx.fillStyle = '#ff7a1a'; cx.fillRect(Math.round(x - w / 2 - .5), y | 0, w + 1, l | 0); cx.fillStyle = '#fff2b0'; cx.fillRect(Math.round(x - w / 2), y | 0, w, l * .55 | 0); }
function drawShip(x, y, bank) {
  const b = Math.round(bank * 4) / 4 * .75, s = spr('player', 0, b), k = Math.cos(b); S(s, x + 16, y + 24, s.sh); const l = 5 + rnd(4); flame(x - 7 * k, y + 13, l); flame(x + 7 * k, y + 13, l); return s;
}
function draw() {
  cx.save(); if (G.shake > .5) cx.translate(rnd(-G.shake, G.shake) | 0, rnd(-G.shake, G.shake) | 0);
  drawGround(); const p = G.p;
  for (const d of G.decals) S(spr('rubble'), d.x, d.y);
  for (const e of G.foes) if (e.F.g) {
    const s = spr(e.type, e.road ? e.a : 0); S(s, e.x + 2, e.y + 3, s.sh); S(s, e.x, e.y, e.hit > 0 && (time * 24 | 0) & 1 ? s.f : s.c);
    if (e.type === 'windmill') { cx.fillStyle = '#f6e8c9'; for (let n = 0; n < 4; n++) { const a = time * 1.6 + n * TAU / 4; for (let k = 2; k < 15; k++) cx.fillRect(e.x + Math.cos(a) * k - Math.sin(a) * (k > 5 ? 1 : 0) - 1 | 0, e.y + Math.sin(a) * k + Math.cos(a) * (k > 5 ? 1 : 0) - 1 | 0, k > 5 ? 3 : 2, k > 5 ? 3 : 2); } }
    if (e.F.gun) { const a = toP(e.x, e.y); cx.strokeStyle = '#15131a'; cx.lineWidth = 3; line(e.x, e.y, e.x + Math.sin(a) * 11, e.y - Math.cos(a) * 11); cx.strokeStyle = '#b9b2ae'; cx.lineWidth = 1; line(e.x, e.y, e.x + Math.sin(a) * 10, e.y - Math.cos(a) * 10); }
  }
  for (const s of G.shots) if (s.k === 'puma') { const r = 3 - s.t * 3; cx.fillStyle = '#15131a'; cx.fillRect(s.x - r | 0, s.y - r * 1.5 | 0, r * 2 + 1 | 0, r * 3 + 1 | 0); cx.fillStyle = '#ffc629'; cx.fillRect(s.x - r | 0, s.y | 0, r * 2 + 1 | 0, 1); }
  for (const f of G.fx) if (f.g) blast(f);
  for (const c of G.clouds) cx.drawImage(CLOUDS[c.n], c.x | 0, c.y | 0);
  const air = G.foes.filter(e => !e.F.g && !(e.wait > 0));
  for (const e of air) { const s = spr(e.type, e.a), q = e.boss ? 1.5 : 1; S(s, e.x + 16 * q, e.y + 24 * q, s.sh); }
  for (const d of G.drops) { const s = spr(d.k); S(s, d.x + 3, d.y + 4, s.sh); S(s, d.x, d.y + Math.sin(time * 5) * 1.5); }
  for (const e of air) {
    const s = spr(e.type, e.type === 'mill' ? e.t * .9 : e.a); if (e.path) flame(e.x - Math.sin(e.a) * e.r, e.y + Math.cos(e.a) * e.r, 3, 1);
    if (e.beam) for (const d of e.beam.xs) { const x = Math.round(e.x + d); if (e.beam.t < .9) { cx.fillStyle = (time * 20 | 0) & 1 ? '#ff4f6a' : '#ffd0d8'; cx.fillRect(x, e.y | 0, 1, H); } else { cx.fillStyle = '#ff3a6a'; cx.fillRect(x - 6, e.y | 0, 13, H); cx.fillStyle = '#ffb0c8'; cx.fillRect(x - 4, e.y | 0, 9, H); cx.fillStyle = '#fff'; cx.fillRect(x - 2, e.y | 0, 5, H); } }
    S(s, e.x, e.y, e.hit > 0 && (time * 24 | 0) & 1 ? s.f : s.c);
    if (e.type === 'rotor') { cx.fillStyle = '#ffffff55'; for (const [a, b] of [[-11,-8],[11,-8],[-11,9],[11,9]]) { const q = time * 40 + a; cx.fillRect(e.x + a + Math.cos(q) * 4 - 1 | 0, e.y - b + Math.sin(q) * 4 - 1 | 0, 3, 3); cx.fillRect(e.x + a - Math.cos(q) * 4 - 1 | 0, e.y - b - Math.sin(q) * 4 - 1 | 0, 3, 3); } }
  }
  if (prof.own.zamer) for (const e of G.foes) if (!e.boss && e.hp < e.max) { const w = e.r * 1.4; bar(e.x - w / 2, e.y - e.r - 5, w, 2, e.hp / e.max, '#ffc629'); }
  if (G.wreck && !G.wreck.end) { const s = spr(G.wreck.type, Math.PI); S(s, G.wreck.x + rnd(-1, 1), G.wreck.y, (time * 12 | 0) & 1 ? s.f : s.c); }
  for (const s of G.shots) {
    const x = Math.round(s.x), y = Math.round(s.y);
    if (s.k === 'k') { cx.fillStyle = '#ff9a1e'; cx.fillRect(x - 1, y - 3, 3, 8); cx.fillStyle = '#fffbd0'; cx.fillRect(x, y - 4, 1, 7); }
    else if (s.k === 'v') { cx.fillStyle = '#e2482d'; cx.fillRect(x - 1, y - 1, 3, 3); cx.fillStyle = '#ffe9a0'; cx.fillRect(x, y - 1, 1, 2); }
    else if (s.k === 'vosa') { cx.fillStyle = '#1d1408'; cx.fillRect(x - 2, y - 2, 4, 4); cx.fillStyle = '#ffc629'; cx.fillRect(x - 1, y - 2, 2, 3); }
    else if (s.k === 'raketa') { cx.fillStyle = '#3a2a2c'; cx.fillRect(x - 2, y - 5, 4, 10); cx.fillStyle = '#f6e8c9'; cx.fillRect(x - 1, y - 5, 2, 8); cx.fillStyle = '#e2482d'; cx.fillRect(x - 1, y - 7, 2, 2); flame(x, y + 5, 4 + rnd(4)); }
  }
  if (!G.dead) {
    if (G.beam) { cx.fillStyle = '#ff9a1e'; cx.fillRect(Math.round(p.x) - 3, 0, 7, p.y - 14 | 0); cx.fillStyle = '#ffe07a'; cx.fillRect(Math.round(p.x) - 2, 0, 5, p.y - 14 | 0); cx.fillStyle = '#fff'; cx.fillRect(Math.round(p.x) - 1, 0, 3 - ((time * 30 | 0) & 1), p.y - 14 | 0); }
    for (const e of G.arcs) for (let n = 0; n < 2; n++) { cx.strokeStyle = n ? '#fff' : '#5fe0ff'; cx.lineWidth = n ? 1 : 2; cx.beginPath(); cx.moveTo(p.x, p.y - 15); for (let i = 1; i < 8; i++) { const t = i / 8; cx.lineTo(lerp(p.x, e.x, t) + rnd(-7, 7), lerp(p.y - 15, e.y, t) + rnd(-5, 5)); } cx.lineTo(e.x, e.y); cx.stroke(); }
    const s = drawShip(p.x, p.y, p.bank); if (p.inv <= 0 || (time * 16 | 0) & 1 || G.done) S(s, p.x, p.y, p.red > .15 ? s.f : s.c);
    if ((p.muz -= 1 / 60) > 0) { cx.fillStyle = '#fff6c0'; cx.fillRect(p.x - 9 | 0, p.y - 14 | 0, 4, 4); cx.fillRect(p.x + 6 | 0, p.y - 14 | 0, 4, 4); }
    if (p.ring > 0) { cx.strokeStyle = (time * 30 | 0) & 1 ? '#7df3ff' : '#e0ffff'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(p.x, p.y, 21, 21, 0, 0, TAU); cx.stroke(); }
  }
  for (const f of G.fx) if (!f.g) blast(f);
  for (const q of G.parts) { cx.fillStyle = q.c; cx.fillRect(q.x | 0, q.y | 0, q.s, q.s); }
  for (const b of G.bul) { const x = Math.round(b.x), y = Math.round(b.y); cx.fillStyle = '#2a0418'; cx.fillRect(x - 3, y - 2, 7, 5); cx.fillRect(x - 2, y - 3, 5, 7); cx.fillStyle = '#ff3f92'; cx.fillRect(x - 2, y - 1, 5, 3); cx.fillRect(x - 1, y - 2, 3, 5); cx.fillStyle = '#fff'; cx.fillRect(x - 1, y - 1, 2, 2); }
  cx.restore();
  if (G.flash > 0) { cx.fillStyle = `rgba(255,248,220,${Math.min(calm ? .3 : .85, G.flash * 2)})`; cx.fillRect(0, 0, W, H); }
  // ukazatele po stranách: vlevo trup, vpravo štít
  const gh = H - 60; gauge(4, 30, gh, p.hull / 100, p.hull < 35 && (time * 6 | 0) & 1 ? '#fff' : '#e2482d', 10); if (p.shMax) gauge(W - 10, 30, gh, p.sh / p.shMax, '#4cc4cf', p.shMax / 12.5);
  if (G.boss && !G.boss.dead) bar(60, 3, 200, 3, G.boss.hp / G.boss.max, '#ff3f92');
  if (G.dead > 1.4) { cx.fillStyle = `rgba(0,0,0,${clamp(G.dead - 1.4, 0, 1)})`; cx.fillRect(0, 0, W, H); }
}
const line = (a, b, c, d) => { cx.beginPath(); cx.moveTo(a, b); cx.lineTo(c, d); cx.stroke(); };
const bar = (x, y, w, h, v, c) => { x |= 0; y |= 0; cx.fillStyle = '#120b0e'; cx.fillRect(x - 1, y - 1, w + 2, h + 2); cx.fillStyle = c; cx.fillRect(x, y, w * clamp(v, 0, 1), h); };
function gauge(x, y, h, v, c, n) { cx.fillStyle = '#120b0e'; cx.fillRect(x - 1, y - 1, 8, h + 2); const k = Math.round(h * clamp(v, 0, 1)); cx.fillStyle = c; cx.fillRect(x, y + h - k, 6, k); cx.fillStyle = '#ffffff55'; cx.fillRect(x, y + h - k, 2, k); cx.fillStyle = '#120b0e'; for (let i = 1; i < n; i++) cx.fillRect(x, y + h * i / n | 0, 6, 1); }
function blast(f) { const c = BOOM[f.n][Math.min(13, f.t * 14 | 0)]; cx.drawImage(c, Math.round(f.x - c.width / 2), Math.round(f.y - c.height / 2)); }

/* ---------- smyčka a ovládání ---------- */
let prev = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; time += dt;
  if (mode === 'fly') { acc += dt; while (acc >= 1 / 60 && mode === 'fly') { acc -= 1 / 60; step(1 / 60); } if (G) draw(); }
  else if (mode === 'hangar') drawHangar();
}
function resize() {
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, pad = vw > 800 ? 20 : 0; H = clamp(Math.round(W * (vh - pad) / vw), 240, 720);
  if (H < 260) H = 240; const k = Math.min((vw - pad) / W, (vh - pad) / H); stage.style.width = Math.floor(W * k) + 'px'; stage.style.height = Math.floor(H * k) + 'px';
  if (cv.height !== H) cv.height = H; cx.imageSmoothingEnabled = false; if (G) draw();
}
addEventListener('resize', resize); resize();
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
let drag = null, btn = 0;
// stav tlačítek se čte z e.buttons: druhé tlačítko při drženém prvním nevyvolá pointerdown
function mouseBtns(e) { const d = e.buttons & ~btn; btn = e.buttons; if (d & 3) cycle(); if (d & 4) trist(); }
addEventListener('pointermove', e => {
  if (mode !== 'fly') return; const [x, y] = pos(e);
  if (e.pointerType === 'mouse') { ptr.x = clamp(x, 16, W - 16); ptr.y = clamp(y, 30, H - 22); ptr.on = true; mouseBtns(e); }
  else if (drag && drag.id === e.pointerId) { ptr.x = clamp(ptr.x + (x - drag.x) * 1.35, 16, W - 16); ptr.y = clamp(ptr.y + (y - drag.y) * 1.35, 30, H - 22); ptr.on = true; drag.x = x; drag.y = y; }
});
cv.addEventListener('pointerdown', e => {
  Snd.init(); if (mode !== 'fly') return;
  if (e.pointerType === 'mouse') mouseBtns(e);
  else if (!drag) { const [x, y] = pos(e); drag = { id: e.pointerId, x, y }; ptr.x = G.p.x; ptr.y = G.p.y; }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType === 'mouse') btn = e.buttons; else if (drag && drag.id === e.pointerId) drag = null; });
stage.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
let wheelT = 0; cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'fly' && e.deltaY && time - wheelT > .15) { wheelT = time; cycle(undefined, e.deltaY < 0 ? -1 : 1); } }, { passive: false });
addEventListener('keydown', e => {
  Snd.init(); if (e.code === 'KeyM' && !e.repeat) { Snd.toggle(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { if (mode === 'fly') pause(); else if (mode === 'pause') resume(); else if (mode === 'hangar') uiHangar(); } return; }
  if (mode !== 'fly') return;
  if (/^(Arrow|Space|Control)/.test(e.code)) e.preventDefault(); keys.add(e.code); if (e.repeat) return;
  if (e.code === 'KeyX') cycle(); if (e.code === 'KeyB') trist(); if (/^Digit[1-4]$/.test(e.code)) cycle(+e.code[5] - 1);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'fly') pause(); });
