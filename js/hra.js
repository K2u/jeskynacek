'use strict';
/* ===== Postavička a péče ===== */
const fresh = (name, kind) => {
  const s = {
    v: 1,
    name,
    kind,
    sound: true,
    male: false,
    lvl: 1,
    promena: 0,
    xp: 0,
    coins: 15,
    food: 80,
    clean: 80,
    joy: 70,
    ...Object.fromEntries(Object.values(MINIHRY).map(h => [h.rekord, 0])),
    konzole: 0, // kapesní konzole
    velka: 0, // velké konzole
    velkaHra: '', // klíč rozehrané velké hry
    vycerpan: false,
    items: { maso: 1, obvaz: 1, lektvar: 1 },
    pow: 0,
    arm: 0,
    floor: 1,
    won: false,
    played: 0,
    warn: 0,
    naposled: 0, // kdy hra naposled běžela
    sleep: null,
    wrong: {},
    recent: [],
    stats: [0, 0],
    run: null,
    care: null,
    notice: null,
  };
  s.hp = maxHp(s);
  return s;
};
const maxHp = s => Math.round(KINDS[s.kind].hp + (s.lvl - 1) * 7);
/* postihy začínají pod 50 % a plynule rostou k nule: hlad ubírá útok, špína obranu, nuda obojí; dohromady nejvýš 90 % */
const lack = (v, max) => (v >= 50 ? 0 : (max * (50 - v)) / 50);
const cond = s => 1 - lack(s.food, 0.6) - lack(s.joy, 0.3);
const weak = s => 1 + lack(s.clean, 0.6) + lack(s.joy, 0.3);
const malus = s => {
  const a = Math.round((1 - cond(s)) * 100),
    d = Math.round((weak(s) - 1) * 100),
    w = [s.food < 50 && 'hlad', s.clean < 50 && 'špína', s.joy < 50 && 'nuda'].filter(Boolean).join(', ');
  return a || d
    ? `${w[0].toUpperCase() + w.slice(1)}: ${[a && `útok −${a} %`, d && `zásahy od příšer +${d} %`].filter(Boolean).join(', ')}.`
    : '';
};
const atk = s => (KINDS[s.kind].atk + (s.lvl - 1) * 1.7 + s.pow * 1.5) * cond(s);
const def = s => KINDS[s.kind].def + (s.lvl - 1) * 0.6 + s.arm * 0.8;
const need = s => 25 + s.lvl * 20;
const heal = (s, x) => {
  const o = s.hp;
  s.hp = clamp(Math.round(s.hp + x), 0, maxHp(s));
  return s.hp - o;
};
const tire = (s, f, c) => {
  s.food = clamp(s.food - f, 0, 100);
  s.clean = clamp(s.clean - c, 0, 100);
};
const bored = (s, n) => {
  s.joy = clamp(s.joy - n, 0, 100);
};
const canGo = s =>
  s.food < 20
    ? 'Nejdřív nakrmit, hlad je moc velký.'
    : s.hp < maxHp(s) * 0.3
      ? 'Nejdřív ošetřit, zranění je moc velké.'
      : s.clean < 20
        ? 'Nejdřív umýt, špíny je moc.'
        : s.joy < 20
          ? 'Nejdřív si spolu zahrát, nálada je moc špatná.'
          : '';
/* po prohře klesne sytost, čistota i radost na LOW, takže je před další výpravou nutná celá péče */
const LOW = 15;
/* klesnout jde až na první úroveň; podoba (s.promena) zůstává */
const muzeDolu = s => s.lvl > 1;
/* o úroveň dolů, rozdělané zkušenosti zůstanou ve stejném poměru */
function dolu(s) {
  if (!muzeDolu(s)) return false;
  const p = s.xp / need(s);
  s.lvl--;
  s.xp = Math.floor(p * need(s));
  s.hp = Math.min(s.hp, maxHp(s));
  return true;
}
/* vyčerpání: sytost, čistota i radost na nule najednou stojí jednu úroveň, znovu až po zotavení */
function vycerpani(s) {
  const v = !s.food && !s.clean && !s.joy,
    n = v && !s.vycerpan;
  s.vycerpan = v;
  return n && dolu(s);
}
/* co postavičce nejvíc chybí: ikona ukazatele, který je nejníž a pod polovinou, jinak '' */
const potreba = s =>
  [
    ['srdce', (s.hp / maxHp(s)) * 100],
    ['jidlo', s.food],
    ['kapka', s.clean],
    ['radost', s.joy],
  ]
    .filter(([, v]) => v < 50)
    .sort((a, b) => a[1] - b[1])
    .map(([k]) => k)[0] || '';
function feed(s, meat) {
  if (s.food >= 100) return false;
  if (meat) {
    if (!s.items.maso) return false;
    s.items.maso--;
    s.food = clamp(s.food + 60, 0, 100);
    heal(s, maxHp(s) * 0.15);
  } else s.food = clamp(s.food + 25, 0, 100);
  s.clean = clamp(s.clean - 6, 0, 100);
  return true;
}
function wash(s) {
  if (s.clean >= 100) return false;
  s.clean = 100;
  bored(s, 8);
  return true;
}
function bandage(s) {
  if (!s.items.obvaz || s.hp >= maxHp(s)) return false;
  s.items.obvaz--;
  heal(s, maxHp(s) * 0.5);
  return true;
}
/* vylepšení útoku a obrany: každé další vylepšení je o BAL.cena mincí dražší */
const cena = (s, k) => BAL.cena * (s[k] + 1);
function buy(s, k) {
  if (k === 'pow' || k === 'arm') {
    const c = cena(s, k);
    if (s.coins < c) return false;
    s.coins -= c;
    s[k]++;
    return true;
  }
  if (s.coins < ITEMS[k].c) return false;
  s.coins -= ITEMS[k].c;
  s.items[k]++;
  return true;
}
function gainXp(s, x) {
  let up = 0;
  s.xp += x;
  while (s.xp >= need(s)) {
    s.xp -= need(s);
    s.lvl++;
    up++;
    heal(s, maxHp(s) * 0.35);
  }
  s.promena = Math.max(s.promena, stupen(s.lvl));
  return up;
}

/* ===== Spánek a čas ===== */
function bank(s) {
  if (!s.run) return;
  s.coins += s.run.loot.coins;
  for (const k in s.run.loot.items) s.items[k] += s.run.loot.items[k];
  s.run = null;
}
function goSleep(s, now) {
  bank(s);
  s.care = null;
  s.sleep = now;
  s.sen = hlaska('spanek', s.kind);
}
const napLeft = (s, now) => (s.sleep == null ? 0 : Math.max(0, NAP - (now - s.sleep)));
function wake(s, now) {
  if (s.sleep == null || napLeft(s, now) > 0) return false;
  s.sleep = null;
  s.played = 0;
  s.warn = 0;
  heal(s, maxHp(s) * 0.5);
  s.food = Math.max(Math.min(s.food, 25), s.food - 15);
  return true;
}
/* Přes noc si postavička odpočine sama: je jiný den a hra aspoň po dobu spánku neběžela. */
const presNoc = (s, now) =>
  s.naposled > 0 && now - s.naposled >= NAP && new Date(now).toDateString() !== new Date(s.naposled).toDateString();
/* vrací 'rano' | 'w5' | 'w1' | 'sleep' | '' */
function tick(s, dt, now) {
  const rano = presNoc(s, now);
  s.naposled = now;
  if (s.sleep != null) {
    if (now < s.sleep) s.sleep = now;
    return '';
  }
  if (rano) {
    s.played = s.warn = 0;
    return 'rano';
  }
  s.played += dt;
  if (s.played >= LIMIT) {
    if (s.run && s.run.fight) return '';
    goSleep(s, now);
    return 'sleep';
  }
  const l = LIMIT - s.played;
  if (l <= MIN && s.warn < 2) {
    s.warn = 2;
    return 'w1';
  }
  if (l <= 5 * MIN && s.warn < 1) {
    s.warn = 1;
    return 'w5';
  }
  return '';
}

/* ===== Mapa ===== */
function dist(rooms, from) {
  const d = { [from]: 0 },
    q = [from];
  while (q.length) {
    const a = q.shift();
    for (const b of rooms[a].l)
      if (!(b in d)) {
        d[b] = d[a] + 1;
        q.push(b);
      }
  }
  return d;
}
function makeRun(floor, r) {
  const n = Math.min(13, ri(7, 9, r) + Math.floor(floor / 2)),
    rooms = [{ x: 0, y: 1, t: 'start', done: true, l: [] }],
    at = (x, y) => rooms.findIndex(q => q.x === x && q.y === y);
  const link = (a, b) => {
    rooms[a].l.push(b);
    rooms[b].l.push(a);
  };
  while (rooms.length < n) {
    const a = ri(0, rooms.length - 1, r),
      [dx, dy] = pick(
        [
          [1, 0],
          [1, 0],
          [0, 1],
          [0, -1],
        ],
        r,
      ),
      x = rooms[a].x + dx,
      y = rooms[a].y + dy;
    if (x > 4 || y < 0 || y > 2 || at(x, y) >= 0) continue;
    rooms.push({ x, y, t: 'boj', done: false, l: [] });
    link(a, rooms.length - 1);
  }
  rooms.forEach((q, a) => {
    const b = at(q.x + 1, q.y);
    if (b >= 0 && !q.l.includes(b) && r() < 0.35) link(a, b);
  });
  const d = dist(rooms, 0),
    boss = +Object.keys(d).sort((a, b) => d[b] - d[a])[0];
  rooms[boss].t = 'boss';
  const rest = shuffle(
    rooms.map((_, i) => i).filter(i => i && i !== boss),
    r,
  );
  rooms[rest[0]].t = 'truhla';
  rooms[rest[1]].t = 'ohen';
  if (n > 7) rooms[rest[2]].t = 'truhla';
  return { floor, rooms, at: 0, streak: 0, loot: { coins: 0, items: {} }, fight: null };
}
/* rel = hloubka místnosti 0 až 1; síla plynule roste místnost od místnosti i patro od patra */
function spawn(floor, boss, r, rel = 0) {
  const F = FLOORS[floor - 1],
    k = boss ? F.boss[0] : pick(F.mon, r),
    b = MON[k],
    up = floor > 1 ? BAL.deep : 1,
    pos = boss ? floor - 1 : floor - 1.4 + rel * 0.9;
  return {
    k,
    n: boss ? F.boss[1] : b.n,
    boss,
    rel,
    pw: boss ? 0 : (floor - 1) * 3 + 1 + Math.round(rel * 2),
    heavy: boss || floor > 1,
    max: Math.round(b.hp * BAL.hp * (1 + pos * BAL.hpUp) * up * (boss ? 1.9 : 1)),
    atk: b.atk * (1 + pos * BAL.atkUp) * up * (boss ? 1.15 : 1),
  };
}
const addLoot = (run, k) => (run.loot.items[k] = (run.loot.items[k] || 0) + 1);
function move(s, to, r) {
  const run = s.run;
  if (!run || run.fight || !run.rooms[run.at].l.includes(to)) return null;
  run.at = to;
  tire(s, 2, 2);
  if (vycerpani(s)) run.dolu = true;
  const q = run.rooms[to];
  if (q.done) return { t: 'nic' };
  if (q.t === 'boj' || q.t === 'boss') {
    const d = dist(run.rooms, 0),
      m = spawn(run.floor, q.t === 'boss', r, (d[to] - 1) / Math.max(1, Math.max(...Object.values(d)) - 1));
    run.fight = { m, hp: m.max, charge: 1, guard: 0, wind: false, shield: false, q: null, act: null, fb: null };
    return { t: 'boj' };
  }
  q.done = true;
  if (q.t === 'truhla') {
    const c = ri(8, 14, r) + run.floor * 4,
      k = pick(Object.keys(ITEMS), r);
    run.loot.coins += c;
    addLoot(run, k);
    return { t: 'truhla', c, k };
  }
  return { t: 'ohen', h: heal(s, maxHp(s) * 0.35) };
}

/* ===== Souboj ===== */
/* vyvážení: síla příšer, vliv obrany postavičky, násobek mocné rány, kolik projde při správné a špatné obraně, šance na nápřah;
   hpUp a atkUp = růst zdraví a útoku příšer za každé patro, deep = skok od 2. patra dál, streak = o kolik zesílí útok každá správná odpověď v řadě (nejvýš pětkrát) */
const BAL = {
  atk: 1.6,
  def: 0.6,
  big: 2.6,
  guard: 0.27,
  bad: 0.8,
  wind: 0.4,
  hp: 1.5,
  hpUp: 0.6,
  atkUp: 0.55,
  deep: 1.3,
  streak: 0.2,
  cena: 80,
};
function act(s, a, r) {
  const f = s.run && s.run.fight;
  if (!f || f.q) return null;
  if (a === 'utok' || a === 'obrana' || (a === 'spec' && f.charge >= 3)) {
    f.act = a;
    f.fb = null;
    f.q = nextQ(s, r);
    return [];
  }
  if (a === 'lektvar' && s.items.lektvar > 0 && s.hp < maxHp(s)) {
    s.items.lektvar--;
    const h = heal(s, maxHp(s) * 0.5);
    f.fb = { k: '', t: `Lektvar vrací ${h} zdraví.` };
    return foeTurn(s, r, [{ t: 'heal', n: h }]);
  }
  return null;
}
function answer(s, i, r) {
  const f = s.run && s.run.fight;
  if (!f || !f.q) return null;
  const q = f.q,
    ok = i === q.ok,
    ev = [],
    run = s.run;
  f.q = null;
  mark(s, q, ok, i);
  if (!ok) {
    run.streak = 0;
    if (f.act === 'spec') f.charge = 1;
    if (f.act === 'obrana') f.guard = BAL.bad;
    f.fb = { ...miss(q, i), wait: true };
    return foeTurn(s, r, [{ t: f.act === 'obrana' ? 'bad' : 'miss' }]);
  }
  const bonus = 1 + Math.min(run.streak, 5) * BAL.streak;
  run.streak++;
  if (f.act === 'obrana') {
    f.guard = BAL.guard;
    f.charge = Math.min(3, f.charge + 1);
    f.fb = { k: 'ok', t: 'Správně! Zásah je z velké části vykrytý a schopnost se nabíjí rychleji.' };
    return foeTurn(s, r, [{ t: 'good' }]);
  }
  let mul = 1,
    t = '';
  if (f.act === 'spec') {
    f.charge = -1;
    if (s.kind === 'drak') mul = 2.3;
    if (s.kind === 'golem') {
      mul = 1.4;
      f.shield = true;
      t = ' Štít zastaví příští zásah.';
    }
    if (s.kind === 'vila') {
      mul = 0.8;
      const h = heal(s, maxHp(s) * 0.4);
      ev.push({ t: 'heal', n: h });
      t = ` Zdraví +${h}.`;
    }
  }
  const d = Math.max(1, Math.round(atk(s) * mul * bonus * (0.9 + r() * 0.2)));
  f.hp = Math.max(0, f.hp - d);
  ev.push({ t: 'hit', n: d, spec: f.act === 'spec' });
  f.fb = { k: 'ok', t: `Správně! Zásah za ${d}.${t}` + (run.streak > 1 ? ` Série ${run.streak}.` : '') };
  return f.hp ? foeTurn(s, r, ev) : win(s, r, ev);
}
function foeTurn(s, r, ev) {
  const f = s.run.fight,
    big = !!f.wind;
  let d = Math.max(1, Math.round((f.m.atk * BAL.atk * (0.85 + r() * 0.3) - def(s) * BAL.def) * (big ? BAL.big : 1) * weak(s)));
  if (f.shield) {
    d = 0;
    f.shield = false;
  } else if (f.guard) d = Math.max(1, Math.round(d * f.guard));
  f.guard = 0;
  f.big = big;
  f.wind = !!f.m.heavy && !big && r() < BAL.wind;
  f.charge = Math.min(3, f.charge + 1);
  f.pred = s.hp;
  s.hp = Math.max(0, s.hp - d);
  f.last = d;
  ev.push({ t: 'foe', n: d, big });
  return s.hp ? ev : lose(s, r, ev);
}
const KONZOLE = 0.05; // šance na konzoli u běžné příšery
/* vezme domů konzoli (co = 'konzole' kapesní, nebo 'velka'); každá vystačí na jednu hru a doma se jich může sejít víc */
function vezmi(s, co) {
  s.notice.vyber = false;
  s.notice[co] = ++s[co];
}
function win(s, r, ev) {
  const run = s.run,
    m = run.fight.m,
    c = ri(4, 8, r) + run.floor * 3 + (m.boss ? 20 : Math.round((m.rel || 0) * 4)),
    x = Math.round((10 + run.floor * 7) * (m.boss ? 2.5 : 1));
  const it = m.boss || r() < 0.3 ? pick(Object.keys(ITEMS), r) : null;
  run.loot.coins += c;
  if (it) addLoot(run, it);
  run.rooms[run.at].done = true;
  run.fight = null;
  tire(s, 8, 10);
  bored(s, 10);
  const slabost = vycerpani(s);
  const byl = s.promena,
    up = gainXp(s, x);
  s.notice = { k: 'win', m: m.n, c, x, it, up, lvl: s.lvl, promena: s.promena > byl ? s.promena : 0, slabost };
  if (m.boss) {
    s.notice.boss = run.floor;
    s.notice.first = s.floor === run.floor && !s.won;
    if (run.floor === FLOORS.length) s.won = true;
    s.floor = Math.max(s.floor, Math.min(FLOORS.length, run.floor + 1));
    s.notice.loot = run.loot;
    bank(s);
    /* boss hlídá kapesní konzoli, od 3. patra i velkou; postavička unese jen jednu, tak si hráč vybere */
    if (run.floor > 2 && jeVelka()) s.notice.vyber = true;
    else vezmi(s, 'konzole');
  } else if (run.floor > 1 && r() < KONZOLE)
    /* od 2. patra má konzoli občas i běžná příšera, od 4. patra je to napůl kapesní a velká */
    vezmi(s, run.floor > 3 && jeVelka() && r() < 0.5 ? 'velka' : 'konzole');
  ev.push({ t: 'win' });
  return ev;
}
/* co by příště pomohlo; volá se dřív, než prohra shodí péči */
const radaPoProhre = (s, f) =>
  f.big && f.act !== 'obrana' ? 'sila' : weak(s) > 1.1 ? 'pece' : s.items.lektvar ? 'lektvar' : 'zdravi';
function lose(s, r, ev) {
  const run = s.run,
    f = run.fight,
    L = run.loot,
    boj = {
      dobre: !!f.fb && f.fb.k === 'ok',
      ubral: f.last,
      zbylo: f.pred,
      silny: f.big,
      kousek: f.hp <= f.m.max * 0.35 ? f.hp : 0,
      rada: radaPoProhre(s, f),
    },
    c = Math.ceil(L.coins / 2);
  L.coins -= c;
  const all = shuffle(
      Object.keys(L.items).flatMap(k => Array(L.items[k]).fill(k)),
      r,
    ),
    lost = all.slice(0, Math.floor(all.length / 2));
  lost.forEach(k => L.items[k]--);
  s.notice = { k: 'lose', ...boj, m: run.fight.m.n, c, lost, fb: run.fight.fb };
  s.notice.dolu = run.fight.m.boss && dolu(s);
  s.notice.lvl = s.lvl;
  s.hp = Math.max(1, Math.round((maxHp(s) * LOW) / 100));
  for (const k of ['food', 'clean', 'joy']) s[k] = Math.min(s[k], LOW);
  bank(s);
  ev.push({ t: 'lose' });
  return ev;
}

/* ===== Uložení ===== */
function validate(s) {
  if (!s || s.v !== 1 || !KINDS[s.kind] || typeof s.name !== 'string') return null;
  delete s.grade;
  delete s.shoda;
  /* starší uložené hry měly nejvýš jednu konzoli (ano/ne) a k ní baterie */
  if ('baterie' in s) {
    if (!s.baterie) s.konzole = 0;
    delete s.baterie;
  }
  s.konzole = s.konzole === true ? 1 : Number.isInteger(s.konzole) && s.konzole > 0 ? s.konzole : 0;
  if (!(Number.isInteger(s.velka) && s.velka >= 0)) s.velka = 0;
  if (!(MINIHRY[s.velkaHra] && MINIHRY[s.velkaHra].velka)) s.velkaHra = '';
  const b = fresh(s.name, s.kind);
  for (const k in b)
    if (b[k] !== null && (typeof s[k] !== typeof b[k] || s[k] === null || (typeof b[k] === 'number' && !isFinite(s[k]))))
      s[k] = b[k];
  for (const k in ITEMS) if (!(s.items[k] >= 0)) s.items[k] = 0;
  if (!Array.isArray(s.recent)) s.recent = [];
  if (!Array.isArray(s.stats)) s.stats = [0, 0];
  s.lvl = Math.max(1, Math.floor(s.lvl));
  s.promena = clamp(Math.floor(s.promena), stupen(s.lvl), PROMENY.length);
  s.floor = clamp(Math.floor(s.floor), 1, FLOORS.length);
  /* kdo už hru dohrál, tomu se nově přidané patro rovnou otevře */
  if (s.won && s.floor < FLOORS.length) {
    s.floor++;
    s.won = false;
  }
  s.hp = clamp(s.hp, 1, maxHp(s));
  if (s.sleep != null && !isFinite(s.sleep)) s.sleep = null;
  if (
    s.run &&
    !(Array.isArray(s.run.rooms) && s.run.rooms[s.run.at] && s.run.loot && s.run.loot.items && FLOORS[s.run.floor - 1])
  )
    s.run = null;
  return s;
}
let S = null,
  canSave = true;
const read = () => {
  try {
    return validate(JSON.parse(localStorage.getItem(KEY)));
  } catch (e) {
    return null;
  }
};
const save = () => {
  if (!S) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    canSave = true;
  } catch (e) {
    canSave = false;
  }
};
