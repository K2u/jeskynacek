'use strict';
/* ===== Minihra Pravěk: přežij co nejdéle =====
   Jedna z her na konzoli. Konzole leží v pokladu bosse, od 2. patra ji občas mají i běžné příšery, vystačí na jednu hru a pak zmizí.
   Po chvíli vždy přijde velký dinosaurus; kdo ho porazí, postoupí do dalšího kola (jiná denní doba, od 2. kola padají kameny ze sopky).
   Svět je dvakrát širší než obrazovka, y je vždy výška nohou. */
const SVET = 384,
  ZEM = 114,
  SILA = 5;
const PLOS = [
  [26, 86, 52],
  [98, 61, 48],
  [164, 86, 56],
  [238, 61, 48],
  [306, 86, 52],
]; // x, y, šířka
/* hp = kolik ran vydrží, v = rychlost, b = body, od = od které vteřiny chodí */
const PRAMON = {
  sliz: { hp: 1, v: 0.32, b: 5, od: 0 },
  krysa: { hp: 1, v: 0.62, b: 5, od: 0 },
  netopyr: { hp: 1, v: 0.55, b: 8, od: 12 },
  pavouk: { hp: 2, v: 0.5, b: 10, od: 28 },
  kostra: { hp: 2, v: 0.6, b: 12, od: 45 },
  skret: { hp: 3, v: 0.5, b: 15, od: 70 },
  dino: { hp: 5, v: 0.4, b: 50, od: Infinity, sirka: 21, vyska: 38 },
}; // chodí jen jednou za kolo
const DINO = 22 * 60,
  OBRI = 600,
  HVEZDA = 420; // za jak dlouho přijde dinosaurus, jak dlouho vydrží obří palcát a hvězda
const newPravek = () => ({
  type: 'pravek',
  phase: 'ready',
  score: 0,
  n: 0,
  x: SVET / 2,
  y: ZEM,
  vx: 0,
  vy: 0,
  dir: 1,
  land: 0,
  chci: 0,
  uder: 0,
  cekej: 0,
  rana: 0,
  zivot: SILA,
  spawn: 80,
  nahore: 0,
  kolo: 1,
  dinoZa: DINO,
  combo: 0,
  comboT: 0,
  obri: 0,
  hvezda: 0,
  stop: 0,
  ovoceZa: 120,
  vejceZa: 360,
  sopkaZa: 500,
  kameny: [],
  leti: [],
  mon: [],
  jidlo: [],
  ruce: {},
  kl: {},
  ev: [],
});
const drzi = (g, a) => !!g.kl[a] || Object.values(g.ruce).includes(a);
const skok = g => {
    g.chci = 7;
  },
  uder = g => {
    if (!g.uder && !g.cekej) {
      g.uder = 16;
      g.cekej = 22;
      g.ev.push(['svih']);
    }
  };
/* pád s dopadem na zem nebo shora na plošinku */
function padej(o, g = 0.23) {
  const y = o.y;
  o.vy = Math.min(4, o.vy + g);
  o.y += o.vy;
  o.stoji = false;
  if (o.vy >= 0) {
    const p = PLOS.find(([x, py, w]) => o.x > x - 3 && o.x < x + w + 3 && y <= py + 0.01 && o.y >= py);
    if (p || o.y >= ZEM) {
      o.y = p ? p[1] : ZEM;
      o.vy = 0;
      o.stoji = true;
    }
  }
}
function prisera(g, r, jen) {
  const s = g.n / 60,
    k =
      jen ||
      pick(
        Object.keys(PRAMON).filter(k => PRAMON[k].od <= s),
        r,
      ),
    M = PRAMON[k];
  let st = r() < 0.5 ? -1 : 1;
  if (g.x + st * 120 < -12 || g.x + st * 120 > SVET + 12) st = -st;
  g.mon.push({
    k,
    x: g.x + st * (115 + r() * 25),
    y: k === 'netopyr' ? 40 + r() * 45 : ZEM,
    vy: 0,
    dir: -st,
    hp: M.hp,
    v: M.v * (0.85 + r() * 0.3) * (1 + Math.min(0.7, s / 150)),
    t: r() * 99,
    odraz: 0,
    zasah: 0,
  });
}
const poloz = (g, k, x, y, t) => g.jidlo.push({ k, x: clamp(x, 8, SVET - 8), y, vy: -1.5, t });
/* příšera odletí pryč; za rychlou sérii se body násobí až pěti */
function skol(g, m, r) {
  g.combo++;
  g.comboT = 170;
  const x = Math.min(5, g.combo),
    b = PRAMON[m.k].b * x;
  g.score += b;
  g.ev.push(['skolen', m.x, m.y, b, x]);
  g.stop = 3;
  g.leti.push({ k: m.k, x: m.x, y: m.y, vx: (Math.sign(m.x - g.x) || g.dir) * (1.6 + r()), vy: -3.4, t: 0 });
  if (m.k === 'dino') {
    poloz(g, 'maso', m.x - 14, m.y - 10, 600);
    poloz(g, 'vejce', m.x + 14, m.y - 10, 900);
    g.kolo++;
    g.dinoZa = DINO;
    g.ev.push(['kolo']);
  } else if (r() < (g.zivot < SILA ? Math.max(0.12, 0.46 - g.kolo * 0.06) : 0.08)) poloz(g, 'maso', m.x, m.y, 480);
}
/* zásah příšery palcátem, skokem, hvězdou nebo kamenem */
function zasahni(g, m, sila, smer, r) {
  m.hp -= sila;
  m.zasah = 14;
  m.odraz = smer * (m.k === 'dino' ? 0.7 : 2.6);
  if (m.hp <= 0) skol(g, m, r);
  else g.ev.push(['zasah', m.x, m.y - (m.k === 'dino' ? 14 : 0)]);
}
function zran(g, smer) {
  if (g.rana || g.hvezda) return;
  g.zivot--;
  g.rana = Math.max(70, 170 - g.kolo * 20);
  g.combo = 0;
  g.vx = smer * 2.4;
  g.vy = -1.8;
  g.ev.push(['au']);
}
/* dinosaurus: jde za hráčem, pak se zastaví a zadupe (varování), vyrazí a chvíli odpočívá */
function krokDina(g, m) {
  if (m.dech > 0) {
    m.dech--;
    return;
  }
  if (m.utok > 0) {
    m.utok--;
    if (m.utok < 32) {
      m.x += m.dir * 2.5;
      if (m.x < 14 || m.x > SVET - 14) m.utok = 0;
    }
    if (!m.utok) m.dech = 75;
    return;
  }
  if (Math.abs(g.x - m.x) > 12) m.dir = Math.sign(g.x - m.x);
  if (--m.cas <= 0 && Math.abs(g.x - m.x) < 120) {
    m.utok = 82;
    m.cas = 130;
    g.ev.push(['rev']);
    return;
  }
  m.x += m.dir * m.v;
}
const VEJCE = ['obri', 'hvezda', 'maso'];
function seber(g, j, r) {
  const co = j.k === 'vejce' ? pick(VEJCE, r) : j.k;
  if (co === 'ovoce') g.score += 2;
  else if (co === 'maso') {
    g.score += 3;
    g.zivot = Math.min(SILA, g.zivot + 1);
  } else g[co] = co === 'obri' ? OBRI : HVEZDA;
  g.ev.push([j.k === 'vejce' ? 'vejce' : 'mnam', j.x, j.y, co]);
}
/* vrací '' | 'bod' (něco se stalo, viz g.ev) | 'konec' */
function pStep(g, r) {
  if (g.phase !== 'run') return '';
  if (g.stop > 0) {
    g.stop--;
    return '';
  } // krátké zastavení po ráně, aby byla cítit
  g.n++;
  const s = g.n / 60;
  const sm = (drzi(g, 'vpravo') ? 1 : 0) - (drzi(g, 'vlevo') ? 1 : 0);
  if (sm && !g.uder) g.dir = sm;
  g.vx += clamp(sm * (g.hvezda ? 1.7 : 1.3) - g.vx, -0.16, 0.16);
  g.x = clamp(g.x + g.vx, 8, SVET - 8);
  g.land = g.stoji ? 6 : Math.max(0, g.land - 1);
  if (g.chci > 0) {
    g.chci--;
    if (g.land) {
      g.vy = -4.2;
      g.land = 0;
      g.chci = 0;
      g.stoji = false;
      g.ev.push(['skok']);
    }
  }
  padej(g);
  if (g.y < 30) {
    g.y = 30;
    g.vy = Math.max(0, g.vy);
  }
  if (g.uder) g.uder--;
  else if (g.cekej) g.cekej--;
  for (const k of ['rana', 'obri', 'hvezda']) if (g[k]) g[k]--;
  if (g.comboT && !--g.comboT) g.combo = 0;
  /* kdo dlouho stojí na plošince, na toho přiletí netopýři */
  g.nahore = g.y < ZEM - 20 ? g.nahore + 1 : Math.max(0, g.nahore - 3);
  const dino = g.mon.some(m => m.k === 'dino');
  if (!dino && --g.dinoZa <= 0) {
    const st = g.x < SVET / 2 ? 1 : -1;
    g.mon.push({
      k: 'dino',
      x: clamp(g.x + st * 150, -24, SVET + 24),
      y: ZEM,
      vy: 0,
      dir: -st,
      hp: PRAMON.dino.hp + g.kolo * 2,
      max: PRAMON.dino.hp + g.kolo * 2,
      v: PRAMON.dino.v + g.kolo * 0.05,
      t: 0,
      odraz: 0,
      zasah: 0,
      cas: 110,
      utok: 0,
      dech: 0,
    });
    g.ev.push(['dino']);
  }
  if (--g.spawn <= 0) {
    const vys = g.nahore > 300;
    if (g.mon.length < (vys ? 10 : dino ? 3 : Math.min(9, 1 + g.kolo + Math.floor(s / 22))))
      prisera(g, r, vys && r() < 0.7 ? 'netopyr' : '');
    g.spawn = Math.max(42, 185 - s) * (0.7 + r() * 0.6);
  }
  /* ovoce láká na plošinky, vejce skrývá překvapení */
  if (--g.ovoceZa <= 0) {
    g.ovoceZa = 200 + r() * 160;
    if (g.jidlo.filter(j => j.k === 'ovoce').length < 4) {
      const p = pick(PLOS, r);
      poloz(g, 'ovoce', p[0] + 6 + r() * (p[2] - 12), p[1] - 4, 700);
    }
  }
  if (--g.vejceZa <= 0) {
    g.vejceZa = 1000 + r() * 400;
    const p = pick(PLOS, r);
    poloz(g, 'vejce', p[0] + p[2] / 2, p[1] - 4, 900);
  }
  if (g.kolo > 1 && --g.sopkaZa <= 0) {
    g.sopkaZa = Math.max(300, 720 - g.kolo * 70) * (0.8 + r() * 0.4);
    g.ev.push(['sopka']);
    for (let i = 0; i < 3; i++)
      g.kameny.push({ x: clamp(g.x + (i - 1) * 46 + (r() - 0.5) * 24, 8, SVET - 8), y: -12 - i * 26, ceka: 55 });
  }
  for (const k of g.kameny) {
    if (k.ceka) {
      k.ceka--;
      continue;
    }
    k.y += 2.6;
    if (Math.abs(k.x - g.x) < 11 && k.y > g.y - 24 && k.y < g.y + 4 && !g.rana && !g.hvezda) {
      zran(g, Math.sign(g.x - k.x) || 1);
      k.y = 999;
    }
    for (const m of g.mon)
      if (m.hp > 0 && !m.zasah && Math.abs(k.x - m.x) < 13 && k.y > m.y - 22 && k.y < m.y + 4)
        zasahni(g, m, 1, Math.sign(m.x - k.x) || 1, r);
  }
  g.kameny = g.kameny.filter(k => {
    if (k.y < ZEM) return true;
    if (k.y < 900) g.ev.push(['dopad', k.x, ZEM]);
    return false;
  });
  for (const m of g.mon) {
    m.t++;
    const M = PRAMON[m.k],
      velka = m.k === 'dino';
    if (m.hp <= 0) continue;
    if (m.zasah) m.zasah--;
    if (m.k === 'netopyr') {
      if (Math.abs(g.x - m.x) > 30) m.dir = Math.sign(g.x - m.x);
      m.x += m.dir * m.v + m.odraz;
      m.y += clamp(g.y - 6 - m.y, -0.28, 0.28) + Math.sin(m.t / 11) * 0.6;
    } else if (velka) {
      krokDina(g, m);
      m.x += m.odraz;
      padej(m);
    } else {
      if (Math.abs(g.x - m.x) > 26 && m.t % 20 < 1) m.dir = Math.sign(g.x - m.x);
      if (m.stoji && Math.abs(g.x - m.x) < 80 && r() < (m.k === 'pavouk' ? 0.02 : g.y < m.y - 12 ? 0.014 : 0)) {
        m.vy = -4.2;
        m.stoji = false;
      }
      m.x += m.dir * m.v + m.odraz;
      padej(m);
    }
    m.odraz *= 0.86;
    m.x = clamp(m.x, -30, SVET + 30);
    /* úder palcátem platí jen uprostřed švihu a každého zasáhne jednou */
    const dx = (m.x - g.x) * g.dir,
      dy = m.y - g.y,
      sir = M.sirka || 14,
      vys = M.vyska || 20;
    if (
      g.uder > 4 &&
      g.uder < 13 &&
      !m.zasah &&
      dx > -6 &&
      dx < (g.obri ? 44 : 30) + (velka ? 9 : 0) &&
      dy > -34 &&
      dy < 16 + (velka ? 20 : 0)
    ) {
      zasahni(g, m, g.obri ? 2 : 1, g.dir, r);
      continue;
    }
    if (m.zasah || Math.abs(m.x - g.x) >= sir || dy <= -20 || dy >= vys + 6) continue;
    if (g.hvezda) zasahni(g, m, 1, Math.sign(m.x - g.x) || g.dir, r);
    /* dopad shora na hlavu: příšera dostane ránu a postavička se odrazí */ else if (g.vy > 0.4 && !g.stoji && dy > vys * 0.4) {
      g.vy = -3.6;
      zasahni(g, m, 1, 0, r);
      g.ev.push(['hop']);
    } else if (dy < vys) zran(g, Math.sign(g.x - m.x) || 1);
  }
  g.mon = g.mon.filter(m => m.hp > 0);
  for (const l of g.leti) {
    l.t++;
    l.x += l.vx;
    l.vy += 0.2;
    l.y += l.vy;
  }
  g.leti = g.leti.filter(l => l.t < 70);
  for (const j of g.jidlo) {
    j.t--;
    padej(j);
    if (j.t > 0 && Math.abs(j.x - g.x) < 13 && Math.abs(j.y - g.y) < 20) {
      j.t = 0;
      seber(g, j, r);
    }
  }
  g.jidlo = g.jidlo.filter(j => j.t > 0);
  if (g.n % 60 === 0) {
    g.score++;
    g.ev.push(['cas']);
  }
  if (g.zivot <= 0) {
    g.phase = 'over';
    return 'konec';
  }
  return g.ev.length ? 'bod' : '';
}
const kamera = g => Math.round(clamp(g.x - W / 2, 0, SVET - W));
/* dinosaurus kouká doleva jako ostatní příšery */
const dinoArt = () =>
  cache.dino ||
  (cache.dino = new Art(1)
    .poly('#5a9048', 30, 26, 47, 20, 46, 28, 34, 42)
    .poly('#e8772e', 22, 10, 27, 4, 28, 13, 33, 9, 33, 18, 38, 16, 36, 26, 24, 22)
    .blob(29, 31, 11, 11, '#6aa84f')
    .poly('#6aa84f', 14, 14, 27, 10, 36, 28, 22, 30)
    .blob(24, 34, 6, 7, '#d3e2a0')
    .blob(14, 13, 11, 8, '#6aa84f')
    .blob(8, 15, 7, 5, '#7cba5e')
    .box(3, 18, 15, 2, '#3a1420')
    .box(4, 18, 1, 2, '#fff')
    .box(7, 18, 1, 2, '#fff')
    .box(10, 18, 1, 2, '#fff')
    .box(13, 18, 1, 2, '#fff')
    .box(3, 12, 1, 1, '#2f5426')
    .box(5, 12, 1, 1, '#2f5426')
    .blob(15, 9, 3, 3, '#fff')
    .box(13, 9, 2, 2, '#1c101f')
    .box(12, 6, 6, 1, '#3f6e30')
    .box(14, 28, 6, 2, '#5a9048')
    .box(14, 30, 1, 2, '#fff')
    .box(21, 40, 6, 6, '#5a9048')
    .box(31, 40, 6, 6, '#5a9048')
    .box(18, 45, 9, 2, '#4a7a3a')
    .box(28, 45, 9, 2, '#4a7a3a')
    .done());
const miniFoe = k =>
  cache['n' + k] ||
  (cache['n' + k] = (() => {
    const a = new Art(k === 'skret' ? 0.68 : 0.56);
    MON[k].kresli(a);
    return a.done();
  })());
const masoArt = () =>
  cache.maso ||
  (cache.maso = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 10;
    const q = c.getContext('2d');
    ICO.maso.split('|').forEach((l, y) =>
      [...l].forEach((ch, x) => {
        if (PAL[ch]) {
          q.fillStyle = PAL[ch];
          q.fillRect(x, y, 1, 1);
        }
      }),
    );
    return c;
  })());
/* obloha v jednotlivých kolech: západ, noc, výbuch sopky, den */
const NEBE = [
  ['#f0b46a', '#e8935a', '#eca262', '#fbe6a2'],
  ['#3d3a6e', '#2a2750', '#332f60', '#f3e3bf', 1],
  ['#c8644c', '#8f3a3a', '#ac4e42', '#f7dc5a'],
  ['#9ad4e0', '#7fc0d4', '#8ccad8', '#fff2b8'],
];
const drobne = k =>
  cache['d' + k] ||
  (cache['d' + k] = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 12;
    const q = c.getContext('2d'),
      B = (x, y, w, h, b) => {
        q.fillStyle = b;
        q.fillRect(x, y, w, h);
      };
    if (k === 'ovoce') {
      B(2, 4, 8, 7, '#1c101f');
      B(3, 3, 6, 9, '#1c101f');
      B(3, 4, 6, 7, '#e0406a');
      B(4, 5, 2, 2, '#ffb3c4');
      B(5, 1, 2, 3, '#6e4527');
      B(7, 1, 3, 2, '#6ea34d');
    } else {
      B(3, 0, 6, 12, '#1c101f');
      B(1, 3, 10, 8, '#1c101f');
      B(4, 1, 4, 10, '#f3e3bf');
      B(2, 4, 8, 6, '#f3e3bf');
      B(3, 4, 2, 2, '#c0477a');
      B(7, 3, 2, 2, '#24a08f');
      B(6, 7, 2, 2, '#c0477a');
      B(3, 8, 2, 2, '#24a08f');
    }
    return c;
  })());
function drawPravek() {
  const g = game,
    K = kamera(g),
    T = g.n;
  const N = NEBE[(g.kolo - 1) % NEBE.length],
    noc = N[4];
  const obr = (a, x, y, zrc) => {
    const X = Math.round(x - K - a.width / 2),
      Y = Math.round(y - a.height + 1);
    if (!zrc) return G.drawImage(a, X, Y);
    G.save();
    G.translate(X + a.width, Y);
    G.scale(-1, 1);
    G.drawImage(a, 0, 0);
    G.restore();
  };
  rc(0, 0, W, H, N[0]);
  rc(0, 0, W, 34, N[1]);
  rc(0, 34, W, 8, N[2]);
  rc(128, 16, 22, 22, N[3]);
  rc(132, 13, 14, 28, N[3]);
  rc(125, 20, 28, 14, N[3]);
  if (noc) for (let i = 0; i < 16; i++) rc(hash(i) * W, hash(i + 40) * 50, 1, 1, '#fff');
  /* sopka a kopce se posouvají pomaleji než popředí */
  {
    const X = 70 - K * 0.25;
    for (let j = 0; j < 12; j++) rc(X - 10 - j * 4, 40 + j * 6, 20 + j * 8, 6, '#a8564a');
    rc(X - 10, 40, 20, 3, '#e8572e');
    rc(X - 3, 43, 4, 14, '#e8572e');
    rc(X + 3, 43, 2, 7, '#e8572e');
    for (let i = 0; i < 3; i++) rc(X - 5 + i * 4, 32 - i * 7 - ((T >> 4) % 3), 9 + i * 3, 5, '#8f6a6a');
  }
  for (let i = 0; i < 9; i++) {
    const X = i * 52 - K * 0.5 - 20;
    for (let j = 0; j < 6; j++) rc(X + j * 4, ZEM - 8 - j * 5 - (i % 3) * 7, 56 - j * 8, 8 + (i % 3) * 7, '#8a8a4a');
  }
  for (let i = 0; i < 8; i++) {
    const X = i * 54 + 14 - K;
    if (X < -20 || X > W + 20) continue;
    rc(X, ZEM - 26, 4, 26, '#6e4527');
    rc(X - 9, ZEM - 30, 22, 4, '#4d7a3c');
    rc(X - 13, ZEM - 27, 7, 4, '#4d7a3c');
    rc(X + 10, ZEM - 27, 7, 4, '#4d7a3c');
    rc(X - 4, ZEM - 34, 12, 4, '#6ea34d');
  }
  rc(0, ZEM, W, H - ZEM, '#8a5a34');
  rc(0, ZEM, W, 3, '#6ea34d');
  for (let i = 0; i < 26; i++) {
    const X = i * 16 - K;
    rc(X + (i % 3) * 4, ZEM + 6 + (i % 2) * 4, 5, 2, '#6e4527');
  }
  for (const [x, y, w] of PLOS) {
    const X = x - K;
    rc(X - 1, y - 1, w + 2, 10, '#1c101f');
    rc(X, y, w, 8, '#9a8f86');
    rc(X, y, w, 2, '#cbbfae');
    rc(X, y + 6, w, 2, '#6d625c');
    for (let i = 9; i < w; i += 13) rc(X + i, y + 2, 1, 5, '#6d625c');
  }
  for (const j of g.jidlo)
    if (j.t > 90 || j.t % 10 < 6)
      G.drawImage(
        j.k === 'maso' ? masoArt() : drobne(j.k),
        Math.round(j.x - K - 5),
        Math.round(j.y - (j.k === 'maso' ? 10 : 12) - (j.k === 'vejce' && T % 60 < 12 ? (T >> 1) % 2 : (T >> 4) % 2)),
      );
  for (const k of g.kameny) {
    if ((T >> 2) % 2 || still.matches) rc(k.x - K - 7, ZEM + 1, 14, 2, '#e8572e');
    if (!k.ceka) {
      rc(k.x - K - 5, k.y - 9, 10, 8, '#1c101f');
      rc(k.x - K - 4, k.y - 10, 8, 10, '#1c101f');
      rc(k.x - K - 4, k.y - 9, 8, 8, '#8f5a4a');
      rc(k.x - K - 3, k.y - 8, 3, 3, '#f7a05a');
      rc(k.x - K - 2, k.y - 15, 4, 4, '#e8572e');
    }
  }
  for (const m of g.mon) {
    if (m.zasah % 6 > 2) G.globalAlpha = 0.45;
    const D = m.k === 'dino',
      dupe = D && m.utok >= 32;
    obr(
      D ? dinoArt() : miniFoe(m.k),
      m.x + (dupe && !still.matches ? ((T >> 1) % 2) * 2 - 1 : 0),
      m.y + (m.k === 'netopyr' || still.matches || (D && m.dech) ? 0 : -(Math.floor(m.t / 8) % 2)),
      m.dir > 0,
    );
    G.globalAlpha = 1;
    if (dupe) {
      const X = m.x - K - 1,
        Y = m.y - 66 + ((T >> 3) % 2);
      rc(X - 3, Y - 2, 9, 18, '#1c101f');
      rc(X, Y, 3, 9, '#ffd84d');
      rc(X, Y + 11, 3, 3, '#ffd84d');
    }
  }
  for (const l of g.leti) {
    const a = l.k === 'dino' ? dinoArt() : miniFoe(l.k);
    G.save();
    G.translate(Math.round(l.x - K), Math.round(l.y - a.height / 2));
    G.imageSmoothingEnabled = false;
    G.rotate(((Math.floor(l.t / 5) * Math.PI) / 4) * Math.sign(l.vx));
    G.drawImage(a, -a.width / 2, -a.height / 2);
    G.restore();
  }
  /* postavička a palcát: ruka je střed, násada míří podle úhlu */
  if (g.hvezda && (g.hvezda > 90 || T % 10 < 6))
    for (let i = 0; i < 6; i++) {
      const a = T / 9 + (i * Math.PI) / 3;
      rc(g.x - K + Math.cos(a) * 17 - 1, g.y - 13 + Math.sin(a) * 16 - 1, 3, 3, i % 2 ? '#ffd84d' : '#fff');
    }
  if (!(g.rana % 10 > 5 && g.phase === 'run')) {
    const V = g.obri && (g.obri > 90 || T % 10 < 6) ? 1.7 : 1,
      u = g.uder ? (16 - g.uder) / 16 : -1,
      uhel = u < 0 ? -1.9 : -2.3 + Math.min(1, u * 1.6) * 3,
      hx = g.x - K + g.dir * 9,
      hy = g.y - 11,
      krok = g.stoji && Math.abs(g.vx) > 0.3 ? Math.floor(T / 6) % 2 : 0;
    const pal = () => {
      for (let i = 0; i < 7; i++)
        rc(hx + Math.cos(uhel) * i * 2 * g.dir - 1, hy + Math.sin(uhel) * i * 2 - 1, 3, 3, i % 2 ? '#8a5a34' : '#6e4527');
      const L = V > 1 ? 22 : 16,
        X = hx + Math.cos(uhel) * L * g.dir,
        Y = hy + Math.sin(uhel) * L,
        q = (a, b, w, h, c) => rc(X + a * V, Y + b * V, w * V, h * V, c);
      q(-5, -4, 10, 8, '#1c101f');
      q(-4, -5, 8, 10, '#1c101f');
      q(-4, -4, 8, 8, V > 1 ? '#f2b63d' : '#9fb0b8');
      q(-3, -3, 3, 3, '#fff');
      for (const [a, b] of [
        [-6, -1],
        [5, -1],
        [-1, -6],
        [-1, 5],
      ])
        q(a, b, 2, 2, '#e9dfc6');
    };
    if (u < 0) pal();
    obr(mini(S.kind), g.x, g.y - krok, g.dir < 0);
    if (u >= 0) pal();
  }
  for (let i = 0; i < SILA; i++) {
    rc(5 + i * 11, 5, 10, 6, '#1c101f');
    rc(6 + i * 11, 6, 8, 4, i < g.zivot ? (g.zivot < 2 ? '#e0523a' : '#8cc063') : '#5e3f5b');
  }
  const text = (t, x, y, c, zar) => {
    G.textAlign = zar;
    G.fillStyle = '#1c101f';
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      G.fillText(t, x + a, y + b);
    G.fillStyle = c;
    G.fillText(t, x, y);
    G.textAlign = 'left';
  };
  G.font = 'bold 10px "Trebuchet MS",sans-serif';
  text(g.kolo + '. kolo', W - 5, 12, '#fff6df', 'right');
  if (g.combo > 1) {
    G.font = 'bold 13px "Trebuchet MS",sans-serif';
    text('×' + Math.min(5, g.combo), 7, 28, '#ffd84d', 'left');
  }
  {
    const d = g.mon.find(m => m.k === 'dino');
    if (d) {
      rc(68, 5, 60, 6, '#1c101f');
      rc(69, 6, 58, 4, '#5e3f5b');
      rc(69, 6, (58 * d.hp) / d.max, 4, '#c93c22');
    }
  }
  if (g.phase === 'ready') {
    G.font = 'bold 13px "Trebuchet MS",sans-serif';
    G.textAlign = 'center';
    G.fillStyle = '#2a1a2c';
    G.fillText('Klepni a braň se!', W / 2, 28);
    G.textAlign = 'left';
  }
}
const PKL = {
  ArrowLeft: 'vlevo',
  a: 'vlevo',
  A: 'vlevo',
  ArrowRight: 'vpravo',
  d: 'vpravo',
  D: 'vpravo',
  ArrowUp: 'skok',
  w: 'skok',
  W: 'skok',
  ' ': 'uder',
  x: 'uder',
  X: 'uder',
  e: 'uder',
  E: 'uder',
};
const povel = (g, a) => {
  zacni(g);
  if (a === 'skok') skok(g);
  if (a === 'uder') uder(g);
};
MINIHRY.pravek = {
  n: 'Pravěk',
  popis: 'braň se palcátem a přežij co nejdéle',
  ikona: 'kapesni',
  rekord: 'best3',
  body: 'Body',
  prohra: 'Konec hry',
  objevena: s => s.konzole > 0,
  pak: KONZOLE_PAK,
  nova: newPravek,
  krok: pStep,
  kresli: drawPravek,
  efekt(g) {
    const K = kamera(g);
    for (const [e, x, y, b, n] of g.ev) {
      if (e === 'skolen') {
        snd('hit');
        burst(x - K, y - 12, ['#fff', '#ffd84d', '#e8772e'], 14);
        num(x - K, y - 18, '+' + b + (n > 1 ? ' ×' + n : ''), '#ffd84d');
      }
      if (e === 'zasah') {
        snd('hit');
        burst(x - K, y - 12, '#fff', 6);
      }
      if (e === 'au') {
        snd('hurt');
        shake = 10;
      }
      if (e === 'mnam') {
        snd('coin');
        num(x - K, y - 12, b === 'maso' ? 'mňam' : '+2', '#9be08a');
      }
      if (e === 'vejce') {
        snd('ok');
        burst(x - K, y - 6, ['#f3e3bf', '#c0477a', '#24a08f'], 16);
        num(clamp(x - K, 40, W - 40), y - 16, { obri: 'Obří palcát!', hvezda: 'Nezranitelnost!', maso: 'Maso!' }[b], '#ffd84d');
      }
      if (e === 'dino') {
        snd('no');
        num(W / 2, 50, 'Dinosaurus!', '#ff9a6a');
      }
      if (e === 'rev') {
        snd('hurt');
        shake = 8;
      }
      if (e === 'sopka') {
        snd('no');
        shake = 12;
        num(W / 2, 50, 'Pozor, padá kamení!', '#ff9a6a');
      }
      if (e === 'dopad') {
        burst(x - K, y - 2, ['#8f5a4a', '#e8572e'], 8);
      }
      if (e === 'kolo') {
        snd('win');
        num(W / 2, 62, 'Další kolo!', '#9be08a');
      }
    }
    g.ev = [];
  },
  navod:
    'Mlať příšery palcátem nebo jim skoč na hlavu. Rychlá série násobí body, maso vrací sílu a ve vejci je překvapení. Když dinosaurus zadupe, uteč mu! Na počítači šipky a mezerník.',
  panel: () =>
    `<div class="btns hold pad">${[
      ['vlevo', '◀\uFE0E', 'Doleva'],
      ['vpravo', '▶\uFE0E', 'Doprava'],
      ['skok', 'Skok', 'Skok'],
      ['uder', 'Úder', 'Úder'],
    ]
      .map(([a, t, l]) => `<button type="button" class="b go" data-povel="${a}" aria-label="${l}" tabindex="-1">${t}</button>`)
      .join('')}</div>`,
  stisk(g, e) {
    const b = e.target.closest('[data-povel]');
    if (e.target !== cv && !b) return;
    e.preventDefault();
    if (b) {
      g.ruce[e.pointerId] = b.dataset.povel;
      povel(g, b.dataset.povel);
    } else povel(g, g.phase === 'ready' ? '' : 'uder');
  },
  klavesa(g, e) {
    const a = PKL[e.key];
    if (!a || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    g.kl[a] = true;
    if (!e.repeat) povel(g, a);
  },
  klavesaKonec(g, e) {
    if (PKL[e.key]) g.kl[PKL[e.key]] = false;
  },
  pusteni(g, e) {
    if (e.type === 'blur') {
      g.ruce = {};
      g.kl = {};
    } else delete g.ruce[e.pointerId];
  },
};
