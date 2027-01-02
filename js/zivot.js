'use strict';
/* ===== Život v domečku =====
   Obloha za okny podle toho, jak dlouho je postavička vzhůru, a postavička, která si sama něco dělá, když si dítě zrovna nehraje.
   Nic z toho nemění ukazatele ani nevydává zvuky. */

/* ----- obloha ----- */
let zkusDatum = null; // jiné datum pro sníh, pro zkušební režim a testy
/* nebe shora dolů, mrak, tráva, sníh na zemi */
const OBLOHA = {
  rano: ['#8fb4d8', '#f2b8a0', '#f7d28a', '#fbdcc8', '#5a8244', '#f4fafb'],
  den: ['#8fd0dc', '#a9dce4', '#c6e8ea', '#ffffff', '#6ea34d', '#f4fafb'],
  vecer: ['#5a4a8a', '#e8775a', '#f7b04a', '#fbdcc8', '#5a8244', '#dfe3f0'],
  noc: ['#1b2350', '#1f295a', '#27336a', '#323f74', '#27452f', '#8f9cc4'],
};
/* Den postavičky: 0 = vstala, 1 = jde spát, 2 = vyspala se. Posledních 10 minut před spaním se stmívá. */
const casDne = s => (s.sleep == null ? clamp(s.played / LIMIT, 0, 1) : 2 - napLeft(s, Date.now()) / NAP),
  DOBY = [
    [0, 'rano'],
    [0.1, 'den'],
    [0.67, 'den'],
    [0.85, 'vecer'],
    [0.95, 'noc'],
    [1.93, 'noc'],
    [2, 'rano'],
  ],
  SOUMRAK = 0.93, // kdy slunce vystřídá měsíc
  SVITANI = 1.97;
/* c = čas dne postavičky, d = datum kvůli sněhu; p = kus cesty slunce nebo měsíce po obloze, 0 až 1 */
function obloha(c, d) {
  const i = clamp(
      DOBY.findIndex(q => c < q[0]),
      1,
      DOBY.length - 1,
    ),
    [[od, a], [az, b]] = c >= 2 ? [DOBY.at(-1), [3, 'rano']] : [DOBY[i - 1], DOBY[i]],
    t = Math.round(((c - od) / (az - od)) * 16) / 16,
    noc = c >= SOUMRAK && c < SVITANI,
    zima = d.getMonth() === 11 || d.getMonth() < 2;
  return {
    barvy: OBLOHA[a].map((v, j) => mix(v, OBLOHA[b][j], t)),
    noc,
    p: noc ? (c - SOUMRAK) / (SVITANI - SOUMRAK) : c < 1 ? c / SOUMRAK : 0,
    zima,
    snezi: zima && hash(d.getDate() + d.getMonth() * 31) < 0.5,
  };
}
/* výhled z okna do obdélníku; rám a příčky si kreslí pokoj přes něj */
function vyhled(x, y, w, h) {
  const o = obloha(casDne(S), zkusDatum || new Date()),
    T = still.matches ? 0 : fr,
    [n0, n1, n2, mrak, trava, snih] = o.barvy,
    sx = Math.round(x + 2 + o.p * (w - 12)),
    sy = Math.round(y + 7 + (1 - Math.sin(o.p * Math.PI) ** 0.4) * (h - 18));
  G.save();
  G.beginPath();
  G.rect(x, y, w, h);
  G.clip();
  [n0, n1, n2].forEach((c, i) => rc(x, y + Math.round((i * h) / 3), w, Math.ceil(h / 3) + 1, c));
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
    rc(sx + 1, sy, 6, 8, '#ffd84d');
    rc(sx, sy + 1, 8, 6, '#ffd84d');
    rc(sx + 2, sy + 2, 3, 2, '#fff6c8');
  }
  for (const [i, cy] of [
    [0, 9],
    [1, 15],
  ]) {
    const cx = Math.round(x - 14 + ((T / (50 + i * 20) + 20 + i * 24) % (w + 14)));
    rc(cx, y + cy, 12, 4, mrak);
    rc(cx + 3, y + cy - 2, 6, 2, mrak);
  }
  const zem = o.zima ? snih : trava;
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
  CAST = 300, // jak dlouho je vidět jedna část příběhu
  STRED = 60,
  BOJ = { co: 'boj', x: STRED, n: 450 }, // po výhře nad bossem doma předvede souboj
  UDERY = [90, 145, 200],
  KOUZLO = 255,
  PAD = 325;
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
/* jeden snímek; vrací {x: výpad dopředu, y: výška poskoku, nalada: jiný výraz nebo '', chce: ikona do bubliny nebo ''} */
function zijDoma() {
  const ven = { x: 0, y: 0, nalada: '', chce: '' };
  if (postavaKde !== pokoj) {
    postavaKde = pokoj;
    postavaX = STRED;
  }
  if (!doma() || view !== 'home' || S.care || hlazeni || odchod || prichod || $('dlg').open) return ven;
  klid++;
  const chce = chceDoma(),
    [kde, misto] = MISTA[chce] || [pokoj, STRED];
  /* k potřebě dojde, až když si dítě nehraje; kdo už tam stojí, zůstane */
  if (S.predvede && !cin && klid > 120 && !still.matches) napadlo(BOJ).patro = S.predvede;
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
    if (!n && HLASKY[cin.co]) {
      pribeh = null;
      const o = cin.co === 'okno' && obloha(casDne(S), zkusDatum || new Date());
      rekni(cin.co, o ? (o.snezi ? 'okno-snih' : o.noc ? 'okno-noc' : '') : '');
      if (pribeh) cin.konec = CAST * (pribeh.casti.length + 1);
    } else if (n % CAST === 0 && pribeh && pribeh.casti.length) rekni(cin.co);
    if (cin.co === 'boj') bojuje(n, ven);
    else if (cin.co === 'zivnuti') ven.nalada = 'zivnuti';
    else if (cin.co === 'okno') ven.y = Math.round(Math.abs(Math.sin((n / 40) * Math.PI)) * 10);
    else if (n % 90 === 10 && HRACKY[cin.co]) hracka = { co: cin.co, n: 0 };
    else if (cin.co === 'jinam') jdi(pokoj === 'loznice' ? PORADI[Math.random() < 0.5 ? 0 : 2] : 'loznice');
    if (n >= cin.konec) {
      cin = null;
      klid = Math.floor(KLID * (0.1 + Math.random() * 0.5));
    }
  }
  return ven;
}
/* tři údery, zvláštní schopnost a radost z výhry */
function bojuje(n, ven) {
  const u = UDERY.find(q => Math.abs(n - q) < 16);
  if (u) {
    const k = Math.cos(((n - u) / 32) * Math.PI);
    ven.x = Math.round(k * 20);
    ven.y = Math.round(k * 12);
    if (n === u) burst(124, 44, ['#fff', '#ffd84d'], 10);
  }
  if (n >= KOUZLO - 20 && n < KOUZLO) ven.x = -Math.round((n - KOUZLO + 20) / 4);
  if (n >= KOUZLO && n < PAD - 15) ven.x = 4 + ((n >> 2) % 2);
  if (n === PAD) {
    S.predvede = 0;
    save();
  }
  if (n > PAD + 20) ven.y = Math.round(Math.abs(Math.sin(((n - PAD - 20) / 35) * Math.PI)) * 14);
  if (n === PAD + 38) burst(84, 60, ['#ffd84d', '#fff', '#c93c22'], 26);
}
/* vzpomínka na bosse v obláčku a schopnost, která na něj letí */
function predvadi() {
  if (!cin || cin.co !== 'boj' || !cin.n) return;
  const n = cin.n,
    f = Math.min(1, n / 20, (BOJ.n - 50 - n) / 15),
    zasah = UDERY.some(u => n >= u && n < u + 16) || (n > KOUZLO + 15 && n < PAD);
  if (f > 0) {
    for (const [b, o] of [
      ['#1c101f', 1],
      ['#cfe8f0', 0],
    ]) {
      rc(107 - o, 66 - o, 4 + o * 2, 4 + o * 2, b);
      rc(113 - o, 58 - o, 6 + o * 2, 6 + o * 2, b);
      const v = Math.round(29 * f) + o;
      for (let y = -v; y <= v; y++) {
        const w = Math.round((32 * f + o) * Math.sqrt(1 - (y / (v + 1)) ** 2));
        rc(147 - w, 33 + y, w * 2, 1, b);
      }
    }
  }
  if (f === 1 && !(zasah && n % 6 < 2)) {
    const pad = clamp((n - PAD) / 25, 0, 1);
    G.save();
    G.globalAlpha = 1 - pad * 0.5;
    G.translate(147 + (zasah ? ((n >> 1) % 2) * 2 : 0), 33 + Math.round(Math.sin(n / 14)) * (pad ? 0 : 1));
    G.rotate((pad * Math.PI) / 2);
    G.drawImage(foeArt(FLOORS[cin.patro - 1].boss[0], true, 0.9), -21, -22);
    G.restore();
  }
  if (n >= KOUZLO && n < PAD)
    for (let i = 0; i < 14; i++) {
      const q = (n - KOUZLO - i * 3) / 26;
      if (q > 0 && q < 1)
        rc(
          104 + Math.round(q * 34),
          82 - Math.round(q * 44 + Math.sin(q * 9 + i * 2) * 5),
          3 + (i % 3),
          3 + (i % 3),
          SPEC_BARVY[S.kind][i % 2],
        );
    }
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
