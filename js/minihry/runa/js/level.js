'use strict';
/* 1. kolo: podzimní louka > mokřina > jeskyně > zasněžený průsmyk > Kelzub */
const T = 16;
/* Spuštěno z Jeskyňáčka: ?profil = kam ukládat, ?kdo = drak|golem|vila, za # obrázek postavičky, ?zvuk=0 = potichu. */
const PARAM = new URLSearchParams(location.search), DOMA = PARAM.get('profil'), ZBRAN = AMMO[PARAM.get('kdo')] || AMMO.golem;
let LW = 238, LH = 34, ARENA = 213, LV; // nastavuje právě načtené kolo
const AIR = 0, EARTH = 1, PLANK = 3, SPIKE = 4, WATER = 5, CRACK = 6, VINE = 7, GATE = 8, ICE = 9, LAVA = 10;
const zoneAt = x => LV.zones.find(z => x < z.to + 1);
const inCave = x => !!zoneAt(x).dark;
const isSnow = x => zoneAt(x).th === 'snow';

function builder() {
  const g = Array.from({ length: LH }, () => new Uint8Array(LW)), e = [];
  const fill = (x0, x1, y0, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = v; };
  const add = (type, x, y, o = {}) => e.push({ type, x: x * T + 8, y: y * T, ...o });
  const food = (k, ...xy) => { for (let i = 0; i < xy.length; i += 2) add('food', xy[i], xy[i + 1], { k, count: true }); };
  const plat = (x, y, o) => e.push({ type: 'plat', x: x * T, y: y * T, w: 48, ...o });
  const crumb = (x, y) => e.push({ type: 'crumb', x: x * T, y: y * T, w: 32 });
  return { g, e, fill, add, food, plat, crumb };
}
const buildLevel = n => [null, level1, level2, level3, level4][n]();
const LEVEL_NAMES = ['', 'RUDÉ ÚDOLÍ', 'OHNIVÁ HORA', 'PŘÍZRAČNÝ PRALES', 'KOSTNÍ POBŘEŽÍ'];

function level1() {
  LW = 238; LH = 34; ARENA = 213;
  LV = {
    id: 1, name: LEVEL_NAMES[1], floor: 16, bossName: 'KELZUB', winTitle: 'SPÍŽ JE PLNÁ!', bossSong: 'boss',
    zones: [{ to: 99, th: 'autumn', song: 'field', wx: 'leaves' }, { to: 158, th: 'cave', dark: .6, song: 'cave' }, { to: 999, th: 'snow', song: 'field', wx: 'snow' }],
    skies: [[0, 'autumn'], [128, 'winter']], backs: [[100, 158, 6, 33]], murals: [[103, 13], [126, 22], [137, 12], [151, 11]]
  };
  const { g, e, fill, add, food, plat, crumb } = builder();
  // povrch: [od, do, řádek]
  for (const [a, b, r] of [[0, 11, 16], [12, 16, 15], [17, 20, 13], [21, 27, 16], [28, 30, 19], [31, 41, 16], [42, 46, 14], [47, 51, 12], [52, 60, 16], [61, 90, 20], [64, 67, 16], [74, 76, 15], [85, 87, 16], [91, 99, 16], [159, 166, 14], [174, 179, 12], [180, 183, 10], [193, 198, 11], [199, 206, 13], [207, 236, 16], [237, 237, 2]])
    fill(a, b, r, LH - 1, EARTH);
  for (let y = 17; y < 20; y++) for (let x = 61; x <= 90; x++) if (!g[y][x]) g[y][x] = WATER;
  fill(28, 30, 18, 18, SPIKE);
  // hora a jeskyně
  for (let x = 100; x <= 158; x++) fill(x, x, Math.max(0, 5 - Math.min(x - 100, 158 - x)), LH - 1, EARTH);
  fill(100, 107, 12, 15, AIR); fill(108, 122, 11, 23, AIR); fill(123, 132, 20, 23, AIR); fill(133, 147, 8, 23, AIR); fill(148, 158, 10, 13, AIR);
  fill(108, 109, 19, 23, EARTH); fill(110, 111, 22, 23, EARTH); // schody dolů
  fill(114, 116, 23, 23, SPIKE); fill(123, 124, 20, 23, CRACK);
  fill(124, 133, 26, 29, AIR); fill(128, 129, 25, 25, AIR); fill(128, 129, 24, 24, CRACK); fill(128, 128, 25, 29, VINE);
  fill(117, 120, 20, 20, PLANK); fill(112, 115, 17, 17, PLANK);
  fill(135, 138, 21, 21, PLANK); fill(140, 143, 18, 18, PLANK); fill(135, 138, 15, 15, PLANK); fill(141, 145, 15, 15, PLANK); fill(134, 134, 15, 23, VINE);
  // dřevěné lávky
  for (const [a, b, r] of [[33, 36, 13], [37, 40, 10], [33, 35, 7], [55, 58, 13], [175, 178, 8], [198, 200, 4], [201, 205, 10], [216, 219, 13], [230, 233, 13]]) fill(a, b, r, r, PLANK);
  fill(203, 204, 12, 12, SPIKE);

  // k: 0 jablko 1 borůvky 2 ryba 3 plástev 4 kýta 5 hříbek
  food(0, 8, 16, 14, 15, 19, 13, 29, 14, 44, 14, 96, 16); food(1, 18, 13, 34, 13, 35, 13, 53, 16, 57, 13, 104, 16, 177, 8);
  food(2, 65, 16, 70, 14, 75, 15, 80, 14, 86, 16, 188, 8, 195, 11); food(3, 38, 10, 39, 10, 49, 12, 113, 17, 142, 18, 176, 8, 203, 10);
  food(4, 36, 16, 119, 20, 136, 15, 125, 30, 132, 30, 182, 10, 204, 10); food(5, 59, 16, 131, 30, 153, 14, 131, 24, 164, 14, 206, 13);
  add('idol', 34, 7); add('idol', 126, 30); add('idol', 199, 4);
  for (const [x, y] of [[10, 16], [24, 16], [40, 16], [55, 16], [94, 16], [98, 16]]) add('bush', x, y);
  for (const [x, y] of [[48, 12], [111, 22], [150, 14], [165, 14], [181, 10], [211, 16], [217, 13], [232, 13]]) add('flint', x, y);
  for (const [x, y] of [[92, 16], [144, 15], [208, 16]]) add('heart', x, y);
  for (const [x, y] of [[93, 16], [161, 14], [209, 16]]) add('fire', x, y);
  add('shroom', 32, 16); add('shroom', 196, 11);
  add('sign', 4, 16, { msg: ['ŠIPKY: POHYB   NAHORU: SKOK', 'MEZERNÍK: ÚDER   C: ' + ZBRAN.n], msgT: ['ÚDEREM ROZBIJ VŠE, CO PŘEKÁŽÍ', ZBRAN.far] });
  add('sign', 22, 16, { msgT: ['VE VZDUCHU DOLŮ + ÚDER: DRTIVÝ DOPAD', 'KEŘE SKRÝVAJÍ JÍDLO, UDEŘ DO NICH'], msg: ['VE VZDUCHU DOLŮ + MEZERNÍK: DOPAD', 'KEŘE SKRÝVAJÍ JÍDLO, UDEŘ DO NICH'] });
  add('sign', 60, 16, { msg: ['MOKŘINA NEODPOUŠTÍ', 'KAMENNÉ LÁVKY SE DROLÍ!'] });
  add('sign', 121, 24, { msg: ['PRASKLÁ SKÁLA? ROZBIJ JI!', 'PRASKLOU ZEM PRORAZ DOPADEM'] });
  add('sign', 210, 16, { msg: ['KELZUB SPÍ NA NAŠÍ SPÍŽI', 'NECH HO NARAZIT DO SKÁLY'] });
  for (const [t, x, y] of [['ostnac', 15, 15], ['ostnac', 25, 16], ['ostnac', 38, 16], ['siskar', 50, 12], ['ostnac', 54, 16], ['skokan', 58, 16], ['skokan', 66, 16], ['skokan', 97, 16], ['hrebenac', 46, 8],
    ['netopyr', 105, 13], ['netopyr', 113, 12], ['ostnac', 119, 24], ['netopyr', 138, 9], ['netopyr', 143, 9], ['ostnac', 140, 24], ['ostnac', 142, 15], ['netopyr', 154, 11], ['skokan', 130, 30],
    ['hrebenac', 170, 8], ['rohal', 177, 12], ['hrebenac', 189, 5], ['siskar', 205, 13], ['rohal', 197, 11]]) add(t, x, y);
  for (const [x, y] of [[126, 20], [130, 20], [151, 10], [156, 10], [118, 11]]) add('stala', x, y);
  plat(77, 16, { ax: 80, spd: .012 }); plat(184, 10, { ax: 96, spd: .011 }); plat(139, 23, { ay: -32, spd: .015, w: 48 });
  for (const [x, y] of [[69, 16], [72, 15], [88, 16], [169, 13]]) crumb(x, y);
  const crystals = []; for (const [x, y] of [[103, 15], [110, 21], [122, 23], [127, 23], [125, 29], [133, 29], [139, 23], [147, 23], [133, 14], [147, 12], [152, 13]]) crystals.push({ x: x * T + 8, y: (y + 1) * T });
  return { g, e, crystals, start: { x: 40, y: 16 * T } };
}

/* ---------- vykreslení terénu do velkých pláten ---------- */
const THEMES = {
  autumn: { top: '#e2a13a', topL: '#f8cf63', topD: '#a85a26', base: '#7a4a35', lo: '#5c3430', dk: '#3c2230', sp: '#99644a' },
  cave: { top: '#6c86a0', topL: '#9dbcc4', topD: '#465872', base: '#514a6e', lo: '#3b3556', dk: '#272238', sp: '#6b6390' },
  moss: { top: '#7c9c48', topL: '#b6cc62', topD: '#48683a', base: '#7a4438', lo: '#5a3234', dk: '#3a222e', sp: '#9a5e48' },
  ash: { top: '#6e5c66', topL: '#a88e92', topD: '#4a3a48', base: '#443644', lo: '#322834', dk: '#211a26', sp: '#5c4a5a' },
  jungle: { top: '#3fa07a', topL: '#8fe8b0', topD: '#22604f', base: '#4b3a5e', lo: '#372a4a', dk: '#241b36', sp: '#665080' },
  ruin: { top: '#8f9a62', topL: '#c8cf8a', topD: '#5c6444', base: '#7c6a5a', lo: '#5a4c44', dk: '#372f30', sp: '#9c8a72' },
  storm: { top: '#5c8a5a', topL: '#9cc47c', topD: '#345444', base: '#5e4438', lo: '#45322e', dk: '#2b2026', sp: '#7c5c46' },
  beach: { top: '#f0d08a', topL: '#fff0c0', topD: '#c89858', base: '#a8765a', lo: '#7e5650', dk: '#4c3644', sp: '#c8987a' },
  coral: { top: '#e0708a', topL: '#ffb0b8', topD: '#983c64', base: '#3c4a7a', lo: '#2b355e', dk: '#1c2242', sp: '#5868a0' },
  snow: { top: '#e8f4fc', topL: '#ffffff', topD: '#a4c3dc', base: '#56668a', lo: '#404c70', dk: '#2a3150', sp: '#7284a8' }
};
const themeAt = x => THEMES[zoneAt(x).th];
const solidV = v => v === EARTH || v === CRACK || v === GATE || v === ICE;
const cell = (g, x, y) => y < 0 ? AIR : (x < 0 || x >= LW) ? EARTH : y >= LH ? (g[LH - 1][x] === EARTH ? EARTH : AIR) : g[y][x]; // propasti nemají dno

function drawCell(c, g, x, y) {
  const v = cell(g, x, y), X = x * T, Y = y * T, { R, P, L } = pen(c), th = themeAt(x);
  c.clearRect(X, Y, T, T);
  if (v === EARTH) {
    const S = (a, b) => solidV(cell(g, x + a, y + b));
    let depth = 4; for (let d = 1; d < 4 && depth === 4; d++) for (let a = -d; a <= d; a++) if (!S(a, -d) || !S(a, d) || !S(-d, a) || !S(d, a)) { depth = d; break; }
    R(X, Y, T, T, depth === 1 ? th.base : depth < 4 ? th.lo : th.dk);
    for (let i = 0; i < 5; i++) { const a = hash(x * 7 + i, y * 13), b = hash(x * 11, y * 5 + i); R(X + a * 13, Y + b * 14, 2 + a * 2, 1 + (b * 2 | 0), i % 2 ? (depth === 1 ? th.lo : th.dk) : (depth === 1 ? th.sp : th.lo)); }
    if (hash(x, y) > .82 && depth < 4) { R(X + 4, Y + 6, 7, 5, th.dk); R(X + 4, Y + 5, 6, 5, th.sp); R(X + 5, Y + 5, 3, 1, th.topD); }
    if (th === THEMES.ruin && depth < 4) { R(X, Y + 7, T, 1, th.dk); R(X + (y % 2 ? 4 : 12), Y, 1, 7, th.dk); R(X + (y % 2 ? 11 : 3), Y + 8, 1, 8, th.dk); if (hash(x, y * 5) > .93) { R(X + 4, Y + 9, 6, 1, '#7ff0d8'); R(X + 6, Y + 9, 1, 5, '#7ff0d8'); } }
    if (th === THEMES.ash && hash(x * 3, y * 7) > .86) { L(X + 3, Y + 7, X + 7, Y + 10, '#e8622c'); L(X + 7, Y + 10, X + 12, Y + 8, '#ffb53a'); L(X + 7, Y + 10, X + 6, Y + 14, '#a83a24'); }
    if (!S(-1, 0)) { R(X, Y, 1, T, th.dk); R(X + 1, Y, 1, T, th.sp); } if (!S(1, 0)) { R(X + 15, Y, 1, T, th.dk); R(X + 13, Y, 2, T, th.lo); }
    if (!S(0, 1)) { R(X, Y + 14, T, 2, th.dk); }
    if (!S(0, -1)) {
      R(X, Y, T, 4, th.top); R(X, Y, T, 1, th.topL); R(X, Y + 4, T, 1, th.topD);
      for (let i = 0; i < T; i += 2) { const h = hash(X + i, y) * 4 | 0; R(X + i, Y + 4, 2, h, th.top); R(X + i, Y + 4 + h, 2, 1, th.topD); }
    }
  } else if (v === CRACK) {
    R(X, Y, T, T, '#8b7f96'); R(X, Y, T, 2, '#b9adbe'); R(X, Y, 2, T, '#a498ac'); R(X, Y + 14, T, 2, '#574d66'); R(X + 14, Y, 2, T, '#574d66');
    L(X + 7, Y + 1, X + 5, Y + 6, INK); L(X + 5, Y + 6, X + 10, Y + 9, INK); L(X + 10, Y + 9, X + 8, Y + 15, INK); L(X + 5, Y + 6, X + 1, Y + 9, INK);
  } else if (v === ICE) {
    R(X, Y, T, T, '#7fbfdd'); R(X, Y, T, 2, '#f2fcff'); R(X, Y + 2, T, 1, '#b8e6f6'); R(X, Y + 12, T, 4, '#5a98c0'); const k = hash(x, y) * 8 | 0; L(X + k, Y + 4, X + k + 4, Y + 8, '#c8f0fc'); L(X + k + 4, Y + 4, X + k + 6, Y + 6, '#dff8ff');
  } else if (v === GATE && !isSnow(x)) { R(X, Y, T, T, '#1b1424'); R(X + 1, Y + 1, 14, 13, '#5c4a5a'); R(X + 2, Y + 2, 6, 3, '#a88e92'); R(X + 1, Y + 11, 14, 3, '#3a2c3a'); L(X + 6, Y + 6, X + 11, Y + 10, '#e8622c');
  } else if (v === GATE) { R(X, Y, T, T, '#40304a'); R(X + 1, Y + 1, 14, 13, '#a8c8e0'); R(X + 2, Y + 2, 5, 3, '#fff'); R(X + 1, Y + 11, 14, 3, '#6f8fb4'); }
  else if (v === PLANK) { R(X, Y, T, 6, INK); R(X, Y, T, 4, '#a06c40'); R(X, Y, T, 1, '#dba468'); R(X + 3 + hash(x, y) * 6, Y + 2, 4, 1, '#70482b'); if (isSnow(x)) R(X, Y - 0, T, 2, '#f0f8ff'); if (cell(g, x - 1, y) !== PLANK) R(X, Y, 2, 7, '#70482b'); if (cell(g, x + 1, y) !== PLANK) R(X + 14, Y, 2, 7, '#70482b'); }
  else if (v === SPIKE) for (let i = 0; i < 3; i++) { P([[X + i * 5, Y + 16], [X + 3 + i * 5, Y + 3 + i % 2 * 3], [X + 6 + i * 5, Y + 16]], INK); P([[X + 1 + i * 5, Y + 16], [X + 3 + i * 5, Y + 5 + i % 2 * 3], [X + 5 + i * 5, Y + 16]], inCave(x) ? '#9d8fc8' : isSnow(x) ? '#a8dcf0' : '#c08850'); }
  else if (v === VINE) { for (let i = 0; i < T; i++) { const o = Math.round(Math.sin((Y + i) * .35) * 1.5); R(X + 6 + o, Y + i, 3, 1, '#4f7a3c'); R(X + 6 + o, Y + i, 1, 1, '#8fbb5f'); } R(X + 2, Y + 4, 4, 3, '#6fa04c'); R(X + 10, Y + 11, 4, 3, '#6fa04c'); }
}

function pine(c, x, y, h, col, snow, trunk = '#2c2030') {
  const { P, R } = pen(c); R(x - 1, y - h * .2, 3, h * .2 + 1, trunk);
  for (let i = 0; i < 4; i++) { const ty = y - h + i * h * .19, w = h * (.1 + i * .055); P([[x, ty], [x - w, ty + h * .3], [x + w, ty + h * .3]], col); if (snow) P([[x, ty], [x - w * .55, ty + h * .15], [x + w * .3, ty + h * .13]], snow); }
}
function paintLevel(L0) {
  const g = L0.g, back = mkCanvas(LW * T, LH * T), front = mkCanvas(LW * T, LH * T), b = back.getContext('2d'), f = front.getContext('2d');
  const B = pen(b);
  // zadní stěna jeskyně
  for (const [x0, x1, y0, y1] of LV.backs) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (!solidV(g[y][x]) || g[y][x] === CRACK) {
    const X = x * T, Y = y * T; const ash = LV.id === 2, ruin = LV.id === 3, sea = LV.id === 4; B.R(X, Y, T, T, sea ? '#16213c' : ruin ? '#2b2528' : ash ? '#2a1a26' : '#231d36');
    for (let i = 0; i < 4; i++) { const p = hash(x * 3 + i, y * 9), q = hash(x * 5, y * 3 + i); B.R(X + p * 11, Y + q * 12, 5, 3, sea ? (i % 2 ? '#1e2d50' : '#111a30') : ruin ? (i % 2 ? '#383034' : '#221d22') : i % 2 ? (ash ? '#38222c' : '#2c2543') : (ash ? '#20131e' : '#1c172c')); }
    if (hash(x, y * 3) > .9) { B.R(X + 3, Y + 4, 8, 6, '#332b4e'); B.R(X + 3, Y + 4, 8, 1, '#433960'); }
  }
  // kresby předků na stěně
  for (const [X, Y] of LV.murals || []) { const x = X * T, y = Y * T, c = '#8a4a3c'; B.E(x + 8, y + 8, 7, 3, c); B.R(x + 2, y + 10, 1, 6, c); B.R(x + 13, y + 10, 1, 6, c); B.L(x + 14, y + 6, x + 20, y + 1, c); B.L(x + 17, y + 4, x + 17, y, c); B.E(x + 30, y + 4, 2, 2, c); B.L(x + 30, y + 6, x + 30, y + 12, c); B.L(x + 26, y + 8, x + 35, y + 6, c); }
  // stromy, kameny a traviny na odkrytých vrcholech
  for (let x = 1; x < LW - 1; x++) for (let y = 1; y < LH; y++) {
    if (g[y][x] !== EARTH || g[y - 1][x] !== AIR) continue;
    const X = x * T + 8, Y = y * T, r = hash(x * 17, y * 31), cave = inCave(x), snow = isSnow(x), moss = zoneAt(x).th === 'moss', ash = zoneAt(x).th === 'ash', jungle = zoneAt(x).th === 'jungle', beach = zoneAt(x).th === 'beach', coral = zoneAt(x).th === 'coral', storm = zoneAt(x).th === 'storm';
    const flat = g[y][x - 1] === EARTH && g[y][x + 1] === EARTH && !g[y - 1][x - 1] && !g[y - 1][x + 1];
    let roof = false; for (let i = 2; i < 7; i++) if (solidV(cell(g, x, y - i))) roof = true;
    if (!cave && !roof && flat && r > .72) {
      if (snow) pine(b, X, Y, 54 + r * 34, '#3a5870', '#e4f1fa');
      else if (ash) { const h = 18 + hash(x, 9) * 26; B.P([[X - 7, Y], [X - 2, Y - h], [X + 2, Y - h * .8], [X + 8, Y]], '#2a1f2c'); B.L(X - 2, Y - h + 2, X - 5, Y, '#5c4a5a'); B.L(X + 1, Y - h * .6, X + 3, Y - 2, '#a83a24'); }
      else if (beach) { // žebra dávného obra a naplavené dřevo
        if (hash(x, 5) > .45) { const h = 38 + hash(x, 9) * 34, d = hash(x, 6) > .5 ? 1 : -1; let ox = X, oy = Y; for (let i = 1; i <= 12; i++) { const q = i / 12, nx = X + d * Math.sin(q * 2.4) * 20, ny = Y - h * q; B.L(ox, oy, nx, ny, '#a89888', Math.round(6 - q * 4)); B.L(ox - 1, oy, nx - 1, ny, '#e8dcc0', Math.max(1, Math.round(4 - q * 3))); ox = nx; oy = ny; } }
        else { B.L(X - 14, Y - 2, X + 12, Y - 7, '#6b4c46', 5); B.L(X - 14, Y - 4, X + 12, Y - 9, '#a07c68', 1); B.L(X + 2, Y - 6, X + 8, Y - 16, '#6b4c46', 2); }
      }
      else if (jungle) { // svítící velikán
        const h = 60 + hash(x, 9) * 36; B.P([[X - 9, Y], [X - 4, Y - 12], [X - 3, Y - h], [X + 4, Y - h], [X + 5, Y - 12], [X + 11, Y]], '#2c2344'); B.L(X + 2, Y - h, X + 3, Y - 4, '#4b3a66');
        for (const [dx, dy, s, k] of [[-18, 4, 13, 0], [17, 3, 14, 0], [0, -4, 20, 0], [-9, -8, 12, 1], [12, -7, 11, 1], [1, -14, 10, 1]]) B.E(X + dx, Y - h + dy, s, s * .6, ['#1d4a4c', '#2c6e62'][k]);
        for (let i = 0; i < 7; i++) { const a = X - 26 + i * 9, l = 8 + hash(x, i) * 22; B.L(a, Y - h + 6, a, Y - h + 6 + l, '#2c6e62'); B.R(a - 1, Y - h + 6 + l, 3, 3, i % 2 ? '#8ffce0' : '#f4a8ff'); }
      }
      else if (storm) { const h = 16 + hash(x, 9) * 16; B.L(X, Y, X - 4, Y - h, '#3a2a2c', 3); B.L(X - 2, Y - h * .5, X + 8, Y - h * .8, '#3a2a2c', 2); for (const [dx, dy, s] of [[-12, 0, 8], [-3, -5, 10], [9, 3, 7]]) { B.E(X + dx, Y - h + dy, s, s * .55, '#2f5244'); B.E(X + dx - 2, Y - h + dy - 2, s * .6, s * .3, '#4a7656'); } }
      else if (moss) { // stromová kapradina
        const h = 34 + hash(x, 9) * 30; B.P([[X - 3, Y], [X - 1, Y - h], [X + 2, Y - h], [X + 4, Y]], '#4a3432'); for (let i = 4; i < h; i += 6) B.R(X - 2, Y - i, 5, 1, '#7a5648');
        for (let k = 0; k < 9; k++) { const d = (k - 4) / 4, far = 30 - Math.abs(Math.abs(d) - .6) * 12; let ox = X, oy = Y - h; for (let i = 1; i <= 8; i++) { const q = i / 8, nx = X + d * far * q, ny = Y - h - Math.sin(q * 2.5) * 13 * (1.25 - Math.abs(d)) + q * q * 14 * Math.abs(d); B.L(ox, oy, nx, ny, k % 2 ? '#3f6b46' : '#5f8f4a', 2); if (i > 1) B.L(nx, ny, nx - d, ny + 5, k % 2 ? '#31553c' : '#7fae52'); ox = nx; oy = ny; } }
      }
      else if (hash(x, 5) > .4) { // javor
        const h = 46 + hash(x, 9) * 26, C = [['#8e3b2b', '#c4562c', '#e98a3c'], ['#9a5a22', '#d08a2c', '#f2c14e']][hash(x, 3) * 2 | 0];
        B.P([[X - 4, Y], [X - 2, Y - h], [X + 2, Y - h], [X + 5, Y]], '#4b3038'); B.R(X + 1, Y - h, 1, h, '#74505a'); B.L(X, Y - h * .6, X + 12, Y - h * .85, '#4b3038', 2);
        for (const [dx, dy, s, k] of [[-13, 2, 11, 0], [13, 0, 12, 0], [0, -6, 17, 0], [-8, -6, 10, 1], [9, -7, 11, 1], [0, -13, 10, 1], [-6, -11, 6, 2], [8, -12, 6, 2]]) B.E(X + dx, Y - h + dy, s, s * .8, C[k]);
        for (let i = 0; i < 14; i++) B.R(X - 18 + hash(x, i) * 36, Y - h - 14 + hash(i, x) * 20, 2, 1, C[i % 3]);
      } else pine(b, X, Y, 58 + r * 24, '#4f5a3c');
    }
    for (let i = 0; i < 4; i++) { const k = hash(x * 4 + i, y), px = x * T + i * 4 + k * 3, h = 2 + k * 5;
      if (ash) { if (k > .75) { B.R(px, Y - 2, 3, 2, '#5c4a5a'); if (k > .92) B.R(px + 1, Y - 2, 1, 1, '#ffb53a'); } }
      else if (coral) { if (k > .45) { const c = k > .8 ? '#ff9a7a' : k > .62 ? '#d070c0' : '#58c8c0'; B.L(px, Y, px, Y - h - 3, c, 2); B.L(px, Y - 3, px + 4, Y - h - 4, c); B.R(px + 3, Y - h - 5, 2, 2, '#fff0d8'); } }
      else if (beach) { if (k > .84) { B.E(px, Y - 2, 2, 2, k > .92 ? '#ff9a8a' : '#f8ecd8'); B.R(px, Y - 3, 1, 2, '#b87868'); } else if (k < .12) B.L(px, Y, px + 3, Y - h - 4, '#7c9a68'); }
      else if (jungle) { if (k > .3) { B.L(px, Y, px + (k - .5) * 6, Y - h - 1, k > .7 ? '#5fd09a' : '#2c7a62'); if (k > .86) B.R(px - 1, Y - h - 4, 3, 3, k > .93 ? '#f4a8ff' : '#8ffce0'); } }
      else if (moss || storm) { if (k > .3) { B.L(px, Y, px + (k - .5) * 6, Y - h - 1, k > .7 ? '#a8c458' : '#56803e'); if (k > .9) B.R(px, Y - h - 3, 3, 2, '#e87fa8'); } }
      else if (cave) { if (k > .8) { B.R(px, Y - 3, 3, 3, '#4f9a8c'); B.R(px - 1, Y - 4, 5, 2, '#7fe0c0'); } }
      else if (snow) { if (k > .7) B.L(px, Y, px + 2, Y - h, '#8296b0'); }
      else if (k > .35) { B.L(px, Y, px + (k - .5) * 5, Y - h, k > .7 ? '#f0bf52' : '#b87430'); if (k > .93) B.R(px, Y - h - 1, 2, 2, '#e85d4a'); } }
  }
  for (const k of L0.crystals) { const c = hash(k.x) > .5 ? ['#3fb8c8', '#b8fbff'] : ['#b05cc8', '#ffc8ff']; for (const [d, h] of [[-5, 9], [0, 16], [5, 11]]) { B.P([[k.x + d - 3, k.y], [k.x + d - 2, k.y - h + 3], [k.x + d, k.y - h], [k.x + d + 3, k.y]], c[0]); B.R(k.x + d - 1, k.y - h + 3, 1, h - 4, c[1]); } }
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) if (g[y][x] !== WATER) drawCell(f, g, x, y);
  return { back, front, f };
}

/* ---------- paralaxa ---------- */
const SKY = {
  autumn: { sky: ['#40305c', '#73406a', '#b25562', '#e27f55', '#f6b25c', '#fddc8c'], far: ['#93506c', '#c97a72'], mid: ['#6f3a58', null], near: '#4b2947' },
  winter: { sky: ['#1d2347', '#2b3765', '#435688', '#6a82ac', '#9db2cc', '#d2d6dc'], far: ['#5d76a0', '#eaf2fa'], mid: ['#435a84', '#a9c0da'], near: '#2f4268' },
  volcano: { sky: ['#10222e', '#1d3a44', '#3f5550', '#7c5c48', '#c0683a', '#f0a048'], far: ['#4a4a50', '#7c6658'], mid: ['#34383e', null], near: '#1f2a2c' }
};
SKY.jungle = { sky: ['#101a3c', '#1b2f5c', '#2c4f7a', '#4a7f90', '#86b8a0', '#e0dca4'], far: ['#2c5272', '#5a90a0'], mid: ['#1f3d5c', null], near: '#162a42' };
SKY.storm = { sky: ['#15132c', '#252046', '#3a3362', '#554a7e', '#78699a', '#a497b2'], far: ['#453e6a', '#7a70a0'], mid: ['#312b52', null], near: '#211d3c' };
SKY.sea = { sky: ['#1f4f78', '#3480a0', '#5cb0b8', '#a4d4c0', '#f4dca8', '#ffc08a'], far: ['#4f93a4', '#8cc4c0'], mid: ['#3a7488', null], near: '#2a566c' };
SKY.deepsea = { sky: ['#14203c', '#1c3454', '#2a5068', '#47727c', '#7c948c', '#c0a88c'], far: ['#2c5266', '#547c88'], mid: ['#213f54', null], near: '#172e40' };
const skyCache = {};
function paintSky(kind) {
  if (skyCache[kind]) return skyCache[kind];
  const W = 768, H = 216, D = SKY[kind], winter = kind === 'winter', sky = mkCanvas(384, H), s = pen(sky.getContext('2d')), BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let y = 0; y < H; y++) { const t = Math.min(4.999, y / 150 * 5), i = t | 0, fr = t - i; s.R(0, y, 384, 1, D.sky[i]); for (let x = 0; x < 384; x++) if (fr > BAYER[y & 3][x & 3] / 16) s.R(x, y, 1, 1, D.sky[i + 1]); }
  if (winter) { s.E(300, 42, 13, 13, '#e8eefc'); s.E(305, 39, 11, 11, '#3a4876'); for (let i = 0; i < 50; i++) s.R(hash(i, 1) * 384, hash(i, 2) * 75, 1, 1, '#dfe8ff'); }
  else if (kind === 'autumn') { s.E(290, 92, 27, 27, '#fbc46a'); s.E(290, 92, 21, 21, '#fff0b4'); }
  else if (kind === 'sea') { s.E(270, 88, 20, 20, '#fff0c0'); for (let i = 0; i < 7; i++) s.E(20 + i * 58 + hash(i, 4) * 20, 30 + hash(i, 5) * 30, 24 + hash(i, 6) * 16, 3 + hash(i, 8) * 3, i % 2 ? '#c8e4dc' : '#8cc8cc'); }
  else if (kind === 'jungle') { s.E(96, 50, 17, 17, '#f0f4d0'); s.E(91, 46, 4, 3, '#cfd8b8'); s.E(102, 56, 3, 2, '#cfd8b8'); for (let i = 0; i < 40; i++) s.R(hash(i, 1) * 384, hash(i, 2) * 90, 1, 1, '#d8f4e8'); }
  else for (let i = 0; i < (kind === 'storm' || kind === 'deepsea' ? 16 : 9); i++) s.E(30 + i * 44 + hash(i, 4) * 20, 26 + hash(i, 5) * 34, 30 + hash(i, 6) * 18, 4 + hash(i, 8) * 4, kind === 'deepsea' ? (i % 2 ? '#1a3048' : '#122238') : kind === 'storm' ? (i % 2 ? '#2c2650' : '#1d1a38') : i % 2 ? '#24343a' : '#1a2a32');
  const ridge = (base, amp, seed, col, hl, pre) => { const c = mkCanvas(W, H), p = pen(c.getContext('2d')); if (pre) pre(p); let prev = 0;
    for (let x = 0; x <= W; x++) { const a = x / W * TAU; let y = base; for (let k = 1; k < 9; k++) y += Math.abs(Math.sin(a * k + hash(seed, k) * 6)) * -amp / k * hash(k, seed); y = Math.round(y); p.R(x, y, 1, H - y, col); if (hl) { const sl = y - prev; p.R(x, y, 1, sl < 0 ? 9 + hash(x >> 2, seed) * 8 : 3, hl); } prev = y; } return { c, p }; };
  const cone = p => { // dýmající sopka na obzoru
    for (let i = 0; i < 9; i++) p.E(330 + i * 9, 34 - i * 3 + hash(i, 3) * 6, 12 + i * 2, 7 + i, i % 2 ? '#35393e' : '#2a3036');
    p.P([[190, 200], [300, 48], [352, 48], [470, 200]], '#3a3a42'); p.P([[300, 48], [352, 48], [342, 55], [312, 55]], '#ffb53a'); p.P([[190, 200], [300, 48], [308, 56], [250, 200]], '#5a504e');
    p.L(330, 54, 322, 92, '#e8622c', 3); p.L(322, 92, 340, 130, '#e8622c', 2); p.L(330, 54, 323, 90, '#ffd35c'); p.L(345, 54, 372, 104, '#c04a2a', 2);
  };
  const far = ridge(128, 62, 3, ...D.far, kind === 'volcano' ? cone : null), mid = ridge(150, 40, 8, ...D.mid), near = ridge(182, 16, 12, D.near, null);
  for (let i = 0; i < 46; i++) { const x = 14 + hash(i, 40) * (W - 28), h = 22 + hash(i, 41) * 26; if (kind !== 'autumn' || i % 3) pine(near.c.getContext('2d'), Math.round(x), 190, h, D.near, winter ? '#6f8bb0' : null, D.near); else { near.p.R(x - 1, 165, 3, 25, D.near); near.p.E(x, 162, 11, 10, '#5d3048'); } }
  return skyCache[kind] = { sky, layers: [[far.c, .08], [mid.c, .2], [near.c, .42]] };
}
