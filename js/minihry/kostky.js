'use strict';
/* ===== Minihra Kostky: skládej řady bez mezer =====
   Třetí hra na konzoli, i ona vystačí na jednu hru.
   Pole má KS×KR políček, pole[y][x] = 0 (prázdno) nebo číslo barvy. Padající kus je {t, m, x, y}, m = jeho tvar po otočení. */
const KS = 10,
  KR = 17,
  KV = 7,
  KX = 61,
  KY = 5; // sloupce, řady, velikost políčka a levý horní roh na obrazovce
const TVARY = [
  ['....', '####', '....', '....'],
  ['##', '##'],
  ['.#.', '###', '...'],
  ['.##', '##.', '...'],
  ['##.', '.##', '...'],
  ['#..', '###', '...'],
  ['..#', '###', '...'],
];
const KBARVY = ['#4fb3c8', '#f2b63d', '#a56cc1', '#6ab04c', '#d9483b', '#4a78d0', '#e8872e'];
const KBODY = [0, 10, 30, 60, 100]; // za 0 až 4 řady najednou
const PRO_KOLO = 6; // po kolika řadách se zrychlí
const tvar = t => TVARY[t].map(l => [...l].map(c => c === '#'));
const otoc = m => m.map((_, y) => m.map((_, x) => m[m.length - 1 - x][y]));
const vejde = (g, m, x, y) =>
  m.every((l, j) => l.every((on, i) => !on || (x + i >= 0 && x + i < KS && y + j < KR && (y + j < 0 || !g.pole[y + j][x + i]))));
/* tvary chodí po sedmicích, v každé je každý jednou */
function dalsiTvar(g, r) {
  if (!g.pytel.length) g.pytel = shuffle([0, 1, 2, 3, 4, 5, 6], r);
  return g.pytel.pop();
}
function novyKus(g, r) {
  const t = g.dalsi,
    m = tvar(t);
  g.dalsi = dalsiTvar(g, r);
  g.kus = { t, m, x: Math.floor((KS - m.length) / 2), y: t === 0 ? -1 : 0 };
  g.pad = 0;
  g.lezi = 0;
  /* kdo ještě drží dolů, tomu nový kus hned nespadne */
  g.dolu = false;
  return vejde(g, m, g.kus.x, g.kus.y);
}
const newKostky = (r = Math.random) => {
  const g = {
    type: 'kostky',
    phase: 'ready',
    score: 0,
    n: 0,
    rad: 0,
    kolo: 1,
    pole: Array.from({ length: KR }, () => new Array(KS).fill(0)),
    pytel: [],
    dalsi: 0,
    kus: null,
    pad: 0,
    lezi: 0,
    odklad: 0,
    maz: null,
    radost: 0,
    smer: 0,
    drzeno: 0,
    dolu: false,
    tah: null,
    ev: [],
  };
  g.dalsi = dalsiTvar(g, r);
  novyKus(g, r);
  return g;
};
function kPosun(g, d) {
  const k = g.kus;
  if (g.maz || !vejde(g, k.m, k.x + d, k.y)) return false;
  k.x += d;
  if (g.odklad < 12) {
    g.lezi = 0;
    g.odklad++;
  }
  return true;
}
/* otočí doprava; u stěny nebo u jiných kostek zkusí kousek uhnout */
function kOtoc(g) {
  const k = g.kus;
  if (g.maz || k.t === 1) return;
  const m = otoc(k.m);
  for (const [a, b] of [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [-2, 0],
    [2, 0],
  ])
    if (vejde(g, m, k.x + a, k.y + b)) {
      k.m = m;
      k.x += a;
      k.y += b;
      if (g.odklad < 12) {
        g.lezi = 0;
        g.odklad++;
      }
      g.ev.push(['otoc']);
      return;
    }
}
const dno = g => {
  let y = g.kus.y;
  while (vejde(g, g.kus.m, g.kus.x, y + 1)) y++;
  return y;
};
function kShod(g) {
  if (g.maz) return;
  g.kus.y = dno(g);
  g.lezi = 99;
}
const rychlost = g => Math.max(8, 46 - g.kolo * 5);
/* vrací '' | 'bod' (něco se stalo, viz g.ev) | 'konec' */
function kStep(g, r) {
  if (g.phase !== 'run') return '';
  g.n++;
  if (g.radost) g.radost--;
  if (g.maz) {
    if (--g.maz.t > 0) return '';
    const n = g.maz.rady.length;
    g.pole = g.pole.filter((_, y) => !g.maz.rady.includes(y));
    while (g.pole.length < KR) g.pole.unshift(new Array(KS).fill(0));
    g.maz = null;
    g.rad += n;
    const k = 1 + Math.floor(g.rad / PRO_KOLO);
    if (k > g.kolo) {
      g.kolo = k;
      g.ev.push(['kolo']);
    }
    if (!novyKus(g, r)) {
      g.phase = 'over';
      return 'konec';
    }
    return g.ev.length ? 'bod' : '';
  }
  if (g.smer) {
    g.drzeno++;
    if (g.drzeno > 13 && g.drzeno % 4 === 0) kPosun(g, g.smer);
  }
  const k = g.kus;
  if (vejde(g, k.m, k.x, k.y + 1)) {
    if (++g.pad >= (g.dolu ? Math.min(3, rychlost(g)) : rychlost(g))) {
      g.pad = 0;
      k.y++;
      g.lezi = 0;
    }
  } else if (++g.lezi >= (g.dolu ? 10 : 32)) {
    let venku = false;
    k.m.forEach((l, j) =>
      l.forEach((on, i) => {
        if (on) {
          if (k.y + j < 0) venku = true;
          else g.pole[k.y + j][k.x + i] = k.t + 1;
        }
      }),
    );
    g.odklad = 0;
    if (venku) {
      g.phase = 'over';
      return 'konec';
    }
    const rady = [];
    g.pole.forEach((l, y) => {
      if (l.every(c => c)) rady.push(y);
    });
    if (rady.length) {
      const b = KBODY[rady.length];
      g.score += b;
      g.maz = { rady, t: 20 };
      g.radost = 50;
      g.ev.push(['rada', rady[0], b, rady.length]);
    } else {
      g.ev.push(['polozeno']);
      if (!novyKus(g, r)) {
        g.phase = 'over';
        return 'konec';
      }
    }
  }
  return g.ev.length ? 'bod' : '';
}
function kostka(x, y, b, v = KV) {
  rc(x, y, v, v, tone(b, 0.55));
  rc(x, y, v - 1, v - 1, b);
  rc(x, y, v - 1, 1, tone(b, 1.4));
  rc(x, y, 1, v - 1, tone(b, 1.25));
}
function drawKostky() {
  const g = game,
    T = still.matches ? 0 : g.n;
  rc(0, 0, W, H, '#2b2140');
  for (let y = 0; y < 8; y++) for (let x = -1; x < 7; x++) rc(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14, '#33284b');
  rc(KX - 4, KY - 4, KS * KV + 8, KR * KV + 8, '#1c101f');
  rc(KX - 3, KY - 3, KS * KV + 6, KR * KV + 6, '#8a5a34');
  rc(KX - 1, KY - 1, KS * KV + 2, KR * KV + 2, '#160f1f');
  for (let y = 0; y < KR; y++)
    for (let x = 0; x < KS; x++) {
      const c = g.pole[y][x];
      if (c) kostka(KX + x * KV, KY + y * KV, KBARVY[c - 1]);
      else if ((x + y) % 2) rc(KX + x * KV, KY + y * KV, KV, KV, '#1d1529');
    }
  if (g.maz) {
    if (still.matches || g.maz.t % 8 > 3) for (const y of g.maz.rady) rc(KX, KY + y * KV, KS * KV, KV, '#fff6df');
  } else if (g.kus) {
    const k = g.kus,
      D = dno(g),
      kresli = (Y, f) =>
        k.m.forEach((l, j) =>
          l.forEach((on, i) => {
            if (on && Y + j >= 0) f(KX + (k.x + i) * KV, KY + (Y + j) * KV);
          }),
        );
    /* obrys ukazuje, kam kus dopadne */
    const b = KBARVY[k.t];
    if (D > k.y)
      kresli(D, (x, y) => {
        rc(x, y, KV - 1, KV - 1, tone(b, 0.75));
        rc(x + 1, y + 1, KV - 3, KV - 3, '#160f1f');
      });
    kresli(k.y, (x, y) => kostka(x, y, b));
  }
  /* vlevo fandí postavička, vpravo je další kus */
  const a = mini(S.kind),
    hop = g.radost && !still.matches ? Math.round(Math.abs(Math.sin(g.radost / 6)) * 12) : 0;
  rc(12, 116, 34, 3, '#1c101f');
  G.drawImage(a, Math.round(29 - a.width / 2), 117 - a.height - hop);
  G.font = 'bold 10px "Trebuchet MS",sans-serif';
  G.textAlign = 'center';
  G.fillStyle = '#f3e3bf';
  G.fillText(g.kolo + '. kolo', 29, 18);
  G.fillText('Řady: ' + g.rad, 29, 34);
  G.fillText('Další', 163, 18);
  rc(143, 24, 40, 30, '#1c101f');
  rc(144, 25, 38, 28, '#160f1f');
  {
    const m = tvar(g.dalsi),
      B = [];
    m.forEach((l, j) => l.forEach((on, i) => on && B.push([i, j])));
    const X = B.map(q => q[0]),
      Y = B.map(q => q[1]),
      x0 = Math.min(...X),
      y0 = Math.min(...Y),
      w = Math.max(...X) - x0 + 1,
      h = Math.max(...Y) - y0 + 1;
    for (const [i, j] of B) kostka(163 + (i - x0 - w / 2) * KV, 39 + (j - y0 - h / 2) * KV, KBARVY[g.dalsi]);
  }
  if (g.phase === 'ready') {
    rc(34, 54, 124, 20, '#1c101f');
    rc(35, 55, 122, 18, '#f2b63d');
    G.font = 'bold 12px "Trebuchet MS",sans-serif';
    G.fillStyle = '#2a1a2c';
    G.fillText('Klepni a skládej!', W / 2, 68);
  }
  G.textAlign = 'left';
}
const KKL = {
  ArrowLeft: 'vlevo',
  KeyA: 'vlevo',
  ArrowRight: 'vpravo',
  KeyD: 'vpravo',
  ArrowUp: 'otoc',
  KeyW: 'otoc',
  ArrowDown: 'dolu',
  KeyS: 'dolu',
  Space: 'shod',
};
function kPovel(g, a) {
  if (g.phase === 'ready') {
    zacni(g);
    if (a === 'shod' || a === 'otoc') return;
  } // první stisk jen spustí hru
  if (a === 'vlevo' || a === 'vpravo') {
    g.smer = a === 'vlevo' ? -1 : 1;
    g.drzeno = 0;
    kPosun(g, g.smer);
  }
  if (a === 'otoc') kOtoc(g);
  if (a === 'dolu') g.dolu = true;
  if (a === 'shod') kShod(g);
}
const kPust = (g, a) => {
  if (a === 'dolu') g.dolu = false;
  if ((a === 'vlevo' && g.smer < 0) || (a === 'vpravo' && g.smer > 0)) g.smer = 0;
};
MINIHRY.kostky = {
  n: 'Kostky',
  popis: 'skládej plné řady bez mezer',
  ikona: 'konzole',
  rekord: 'best5',
  body: 'Body',
  prohra: 'Konec hry',
  objevena: s => s.konzole > 0,
  pak: KONZOLE_PAK,
  nova: () => newKostky(),
  krok: kStep,
  kresli: drawKostky,
  efekt(g) {
    for (const [e, y, b, n] of g.ev) {
      if (e === 'rada') {
        snd(n > 1 ? 'win' : 'ok');
        for (let i = 0; i < KS; i += 2) burst(KX + i * KV + 4, KY + y * KV + 3, KBARVY, 3);
        num(W / 2, clamp(KY + y * KV - 2, 24, 110), n > 1 ? `${n} řady! +${b}` : '+' + b, '#ffd84d');
      }
      if (e === 'polozeno') snd('click');
      if (e === 'kolo') num(29, 60, 'Rychleji!', '#9be08a');
    }
    g.ev = [];
  },
  navod:
    'Zaplň celou řadu a zmizí. Čím víc řad najednou, tím víc bodů. Prstem po obrázku: tažením posouváš, klepnutím otáčíš, švihnutím dolů kostku shodíš. Na počítači šipky a mezerník.',
  panel: () =>
    `<div class="btns hold pad">${[
      ['vlevo', '◀\uFE0E', 'Doleva'],
      ['vpravo', '▶\uFE0E', 'Doprava'],
      ['otoc', 'Otočit', 'Otočit'],
      ['dolu', 'Dolů', 'Rychleji dolů'],
    ]
      .map(([a, t, l]) => `<button type="button" class="b go" data-kostky="${a}" aria-label="${l}" tabindex="-1">${t}</button>`)
      .join('')}</div>`,
  stisk(g, e) {
    const b = e.target.closest('[data-kostky]');
    if (b) {
      e.preventDefault();
      g.tah = { id: e.pointerId, a: b.dataset.kostky };
      return kPovel(g, b.dataset.kostky);
    }
    if (e.target !== cv) return;
    e.preventDefault();
    const novy = g.phase === 'ready';
    if (novy) zacni(g);
    g.tah = { id: e.pointerId, x: e.clientX, y: e.clientY, hnul: novy };
  },
  pohyb(g, e) {
    const t = g.tah;
    if (!t || t.a || t.id !== e.pointerId || t.hotovo) return;
    const krok = Math.max(14, (cv.getBoundingClientRect().width / W) * KV),
      a = e.clientX - t.x,
      b = e.clientY - t.y;
    if (b > 45 && b > Math.abs(a) * 2) {
      t.hnul = t.hotovo = true;
      return kShod(g);
    }
    for (let i = Math.trunc(a / krok); i; i -= Math.sign(i)) {
      kPosun(g, Math.sign(i));
      t.x += Math.sign(i) * krok;
      t.y = e.clientY;
      t.hnul = true;
    }
  },
  klavesa(g, e) {
    const a = KKL[e.code] || KKL[e.key];
    if (!a || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) kPovel(g, a);
  },
  klavesaKonec(g, e) {
    kPust(g, KKL[e.code] || KKL[e.key]);
  },
  pusteni(g, e) {
    const t = g.tah;
    if (e.type === 'blur') {
      g.smer = 0;
      g.dolu = false;
      g.tah = null;
      return;
    }
    if (!t || t.id !== e.pointerId) return;
    g.tah = null;
    if (t.a) kPust(g, t.a);
    else if (!t.hnul && e.type === 'pointerup' && g.phase === 'run') kOtoc(g);
  },
};
