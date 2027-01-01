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

  const run = bot => {
    const g = H.newGame();
    let n = 0;
    H.flap(g);
    while (g.phase === 'run' && n++ < 9000) {
      if (bot(g, n)) H.flap(g);
      H.gStep(g, R);
    }
    return [g.score, n / 60, g.phase];
  };
  const next = g => (g.pipes.find(q => q.x + 18 > 34) || { c: 58 }).c;
  const noisy = (d, z) => {
    let th = null,
      hist = [];
    return (g, n) => {
      if (n < 2) {
        hist = [];
        th = null;
      }
      if (th === null) th = 10 + (R() + R() - 1) * z;
      hist.push([g.y, g.v]);
      if (hist.length > d + 1) hist.shift();
      const [y, v] = hist[0];
      if (v > 0 && g.v > 0 && y > next(g) + th - d * 1.1) {
        th = null;
        hist = [];
        return true;
      }
      return false;
    };
  };
  const bots = {
    nic: () => false,
    průměrně: noisy(6, 18),
    šikovně: noisy(4, 11),
    náhodně: () => R() < 1 / 32,
    dítě: g => g.v > 0 && g.y > next(g) + 4 + R() * 34 && R() < 0.18,
    zručně: g => g.v > 0 && g.y > next(g) + 12,
  };
  for (const b in bots) {
    let s = 0,
      t = 0,
      w = 0;
    for (let i = 0; i < 500; i++) {
      const [a, c, p] = run(bots[b]);
      s += a;
      t += c;
      w += a >= 15;
      T('konec ' + b, p === 'over' || b === 'zručně');
    }
    out.push('let ' + b + ': průměr ' + (s / 500).toFixed(1) + ', ' + (t / 500).toFixed(0) + ' s, nad 15 ' + w / 5 + ' %');
  }
  if ('gap' in H.newGame()) {
    const ds = [],
      xs = [];
    let same = 0,
      bad = 0;
    for (let k = 0; k < 400; k++) {
      const g = H.newGame(),
        all = [];
      H.flap(g);
      let n = 0;
      while (all.length < 40 && n++ < 4000) {
        g.y = next(g);
        g.v = 0;
        H.gStep(g, R);
        if (g.phase !== 'run') break;
        for (const q of g.pipes)
          if (!all.includes(q)) {
            if (all.length) xs.push(q.x - all[all.length - 1].x);
            all.push(q);
          }
      }
      if (all.length !== 40) bad++;
      all.forEach((q, i) => {
        if (i) ds.push(Math.abs(q.c - all[i - 1].c));
        if (i > 1 && Math.abs(q.c - all[i - 2].c) < 8) same++;
      });
    }
    T('všech 40 ' + bad, bad === 0);
    T('výška vždy jinde', Math.min(...ds) >= 16 && same === 0);
    T('rozestup', Math.min(...xs) >= 59.9 && Math.max(...xs) <= 80.1);
    out.push(
      'rozestup ' +
        Math.min(...xs).toFixed(0) +
        '-' +
        Math.max(...xs).toFixed(0) +
        ', posun ' +
        Math.min(...ds) +
        '-' +
        Math.max(...ds),
    );
  }
  const s = H.fresh('a', 'drak');
  s.joy = 20;
  T('nuda oslabuje', H.cond(s) < 1);
  const q = H.reward(s, { score: 6 });
  T('odměna', s.joy === 60 && q.rec && s.best === 6 && H.cond(s) === 1);
  const o = JSON.parse(JSON.stringify(s));
  delete o.joy;
  delete o.best;
  const v = H.validate(o);
  T('starý postup', v.joy === 70 && v.best === 0);

  {
    const run = b => {
      const g = H.newTennis();
      g.phase = 'run';
      let n = 0,
        gol = 0;
      while (g.phase === 'run' && n++ < 20000) {
        b(g, n);
        if (H.tStep(g, R) === 'gol') gol++;
        if (!isFinite(g.bx + g.by + g.y) || g.by < 12 || g.by > 116) T('meze', false);
      }
      return [g.score, n / 60, g.phase, gol];
    };
    const bots = {
      nic: () => {},
      dítě: (g, n) => {
        if (n % 24 === 0) g.dir = g.vx > 0 ? 0 : Math.abs(g.by - g.y) < 8 ? 0 : g.by > g.y ? 1 : -1;
      },
      myš: (g, n) => {
        if (n % 15 === 0) g.to = g.by + (R() - 0.5) * 22;
      },
      zručně: g => {
        g.to = g.by + 8;
      },
    };
    for (const b in bots) {
      let s = 0,
        t = 0,
        w = 0,
        go = 0;
      for (let i = 0; i < 200; i++) {
        const [a, c, p, q] = run(bots[b]);
        s += a;
        t += c;
        go += q;
        w += a >= 15;
        T('konec tenis ' + b, p === 'over' || b === 'zručně');
      }
      out.push(
        'tenis ' +
          b +
          ': průměr ' +
          (s / 200).toFixed(1) +
          ', ' +
          (t / 200).toFixed(0) +
          ' s, nad 15 ' +
          (w / 2).toFixed(0) +
          ' %, gólů ' +
          (go / 200).toFixed(1),
      );
    }
    const s = H.fresh('a', 'drak');
    s.joy = 20;
    H.reward(s, { type: 'tenis', score: 4 });
    T('odměna tenis', s.joy === 50 && s.best2 === 4 && s.best === 0);
  }
} catch (e) {
  out.push('EXC ' + e.stack);
}
document.title = 'x';
document.body.innerHTML = '<pre id=o>' + 'PASS ' + pass + '\n' + out.slice(0, 60).join('\n').replace(/</g, '&lt;') + '</pre>';
