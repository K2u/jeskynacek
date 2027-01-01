'use strict';
/* ===== Konstanty a pravidla ===== */
/* adresa s ?dev = zkušební režim s vlastním uložením, viz dev.js */
const DEV = new URLSearchParams(location.search).has('dev');
const KEY = DEV ? 'jeskynacek-dev' : 'jeskynacek',
  MIN = 60000,
  LIMIT = 30 * MIN,
  NAP = 30 * MIN;
/* pow, arm = jak se v obchodě jmenuje vylepšení útoku a obrany */
const KINDS = {
  drak: {
    n: 'Dráček',
    d: 'Silný útok',
    atk: 11,
    def: 2,
    hp: 50,
    sp: 'Ohnivý dech',
    sd: 'velké poškození',
    pow: 'Ostřejší drápy',
    arm: 'Pevnější šupiny',
  },
  golem: {
    n: 'Golem',
    d: 'Pevná obrana',
    atk: 8.5,
    def: 4,
    hp: 62,
    sp: 'Kamenný štít',
    sd: 'úder a blok příštího zásahu',
    pow: 'Tvrdší pěsti',
    arm: 'Pevnější brnění',
  },
  vila: {
    n: 'Lesní víla',
    d: 'Umí léčit',
    atk: 9.5,
    def: 2.5,
    hp: 52,
    sp: 'Léčivá rosa',
    sd: 'obnoví zdraví',
    pow: 'Silnější kouzla',
    arm: 'Magický štít',
  },
};
/* od těchto úrovní se postavička promění; mění se jen vzhled, ne síla, a zůstane jí i po ztrátě úrovně */
const PROMENY = [5, 10, 15, 20],
  stupen = lvl => PROMENY.filter(x => lvl >= x).length;
const ITEMS = { maso: { n: 'Pečené maso', c: 12 }, obvaz: { n: 'Obvaz', c: 15 }, lektvar: { n: 'Lektvar', c: 20 } };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  pick = (a, r) => a[Math.floor(r() * a.length)];
const ri = (a, b, r) => a + Math.floor(r() * (b - a + 1));
const shuffle = (a, r) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pl = (n, a, b, c) => n + ' ' + (n === 1 ? a : n > 1 && n < 5 ? b : c);
const konzoliT = n => pl(n, 'konzole', 'konzole', 'konzolí');
const velkeT = n => pl(n, 'velkou konzoli', 'velké konzole', 'velkých konzolí').replace(/^1 /, '');
const coinsT = n => pl(n, 'mince', 'mince', 'mincí');
