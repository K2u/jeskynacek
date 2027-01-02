const out = [];
const T = (n, c) => {
  if (!c) out.push('FAIL ' + n);
  else pass++;
};
let pass = 0;
window.onerror = (m, s, l) => {
  out.push('ERR ' + m + ' ' + l);
};
try {
  const H = HRA,
    R = Math.random;
  // math
  for (const g of [1, 2, 3])
    for (let i = 0; i < 8000; i++) {
      const id = H.mathId(g, R),
        q = H.mathQ(id, R),
        r = eval(id);
      const lim = [0, 20, 100, 1000][g];
      if (!(
        q.opts.length === 4 &&
        new Set(q.opts).size === 4 &&
        +q.opts[q.ok] === r &&
        r >= 0 &&
        r <= lim &&
        q.opts.every(o => +o >= 0) &&
        id.match(/\d+/g).every(x => +x <= lim)
      ))
        T('math ' + g + ' ' + id + ' ' + q.opts, false);
    }
  T('math', true);
  const seen = new Set();
  H.BANK.forEach(e => {
    const f = H.forms(e.t);
    T(
      'bank ' + e.t,
      f.length === 2 ** (e.t.split('[').length - 1) && new Set(f).size === f.length && !/[[\]|]/.test(f.join('')) && e.rule,
    );
    T('dup ' + f[0], !seen.has(f[0]));
    seen.add(f[0]);
  });
  out.push('bank ' + H.BANK.length + ' g1/2/3 ' + [1, 2, 3].map(g => H.BANK.filter(e => e.g === g).length));
  // mix
  {
    const s = H.fresh('a', 'drak');
    let prev,
      c = 0,
      cg = [0, 0, 0, 0],
      N = 20000;
    for (let i = 0; i < N; i++) {
      const q = H.nextQ(s, R);
      if (q.id === prev) T('repeat', false);
      prev = q.id;
      H.mark(s, q, true);
      if (q.id[0] === 'c') {
        c++;
        cg[H.BANK.find(e => 'c:' + e.t === q.id).g]++;
      }
    }
    out.push('čeština ' + (c / N).toFixed(2) + ' podíl tříd ' + cg.map(x => (x / c).toFixed(2)));
    T('stará volba shody zmizí', !('shoda' in H.validate({ ...JSON.parse(JSON.stringify(H.fresh('a', 'drak'))), shoda: false })));
    const o = JSON.parse(JSON.stringify(H.fresh('b', 'vila')));
    o.grade = 1;
    o.coins = 99;
    o.wrong = { '7*8': { n: 2, g: 3 } };
    const v = H.validate(o);
    T('starý postup', v && v.coins === 99 && v.wrong['7*8']);
  }
  {
    const q = H.build('c:[ú|ů]ra[z|s]', R);
    out.push('úraz: ' + q.opts + ' | správně ' + q.opts[q.ok]);
    T('uraz', q.opts[q.ok] === 'úraz' && q.opts.length === 4);
  }
  H.BANK.filter(e => H.forms(e.t).length === 4).forEach(e => out.push(H.forms(e.t) + ' | ' + e.g + ' | ' + e.rule));
  {
    for (const v of [0, 3, 10]) {
      const s = H.fresh('a', 'drak');
      s.food = s.clean = s.joy = v;
      s.hp = 1;
      s.items = { maso: 0, obvaz: 0, lektvar: 0 };
      s.coins = 0;
      const log = [];
      let n = 0,
        m;
      while ((m = H.canGo(s)) && n++ < 60) {
        if (/nakrmit/.test(m)) {
          log.push('jídlo');
          H.feed(s, false);
        } else if (/ošetřit/.test(m)) {
          log.push('obklad');
          H.heal(s, H.maxHp(s) * 0.2);
        } else if (/umýt/.test(m)) {
          log.push('mytí');
          H.wash(s);
        } else {
          log.push('hra');
          H.reward(s, { type: 'let', score: 1 });
        }
      }
      T('péče po prohře ' + v, !H.canGo(s) && log.includes('mytí') && log.includes('hra') && log.includes('jídlo'));
      out.unshift('po prohře z ' + v + ': ' + log.join(', ') + ' → ' + [s.food, s.clean, s.joy]);
    }
  }
  // ctverice
  const GOOD = new Set(H.BANK.map(x => H.forms(x.t)[0])),
    BAD = new Set(H.BANK.flatMap(x => H.forms(x.t).slice(1)));
  {
    const by = {};
    H.BANK.forEach(e => {
      const k = H.kindOf(e);
      if (!k) return;
      by[k] = (by[k] || 0) + 1;
      T('zásoba ' + e.t + ' ' + H.poolOf(e).length, H.poolOf(e).length >= 5);
      for (const typ of ['zle', 'dobre'])
        for (let n = 0; n < 25; n++) {
          const q = H.czQ(e.t, R, typ),
            good = q.opts.map(o => GOOD.has(o)),
            bad = q.opts.map(o => BAD.has(o));
          const w = typ === 'zle';
          if (!(
            q.opts.length === 4 &&
            new Set(q.opts).size === 4 &&
            q.opts.every((o, i) => good[i] !== bad[i] && good[i] === ((i === q.ok) !== w)) &&
            q.opts.every((o, i) => i === q.ok || (H.miss(q, i).rule && H.miss(q, i).t.includes(H.forms(e.t)[0])))
          ))
            T(typ + ' ' + q.opts, false);
        }
    });
    T('ctverice', true);
    out.push('druhy ' + JSON.stringify(by));
    const s = H.fresh('a', 'drak'),
      c = {};
    let g = 0,
      m = 0;
    for (let i = 0; i < 20000; i++) {
      const q = H.nextQ(s, R);
      H.mark(s, q, true);
      if (q.num) continue;
      m++;
      const k = !q.tips ? q.opts.length : q.zle ? 'zle' : 'dobre';
      c[k] = (c[k] || 0) + 1;
      g += 1 / q.opts.length;
    }
    out.push('typy ' + JSON.stringify(c) + ' hádáním ' + (g / m).toFixed(3));
    const q = H.czQ('jaz[y|i]k', R, 'dobre'),
      b = (q.ok + 1) % 4;
    H.mark(s, q, false, b);
    T('vrací se slovo s chybou', !!s.wrong[q.tips[b].id] && !s.wrong[q.id]);

    for (const [t, k] of [
      ['jaz[y|i]k', 'zle'],
      ['jaz[y|i]k', 'dobre'],
      ['ob[je|ě]zd', 'zle'],
      ['Koťata pil[a|y] mléko.', 'dobre'],
      ['du[b|p]', 'zle'],
    ]) {
      const q = H.czQ(t, R, k);
      out.push(q.text + ' ' + q.opts.join(' / ') + ' >> ' + H.miss(q, (q.ok + 1) % 4).t);
    }
  }
  // sleep
  {
    let s = H.fresh('a', 'drak', 2),
      t = 1e12;
    s.played = H.LIMIT - 2000;
    s.warn = 2;
    T('29:59', H.tick(s, 1000, t) === '' && s.sleep == null);
    T('30:00', H.tick(s, 1000, t) === 'sleep' && s.sleep === t);
    T('29:59 spánku', !H.wake({ ...s }, t + 30 * 60000 - 1000));
    T('těsně před koncem spánku', !H.wake(s, t + H.NAP - 1000));
    T('konec spánku', H.wake(s, t + H.NAP) && s.played === 0 && s.sleep == null);
    s.played = H.LIMIT - 5 * 60000 - 500;
    T('w5', H.tick(s, 1000, t) === 'w5');
    s.played = H.LIMIT - 60500;
    T('w1', H.tick(s, 1000, t) === 'w1');
    s.run = H.makeRun(1, R);
    s.run.fight = {};
    s.run.loot.coins = 7;
    const c = s.coins;
    s.played = H.LIMIT;
    T('fight waits', H.tick(s, 1000, t) === '' && s.sleep == null);
    s.run.fight = null;
    T('then', H.tick(s, 1000, t) === 'sleep' && s.coins === c + 7 && !s.run);
  }
  // přes noc se čas do spánku vynuluje
  {
    const den = (d, h, m = 0) => +new Date(2027, 0, d, h, m),
      po = (od, kdy, jine = {}) => {
        const s = { ...H.fresh('a', 'drak'), played: H.LIMIT - 3 * 60000, warn: 1, naposled: od, ...jine };
        return [H.tick(s, 1000, kdy), s.played, s.warn, s.naposled === kdy].join();
      },
      zbyva = ',' + (H.LIMIT - 3 * 60000 + 1000) + ',1,true';
    T('ráno celý čas', po(den(5, 19), den(6, 7)) === ',1000,0,true');
    T('týž den zůstane', po(den(5, 7), den(5, 19)) === zbyva);
    T('o půlnoci znovu', po(+new Date(2027, 0, 5, 23, 59, 59), den(6, 0)) === ',1000,0,true');
    T('starší uložená hra', po(0, den(6, 7)) === zbyva);
    T('spící ráno jen spí', po(den(5, 19), den(6, 7), { sleep: den(5, 19) }) === ',' + (H.LIMIT - 3 * 60000) + ',1,true');
  }
  // maps
  for (let i = 0; i < 3000; i++) {
    const r = H.makeRun(1 + (i % 5), R),
      d = H.dist(r.rooms, 0);
    if (
      Object.keys(d).length !== r.rooms.length ||
      r.rooms.length < 7 ||
      r.rooms.length > 11 ||
      r.rooms.filter(q => q.t === 'boss').length !== 1
    )
      T('map', false);
    // bez bosse je vše dosažitelné
    const b = r.rooms.findIndex(q => q.t === 'boss'),
      v = new Set([0]),
      st = [0];
    while (st.length)
      for (const n of r.rooms[st.pop()].l)
        if (n !== b && !v.has(n)) {
          v.add(n);
          st.push(n);
        }
    if (v.size !== r.rooms.length - 1) T('cut', false);
  }
  // nově přidané patro se otevře tomu, kdo už hru dohrál
  {
    const n = H.FLOORS.length,
      s = H.fresh('a', 'drak');
    s.floor = n;
    s.won = true;
    const kopie = () => JSON.parse(JSON.stringify(s));
    let v = H.validate(kopie());
    T('dohráno zůstává', v.floor === n && v.won);
    H.FLOORS.push({ ...H.FLOORS[0], n: 'Zkušební patro' });
    v = H.validate(kopie());
    T('nové patro otevřené', v.floor === n + 1 && !v.won);
    H.FLOORS.pop();
  }
  // data příšer a pater
  for (const k in H.MON)
    T('příšera ' + k, H.MON[k].n && H.MON[k].hp > 0 && H.MON[k].atk > 0 && typeof H.MON[k].kresli === 'function');
  H.FLOORS.forEach(f =>
    T(
      'patro ' + f.n,
      /^#[0-9a-f]{6}$/i.test(f.hue) &&
        /^#[0-9a-f]{6}$/i.test(f.zar) &&
        !!OZDOBY[f.ozdoba] &&
        corridor(H.FLOORS.indexOf(f) + 1).width === 192 &&
        f.mon.length &&
        [...f.mon, f.boss[0]].every(k => H.MON[k]),
    ),
  );
  for (const k in H.MINIHRY) {
    if (H.MINIHRY[k].velka) continue;
    const h = H.MINIHRY[k],
      g = h.nova();
    T(
      'minihra ' + k,
      g.type === k &&
        g.phase === 'ready' &&
        g.score === 0 &&
        h.n &&
        h.popis &&
        h.navod &&
        ['krok', 'efekt', 'kresli', 'panel', 'stisk', 'klavesa'].every(m => typeof h[m] === 'function') &&
        H.fresh('a', 'drak')[h.rekord] === 0,
    );
  }
  {
    const jm = Object.keys(H.KINDS)
      .map(k => {
        H.S = H.fresh('a', k);
        H.doAct('shop');
        return ['pow', 'arm'].map(v => {
          const n = H.KINDS[k][v];
          T('obchod ' + k + ' ' + v, !!n && document.querySelector('[data-a="buy:' + v + '"]').innerText.includes(n));
          return n;
        });
      })
      .flat();
    T('každý má svá vylepšení', new Set(jm).size === 6);
    H.doAct('home');
    H.S = null;
  }
  {
    const s = H.fresh('a', 'drak');
    s.coins = 239;
    T('první vylepšení za 80', H.buy(s, 'pow') && s.coins === 159 && s.pow === 1);
    T('druhé za 160 nemá', !H.buy(s, 'pow') && s.coins === 159);
    T('brnění zvlášť', H.buy(s, 'arm') && s.coins === 79 && s.arm === 1);
  }
  // zkušební režim se bez ?dev neukáže
  T('dev skrytý', !document.getElementById('dev'));
  // hlášky
  {
    let n = 0;
    for (const k in H.HLASKY) {
      T('klíč ' + k, /^[a-z-]+$/.test(k) && H.HLASKY[k].length > 1);
      for (const t of H.HLASKY[k]) {
        n++;
        T(
          'závorky: ' + t,
          !/[[\]{}]/.test(t.replace(/\[[^|[\]]*\|[^|[\]]*\]/g, '').replace(/\{[134p]\}/g, '')) &&
            t.length < 75 &&
            /[.!?…“]$/.test(t),
        );
      }
      const druhy = /-(drak|golem|vila)$/.exec(k);
      for (const p of druhy && k.includes('spec') ? [druhy[1]] : Object.keys(H.KINDS)) {
        let m = '';
        for (let i = 0; i < 30; i++) {
          const t = H.hlaska(k, p, 'Krysa');
          T('opakování ' + k, t && t !== m && !/[[\]{}|]|undefined/.test(t));
          m = t;
        }
      }
    }
    out.push('hlášek ' + n);
    /* dokud nepadnou všechny, žádná se nezopakuje; hlášky podle situace se přimíchají */
    for (const d in H.KINDS) {
      const kolik = HLASKY.hrnec.length + HLASKY['hrnec-' + d].length,
        sada = () => new Set(Array.from({ length: kolik }, () => H.hlaska('hrnec', d))).size;
      delete videno['hrnec/' + d];
      T('bez opakování ' + d, sada() === kolik && sada() === kolik);
      const snih = [...HLASKY['okno-snih'], ...HLASKY['okno-snih-' + d]].map(t => sklonuj(t, d)),
        padlo = Array.from({ length: 12 }, () => H.hlaska('okno', d, '', 'okno-snih')).filter(t => snih.includes(t)).length;
      T('sníh v hláškách ' + d + padlo, padlo > 1);
      T('bez sněhu ne ' + d, !Array.from({ length: 60 }, () => H.hlaska('okno', d)).some(t => snih.includes(t)));
    }
    for (const k in PRIBEHY)
      for (const d in H.KINDS)
        for (const p of PRIBEHY[k][d])
          T('příběh ' + p[0], p.length > 2 && p.every(t => t.length < 75 && /[.!?]$/.test(t) && !/\[|\{p\}/.test(t)));
    for (const k of ['malo-zdravi', 'serie', 'okno-snih', 'okno-noc'])
      for (const d in H.KINDS) T('situace ' + k + d, HLASKY[k].length > 3 && HLASKY[k + '-' + d].length > 2);
    for (const k of ['utok', 'obrana']) T('jsou ' + k, H.HLASKY['uvod-' + k] && H.HLASKY['chyba-' + k]);
    for (const d in H.KINDS) {
      let n = 0;
      for (let i = 0; i < 300; i++)
        if (H.HLASKY['kase-' + d].some(t => t.replace('{1}', '') === H.hlaska('kase', d).replace(/Dráček|Golem|Víla/, ''))) n++;
      T('vlastní kaše ' + d, n > 30);
    }
    for (const q of [...Object.values(NAPADY).flat(), BOJ])
      if (q.co !== 'jinam')
        T(
          'hlášky k ' + q.co,
          ['', '-drak', '-golem', '-vila'].every(d => H.HLASKY[q.co + d]),
        );
    for (const k in H.KINDS) for (const p of ['uvod', 'trefa', 'chyba']) T('schopnost ' + k, H.HLASKY[p + '-spec-' + k]);
    for (const k in H.MON) for (const p of ['chyba', 'trefa', 'vyhra']) T('příšera má hlášku ' + p + k, H.HLASKY[p + '-' + k]);
    T(
      'rody',
      /^(?!.*la na slizu).*/.test('') &&
        ['drak', 'vila']
          .map(p => {
            let s = '';
            for (let i = 0; i < 400 && !/zakop.* o kámen/.test(s); i++) s = H.hlaska('chyba-utok', p, 'Krysa');
            return s;
          })
          .join('|') === 'Dráček zakopl o kámen a spadl na břicho.|Víla zakopla o kámen a spadla na břicho.',
    );
  }
  // slovo správně/špatně je v každé otázce z češtiny zvlášť, aby se dalo podbarvit
  for (const e of H.BANK)
    for (const k of ['dva', 'zle', 'dobre']) {
      const q = H.czQ(e.t, R, k);
      T('podbarvení ' + q.text, q.ask && q.ask.join(' ') + '?' === q.text && q.ask[1] === (q.zle ? 'špatně' : 'správně'));
    }
  // prohra po správné a po špatné odpovědi
  {
    const hraj = (dobre, a, co) => {
      const s = H.fresh('a', 'drak');
      s.run = H.makeRun(1, R);
      const i = s.run.rooms.findIndex(q => q.t === 'boj');
      s.run.at = s.run.rooms[i].l[0];
      H.move(s, i, R);
      const f = s.run.fight;
      f.hp = f.m.max = 999;
      s.hp = 1;
      if (co) co(s, f);
      H.act(s, a, R);
      H.answer(s, dobre ? f.q.ok : (f.q.ok + 1) % f.q.opts.length, R);
      return s.notice;
    };
    let n = hraj(true, 'utok');
    T(
      'prohra po správné odpovědi',
      n.k === 'lose' && n.dobre && n.zbylo === 1 && n.ubral >= 1 && n.rada === 'lektvar' && !n.kousek,
    );
    n = hraj(false, 'utok');
    T('prohra po chybě', n.k === 'lose' && !n.dobre && n.fb.k === 'no');
    n = hraj(true, 'utok', (s, f) => {
      f.wind = true;
    });
    T('rada obrana', n.silny && n.rada === 'sila');
    n = hraj(true, 'utok', s => {
      s.clean = 5;
    });
    T('rada péče', n.rada === 'pece');
    n = hraj(true, 'obrana', (s, f) => {
      s.items.lektvar = 0;
      f.hp = 100;
    });
    T('rada zdraví', n.rada === 'zdravi' && n.kousek === 100);
  }
  // ztráta úrovně
  {
    const pad = l => {
      const s = H.fresh('a', 'drak');
      s.lvl = l;
      for (let i = 0; i < 50; i++) H.dolu(s);
      return s.lvl;
    };
    T('pád se zastaví', [1, 2, 5, 10, 39].map(pad).join() === '1,1,1,1,1');
    const s = H.fresh('a', 'drak');
    s.lvl = 12;
    s.xp = Math.round(H.need(s) / 2);
    H.dolu(s);
    T('zkušenosti v poměru', s.lvl === 11 && Math.abs(s.xp / H.need(s) - 0.5) < 0.02);
    const prohra = (t, l) => {
      const s = H.fresh('a', 'drak');
      s.lvl = l;
      s.food = s.clean = s.joy = 90;
      s.run = H.makeRun(1, R);
      const i = s.run.rooms.findIndex(q => q.t === t);
      s.run.at = s.run.rooms[i].l[0];
      H.move(s, i, R);
      s.hp = 1;
      s.run.fight.m.atk = 999;
      H.act(s, 'utok', R);
      H.answer(s, (s.run.fight.q.ok + 1) % s.run.fight.q.opts.length, R);
      return s;
    };
    const a = prohra('boj', 12),
      b = prohra('boss', 12),
      c = prohra('boss', 5),
      d = prohra('boss', 1);
    T(
      'běžná příšera úroveň nebere',
      a.lvl === 12 && !a.notice.dolu && a.food === 15 && a.clean === 15 && a.joy === 15 && a.hp === Math.round(H.maxHp(a) * 0.15),
    );
    T('boss bere úroveň', b.lvl === 11 && b.notice.dolu && b.joy === 15);
    T('boss bere i pátou úroveň', c.lvl === 4 && c.notice.dolu);
    T('pod první úroveň to nejde', d.lvl === 1 && !d.notice.dolu);
    T('po prohře nesmí ven', !!H.canGo(a));
    const v = H.fresh('a', 'drak');
    v.lvl = 12;
    v.food = v.clean = 0;
    v.joy = 5;
    T('dvě nuly nevadí', !H.vycerpani(v) && v.lvl === 12);
    v.joy = 0;
    T('tři nuly berou úroveň', H.vycerpani(v) && v.lvl === 11);
    T('ale jen jednou', !H.vycerpani(v) && v.lvl === 11);
    v.joy = 10;
    H.vycerpani(v);
    v.joy = 0;
    T('po zotavení znovu', H.vycerpani(v) && v.lvl === 10);
  }
  // proměny
  {
    T('stupně', [1, 4, 5, 9, 10, 14, 15, 19, 20, 60].map(H.stupen).join() === '0,0,1,1,2,2,3,3,4,4');
    for (const k in H.KINDS)
      for (const m of ['ok', 'sad', 'hurt', 'sleep', 'blink']) {
        const o = [0, 1, 2, 3, 4].map(s => H.petArt(k, m, s).toDataURL());
        T('proměna ' + k + ' ' + m, new Set(o).size === 5);
      }
    const vyhra = (lvl, promena = H.stupen(lvl)) => {
      const s = H.fresh('a', 'drak');
      Object.assign(s, { lvl, promena });
      s.xp = H.need(s) - 1;
      s.run = H.makeRun(1, R);
      const i = s.run.rooms.findIndex(q => q.t === 'boj');
      s.run.at = s.run.rooms[i].l[0];
      H.move(s, i, R);
      s.run.fight.hp = 1;
      H.act(s, 'utok', R);
      H.answer(s, s.run.fight.q.ok, R);
      return s.notice;
    };
    T(
      'oznámení proměny',
      vyhra(4).promena === 1 &&
        vyhra(9).promena === 2 &&
        vyhra(14).promena === 3 &&
        vyhra(19).promena === 4 &&
        vyhra(5).promena === 0,
    );
    T('proměna se neopakuje', vyhra(4, 1).promena === 0 && vyhra(4, 1).lvl === 5);
    const d = H.validate({ ...H.fresh('a', 'drak'), lvl: 10, promena: undefined });
    H.dolu(d);
    T('podoba zůstává', d.lvl === 9 && d.promena === 2 && H.validate(JSON.parse(JSON.stringify(d))).promena === 2);
  }
  T('valid null', H.validate({ v: 1 }) === null && H.validate(null) === null);
  // obrana a síla
  {
    const mk = (fl, t) => {
      for (;;) {
        const s = H.fresh('a', 'drak');
        s.run = H.makeRun(fl, R);
        const i = s.run.rooms.findIndex(q => q.t === t);
        if (i < 0) continue;
        s.run.at = s.run.rooms[i].l[0];
        H.move(s, i, R);
        s.hp = 9999;
        return s;
      }
    };
    let w = 0;
    for (let n = 0; n < 300; n++) {
      const s = mk(1, 'boj');
      for (let i = 0; i < 8; i++) {
        H.act(s, 'obrana', R);
        H.answer(s, s.run.fight.q.ok, R);
        if (s.run.fight.wind) w++;
      }
    }
    T('1. patro bez napřahování', w === 0);
    const avg = (wind, mode) => {
      let x = 0;
      for (let n = 0; n < 600; n++) {
        const s = mk(3, 'boj'),
          f = s.run.fight;
        f.hp = 9999;
        f.wind = wind;
        H.act(s, mode[0], R);
        H.answer(s, mode[1] ? f.q.ok : (f.q.ok + 1) % f.q.opts.length, R);
        x += f.last;
      }
      return (x / 600).toFixed(1);
    };
    out.push(
      'zásah běžný/silný: útok ' +
        avg(false, ['utok', 1]) +
        '/' +
        avg(true, ['utok', 1]) +
        ' obrana správně ' +
        avg(false, ['obrana', 1]) +
        '/' +
        avg(true, ['obrana', 1]) +
        ' špatně ' +
        avg(false, ['obrana', 0]) +
        '/' +
        avg(true, ['obrana', 0]),
    );
    const by = {};
    for (let n = 0; n < 4000; n++) {
      const s = mk(1 + (n % 5), 'boj'),
        m = s.run.fight.m;
      (by[m.pw] = by[m.pw] || []).push(m.atk);
    }
    {
      const pr = k => by[k].reduce((a, b) => a + b) / by[k].length;
      const sily = Object.keys(by).map(Number);
      T('2. patro je znatelně těžší', pr(Math.min(...sily.filter(k => k > 3))) > pr(Math.max(...sily.filter(k => k <= 3))) * 1.2);
    }
    out.push(
      'síla→útok ' +
        Object.keys(by)
          .map(k => k + ':' + (by[k].reduce((a, b) => a + b) / by[k].length).toFixed(1))
          .join(' '),
    );
  }

  {
    const s = H.fresh('a', 'drak');
    s.food = s.clean = s.joy = 50;
    T('bez postihu', H.cond(s) === 1 && H.weak(s) === 1 && H.malus(s) === '');
    s.food = 0;
    T('hlad jen útok', Math.abs(H.cond(s) - 0.4) < 1e-9 && H.weak(s) === 1);
    s.food = 50;
    s.clean = 0;
    T('špína jen obrana', H.cond(s) === 1 && Math.abs(H.weak(s) - 1.6) < 1e-9);
    s.clean = 50;
    s.joy = 0;
    T('nuda obojí', Math.abs(H.cond(s) - 0.7) < 1e-9 && Math.abs(H.weak(s) - 1.3) < 1e-9);
    s.food = s.clean = 0;
    T('nejvýš 90 %', Math.abs(H.cond(s) - 0.1) < 1e-9 && Math.abs(H.weak(s) - 1.9) < 1e-9);
    s.food = s.clean = 25;
    out.push(H.malus(s));
    const hit = (f, c, j) => {
      let a = 0,
        d = 0;
      for (let i = 0; i < 1500; i++) {
        const s = H.fresh('a', 'drak');
        s.run = H.makeRun(1, R);
        const k = s.run.rooms.findIndex(q => q.t === 'boj');
        s.run.at = s.run.rooms[k].l[0];
        H.move(s, k, R);
        s.food = f;
        s.clean = c;
        s.joy = j;
        s.hp = 9999;
        const x = s.run.fight;
        x.m.atk = 20;
        x.hp = 9999;
        H.act(s, 'utok', R);
        const e = H.answer(s, x.q.ok, R);
        a += e.find(q => q.t === 'hit').n;
        d += e.find(q => q.t === 'foe').n;
      }
      return (a / 1500).toFixed(1) + '/' + (d / 1500).toFixed(1);
    };
    out.push(
      'útok/zásah: v pořádku ' +
        hit(100, 100, 100) +
        ' hlad 0 ' +
        hit(0, 100, 100) +
        ' špína 0 ' +
        hit(100, 0, 100) +
        ' nuda 0 ' +
        hit(100, 100, 0) +
        ' vše 0 ' +
        hit(0, 0, 0),
    );
  }

  {
    const s = H.fresh('a', 'drak');
    s.food = s.clean = s.joy = 50;
    H.feed(s, false);
    T('jídlo špiní', s.food === 75 && s.clean === 44 && s.joy === 50);
    H.wash(s);
    T('mytí nudí', s.clean === 100 && s.joy === 42 && s.food === 75);
    {
      const q = H.reward(s, { type: 'let', score: 0 });
      T('bez bodu bez radosti', q.joy === 0 && s.joy === 42 && s.food === 75);
    }
    H.reward(s, { type: 'let', score: 1 });
    T('hraní hladoví', s.joy === 57 && s.food === 69 && s.clean === 100);
    let worst = 0;
    for (let n = 0; n < 200; n++) {
      const s = H.fresh('a', 'drak');
      s.food = R() * 100;
      s.clean = R() * 100;
      s.joy = R() * 100;
      let k = 0;
      while (Math.min(s.food, s.clean, s.joy) < 85 && k < 100) {
        k++;
        const m = Math.min(s.food, s.clean, s.joy);
        if (m === s.food) H.feed(s, false);
        else if (m === s.clean) H.wash(s);
        else H.reward(s, { type: 'let', score: 1 });
      }
      worst = Math.max(worst, k);
    }
    out.push('péče do 85 %: nejvýš ' + worst + ' kroků');
    T('péče jde dokončit', worst < 100);
  }
} catch (e) {
  out.push('EXC ' + e.stack);
}
document.title = 'x';
document.body.innerHTML = '<pre id=o>' + 'PASS ' + pass + '\n' + out.slice(0, 60).join('\n').replace(/</g, '&lt;') + '</pre>';
