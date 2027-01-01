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
    R = Math.random,
    nov = () => {
      const g = H.newKostky();
      g.phase = 'run';
      return g;
    },
    kroky = (g, n) => {
      for (let i = 0; i < n; i++) {
        g.ev = [];
        H.kStep(g, R);
      }
    };
  /* tvary: 4 kostky a čtyři otočení vrátí původní */
  for (let i = 0; i < 60; i++) {
    const g = nov(),
      m = JSON.stringify(g.kus.m);
    T('4 kostky', g.kus.m.flat().filter(x => x).length === 4);
    kroky(g, 150);
    for (let j = 0; j < 4; j++) H.kOtoc(g);
    T('otočení dokola', JSON.stringify(g.kus.m) === m);
  }
  {
    const g = nov(),
      v = [];
    for (let i = 0; i < 7; i++) {
      v.push(g.kus.t);
      g.pole = g.pole.map(l => l.map(() => 0));
      H.kShod(g);
      kroky(g, 1);
    }
    T('sedm různých', new Set(v).size === 7);
  }
  /* řady */
  for (const [n, b] of [
    [1, 10],
    [2, 30],
    [4, 100],
  ]) {
    const g = nov();
    for (let y = 17 - n; y < 17; y++) g.pole[y] = g.pole[y].map((_, x) => (x === 9 ? 0 : 1));
    g.pole[3][0] = 2;
    Object.assign(g.kus, { t: 0, m: [0, 1, 2, 3].map(() => [false, false, true, false]), x: 7, y: 0 });
    H.kShod(g);
    kroky(g, 40);
    T(
      'řady ' + n,
      g.score === b && g.rad === n && g.pole[16].filter(x => x).length === (n === 4 ? 0 : 1) && g.pole[3 + n][0] === 2,
    );
  }
  {
    const g = nov();
    for (let i = 0; i < 30; i++) H.kPosun(g, -1);
    const x = g.kus.x;
    T('stěna', !H.kPosun(g, -1));
    for (let i = 0; i < 30; i++) H.kPosun(g, 1);
    T('druhá stěna', g.kus.x > x + 5);
    g.pole = g.pole.map((l, y) => (y > 1 ? l.map((_, x) => (x ? 1 : 0)) : l));
    H.kShod(g);
    kroky(g, 3);
    T(
      'plno = konec',
      (() => {
        for (let i = 0; i < 9 && g.phase === 'run'; i++) {
          H.kShod(g);
          kroky(g, 2);
        }
        return g.phase === 'over';
      })(),
    );
  }
  /* hráč: vybere nejlepší místo, s pravděpodobností p náhodné; na rozmyšlenou potřebuje z kroků */
  const plan = (g, p) => {
    let nej = null;
    const vse = [];
    for (let o = 0, m = g.kus.m; o < 4; o++, m = m.map((_, y) => m.map((_, x) => m[m.length - 1 - x][y])))
      for (let x = -2; x < 10; x++) {
        const ok = y =>
          m.every((l, j) =>
            l.every((on, i) => !on || (x + i >= 0 && x + i < 10 && y + j < 17 && (y + j < 0 || !g.pole[y + j][x + i]))),
          );
        if (!ok(0)) continue;
        let y = 0;
        while (ok(y + 1)) y++;
        const P = g.pole.map(l => l.slice());
        m.forEach((l, j) =>
          l.forEach((on, i) => {
            if (on && y + j >= 0) P[y + j][x + i] = 1;
          }),
        );
        let rad = 0,
          dir = 0,
          vys = 0,
          hrb = 0,
          pr = null;
        for (const l of P) if (l.every(c => c)) rad++;
        for (let a = 0; a < 10; a++) {
          let h = 0;
          for (let b = 0; b < 17; b++) {
            if (P[b][a]) {
              if (!h) h = 17 - b;
            } else if (h) dir++;
          }
          vys += h;
          if (pr != null) hrb += Math.abs(h - pr);
          pr = h;
        }
        const q = { o, x, s: rad * 0.76 - vys * 0.51 - dir * 0.6 - hrb * 0.18 };
        vse.push(q);
        if (!nej || q.s > nej.s) nej = q;
      }
    return vse.length ? (R() < p ? vse[Math.floor(R() * vse.length)] : nej) : null;
  };
  const run = (p, z, max = 60 * 300) => {
    const g = nov();
    let k = null,
      c = null,
      t = 0;
    while (g.phase === 'run' && g.n < max) {
      if (g.kus !== k) {
        k = g.kus;
        c = plan(g, p);
        t = 0;
      }
      if (c && !g.maz && ++t > z && t % 6 === 0) {
        if (c.o) {
          H.kOtoc(g);
          c.o--;
        } else if (g.kus.x !== c.x) {
          if (!H.kPosun(g, Math.sign(c.x - g.kus.x))) c.x = g.kus.x;
        } else if (R() < 0.5) H.kShod(g);
      }
      g.ev = [];
      H.kStep(g, R);
      if (g.pole.length !== 17 || g.pole.some(l => l.length !== 10)) T('pole', false);
    }
    return g;
  };
  for (const [n, p, z] of [
    ['náhodně', 1, 20],
    ['dítě', 0.35, 70],
    ['průměrně', 0.15, 40],
    ['šikovně', 0.03, 15],
  ]) {
    let t = 0,
      s = 0,
      r = 0,
      k = 0;
    const N = 20;
    for (let i = 0; i < N; i++) {
      const g = run(p, z);
      t += g.n / 60;
      s += g.score;
      r += g.rad;
      k += g.phase === 'over';
    }
    out.push(
      `kostky ${n}: ${(t / N).toFixed(0)} s, bodů ${(s / N).toFixed(0)}, řad ${(r / N).toFixed(1)}, skončilo do 5 minut ${(k / N) * 100} %`,
    );
  }
  {
    const g = nov();
    while (g.phase === 'run' && g.n < 60 * 600) kroky(g, 1);
    T('bez hraní skončí a nedá body', g.phase === 'over' && g.score === 0);
  }
  const s = H.fresh('a', 'drak'),
    o = JSON.parse(JSON.stringify(s));
  delete o.best5;
  T('starý postup', H.validate(o).best5 === 0);
} catch (e) {
  out.push('EXC ' + e.stack);
}
document.body.innerHTML = '<pre>PASS ' + pass + '\n' + [...new Set(out)].slice(0, 40).join('\n').replace(/</g, '&lt;') + '</pre>';
