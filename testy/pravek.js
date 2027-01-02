const out = [];
let pass = 0;
const T = (n, c) => {
  if (!c) out.push('FAIL ' + n);
  else pass++;
};
window.onerror = (m, s, l) => {
  out.push('ERR ' + m + ' ' + l);
};
try {
  const H = HRA,
    R = Math.random;
  const run = (bot, max = 60 * 600) => {
    const g = H.newPravek();
    g.phase = 'run';
    while (g.phase === 'run' && g.n < max) {
      bot(g);
      g.ev = [];
      H.pStep(g, R);
      if (!(
        g.x >= 8 &&
        g.x <= 376 &&
        g.y <= 114 &&
        g.y > -20 &&
        g.zivot <= 5 &&
        g.mon.length <= 10 &&
        g.mon.every(m => isFinite(m.x + m.y) && m.y < 150)
      ))
        T('meze', false);
    }
    return g;
  };
  const near = g =>
    g.mon.slice().sort((a, b) => Math.abs(a.x - g.x) + Math.abs(a.y - g.y) - Math.abs(b.x - g.x) - Math.abs(b.y - g.y))[0];
  /* hráč, který reaguje se zpožděním z a mine se úderem s pravděpodobností p */
  const hrac = (z, p) => g => {
    if (g.n % z) return;
    g.kl = {};
    const m = near(g);
    if (!m) return;
    const dx = m.x - g.x,
      ax = Math.abs(dx),
      dy = m.y - g.y;
    if (m.k === 'dino' && m.utok && ax < 90) {
      g.kl[dx > 0 ? 'vlevo' : 'vpravo'] = true;
      if (R() < 0.5) H.skok(g);
    } else if (ax < 34 && Math.abs(dy) < 26) {
      if (Math.sign(dx) !== g.dir && !g.uder) g.kl[dx > 0 ? 'vpravo' : 'vlevo'] = true;
      else if (R() > p) H.uder(g);
      if (ax < 16 && R() < 0.3) H.skok(g);
    } else if (g.jidlo[0] && g.zivot < 5) g.kl[g.jidlo[0].x > g.x ? 'vpravo' : 'vlevo'] = true;
  };
  const bots = {
    nic: () => {},
    'jen mlátí': g => {
      if (R() < 0.05) H.uder(g);
    },
    'jen skáče': g => {
      const m = near(g);
      g.kl = {};
      if (m) g.kl[m.x > g.x ? 'vpravo' : 'vlevo'] = true;
      H.skok(g);
    },
    dítě: hrac(24, 0.5),
    průměrně: hrac(14, 0.3),
    šikovně: hrac(7, 0.1),
  };
  for (const b in bots) {
    let t = 0,
      s = 0,
      mx = 0,
      ko = 0;
    const N = 60;
    for (let i = 0; i < N; i++) {
      const g = run(bots[b]);
      t += g.n / 60;
      s += g.score;
      ko += g.kolo;
      mx = Math.max(mx, g.n / 60);
      T('konec ' + b, g.phase === 'over');
    }
    out.push(
      `pravěk ${b}: přežije ${(t / N).toFixed(0)} s (nejvíc ${mx.toFixed(0)}), bodů ${(s / N).toFixed(0)}, kolo ${(ko / N).toFixed(1)}`,
    );
  }
  /* na každou plošinku jde vyskočit: z ní nebo ze země je nejvýš o výšku skoku */
  {
    const g = H.newPravek();
    g.phase = 'run';
    g.spawn = 1e9;
    H.pStep(g, R);
    H.skok(g);
    let min = 999;
    for (let i = 0; i < 60; i++) {
      H.pStep(g, R);
      min = Math.min(min, g.y);
    }
    const vys = 114 - min;
    out.push('skok do výšky ' + vys.toFixed(0));
    H.PLOS.forEach(([x, y]) =>
      T(
        'plošinka ' + x,
        [114, ...H.PLOS.map(p => p[1])].some(q => q > y && q - y < vys - 2),
      ),
    );
  }
  /* stát se dá i na plošince, příšery tam vyskočí */
  {
    let t = 0;
    for (let i = 0; i < 30; i++) {
      const g = H.newPravek();
      g.phase = 'run';
      g.x = 122;
      g.y = 61;
      while (g.phase === 'run' && g.n < 60 * 300) H.pStep(g, R);
      t += g.n / 60;
      T('na plošince se nedá schovat', g.phase === 'over');
    }
    out.push('schovaný na plošince přežije ' + (t / 30).toFixed(0) + ' s');
  }
  /* skok na hlavu, série, vejce, dinosaurus, kameny */
  {
    const nov = () => {
        const g = H.newPravek();
        g.phase = 'run';
        g.spawn = g.ovoceZa = g.vejceZa = g.dinoZa = 1e9;
        H.pStep(g, R);
        return g;
      },
      k = (g, n) => {
        for (let i = 0; i < n; i++) {
          g.ev = [];
          H.pStep(g, R);
        }
      },
      foe = (g, k, x, y, hp) => ({
        k,
        x,
        y,
        vy: 0,
        dir: 1,
        hp,
        max: hp,
        v: 0,
        t: 1,
        odraz: 0,
        zasah: 0,
        cas: 1e9,
        utok: 0,
        dech: 0,
      });
    let g = nov();
    g.x = 155;
    g.mon = [foe(g, 'sliz', g.x, 114, 1)];
    g.y = 80;
    g.vy = 1;
    g.stoji = false;
    k(g, 20);
    T('skok na hlavu', !g.mon.length && g.score === 5 && g.zivot === 5);
    g.mon = [foe(g, 'krysa', g.x + 20, 114, 1)];
    g.y = 114;
    g.vy = 0;
    g.dir = 1;
    g.uder = 0;
    g.cekej = 0;
    g.score = 0;
    H.uder(g);
    k(g, 14);
    T('série násobí', g.score >= 10 && g.combo === 2);
    for (const [i, co] of [
      [0, 'obri'],
      [1, 'hvezda'],
    ]) {
      g = nov();
      g.jidlo = [{ k: 'vejce', x: g.x, y: 114, vy: 0, t: 99 }];
      H.pStep(g, () => i / 3 + 0.01);
      T('vejce ' + co, g[co] > 0);
    }
    g.mon = [foe(g, 'krysa', g.x + 8, 114, 1)];
    k(g, 3);
    T('hvězda chrání', !g.mon.length && g.zivot === 5);
    g = nov();
    g.dinoZa = 1;
    k(g, 2);
    T('dinosaurus přijde', g.mon.length === 1 && g.mon[0].k === 'dino' && g.mon[0].hp === 7);
    g.mon[0].hp = 1;
    Object.assign(g.mon[0], { x: g.x + 24 });
    g.dir = 1;
    H.uder(g);
    k(g, 14);
    T('další kolo', g.kolo === 2 && g.score >= 50 && g.jidlo.length >= 1);
    g.sopkaZa = 1;
    g.mon = [];
    k(g, 1);
    const kam = g.kameny.length;
    k(g, 200);
    T('kameny', kam === 3 && !g.kameny.length);
  }
  /* jak často má konzoli běžná příšera a boss */
  {
    const sance = (fl, t, ma) => {
      let n = 0;
      const N = t === 'boss' ? 60 : 3000;
      for (let i = 0; i < N; i++) {
        const s = H.fresh('a', 'drak');
        s.konzole = ma ? 2 : 0;
        s.run = H.makeRun(fl, R);
        const k = s.run.rooms.findIndex(q => q.t === t);
        s.run.at = s.run.rooms[k].l[0];
        H.move(s, k, R);
        s.run.fight.hp = 1;
        H.act(s, 'utok', R);
        H.answer(s, s.run.fight.q.ok, R);
        if (s.notice.konzole) {
          n++;
          T('konzole přibude', s.konzole === (ma ? 3 : 1) && s.notice.konzole === s.konzole);
        } else T('konzole nepřibude', s.konzole === (ma ? 2 : 0));
      }
      return n / N;
    };
    const a = sance(1, 'boj', false),
      b = sance(2, 'boj', false),
      c = sance(1, 'boss', false),
      d = sance(3, 'boj', true),
      e = sance(1, 'boss', true);
    out.push(`konzole: 1. patro ${a * 100} %, 2. patro ${(b * 100).toFixed(1)} %, boss ${c * 100} %`);
    T('konzole šance', a === 0 && b > 0.03 && b < 0.07 && c === 1 && d > 0.03 && d < 0.07 && e === 1);
  }
  /* velká konzole: bez velké hry ve hře není, s ní se po bossovi od 3. patra vybírá */
  {
    const souboj = (fl, t) => {
      const s = H.fresh('a', 'drak');
      s.run = H.makeRun(fl, R);
      const k = s.run.rooms.findIndex(q => q.t === t);
      s.run.at = s.run.rooms[k].l[0];
      H.move(s, k, R);
      s.run.fight.hp = 1;
      H.act(s, 'utok', R);
      H.answer(s, s.run.fight.q.ok, R);
      return s;
    };
    const kolik = (fl, n) => {
      const c = { konzole: 0, velka: 0 };
      for (let i = 0; i < n; i++) {
        const s = souboj(fl, 'boj');
        c.konzole += s.konzole;
        c.velka += s.velka;
      }
      return c;
    };
    const { letoun, vez, runa } = H.MINIHRY;
    delete H.MINIHRY.letoun;
    delete H.MINIHRY.vez;
    delete H.MINIHRY.runa;
    const b = souboj(5, 'boss');
    T('bez velké hry bez výběru', !b.notice.vyber && b.konzole === 1 && !b.velka && !kolik(4, 800).velka);
    Object.assign(H.MINIHRY, { letoun, vez, runa });
    T('2. patro bez výběru', souboj(2, 'boss').konzole === 1);
    for (const fl of [3, 4, 5])
      for (const co of ['konzole', 'velka']) {
        const s = H.validate(JSON.parse(JSON.stringify(souboj(fl, 'boss'))));
        T('čeká na výběr', s.notice.vyber && !s.konzole && !s.velka);
        H.S = s;
        H.render();
        const tl = a => document.querySelector(`#panel [data-a="${a}"]`);
        H.doAct('ok');
        T('výběr nejde přeskočit', H.S.notice && !tl('ok'));
        tl('vezmi:' + co).click();
        H.doAct('vezmi:konzole');
        H.doAct('vezmi:velka');
        T('jen jedna ' + co, H.S.konzole + H.S.velka === 1 && H.S[co] === 1 && !!tl('ok'));
        tl('ok').click();
        H.doAct('games');
        T('v nabídce ' + co, !!tl('play:letoun') === (co === 'velka') && !!tl('play:pravek') === (co === 'konzole'));
      }
    T('3. patro u příšer jen kapesní', !kolik(3, 800).velka);
    const c = kolik(4, 3000);
    T('4. patro obojí', c.konzole > 35 && c.velka > 35 && c.konzole + c.velka < 210);
    /* velká hra: konzole se spotřebuje při spuštění, rozehraná počká, po konci je potřeba nová */
    {
      const okno = () => document.getElementById('velka'),
        zprava = (data, source = H.velkaOkno.ram.contentWindow) => dispatchEvent(new MessageEvent('message', { data, source }));
      H.S = H.fresh('a', 'drak');
      H.doAct('play:letoun');
      T('bez konzole nejde', !H.velkaOkno && okno().hidden);
      H.S.velka = 2;
      H.S.joy = 20;
      H.doAct('play:letoun');
      T(
        'spuštěno',
        H.S.velka === 1 && H.S.velkaHra === 'letoun' && !okno().hidden && okno().querySelectorAll('iframe').length === 1,
      );
      document.getElementById('velkaDomu').click();
      T('počká u televize', /počká u televize/.test(document.getElementById('toast').textContent));
      T('přerušeno', okno().hidden && !okno().querySelector('iframe') && H.S.velkaHra === 'letoun' && H.S.joy === 20);
      H.S = H.validate(JSON.parse(JSON.stringify(H.S)));
      H.doAct('games');
      T('čeká rozehraná', /čeká rozehraná/.test(document.getElementById('panel').innerText));
      H.doAct('play:letoun');
      T('pokračování nic nestojí', H.S.velka === 1 && H.S.velkaHra === 'letoun');
      zprava({ letoun: 'konec', mise: 9 }, window);
      T('cizí zpráva nic', H.S.velkaHra === 'letoun');
      zprava({ letoun: 'konec', mise: 1620 });
      zprava({ letoun: 'konec', mise: 9 });
      T('konec se počítá jednou', H.S.velkaHra === '' && H.S.best6 === 1620 && H.S.joy === 45 && !okno().hidden);
      zprava({ letoun: 'domu' });
      T('zavřeno', okno().hidden && !H.velkaOkno && H.S.velka === 1);
      H.doAct('play:letoun');
      T('další hra stojí další konzoli', H.S.velka === 0 && H.S.velkaHra === 'letoun');
      document.getElementById('velkaDomu').click();
      /* Věž: jinou velkou hru rozehraná nepustí, výsledkem je patro */
      H.S.velka = 1;
      H.doAct('play:vez');
      T('rozehraná jinou nepustí', !H.velkaOkno && H.S.velka === 1);
      H.S.velkaHra = '';
      H.S.joy = 20;
      H.doAct('play:vez');
      T('věž spuštěn', H.S.velkaHra === 'vez' && H.S.velka === 0);
      zprava({ letoun: 'konec', mise: 5 });
      T('zpráva jiné hry nic', H.S.velkaHra === 'vez');
      zprava({ vez: 'konec', mise: 37 });
      T('věž: patro a radost', H.S.velkaHra === '' && H.S.best7 === 37 && H.S.best6 === 1620 && H.S.joy === 45);
      zprava({ vez: 'domu' });
      T('věž: výsledek', /37\. patro\. Radost/.test(document.getElementById('toast').textContent));
      /* Runa: dostane druh postavičky a obrázek se čtyřmi výrazy, výsledkem je skóre */
      H.S.velka = 1;
      H.S.joy = 20;
      H.doAct('play:runa');
      T(
        'runa: postavička',
        okno()
          .querySelector('iframe')
          .src.includes('&kdo=' + H.S.kind) && vyrazy().width === vyrazy().height * 4,
      );
      zprava({ runa: 'konec', mise: 4100 });
      T('runa: skóre a radost', H.S.velkaHra === '' && H.S.best8 === 4100 && H.S.joy === 40);
      zprava({ runa: 'domu' });
      T('neznámá rozehraná', H.validate({ ...JSON.parse(JSON.stringify(H.S)), velkaHra: 'nic' }).velkaHra === '');
    }
    H.S = null;
  }
  const s = H.fresh('a', 'drak');
  T('na začátku bez konzole', !s.konzole && !s.velka);
  T('špatně uložená velká', H.validate({ ...JSON.parse(JSON.stringify(s)), velka: -3 }).velka === 0);
  const o = JSON.parse(JSON.stringify(s));
  delete o.konzole;
  delete o.best3;
  const v = H.validate(o);
  T('starý postup', v.konzole === 0 && v.best3 === 0);
  for (const [a, b] of [
    [true, 1],
    [false, 0],
    [3, 3],
    [-2, 0],
    ['x', 0],
    [null, 0],
  ])
    T('uložená konzole ' + a, H.validate({ ...JSON.parse(JSON.stringify(s)), konzole: a }).konzole === b);
  for (const [b, k] of [
    [0, false],
    [2, true],
  ]) {
    const v = H.validate({ ...JSON.parse(JSON.stringify(s)), konzole: true, baterie: b });
    T('uložená hra s bateriemi ' + b, v.konzole === +k && !('baterie' in v));
  }
} catch (e) {
  out.push('EXC ' + e.stack);
}
document.body.innerHTML = '<pre>PASS ' + pass + '\n' + [...new Set(out)].slice(0, 40).join('\n').replace(/</g, '&lt;') + '</pre>';
