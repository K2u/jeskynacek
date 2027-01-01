'use strict';
const TW = 320, TL = 1536;
// Terén se v ose y opakuje po TL pixelech, takže může běžet donekonečna i při souboji s bossem.
// Každá mise má vlastní krajinu (0-8) i vlastní průběh silnice nebo plavební dráhy.
const ROADS = [[62,3,26,7,1],[80,2,14,5,2],[46,1,16,3,0],[95,1,10,4,1],[50,4,34,6,3],[70,2,30,3,.5],[62,3,20,8,4],[84,2,18,5,5],[14,1,0,1,0]];
let ROAD = ROADS[0];
const roadX = row => 160 + Math.sin(row / TL * TAU * ROAD[1] + ROAD[4]) * ROAD[0] + Math.sin(row / TL * TAU * ROAD[3] + 1) * ROAD[2];
function makeTerrain(theme, seed) {
  ROAD = ROADS[theme];
  const H = new Float32Array(TW * TL), at = (x, y) => H[((y + TL) % TL) * TW + clamp(x, 0, TW - 1)];
  const fb = (x, y, s) => noise(x/96, y/96, s, TL/96)*.5 + noise(x/48, y/48, s+1, TL/48)*.26 + noise(x/24, y/24, s+2, TL/24)*.14 + noise(x/6, y/6, s+3, TL/6)*.1;
  const grids = new Map();
  const cell = (x, y, S, s) => { // [vzdálenost od hrany, id, vzdálenost od středu]; středy buněk se počítají jen jednou
    const n = TL / S, w = Math.ceil(TW / S) + 4; let g = grids.get(S);
    if (!g) { g = new Float32Array(w * n * 3); for (let r = 0, o = 0; r < n; r++) for (let q = 0; q < w; q++) { g[o++] = .15 + .7 * hash(q - 2, r, s); g[o++] = .15 + .7 * hash(q - 2, r, s + 1); g[o++] = hash(q - 2, r, s + 2); } grids.set(S, g); }
    const cx = Math.floor(x / S), cy = Math.floor(y / S); let a = 1e9, b = 1e9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const o = (((cy + j + n) % n) * w + cx + i + 2) * 3, dx = (cx + i + g[o]) * S - x, dy = (cy + j + g[o + 1]) * S - y, d = dx * dx + dy * dy;
      if (d < a) { b = a; a = d; id = g[o + 2]; } else if (d < b) b = d;
    } a = Math.sqrt(a); return [Math.sqrt(b) - a, id, a];
  };
  for (let y = 0, k = 0; y < TL; y++) {
    const rx = roadX(y), rv = 160 + Math.cos(y / TL * TAU * 3 + 1) * 84; // řeka v misi 2
    for (let x = 0; x < TW; x++, k++) {
      let h = clamp((fb(x, y, seed) - .5) * 1.6 + .5, 0, 1); const rd = Math.abs(x - rx);
      if (theme === 1) h = clamp(.45 + (Math.abs(x - rv) - 25) / 90, .2, .6) + (h - .5) * .3;
      if (theme === 2) h = Math.min(h - .13, .3 + rd / 110);
      if (theme === 3) h -= .13;
      if (theme === 4) h = clamp(.3 + cell(x, y, 128, seed)[2] / 105 + (h - .5) * .45, 0, 1);
      if (theme === 7) h = Math.min(h * .6 + .32, .3 + rd / 120);
      if (theme === 8) h += .1;
      H[k] = h;
    }
  }
  const P = [
    { sea: ['#0b3a47','#12616a','#2c8f8c','#8fd0b4'], sand: ['#7a5a34','#c8a262','#f0d694'], land: ['#23341c','#4a6428','#7f9238','#c3c35c'], f: [['#6d5a1e','#b99a34','#e8cf66'],['#3a5a22','#6c8f34','#a9c258'],['#5a3a24','#8f6238','#c29458']], road: ['#4c4238','#8e8068','#c5b593'] },
    { sea: ['#1a2c33','#2f4a4c','#58756a','#b5c0a0'], sand: ['#4c3a28','#86683f','#bd9c62'], land: ['#3b1c14','#86391c','#c8682a','#f0ac4c'], f: [['#7a4a16','#c98a2a','#f4cc62'],['#5a2a1c','#9a4a2c','#d07c48'],['#55501e','#8c8230','#c4b854']], road: ['#3c3230','#786860','#ac9a88'] },
    { sea: ['#053a5c','#0a6c94','#22a8b8','#8ceadc'], sand: ['#a8845a','#ecd09a','#fff4d2'], land: ['#12402e','#1f7244','#50a850','#b4dc70'] },
    { salt: ['#9a7f86','#d6b9b0','#f3e2d2','#ffffff'], rock: ['#3d1a1c','#8a3d2a','#c8764a','#f0bd88'], pool: ['#7a2f4c','#c45a72','#f09a98'], road: ['#5a3a34','#94685a','#c99c86'] },
    { rock: ['#1c1a20','#4a4044','#80706a','#b8a48c','#e0cfac'], lake: ['#0a4a4a','#1a9488','#70dcb8'], road: ['#5c4a3a','#9a8060','#ccb088'] },
    { dune: ['#6a2f1c','#b8642a','#e8a048','#ffdc8c'], rock: ['#2a1a20','#5c3a38','#94685a'], road: ['#4a3430','#84645a','#b8987c'] },
    { sea: ['#070b1f','#101a3c','#1d3160','#3f5f92'], ice: ['#26365f','#5b7fb0','#a6cde0','#f0fbff'], road: ['#14151f','#2c2e3e','#565a6e'] },
    { sea: ['#0a2430','#124454','#2a7484'], snow: ['#5c7094','#a4b8d0','#e0e8f0','#ffffff'], pine: ['#08201e','#123c34','#2c6450'] },
    { sea: ['#0c0616','#1c1030','#3c2450'], roof: ['#1a1426','#3a2e4a','#5e4e6c','#8c7c94'], road: ['#0c0a12','#1e1a28','#383244'], park: ['#0c201c','#1c4434','#3c6c48'] },
  ][theme];
  const R = {}; for (const k in P) R[k] = k === 'f' ? P.f.map(s => ramp(s, 9)) : ramp(P[k], k === 'road' ? 9 : 13);
  const c = mkCanvas(TW, TL), ctx = c.getContext('2d'), im = ctx.createImageData(TW, TL), d = im.data;
  for (let y = 0, k = 0; y < TL; y++) { const rx = roadX(y); for (let x = 0; x < TW; x++, k++) {
    const h = H[k], dz = BAYER[(y&3)*4+(x&3)], sl = (at(x+1, y) - at(x-1, y)) + (at(x, y+1) - at(x, y-1)), rd = Math.abs(x - rx);
    const pick = (r, t) => r[clamp(Math.round(t * (r.length - 1) + dz * .95), 0, r.length - 1)];
    const wave = noise(x/9, y/3, 77, TL/3); let q;
    if (theme <= 2) { // delta, podzimní pole u řeky, tropické ústí
      if (h < .44) { q = pick(R.sea, (theme === 2 ? Math.max(0, h * 2.5 - .25) : h * 1.35) + (wave > .78 ? .22 : 0) + sl * .5); if (h > .425) q = R.sea[12]; }
      else if (h < (theme === 2 ? .5 : .475)) q = pick(R.sand, .55 + sl * 4);
      else {
        const CW = theme ? 64 : 40, off = theme ? y * .25 : Math.floor(y/48)*17, u = Math.floor(x + off), gx = Math.floor(u / CW), gy = Math.floor(y/32), hh = hash(gx, gy, seed), ex = u % CW, ey = y % 32;
        if (theme < 2 && (theme || h < .62) && hh > (theme ? .25 : .42)) { const f = R.f[(hh*97|0) % 3]; q = ex < 1 || ey < 1 ? R.land[2] : pick(f, .5 + sl*3 + (((hh*31|0)&1 ? x : y) % 4 < 2 ? .14 : -.1)); }
        else { const tree = noise(x/4, y/4, 51, TL/4); q = pick(R.land, tree > .6 && h > .5 ? .1 + (tree-.6)*1.4 + sl*2 : .5 + sl*5 + (noise(x/2, y/2, 5, TL/2)-.5)*.25); }
      }
      if (theme === 2 && Math.abs(rd - 17) < 1.6 && y % 64 < 3) q = [226, 72, 45]; // bóje
    } else if (theme === 3) {
      const [e, id] = cell(x, y, 24, seed);
      if (h < .5) q = id < .24 && e > 2 ? pick(R.pool, .5 + id*2 + noise(x/8, y/3, 3, TL/3)*.3) : pick(R.salt, e < 1.3 ? .98 : .48 + id*.2 + sl*3 - (e < 3 ? .16 : 0));
      else q = pick(R.rock, .45 + sl * 6 + (noise(x/3, y/3, 8, TL/3)-.5)*.3);
    } else if (theme === 4) { // jámový lom: soustředné terasy s jezírkem na dně
      if (h < .36) q = h > .345 ? R.lake[12] : pick(R.lake, h * 1.3 + (wave > .75 ? .2 : 0));
      else { const st = v => Math.floor(v * 15), a = st(h), up = st(at(x-1, y-1)), up2 = st(at(x-2, y-2)), dn = st(at(x+1, y+1));
        q = pick(R.rock, .26 + (a-5)*.045 + (up < a ? .36 : up > a || up2 > a ? -.26 : 0) + (dn < a ? -.1 : 0) + (noise(x/2, y/2, 8, TL/2)-.5)*.2); }
    } else if (theme === 5) { // duny
      if (h > .66) q = pick(R.rock, .5 + sl * 7 + (noise(x/3, y/3, 8, TL/3)-.5)*.4);
      else { const s = y / TL * TAU * 40 + x * .07 + h * 13, v = Math.sin(s), rip = Math.sin(y / TL * TAU * 300 + x * .5 + h * 50); q = pick(R.dune, .5 + (v > .1 ? .28 - v * .16 : v * .26) + rip * .05 + sl * 2 + (h > .645 ? -.35 : 0)); }
    } else if (theme === 6) {
      const [e, id] = cell(x, y, 32, seed), ice = id*.55 + h*.6 > .56;
      if (ice && e > 3) q = pick(R.ice, .5 + sl*4 + (noise(x/5, y/5, 6, TL/5)-.5)*.22 + (e < 5 ? .22 : 0));
      else q = pick(R.sea, .25 + h*.35 + (ice ? -.2 : 0) + (noise(x/10, y/3, 77, TL/3) > .8 ? .25 : 0));
    } else if (theme === 7) { // zasněžený břeh s prolomenou plavební dráhou
      if (h < .44) { const [e, id] = cell(x, y, 12, seed); q = id > .72 && e > 2.5 ? pick(R.snow, .7) : pick(R.sea, .35 + h * .5 + (wave > .76 ? .25 : 0)); if (h > .42) q = R.snow[12]; }
      else { const e = cell(x, y, 96, seed + 9)[0], fo = noise(x/32, y/32, 33, TL/32), tr = noise(x/3, y/4, 52, TL/4);
        if (e < 2.4 && fo < .5) q = pick(R.sea, .25 + e * .25); else if (fo > .56 && tr > .46) q = pick(R.pine, (tr - .46) * 2.2); else q = pick(R.snow, .66 + sl * 7 + (noise(x/14, y/5, 6, 307)-.5) * .2 - (fo > .56 ? .25 : 0)); }
    } else { // noční přístavní město
      const bw = 40, bh = 48, gx = Math.floor((x - 0) / bw), gy = Math.floor(y / bh), ex = x % bw, ey = y % bh, id = hash(gx, gy, seed);
      if (at(gx * bw + 20, gy * bh + 24) < .47 && rd > 24) { q = pick(R.sea, .3 + (wave > .74 ? .35 : 0) + (ex < 2 || ey < 2 ? .5 : 0)); if (wave > .84) q = [200, 120, 70]; }
      else if (ex < 5 || ey < 5) { q = pick(R.road, .45); if ((ex === 2 && ey % 16 === 8) || (ey === 2 && ex % 14 === 7)) q = [255, 206, 120]; else if ((ex === 2 && Math.abs(ey % 16 - 8) < 3) || (ey === 2 && Math.abs(ex % 14 - 7) < 3) || (Math.abs(ex - 2) < 2 && ey % 16 === 8) || (Math.abs(ey - 2) < 2 && ex % 14 === 7)) q = [126, 84, 72]; }
      else { const split = 12 + (id * 97 | 0) % 18, vert = id > .5, s2 = vert ? ex > split : ey > split + 4, t = hash(gx * 2 + s2, gy, seed + 3), lx = vert && s2 ? ex - split : ex - 5, ly = !vert && s2 ? ey - split - 4 : ey - 5;
        const endX = vert && !s2 ? split - ex : bw - 1 - ex, endY = !vert && !s2 ? split + 4 - ey : bh - 1 - ey;
        if (t < .14) q = pick(R.park, noise(x/3, y/3, 12, TL/3)); // parčík
        else if (lx < 1 || ly < 1) q = R.roof[11]; else if (endX < 2) q = R.roof[1]; else if (endY < 8) q = (x & 1) && (endY & 1) && hash(x, y, 44) > .45 ? [255, 214, 130] : R.roof[2]; // okna
        else q = pick(R.roof, .32 + t * .35 + (lx % 9 === 4 && ly % 8 > 4 ? .2 : 0)); }
    }
    if (theme !== 2 && theme !== 7) {
      if (rd < 6) { q = rd > 5 ? R.road[0] : rd < .7 && y % 12 < 6 ? [240, 226, 180] : pick(R.road, .5 + (noise(x/2, y/2, 4, TL/2)-.5)*.3); if (theme === 6 && y % 32 < 2 && rd > 3) q = [255, 214, 120]; if (theme === 8 && rd > 4 && y % 8 < 1) q = [255, 90, 70]; }
      else if (rd < 9 && x > rx) q = q.map(v => v * .6 | 0);
    }
    d[k*4] = q[0]; d[k*4+1] = q[1]; d[k*4+2] = q[2]; d[k*4+3] = 255;
  } }
  ctx.putImageData(im, 0, 0);
  return c;
}
