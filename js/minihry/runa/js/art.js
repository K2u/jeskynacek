'use strict';
/* Veškerá grafika vzniká kódem: pixelové štětce + automatický obrys. */
const TAU = Math.PI * 2;
const INK = '#1b1424';
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hash = (x, y = 0) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

function pen(c) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const E = (cx, cy, rx, ry, col) => {
    c.fillStyle = col;
    for (let y = Math.ceil(-ry); y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .4))) + .3);
      c.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1);
    }
  };
  const P = (pts, col) => {
    c.fillStyle = col;
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], t = y + .5;
        if ((a[1] <= t) !== (b[1] <= t)) xs.push(a[0] + (t - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) c.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1);
    }
  };
  const L = (x0, y0, x1, y1, col, t = 1) => {
    c.fillStyle = col;
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
    for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n - (t - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (t - 1) / 2), t, t);
  };
  return { R, E, P, L, c };
}

/* Upeče sprite; ox/oy = kotva (chodidla). */
function bake(w, h, ox, oy, fn, outline = INK, under = null) {
  const s = mkCanvas(w, h), c = s.getContext('2d', { willReadFrequently: true });
  fn(pen(c));
  if (outline) {
    const d = c.getImageData(0, 0, w, h).data, a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    c.fillStyle = outline;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) c.fillRect(x, y, 1, 1);
  }
  if (under) under(c);
  s.ox = ox; s.oy = oy;
  return s;
}
function whiteOf(s) {
  if (!s.white) {
    const w = mkCanvas(s.width, s.height), c = w.getContext('2d');
    c.drawImage(s, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, s.width, s.height);
    w.ox = s.ox; w.oy = s.oy; s.white = w;
  }
  return s.white;
}
function blit(c, s, x, y, flip = false, white = false, rot = 0, sx = 1, sy = 1) {
  if (white) s = whiteOf(s);
  x = Math.round(x); y = Math.round(y);
  if (!flip && !rot && sx === 1 && sy === 1) { c.drawImage(s, x - s.ox, y - s.oy); return; }
  c.save(); c.translate(x, y);
  if (flip) c.scale(-1, 1);
  if (rot) { c.translate(0, -s.oy / 2); c.rotate(rot); c.translate(0, s.oy / 2); }
  c.scale(sx, sy); c.drawImage(s, -s.ox, -s.oy); c.restore();
}

/* ---------- písmo 5x7 s českou diakritikou ---------- */
const GLYPHS = {
  A:'ehhvhhh',B:'uhhuhhu',C:'ehggghe',D:'uhhhhhu',E:'vgguggv',F:'vgguggg',G:'ehgnhhf',H:'hhhvhhh',I:'e44444e',J:'72222ic',
  K:'hikokih',L:'ggggggv',M:'hrllhhh',N:'hpljhhh',O:'ehhhhhe',P:'uhhuggg',Q:'ehhhlid',R:'uhhukih',S:'fgge11u',T:'v444444',
  U:'hhhhhhe',V:'hhhhha4',W:'hhhllla',X:'hha4ahh',Y:'hha4444',Z:'v1248gv',
  0:'ehjlphe',1:'4c4444e',2:'eh1248v',3:'v2421he',4:'26aiv22',5:'vgu11he',6:'68guhhe',7:'v124888',8:'ehhehhe',9:'ehhf12c',
  '.':'00000cc',',':'0000c48','!':'4444404','?':'eh12404',':':'0cc0cc0','-':'000e000','+':'044v440','/':'0124 8g0','%':'op248j3',
  '(':'2488842',')':'8422248','×':'0ha4ah0','>':'8421248','<':'248g842','"':'aa00000'
};
for (const k in GLYPHS) GLYPHS[k] = [...GLYPHS[k].replace(/ /g, '')].map(v => parseInt(v, 32));
const MARKS = { '\u030c': [10, 4], '\u0301': [2, 4], '\u030a': [4, 10, 4] };
const textCache = new Map();
function textSprite(str, col, sc, shadow) {
  const key = str + '|' + col + sc + shadow;
  let s = textCache.get(key); if (s) return s;
  if (textCache.size > 500) textCache.clear();
  const chars = []; for (const ch of str.toUpperCase().normalize('NFD')) { if (MARKS[ch]) chars[chars.length - 1].m = MARKS[ch]; else chars.push({ ch }); }
  s = mkCanvas((chars.length * 6 + 1) * sc, 12 * sc);
  const c = s.getContext('2d');
  const put = (dx, dy, color) => {
    c.fillStyle = color;
    chars.forEach((o, i) => {
      const row = (v, y) => { for (let b = 0; b < 5; b++) if (v >> (4 - b) & 1) c.fillRect((i * 6 + b + dx) * sc, (y + dy) * sc, sc, sc); };
      (GLYPHS[o.ch] || []).forEach((v, y) => row(v, y + 4));
      if (o.m) o.m.forEach((v, y) => row(v, y + (o.m.length === 3 ? 0 : 1)));
    });
  };
  if (shadow) put(1, 1, shadow);
  put(0, 0, col); textCache.set(key, s); return s;
}
/* y = horní hrana velkých písmen; align 0 vlevo, .5 střed, 1 vpravo */
function text(c, str, x, y, col = '#f6e9cf', align = 0, sc = 1, shadow = INK) {
  const s = textSprite(String(str), col, sc, shadow);
  c.drawImage(s, Math.round(x - s.width * align), Math.round(y - 4 * sc));
}

/* ---------- hrdinka Runa (jen když hra neběží z Jeskyňáčka) ---------- */
/* palice: hx, hy = ruka, ham = úhel ve stupních */
function club({ P, L }, hx, hy, ham) {
  const a = ham * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), q = (u, v) => [hx + ca * u - sa * v, hy + sa * u + ca * v];
  L(hx - ca * 4, hy - sa * 4, hx + ca * 13, hy + sa * 13, '#9a6a3a', 2);
  P([q(9, -7), q(17, -6), q(18, 4), q(15, 8), q(9, 6)], '#8fa3a8'); P([q(13, -6), q(17, -6), q(18, 3), q(14, 3)], '#c6d6d4'); L(...q(10, 0), ...q(16, 0), '#d8433a', 1);
}
function heroFrame(o) {
  const { lf = [2, 0], lb = [-3, 0], bob = 0, ham = -58, hand = [7, -12], braid = 0, lean = 0, eye = 1, mouth = 0, back = false } = o;
  return bake(72, 64, 36, 56, ({ R, E, P, L }) => {
    const X = 36 + lean, Y = 56 + bob, fx = 36, fy = 55;
    const skin = '#c98a5e', skinD = '#a66a47', fur = '#4a5a8c', furD = '#35406b', furL = '#6d80b5', hair = '#e9e4da', hairD = '#b9b2b5', boot = '#8a5a3c', red = '#d8433a';
    // cop
    P([[X - 5, Y - 26], [X - 10 - braid, Y - 20], [X - 12 - braid * 1.6, Y - 12], [X - 9 - braid * 1.6, Y - 11], [X - 6 - braid * .6, Y - 18], [X - 2, Y - 22]], hairD);
    R(X - 12 - braid * 1.6, Y - 13, 4, 2, red);
    // nohy
    L(X - 2, Y - 9, fx + lb[0], fy + lb[1] - 2, skinD, 3); R(fx + lb[0] - 2, fy + lb[1] - 2, 6, 3, '#6b432d');
    L(X + 2, Y - 9, fx + lf[0], fy + lf[1] - 2, skin, 3); R(fx + lf[0] - 2, fy + lf[1] - 3, 6, 4, boot); R(fx + lf[0] - 2, fy + lf[1] - 4, 5, 1, '#e8d8b8');
    // tunika
    E(X, Y - 13, 5, 6, fur); R(X - 5, Y - 10, 11, 3, furD); R(X + 2, Y - 17, 2, 6, furL);
    for (let i = -5; i < 6; i += 3) R(X + i, Y - 7, 2, 1, fur);
    R(X - 5, Y - 11, 11, 1, '#e0a13c'); R(X + 1, Y - 11, 2, 2, '#f8d57a');
    R(X - 4, Y - 19, 9, 2, '#e8d8b8');
    // hlava
    E(X + 1, Y - 25, 6, 6, back ? hair : skin);
    if (!back) {
      R(X + 1, Y - 22, 6, 2, skinD);
      if (eye) { R(X + 4, Y - 26, 2, 3, '#fff'); R(X + 5, Y - 26, 1, 3, INK); } else R(X + 3, Y - 25, 3, 1, INK);
      R(X + 2, Y - 22, 4, 1, red); if (mouth) R(X + 4, Y - 21, 3, 2, INK);
    }
    E(X - 1, Y - 29, 6, 3, hair); R(X - 6, Y - 29, 4, 7, hair); R(X + 3, Y - 30, 4, 3, hair); R(X - 5, Y - 23, 2, 3, hairD); R(X - 3, Y - 31, 5, 1, '#fff');
    R(X - 6, Y - 28, 12, 1, red); P([[X - 5, Y - 28], [X - 11, Y - 35], [X - 9, Y - 29]], '#f0b53f');
    // palice z křemene
    const hx = X + hand[0], hy = Y + hand[1];
    if (!o.noHammer) club({ P, L }, hx, hy, ham);
    L(X + 1, Y - 16, hx, hy, skin, 3); R(hx - 1, hy - 1, 3, 3, '#dba077');
  });
}
const HERO = {
  idle: [0, 1].map(i => heroFrame({ bob: i, braid: i * .5 })),
  blink: [heroFrame({ eye: 0 })],
  run: [0, 1, 2, 3, 4, 5].map(i => { const t = i / 6 * TAU; return heroFrame({ lf: [Math.cos(t) * 7, -Math.max(0, Math.sin(t)) * 5], lb: [-Math.cos(t) * 7, -Math.max(0, -Math.sin(t)) * 5], bob: i % 3 === 0 ? 0 : -1, lean: 1, braid: 3 + Math.sin(t * 2), ham: -50 + Math.sin(t) * 8, hand: [7, -13] }); }),
  jump: [heroFrame({ lf: [5, -6], lb: [-5, -2], ham: -80, hand: [6, -18], braid: -2 })],
  fall: [heroFrame({ lf: [5, -3], lb: [-6, -5], ham: -120, hand: [7, -19], braid: 4, mouth: 1 })],
  atk: [heroFrame({ ham: -150, hand: [-1, -22], lf: [4, 0], lb: [-5, 0], lean: -1 }), heroFrame({ ham: -55, hand: [7, -20], lf: [5, 0], lb: [-5, 0], lean: 1, mouth: 1, braid: 3 }), heroFrame({ ham: 15, hand: [8, -14], lf: [6, 0], lb: [-6, 0], lean: 3, mouth: 1, braid: 4 }), heroFrame({ ham: 42, hand: [8, -11], lf: [6, 0], lb: [-6, 0], lean: 3, bob: 1 })],
  slam: [heroFrame({ ham: 85, hand: [3, -9], lf: [4, -7], lb: [-4, -7], mouth: 1, braid: -4 })],
  toss: [heroFrame({ ham: 0, hand: [9, -17], noHammer: true, lf: [5, 0], lb: [-5, 0], mouth: 1 })],
  hurt: [heroFrame({ ham: -170, hand: [-5, -18], lf: [6, -3], lb: [-3, -5], eye: 0, mouth: 1, lean: -2 })],
  climb: [0, 1].map(i => heroFrame({ back: true, noHammer: true, hand: [i ? 3 : -2, i ? -27 : -24], lf: [2, i ? -5 : 0], lb: [-2, i ? 0 : -5] })),
  win: [0, 1].map(i => heroFrame({ ham: -90, hand: [5, -25 - i * 2], mouth: 1, bob: -i, braid: i * 2 }))
};

/* Postavička z Jeskyňáčka místo Runy: img = čtyři výrazy vedle sebe (klid, mrknutí, bolest, otevřená pusa). */
function petHero(img, kdo) {
  const n = img.height, c = mkCanvas(n, n).getContext('2d'); c.drawImage(img, 0, 0);
  const d = c.getImageData(0, 0, n, n).data; let foot = n; while (foot > 1 && !d.some((v, i) => i % 4 === 3 && v && (i / 4 / n | 0) === foot - 1)) foot--;
  // barva těla = nejčastější barva hlavy, s proměnami se mění
  const cols = {}; for (let i = 0; i < d.length * .55; i += 4) if (Math.abs(i / 4 % n / n - .5) < .22 && d[i + 3] && d[i] + d[i + 1] + d[i + 2] > 150) { const k = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; cols[k] = (cols[k] || 0) + 1; }
  const skin = Object.keys(cols).sort((a, b) => cols[b] - cols[a])[0];
  /* úder: dráček tlapa s drápy, golem pěst, víla hůlka; sx, sy = rameno, ang = kam míří, len = jak daleko je ruka. Zásah počítá strike() v game.js, všem stejně. */
  const arm = ({ R, E, P, L }, sx, sy, ang, len) => {
    const a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), q = (u, v) => [sx + ca * u - sa * v, sy + sa * u + ca * v];
    if (kdo === 'vila') {
      const [tx, ty] = q(len + 2, 0); L(...q(len * .3, 0), tx, ty, '#fff6df', 2); L(...q(len * .3, 0), ...q(len * .5, 0), '#c98f3a', 2);
      P([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const t = i / 10 * TAU - TAU / 4, r = i % 2 ? 2.2 : 5.2; return [tx + .5 + Math.cos(t) * r, ty + .5 + Math.sin(t) * r]; }), '#ffd84d'); R(tx, ty, 1, 1, '#fff'); return;
    }
    L(sx, sy, ...q(len, 0), skin, kdo === 'drak' ? 5 : 6);
    const [hx, hy] = q(len, 0);
    if (kdo === 'drak') { E(hx, hy, 4, 4, skin); for (const v of [-3, 0, 3]) P([q(len + 2, v - 1.6), q(len + 8, v * 1.3), q(len + 2, v + 1.6)], '#fff6df'); }
    else { R(hx - 5, hy - 5, 10, 10, skin); R(hx - 5, hy - 5, 10, 2, '#ffffff66'); R(hx - 5, hy + 3, 10, 2, '#1b142444'); for (const v of [-2, 1]) L(...q(len + 1, v), ...q(len + 4, v), '#1b142488', 1); }
  };
  const f = ({ m = 0, x = 0, y = 0, rot = 0, sx = 1, sy = 1, hit, wand = [-58, 9] }) => bake(72, 64, 36, 56, q => {
    const k = hit || (kdo === 'vila' && wand); if (k) arm(q, 36 + x + 8, 56 + y - 13, ...k);
  }, INK, g => { g.globalCompositeOperation = 'destination-over'; g.imageSmoothingEnabled = false; g.translate(36 + x, 56 + y); g.rotate(rot); g.scale(sx, sy); g.drawImage(img, m * n, 0, n, n, -n / 2, -foot, n, n); });
  return {
    idle: [f({}), f({ sy: .96 })], blink: [f({ m: 1 })],
    run: [0, 1, 2, 3, 4, 5].map(i => { const t = i / 6 * TAU; return f({ y: -Math.round(Math.abs(Math.sin(t)) * 3), rot: Math.cos(t) * .12 + .05, wand: [-50 + Math.sin(t) * 10, 9] }); }),
    jump: [f({ sx: .93, sy: 1.07, wand: [-80, 10] })], fall: [f({ sx: 1.05, sy: .95, wand: [-110, 10] })],
    atk: [f({ rot: -.14, hit: [-125, 11] }), f({ rot: .05, hit: [-55, 13] }), f({ x: 2, rot: .16, hit: [5, 14] }), f({ x: 2, rot: .12, hit: [42, 12] })],
    slam: [f({ sx: .95, sy: 1.05, hit: [75, 11] })],
    toss: [f({ m: kdo === 'drak' ? 3 : 0, x: 2, rot: .14, wand: [-10, 11] })],
    hurt: [f({ m: 2, rot: -.25, wand: [-140, 9] })],
    climb: [-1, 1].map(i => f({ rot: i * .12, wand: null })),
    win: [0, 1].map(i => f({ y: -i * 3, hit: [-75, 11 + i * 2] }))
  };
}

/* ---------- zvířena ---------- */
const FOES = {
  // ostnáč: ještěrka s ježčími bodlinami
  ostnac: [0, 1, 2].map(i => bake(32, 24, 16, 21, ({ R, E, P }) => {
    for (let k = 0; k < 6; k++) P([[5 + k * 3, 12], [3 + k * 3, 3 + Math.abs(k - 2)], [9 + k * 3, 11]], k % 2 ? '#e9c46a' : '#c98f3a');
    E(14, 14, 9, 4, '#4f8f6b'); R(7, 16, 14, 2, '#bfe0a0'); E(24, 13, 4, 3, '#5fa67c'); R(25, 11, 2, 2, '#fff'); R(26, 11, 1, 2, INK); R(24, 15, 4, 1, '#2d5a48');
    P([[6, 13], [0, 16], [6, 17]], '#4f8f6b');
    R(9 + [0, 2, 1][i], 18, 3, 3, '#3b6f55'); R(18 - [0, 2, 1][i], 18, 3, 3, '#3b6f55');
  })),
  // skokan: bahenní žába s houbou na zádech
  skokan: [0, 1].map(i => bake(34, 32, 17, 29, ({ R, E, P, L }) => {
    const y = i ? -4 : 0;
    R(10, 8 + y, 4, 7, '#eadfc8'); E(12, 7 + y, 6, 3, '#c8483e'); R(8, 6 + y, 2, 1, '#fff'); R(13, 5 + y, 2, 1, '#fff');
    E(16, 19 + y, 10, 7, '#7c8b3a'); E(18, 22 + y, 8, 4, '#d6cf85'); E(23, 12 + y, 3, 3, '#95a548'); R(23, 11 + y, 3, 3, '#ffe9a0'); R(25, 11 + y, 1, 3, INK); R(19, 18 + y, 8, 1, '#3e4a1e');
    if (i) { L(9, 20, 5, 28, '#5f6c2a', 3); L(21, 21, 20, 28, '#5f6c2a', 3); } else { E(8, 24, 4, 3, '#5f6c2a'); R(5, 27, 8, 2, '#5f6c2a'); R(19, 26, 7, 3, '#5f6c2a'); }
  })),
  netopyr: [0, 1, 2].map(i => bake(36, 26, 18, 18, ({ R, E, P }) => {
    if (i === 2) { E(18, 12, 4, 7, '#7b4a86'); P([[14, 8], [11, 15], [17, 19]], '#5c3568'); P([[22, 8], [25, 15], [19, 19]], '#5c3568'); R(16, 15, 2, 1, '#ffd35c'); R(20, 15, 2, 1, '#ffd35c'); return; }
    const u = i ? 20 : 3;
    P([[17, 12], [9, u], [2, u + 2], [6, 13], [11, 15]], '#5c3568'); P([[19, 12], [27, u], [34, u + 2], [30, 13], [25, 15]], '#5c3568');
    E(18, 13, 4, 4, '#8f579b'); P([[14, 10], [14, 5], [17, 9]], '#8f579b'); P([[22, 10], [22, 5], [19, 9]], '#8f579b'); R(16, 12, 2, 2, '#ffd35c'); R(20, 12, 2, 2, '#ffd35c'); R(17, 16, 1, 2, '#fff'); R(19, 16, 1, 2, '#fff');
  })),
  // šiškař: pruhoocasý chlupáč
  siskar: [0, 1].map(i => bake(40, 38, 20, 35, ({ R, E, P, L }) => {
    for (let k = 0; k < 7; k++) E(8 - Math.sin(k / 2) * 4, 30 - k * 3, 3, 2, k % 2 ? '#f0dcc0' : '#8c3f3a');
    E(19, 26, 7, 8, '#b5564a'); E(21, 28, 4, 5, '#f0dcc0'); E(22, 14, 7, 6, '#b5564a'); E(25, 15, 4, 4, '#f0dcc0'); E(16, 9, 3, 3, '#8c3f3a'); E(26, 8, 2, 3, '#8c3f3a');
    R(24, 13, 2, 3, INK); R(28, 13, 1, 3, INK); R(26, 18, 3, 1, INK); R(14, 33, 5, 2, '#8c3f3a'); R(21, 33, 5, 2, '#8c3f3a');
    if (i) { L(18, 22, 12, 10, '#8c3f3a', 3); E(11, 7, 3, 4, '#7a5230'); } else L(20, 23, 28, 26, '#8c3f3a', 3);
  })),
  // hřebenáč: létající plaz nesoucí kámen
  hrebenac: [0, 1, 2].map(i => bake(52, 36, 26, 24, ({ R, E, P, L }) => {
    const u = [-12, 0, 9][i];
    P([[22, 16], [12, 15 + u], [2, 20 + u], [16, 21]], '#2f7f8c'); E(25, 18, 8, 4, '#4fb0b0'); R(20, 20, 11, 2, '#f2d9a8');
    P([[28, 16], [22, 13 + u], [14, 17 + u], [20, 21]], '#63c7bd'); P([[17, 17], [8, 19], [17, 20]], '#4fb0b0');
    E(35, 13, 4, 3, '#4fb0b0'); P([[38, 12], [49, 15], [38, 16]], '#f0a33c'); P([[34, 11], [25, 5], [36, 9]], '#e0524a'); R(35, 12, 2, 2, '#fff'); R(36, 12, 1, 2, INK);
  })),
  // rohál: sněžný beran s krystalovými rohy
  rohal: [0, 1, 2].map(i => bake(50, 38, 25, 35, ({ R, E, P }) => {
    const s = [0, 3, -3][i];
    R(12 + s, 26, 4, 9, '#3f4560'); R(18 - s, 26, 4, 9, '#565d7d'); R(27 + s, 26, 4, 9, '#3f4560'); R(32 - s, 26, 4, 9, '#565d7d');
    E(22, 20, 14, 9, '#dfe6ee'); for (let k = 0; k < 6; k++) E(11 + k * 5, 26 + k % 2, 3, 2, '#b3c0d4'); for (let k = 0; k < 5; k++) E(11 + k * 5, 13, 3, 2, '#fff');
    E(38, 18, 6, 6, '#565d7d'); R(41, 20, 5, 4, '#7c86a8'); R(40, 15, 3, 2, '#ffdb5c'); R(42, 15, 1, 2, INK);
    P([[36, 13], [33, 4], [41, 2], [48, 9], [43, 7], [39, 8], [40, 13]], '#6fd3e8'); P([[37, 8], [38, 4], [43, 5]], '#d6f8ff');
  }))
};
/* Kelzub – pán průsmyku */
function bossFrame(o) {
  return bake(112, 88, 56, 84, ({ R, E, P, L }) => {
    const s = o.step || 0, b = o.bob || 0, hx = 80 + (o.hx || 0), hy = 42 + (o.hy || 0);
    const F = '#5b3b66', D = '#3d2748', H = '#80568a', M = '#6f9a4e';
    for (const [x, d, c] of [[26, s, D], [66, -s, D], [36, -s, F], [76, s, F]]) { R(x + d, 62, 12, 20, c); R(x + d - 1, 79, 15, 4, '#2a1b33'); for (let k = 0; k < 3; k++) R(x + d + 2 + k * 4, 81, 2, 2, '#efe2c2'); }
    E(48, 46 + b, 36, 23, F); E(50, 58 + b, 32, 12, D); E(42, 34 + b, 26, 13, H);
    for (let k = 0; k < 11; k++) P([[15 + k * 7, 60 + b], [18 + k * 7, 73 + b + (k % 3) * 2], [22 + k * 7, 59 + b]], k % 2 ? F : D);
    for (let k = 0; k < 8; k++) E(18 + k * 7, 27 + b - Math.sin(k / 7 * Math.PI) * 6, 5, 4, k % 2 ? M : '#8fbb5f');
    for (let k = 0; k < 4; k++) P([[22 + k * 11, 26 + b], [25 + k * 11, 9 + b], [31 + k * 11, 24 + b]], k % 2 ? '#b8c7cc' : '#93a6b0');
    E(hx, hy, 17, 16, F); E(hx + 9, hy + 7, 13, 9, H); E(hx - 2, hy - 9, 12, 6, M); R(hx + 18, hy + 2, 4, 3, INK);
    if (o.mouth) { E(hx + 9, hy + 13, 10, 6, '#2a0f1c'); R(hx + 4, hy + 16, 9, 3, '#d8574f'); } else R(hx + 1, hy + 12, 18, 2, D);
    P([[hx + 2, hy + 10], [hx + 9, hy + 20], [hx + 25, hy + 11], [hx + 29, hy - 4], [hx + 20, hy + 7], [hx + 10, hy + 9]], '#f4e6c6'); P([[hx + 9, hy + 18], [hx + 24, hy + 11], [hx + 28, hy - 2], [hx + 21, hy + 11]], '#c9ae84');
    P([[hx - 7, hy - 9], [hx - 14, hy - 25], [hx - 2, hy - 35], [hx - 5, hy - 24], [hx + 3, hy - 12]], '#e8d3a4'); P([[hx - 12, hy - 22], [hx - 5, hy - 31], [hx - 7, hy - 22]], '#b08f64');
    if (o.dizzy) { L(hx + 2, hy - 4, hx + 8, hy + 2, '#fff', 2); L(hx + 8, hy - 4, hx + 2, hy + 2, '#fff', 2); } else { R(hx + 2, hy - 4, 8, 5, '#ffcf3d'); R(hx + 6, hy - 3, 3, 4, '#c22a2a'); L(hx, hy - 7, hx + 10, hy - 4, D, 2); }
  });
}
const BOSS = { walk: [0, 5, 0, -5].map((s, i) => bossFrame({ step: s, bob: i % 2 })), idle: [bossFrame({}), bossFrame({ bob: 1, hy: 1 })], roar: [bossFrame({ mouth: 1, hy: -7, hx: 2 }), bossFrame({ mouth: 1, hy: -8, hx: 3 })], ready: [bossFrame({ hy: 11, hx: 3 })], dizzy: [bossFrame({ dizzy: 1, hy: 8, mouth: 1 }), bossFrame({ dizzy: 1, hy: 10, mouth: 1 })], jump: [bossFrame({ step: 4, hy: -5, mouth: 1 })] };

/* ---------- jídlo a předměty ---------- */
const item = (w, h, f) => bake(w, h, w >> 1, h - 1, f);
const FOOD = [
  { v: 50, n: 'jablko', s: item(13, 14, ({ R, E }) => { E(6, 8, 4, 4, '#d8433a'); R(4, 6, 2, 2, '#ff9a7a'); R(6, 2, 1, 3, '#6b432d'); R(7, 2, 3, 2, '#7fb04a'); }) },
  { v: 50, n: 'borůvky', s: item(15, 13, ({ R, E }) => { E(4, 8, 3, 3, '#4b5fc0'); E(10, 8, 3, 3, '#3d4c9f'); E(7, 5, 3, 3, '#6a80e0'); R(6, 4, 1, 1, '#fff'); R(7, 1, 4, 1, '#7fb04a'); }) },
  { v: 100, n: 'ryba', s: item(20, 13, ({ R, E, P }) => { E(11, 6, 6, 4, '#5fb0c0'); R(7, 8, 9, 2, '#dff0e0'); P([[6, 6], [1, 2], [1, 11]], '#3f8597'); R(14, 5, 1, 2, INK); }) },
  { v: 150, n: 'plástev', s: item(16, 16, ({ R, P }) => { P([[2, 2], [14, 2], [12, 13], [5, 14]], '#f2b233'); for (let k = 0; k < 6; k++) R(4 + (k % 3) * 3, 4 + (k / 3 | 0) * 4, 2, 2, '#b06a1a'); R(6, 13, 2, 2, '#ffd76a'); }) },
  { v: 200, n: 'kýta', s: item(22, 17, ({ R, E, L }) => { L(12, 9, 18, 3, '#f4e6c6', 2); E(19, 2, 1, 1, '#fff'); E(8, 10, 6, 5, '#a8492e'); E(7, 8, 3, 2, '#dd8553'); R(11, 12, 2, 2, '#7c2f20'); }) },
  { v: 300, n: 'hříbek', s: item(17, 16, ({ R, E }) => { R(6, 8, 5, 6, '#f0e0c0'); R(9, 8, 2, 6, '#c9b08a'); E(8, 6, 6, 4, '#9a5a30'); R(4, 4, 4, 1, '#d79a60'); }) }
];
const ITEMS = {
  heart: item(15, 14, ({ R, E, P }) => { E(4, 5, 3, 3, '#e0473f'); E(10, 5, 3, 3, '#e0473f'); P([[1, 6], [14, 6], [7, 13]], '#e0473f'); R(3, 3, 2, 2, '#ffb0a0'); }),
  heart0: item(15, 14, ({ E, P }) => { E(4, 5, 3, 3, '#4a3a50'); E(10, 5, 3, 3, '#4a3a50'); P([[1, 6], [14, 6], [7, 13]], '#4a3a50'); }),
  flint: item(13, 13, ({ P }) => { P([[2, 10], [7, 1], [11, 7], [7, 11]], '#9fb4b8'); P([[7, 2], [10, 7], [6, 8]], '#e4f0ee'); }),
  idol: item(20, 24, ({ R, E, P }) => { P([[4, 22], [3, 9], [9, 2], [16, 9], [15, 22]], '#3fae9a'); P([[9, 2], [16, 9], [15, 22], [11, 22]], '#2c8378'); E(9, 11, 4, 4, '#ffe28a'); E(11, 10, 3, 3, '#2c8378'); R(6, 18, 7, 1, '#a8f0d8'); }),
  cone: item(11, 12, ({ E, R }) => { E(5, 6, 3, 4, '#8a5a34'); R(3, 4, 5, 1, '#c08850'); R(3, 7, 5, 1, '#c08850'); }),
  rock: item(14, 14, ({ E, R }) => { E(6, 7, 5, 5, '#8b8794'); E(5, 5, 3, 2, '#bab6c2'); R(7, 9, 3, 1, '#5d5968'); }),
  snow: item(18, 18, ({ E }) => { E(8, 9, 7, 7, '#a9c6e0'); E(7, 7, 5, 5, '#e6f4ff'); }),
  ice: item(12, 26, ({ P }) => { P([[1, 1], [11, 1], [6, 25]], '#8fcbe6'); P([[3, 1], [6, 1], [6, 20]], '#e0f7ff'); }),
  stala: item(16, 28, ({ P, R }) => { P([[1, 0], [15, 0], [10, 13], [8, 27]], '#6a6386'); P([[3, 0], [7, 0], [8, 22]], '#968eb5'); R(4, 6, 8, 1, '#4c4664'); }),
  bush: [0, 1].map(i => item(38, 28, ({ E, R }) => {
    if (i) { R(10, 22, 18, 4, '#5f3f2e'); R(12, 17, 2, 6, '#7a5238'); R(19, 18, 2, 5, '#7a5238'); R(25, 16, 2, 7, '#7a5238'); return; }
    E(10, 18, 8, 8, '#a8442c'); E(27, 18, 8, 8, '#a8442c'); E(18, 13, 11, 11, '#c95f2e'); E(15, 9, 6, 5, '#e98a3c'); E(28, 14, 4, 3, '#e98a3c'); E(8, 14, 4, 3, '#dd7a36'); for (let k = 0; k < 7; k++) R(5 + k * 4, 12 + (k * 5) % 11, 2, 2, '#ffd35c');
  })),
  shroom: [0, 1].map(i => item(34, 22, ({ E, R }) => { const q = i * 4; R(13, 11 + q, 8, 10 - q, '#eadfc8'); R(18, 11 + q, 3, 10 - q, '#bfae94'); E(17, 8 + q, 14, 6 - i * 2, '#3f9fb0'); E(13, 6 + q, 7, 2, '#7fd8d8'); R(6, 8 + q, 3, 2, '#fff'); R(22, 6 + q, 4, 2, '#fff'); R(15, 10 + q, 3, 1, '#fff'); })),
  raft: bake(52, 14, 2, 2, ({ R, E }) => { for (let k = 0; k < 3; k++) R(2, 2 + k * 3, 48, 3, ['#b98250', '#99673c', '#70482b'][k]); for (const x of [8, 40]) R(x, 1, 3, 11, '#e0c896'); for (let k = 0; k < 9; k++) R(4 + k * 5, 4 + k % 3 * 2, 3, 1, '#70482b'); }),
  crumb: bake(36, 14, 2, 2, ({ R, P }) => { P([[2, 2], [34, 2], [30, 9], [22, 8], [16, 12], [9, 8], [4, 9]], '#8d7d78'); R(2, 2, 32, 2, '#c2b0a0'); R(12, 4, 1, 5, INK); R(22, 3, 1, 4, INK); }),
  sign: item(22, 22, ({ R, P }) => { P([[2, 21], [3, 5], [8, 1], [17, 3], [19, 21]], '#9c93a0'); P([[3, 6], [8, 1], [10, 2], [6, 20], [2, 21]], '#c4bcc4'); R(8, 7, 7, 1, '#5b5363'); R(8, 10, 5, 1, '#5b5363'); R(9, 13, 7, 1, '#5b5363'); }),
  fire: [0, 1, 2, 3].map(i => item(28, 32, ({ R, E, P, L }) => {
    for (let k = 0; k < 5; k++) E(4 + k * 5, 28, 3, 2, k % 2 ? '#8b8794' : '#6c6878'); L(7, 27, 20, 23, '#6b432d', 2); L(20, 27, 7, 23, '#8a5a3c', 2);
    if (!i) return; const w = [0, 0, 2, -2][i];
    P([[6, 24], [8, 13], [13 + w, 3 + i], [18, 12], [21, 24]], '#e8622c'); P([[9, 24], [11, 16], [14 - w, 9 + i], [17, 16], [18, 24]], '#ffb53a'); P([[11, 24], [14, 16], [16, 24]], '#fff0b0');
  }))
};

/* Čím postavička hází a co proto sbírá: golem kameny, dráček oheň, víla kouzla. */
const AMMO = {
  golem: { n: 'Kámen', none: 'DOŠLY KAMENY', far: 'KAMENY HÁZEJ DO DÁLKY', snd: 'toss', wall: 'clang', cols: ['#e0e4ea', '#8b8794'], arcs: [22],
    s: item(14, 14, ({ E, R }) => { E(6, 7, 5, 4, '#8b8794'); E(5, 5, 3, 2, '#c8c4d0'); R(7, 9, 3, 1, '#5d5968'); R(9, 6, 1, 2, '#5d5968'); }) },
  drak: { n: 'Oheň', none: 'DOŠEL OHEŇ', far: 'OHEŇ PLIV DO DÁLKY', snd: 'spit', wall: 'sizzle', trail: true, cols: ['#e8622c', '#ffb53a', '#fff0b0'], arcs: [24, 19, 14],
    s: item(14, 16, ({ E, P }) => { P([[2, 9], [4, 4], [6, 6], [7, 1], [11, 6], [11, 10]], '#e8622c'); E(6, 10, 4, 4, '#e8622c'); E(6, 11, 3, 3, '#ffb53a'); E(6, 12, 1, 1, '#fff0b0'); }) },
  vila: { n: 'Kouzlo', none: 'DOŠLA KOUZLA', far: 'KOUZLA POSÍLEJ DO DÁLKY', snd: 'flint', wall: 'flint', trail: true, cols: ['#ff9ad0', '#8fe8ff', '#fff'], arcs: [22], glitter: true,
    s: item(15, 15, ({ P, E }) => { P([[7, 0], [9, 5], [14, 5], [10, 8], [12, 13], [7, 10], [2, 13], [4, 8], [0, 5], [5, 5]], '#f07fc0'); E(7, 7, 2, 2, '#ffe0f4'); }) }
};

/* ---------- 2. kolo ---------- */
// kluzoun: tuleň s kly, klouže po břiše
FOES.kluzoun = [0, 1, 2].map(i => bake(40, 28, 20, 25, ({ R, E, P }) => {
  const y = i === 2 ? 3 : 0; P([[8, 18 + y], [1, 12 + y + i * 2], [3, 21 + y]], '#3f5f86'); E(17, 17 + y, 11, 6, '#5a82ac'); E(19, 20 + y, 9, 3, '#dbe8f0'); for (let k = 0; k < 3; k++) R(10 + k * 5, 12 + y + k % 2, 3, 2, '#3f5f86');
  E(29, 12 + y, 6, 6, '#6c96c0'); R(30, 9 + y, 2, 3, INK); R(34, 12 + y, 3, 2, INK); R(31, 16 + y, 2, 5, '#fff4d8'); R(34, 16 + y, 2, 5, '#fff4d8'); P([[18, 20 + y], [12 + i * 3, 25], [22, 24]], '#3f5f86');
}));
// škvarek: krab, který se střídavě rozžhaví (snímky 2-3)
FOES.skvarek = [0, 1, 2, 3].map(i => bake(36, 26, 18, 23, ({ R, E, P, L }) => {
  const h = i > 1, s = i % 2, A = h ? '#e8622c' : '#5e5068', B = h ? '#ffd35c' : '#8b7a94', D = h ? '#a83a24' : '#3e3448';
  for (const k of [-1, 1]) { L(18 + k * 6, 17, 18 + k * (11 + s), 22, D, 2); L(18 + k * 4, 18, 18 + k * (7 - s), 22, D, 2); L(18 + k * 9, 14, 18 + k * 13, 8 + s, D, 2); E(18 + k * 13, 7 + s, 3, 3, A); R(18 + k * 13 - 1, 3 + s, 2, 3, B); }
  E(18, 14, 10, 6, A); E(18, 11, 7, 3, B); L(12, 13, 16, 16, h ? '#fff0b0' : D); L(16, 16, 22, 13, h ? '#fff0b0' : D); R(14, 5, 2, 5, D); R(21, 5, 2, 5, D); E(14, 5, 2, 2, '#fff'); E(21, 5, 2, 2, '#fff'); R(15, 5, 1, 2, INK); R(22, 5, 1, 2, INK);
}));
// plivník: masožravka střílející semena
FOES.plivnik = [0, 1].map(i => bake(38, 38, 19, 35, ({ R, E, P, L }) => {
  P([[17, 34], [4, 27], [1, 31], [14, 36]], '#4f8f4a'); P([[20, 34], [33, 27], [36, 31], [23, 36]], '#3f7440'); L(18, 34, 15, 24, '#3f7440', 3); L(15, 24, 19, 16, '#4f8f4a', 3);
  if (i) { P([[14, 15], [18, 3], [34, 2], [24, 12]], '#c8487c'); P([[14, 15], [24, 14], [34, 24], [18, 22]], '#a83464'); P([[18, 13], [32, 5], [31, 20]], '#4a1230'); } else { E(22, 12, 9, 7, '#c8487c'); R(14, 13, 19, 2, '#4a1230'); E(20, 8, 5, 2, '#f08ab0'); }
  for (let k = 0; k < 4; k++) R(20 + k * 3, i ? 5 : 11, 1, 3, '#fff4d8'); R(17, 8, 2, 2, '#ffe28a');
}));
FOES.jiskra = [0, 1].map(i => bake(26, 30, 13, 23, ({ R, E, P }) => { P([[5, 16], [8 + i * 2, 2], [13, 8], [18 - i * 3, 1], [21, 16]], '#e8622c'); E(13, 16, 8, 7, '#ff8f36'); E(13, 17, 5, 5, '#ffe28a'); R(10, 15, 2, 3, INK); R(15, 15, 2, 3, INK); R(12, 20, 3, 1, INK); }));
ITEMS.seed = item(12, 12, ({ E, R }) => { E(5, 6, 4, 3, '#8fbb5f'); R(3, 4, 3, 1, '#e0f0a0'); });
ITEMS.fire2 = item(18, 18, ({ E }) => { E(8, 9, 7, 7, '#e8622c'); E(8, 9, 5, 5, '#ffb53a'); E(7, 8, 2, 2, '#fff0b0'); });
ITEMS.flame = [0, 1].map(i => item(18, 20, ({ P }) => { P([[2, 18], [5, 8], [8 + i * 3, 1], [12, 8], [15, 18]], '#e8622c'); P([[5, 18], [8, 9 - i], [12, 18]], '#ffd35c'); }));
// Škvár: lávový had s obsidiánovým pancířem
const SKVAR = {
  seg: [0, 1].map(i => bake(34, 34, 17, 17, ({ E, P, L }) => { E(17, 17, 13, 13, '#33293a'); E(15, 13, 8, 6, '#57475e'); P([[12, 6], [17, 0], [22, 6]], '#8b7a94'); L(6, 19, 13, 23, i ? '#ffb53a' : '#e8622c', 2); L(13, 23, 20, 20, i ? '#ffe28a' : '#ffb53a', 2); L(20, 20, 27, 23, '#e8622c', 2); })),
  head: [0, 1, 2].map(i => bake(84, 64, 38, 34, ({ R, E, P, L }) => { // 0 klid, 1 řev, 2 omráčení
    const j = i ? 9 : 2; P([[26, 20], [4, 4], [18, 24]], '#8b7a94'); P([[28, 28], [2, 24], [20, 36]], '#6c5c76'); P([[32, 18], [20, 0], [42, 14]], '#a88e92');
    P([[24, 36], [34, 38 + j], [66, 36 + j], [72, 32 + j], [40, 32]], '#2a2030'); if (i) P([[34, 36], [68, 33], [64, 36 + j], [38, 38 + j]], '#ff8f36');
    E(36, 28, 17, 14, '#3d3144'); P([[40, 15], [66, 22], [78, 32], [68, 37], [38, 37]], '#4d3f55'); P([[42, 17], [64, 23], [72, 29], [44, 25]], '#6c5c76');
    for (let k = 0; k < 4; k++) P([[48 + k * 7, 36], [51 + k * 7, 43], [53 + k * 7, 35]], '#fff0c8'); R(70, 29, 3, 2, '#e8622c'); L(22, 32, 32, 38, '#e8622c', 2); L(32, 38, 40, 34, '#ffb53a', 2);
    if (i === 2) { L(44, 21, 50, 27, '#fff', 2); L(50, 21, 44, 27, '#fff', 2); } else { P([[42, 21], [53, 24], [50, 28], [43, 27]], '#ffe28a'); R(48, 23, 2, 4, '#a01c1c'); L(40, 18, 54, 23, '#1b1424', 2); }
  }))
};

/* ---------- 3. kolo ---------- */
FOES.srsen = [0, 1].map(i => bake(34, 28, 17, 22, ({ R, E, P }) => { P([[15, 10], [6, i ? 1 : 12], [3, i ? 5 : 16], [14, 13]], '#c8f4ff'); P([[18, 10], [16, i ? 0 : 14], [22, i ? 2 : 17], [21, 12]], '#eefcff'); E(13, 15, 7, 5, '#f2b233'); for (let k = 0; k < 3; k++) R(8 + k * 4, 11, 2, 9, '#4a2a5a'); E(22, 13, 4, 4, '#4a2a5a'); R(23, 11, 3, 2, '#ff6f9a'); P([[6, 14], [0, 18], [7, 18]], '#4a2a5a'); R(25, 8, 1, 3, '#4a2a5a'); }));
// krtoš: hrabavý podzemník s hvězdicovým čenichem
FOES.krtos = [0, 1].map(i => bake(34, 26, 17, 23, ({ R, E, P }) => { E(15, 15, 10, 7, '#6a5a8a'); E(14, 11, 7, 3, '#8f7cb4'); E(23, 15, 5, 5, '#8f7cb4'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; R(28 + Math.cos(a) * 3, 15 + Math.sin(a) * 3, 2, 2, '#ff9ab0'); } R(22, 12, 2, 1, INK); P([[20, 18], [26 + i * 2, 23], [17, 23]], '#f4e6c6'); P([[9, 19], [14 - i * 3, 23], [5, 23]], '#f4e6c6'); }));
FOES.pavouk = [0, 1].map(i => bake(34, 28, 17, 22, ({ R, E, L }) => { for (const k of [-1, 1]) for (let j = 0; j < 3; j++) { L(17 + k * 4, 13 + j * 2, 17 + k * (11 + j), 7 + j * 4 + i, '#1f4a52', 1); L(17 + k * (11 + j), 7 + j * 4 + i, 17 + k * (12 - j), 14 + j * 4, '#1f4a52', 1); } E(17, 13, 7, 7, '#2c7a7a'); E(17, 11, 4, 3, '#7ff0d8'); E(17, 20, 4, 3, '#1f4a52'); for (let k = 0; k < 4; k++) R(13 + k * 2, 20, 1, 2, '#ffe28a'); }));
// maska: létající kamenná tvář, zepředu neprůstřelná
FOES.maska = [0, 1].map(i => bake(34, 36, 17, 30, ({ R, E, P }) => { E(12, 17, 6, 8, '#7a3f9a'); E(10, 17, 3, 5, i ? '#f4a8ff' : '#d070e8'); P([[14, 3], [26, 5], [29, 18], [23, 30], [14, 28]], '#a89878'); P([[14, 3], [26, 5], [26, 9], [14, 8]], '#d8caa0'); R(20, 12, 6, 4, '#2a1f2c'); R(22, 13, 3, 2, '#7ff0d8'); R(19, 22, 7, 3, '#2a1f2c'); R(20, 22, 1, 2, '#d8caa0'); R(23, 22, 1, 2, '#d8caa0'); P([[14, 4], [10, 0], [18, 3]], '#c8486a'); P([[22, 4], [25, 0], [27, 6]], '#c8486a'); }));
// turoň: zvíře ze splašeného stáda
const TURON = [0, 1, 2].map(i => bake(84, 64, 42, 60, ({ R, E, P }) => { const s = [0, 7, -7][i]; for (const [x, k, c] of [[20, s, '#2c2038'], [50, -s, '#2c2038'], [27, -s, '#46325a'], [57, s, '#46325a']]) R(x + k, 42, 6, 17, c); E(38, 32, 25, 15, '#5c4478'); E(46, 24, 17, 12, '#7a5c98'); for (let k = 0; k < 7; k++) P([[22 + k * 6, 42], [25 + k * 6, 51 + k % 2 * 3], [28 + k * 6, 42]], '#46325a'); E(65, 34, 10, 9, '#46325a'); P([[62, 28], [64, 14], [76, 12], [70, 18], [69, 28]], '#f0dcc0'); R(68, 31, 4, 3, '#ffcf3d'); R(70, 31, 2, 3, '#c22a2a'); E(73, 39, 4, 3, '#2c2038'); P([[14, 28], [4, 20 + s / 2], [15, 34]], '#2c2038'); }));
ITEMS.brazier = [0, 1, 2].map(i => item(30, 42, ({ R, E, P }) => { R(11, 24, 8, 14, '#7c6a5a'); R(11, 24, 2, 14, '#a8957a'); R(7, 37, 16, 4, '#5a4c44'); P([[4, 17], [26, 17], [20, 26], [10, 26]], '#9c8a72'); R(4, 17, 22, 2, '#d0bf98'); if (i) { P([[6, 17], [10, 8], [13 + i * 2, 1], [20, 9], [24, 17]], '#e8622c'); P([[10, 17], [14, 8 - i], [20, 17]], '#ffd35c'); } }));
ITEMS.rune = bake(52, 16, 2, 2, ({ R }) => { R(2, 2, 48, 9, '#7c6a5a'); R(2, 2, 48, 2, '#c8b890'); for (let k = 0; k < 4; k++) { R(7 + k * 11, 5, 5, 1, '#7ff0d8'); R(9 + k * 11, 5, 1, 4, '#7ff0d8'); } });
ITEMS.feather = item(10, 24, ({ P, L }) => { P([[1, 2], [5, 0], [8, 3], [5, 22]], '#6f7ce0'); L(5, 2, 5, 20, '#dff0ff'); });
// Vichrava: bouřková pramáti sov
const VICHRAVA = [-22, -4, 16, 99].map(u => bake(148, 92, 74, 50, ({ R, E, P, L }) => {
  const d = u === 99;
  for (const k of [-1, 1]) { const q = (x, y) => [74 + k * x, y], w = d ? 18 : u; P([q(10, 42), q(34, 38 + w), q(66, 46 + w * 1.5), q(58, 54 + w), q(48, 58 + w * .8), q(36, 60 + w * .5), q(14, 60)], '#343c86'); P([q(10, 40), q(34, 36 + w), q(64, 45 + w * 1.5), q(36, 48 + w * .7), q(12, 52)], '#5361bc'); for (let j = 0; j < 3; j++) L(...q(26 + j * 11, 41 + w * (.9 + j * .16)), ...q(24 + j * 11, 51 + w * (.8 + j * .1)), '#8fe8ff'); }
  P([[62, 62], [74, 86], [86, 62]], '#343c86'); E(74, 50, 17, 20, '#434ea4'); for (let j = 0; j < 9; j++) E(64 + (j % 3) * 10, 52 + (j / 3 | 0) * 6, 3, 2, '#7d8ae0');
  E(74, 33, 17, 13, '#5361bc'); P([[58, 28], [50, 8], [68, 22]], '#8fe8ff'); P([[90, 28], [98, 8], [80, 22]], '#8fe8ff'); E(67, 34, 8, 8, '#eef4ff'); E(81, 34, 8, 8, '#eef4ff'); P([[71, 37], [77, 37], [74, 46]], '#f0a33c');
  for (const x of [67, 81]) if (d) { L(x - 3, 31, x + 3, 37, INK, 2); L(x + 3, 31, x - 3, 37, INK, 2); } else { E(x, 34, 4, 4, '#ffcf3d'); R(x - 1, 32, 3, 5, INK); } if (!d) { L(58, 26, 71, 30, '#242a62', 2); L(90, 26, 77, 30, '#242a62', 2); }
  for (const x of [66, 80]) P([[x - 3, 68], [x, 78], [x + 4, 68]], '#f0a33c');
}));

/* ---------- 4. kolo ---------- */
// poustevník: krab v točité ulitě, zblízka se schová (snímek 2)
FOES.poustevnik = [0, 1, 2].map(i => bake(38, 32, 19, 29, ({ R, E, P, L }) => { if (i < 2) { for (const k of [0, 5, 10]) L(17 + k, 22, 15 + k + (i ? 2 : 0), 28, '#c85848', 2); E(26, 21, 6, 5, '#e87858'); R(28, 12, 1, 6, '#c85848'); R(31, 13, 1, 6, '#c85848'); E(28, 11, 1, 1, INK); E(32, 12, 1, 1, INK); E(33, 23, 3, 3, '#ff9a78'); } E(14, 17, 11, 10, '#7a5aa0'); E(13, 15, 8, 7, '#a888cc'); E(12, 14, 5, 4, '#7a5aa0'); E(12, 14, 3, 2, '#e0c8f0'); P([[6, 9], [1, 3], [11, 7]], '#a888cc'); if (i === 2) { E(23, 22, 3, 5, '#3a2850'); R(22, 20, 1, 2, '#fff'); R(24, 20, 1, 2, '#fff'); } }));
// ježovka: sedí na místě a střílí ostny
FOES.jezovka = [0, 1].map(i => bake(38, 36, 19, 32, ({ R, E, L }) => { const q = i ? 15 : 12; for (let k = 0; k < 11; k++) { const a = Math.PI + k / 10 * Math.PI; L(19, 23, 19 + Math.cos(a) * q, 23 + Math.sin(a) * q * 1.15, k % 2 ? '#f0a0c8' : '#8a3c80', 2); } E(19, 24, 9, 8, '#5a2c68'); E(17, 21, 4, 3, '#8a4c98'); R(14, 23, 3, 3, '#fff'); R(22, 23, 3, 3, '#fff'); R(15, 24, 2, 2, INK); R(22, 24, 2, 2, INK); R(17, 28, 5, 1, INK); }));
// medujka: malá medúza, chvílemi pod proudem (snímky 2-3)
FOES.medujka = [0, 1, 2, 3].map(i => bake(34, 38, 17, 27, ({ R, E, L }) => { const h = i > 1, s = i % 2 ? 2 : -1; for (let k = 0; k < 4; k++) { L(10 + k * 5, 16, 10 + k * 5 + s, 24, h ? '#c8fff8' : '#4898b0', 2); L(10 + k * 5 + s, 24, 10 + k * 5 - s, 31, h ? '#fff' : '#68c0cc', 1); } E(17, 12, 10, 8, h ? '#e8fff0' : '#58b0c4'); E(15, 9, 5, 3, h ? '#fff' : '#a8e8e8'); R(7, 15, 21, 2, h ? '#ffe860' : '#3878a0'); R(13, 11, 2, 3, INK); R(20, 11, 2, 3, INK); if (h) { L(3, 5 + s, 7, 9, '#ffe860', 2); L(30, 5 - s, 26, 10, '#ffe860', 2); } }));
// buřeň: mořský pták, létá v dlouhých obloucích
FOES.buren = [0, 1, 2].map(i => bake(46, 34, 23, 22, ({ R, E, P }) => { const u = [-10, 0, 8][i]; P([[20, 15], [9, 13 + u], [3, 17 + u], [16, 20]], '#8898a8'); E(22, 17, 9, 4, '#f4f4ec'); R(16, 19, 11, 2, '#c0ccd0'); P([[25, 15], [20, 11 + u], [10, 13 + u], [17, 19]], '#dce4e8'); P([[10, 13 + u], [14, 12 + u], [15, 16 + u * .6]], '#39404c'); E(31, 13, 4, 4, '#f4f4ec'); P([[34, 12], [43, 14], [34, 16]], '#f08838'); R(32, 11, 2, 2, INK); P([[14, 16], [5, 18], [14, 20]], '#39404c'); }));
ITEMS.spine = item(12, 8, ({ P }) => { P([[0, 3], [11, 1], [11, 6]], '#8a3c80'); P([[0, 3], [10, 2], [10, 4]], '#f0a0c8'); });
ITEMS.pearl = item(14, 14, ({ E }) => { E(6, 7, 5, 5, '#d8a8d8'); E(6, 6, 4, 4, '#f8e8f4'); E(5, 5, 1, 1, '#fff'); });
ITEMS.bub = bake(40, 34, 4, 2, ({ E, c }) => { E(20, 16, 15, 14, '#68c8d8'); E(20, 16, 13, 12, '#2c5c80'); E(14, 10, 3, 2, '#e8ffff'); E(26, 23, 2, 1, '#a8e8f0'); c.globalCompositeOperation = 'source-over'; }, '#c8f8ff');
ITEMS.bone = bake(52, 16, 2, 3, ({ R, E }) => { R(6, 3, 40, 8, '#e8dcc0'); R(6, 3, 40, 2, '#fff8e4'); R(6, 9, 40, 2, '#b0a088'); for (const x of [5, 46]) { E(x, 4, 3, 2, '#e8dcc0'); E(x, 10, 3, 2, '#d0c0a0'); } });
// Medura: královna medúz
const MEDURA = [0, 1, 2, 3, 4].map(i => bake(112, 124, 56, 44, ({ R, E, P, L }) => { // 0-2 plave, 3 nabitá, 4 vybitá
  const hot = i === 3, off = i === 4, s = [0, 3, -3, 2, 0][i], A = hot ? '#fff0a0' : off ? '#6a6488' : '#d85c98', C = hot ? '#fff' : off ? '#8a86a4' : '#ff9cc0', D = hot ? '#58e8e0' : off ? '#4a4666' : '#8c3478';
  for (let k = 0; k < 7; k++) { const x = 26 + k * 10; let ox = x, oy = 50; for (let j = 1; j <= 7; j++) { const nx = x + Math.sin(j * .9 + k + i * 1.6) * (2 + j * .7), ny = 50 + j * (off ? 4 : 8 + k % 2 * 1.4); L(ox, oy, nx, ny, k % 2 ? D : A, j < 4 ? 4 : 2); ox = nx; oy = ny; } }
  E(56, 34, 38 + s, 27 - s, D); E(56, 31, 35 + s, 24 - s, A); E(46, 22, 18, 9, C); R(20 - s, 46, 73 + s * 2, 5, D); for (let k = 0; k < 8; k++) E(23 + k * 9.4, 51, 4, 4, k % 2 ? A : C);
  for (const [x, y] of [[34, 30], [56, 18], [78, 29]]) { E(x, y, 5, 4, D); E(x, y, 3, 2, hot ? '#fff' : off ? '#6a6488' : '#58e8e0'); }
  for (const x of [45, 67]) if (off) { L(x - 4, 36, x + 4, 42, INK, 2); L(x + 4, 36, x - 4, 42, INK, 2); } else { E(x, 39, 6, 5, '#fff8e8'); E(x + 1, 40, 3, 3, '#3a1850'); R(x - 6, 33, 13, 2, D); }
  if (hot) for (const [a, b] of [[8, 20], [104, 24], [20, 66], [94, 64]]) { L(a, b, a + 5, b + 6, '#ffe860', 2); L(a + 5, b + 6, a + 1, b + 11, '#ffe860', 2); }
}));
