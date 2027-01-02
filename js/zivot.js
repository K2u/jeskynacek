'use strict';
/* ===== Život v domečku =====
   Obloha za okny podle skutečného času a postavička, která si sama něco dělá, když si dítě zrovna nehraje.
   Nic z toho nemění ukazatele ani nevydává zvuky. */

/* ----- obloha ----- */
let zkusDoba = null; // jiný čas pro zkušební režim a testy
const OBLOHA = {
  den: ['#8fd0dc', '#a9dce4', '#c6e8ea'],
  rano: ['#8fb4d8', '#f2b8a0', '#f7d28a'],
  vecer: ['#5a4a8a', '#e8775a', '#f7b04a'],
  noc: ['#1b2350', '#1f295a', '#27336a'],
};
/* d = datum a čas; p = kus cesty slunce nebo měsíce od východu k západu, 0 až 1 */
function obloha(d) {
  const h = d.getHours() + d.getMinutes() / 60,
    k = Math.cos(((d.getMonth() * 30.4 + d.getDate() + 10) / 365) * Math.PI * 2), // 1 v zimě, -1 v létě
    vychod = 6.4 + 1.5 * k,
    zapad = 18.6 - 2.6 * k,
    noc = h < vychod || h >= zapad,
    zima = d.getMonth() === 11 || d.getMonth() < 2;
  return {
    doba: Math.abs(h - vychod) < 0.7 ? 'rano' : Math.abs(h - zapad) < 0.7 ? 'vecer' : noc ? 'noc' : 'den',
    noc,
    p: noc ? ((h - zapad + 24) % 24) / (24 - zapad + vychod) : (h - vychod) / (zapad - vychod),
    zima,
    snezi: zima && hash(d.getDate() + d.getMonth() * 31) < 0.5,
  };
}
/* výhled z okna do obdélníku; rám a příčky si kreslí pokoj přes něj */
function vyhled(x, y, w, h) {
  const o = obloha(zkusDoba || new Date()),
    T = still.matches ? 0 : fr,
    b = OBLOHA[o.doba],
    sx = Math.round(x + 2 + clamp(o.p, 0, 1) * (w - 12)),
    sy = Math.round(y + 7 + (1 - Math.sin(clamp(o.p, 0, 1) * Math.PI) ** 0.4) * (h - 18));
  G.save();
  G.beginPath();
  G.rect(x, y, w, h);
  G.clip();
  b.forEach((c, i) => rc(x, y + Math.round((i * h) / 3), w, Math.ceil(h / 3) + 1, c));
  if (o.noc) {
    for (let i = 0; i < 9; i++)
      if ((T >> 5) % 9 !== i)
        rc(x + 2 + Math.floor(hash(i) * (w - 4)), y + 2 + Math.floor(hash(i + 20) * (h - 14)), 1, 1, '#fff');
    for (const q of [
      [2, 0, 4, 1],
      [1, 1, 3, 1],
      [0, 2, 3, 4],
      [1, 6, 3, 1],
      [2, 7, 4, 1],
    ])
      rc(sx + q[0], sy + q[1], q[2], q[3], '#f8eec0');
  } else {
    for (const [i, cy] of [
      [0, 9],
      [1, 15],
    ]) {
      const cx = x - 14 + ((T / (50 + i * 20) + 20 + i * 24) % (w + 14));
      rc(Math.round(cx), y + cy, 12, 4, o.doba === 'den' ? '#fff' : '#fbdcc8');
      rc(Math.round(cx) + 3, y + cy - 2, 6, 2, o.doba === 'den' ? '#fff' : '#fbdcc8');
    }
    rc(sx + 1, sy, 6, 8, '#ffd84d');
    rc(sx, sy + 1, 8, 6, '#ffd84d');
    rc(sx + 2, sy + 2, 3, 2, '#fff6c8');
  }
  const zem = o.zima ? (o.noc ? '#8f9cc4' : '#f4fafb') : o.noc ? '#27452f' : o.doba === 'den' ? '#6ea34d' : '#5a8244';
  rc(x, y + h - 9, w, 9, zem);
  rc(x + 5, y + h - 12, 14, 4, zem);
  if (o.snezi)
    for (let i = 0; i < 16; i++)
      rc(
        x + Math.floor((hash(i) * w + Math.sin(T / 40 + i) * 2 + w) % w),
        y + Math.floor((hash(i + 40) * h + T * (0.12 + hash(i + 7) * 0.1)) % h),
        1 + (i % 2),
        1 + (i % 2),
        '#fff',
      );
  G.restore();
}

/* ----- postavička v klidu ----- */
const KLID = 480, // po kolika snímcích bez klepnutí si začne něco dělat, asi 8 sekund
  PROSI = 600, // jak dlouho stojí u toho, co potřebuje, než se zase něčím zabaví
  STRED = 60;
/* kam se postaví, když něco potřebuje */
const MISTA = {
  srdce: ['koupelna', 36],
  jidlo: ['kuchyn', 74],
  kapka: ['koupelna', 68],
  radost: ['loznice', STRED],
  mesic: ['loznice', 90],
};
/* co ji může napadnout: x = kam dojde, n = jak dlouho to trvá */
const NAPADY = {
  loznice: [
    { co: 'okno', x: 20, n: 160 },
    { co: 'zivnuti', x: STRED, n: 150 },
    { co: 'motyl', x: STRED, n: 470 },
    { co: 'jinam', x: STRED, n: 0 },
  ],
  kuchyn: [
    { co: 'hrnec', x: 44, n: 90 },
    { co: 'okno', x: 64, n: 160 },
    { co: 'motyl', x: STRED, n: 470 },
    { co: 'jinam', x: STRED, n: 0 },
  ],
  koupelna: [
    { co: 'kachna', x: 72, n: 90 },
    { co: 'zivnuti', x: STRED, n: 150 },
    { co: 'jinam', x: STRED, n: 0 },
  ],
};
let klid = 0, // snímky od posledního klepnutí
  cin = null, // co zrovna dělá: {co, x, konec, n}
  postavaX = STRED,
  postavaKde = 'loznice';
/* co potřebuje i s ospalostí před spaním */
const chceDoma = () => potreba(S) || (LIMIT - S.played < 5 * MIN ? 'mesic' : '');
const motylX = n => -10 + n * 0.45 + Math.sin(n / 25) * 14;
const napadlo = q => (cin = { co: q.co, x: q.x, konec: q.n, n: 0 });
function vyrus() {
  klid = 0;
  cin = null;
}
for (const u of ['pointerdown', 'keydown']) addEventListener(u, vyrus, true);
/* jeden snímek; vrací {y: výška poskoku, nalada: jiný výraz nebo '', chce: ikona do bubliny nebo ''} */
function zijDoma() {
  const ven = { y: 0, nalada: '', chce: '' };
  if (postavaKde !== pokoj) {
    postavaKde = pokoj;
    postavaX = STRED;
  }
  if (!doma() || view !== 'home' || S.care || hlazeni || odchod || prichod || $('dlg').open) return ven;
  klid++;
  const chce = chceDoma(),
    [kde, misto] = MISTA[chce] || [pokoj, STRED];
  /* k potřebě dojde, až když si dítě nehraje; kdo už tam stojí, zůstane */
  let cil = kde === pokoj && (klid > KLID || postavaX === misto) ? misto : STRED;
  if (klid > KLID && chce && !cin && (klid < KLID + PROSI || still.matches)) {
    if (kde !== pokoj) {
      jdi(kde);
      return ven;
    }
  } else if (klid > KLID && !cin && !still.matches) {
    const q = NAPADY[pokoj].filter(q => !chce || q.co !== 'jinam');
    napadlo(q[Math.floor(Math.random() * q.length)]);
  }
  if (cin) cil = cin.co === 'motyl' ? clamp(motylX(cin.n) - 24, 14, 96) : cin.x;
  const d = cil - postavaX;
  if (still.matches) postavaX = cil;
  else if (Math.abs(d) > 1) {
    postavaX += Math.sign(d) * 0.9;
    ven.y = Math.round(Math.abs(Math.sin(klid / 5)) * 3);
  } else postavaX = cil;
  const stoji = postavaX === cil;
  if (chce && !cin && klid > KLID && stoji && klid % 420 < 260) {
    ven.chce = chce;
    if (chce !== 'mesic' && klid % 190 < 184) ven.nalada = 'sad'; // zbytek je mrknutí
  }
  if (cin && (stoji || cin.co === 'motyl')) {
    const n = cin.n++;
    if (cin.co === 'zivnuti') ven.nalada = 'zivnuti';
    else if (cin.co === 'okno') ven.y = Math.round(Math.abs(Math.sin((n / 40) * Math.PI)) * 10);
    else if (n === 10 && HRACKY[cin.co]) hracka = { co: cin.co, n: 0 };
    else if (cin.co === 'jinam') jdi(pokoj === 'loznice' ? PORADI[Math.random() < 0.5 ? 0 : 2] : 'loznice');
    if (n >= cin.konec) {
      cin = null;
      klid = Math.floor(KLID * (0.1 + Math.random() * 0.5));
    }
  }
  return ven;
}
function motyl() {
  if (!cin || cin.co !== 'motyl') return;
  const x = Math.round(motylX(cin.n)),
    y = Math.round(50 + Math.sin(cin.n / 17) * 8),
    k = (cin.n >> 3) % 2 ? 2 : 5;
  rc(x - k - 1, y - 4, k + 1, 9, '#1c101f');
  rc(x + 1, y - 4, k + 1, 9, '#1c101f');
  rc(x - k, y - 3, k, 4, '#f08fc0');
  rc(x + 1, y - 3, k, 4, '#f08fc0');
  rc(x - k, y + 1, k, 3, '#f7dc5a');
  rc(x + 1, y + 1, k, 3, '#f7dc5a');
  rc(x, y - 4, 1, 9, '#1c101f');
}
