'use strict';
/* ===== Domeček =====
   Kuchyň, ložnice a koupelna vedle sebe. Chodit po nich je dobrovolné: tlačítka v panelu fungují odkudkoli
   a sama postavičku přesunou. Klepnutí na věc udělá totéž co tlačítko, hračky jsou jen pro radost.
   veci = [x0, y0, x1, y1, co]; co = akce pro doAct, nebo klíč do HRACKY. Ložnici kreslí room() v kresleni.js. */
const POKOJE = {
  kuchyn: {
    kresli: kuchyn,
    veci: [
      [118, 60, 150, 88, 'feed'],
      [151, 60, 188, 88, 'meat'],
      [4, 40, 50, 110, 'hrnec'],
    ],
  },
  loznice: {
    kresli: () => room(tma),
    veci: [
      [146, 4, 170, 34, 'lampa'],
      [132, 46, 190, 88, 'sleep'],
    ],
  },
  koupelna: {
    kresli: koupelna,
    veci: [
      [164, 52, 188, 73, 'kachna'],
      [110, 66, 190, 108, 'wash'],
      [22, 14, 54, 50, 'bandage'],
    ],
  },
};
const PORADI = Object.keys(POKOJE),
  KROK = 2.2, // o kolik postavička poskočí za snímek, přes půl pokoje jí to trvá asi vteřinu
  SKOK_DELKA = 27;
let pokoj = 'loznice',
  tma = false, // zhasnutá lampička v ložnici
  odchod = null, // postavička skáče z pokoje ven: {kam: pokoj, smer: -1 doleva | 1 doprava}
  prichod = false, // přiskakuje z kraje na své místo
  poPrichodu = null, // co se má stát, až dojde (jiskry po jídle)
  hracka = null; // hýbe se: {co, n}
const HRACKY = {
  lampa() {
    tma = !tma;
    snd('click');
  },
  hrnec: () => snd('hrnec'),
  kachna: () => snd('pip'),
};
const doma = () => !!S && !game && !velkaOkno && !S.run && !S.notice && S.sleep == null;
/* kde postavička je, nebo kam zrovna jde */
const kamJde = () => (odchod ? odchod.kam : pokoj);
/* pošle postavičku do pokoje: doskáče k okraji, pak se změní obrázek a z druhé strany přiskáče */
function jdi(k) {
  if (k === kamJde()) return;
  hlazeni = hracka = poPrichodu = null;
  prichod = k === pokoj; // rozmyslela si to cestou ven, jen se vrátí
  odchod = prichod ? null : { kam: k, smer: PORADI.indexOf(k) > PORADI.indexOf(pokoj) ? 1 : -1 };
  if (still.matches) dojdi();
}
/* rovnou na místě, bez skákání */
function dojdi(k = kamJde()) {
  pokoj = postavaKde = k;
  odchod = null;
  prichod = false;
  postavaX = STRED;
}
/* jeden snímek cesty, vrací výšku skoku */
function skacDal(cil) {
  if (odchod) {
    postavaX += odchod.smer * KROK;
    if (postavaX <= -48 || postavaX >= W) {
      pokoj = postavaKde = odchod.kam;
      postavaX = odchod.smer > 0 ? -48 : W;
      odchod = null;
      prichod = true;
    }
  } else {
    const d = cil - postavaX;
    postavaX = Math.abs(d) <= KROK ? cil : postavaX + Math.sign(d) * KROK;
    if (postavaX === cil) {
      prichod = false;
      if (poPrichodu) poPrichodu();
      poPrichodu = null;
      return 0;
    }
  }
  return Math.round(Math.abs(Math.sin((postavaX / SKOK_DELKA) * Math.PI)) * 9);
}
/* o pokoj vedle: -1 doleva, 1 doprava */
function vedle(d) {
  const k = PORADI[PORADI.indexOf(kamJde()) + d];
  if (!k) return;
  jdi(k);
  snd('click');
}
/* proč věc zrovna nejde použít */
const procNe = a =>
  ({
    feed: S.food >= 100 && 'Bříško je plné.',
    meat: S.items.maso ? S.food >= 100 && 'Bříško je plné.' : 'Maso došlo. Koupíš ho v obchodě.',
    wash: S.clean >= 100 && 'Koupel není potřeba, všechno je čisté.',
    bandage: S.hp >= maxHp(S) ? 'Nic nebolí, obvaz není potřeba.' : !S.items.obvaz && 'Obvaz došel. Koupíš ho v obchodě.',
  })[a];
/* klepnutí do obrázku domečku */
function klepDoma(x, y) {
  if (y < 46 && x < 20) return vedle(-1);
  if (y < 46 && x > 172) return vedle(1);
  if (pokoj === 'loznice' && ((S.konzole && x > 144 && y > 88) || ((S.velka || S.velkaHra) && x < 50 && y > 60)))
    return doAct('games');
  if (x > postavaX - 2 && x < postavaX + 50 && y > 60 && y < 114) {
    if (!odchod && !prichod && !(hlazeni && hlazeni.n < SKOK)) pohlad();
    return;
  }
  const v = POKOJE[pokoj].veci.find(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
  if (!v) return;
  const co = v[4];
  if (HRACKY[co]) {
    hracka = { co, n: 0 };
    HRACKY[co]();
  } else if (procNe(co)) toast(procNe(co));
  else {
    view = 'home';
    doAct(co);
  }
}

/* ----- kreslení ----- */
const kusy = a => a.forEach(q => rc(...q));
/* snímek rozhýbané hračky, nebo -1 */
const hybe = co => (hracka && hracka.co === co ? hracka.n : -1);
function podlaha(a, b) {
  for (let y = 88, j = 0; y < H; y += 10, j++) for (let x = 0, i = 0; x < W; x += 16, i++) rc(x, y, 16, 10, (i + j) % 2 ? a : b);
}
function kuchyn(T) {
  rc(0, 0, W, 88, '#e3b866');
  for (let x = 8; x < W; x += 16) rc(x, 0, 1, 56, '#d6a852');
  /* kachlíky u sporáku a podlaha */
  rc(0, 56, W, 28, '#f3e3bf');
  for (let x = 0; x < W; x += 12) rc(x, 56, 1, 28, '#dcc79a');
  kusy([
    [0, 56, W, 1, '#c98a2e'],
    [0, 70, W, 1, '#dcc79a'],
    [0, 84, W, 4, '#8a5a34'],
  ]);
  podlaha('#c9805a', '#e6c9a0');
  /* okno se záclonkou */
  kusy([[66, 10, 44, 36, '#6e4527']]);
  vyhled(69, 13, 38, 30);
  kusy([
    [87, 13, 2, 30, '#6e4527'],
    [69, 13, 38, 6, '#c93c22'],
    [69, 19, 7, 8, '#c93c22'],
    [100, 19, 7, 8, '#c93c22'],
    [63, 46, 50, 3, '#8a5a34'],
  ]);
  for (let x = 71; x < 106; x += 6) rc(x, 15, 2, 2, '#fff6df');
  /* police se sklenicemi */
  kusy([
    [122, 38, 46, 3, '#6e4527'],
    [126, 26, 9, 12, '#9fb0b8'],
    [127, 30, 7, 7, '#c0477a'],
    [138, 24, 9, 14, '#9fb0b8'],
    [139, 28, 7, 9, '#f2b63d'],
    [150, 28, 6, 10, '#24706b'],
    [159, 26, 7, 12, '#c93c22'],
    [161, 23, 3, 3, '#6e4527'],
  ]);
  /* sporák s hrncem */
  kusy([
    [6, 66, 42, 44, '#1c101f'],
    [7, 67, 40, 42, '#cfd6d8'],
    [7, 67, 40, 4, '#5b666d'],
    [7, 106, 40, 3, '#8f9a9f'],
    [12, 83, 30, 18, '#1c101f'],
    [14, 85, 26, 14, '#4a2e1a'],
    [15, 94, 24, 4, '#e8772e'],
    [12, 79, 30, 2, '#5b666d'],
    [12, 74, 3, 3, '#c93c22'],
    [19, 74, 3, 3, '#1c101f'],
    [32, 74, 3, 3, '#1c101f'],
    [39, 74, 3, 3, '#1c101f'],
  ]);
  const n = hybe('hrnec'),
    v = n < 0 ? 0 : 3 + ((n >> 3) % 2) * 2;
  kusy([
    [13, 51, 28, 16, '#1c101f'],
    [14, 52, 26, 14, '#3f8fb8'],
    [14, 52, 5, 14, '#7fc3e0'],
    [9, 55, 4, 3, '#1c101f'],
    [41, 55, 4, 3, '#1c101f'],
    [13, 47 - v, 28, 4, '#1c101f'],
    [14, 48 - v, 26, 2, '#7fc3e0'],
    [25, 44 - v, 4, 3, '#1c101f'],
  ]);
  if (v) rc(15, 50 - v, 24, v, '#fff6df');
  for (let i = 0; i < (v ? 7 : 2); i++) {
    const q = (T / (v ? 40 : 90) + i / (v ? 7 : 2)) % 1,
      r = 2 + Math.round(q * (v ? 5 : 2));
    G.globalAlpha = 0.8 * (1 - q);
    rc(18 + ((i * 7) % 20) + Math.sin(q * 6 + i) * 2, 44 - v - q * 30, r, r, '#fff');
  }
  G.globalAlpha = 1;
  /* stůl s miskou a masem */
  kusy([
    [122, 92, 5, 26, '#4a2e1a'],
    [179, 92, 5, 26, '#4a2e1a'],
    [116, 85, 74, 8, '#1c101f'],
    [117, 86, 72, 3, '#b07a48'],
    [117, 89, 72, 3, '#8a5a34'],
    [123, 74, 26, 4, '#1c101f'],
    [124, 75, 24, 2, '#f8d58a'],
    [124, 77, 24, 5, '#c0477a'],
    [127, 82, 18, 3, '#a03560'],
    [128, 72, 16, 3, '#f8d58a'],
    [152, 82, 32, 3, '#fff6df'],
    [156, 85, 24, 1, '#cbbfae'],
  ]);
  if (S.items.maso)
    kusy([
      [157, 70, 18, 12, '#1c101f'],
      [158, 71, 16, 10, '#b5532c'],
      [160, 72, 8, 3, '#e08a50'],
      [174, 76, 7, 3, '#fff6df'],
      [180, 74, 3, 3, '#fff6df'],
      [180, 78, 3, 3, '#fff6df'],
    ]);
}
function koupelna(T) {
  rc(0, 0, W, 88, '#9ad0cf');
  for (let y = 0; y < 84; y += 12) rc(0, y, W, 1, '#7fbab9');
  for (let x = 0; x < W; x += 12) rc(x, 0, 1, 84, '#7fbab9');
  kusy([
    [0, 48, W, 5, '#24706b'],
    [0, 84, W, 4, '#24706b'],
  ]);
  podlaha('#dfe9ea', '#8fb4c0');
  /* lékárnička */
  kusy([
    [24, 17, 28, 30, '#1c101f'],
    [25, 18, 26, 28, '#fff6df'],
    [25, 43, 26, 3, '#cbbfae'],
    [36, 24, 4, 14, '#c93c22'],
    [31, 29, 14, 4, '#c93c22'],
    [48, 31, 2, 4, '#9fb0b8'],
  ]);
  /* umyvadlo s kelímkem */
  kusy([
    [18, 84, 8, 24, '#1c101f'],
    [19, 84, 6, 23, '#cbd7da'],
    [5, 72, 36, 12, '#1c101f'],
    [6, 73, 34, 10, '#fff'],
    [6, 80, 34, 3, '#cbd7da'],
    [21, 62, 3, 10, '#8f9a9f'],
    [21, 62, 9, 3, '#8f9a9f'],
    [8, 65, 6, 8, '#f2b63d'],
    [9, 58, 2, 7, '#c0477a'],
    [12, 60, 1, 5, '#6ea34d'],
  ]);
  /* ručník na háčku */
  kusy([
    [84, 20, 26, 2, '#6e4527'],
    [87, 22, 20, 24, '#c0477a'],
    [87, 38, 20, 3, '#f2b63d'],
    [87, 45, 20, 2, '#a03560'],
  ]);
  /* sprcha, předložka a vana */
  kusy([
    [124, 20, 3, 50, '#8f9a9f'],
    [124, 20, 16, 3, '#8f9a9f'],
    [135, 23, 10, 3, '#5b666d'],
    [60, 108, 48, 10, '#1c101f'],
    [61, 109, 46, 8, '#f2b63d'],
    [64, 111, 40, 4, '#f7dc8a'],
  ]);
  vana(T);
}
function vana(T) {
  kusy([
    [118, 103, 8, 7, '#1c101f'],
    [174, 103, 8, 7, '#1c101f'],
    [111, 72, 78, 7, '#1c101f'],
    [112, 73, 76, 5, '#fff'],
    [114, 78, 72, 26, '#1c101f'],
    [115, 78, 70, 25, '#f4fafb'],
    [115, 78, 70, 2, '#b9cbd0'],
    [115, 97, 70, 6, '#cbd7da'],
    [178, 80, 7, 18, '#cbd7da'],
  ]);
  /* pěna a kachnička */
  for (let i = 0; i < 11; i++) {
    const r = 5 + (i % 3) * 2;
    rc(113 + i * 5, 73 - r + Math.round(Math.sin(T / 30 + i * 2)), r, r, i % 2 ? '#fff' : '#d8f0f4');
  }
  const n = hybe('kachna'),
    y = 61 - (n < 0 ? 0 : Math.round(Math.abs(Math.sin((n / 60) * Math.PI * 3)) * 7));
  kusy([
    [170, y + 4, 15, 8, '#1c101f'],
    [171, y + 5, 13, 6, '#f7d23d'],
    [169, y - 4, 9, 9, '#1c101f'],
    [170, y - 3, 7, 8, '#f7d23d'],
    [172, y - 1, 1, 2, '#1c101f'],
    [166, y, 4, 2, '#e8772e'],
  ]);
}
function sipky(T) {
  const i = PORADI.indexOf(pokoj),
    k = (T >> 5) % 2;
  for (const d of [-1, 1]) {
    if (!PORADI[i + d]) continue;
    const x = d < 0 ? 8 - k : W - 9 + k;
    for (const [o, c] of [
      [1, '#1c101f'],
      [0, '#ffd84d'],
    ])
      for (let j = -o; j < 6 + o; j++) rc(x + d * (5 - j) - (d < 0 ? 0 : 1), 30 - j - o, 2, j * 2 + 1 + o * 2, c);
  }
}
/* celý obrázek doma; pet(x, y, nálada) kreslí postavičku v klidu */
function domecek(mood, T, bob, pet) {
  const myti = pokoj === 'koupelna' && S.care && S.care.co === 'myti',
    skok = odchod || prichod ? skacDal(myti ? 92 : STRED) : 0,
    veVane = myti && !odchod && !prichod,
    zije = zijDoma();
  let x = Math.round(postavaX),
    y = 64 - skok;
  POKOJE[pokoj].kresli(T);
  if (veVane) {
    x = 122;
    y = 36;
  }
  predvadi();
  x += zije.x;
  y -= zije.y;
  if (hlazeni) pohlazena(x, y, mood, T);
  else pet(x, y, zije.nalada || mood);
  if (S.clean < 50)
    for (let i = 0; i < Math.ceil((50 - S.clean) / 8); i++)
      rc(x + 10 + hash(i) * 26, y + 16 + hash(i + 9) * 24 + bob, 3, 2, '#5a3a22');
  if (S.clean < 30 && (T >> 4) % 2) (rc(x + 6, y + 2, 1, 1, '#1c101f'), rc(x + 44, y + 10, 1, 1, '#1c101f'));
  if (veVane) vana(T);
  if (zije.chce) bublina(x, y, zije.chce);
  motyl();
  sipky(T);
  if (hracka && ++hracka.n > 60) hracka = null;
}

/* ----- přejetí prstem nebo myší ----- */
let tahDoma = null,
  tazeno = false;
cv.addEventListener('pointerdown', e => {
  tazeno = false;
  tahDoma = doma() && !S.care ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
});
addEventListener('pointerup', e => {
  const t = tahDoma;
  tahDoma = null;
  if (!t || t.id !== e.pointerId || !doma() || S.care) return;
  const dx = e.clientX - t.x;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(e.clientY - t.y) * 1.5) return;
  tazeno = true;
  vedle(dx < 0 ? 1 : -1);
});
cv.addEventListener('click', e => {
  if (tazeno) return (tazeno = false);
  if (!doma() || S.care) return;
  const b = cv.getBoundingClientRect();
  klepDoma(((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H);
});
