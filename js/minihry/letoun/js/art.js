'use strict';
// Sprity se nekreslí ručně: tvary se skládají do výškové mapy, ta se nasvítí
// zleva shora a převede na malou paletu s ditheringem (vzhled předrenderované VGA grafiky).
const TAU = Math.PI * 2;
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => v / 16 - .47);
const hex = h => [1,3,5].map(i => parseInt(h.slice(i, i + 2), 16));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function ramp(stops, n = 9) {
  const s = stops.map(hex), out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) * (s.length - 1), k = Math.min(t | 0, s.length - 2);
    out.push(s[k].map((v, c) => Math.round(lerp(v, s[k + 1][c], t - k))));
  }
  return out;
}
const MAT = {
  ivory: ramp(['#3a2a2c','#a58a72','#f2dfb8','#fffdf0']),
  yellow: ramp(['#4a1f08','#c9780f','#ffc629','#fff3a8']),
  black: ramp(['#08080c','#24232b','#4b4852','#a9a2a8']),
  steel: ramp(['#14171c','#4d555c','#8f989b','#e8eee8']),
  glass: ramp(['#06202c','#13687d','#4cc4cf','#f2ffff']),
  concrete: ramp(['#2b2622','#77695a','#a89a84','#dccfb4']),
  rust: ramp(['#260d0a','#7c2f1a','#c4602c','#f5b06a']),
  brick: ramp(['#2a0b10','#8a2422','#d2452f','#ffab84']),
  wood: ramp(['#1e120b','#59391f','#8f6434','#d0a765']),
  char: ramp(['#0a0808','#1e1917','#3a302a','#64544a']),
  foe: null, foe2: null,
  lamp: ramp(['#ffe9a0','#fff8d8']), red: ramp(['#ff5038','#ff9078']), cyan: ramp(['#7df3ff','#d8ffff']), mag: ramp(['#ff4fa0','#ffc0e0']),
};
const GLOW = new Set(['lamp','red','cyan','mag']);
const FOES = [ // dvojice barev nepřátel pro každou misi
  [['#2a0a12','#7d1f2c','#c9453a','#ffb08c'], ['#1b1a22','#4c4450','#8b7f86','#dccfc8']],
  [['#101c2c','#2c4c70','#5c8cb0','#d0e8f4'], ['#2a1c12','#6a4a2c','#a8824c','#ecd8a0']],
  [['#2c1408','#a04410','#f08020','#ffd890'], ['#1c1c20','#505058','#98989c','#f0f0e8']],
  [['#150f33','#413286','#7d68cc','#d8ccff'], ['#231a17','#5f463b','#a07c62','#e9cda8']],
  [['#241c04','#7c6410','#d0b030','#fff0a0'], ['#101418','#2c343c','#5c6870','#b0bcc0']],
  [['#04202c','#0c5468','#2c98a4','#b0f0e8'], ['#2c0c14','#702434','#b05058','#f0b0a0']],
  [['#0a211c','#1b6350','#4cab7c','#cdf7c0'], ['#14161f','#3d4358','#7a839c','#d5dff0']],
  [['#200a10','#641828','#b03040','#f8a090'], ['#1c2430','#485868','#8498a8','#e4f0f4']],
  [['#1a1820','#484454','#8c8898','#f0ecf4'], ['#2c0420','#80145c','#d04098','#ffb4e0']],
];

const inPoly = (x, y, p) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if ((p[i+1] > y) !== (p[j+1] > y) && x < (p[j] - p[i]) * (y - p[i+1]) / (p[j+1] - p[i+1]) + p[i]) c = !c;
  return c;
};
const edgeDist = (x, y, p) => {
  let d = 1e9;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[j], ay = p[j+1], bx = p[i] - ax, by = p[i+1] - ay;
    const t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1), 0, 1);
    d = Math.min(d, Math.hypot(x - ax - bx * t, y - ay - by * t));
  }
  return d;
};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// o: a = kurz (0 nahoru, po směru hodin), b = náklon, s = měřítko, q = zploštění
function art(w, h, fn, o = {}) {
  const s = o.s || 1, W = Math.ceil(w * s), H = Math.ceil(h * s), N = W * H;
  const z = new Float32Array(N).fill(-99), m = new Array(N).fill(null), X = new Float32Array(N), Y = new Float32Array(N);
  const ca = Math.cos(o.a || 0), sa = Math.sin(o.a || 0), b = o.b || 0, cb = Math.cos(b);
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
    const x = (i + .5 - W / 2) / s, y = (j + .5 - H / 2) / s;
    X[k] = (x * ca + y * sa) / cb; Y[k] = (-x * sa + y * ca) / (o.q || 1);
  }
  const each = (mat, sym, f) => {
    for (let k = 0; k < N; k++) {
      const v = f(sym ? Math.abs(X[k]) : X[k], Y[k]);
      if (v !== null) { z[k] = (v + X[k] * Math.sin(b) * .8) * s; m[k] = mat; }
    }
  };
  const g = {
    sym: true,
    p(mat, z0, pts, bevel = 2, slope = .8) { each(mat, g.sym, (x, y) => inPoly(x, y, pts) ? z0 + Math.min(bevel, edgeDist(x, y, pts)) * slope : null); return g; },
    e(mat, z0, cx, cy, rx, ry = rx, hh = rx) { each(mat, g.sym, (x, y) => { const q = ((x-cx)/rx)**2 + ((y-cy)/ry)**2; return q <= 1 ? z0 + hh * Math.sqrt(1 - q) : null; }); return g; },
    t(mat, z0, cx, y0, y1, r0, r1 = r0) { each(mat, g.sym, (x, y) => { if (y < y0 || y > y1) return null; const r = lerp(r0, r1, (y-y0)/(y1-y0)), d = x - cx; return Math.abs(d) <= r ? z0 + Math.sqrt(r*r - d*d) : null; }); return g; },
    r(mat, z0, x0, y0, x1, y1, bevel = 1) { return g.p(mat, z0, [x0,y0,x1,y0,x1,y1,x0,y1], bevel); },
  };
  fn(g);
  const c = mkCanvas(W, H), cx = c.getContext('2d'), im = cx.createImageData(W, H), d = im.data;
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
    if (!m[k]) continue;
    const at = (x, y) => { const q = y * W + x; return x < 0 || y < 0 || x >= W || y >= H || !m[q] ? z[k] - 1.3 : z[q]; };
    const nx = clamp((at(i-1, j) - at(i+1, j)) / 2, -2, 2), ny = clamp((at(i, j-1) - at(i, j+1)) / 2, -2, 2);
    const l = (-.55 * nx - .68 * ny + .62) / Math.hypot(nx, ny, 1);
    const R = MAT[m[k]], n = R.length;
    const q = GLOW.has(m[k]) ? R[n - 1 - ((i + j) & 1)] : R[clamp(Math.round(clamp(l, .04, 1) * (n - 1) + BAYER[(j & 3) * 4 + (i & 3)] * .9), 0, n - 1)];
    d.set([q[0], q[1], q[2], 255], k * 4);
  }
  cx.putImageData(im, 0, 0);
  const tint = col => { const t = mkCanvas(W, H), q = t.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, W, H); return t; };
  return { c, f: tint('#fff'), sh: tint('rgba(5,8,20,.38)'), w: W, h: H };
}

/* ---------- předlohy strojů (příď nahoru) ---------- */
const DRAW = {
  player(g) { // dvoutrupý letoun s dopředu lomeným křídlem
    g.p('ivory', 2, [3,2, 17,-5, 18,-2, 15,5, 3,9], 2, .7)
     .p('yellow', 3, [9,-1, 13,-3, 12,6, 9,7], 1)
     .p('black', 2, [17,-6, 19,-7, 19,3, 17,3], 1)
     .t('ivory', 3, 7, -6, 14, 2.1, 1.5).t('steel', 3, 7, -9, -6, 1, 2)
     .r('black', 4, 5.4, 4, 8.6, 6)
     .p('yellow', 4, [0,12, 9,12, 9,15, 0,14], 1)
     .p('ivory', 5, [7,10, 10,14, 9,16, 6.5,15], 1)
     .p('ivory', 4, [0,-17, 2,-13, 3.6,-5, 3.6,7, 2,11, 0,11], 4, 1)
     .r('yellow', 7, 0, 3, 3.4, 5).r('black', 7, 0, 5, 3.4, 6.4).r('yellow', 7, 0, 6.4, 3, 8)
     .e('glass', 7, 0, -6, 2, 4.5, 2).e('yellow', 5, 0, -15, 1.2, 1.8, 1);
  },
  dart(g) { g.p('foe', 2, [1,-4, 9,5, 9,8, 4,6, 0,8], 2).p('foe2', 3, [0,-10, 2,-3, 2,7, 0,9], 2, 1).e('mag', 5, 0, -2, 1, 2, 1).t('black', 2, 4, 5, 9, 1.2); },
  hunter(g) { g.p('foe2', 2, [2,-5, 8,-11, 10,-10, 9,0, 12,6, 4,7], 2).p('foe', 3, [0,-7, 4,-3, 5,6, 2,11, 0,10], 3, .9).t('steel', 3, 9, -13, -3, .9).e('mag', 6, 0, -1, 1.5, 2.5, 1).t('black', 3, 3, 8, 12, 1.5); },
  rotor(g) { g.p('foe2', 2, [0,-2, 11,-9, 13,-6, 3,4, 13,8, 10,11, 0,4], 1).e('black', 2, 11, -8, 5, 5, 1).e('black', 2, 11, 9, 5, 5, 1).e('steel', 3, 11, -8, 1.6).e('steel', 3, 11, 9, 1.6).e('foe', 3, 0, 0, 6, 8, 5).e('mag', 8, 0, -4, 2, 2, 1); },
  bomber(g) {
    g.p('foe', 2, [2,-7, 27,2, 28,9, 24,9, 3,10], 3).r('foe2', 4, 17, 3, 21, 8).t('foe2', 4, 11, -8, 9, 3, 2.4).e('black', 5, 11, -8, 2.4, 1.5, 1)
     .p('foe2', 3, [0,15, 9,18, 9,21, 0,21], 1).t('foe', 5, 0, -19, 20, 4.5, 2.5).e('foe', 5, 0, -18, 4.4, 4, 4).e('glass', 9, 0, -16, 2.5, 3, 1).e('steel', 8, 0, 4, 2.8);
  },
  kami(g) { g.p('steel', 1, [2,2, 7,7, 7,9, 2,7], 1).t('foe', 3, 0, -5, 8, 2.8, 2).e('red', 3, 0, -6, 2.6, 3, 2).r('foe2', 5, 0, 0, 3, 2); },
  turret(g) { g.p('concrete', 1, [0,-12, 9,-12, 12,-9, 12,9, 9,12, 0,12], 2).e('foe2', 3, 0, 0, 8, 8, 3).e('foe', 5, 0, 0, 5, 5, 4); },
  tank(g) { g.r('black', 1, 4, -9, 8, 9, 2).r('foe2', 3, 0, -8, 5, 8, 2).e('foe', 5, 0, 1, 4, 4, 3).t('steel', 6, 0, -11, 0, 1); },
  silo(g) { g.r('concrete', 1, 0, -12, 14, 12, 1).e('steel', 3, 7, -5, 6, 6, 5).e('steel', 3, 7, 6, 5, 5, 4).r('brick', 3, 0, -8, 1, 9, 1).e('red', 8, 7, -5, 1, 1, 1); },
  hall(g) { g.r('concrete', 1, 0, -14, 20, 14, 1).r('rust', 3, 0, -11, 17, 11, 3); g.sym = false; for (let i = -14; i < 15; i += 7) g.p('glass', 6, [i,-8, i+3,-8, i+3,6, i,6], 1); g.t('black', 8, 12, 5, 10, 2); },
  radar(g) { g.r('concrete', 1, 0, -12, 12, 12, 1).e('ivory', 3, 0, 0, 9, 9, 3).e('steel', 2, 0, 0, 7, 7, -4).e('red', 5, 0, 0, 1.6, 1.6, 2); },
  house(g) { g.r('wood', 1, 0, -10, 12, 10, 1); g.sym = false; g.p('brick', 3, [-10,-8, 10,-8, 10,0, -10,0], 8, .2).p('brick', 2, [-10,0, 10,0, 10,8, -10,8], 1).r('lamp', 5, -6, 3, -4, 5).r('lamp', 5, 3, 3, 5, 5); },
  crate(g) { g.r('wood', 1, 0, -6, 6, 6, 2).r('yellow', 3, 0, -6, 1.4, 6, 1).r('yellow', 3, 0, -1, 6, 1, 1); },
  repair(g) { g.r('ivory', 1, 0, -6, 6, 6, 2).r('red', 3, 0, -4, 1.4, 4).r('red', 3, 0, -1.3, 4, 1.4); },
  cell(g) { g.e('steel', 1, 0, 0, 6, 6, 3).e('cyan', 4, 0, 0, 3.4, 3.4, 2); },
  bomb(g) { g.e('black', 1, 0, 0, 6.5, 6.5, 4).e('yellow', 4, 0, 0, 4.6, 4.6, 2); g.sym = false; for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - TAU / 4; g.e('brick', 6, Math.cos(a) * 2.8, Math.sin(a) * 2.8, 1.5, 1.5, 1); } g.e('lamp', 7, 0, 0, 1.2, 1.2, 0); },
  rubble(g) { g.sym = false; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i) * 3; g.e('char', 1, Math.cos(a) * r, Math.sin(a) * r * .8, 3.2, 2.6, 2); } },
  // --- budovy jednotlivých krajin ---
  bigtank(g) { g.r('concrete', 1, 0, -13, 14, 13, 1).e('ivory', 2, 0, 0, 12, 12, 5).e('steel', 6, 0, 0, 7.5, 7.5, 2); g.sym = false; g.r('brick', 9, -1, -12, 1, 0, .5).e('red', 9, 0, 0, 1.4, 1.4, 1); },
  capsules(g) { g.r('concrete', 1, 0, -12, 15, 12, 1); g.sym = false; for (const x of [-9, 0, 9]) g.e('ivory', 2, x, -8, 4, 3, 3).e('ivory', 2, x, 8, 4, 3, 3).t('ivory', 2, x, -8, 8, 4).r('brick', 6, x - 3, -2, x + 3, 1, .4); },
  barn(g) { g.sym = false; g.p('wood', 1, [-20,-12, 20,-12, 20,12, -20,12], 1).p('brick', 3, [-19,-11, 19,-11, 19,0, -19,0], 11, .5).p('rust', 3, [-19,0, 19,0, 19,11, -19,11], 2).t('steel', 2, 16, -14, 14, 3).r('wood', 8, -6, -1, 2, 1, .5); },
  windmill(g) { g.r('wood', 1, 0, -9, 9, 9, 1).e('ivory', 2, 0, 0, 8, 8, 7).e('brick', 7, 0, 0, 4.5, 4.5, 4); },
  truck(g) { g.r('black', 1, 3, -9, 6, 10, 1).r('foe', 3, 0, -10, 5, -4, 2).r('glass', 5, 0, -8, 4, -6.5, .4).r('wood', 3, 0, -2, 6, 10, 2).r('black', 5, 0, 1, 6, 2, .3).r('black', 5, 0, 6, 6, 7, .3); },
  platform(g) { g.r('steel', 1, 0, -15, 21, 15, 2).r('yellow', 3, 0, -15, 21, -13, .5).r('yellow', 3, 0, 13, 21, 15, .5); g.sym = false; g.e('concrete', 3, -11, 0, 8, 8, 1).e('yellow', 4, -11, 0, 5, 5, .2).e('concrete', 4, -11, 0, 4, 4, .2).r('rust', 3, 2, -10, 17, 1, 4).t('black', 7, 7, -8, -2, 2).t('black', 7, 13, -8, -2, 2).r('ivory', 3, 2, 4, 17, 11, 2).e('red', 8, 17, 10, 1.2); },
  mast(g) { g.r('concrete', 1, 0, -11, 11, 11, 1); g.sym = false; g.p('steel', 2, [-11,-9, -9,-11, 11,9, 9,11], 1).p('steel', 3, [9,-11, 11,-9, -9,11, -11,9], 1).e('ivory', 4, -5, 5, 4, 4, 2).e('ivory', 4, 6, -4, 3, 3, 2).e('red', 8, 0, 0, 2, 2, 1); },
  stilt(g) { g.sym = false; g.r('wood', 1, -12, -9, 12, 10, .5); for (let y = -7; y < 10; y += 3) g.r('black', 1.4, -12, y, 12, y + .8, .1); g.p('yellow', 3, [-8,-7, 7,-7, 7,0, -8,0], 7, .35).p('wood', 3, [-8,0, 7,0, 7,7, -8,7], 1); },
  boat(g) { g.p('ivory', 1, [0,-15, 4,-9, 6,0, 5,12, 0,13], 2).p('foe2', 3, [0,-10, 3,-5, 4,3, 3,10, 0,10], 1).r('foe', 4, 0, 1, 3, 7, 2).r('glass', 6, 0, 0, 3, 1.5, .4).e('steel', 4, 0, -5, 2.4); },
  turret2(g) { g.r('steel', 1, 0, -11, 11, 11, 2).r('black', 3, 0, -8, 8, 8, 1).r('foe', 4, 0, -6, 6, 6, 3).e('foe2', 7, 0, 0, 3, 3, 2); },
  turret3(g) { g.e('foe2', 1, 0, 0, 12, 12, 3); g.sym = false; for (let i = 0; i < 6; i++) g.e('steel', 3, Math.cos(i * TAU / 6) * 9, Math.sin(i * TAU / 6) * 9, 2.2); g.e('foe', 4, 0, 0, 6, 6, 5); },
  saltworks(g) { g.sym = false; g.r('concrete', 1, -20, -13, 20, 13, 1).e('ivory', 2, -11, -2, 8, 9, 9).e('ivory', 2, 1, 4, 6, 6, 7).p('steel', 9, [-12,-4, 14,-10, 15,-7, -11,-1], .6).r('rust', 3, 9, -11, 18, 9, 4).r('glass', 7, 11, 2, 16, 5, .4); },
  tent(g) { g.p('ivory', 1, [0,-9, 12,-9, 12,9, 0,9], 9, .7).p('rust', 5, [0,-9, 2,-9, 2,9, 0,9], .5); },
  crawler(g) { g.r('black', 1, 4, -11, 9, -2, 2).r('black', 1, 4, 2, 9, 11, 2).r('yellow', 3, 0, -10, 6, 10, 3).r('glass', 6, 0, -8, 4, -5, .5).e('foe', 5, 0, 3, 3.5).t('steel', 7, 0, -6, 2, 1); },
  digger(g) { g.sym = false; g.r('black', 1, -19, -12, 3, -6, 2).r('black', 1, -19, 6, 3, 12, 2).r('yellow', 3, -17, -8, 2, 8, 4).r('glass', 7, -5, -6, 0, 0, .5).p('yellow', 6, [0,-2, 15,-2, 15,2, 0,2], 1).e('steel', 5, 15, 0, 6, 9, 3).e('black', 8, 15, 0, 2.5, 4, 1).e('steel', 7, -12, 2, 2.5); },
  derrick(g) { g.r('wood', 1, 0, -11, 11, 11, 1).r('black', 2, 0, -5, 5, 5, .2); g.sym = false; for (const [a, b] of [[-9,-9],[9,-9],[9,9],[-9,9]]) g.p('steel', 3, [a - 1.3, b, a + 1.3, b, 1, 0, -1, 0], .6); g.r('rust', 2, -10, -10, 10, -8, .6).r('rust', 2, -10, 8, 10, 10, .6).e('yellow', 6, 0, 0, 3); },
  solar(g) { g.sym = false; g.r('concrete', 1, -21, -14, 21, 14, .5); for (const y of [-12, -3, 6]) for (const x of [-19, -6, 7]) g.p('glass', 2, [x, y, x + 12, y, x + 12, y + 7, x, y + 7], 1, .9).r('black', 3, x + 5.5, y, x + 6.3, y + 7, .1).r('black', 3, x, y + 3, x + 12, y + 3.8, .1); },
  dome(g) { g.e('concrete', 0, 0, 0, 12, 11, 2).e('ivory', 2, 0, -1, 9, 9, 8); g.sym = false; g.r('black', 4, -3, 6, 3, 10, .5).r('lamp', 6, -1, 7, 1, 10, .1); },
  dock(g) { g.sym = false; g.r('concrete', 1, -21, -14, 21, 14, 1).r('brick', 3, -18, -11, -6, -5, 2).r('glass', 3, -18, -3, -6, 3, 2).r('yellow', 3, -18, 5, -6, 11, 2).r('steel', 2, 0, -12, 3, 12, 1).r('steel', 2, 15, -12, 18, 12, 1).r('yellow', 6, -8, -2, 20, 2, 1).r('black', 9, 4, -4, 10, 4, 2).e('red', 10, 18, 0, 1.3); },
  depot(g) { g.sym = false; g.r('concrete', 1, -21, -14, 21, 14, .5); ['brick','yellow','steel','glass','rust','ivory','steel','brick'].forEach((m, i) => { const x = -19 + (i % 4) * 10, y = -12 + (i >> 2) * 13; g.r(m, 3, x, y, x + 8, y + 11, 1.5).r('black', 4.4, x + 1, y + 5, x + 7, y + 5.8, .1); }); },
  container(g) { g.sym = false; g.r('glass', 1, -11, -8, 11, -1, 1.5).r('brick', 1, -11, 1, 11, 8, 1.5); for (let x = -9; x < 11; x += 3) g.r('black', 2.6, x, -7, x + .7, 7, .1); },
  block(g) { g.sym = false; g.r('steel', 3, -19, -14, 19, 6, 2).r('black', 1, -19, 6, 19, 14, .5); for (let x = -17; x < 18; x += 4) for (const y of [7.5, 11]) if ((x * 7 + y * 3 | 0) % 5) g.r('lamp', 2, x, y, x + 2, y + 1.6, 0); g.e('concrete', 5, -9, -4, 6, 6, .6).p('yellow', 6, [-11,-7, -10,-7, -10,-5, -8,-5, -8,-7, -7,-7, -7,-1, -8,-1, -8,-3, -10,-3, -10,-1, -11,-1], .2).r('black', 5, 4, -10, 14, -2, 2).e('red', 7, 16, -11, 1.2); },
  reactor(g) { g.r('black', 1, 0, -12, 12, 12, 1).e('concrete', 2, 0, 0, 10, 10, 6).e('black', 7, 0, 0, 6, 6, -2).e('cyan', 6, 0, 0, 4, 4, 1); },
  kiosk(g) { g.sym = false; g.r('steel', 2, -10, -9, 10, 3, 2).r('black', 1, -10, 3, 10, 9, .5).r('mag', 2, -8, 4.5, -1, 7, 0).r('lamp', 2, 2, 4.5, 8, 7, 0).r('black', 4, 3, -6, 7, -2, 1); },
  // --- velké stroje ---
  scythe(g) { // Kosa: srpovité křídlo
    g.p('foe', 2, [0,-6, 22,-12, 44,-8, 58,6, 64,30, 54,18, 40,10, 22,10, 0,18], 7, .8).p('foe2', 6, [24,-7, 42,-4, 52,6, 38,4, 24,4], 2).p('steel', 3, [58,6, 64,30, 60,31, 55,10], 1)
     .e('foe2', 4, 0, 2, 13, 18, 9).e('mag', 13, 0, -6, 4, 5, 3).e('glass', 12, 0, 7, 3, 5, 2).e('black', 8, 32, 0, 4, 4, 2).t('black', 5, 20, -19, -8, 2).t('black', 5, 42, -15, -4, 2).t('steel', 5, 12, 12, 22, 3);
  },
  scorp(g) { // Štír: článkované tělo s ocasem
    for (const [y, x] of [[-14, 30], [0, 33], [14, 30]]) g.p('foe2', 1, [8, y - 3, x, y - 9, x + 4, y + 2, x, y - 3, 8, y + 3], 1);
    g.p('foe2', 3, [8,-24, 22,-34, 20,-46, 26,-54, 27,-42, 34,-50, 32,-34, 24,-26, 10,-16], 3).e('foe', 3, 0, 44, 6, 7, 5).e('foe', 4, 0, 33, 8, 8, 6).e('foe', 4, 0, 20, 12, 11, 8).e('foe', 4, 0, -4, 17, 22, 11)
     .e('black', 13, 7, -14, 3, 3, 2).e('mag', 15, 0, -4, 4, 6, 3).r('foe2', 12, 0, 10, 8, 12, 1).r('foe2', 10, 0, 24, 6, 26, 1).e('red', 8, 0, 52, 3.5, 5, 3).t('black', 6, 11, -28, -14, 2);
  },
  ram(g) { // Razidlo: obrněný hranol s vrtáky
    g.r('black', 1, 32, -30, 45, 32, 4); for (let y = -28; y < 30; y += 6) g.r('steel', 5, 33, y, 44, y + 2, .5);
    g.r('foe', 3, 0, -28, 34, 32, 6).r('foe2', 8, 0, -18, 24, 24, 3).p('steel', 4, [6,-28, 24,-28, 15,-46], 9, 1).r('black', 9, 6, -31, 24, -28, 1)
     .e('foe', 10, 0, 2, 11, 11, 7).e('mag', 17, 0, 2, 4, 4, 2).e('black', 10, 18, -8, 4, 4, 2).e('black', 10, 18, 14, 4, 4, 2); g.sym = false; for (let x = -22; x < 24; x += 7) g.p('black', 9.5, [x, 27, x + 4, 27, x + 1, 31, x - 3, 31], .3);
  },
  ray(g) { // Rejnok
    g.t('foe2', 2, 0, 24, 46, 3, 1).p('foe', 2, [0,-32, 12,-34, 22,-22, 48,-10, 70,12, 46,12, 24,20, 10,30, 0,32], 14, .8).p('foe2', 10, [0,-20, 10,-16, 14,2, 6,22, 0,24], 5)
     .e('mag', 9, 15, -23, 3, 4, 2).e('black', 11, 32, -2, 4, 3, 2).e('black', 9, 46, 3, 3, 2.5, 2).e('cyan', 15, 0, 2, 3, 8, 2).p('black', 7, [18,8, 28,5, 29,7, 19,10], .5).p('black', 7, [17,13, 25,10, 26,12, 18,15], .5);
  },
  breaker(g) { // Ledoborec: létající loď s příďovým klínem
    g.p('foe', 2, [0,-62, 10,-44, 22,-22, 25,10, 23,46, 14,58, 0,60], 8, .9).p('steel', 5, [0,-63, 10,-44, 16,-32, 0,-38], 4).p('foe2', 9, [0,-30, 13,-16, 16,10, 15,42, 0,48], 2)
     .e('black', 11, 0, -16, 6, 6, 4).t('steel', 14, 2.5, -30, -16, 1.2).e('black', 11, 0, 4, 6, 6, 4).t('steel', 14, 2.5, -10, 4, 1.2).r('ivory', 11, 0, 18, 11, 32, 4).r('glass', 15, 0, 18, 10, 21, .5).e('mag', 12, 0, 40, 5, 4, 2);
    for (const y of [-8, 8, 24, 40]) g.r('steel', 6, 23, y, 33, y + 4, 1.5); g.e('foe2', 3, 30, 50, 5, 8, 5);
  },
  claw(g) {
    g.p('foe', 2, [6,-6, 24,-20, 34,-16, 36,4, 30,24, 24,26, 27,8, 24,-4, 8,10], 4).t('steel', 5, 27, 8, 28, 2).p('foe2', 5, [20,-14, 30,-12, 31,2, 27,2, 25,-6], 2)
     .p('foe2', 3, [0,-24, 8,-20, 12,-4, 9,16, 0,20], 6, .8).e('black', 8, 0, -12, 5, 6, 2).e('mag', 9, 0, 4, 4, 5, 3).t('black', 4, 7, -26, -16, 2.4);
  },
  whale(g) {
    g.p('foe2', 1, [10,-30, 46,-44, 48,-34, 14,-12], 2).p('foe2', 1, [12,10, 38,18, 38,26, 12,24], 2).e('foe', 2, 0, 0, 24, 52, 16)
     .r('foe2', 15, 0, -34, 7, 30, 2).e('foe', 6, 42, -38, 5, 9, 5).e('foe', 6, 36, 22, 5, 8, 5).e('black', 14, 15, -12, 4, 4, 3).e('black', 14, 15, 14, 4, 4, 3)
     .e('mag', 18, 0, 36, 4, 5, 3).e('glass', 17, 0, 22, 4, 6, 2).r('black', 18, 0, -20, 4, -2, 1);
  },
  mill(g) {
    g.e('foe2', 2, 0, 0, 46, 46, 8).e('black', 2, 0, 0, 33, 33, 1); g.sym = false;
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, c = Math.cos(a), s = Math.sin(a), q = (r, w) => [c*r - s*w, s*r + c*w]; g.p('foe', 5, [...q(10,5), ...q(42,4), ...q(42,-4), ...q(10,-5)], 2).e('steel', 9, c * 39, s * 39, 6).e('mag', 14, c * 39, s * 39, 2, 2, 1); }
    g.e('foe', 8, 0, 0, 15, 15, 9).e('mag', 16, 0, 0, 5, 5, 3);
  },
  hammer(g) {
    g.p('foe', 2, [0,-30, 20,-22, 70,-26, 74,-4, 50,14, 20,18, 0,34], 7, .7).p('foe2', 7, [24,-16, 62,-19, 64,-8, 46,6, 24,9], 3)
     .e('black', 9, 34, -4, 6, 6, 3).e('black', 9, 53, -8, 5, 5, 3).e('red', 11, 34, -4, 2.5, 2.5, 1).t('steel', 8, 69, -20, 10, 2.5).p('foe2', 8, [0,-22, 9,-14, 10,10, 0,26], 5).e('glass', 13, 0, -8, 5, 7, 3).e('mag', 13, 0, 14, 4, 5, 3).t('black', 6, 14, -34, -22, 4).t('black', 6, 27, -31, -20, 3);
  },
};
const SIZE = { player:[40,40], dart:[24,24], hunter:[30,30], rotor:[36,36], bomber:[60,60], kami:[22,22], turret:[26,26], tank:[24,24], silo:[30,26], hall:[42,30], radar:[26,26], house:[26,22], crate:[14,14], repair:[14,14], cell:[14,14], bomb:[16,16], rubble:[34,30], claw:[78,60], whale:[104,108], mill:[96,96], hammer:[152,72],
  bigtank:[30,28], capsules:[32,26], barn:[42,30], windmill:[22,22], truck:[24,24], platform:[44,32], mast:[24,24], stilt:[26,22], boat:[32,32], turret2:[24,24], turret3:[26,26], saltworks:[42,28], tent:[26,20], crawler:[26,26], digger:[44,28], derrick:[24,24], solar:[44,30], dome:[26,26], dock:[44,30], depot:[44,30], container:[24,18], block:[40,30], reactor:[26,26], kiosk:[22,20],
  scythe:[132,66], scorp:[78,118], ram:[94,96], ray:[144,98], breaker:[72,128] };
const cache = new Map();
function spr(name, a = 0, b = 0) {
  const ai = ((Math.round(a / TAU * 24) % 24) + 24) % 24, k = name + ai + '|' + b;
  let v = cache.get(k);
  if (!v) cache.set(k, v = art(...SIZE[name], DRAW[name], { a: ai / 24 * TAU, b }));
  return v;
}
function setFoes(i) { MAT.foe = ramp(FOES[i][0]); MAT.foe2 = ramp(FOES[i][1]); cache.clear(); }
setFoes(0);

/* ---------- výbuchy a mraky ---------- */
const hash = (x, y, s = 0) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, seed, perY = 1e9) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx*fx*(3-2*fx), v = fy*fy*(3-2*fy);
  const Y = q => ((q % perY) + perY) % perY, a = Y(iy), b = Y(iy + 1);
  return lerp(lerp(hash(ix, a, seed), hash(ix+1, a, seed), u), lerp(hash(ix, b, seed), hash(ix+1, b, seed), u), v);
}
const FIRE = ramp(['#191214','#3b2a2a','#6d3b2c','#c23a14','#ff7a12','#ffc92e','#fff6c0','#ffffff'], 16);
const BOOM = [14, 26, 46].map((R, n) => Array.from({ length: 14 }, (_, f) => {
  const S = R * 2, c = mkCanvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), t = f / 13;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = (i + .5 - R) / R, dy = (j + .5 - R) / R, r = Math.hypot(dx, dy);
    const nz = noise(i / (R * .28), j / (R * .28) + t * 3, 7 + n) * .6 + noise(i / (R * .12), j / (R * .12) + t * 4, 9) * .4;
    const size = .35 + .65 * Math.sqrt(t), heat = (1 - r / size) * 1.5 + nz * .9 - t * 1.15 - .1;
    if (r > size * (.72 + nz * .45) || nz < (t - .45) * 1.35) continue;
    const q = FIRE[clamp(Math.round(heat * 15 + BAYER[(j&3)*4+(i&3)] * 2), 0, 15)];
    im.data.set([q[0], q[1], q[2], t > .7 ? 190 : 255], (j * S + i) * 4);
  }
  x.putImageData(im, 0, 0); return c;
}));
const CLOUDS = [0,1,2].map(n => { const W = 150, H = 80, c = mkCanvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const r = Math.hypot((i-W/2)/(W/2), (j-H/2)/(H/2)), v = noise(i/22, j/16, n+30)*.6 + noise(i/9, j/8, n+40)*.4 - r*.62;
    const q = clamp(Math.floor((v + BAYER[(j&3)*4+(i&3)]*.06) * 9), 0, 3); if (q) im.data.set([255, 250, 238, q * 26], (j*W+i)*4);
  } x.putImageData(im, 0, 0); return c; });
