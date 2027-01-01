'use strict';
/* ===== Minihra Bludiště: posbírej všechny drobky a nenech se chytit =====
   Druhá hra na konzoli, stejně jako Pravěk vystačí konzole na jednu hru.
   Bludiště má BS×BR políček a pokaždé vznikne nové: nemá slepé uličky a prostřední chodba vede z kraje na kraj.
   Kdo je na cestě, má políčko x, y, směr d a p = jak daleko už je k dalšímu políčku (0 až 1). */
const BS = 19,
  BR = 11,
  BZIVOT = 3,
  STRACH = 420;
const BSMER = { vlevo: [-1, 0], vpravo: [1, 0], nahoru: [0, -1], dolu: [0, 1] };
const BPRISERY = [
  ['sliz', 17, 1],
  ['krysa', 1, 9],
  ['netopyr', 1, 1],
  ['pavouk', 17, 9],
]; // druh a roh, odkud vychází
const MALINY = [
  [1, 3],
  [17, 3],
  [1, 7],
  [17, 7],
];
/* mapa[y][x]: 1 = zeď, 0 = cesta */
function noveBludiste(r) {
  const m = Array.from({ length: BR }, () => new Array(BS).fill(1)),
    SM = Object.values(BSMER);
  const uvnitr = (x, y) => x > 0 && y > 0 && x < BS - 1 && y < BR - 1,
    cesta = [[1, 1]];
  m[1][1] = 0;
  while (cesta.length) {
    const [x, y] = cesta[cesta.length - 1],
      kam = SM.filter(([a, b]) => uvnitr(x + 2 * a, y + 2 * b) && m[y + 2 * b][x + 2 * a]);
    if (!kam.length) {
      cesta.pop();
      continue;
    }
    const [a, b] = pick(kam, r);
    m[y + b][x + a] = 0;
    m[y + 2 * b][x + 2 * a] = 0;
    cesta.push([x + 2 * a, y + 2 * b]);
  }
  /* z každé slepé uličky se prorazí druhý východ, a pár průchodů navíc */
  const zdi = (x, y) => SM.filter(([a, b]) => uvnitr(x + a, y + b) && m[y + b][x + a]);
  for (let y = 1; y < BR; y += 2)
    for (let x = 1; x < BS; x += 2)
      while (SM.filter(([a, b]) => !m[y + b][x + a]).length < 2) {
        const [a, b] = pick(zdi(x, y), r);
        m[y + b][x + a] = 0;
      }
  for (let i = 0; i < 6; i++) {
    const x = 1 + 2 * ri(0, 8, r),
      y = 1 + 2 * ri(0, 4, r),
      z = zdi(x, y);
    if (z.length > 1) {
      const [a, b] = pick(z, r);
      m[y + b][x + a] = 0;
    }
  }
  m[5][0] = m[5][BS - 1] = 0;
  return m;
}
const volno = (g, x, y) => y >= 0 && y < BR && !g.mapa[y][(x + BS) % BS];
/* všichni zpátky na svá místa */
function rozestav(g) {
  Object.assign(g, { x: 9, y: 5, stoji: 0, p: 0, d: null, chce: null, strach: 0, cekej: 70 });
  g.mon = BPRISERY.slice(0, Math.min(4, g.kolo + 1)).map(([k, x, y]) => ({ k, x, y, p: 0, d: null, pryc: 0, boji: false }));
}
function noveKolo(g, r) {
  g.mapa = noveBludiste(r);
  g.jidlo = {};
  g.zbyva = 0;
  for (let y = 0; y < BR; y++)
    for (let x = 0; x < BS; x++)
      if (!g.mapa[y][x] && !(x === 9 && y === 5)) {
        g.jidlo[x + ',' + y] = MALINY.some(([a, b]) => a === x && b === y) ? 2 : 1;
        g.zbyva++;
      }
  rozestav(g);
}
const newBludiste = (r = Math.random) => {
  const g = { type: 'bludiste', phase: 'ready', score: 0, n: 0, kolo: 1, zivot: BZIVOT, kouka: 1, serie: 0, tah: null, ev: [] };
  noveKolo(g, r);
  return g;
};
const poloha = o => [o.x + (o.d ? o.d[0] * o.p : 0), o.y + (o.d ? o.d[1] * o.p : 0)];
/* posune o kousek dál; na každém políčku se zeptá, kudy pokračovat */
function posun(g, o, v, kudy) {
  if (!o.d) {
    o.d = kudy();
    o.p = 0;
    if (!o.d) return;
  }
  o.p += v;
  if (o.p >= 1) {
    o.x = (o.x + o.d[0] + BS) % BS;
    o.y += o.d[1];
    o.p -= 1;
    o.d = kudy();
    if (!o.d) o.p = 0;
  }
}
/* první krok nejkratší cesty z políčka x, y k hráči */
function nejkratsi(g, x, y) {
  const v = { [x + ',' + y]: 1 };
  let f = [[x, y, null]];
  while (f.length) {
    const n = [];
    for (const [a, b, d] of f) {
      if (a === g.x && b === g.y) return d;
      for (const s of Object.values(BSMER)) {
        const X = (a + s[0] + BS) % BS,
          Y = b + s[1];
        if (volno(g, X, Y) && !v[X + ',' + Y]) {
          v[X + ',' + Y] = 1;
          n.push([X, Y, d || s]);
        }
      }
    }
    f = n;
  }
  return null;
}
function kudyPrisera(g, m, r) {
  /* kdo stojí déle než 8 vteřin, k tomu jdou příšery najisto */
  if (g.stoji > 480 && !m.boji) {
    const d = nejkratsi(g, m.x, m.y);
    if (d) return d;
  }
  let c = Object.values(BSMER).filter(([a, b]) => volno(g, m.x + a, m.y + b));
  const dal = c.filter(([a, b]) => !m.d || a !== -m.d[0] || b !== -m.d[1]);
  if (dal.length) c = dal;
  if (r() > (m.boji ? 0.8 : Math.min(0.8, 0.35 + g.kolo * 0.1))) return pick(c, r);
  const dalka = ([a, b]) => Math.abs(m.x + a - g.x) + Math.abs(m.y + b - g.y);
  return c.sort((a, b) => (dalka(a) - dalka(b)) * (m.boji ? -1 : 1))[0];
}
/* vrací '' | 'bod' (něco se stalo, viz g.ev) | 'konec' */
function bStep(g, r) {
  if (g.phase !== 'run') return '';
  g.n++;
  if (g.cekej > 0) {
    g.cekej--;
    return '';
  }
  /* otočit se na místě jde hned, zahnout až na křižovatce */
  if (g.chce && g.d && g.chce[0] === -g.d[0] && g.chce[1] === -g.d[1]) {
    g.x = (g.x + g.d[0] + BS) % BS;
    g.y += g.d[1];
    g.d = g.chce;
    g.p = 1 - g.p;
  }
  posun(g, g, 0.085, () => {
    const jde = d => d && volno(g, g.x + d[0], g.y + d[1]);
    return jde(g.chce) ? g.chce : jde(g.d) ? g.d : null;
  });
  g.stoji = g.d ? 0 : g.stoji + 1;
  if (g.d && g.d[0]) g.kouka = g.d[0];
  const [px, py] = poloha(g),
    k = ((Math.round(px) + BS) % BS) + ',' + Math.round(py),
    j = g.jidlo[k];
  if (j) {
    delete g.jidlo[k];
    g.zbyva--;
    g.score += j === 2 ? 5 : 1;
    g.ev.push([j === 2 ? 'malina' : 'drobek', px, py]);
    if (j === 2) {
      g.strach = Math.max(200, STRACH - g.kolo * 30);
      g.serie = 0;
      for (const m of g.mon) m.boji = !m.pryc;
    }
  }
  if (g.strach && !--g.strach) for (const m of g.mon) m.boji = false;
  const v = Math.min(0.078, 0.042 + g.kolo * 0.007);
  for (const m of g.mon) {
    if (m.pryc) {
      m.pryc--;
      continue;
    }
    posun(g, m, m.boji ? v * 0.6 : v, () => kudyPrisera(g, m, r));
    const [mx, my] = poloha(m);
    if (Math.abs(mx - px) + Math.abs(my - py) > 0.75) continue;
    if (m.boji) {
      const b = 10 * ++g.serie,
        [, x, y] = BPRISERY.find(q => q[0] === m.k);
      g.score += b;
      g.ev.push(['chycena', mx, my, b]);
      Object.assign(m, { x, y, p: 0, d: null, pryc: 240, boji: false });
    } else {
      g.zivot--;
      g.ev.push(['au', px, py]);
      if (g.zivot <= 0) {
        g.phase = 'over';
        return 'konec';
      }
      rozestav(g);
      return 'bod';
    }
  }
  if (!g.zbyva) {
    g.score += 30;
    g.kolo++;
    noveKolo(g, r);
    g.ev.push(['kolo']);
  }
  return g.ev.length ? 'bod' : '';
}
/* střed políčka na obrazovce */
const bx = x => 6 + x * 10,
  by = y => 21 + y * 10;
const zed = (x, y) => x >= 0 && y >= 0 && x < BS && y < BR;
function mapaObr(g) {
  if (g.obr && g.obrMapa === g.mapa) return g.obr;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const q = c.getContext('2d'),
    B = [
      ['#24706b', '#3f9c8f'],
      ['#8a4a7a', '#c0779f'],
      ['#4a5aa0', '#7f93d6'],
      ['#a8662c', '#e0a04a'],
    ][(g.kolo - 1) % 4];
  q.fillStyle = '#160f1f';
  q.fillRect(0, 0, W, H);
  for (const [okraj, barva] of [
    [0, B[0]],
    [1, B[1]],
  ])
    for (let y = 0; y < BR; y++)
      for (let x = 0; x < BS; x++)
        if (g.mapa[y][x]) {
          const t = 5 - okraj * 3,
            o = okraj ? -1 : -2,
            X = bx(x) + o,
            Y = by(y) + o;
          q.fillStyle = barva;
          q.fillRect(X, Y, t, t);
          if (zed(x + 1, y) && g.mapa[y][x + 1]) q.fillRect(X, Y, 10 + t, t);
          if (zed(x, y + 1) && g.mapa[y + 1][x]) q.fillRect(X, Y, t, 10 + t);
        }
  g.obr = c;
  g.obrMapa = g.mapa;
  return c;
}
const malaPostava = () => {
  const s = stupen(S.lvl);
  return (
    cache['b' + S.kind + s] ||
    (cache['b' + S.kind + s] = (() => {
      const a = new Art(0.34);
      PET[S.kind](a, 'ok', s);
      return a.done();
    })())
  );
};
function malaPrisera(k, barva) {
  return (
    cache['p' + k + barva] ||
    (cache['p' + k + barva] = (() => {
      const a = new Art(0.34);
      MON[k].kresli(a);
      const c = a.done();
      if (!barva) return c;
      const q = c.getContext('2d');
      q.globalCompositeOperation = 'source-atop';
      q.globalAlpha = 0.75;
      q.fillStyle = barva;
      q.fillRect(0, 0, 99, 99);
      return c;
    })())
  );
}
function drawBludiste() {
  const g = game,
    T = still.matches ? 0 : g.n;
  const obr = (a, x, y, zrc) => {
    const X = Math.round(bx(x) - a.width / 2),
      Y = Math.round(by(y) - a.height / 2);
    if (!zrc) return G.drawImage(a, X, Y);
    G.save();
    G.translate(X + a.width, Y);
    G.scale(-1, 1);
    G.drawImage(a, 0, 0);
    G.restore();
  };
  G.drawImage(mapaObr(g), 0, 0);
  for (const k in g.jidlo) {
    const [x, y] = k.split(',').map(Number);
    if (g.jidlo[k] === 1) rc(bx(x) - 1, by(y) - 1, 2, 2, '#f7dc9a');
    else {
      const Y = by(y) - 3 + ((T >> 4) % 2);
      rc(bx(x) - 3, Y, 6, 5, '#e0406a');
      rc(bx(x) - 2, Y + 5, 4, 1, '#e0406a');
      rc(bx(x) - 2, Y + 1, 2, 2, '#ffb3c4');
      rc(bx(x) - 1, Y - 2, 3, 2, '#6ea34d');
    }
  }
  for (const m of g.mon) {
    if (m.pryc) continue;
    const [x, y] = poloha(m);
    obr(
      malaPrisera(m.k, m.boji ? (g.strach < 120 && g.strach % 20 < 10 ? '#ffffff' : '#3f7fe0') : ''),
      x,
      y + ((T >> 3) % 2) * 0.1,
      m.d && m.d[0] > 0,
    );
  }
  if (!(g.cekej && g.zivot < BZIVOT && g.cekej % 14 > 7)) {
    const [x, y] = poloha(g);
    obr(malaPostava(), x, y - (g.d && (T >> 2) % 2 ? 0.1 : 0), g.kouka < 0);
  }
  for (let i = 0; i < BZIVOT; i++) {
    rc(5 + i * 11, 4, 10, 6, '#1c101f');
    rc(6 + i * 11, 5, 8, 4, i < g.zivot ? (g.zivot < 2 ? '#e0523a' : '#8cc063') : '#5e3f5b');
  }
  if (g.strach) {
    rc(76, 5, 40, 4, '#5e3f5b');
    rc(76, 5, (40 * g.strach) / STRACH, 4, '#3f7fe0');
  }
  G.font = 'bold 10px "Trebuchet MS",sans-serif';
  G.fillStyle = '#f3e3bf';
  G.textAlign = 'right';
  G.fillText(g.kolo + '. bludiště', W - 5, 11);
  G.textAlign = 'left';
  if (g.phase === 'ready') {
    rc(34, 60, 124, 20, '#1c101f');
    rc(35, 61, 122, 18, '#f2b63d');
    G.font = 'bold 12px "Trebuchet MS",sans-serif';
    G.textAlign = 'center';
    G.fillStyle = '#2a1a2c';
    G.fillText('Vyber směr a běž!', W / 2, 74);
    G.textAlign = 'left';
  }
}
const bSmer = (g, a) => {
  zacni(g);
  g.chce = BSMER[a];
};
const BKL = {
  ArrowLeft: 'vlevo',
  KeyA: 'vlevo',
  ArrowRight: 'vpravo',
  KeyD: 'vpravo',
  ArrowUp: 'nahoru',
  KeyW: 'nahoru',
  ArrowDown: 'dolu',
  KeyS: 'dolu',
};
MINIHRY.bludiste = {
  n: 'Bludiště',
  popis: 'posbírej drobky a uteč příšerám',
  ikona: 'konzole',
  rekord: 'best4',
  body: 'Body',
  prohra: 'Konec hry',
  objevena: s => s.konzole > 0,
  pak: KONZOLE_PAK,
  nova: () => newBludiste(),
  krok: bStep,
  kresli: drawBludiste,
  efekt(g) {
    for (const [e, x, y, b] of g.ev) {
      if (e === 'malina') {
        snd('coin');
        burst(bx(x), by(y), ['#e0406a', '#ffb3c4'], 10);
      }
      if (e === 'chycena') {
        snd('hit');
        burst(bx(x), by(y), ['#fff', '#3f7fe0'], 12);
        num(clamp(bx(x), 14, W - 14), by(y) - 4, '+' + b, '#ffd84d');
      }
      if (e === 'au') {
        snd('hurt');
        shake = 10;
        burst(bx(x), by(y), '#fff', 10);
      }
      if (e === 'kolo') {
        snd('win');
        num(W / 2, 66, 'Hotovo! +30', '#9be08a');
      }
    }
    g.ev = [];
  },
  navod:
    'Posbírej všechny drobky a nenech se chytit. Po malině se příšery bojí a můžeš chytat ty je! Směr vyber tlačítkem, šipkou nebo tahem prstu po obrázku.',
  panel: () =>
    `<div class="hold kriz">${[
      ['nahoru', '▲', 'Nahoru'],
      ['vlevo', '◀', 'Doleva'],
      ['dolu', '▼', 'Dolů'],
      ['vpravo', '▶', 'Doprava'],
    ]
      .map(
        ([a, t, l]) =>
          `<button type="button" class="b go k-${a}" data-smer="${a}" aria-label="${l}" tabindex="-1">${t}\uFE0E</button>`,
      )
      .join('')}</div>`,
  stisk(g, e) {
    const b = e.target.closest('[data-smer]');
    if (b) {
      e.preventDefault();
      return bSmer(g, b.dataset.smer);
    }
    if (e.target === cv) {
      e.preventDefault();
      g.tah = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  },
  pohyb(g, e) {
    const t = g.tah;
    if (!t || t.id !== e.pointerId) return;
    const a = e.clientX - t.x,
      b = e.clientY - t.y;
    if (Math.max(Math.abs(a), Math.abs(b)) < 18) return;
    bSmer(g, Math.abs(a) > Math.abs(b) ? (a > 0 ? 'vpravo' : 'vlevo') : b > 0 ? 'dolu' : 'nahoru');
    t.x = e.clientX;
    t.y = e.clientY;
  },
  klavesa(g, e) {
    const a = BKL[e.code] || BKL[e.key];
    if (!a || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) bSmer(g, a);
  },
  pusteni(g) {
    g.tah = null;
  },
};
