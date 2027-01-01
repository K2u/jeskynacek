'use strict';
// Hangár: pozadí se spočítá jednou (světla a odlesky v plných barvách, pak dithering), pohyb se kreslí navrch.
const HG = { bg: null, V: 0, key: '' };
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const grad = (stops, t) => { const s = clamp(t, 0, .9999) * (stops.length - 1), i = s | 0; return mix(stops[i], stops[i + 1], s - i); };
const SKY = ['#2b1d4a','#6d2c5c','#c4454d','#f5803e','#ffcf78'].map(hex), SEA = ['#f0a05c','#8a5a5e','#2b6470','#0f4650','#0a3440'].map(hex);

const PROPS = {
  rack(g) { // stojan s raketami
    g.r('black', 0, 0, 22, 20, 27, 2).r('steel', 1, 17, -26, 20, 26, 1).r('steel', 1, 0, -10, 20, -7, 1).r('steel', 1, 0, 10, 20, 13, 1); g.sym = false;
    for (const x of [-11, 0, 11]) g.p('steel', 3, [x-5,22, x-3,11, x+3,11, x+5,22], 1).t('ivory', 3, x, -14, 20, 3.4).t('brick', 3, x, -23, -14, .5, 3.4).r('yellow', 7, x - 3, 2, x + 3, 5, .5);
  },
  bench(g) { // ponk s nářadím
    g.sym = false; g.r('steel', 1, -25, -4, 25, 1, 2).r('rust', 0, -23, 1, -4, 20, 2).r('black', 1, 6, 1, 9, 20, 1).r('black', 1, 20, 1, 23, 20, 1);
    for (const y of [3, 9, 15]) g.r('brick', 2, -21, y, -6, y + 4, 1).r('steel', 4, -16, y + 1, -11, y + 2, .5);
    g.r('yellow', 2, -20, -12, -4, -4, 2).r('black', 4, -15, -15, -9, -13, 1).t('steel', 2, 12, -12, -4, 2.5).r('steel', 3, 7, -13, 17, -10, 1).e('glass', 1, 20, -7, 2.5, 3, 2);
  },
  barrel(g) { g.t('brick', 1, 0, -11, 11, 7.5).r('black', 9, 0, -5, 7.4, -4, .2).r('black', 9, 0, 4, 7.4, 5, .2).e('steel', 2, 0, -11, 7.4, 2.4, 2).e('black', 5, 3, -11, 1.5, .8, .5); },
  box(g) { g.sym = false; g.r('wood', 1, -14, -5, 14, 13, 2).p('wood', 3, [-14,-5, -10,-12, 18,-12, 14,-5], 1).r('yellow', 4, -3, -5, 3, 13, .5).r('black', 4, -12, 8, -6, 11, .5); },
  cart(g) { // palivový vozík
    g.sym = false; g.e('black', 1, -16, 12, 5, 5, 2).e('black', 1, 16, 12, 5, 5, 2).e('steel', 3, -16, 12, 2).e('steel', 3, 16, 12, 2).r('black', 1, -24, 6, 24, 9, 1)
     .r('yellow', 2, -23, -9, 23, 6, 6).r('black', 8, -3, -9, 1, 6, .5).r('black', 8, 5, -9, 9, 6, .5).r('steel', 3, -14, -13, -8, -9, 1).t('black', 2, 26, -4, 10, 1);
  },
};
const PSIZE = { rack: [44, 56], bench: [54, 44], barrel: [18, 28], box: [38, 30], cart: [58, 40] };

function buildHangar(V) {
  const c = mkCanvas(W, H), q = c.getContext('2d'), im = q.createImageData(W, H), cl = Math.round(V * .2), fl = Math.round(V * (V > 300 ? .42 : .47)), hz = Math.round(cl + (fl - cl) * .6);
  const L = 54, R = W - 54, lampX = [92, 228], py = Math.round(V * (V > 300 ? .72 : .715)), depth = V - fl;
  const inDoor = (x, y) => y >= cl && y < fl && x >= L + Math.max(0, 14 - (y - cl)) && x < R - Math.max(0, 14 - (y - cl));
  const sunX = 206, sunY = hz - 9;
  const towers = [[78, 15, 5], [87, 23, 4], [96, 11, 9], [246, 19, 4], [254, 9, 10]]; // obrysy čerpadel na obzoru
  const outside = (x, y) => {
    const sd = Math.hypot(x - sunX, y - sunY);
    if (y < hz) {
      if (sd < 12) return [255, 244, 206];
      for (const [tx, h, w] of towers) if (Math.abs(x - tx) < w / 2 && y > hz - h) return [104, 50, 72];
      if (x > 236 && x < 262 && y === hz - 16) return [104, 50, 72];
      let k = grad(SKY, (y - cl) / (hz - cl));
      const cloud = noise(x / 34, y / 5, 61) * .65 + noise(x / 13, y / 3, 62) * .35;
      if (cloud > .52) k = mix(k, y > hz - (hz - cl) * .45 ? [255, 190, 120] : [176, 74, 92], clamp((cloud - .52) * 4, 0, .75));
      return mix(k, [255, 226, 150], clamp(.75 - sd / 62, 0, .75));
    }
    const t = (y - hz) / (fl - hz), rw = 5 + t * 62, d = Math.abs(x - 160);
    if (d < rw) { // ranvej na pilířích
      if (d > rw - 1 - t * 2) return [246, 198, 110];
      if (d < .6 + t * 1.6 && Math.sin(18 / (t + .12)) > 0) return [255, 240, 200];
      return mix([150, 96, 84], [70, 66, 74], t);
    }
    let k = grad(SEA, t); const w = noise(x / (4 + t * 14), y * (1.5 - t), 71);
    if (w > .62) k = mix(k, [255, 180, 110], .3);
    const g = Math.abs(x - sunX) / (7 + t * 26); if (g < 1 && w > .35) k = mix(k, [255, 226, 150], (1 - g) * .8);
    return k;
  };
  const wall = (x, y) => { // rovné stěny a strop
    if (y < cl) {
      let b = 16 + y / cl * 16; const u = ((x + 400) % 40), s = cl - 13;
      if (y > s && y < s + 3 || y > cl - 4) b = 74 - (y & 1) * 20; else if (y >= s + 3 && Math.abs(Math.abs(u - 20) - (y - s - 3) * 2.2) < 1.3) b = 58; else if (x % 80 < 3) b = 42;
      return [b * .75, b * .98, b];
    }
    let b = 40 + noise(x / 7, y / 9, 81) * 10; const m = x < 160 ? x : W - 1 - x;
    if (m % 18 < 1) b *= .5; else if (m % 18 < 2) b *= 1.45; if ((y - cl) % 34 < 1) b *= .6;
    if (m > 46) { b = 84 - (m - 46) * 5; if (y > fl - 26) { return (x + y) % 12 < 6 ? [226, 170, 40] : [34, 28, 26]; } }
    if (m > 5 && m < 10) b = [60, 104, 128, 92, 54][m - 5];
    let k = [b * .72, b * 1.02, b]; return mix(k, [255, 150, 90], clamp((m - 20) / 54, 0, .32));
  };
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) {
    let col;
    if (y < fl) col = inDoor(x, y) ? outside(x, y) : wall(x, y);
    else {
      const d = (y - fl) / depth, z = 1 / (d + .22), px = (x - 160) * z, pz = z * 9;
      let b = 60 + noise(px / 9 + 40, pz * 3, 91) * 16 - d * 10; const e = Math.abs(px % 46), f = Math.abs(pz % 3.1); if (e < .8 * z || f < .09 * z * (.4 + .3 / z)) b *= .62;
      col = [b * .92, b, b * .98];
      // mokrá podlaha odráží vrata
      const my = fl - 1 - (y - fl) * (fl - cl) / depth * 1.15, mx = x + (noise(x / 5, y / 2, 95) - .5) * 9;
      if (my > cl) { const wet = .3 + noise(px / 26 + 9, pz, 97) * .55; col = mix(col, inDoor(mx, my) ? outside(mx | 0, my | 0) : wall(clamp(mx | 0, 0, W - 1), my | 0), clamp(wet * (1 - d * 1.05), 0, .62)); }
      const r = Math.hypot((x - 160) / 92, (y - py - 6) / (V > 300 ? 62 : 42)), a = Math.atan2(y - py - 6, (x - 160) / 2);
      if (r < 1 && r > .945) col = mix(col, [255, 198, 41], .85); else if (r < .9 && r > .84 && ((a / TAU * 36 + 36) | 0) % 2) col = mix(col, [240, 232, 205], .5);
      const l = Math.hypot((x - 160) / 120, (y - py) / (V > 300 ? 90 : 62)); const li = (V > 300 ? .95 : .72) + Math.max(0, 1 - l) * 1.0; col = [col[0] * li * 1.04, col[1] * li, col[2] * li * .9];
    }
    for (const lx of lampX) { const dy = y - cl - 3; if (dy > 0 && y < py + 30) { const a = Math.abs(x - lx - (160 - lx) * dy / V * .45) / (5 + dy * .3); if (a < 1) { const g = (1 - a) * .2 * (1 - dy / V); col = mix(col, [255, 232, 170], g); } } }
    const o = k * 4, dz = BAYER[(y & 3) * 4 + (x & 3)]; for (let n = 0; n < 3; n++) im.data[o + n] = clamp(Math.round(col[n] / 15 + dz) * 15, 0, 255); im.data[o + 3] = 255;
  }
  q.putImageData(im, 0, 0);
  for (const x of lampX) { const a = art(24, 12, g => g.p('steel', 1, [0,-5, 3,-5, 10,2, 0,2], 2).r('lamp', 3, 0, 2, 8, 4, 0)); q.fillStyle = '#101a1c'; q.fillRect(x - 1, 0, 2, cl - 4); q.drawImage(a.c, x - 12, cl - 7); }
  const put = (n, x, y, s = 1) => { const a = art(...PSIZE[n], PROPS[n], { s }); q.fillStyle = 'rgba(4,10,14,.45)'; q.beginPath(); q.ellipse(x + 3, y - 1, a.w * .48, a.w * .1 + 2, 0, 0, TAU); q.fill(); q.drawImage(a.c, Math.round(x - a.w / 2), Math.round(y - a.h + 1)); };
  const k = V > 300 ? 1.35 : 1; HG.weld = [27 + 12 * k, fl + 10 - 31 * k];
  put('bench', 27, fl + 10, k); put('rack', 293, fl + 9, k);
  put('barrel', 12, fl + depth * .42, k); put('barrel', 27, fl + depth * .5, k);
  put('box', 300, fl + depth * .47, k); put('box', 286, fl + depth * .66, k * 1.1); put('box', 297, fl + depth * .52 - 14 * k, k * .8);
  if (V > 300) { put('cart', 52, V - 22, 1.5); put('box', 272, V - 14, 1.7); put('barrel', 236, V - 10, 1.6); }
  // krajní stmívání
  const v = q.createRadialGradient(160, V * .6, V * .45, 160, V * .6, Math.max(190, V * .75)); v.addColorStop(0, 'rgba(4,10,16,0)'); v.addColorStop(1, 'rgba(4,10,16,.36)'); q.fillStyle = v; q.fillRect(0, 0, W, H);
  Object.assign(HG, { bg: c, V, cl, fl, hz, py, sunX, L, R });
  HG.ship = solid(V > 300 ? 3.7 : clamp(V / 60, 2.2, 3.2)); HG.spare = solid(1.45);
}
// letoun v šikmém pohledu: zploštělý sprite s boky z posunutých obrysů
function solid(s) {
  const a = art(40, 40, DRAW.player, { s, q: .7 }), t = Math.round(s * 1.7), c = mkCanvas(a.w, a.h + t), x = c.getContext('2d');
  const side = mkCanvas(a.w, a.h), y = side.getContext('2d'); y.drawImage(a.c, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = 'rgba(38,24,34,.78)'; y.fillRect(0, 0, a.w, a.h);
  for (let i = t; i > 0; i--) x.drawImage(side, 0, i); x.drawImage(a.c, 0, 0); return { c, sh: a.sh, w: a.w, h: a.h, s };
}
function parked(o, x, y) {
  const g = Math.round(o.s * 3); S(o, x + g * .7, y + g * 1.5, o.sh); S(o, x, y + g * 1.3, o.sh);
  cx.fillStyle = '#15181c'; for (const [a, b] of [[-7, 5], [7, 5], [0, -7]]) { cx.fillRect(x + a * o.s - o.s / 2 | 0, y + b * o.s * .7 | 0, Math.max(1, o.s | 0), g + 3); }
  cx.drawImage(o.c, Math.round(x - o.w / 2), Math.round(y - o.h / 2));
}
function drawHangar() {
  const f = ui.querySelector('footer'); if (!f && !HG.bg) return;
  const V = f ? Math.round(H * (1 - f.offsetHeight / stage.clientHeight)) : HG.V, key = H + '|' + V;
  if (HG.key !== key) { buildHangar(V); HG.key = key; }
  cx.drawImage(HG.bg, 0, 0); const t = calm ? 0 : time, { fl, hz, cl, py } = HG;
  // třpyt na moři a naváděcí světla ranveje
  for (let i = 0; i < 26; i++) { const k = hash(i, Math.floor(t * 3 + i * .37), 3), y = hz + 2 + k * (fl - hz - 4), x = HG.sunX + (hash(i, 5, Math.floor(t * 3 + i * .37)) - .5) * (14 + (y - hz) * 1.5); if (Math.abs(x - 160) > 8 + (y - hz) / (fl - hz) * 62 && x < HG.R - 2) { cx.fillStyle = '#fff0b8'; cx.fillRect(x | 0, y | 0, 2, 1); } }
  for (let i = 0; i < 6; i++) { const u = (i / 6) ** 1.6, y = lerp(hz + 2, fl - 2, u), d = 6 + u * 60, on = 5 - Math.floor(t * 7) % 9 === i; cx.fillStyle = on ? '#ffffff' : '#ff6a4a'; const s = u > .4 ? 2 : 1; cx.fillRect(160 - d | 0, y | 0, s, s); cx.fillRect(160 + d | 0, y | 0, s, s); }
  if (Math.sin(t * 3) > 0) { cx.fillStyle = '#ff4838'; cx.fillRect(86, hz - 24, 2, 2); cx.fillRect(245, hz - 20, 2, 2); }
  const n = prof.own.letoun || 0; if (n > 0) parked(HG.spare, 84, fl + 19); if (n > 1) parked(HG.spare, 236, fl + 19);
  parked(HG.ship, 160, py - 4);
  if (!calm) {
    const c = t % 7, [wx, wy] = HG.weld; // svářeč u ponku
    if (c < 1.7 && hash(Math.floor(t * 24), 1) > .3) { cx.fillStyle = 'rgba(150,220,255,.16)'; cx.beginPath(); cx.arc(wx, wy, 15, 0, TAU); cx.fill(); cx.fillStyle = '#fff'; cx.fillRect(wx - 1 | 0, wy - 1 | 0, 3, 3); for (let i = 0; i < 7; i++) { const a = hash(i, Math.floor(t * 12), 8), b = (t * 2.6 + i * .31) % 1; cx.fillStyle = b < .5 ? '#ffe9a0' : '#ff8a2a'; cx.fillRect(wx + (a - .5) * 34 * b | 0, wy - 9 * b + 30 * b * b | 0, 1, 1); } }
    for (let i = 0; i < 22; i++) { const y = cl + 8 + (hash(i, 2) * 300 + t * (2 + hash(i, 4) * 4)) % (HG.V - cl - 12), x = 60 + hash(i, 3) * 200 + Math.sin(t * .5 + i) * 6; cx.fillStyle = 'rgba(255,236,190,.4)'; cx.fillRect(x | 0, y | 0, 1, 1); } // prach ve světle
  }
}
