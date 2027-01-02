'use strict';
/* ===== Pixel art ===== */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tone = (h, f) =>
  '#' +
  hex(h)
    .map((c, i) =>
      clamp(Math.round(f < 1 ? c * f + (i === 2 ? 14 : 4) * (1 - f) : c + (255 - c) * (f - 1)), 0, 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
class Art {
  constructor(k = 1, w = 48) {
    this.k = k;
    this.w = Math.round(w * k);
    this.p = new Array(this.w * this.w).fill(null);
  }
  set(x, y, c) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.w) this.p[y * this.w + x] = c;
  }
  blob(cx, cy, rx, ry, c, soft) {
    const k = this.k;
    cx *= k;
    cy *= k;
    rx *= k;
    ry *= k;
    const R = soft ? [tone(c, 0.86), tone(c, 0.93), c, tone(c, 1.15)] : [tone(c, 0.6), tone(c, 0.8), c, tone(c, 1.3)];
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const u = (x + 0.5 - cx) / rx,
          v = (y + 0.5 - cy) / ry;
        if (u * u + v * v > 1) continue;
        const l = 1.75 - (u * 0.7 + v * 1.05) + ((x + y) % 2 ? 0.12 : -0.12);
        this.set(x, y, R[clamp(Math.floor(l), 0, 3)]);
      }
    return this;
  }
  poly(c, ...q) {
    const k = this.k,
      P = [];
    for (let i = 0; i < q.length; i += 2) P.push([q[i] * k, q[i + 1] * k]);
    for (let y = 0; y < this.w; y++)
      for (let x = 0; x < this.w; x++) {
        let on = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const [a, b] = P[i],
            [d, e] = P[j];
          if (b > y + 0.5 !== e > y + 0.5 && x + 0.5 < ((d - a) * (y + 0.5 - b)) / (e - b) + a) on = !on;
        }
        if (on) this.set(x, y, c);
      }
    return this;
  }
  box(x, y, w, h, c) {
    const k = this.k,
      X = Math.round(x * k),
      Y = Math.round(y * k),
      W = Math.max(1, Math.round(w * k)),
      H = Math.max(1, Math.round(h * k));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) this.set(X + i, Y + j, c);
    return this;
  }
  rock(x, y, w, h, c) {
    this.box(x, y, w, h, c)
      .box(x, y, w, 2, tone(c, 1.3))
      .box(x, y + h - 2, w, 2, tone(c, 0.62))
      .box(x + w - 2, y + 2, 2, h - 3, tone(c, 0.75));
    return this;
  }
  done() {
    const w = this.w,
      o = this.p.slice(),
      ink = '#1c101f';
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++)
        if (
          !this.p[y * w + x] &&
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < w && this.p[(y + b) * w + x + a])
        )
          o[y * w + x] = ink;
    const c = document.createElement('canvas');
    c.width = c.height = w;
    const g = c.getContext('2d');
    o.forEach((q, i) => {
      if (q) {
        g.fillStyle = q;
        g.fillRect(i % w, Math.floor(i / w), 1, 1);
      }
    });
    return c;
  }
}
function face(a, x, y, dx, m, eye = '#1c101f') {
  for (const s of [-1, 1]) {
    const X = x + s * dx - (s < 0 ? 3 : 0);
    if (m === 'sleep' || m === 'blink' || m === 'zivnuti') a.box(X, y + 2, 3, 1, eye);
    else if (m === 'hurt') {
      a.box(X, y, 1, 1, eye)
        .box(X + 1, y + 1, 1, 1, eye)
        .box(X + 2, y, 1, 1, eye)
        .box(X, y + 2, 1, 1, eye)
        .box(X + 2, y + 2, 1, 1, eye);
    } else a.box(X, y, 3, 4, eye).box(X + (s < 0 ? 0 : 0), y, 1, 2, '#ffffff');
  }
  if (m === 'sad' || m === 'hurt')
    a.box(x - 2, y + 6, 4, 1, eye)
      .box(x - 3, y + 7, 1, 1, eye)
      .box(x + 2, y + 7, 1, 1, eye);
  else if (m === 'sleep') a.box(x - 1, y + 6, 2, 1, eye);
  else if (m === 'zivnuti') a.box(x - 2, y + 5, 4, 4, eye).box(x - 1, y + 7, 2, 1, '#e0607a');
  else
    a.box(x - 3, y + 5, 1, 1, eye)
      .box(x + 2, y + 5, 1, 1, eye)
      .box(x - 2, y + 6, 4, 1, eye);
}
/* s = stupeň proměny 0 až 4, zrcadli() nakreslí tvar vlevo i vpravo */
const zrcadli = (a, c, ...q) => a.poly(c, ...q).poly(c, ...q.map((v, i) => (i % 2 ? v : 48 - v)));
const HVEZDA_BRICHO = [24, 28, 26, 33, 31, 33.5, 27, 37, 28.5, 42, 24, 39, 19.5, 42, 21, 37, 17, 33.5, 22, 33];
const PET = {
  drak(a, m, s = 0) {
    /* hvězdný drak: fialové tělo, tyrkysová křídla, modrý oheň a hvězda na břiše */
    const telo = s > 3 ? '#7352cf' : '#e0693a',
      bricho = s > 3 ? '#cdbcff' : '#f8d58a',
      pruh = s > 3 ? '#a48be6' : '#d9a759';
    if (s > 3) {
      zrcadli(a, '#f2b63d', 16, 30, 4, 0, 0, 12, 0, 42, 5, 37, 8, 43, 12, 38, 14, 42);
      zrcadli(a, '#2fa9b8', 16, 31, 4, 5, 2, 14, 2, 37, 5, 34, 8, 39, 12, 35, 14, 38);
      zrcadli(a, '#8ff0ee', 15, 30, 4, 9, 5, 21);
      zrcadli(a, '#8ff0ee', 13, 33, 3, 22, 4, 31);
    } else if (s > 1) {
      zrcadli(a, '#f2b63d', 16, 28, 0, 7, 1, 35, 6, 32, 8, 37, 12, 34, 13, 39);
      zrcadli(a, '#a83a2a', 16, 29, 2, 12, 3, 31, 7, 29, 9, 34, 12, 31, 13, 36);
      zrcadli(a, '#7c2413', 15, 29, 3, 15, 5, 17);
    } else zrcadli(a, '#a83a2a', 15, 30, 2, 16, 4, 31, 10, 30, 12, 36);
    if (s) (zrcadli(a, '#f6c859', 12, 12, 5, 11, 11, 17), zrcadli(a, '#f6c859', 12, 18, 5, 20, 13, 23));
    a.blob(37, 40, 8, 3, telo).poly(s > 3 ? '#3f8fe0' : s > 2 ? '#e8572e' : '#f6c859', 42, 40, 47, s > 2 ? 29 : 34, 47, 42);
    if (s > 2) a.poly(s > 3 ? '#c9f6ff' : '#f7dc5a', 44, 39, 46, 34, 47, 41);
    a.blob(24, 33, 11, 11, telo).blob(24, 35, 7, 8, bricho).box(18, 34, 12, 1, pruh).box(18, 38, 12, 1, pruh);
    if (s > 3) a.poly('#f2b63d', ...HVEZDA_BRICHO).box(23, 35, 2, 2, '#fff6df');
    a.blob(17, 43, 5, 3, telo).blob(31, 43, 5, 3, telo);
    if (s) zrcadli(a, '#f8e2b0', 12, 12, 6, 0, 20, 7);
    else zrcadli(a, '#f8e2b0', 13, 10, 11, 1, 19, 7);
    if (s > 3) zrcadli(a, '#f2b63d', 11, 17, 1, 13, 12, 11);
    a.blob(24, 17, 14, 11, telo)
      .blob(24, 22, 8, 5, s > 3 ? '#a58cf0' : '#f39a5c')
      .box(21, 20, 1, 1, '#7c2413')
      .box(26, 20, 1, 1, '#7c2413');
    if (s > 2)
      a.poly('#f2b63d', 16, 8, 16, 1, 20, 5, 24, 0, 28, 5, 32, 1, 32, 8)
        .box(16, 7, 16, 2, '#c98a1e')
        .box(23, 4, 2, 3, '#c93c22')
        .box(18, 5, 1, 2, '#8fd0dc')
        .box(29, 5, 1, 2, '#8fd0dc');
    else a.poly('#f6c859', 21, 8, 24, 2, 27, 8);
    a.blob(13, 31, 3, 5, telo).blob(35, 31, 3, 5, telo);
    face(a, 24, 14, 7, m);
  },
  golem(a, m, s = 0) {
    if (s > 3) {
      golemKrystal(a);
      return face(a, 24, 11, 6, m, '#14203f');
    }
    if (s) (zrcadli(a, '#3fb4c9', 4, 23, 2, 12, 8, 23), zrcadli(a, '#a6eef5', 7, 23, 9, 10, 12, 23));
    a.rock(14, 37, 8, 8, '#7d8a92')
      .rock(26, 37, 8, 8, '#7d8a92')
      .rock(4, 22, 8, 15, '#8d9aa1')
      .rock(36, 22, 8, 15, '#8d9aa1')
      .rock(11, 20, 26, 19, '#8d9aa1');
    if (s > 1) {
      a.rock(11, 20, 26, 19, '#5f6c80').box(11, 20, 26, 2, '#f2b63d').box(11, 37, 26, 2, '#f2b63d');
      for (const x of [4, 36]) a.rock(x, 22, 8, 6, '#5f6c80').box(x, 27, 8, 1, '#f2b63d');
      const c = s > 2 ? '#ff8a3d' : '#7fe3f0';
      for (const x of [7, 40])
        a.box(x, 30, 1, 5, c)
          .box(x - 1, 31, 1, 1, c)
          .box(x + 1, 33, 1, 1, c);
      a.box(14, 25, 1, 4, c).box(15, 25, 2, 1, c).box(33, 25, 1, 4, c).box(31, 28, 2, 1, c);
    }
    a.rock(12, 5, 24, 17, '#a3afb4')
      .box(12, 4, 13, 3, '#6e9a4e')
      .box(14, 7, 2, 2, '#6e9a4e')
      .box(20, 7, 2, 3, '#6e9a4e')
      .box(30, 4, 3, 2, '#6e9a4e')
      .box(31, 1, 2, 3, '#6e9a4e')
      .blob(33, 1.5, 2, 1.5, '#e87f9b');
    if (s > 2) {
      a.blob(24, 30, 7, 7, '#c93c22').blob(24, 30, 5, 5, '#ff8a3d').blob(24, 30, 2.5, 2.5, '#fbe6a2');
      for (const [x, y, w, h] of [
        [15, 32, 3, 1],
        [14, 33, 1, 3],
        [31, 33, 3, 1],
        [33, 34, 1, 3],
        [17, 40, 1, 4],
        [18, 42, 2, 1],
        [30, 39, 1, 4],
        [14, 8, 1, 4],
        [15, 11, 2, 1],
        [33, 14, 1, 5],
        [31, 17, 2, 1],
      ])
        a.box(x, y, w, h, '#ff8a3d');
    } else a.blob(24, 30, 5, 5, '#f2b63d').box(16, 24, 1, 5, '#5b666d').box(17, 28, 2, 1, '#5b666d').box(32, 31, 1, 5, '#5b666d');
    face(a, 24, 12, 6, m);
  },
  vila(a, m, s = 0) {
    /* měsíční víla: stříbrné vlasy, velká noční křídla s hvězdami a srpek nad hlavou */
    const vlasy = s > 3 ? '#cfd8f7' : '#c0477a';
    if (s > 3)
      for (const d of [-1, 1]) {
        const X = v => 24 + d * v;
        a.poly('#f2b63d', X(4), 27, X(13), 3, X(24), 0, X(23), 20, X(16), 29)
          .poly('#5b3fb5', X(5), 27, X(14), 5, X(22.5), 2, X(21.5), 19, X(15), 27)
          .poly('#a07cf0', X(7), 25, X(15), 9, X(19), 7, X(18), 18)
          .poly('#f2b63d', X(4), 27, X(22), 27, X(23), 35, X(18), 47, X(11), 40)
          .poly('#c0477a', X(6), 28, X(20.5), 28.5, X(21.5), 35, X(17.5), 44.5, X(12), 39)
          .poly('#f08fc0', X(9), 30, X(18), 31, X(17), 39);
        for (const [x, y] of [
          [20, 6],
          [20, 14],
          [19, 34],
        ])
          a.box(X(x) - 1.5, y, 3, 1, '#fff6df').box(X(x) - 0.5, y - 1, 1, 3, '#fff6df');
      }
    else if (s > 1) {
      for (const d of [-1, 1]) {
        const X = v => 24 + d * v;
        a.blob(X(14), 18, 10, 13, '#f2b63d')
          .blob(X(14), 18, 9, 12, '#b9f0ea')
          .blob(X(15), 17, 5, 7, '#e6fffb', 1)
          .blob(X(12), 36, 9, 8, '#f2b63d')
          .blob(X(12), 36, 8, 7, '#8fd6e8')
          .blob(X(17), 12, 1.6, 1.6, '#e87f9b')
          .blob(X(19), 24, 1.6, 1.6, '#e87f9b')
          .blob(X(15), 37, 1.6, 1.6, '#fff6df');
      }
    } else
      a.blob(9, 22, 8, 9, '#a8dfe0').blob(39, 22, 8, 9, '#a8dfe0').blob(11, 34, 6, 6, '#7fc3cc').blob(37, 34, 6, 6, '#7fc3cc');
    a.box(20, 38, 3, 7, '#f3c6a4').box(26, 38, 3, 7, '#f3c6a4').blob(21, 45, 3, 1.6, '#4d7a3c').blob(28, 45, 3, 1.6, '#4d7a3c');
    a.poly(s > 3 ? '#4f6fd0' : '#6ea34d', 19, 24, 29, 24, 36, 39, 31, 37, 28, 41, 24, 38, 20, 41, 17, 37, 12, 39)
      .poly(s > 3 ? '#35479c' : '#4d7a3c', 26, 24, 29, 24, 36, 39, 31, 37)
      .box(19, 29, 10, 2, '#f2b63d');
    a.box(14, 26, 4, 8, '#f3c6a4')
      .box(30, 26, 4, 8, '#f3c6a4')
      .blob(24, 14, 13, 12, vlasy)
      .blob(24, 17, 10, 8.5, '#f3c6a4', 1)
      .poly(vlasy, 13, 14, 15, 5, 33, 5, 35, 14, 28, 9, 22, 12)
      .box(15, 20, 2, 1, '#e98f86')
      .box(31, 20, 2, 1, '#e98f86');
    if (s > 3)
      a.poly('#f2b63d', 16, 0, 17, 6, 24, 10, 31, 6, 32, 0, 29, 4, 24, 6, 19, 4)
        .box(23, 1, 2, 4, '#fff6df')
        .box(22, 2, 4, 2, '#fff6df')
        .box(14, 9, 2, 2, '#f7dc5a')
        .box(32, 9, 2, 2, '#f7dc5a');
    else if (s > 2)
      a.poly('#f2b63d', 14, 9, 13, 3, 18, 6, 20, 0, 24, 5, 28, 0, 30, 6, 35, 3, 34, 9)
        .box(14, 8, 20, 2, '#c98a1e')
        .poly('#fff6df', 24, 1, 25.5, 4, 28, 5, 25.5, 6, 24, 9, 22.5, 6, 20, 5, 22.5, 4)
        .box(17, 7, 1, 1, '#8fd0dc')
        .box(30, 7, 1, 1, '#8fd0dc');
    else if (s)
      for (const [x, y, c] of [
        [12.5, 11, '#e87f9b'],
        [16, 8, '#fff6df'],
        [20, 6, '#f2b63d'],
        [24, 5.5, '#e87f9b'],
        [28, 6, '#fff6df'],
        [32, 8, '#f2b63d'],
        [35.5, 11, '#e87f9b'],
      ])
        a.blob(x, y, 2.6, 2.4, c).box(x - 0.5, y - 0.5, 1, 1, c === '#f2b63d' ? '#c93c22' : '#f2b63d');
    else a.blob(14, 6, 3, 3, '#f2b63d').blob(19, 3.5, 3, 2.5, '#e8e2f4');
    face(a, 24, 15, 5, m);
  },
};
/* nejvyšší proměna golema: celý z broušeného krystalu, se zlatým srdcem */
function golemKrystal(a) {
  const [tma, stin, zaklad, svetlo, lesk] = ['#27408f', '#3763c4', '#4f9be8', '#93dcff', '#eefcff'];
  const hrot = (x, y, w, h, n = 0) =>
    a.poly(stin, x - w, y, x + n, y - h, x + w, y).poly(svetlo, x - w, y, x + n, y - h, x - w / 4, y);
  for (const d of [-1, 1]) {
    const X = v => 24 + d * v;
    hrot(X(20), 26, 3, 17, d * 3);
    hrot(X(15), 24, 3, 20, d * 2);
    a.poly(zaklad, X(4), 36, X(11), 36, X(13), 46, X(2), 46).poly(stin, X(8), 36, X(11), 36, X(13), 46, X(9), 46);
    a.poly(zaklad, X(13), 23, X(20), 21, X(23), 28, X(22), 38, X(17), 41, X(14), 36)
      .poly(d < 0 ? svetlo : stin, X(18), 22, X(20), 21, X(23), 28, X(22), 38, X(19), 30)
      .box(X(18.5) - 1, 37, 2, 1, tma);
  }
  a.poly(zaklad, 12, 20, 36, 20, 38, 29, 32, 40, 16, 40, 10, 29)
    .poly(svetlo, 12, 20, 24, 20, 17, 29, 10, 29)
    .poly(stin, 36, 20, 38, 29, 32, 40, 24, 40, 31, 29)
    .poly(tma, 24, 21, 33, 30, 24, 40, 15, 30)
    .poly('#f2b63d', 24, 23, 31, 30, 24, 38, 17, 30)
    .poly('#fff6df', 24, 25, 24, 30, 19, 30);
  hrot(18, 9, 3, 7, -2);
  hrot(30, 9, 3, 7, 2);
  hrot(24, 8, 4, 8);
  a.poly(zaklad, 15, 5, 33, 5, 38, 11, 36, 22, 12, 22, 10, 11)
    .poly(svetlo, 15, 5, 25, 5, 17, 10, 10, 11)
    .poly(stin, 38, 11, 36, 22, 24, 22, 33, 18)
    .box(15, 7, 4, 1, lesk)
    .box(14, 8, 1, 2, lesk)
    .box(13, 25, 1, 3, lesk);
}
const cache = {};
const petArt = (k, m, s = 0) =>
  cache[k + m + s] ||
  (cache[k + m + s] = (() => {
    const a = new Art();
    PET[k](a, m, s);
    return a.done();
  })());
const foeArt = (k, boss, m = boss ? 1.7 : 1.35) =>
  cache['f' + k + boss + m] ||
  (cache['f' + k + boss + m] = (() => {
    const a = new Art(m);
    MON[k].kresli(a);
    if (boss && MON[k].koruna != null) {
      const y = MON[k].koruna;
      a.poly('#f2b63d', 16, y + 7, 15, y, 20, y + 4, 24, y, 28, y + 4, 33, y, 32, y + 7).box(23, y + 4, 2, 2, '#c93c22');
    }
    return a.done();
  })());
/* ikony 10×10 */
const PAL = {
  r: '#c93c22',
  w: '#fff6df',
  k: '#2a1a2c',
  g: '#f2b63d',
  b: '#3f8fb8',
  n: '#8a5a34',
  s: '#9fb0b8',
  o: '#e8772e',
  t: '#24706b',
  p: '#c0477a',
  B: '#2b6cb0',
  D: '#1d4b80',
  z: '#9cc455',
};
const ICO = {
  srdce: '..........|.rr...rr..|rwrr.rrrr.|rwrrrrrrr.|rrrrrrrrr.|.rrrrrrr..|..rrrrr...|...rrr....|....r.....|..........',
  jidlo: '..........|...nnnn...|..noooon..|.noooooon.|.nooooonn.|..nooonn..|...nnnw...|......ww..|.......www|........w.',
  kapka: '....b.....|....b.....|...bbb....|..bbbbb...|..bwbbb...|.bwbbbbb..|.bbbbbbb..|.bbbbbbb..|..bbbbb...|..........',
  blesk: '.....gg...|....gg....|...gg.....|..ggggg...|....gg....|...gg.....|..gg......|..g.......|..........|..........',
  mince: '..........|...gggg...|..gwwggg..|.gwgnnggg.|.gwgnnggg.|.gggnnggg.|.gggnnggg.|..gggggg..|...gggg...|..........',
  mec: '........ss|.......sws|......sws.|.....sws..|.n..sws...|.nnsws....|..nns.....|.n.nn.....|n...nn....|..........',
  truhla: '..........|.nnnnnnnn.|nnnnnnnnnn|nggggggggn|nnnnggnnnn|kkkkggkkkk|nnnnggnnnn|nnnnnnnnnn|nggggggggn|..........',
  ohen: '....r.....|...rr.....|...rro.r..|..rroorr..|..rooogr..|.rroggor..|..roggor..|...roor...|.nnnnnnnn.|..n....n..',
  koruna: '..........|g...gg...g|gg..gg..gg|ggg.gg.ggg|gggggggggg|grgggggrgg|gggggggggg|nnnnnnnnnn|..........|..........',
  dvere: '..nnnnnn..|.nooooonn.|.nonononn.|.nonononn.|.nonononn.|.nononggn.|.nonononn.|.nonononn.|.nonononn.|..........',
  obvaz: '..........|..ssssss..|.sssrrsss.|.sssrrsss.|.srrrrrrs.|.srrrrrrs.|.sssrrsss.|.sssrrsss.|..ssssss..|..........',
  lektvar: '...nnn....|...sss....|...s.s....|...s.s....|..spppss..|.sppwpps..|.sppppps..|.sppppps..|..sssss...|..........',
  maso: '..........|...rrrr...|..roorrr..|.roorrrrr.|.rorrrrrr.|.rrrrrrr..|..rrrrs...|......ss..|.......sss|........s.',
  radost: '..........|..gggggg..|.gggggggg.|.ggkggkgg.|.ggkggkgg.|.gggggggg.|.gkggggkg.|.ggkkkkgg.|..gggggg..|..........',
  smich: '..........|..gggggg..|.gggggggg.|.ggkggkgg.|.ggkggkgg.|.gkkkkkkg.|.gkrrrrkg.|.ggkkkkgg.|..gggggg..|..........',
  klid: '..........|..gggggg..|.gggggggg.|.ggkggkgg.|.ggkggkgg.|.gggggggg.|.ggkkkkgg.|.gggggggg.|..gggggg..|..........',
  smutek: '..........|..gggggg..|.gggggggg.|.ggkggkgg.|.ggkggkgg.|.gggggggg.|.ggkkkkgg.|.gkggggkg.|..gggggg..|..........',
  plac: '..........|..gggggg..|.gggggggg.|.ggkggkgg.|.ggkggkgg.|.gbggggbg.|.gbkkkkbg.|.gkggggkg.|..gggggg..|..........',
  mesic: '...ttt....|..tt......|.tt.......|.tt.......|.tt.......|.ttt....t.|..tttttt..|...tttt...|..........|..........',
  konzole: '..........|....k.....|....k.....|.pppppppp.|pwppppprpp|wwwppprppp|pwppppprpp|pppppppppp|ppp....ppp|.p......p.',
  kapesni: '.ssssssss.|.skkkkkks.|.skzzzzks.|.skzkkzks.|.skzzzzks.|.skkkkkks.|.sskssssp.|.skkksspp.|.ssksspss.|.ssssssss.',
  stit: '.ssssssss.|.sttttwts.|.stttwwts.|.sttwwtts.|.stwwttts.|.sttttts..|..stttts..|...stts...|....ss....|..........',
  hvezda: '....g.....|....g.....|...ggg....|ggggggggg.|.ggggggg..|..ggggg...|..ggggg...|.ggg.ggg..|.g.....g..|..........',
  otaznik:
    '....kkkk....|..kkBBBBkk..|.kBBwwwwBBk.|.kBwwBBwwBk.|kBBBBBBwwBBk|kBBBBBwwBBBk|kBBBBwwBBBBk|kBBBBBBBBBBk|.kBBBwwBBBk.|.kDBBwwBBDk.|..kkDDDDkk..|....kkkk....',
};
const icoUrl = {},
  icoObr = {};
for (const k in ICO) {
  const radky = ICO[k].split('|'),
    c = document.createElement('canvas');
  c.width = c.height = radky.length;
  const g = c.getContext('2d');
  radky.forEach((l, y) =>
    [...l].forEach((ch, x) => {
      if (PAL[ch]) {
        g.fillStyle = PAL[ch];
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
  icoObr[k] = c;
  icoUrl[k] = c.toDataURL();
}
/* obličej podle radosti; pod 50 % si postavička o radost říká, proto je od té chvíle smutný */
const oblicej = v => (v >= 90 ? 'smich' : v >= 70 ? 'radost' : v >= 50 ? 'klid' : v >= 25 ? 'smutek' : 'plac');
const ico = k => `<img class="ico" src="${icoUrl[k]}" alt="">`;

/* ===== Scéna ===== */
const W = 192,
  H = 128,
  cv = document.getElementById('cv'),
  VG = cv.getContext('2d'),
  low = document.createElement('canvas');
low.width = W;
low.height = H;
const G = low.getContext('2d');
VG.imageSmoothingEnabled = false;
const still = matchMedia('(prefers-reduced-motion:reduce)');
/* Jeskyně: vrstvy skály za sebou (vzadu světlo, vpředu tma), zem a výzdoba podle patra.
   Barvy dává patro: hue = skála, zar = světlo vzadu, ozdoba = klíč do OZDOBY. */
const smichane = new Map(),
  mix = (a, b, t) => {
    const k = a + b + t;
    let v = smichane.get(k);
    if (!v) {
      const p = hex(a),
        q = hex(b);
      v =
        '#' +
        p
          .map((v, i) =>
            clamp(Math.round(v + (q[i] - v) * t), 0, 255)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('');
      smichane.set(k, v);
    }
    return v;
  };
const OZDOBY = {
  /* g(x,y,w,h,barva) = obdélník, k(x,y,rx,ry,barva) = ovál; střed a levý dolní roh nechat volný pro příšeru a postavičku */
  houby(g, k) {
    for (const [x, y, s] of [
      [168, 112, 2],
      [181, 119, 1.3],
      [157, 121, 1],
      [62, 92, 0.8],
    ]) {
      g(x - s, y - 5 * s, 2 * s, 6 * s, '#e9dfc6');
      k(x, y - 6 * s, 5 * s, 3.4 * s, '#1d4a3c');
      k(x, y - 6.4 * s, 4.4 * s, 2.8 * s, '#4fc08a');
      g(x - 4.6 * s, y - 5 * s, 9.2 * s, s, '#2c7f5e');
      g(x - 2 * s, y - 8 * s, 1.5 * s, s, '#d8ffe0');
      g(x + s, y - 7 * s, s, s, '#d8ffe0');
    }
    for (const [x, y, w] of [
      [14, 0, 9],
      [128, 0, 7],
      [176, 0, 10],
    ])
      for (let i = 0; i < w; i++) {
        const d = 7 + ((i * 7 + x) % 5) * 3 - Math.abs(i - w / 2);
        g(x + i, y, 1, d, i % 3 ? '#5cc98a' : '#3b9a68');
      }
    k(132, 122, 15, 3, '#2c7f5e');
    k(131, 121.5, 12, 2, '#5cc98a');
    g(124, 120, 6, 1, '#d8ffe0');
  },
  krystaly(g, k, p) {
    const kr = (x, y, w, h, n) => {
      p(
        '#3b1f63',
        x - w / 2 - 1,
        y,
        x + n - w / 2 - 1,
        y - h * 0.75,
        x + n,
        y - h - 1,
        x + n + w / 2 + 1,
        y - h * 0.75,
        x + w / 2 + 1,
        y,
      );
      p('#9a5fe0', x - w / 2, y, x + n - w / 2, y - h * 0.75, x + n, y - h, x + n, y);
      p('#c99bff', x - w / 4, y, x + n - w / 4, y - h * 0.75, x + n, y - h, x + n, y);
      p('#6a3bb0', x, y, x + n, y - h, x + n + w / 2, y - h * 0.75, x + w / 2, y);
      g(x + n - 1, y - h * 0.7, 1, h * 0.35, '#f4e6ff');
    };
    kr(163, 114, 6, 13, -5);
    kr(178, 114, 7, 15, 5);
    kr(170, 116, 9, 24, 0);
    kr(186, 124, 6, 11, 3);
    kr(61, 90, 4, 9, -2);
    kr(66, 91, 4, 6, 2);
    for (const [x, y] of [
      [18, 19],
      [70, 13],
      [134, 15],
      [176, 21],
    ]) {
      g(x - 1, y - 3, 3, 4, '#2a1838');
      g(x - 3, y - 2, 2, 4, '#3f2654');
      g(x + 2, y - 2, 2, 4, '#3f2654');
      g(x - 1, y, 1, 1, '#ffe36b');
      g(x + 1, y, 1, 1, '#ffe36b');
    }
  },
  pavuciny(g, k, p, c) {
    const sit = (x, y, s, r) => {
      c('#d9d2bd');
      const a = i => (i * Math.PI) / 8;
      for (let i = 0; i < 5; i++) c.cara(x, y, x + s * Math.cos(a(i)) * r, y + Math.sin(a(i)) * r);
      for (let q = 0.3; q < 1; q += 0.22)
        for (let i = 0; i < 4; i++)
          c.cara(
            x + s * Math.cos(a(i)) * r * q,
            y + Math.sin(a(i)) * r * q,
            x + s * Math.cos(a(i + 1)) * r * q,
            y + Math.sin(a(i + 1)) * r * q,
          );
    };
    sit(0, 0, 1, 38);
    sit(191, 0, -1, 46);
    g(140, 0, 1, 24, '#d9d2bd');
    k(140, 26, 3, 2.6, '#2b1d1a');
    g(137, 29, 1, 2, '#2b1d1a');
    g(143, 29, 1, 2, '#2b1d1a');
    g(139, 26, 1, 1, '#ff6a4a');
    g(141, 26, 1, 1, '#ff6a4a');
    for (const [x, y, s] of [
      [166, 115, 7],
      [179, 119, 5],
      [156, 121, 4],
    ]) {
      k(x, y - s * 0.5, s * 0.8 + 1, s + 1, '#4a3b28');
      k(x, y - s * 0.5, s * 0.8, s, '#e6dcc0');
      k(x - s * 0.2, y - s * 0.8, s * 0.35, s * 0.5, '#fffaf0');
      g(x - s * 0.6, y, s * 1.2, 1, '#a89a78');
    }
  },
  kosti(g, k) {
    const leb = (x, y, s) => {
      k(x, y, 5 * s + 1, 4.4 * s + 1, '#1d2233');
      k(x, y, 5 * s, 4.4 * s, '#e9dfc6');
      g(x - 3 * s, y + 3 * s, 6 * s, 2.5 * s, '#e9dfc6');
      k(x - 2 * s, y + 0.5 * s, 1.4 * s, 1.5 * s, '#1d2233');
      k(x + 2 * s, y + 0.5 * s, 1.4 * s, 1.5 * s, '#1d2233');
      g(x - 1.5 * s, y + 4 * s, s, 1.5 * s, '#1d2233');
      g(x + s, y + 4 * s, s, 1.5 * s, '#1d2233');
    };
    const kost = (x, y, w) => {
      g(x, y, w, 2, '#cfc4a8');
      g(x - 1, y - 1, 2, 2, '#e9dfc6');
      g(x - 1, y + 1, 2, 2, '#e9dfc6');
      g(x + w - 1, y - 1, 2, 2, '#e9dfc6');
      g(x + w - 1, y + 1, 2, 2, '#e9dfc6');
    };
    kost(154, 121, 14);
    leb(172, 112, 1.3);
    leb(184, 117, 1);
    kost(173, 122, 13);
    leb(62, 89, 0.7);
    for (const [x, y] of [
      [160, 113],
      [187, 106],
    ]) {
      g(x, y - 5, 3, 7, '#f3e3bf');
      g(x + 1, y - 8, 1, 3, '#f7dc5a');
      g(x, y - 7, 1, 2, '#8fd0ff');
    }
  },
  lava(g, k) {
    k(168, 119, 22, 6, '#3a0f12');
    k(168, 119, 20, 5, '#d8401f');
    k(167, 119, 16, 3.6, '#ff8a2a');
    k(165, 118.5, 9, 2, '#ffd75a');
    k(177, 120, 3, 1, '#ffd75a');
    k(160, 112, 1.6, 1.6, '#ff8a2a');
    g(174, 109, 2, 2, '#ffb13d');
    for (const P of [
      [
        [10, 62],
        [15, 67],
        [13, 73],
        [19, 79],
      ],
      [
        [184, 60],
        [179, 66],
        [182, 73],
        [176, 80],
      ],
      [
        [60, 8],
        [65, 14],
        [63, 19],
      ],
    ])
      P.slice(1).forEach(([x, y], i) => {
        const [a, b] = P[i];
        for (let t = 0; t <= 8; t++) {
          const X = a + ((x - a) * t) / 8,
            Y = b + ((y - b) * t) / 8;
          g(X - 1, Y, 3, 1, '#a32a18');
          g(X, Y, 1, 1, '#ffb13d');
        }
      });
    for (const [x, y, w] of [
      [64, 91, 5],
      [150, 90, 6],
    ]) {
      k(x, y, w, 2, '#a32a18');
      k(x, y, w - 1.5, 1, '#ffb13d');
    }
  },
};
function corridor(fl) {
  if (cache['c' + fl]) return cache['c' + fl];
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d'),
    F = FLOORS[fl - 1],
    hue = F.hue,
    zar = F.zar;
  const nah = (a, b) => {
    const n = Math.sin(a * 127.1 + b * 311.7 + fl * 53.3) * 43758.5;
    return n - Math.floor(n);
  };
  const im = g.createImageData(W, H),
    rgb = {},
    bod = (x, y, b) => {
      const q = rgb[b] || (rgb[b] = hex(b)),
        i = (y * W + x) * 4;
      im.data[i] = q[0];
      im.data[i + 1] = q[1];
      im.data[i + 2] = q[2];
      im.data[i + 3] = 255;
    };
  /* vrstvy odzadu: střed y, poloměry otvoru, základní barva, velikost kamenů */
  const tma = '#1a1024',
    V = [
      { rx: 27, ry: 25, z: 82, b: mix(hue, zar, 0.42), s: 9 },
      { rx: 47, ry: 38, z: 88, b: mix(hue, zar, 0.12), s: 13 },
      { rx: 70, ry: 51, z: 97, b: mix(hue, tma, 0.2), s: 18 },
    ];
  /* okraj otvoru je lomený, po úsecích rovný */
  const okraj = (j, u) => {
    const n = 17 + j * 4,
      p = ((u + Math.PI) / (2 * Math.PI)) * n,
      i = Math.floor(p),
      f = p - i;
    return 1 + (nah(i % n, j + 3) * (1 - f) + nah((i + 1) % n, j + 3) * f - 0.5) * 0.3;
  };
  const ven = (j, x, y) => {
    const v = V[j],
      dx = (x - 98) / v.rx,
      dy = (y - 62) / v.ry;
    return Math.hypot(dx, dy) / okraj(j, Math.atan2(dy, dx)) - 1;
  };
  /* kameny: nejbližší střed k bodu; středy se pamatují, ať se scéna na mobilu nakreslí rychle */
  const stredy = new Map(),
    stred = (X, Y, s, j) => {
      const k = (j * 1000 + X + 200) * 1000 + Y + 200;
      let q = stredy.get(k);
      if (!q) {
        q = [
          (X + 0.15 + 0.7 * nah(X, Y + j * 40)) * s,
          (Y + 0.15 + 0.7 * nah(Y + 90, X + j * 40)) * s * 0.8,
          nah(X + 7, Y + j * 40),
        ];
        stredy.set(k, q);
      }
      return q;
    };
  const kamen = (x, y, s, j) => {
    let a = 81,
      b = 81,
      K = 0,
      ox = 0,
      oy = 0;
    const X = Math.floor(x / s),
      Y = Math.floor(y / (s * 0.8));
    for (let m = -1; m < 2; m++)
      for (let n = -1; n < 2; n++) {
        const q = stred(X + m, Y + n, s, j),
          p = (x - q[0]) / s,
          r = (y - q[1]) / s,
          d = p * p + r * r * 1.5625;
        if (d < a) {
          b = a;
          a = d;
          K = q[2];
          ox = p;
          oy = r;
        } else if (d < b) b = d;
      }
    return { spara: Math.sqrt(b) - Math.sqrt(a), K, sv: -ox * 0.7 - oy };
  };
  const dith = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let j = V.length - 1,
        tady = 0,
        pred = 0;
      while (j >= 0 && (tady = ven(j, x, y)) < 0) {
        pred = tady;
        j--;
      }
      const hor = j < 0 ? 82 : V[j].z;
      let b;
      if (y >= 82 && (y >= hor || j < 0)) {
        /* zem: směrem k hráči tmavší, s plochými kameny */
        const p = (y - 80) / 48,
          sy = Math.pow(p, 0.55) * 90,
          sx = ((x - 98) / (0.45 + p)) * 0.9,
          k = kamen(sx + 300, sy, 17, 9),
          s = 0.1 + p * 0.34 + (Math.abs(x - 98) / 96) * 0.22;
        b = mix(mix(hue, zar, 0.3), tma, clamp(Math.floor((s + (dith(x, y) - 0.5) * 0.09) * 11) / 11, 0, 0.8));
        if (k.spara < 0.07) b = mix(b, tma, 0.3);
        else if (k.sv > 0.26 && k.spara < 0.2) b = mix(b, zar, 0.2);
        else if (k.K > 0.7) b = mix(b, tma, 0.08);
      } else if (j < 0) {
        /* světlo na konci chodby */
        const d = Math.hypot((x - 98) / 30, (y - 66) / 27),
          q = Math.floor((d + (dith(x, y) - 0.5) * 0.16) * 5) / 5;
        b = mix(mix(zar, '#ffffff', 0.3), mix(zar, hue, 0.65), clamp(q, 0, 1));
      } else {
        const v = V[j],
          e = tady * Math.min(v.rx, v.ry),
          k = kamen(x + j * 37, y + j * 11, v.s, j);
        b = v.b;
        b = k.K > 0.66 ? mix(b, zar, 0.07) : k.K < 0.3 ? mix(b, tma, 0.12) : b;
        if (k.spara < 0.055) b = mix(b, tma, 0.38);
        else if (k.sv > 0.24 && k.spara < 0.24) b = mix(b, zar, 0.2);
        else if (k.sv < -0.3) b = mix(b, tma, 0.17);
        if (e < 1.3) b = mix(b, zar, 0.2);
        if (j === 2) {
          const t = Math.hypot(Math.abs(x - 96) - 62, (y - 40) * 1.05) + (dith(x, y) - 0.5) * 5;
          if (t < 12) b = mix(b, '#ffb45a', 0.38);
          else if (t < 21) b = mix(b, '#ff9a4a', 0.18);
          else {
            const o = clamp(
              Math.floor((Math.hypot((x - 96) / 96, (y - 60) / 64) - 0.75 + (dith(x, y) - 0.5) * 0.1) * 8) / 8,
              0,
              0.5,
            );
            b = mix(b, tma, o);
          }
        }
      }
      /* bližší vrstva vrhá stín na to, co je za ní */
      if (j < 2 && y < V[j + 1].z) {
        const n = V[j + 1],
          d = -pred * Math.min(n.rx, n.ry) + (dith(x, y) - 0.5) * 3;
        if (d < 2) b = mix(b, tma, 0.5);
        else if (d < 6) b = mix(b, tma, 0.28);
        else if (d < 10 && j >= 0) b = mix(b, tma, 0.12);
      }
      bod(x, y, b);
    }
  g.putImageData(im, 0, 0);
  const ob = (x, y, w, h, b) => {
    g.fillStyle = b;
    g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };
  const ov = (x, y, rx, ry, b) => {
    for (let q = Math.ceil(-ry); q <= ry; q++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (q / (ry + 0.3)) ** 2)));
      if (w > 0) ob(Math.round(x) - w, y + q, w * 2 + 1, 1, b);
    }
  };
  /* mnohoúhelník bez vyhlazení hran */
  const mn = (b, ...P) => {
    const Y = P.filter((_, i) => i % 2);
    for (let y = Math.round(Math.min(...Y)); y < Math.max(...Y); y++) {
      const X = [];
      for (let i = 0, n = P.length; i < n; i += 2) {
        const x1 = P[i],
          y1 = P[i + 1],
          x2 = P[(i + 2) % n],
          y2 = P[(i + 3) % n],
          q = y + 0.5;
        if (y1 <= q !== y2 <= q) X.push(x1 + ((q - y1) / (y2 - y1)) * (x2 - x1));
      }
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) {
        const l = Math.round(X[i]),
          r = Math.round(X[i + 1]);
        if (r > l) ob(l, y, r - l, 1, b);
      }
    }
  };
  let barva;
  const car = b => {
    barva = b;
  };
  car.cara = (x1, y1, x2, y2) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let i = 0; i <= n; i++) ob(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, 1, 1, barva);
  };
  /* krápník: obrys, stín, světlá hrana; sm=1 visí, sm=-1 roste */
  const krapnik = (x, y, w, d, b, sm) => {
    for (let i = 0; i < d; i++) {
      const k = 1 - i / d,
        p = Math.max(0, Math.round((w / 2) * (k * 0.6 + k ** 3 * 0.4))),
        Y = sm > 0 ? y + i : y - i;
      ob(x - p - 1, Y, 2 * p + 3, 1, mix(b, tma, 0.75));
      ob(x - p, Y, 2 * p + 1, 1, mix(b, tma, 0.25));
      ob(x - p, Y, Math.ceil(p * 1.1), 1, b);
      if (p > 1) ob(x - p + 1, Y, Math.ceil(p / 2.5), 1, mix(b, zar, 0.4));
      if (i % 6 === 4 && p > 1) ob(x - p, Y, 2 * p + 1, 1, mix(b, tma, 0.38));
    }
  };
  for (const [x, w, d] of [
    [78, 5, 10],
    [89, 7, 15],
    [105, 5, 9],
    [117, 7, 13],
  ])
    krapnik(x, 24 - Math.round(Math.abs(x - 98) / 12), w, d, V[1].b, 1);
  for (const [x, w, d] of [
    [5, 13, 31],
    [19, 9, 19],
    [47, 11, 23],
    [60, 7, 13],
    [133, 8, 15],
    [147, 12, 25],
    [176, 9, 20],
    [188, 13, 33],
  ])
    krapnik(x, 0, w, Math.round(d * (0.85 + nah(x, 1) * 0.35)), V[2].b, 1);
  for (const [x, w, d] of [
    [56, 8, 13],
    [144, 9, 15],
    [151, 6, 8],
  ])
    krapnik(x, 96, w, d, V[1].b, -1);
  if (OZDOBY[F.ozdoba]) OZDOBY[F.ozdoba](ob, ov, mn, car);
  return (cache['c' + fl] = c);
}
const rc = (x, y, w, h, c) => {
  G.fillStyle = c;
  G.fillRect(Math.round(x), Math.round(y), w, h);
};
/* kapesní konzole na podlaze u postele, hrají se na ní minihry */
function kapesni(night) {
  const x = 150,
    y = 93;
  rc(x + 1, y + 31, 22, 2, 'rgba(28,16,31,.45)');
  rc(x, y, 22, 32, '#1c101f');
  rc(x + 1, y + 1, 20, 30, night ? '#8f8aa0' : '#d5cfc2');
  rc(x + 19, y + 1, 2, 30, night ? '#76718a' : '#aaa294');
  rc(x + 3, y + 3, 15, 13, '#4a4558');
  rc(x + 5, y + 5, 11, 9, night ? '#4d6b3a' : '#9cc455');
  rc(x + 5, y + 12, 11, 2, '#3f5a2c');
  rc(x + 7, y + 9, 2, 3, '#3f5a2c');
  rc(x + 12, y + 7, 2, 2, '#3f5a2c');
  rc(x + 3, y + 21, 6, 2, '#1c101f');
  rc(x + 5, y + 19, 2, 6, '#1c101f');
  rc(x + 15, y + 19, 3, 3, '#c0477a');
  rc(x + 11, y + 22, 3, 3, '#c0477a');
  rc(x + 5, y + 28, 3, 1, '#6d625c');
  rc(x + 9, y + 28, 3, 1, '#6d625c');
}
/* velká konzole v pokoji: televize, krabička a ovladač */
function konzole(night) {
  rc(6, 96, 40, 4, '#4a2e1a');
  rc(9, 100, 4, 14, '#4a2e1a');
  rc(39, 100, 4, 14, '#4a2e1a');
  rc(10, 68, 32, 28, '#1c101f');
  rc(11, 69, 30, 26, '#6d625c');
  rc(13, 71, 22, 20, '#1c101f');
  if (night) rc(14, 72, 20, 18, '#241a38');
  else {
    rc(14, 72, 20, 18, '#f0b46a');
    rc(14, 86, 20, 4, '#6ea34d');
    rc(18, 81, 5, 2, '#cbbfae');
    rc(25, 79, 3, 7, '#e0693a');
    rc(28, 77, 3, 3, '#9fb0b8');
  }
  rc(37, 73, 2, 2, '#f2b63d');
  rc(37, 78, 2, 2, '#cbbfae');
  rc(17, 104, 18, 7, '#1c101f');
  rc(18, 105, 16, 5, '#c0477a');
  rc(20, 107, 3, 1, '#fff6df');
  rc(30, 107, 2, 2, '#9be08a');
}
function room(night) {
  const a = night ? '#3a2b52' : '#b5654a',
    b = night ? '#33254a' : '#a95a42';
  rc(0, 0, W, 88, a);
  for (let x = 0; x < W; x += 16) rc(x, 0, 8, 88, b);
  rc(0, 82, W, 6, night ? '#241a38' : '#6e3626');
  rc(0, 88, W, 40, night ? '#2d2140' : '#8a5a34');
  for (let y = 88, i = 0; y < 128; y += 10, i++) {
    rc(0, y, W, 1, night ? '#221833' : '#6e4527');
    for (let x = (i % 2) * 24; x < W; x += 48) rc(x, y, 1, 10, night ? '#221833' : '#6e4527');
  }
  rc(20, 14, 46, 42, '#4a2e1a');
  vyhled(23, 17, 40, 36);
  rc(42, 17, 2, 36, '#4a2e1a');
  rc(23, 34, 40, 2, '#4a2e1a');
  rc(17, 56, 52, 3, '#6e4527');
  rc(84, 30, 34, 3, '#4a2e1a');
  rc(87, 20, 4, 10, '#24706b');
  rc(92, 18, 5, 12, '#f2b63d');
  rc(98, 22, 4, 8, '#c93c22');
  rc(106, 23, 8, 7, '#9fb0b8');
  rc(108, 19, 4, 4, '#6ea34d');
  /* lampička */
  rc(157, 4, 2, 8, '#4a2e1a');
  if (!night) rc(146, 24, 24, 6, 'rgba(255,236,160,.35)');
  rc(151, 12, 14, 4, night ? '#4a3a66' : '#f2b63d');
  rc(148, 16, 20, 5, night ? '#4a3a66' : '#f2b63d');
  rc(154, 21, 8, 4, night ? '#2d2140' : '#fff6df');
  rc(134, 62, 54, 6, '#4a2e1a');
  rc(184, 44, 5, 50, '#4a2e1a');
  rc(132, 54, 5, 40, '#4a2e1a');
  rc(137, 68, 47, 18, night ? '#24555a' : '#24706b');
  rc(137, 68, 47, 4, night ? '#b5a88c' : '#f3e3bf');
  rc(168, 60, 15, 9, '#fff6df');
  if (S && (S.velka || S.velkaHra)) konzole(night);
  if (S && S.konzole) kapesni(night);
  G.fillStyle = night ? '#43305c' : '#c93c22';
  G.beginPath();
  for (let y = -9; y <= 9; y++) {
    const w = Math.round(42 * Math.sqrt(1 - (y * y) / 100));
    G.rect(84 - w, 110 + y, w * 2, 1);
  }
  G.fill();
  G.fillStyle = night ? '#574070' : '#f2b63d';
  for (let y = -6; y <= 6; y++) {
    const w = Math.round(33 * Math.sqrt(1 - (y * y) / 49));
    G.fillRect(84 - w, 110 + y, 2, 1);
    G.fillRect(84 + w, 110 + y, 2, 1);
  }
  /* kolik konzolí čeká */
  for (const [n, x, y] of S
    ? [
        [S.konzole, 174, 124],
        [S.velka, 38, 112],
      ]
    : []) {
    if (n < 2) continue;
    G.font = 'bold 11px "Trebuchet MS",sans-serif';
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0, 0],
    ]) {
      G.fillStyle = a || b ? '#1c101f' : '#ffd84d';
      G.fillText('×' + n, x + a, y + b);
    }
  }
}
let parts = [],
  nums = [],
  shake = 0,
  flash = 0,
  hurtT = 0,
  hlazeni = null, // pohlazená postavička v pokoji: {n: kolikátý snímek, chce: ikona do bubliny nebo ''}
  dirty = [];
const burst = (x, y, c, n = 14) => {
  if (still.matches) return;
  for (let i = 0; i < n; i++)
    parts.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 2.6,
      vy: -Math.random() * 2.4,
      l: 30 + Math.random() * 20,
      c: Array.isArray(c) ? c[i % c.length] : c,
    });
};
const num = (x, y, t, c) => nums.push({ x, y, t, c, l: 55 });
/* od třetí proměny poletují kolem postavičky jiskry, u nejvyšší jsou to hvězdičky */
function zare(x, y, T) {
  const c = { drak: ['#e8572e', '#f7dc5a'], golem: ['#ff8a3d', '#c93c22'], vila: ['#fff6df', '#f2b63d'] }[S.kind],
    top = S.promena > 3;
  if (top) c.splice(0, 2, '#f7dc5a', { drak: '#8ff0ee', golem: '#93dcff', vila: '#f08fc0' }[S.kind]);
  for (let i = 0; i < 7; i++) {
    const p = (T / 70 + i / 7) % 1,
      X = x + 24 + Math.sin(i * 2.4) * 27 + Math.sin(p * 5 + i) * 2,
      Y = y + 44 - p * 42;
    if (p < 0.9) {
      rc(X, Y, 2, 2, c[i % 2]);
      if (top && p > 0.2 && p < 0.7) (rc(X - 1, Y + 0.5, 4, 1, c[i % 2]), rc(X + 0.5, Y - 1, 1, 4, c[i % 2]));
      else if (S.kind === 'vila' && p > 0.3 && p < 0.6) rc(X - 1, Y + 0.5, 4, 1, c[1]);
    }
  }
}
/* pohlazení: postavička poskočí a předvede, co umí; spokojené létají srdíčka, jinak bublina ukáže, co chybí */
/* bublina s ikonou, co postavička chce */
function bublina(x, y, ico) {
  rc(x + 41, y - 19, 18, 16, '#1c101f');
  rc(x + 42, y - 18, 16, 14, '#cfe8f0');
  rc(x + 41, y - 3, 4, 3, '#1c101f');
  rc(x + 42, y - 4, 2, 3, '#cfe8f0');
  G.drawImage(icoObr[ico === 'radost' ? oblicej(S.joy) : ico], x + 45, y - 16);
}
const SPEC_BARVY = { drak: ['#e8772e', '#f7dc5a'], golem: ['#9fb0b8', '#fff'], vila: ['#8fd0dc', '#e87f9b'] };
const SKOK = 28;
function pohlazena(x, y, m, T) {
  const h = hlazeni,
    n = h.n++,
    p = still.matches ? 1 : Math.min(1, n / SKOK),
    Y = y - Math.round(Math.sin(p * Math.PI) * 9);
  rc(x + 9, y + 45, 30, 3, 'rgba(28,16,31,.45)');
  /* víla se ve skoku dvakrát otočí */
  const w = S.kind === 'vila' ? Math.max(4, Math.round(48 * Math.abs(Math.cos(p * Math.PI * 2)))) : 48;
  G.save();
  G.imageSmoothingEnabled = false;
  G.drawImage(petArt(S.kind, m, S.promena), x + (48 - w) / 2, Y, w, 48);
  G.restore();
  if (S.promena > 2) zare(x, Y, T);
  if (S.kind === 'vila' && n % 4 === 0 && n < SKOK) burst(x + 24, Y + 20, ['#f7dc5a', '#f08fc0', '#fff6df'], 3);
  if (S.kind === 'golem' && n === SKOK) {
    shake = 12;
    burst(x + 8, y + 44, '#b79a72', 7);
    burst(x + 40, y + 44, '#b79a72', 7);
  }
  if (S.kind === 'drak' && n > 8 && !still.matches)
    for (let i = 0; i < 4; i++) {
      const q = (n - 8 - i * 8) / 45,
        r = 3 + Math.round(q * 5);
      if (q > 0 && q < 1) {
        G.globalAlpha = 1 - q;
        rc(x + 30 + q * 22, y + 20 - q * 24, r, r, i % 2 ? '#f1edf4' : '#c3bccd');
        G.globalAlpha = 1;
      }
    }
  if (h.chce) {
    bublina(x, y, h.chce);
  } else
    for (let i = 0; i < 3; i++) {
      const q = still.matches ? 0.4 : (n - i * 12) / 70;
      if (q > 0 && q < 1) G.drawImage(icoObr.srdce, x + 2 + i * 17 + Math.sin(q * 7 + i) * 3, y - 6 - q * 26 - (i % 2) * 5);
    }
  if (n > (h.chce ? 170 : 95)) hlazeni = null;
}
let fr = 0;
const hash = i => Math.abs(Math.sin(i * 127.1) * 43758) % 1;
function draw(t = 0) {
  fr++;
  const T = still.matches ? 0 : fr,
    bob = Math.round(Math.sin(T / 18) * 1.4),
    blink = T % 190 > 183;
  G.setTransform(1, 0, 0, 1, 0, 0);
  if (shake > 0 && !still.matches) {
    shake--;
    G.translate(Math.round(Math.sin(fr * 2.1) * 3), 0);
  }
  const sad = S && (S.food < 30 || S.clean < 30 || S.joy < 30 || S.hp < maxHp(S) * 0.35);
  const mood = hurtT > 0 ? (hurtT--, 'hurt') : blink ? 'blink' : sad ? 'sad' : 'ok';
  const pet = (x, y, m) => {
    rc(x + 9, y + 45, 30, 3, 'rgba(28,16,31,.45)');
    G.drawImage(petArt(S.kind, m, S.promena), x, y + (m === 'sleep' ? 0 : bob));
    if (S.promena > 2) zare(x, y, T);
  };
  if (!S) {
    G.drawImage(corridor(1), 0, 0);
    torches(T);
    G.drawImage(petArt(draft.kind, blink ? 'blink' : 'ok'), 72, 70 + bob);
  } else if (S.sleep != null) {
    room(true);
    G.save();
    G.drawImage(petArt(S.kind, 'sleep', S.promena), 138, 30);
    rc(137, 66, 47, 20, '#24555a');
    rc(137, 66, 47, 3, '#b5a88c');
    for (let i = 0; i < 4; i++) rc(142 + i * 11, 74 + (i % 2) * 5, 3, 3, '#f2b63d');
    G.restore();
    G.fillStyle = '#fff6df';
    G.font = 'bold 10px monospace';
    for (let i = 0; i < 3; i++) {
      const p = (T / 90 + i / 3) % 1;
      G.fillText('z', 131 - p * 10, 48 - p * 18);
    }
  } else if (game) {
    stepGame(t);
    MINIHRY[game.type].kresli(t);
  } else if (!S.run) {
    domecek(mood, T, bob, pet);
  } else {
    const run = S.run,
      q = run.rooms[run.at],
      f = run.fight;
    G.drawImage(corridor(run.floor), 0, 0);
    torches(T);
    if (f) {
      const a = foeArt(f.m.k, f.m.boss),
        w = a.width,
        x = Math.round(104 - w / 2),
        y = 112 - w + (MON[f.m.k].leti ? Math.round(Math.sin(T / 9) * 3) - 12 : Math.round(Math.sin(T / 22)));
      rc(104 - w * 0.36, 110, Math.round(w * 0.72), 3, 'rgba(20,10,22,.55)');
      if (flash > 0) {
        flash--;
        if (flash % 6 < 3) G.globalAlpha = 0.25;
      }
      G.drawImage(a, x + (f.wind && !still.matches ? Math.round(Math.sin(T / 2)) : 0), y);
      G.globalAlpha = 1;
      if (f.wind) {
        const X = Math.min(170, Math.round(104 + w * 0.42)),
          Y = Math.max(6, y + 4 + ((T >> 4) % 2));
        rc(X - 3, Y - 2, 9, 20, '#1c101f');
        rc(X, Y, 3, 10, '#ffd84d');
        rc(X, Y + 13, 3, 3, '#ffd84d');
      }
    } else if (q.t === 'truhla') {
      rc(84, 88, 40, 22, '#6e4527');
      rc(84, 76, 40, 10, '#8a5a34');
      rc(86, 84, 36, 5, '#1c101f');
      for (let i = 0; i < 9; i++) rc(88 + i * 4, 83 - (i % 3), 3, 3, '#f2b63d');
      rc(84, 92, 40, 3, '#f2b63d');
      rc(101, 90, 6, 8, '#f2b63d');
    } else if (q.t === 'ohen') {
      rc(88, 106, 32, 4, '#5a3a22');
      rc(92, 102, 24, 4, '#8a5a34');
      for (let i = 0; i < 9; i++) {
        const h = 10 + hash(i + (T >> 3)) * 14 - Math.abs(i - 4) * 2;
        rc(95 + i * 2, 102 - h, 2, h, '#e8772e');
        rc(95 + i * 2, 102 - h / 2, 2, h / 2, '#f7dc5a');
      }
    }
    pet(4, 80, mood);
    if (f && f.shield) {
      G.strokeStyle = '#8fd0dc';
      G.strokeRect(5.5, 81.5, 46, 44);
    }
  }
  parts = parts.filter(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.09;
    rc(p.x, p.y, 2, 2, p.c);
    return --p.l > 0;
  });
  G.font = 'bold 13px "Trebuchet MS",sans-serif';
  G.textAlign = 'center';
  nums = nums.filter(n => {
    const y = n.y - (55 - n.l) * 0.35;
    G.fillStyle = '#1c101f';
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      G.fillText(n.t, n.x + a, y + b);
    G.fillStyle = n.c;
    G.fillText(n.t, n.x, y);
    return --n.l > 0;
  });
  G.textAlign = 'left';
  VG.drawImage(low, 0, 0, W * 4, H * 4);
}
function torches(T) {
  for (const x of [34, 158]) {
    rc(x - 1, 42, 3, 12, '#5a3a22');
    rc(x - 3, 40, 7, 3, '#8a5a34');
    for (let i = 0; i < 5; i++) {
      const h = 5 + hash(i + (T >> 3) + x) * 8 - Math.abs(i - 2) * 2;
      rc(x - 3 + i * 1.5, 40 - h, 2, h, '#e8772e');
      rc(x - 2 + i, 40 - h / 2, 1, h / 2, '#f7dc5a');
    }
  }
}
let lastF = 0;
const loop = t => {
  requestAnimationFrame(loop);
  if (t - lastF < 15) return;
  lastF = t;
  if (!velkaOkno) draw(t);
};
