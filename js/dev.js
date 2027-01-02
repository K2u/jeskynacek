'use strict';
/* ===== Zkušební režim: adresa hry s ?dev na konci =====
   Pod hrou jsou tlačítka, která hru rovnou přepnou do zvolené situace.
   Ukládá se zvlášť (viz KEY v zaklad.js), takže skutečný postup zůstane, jak je.
   Nové tlačítko: přidej do některé skupiny [nápis, co se má stát]. */
if (DEV) {
  let dalsi = 0; // kolikátý nápad postavičky je na řadě
  const domu = () => {
    game = null;
    cv.classList.remove('fly');
    S.run = S.care = S.notice = S.sleep = null;
    view = 'home';
  };
  const plno = () => {
    S.food = S.clean = S.joy = 100;
    S.hp = maxHp(S);
  };
  const uroven = n => {
    S.lvl = n;
    S.promena = stupen(n);
    S.xp = 0;
    S.hp = maxHp(S);
  };
  const pece = n => {
    S.food = S.clean = S.joy = n;
  };
  /* postaví postavičku do sousední místnosti a vejde */
  const souboj = (patro, t) => {
    domu();
    plno();
    S.floor = Math.max(S.floor, patro);
    let i = -1;
    while (i < 0) {
      S.run = makeRun(patro, Math.random);
      i = S.run.rooms.findIndex(q => q.t === t);
    }
    S.run.at = S.run.rooms[i].l[0];
    move(S, i, Math.random);
  };
  const boj = () => (S.run && S.run.fight) || void toast('Nejdřív začni souboj.');
  const odpovez = dobre => {
    const f = S.run && S.run.fight,
      q = (f && f.q) || (S.care && S.care.q);
    if (!q) return toast('Teď není žádná úloha.');
    doAct((f && f.q ? 'ans:' : 'care:') + (dobre ? q.ok : (q.ok + 1) % q.opts.length));
  };
  const SKUPINY = {
    Postavička: [
      ...Object.keys(KINDS).map(k => [
        KINDS[k].n,
        () => {
          S.kind = k;
          S.hp = maxHp(S);
        },
      ]),
      ...[1, ...PROMENY].map(n => ['Úroveň ' + n, () => uroven(n)]),
      [
        'Těsně před proměnou',
        () => {
          uroven((PROMENY.find(x => x > S.lvl) || PROMENY[0]) - 1);
          S.xp = need(S) - 1;
        },
      ],
    ],
    Péče: [
      ['Vše na 100 %', plno],
      [
        'Vše na 15 %',
        () => {
          pece(15);
          S.hp = Math.round(maxHp(S) * 0.15);
        },
      ],
      ['Vyčerpaná, vše na 0 %', () => pece(0)],
      [
        '+500 mincí',
        () => {
          S.coins += 500;
        },
      ],
      [
        'Od každého 5 věcí',
        () => {
          for (const k in ITEMS) S.items[k] = 5;
        },
      ],
    ],
    Jeskyně: [
      [
        'Otevřít všechna patra',
        () => {
          S.floor = FLOORS.length;
        },
      ],
      ...FLOORS.flatMap((f, i) => [
        [i + 1 + '. patro: příšera', () => souboj(i + 1, 'boj')],
        [i + 1 + '. patro: boss', () => souboj(i + 1, 'boss')],
      ]),
    ],
    'Souboj a úlohy': [
      ['Odpovědět správně', () => odpovez(true)],
      ['Odpovědět špatně', () => odpovez(false)],
      [
        'Příšera má 1 zdraví',
        () => {
          const f = boj();
          if (f) f.hp = 1;
        },
      ],
      [
        'Já mám 1 zdraví',
        () => {
          S.hp = 1;
        },
      ],
      [
        'Nabít schopnost',
        () => {
          const f = boj();
          if (f) f.charge = 3;
        },
      ],
    ],
    Minihry: [
      ...Object.keys(MINIHRY).map(k => [
        MINIHRY[k].n,
        () => {
          domu();
          if (MINIHRY[k].velka) {
            if (!S.velka) S.velka = 1;
          } else if (MINIHRY[k].objevena && !S.konzole) S.konzole = 1;
          doAct('play:' + k);
        },
      ]),
      [
        'Pravěk: hned dinosaurus',
        () => {
          domu();
          if (!S.konzole) S.konzole = 1;
          doAct('play:pravek');
          game.dinoZa = 60;
        },
      ],
      [
        '+1 konzole',
        () => {
          S.konzole++;
        },
      ],
      [
        '+1 velká konzole',
        () => {
          S.velka++;
        },
      ],
      [
        'Výběr konzole',
        () => {
          domu();
          S.notice = { k: 'win', m: 'Boss', c: 30, x: 70, boss: 3, loot: { coins: 30, items: {} }, vyber: true };
        },
      ],
    ],
    'Domeček a okno': [
      ...[
        ['Ráno', 0],
        ['Poledne', 15],
        ['Stmívá se', 25.5],
        ['Noc, za minutu spí', 29],
      ].map(([n, m]) => [
        n,
        () => {
          domu();
          S.played = m * MIN;
          S.warn = m < 25 ? 0 : m < 29 ? 1 : 2;
        },
      ]),
      [
        'Sněží',
        () => {
          zkusDatum = new Date(2027, 0, 1);
          while (!obloha(0, zkusDatum).snezi) zkusDatum.setDate(zkusDatum.getDate() + 1);
        },
      ],
      [
        'Skutečné počasí',
        () => {
          zkusDatum = null;
        },
      ],
      [
        'Předvede souboj s bossem',
        () => {
          domu();
          if (still.matches) return toast('V zařízení jsou vypnuté animace, postavička proto stojí.');
          S.predvede = (S.predvede % FLOORS.length) + 1;
          dojdi('loznice');
          vyrus();
          klid = 120;
        },
      ],
      [
        'Příběh',
        () => {
          domu();
          if (still.matches) return toast('V zařízení jsou vypnuté animace, postavička proto stojí.');
          const [p, co] = [
            ['kuchyn', 'hrnec'],
            ['koupelna', 'kachna'],
            ['loznice', 'okno'],
          ][dalsi++ % 3];
          jdi(p);
          klid = 0;
          napadlo(NAPADY[p].find(q => q.co === co));
          sance = 1;
        },
      ],
      [
        'Ať si něco dělá',
        () => {
          domu();
          if (still.matches) return toast('V zařízení jsou vypnuté animace, postavička proto stojí.');
          const vse = Object.entries(NAPADY).flatMap(([p, n]) => n.filter(q => q.co !== 'jinam').map(q => [p, q])),
            [p, q] = vse[dalsi++ % vse.length];
          jdi(p);
          klid = 0;
          napadlo(q);
        },
      ],
    ],
    Spánek: [
      [
        'Zbývaly 3 minuty a přišlo ráno',
        () => {
          domu();
          S.played = LIMIT - 3 * MIN;
          S.naposled = Date.now() - 24 * 60 * MIN;
        },
      ],
      [
        'Spát za 5 sekund',
        () => {
          S.played = LIMIT - 5000;
          S.warn = 2;
        },
      ],
      [
        'Hned se vyspat',
        () => {
          if (S.sleep == null) return toast('Postavička nespí.');
          S.sleep = Date.now() - NAP;
        },
      ],
    ],
  };
  const box = document.createElement('section');
  box.id = 'dev';
  box.innerHTML =
    '<h2>Zkušební režim</h2><p>Ukládá se zvlášť, skutečný postup se nezmění.</p>' +
    Object.entries(SKUPINY)
      .map(
        ([n, t]) =>
          `<h3>${n}</h3><div>${t.map(([p], i) => `<button type="button" class="b" data-dev="${n}:${i}">${p}</button>`).join('')}</div>`,
      )
      .join('');
  document.querySelector('main').append(box);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-dev]');
    if (!b) return;
    b.blur();
    if (!S) S = fresh('Zkouška', draft.kind);
    const [n, i] = b.dataset.dev.split(':');
    SKUPINY[n][i][1]();
    save();
    render();
    $('stage').scrollIntoView({ block: 'nearest' });
  });
}
