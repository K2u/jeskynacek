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
    D = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ],
    V = (g, x, y) => y >= 0 && y < 11 && !g.mapa[y][(x + 19) % 19];
  /* každé bludiště: všude se dá dojít a nikde není slepá ulička */
  for (let i = 0; i < 400; i++) {
    const g = H.newBludiste(),
      f = [[9, 5]],
      v = { '9,5': 1 };
    while (f.length) {
      const [x, y] = f.pop();
      for (const [a, b] of D) {
        const X = (x + a + 19) % 19,
          Y = y + b;
        if (V(g, X, Y) && !v[X + ',' + Y]) {
          v[X + ',' + Y] = 1;
          f.push([X, Y]);
        }
      }
    }
    let c = 0,
      slepa = 0;
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 19; x++)
        if (V(g, x, y)) {
          c++;
          if (D.filter(([a, b]) => V(g, x + a, y + b)).length < 2) slepa++;
        }
    T('dostupnost', Object.keys(v).length === c && g.zbyva === c - 1);
    T('slepá ulička', !slepa);
    T('maliny', Object.values(g.jidlo).filter(x => x === 2).length === 4);
  }
  /* hráč: jde k nejbližšímu drobku a příšerám se vyhýbá do vzdálenosti b; rozhoduje se na každém políčku,
   ale jen s pravděpodobností 1-n (jinak nestihne zareagovat) a s pravděpodobností p se splete */
  const bot = (b, n, p) => {
    let kde = '';
    return g => {
      const X = g.d ? (g.x + g.d[0] + 19) % 19 : g.x,
        Y = g.d ? g.y + g.d[1] : g.y;
      if (kde === X + ',' + Y && g.d) return;
      kde = X + ',' + Y;
      if (R() < n) return;
      if (R() < p) {
        g.chce = D[Math.floor(R() * 4)];
        return;
      }
      const dal = (x, y) =>
        Math.min(99, ...g.mon.filter(m => !m.pryc && !m.boji).map(m => Math.abs(m.x - x) + Math.abs(m.y - y)));
      if (g.d && dal(X, Y) < b && dal(X, Y) < dal(g.x, g.y)) {
        g.chce = [-g.d[0], -g.d[1]];
        kde = '';
        return;
      }
      const v = { [kde]: 1 };
      let f = D.filter(([a, c]) => V(g, X + a, Y + c)).map(d => [(X + d[0] + 19) % 19, Y + d[1], d]);
      const zac = f;
      while (f.length) {
        const n = [];
        for (const [x, y, d] of f) {
          const k = x + ',' + y;
          if (v[k] || dal(x, y) < b) continue;
          v[k] = 1;
          if (g.jidlo[k]) {
            g.chce = d;
            return;
          }
          for (const [a, c] of D) if (V(g, x + a, y + c)) n.push([(x + a + 19) % 19, y + c, d]);
        }
        f = n;
      }
      g.chce = zac.sort((q, w) => dal(w[0], w[1]) - dal(q[0], q[1]))[0][2];
    };
  };
  const run = vyrob => {
    const g = H.newBludiste(),
      b = vyrob();
    g.phase = 'run';
    while (g.phase === 'run' && g.n < 60 * 600) {
      b(g);
      g.ev = [];
      H.bStep(g, R);
      for (const o of [g, ...g.mon])
        if (!(V(g, o.x, o.y) && o.p >= 0 && o.p < 1.0001 && (!o.d || V(g, o.x + o.d[0], o.y + o.d[1])))) T('ve zdi', false);
      if (g.zivot < 0 || g.mon.length > 4) T('meze', false);
    }
    return g;
  };
  const bots = {
    nic: () => () => {},
    náhodně: () => g => {
      if (g.n % 20 === 0) g.chce = D[Math.floor(R() * 4)];
    },
    dítě: () => bot(2, 0.4, 0.2),
    průměrně: () => bot(3, 0.15, 0.05),
    šikovně: () => bot(4, 0, 0),
  };
  for (const k in bots) {
    let t = 0,
      s = 0,
      l = 0,
      mx = 0,
      a = 0;
    const N = 40;
    for (let i = 0; i < N; i++) {
      const g = run(bots[k]);
      t += g.n / 60;
      s += g.score;
      l += g.kolo;
      a += g.kolo > 1;
      mx = Math.max(mx, g.n / 60);
      T('konec ' + k, g.phase === 'over' || k === 'šikovně');
    }
    if (k === 'nic') T('stojícího hráče najdou do 2 minut', mx < 120);
    out.push(
      `bludiště ${k}: ${(t / N).toFixed(0)} s (nejvíc ${mx.toFixed(0)}), bodů ${(s / N).toFixed(0)}, kolo ${(l / N).toFixed(1)}, první dočistí ${((a / N) * 100).toFixed(0)} %`,
    );
  }
  /* malina a chycení příšery, vyčištěné bludiště */
  {
    const g = H.newBludiste();
    g.phase = 'run';
    g.cekej = 0;
    g.jidlo['9,5'] = 2;
    g.zbyva++;
    H.bStep(g, R);
    T('malina', g.strach > 0 && g.mon.every(m => m.boji) && g.score === 5);
    Object.assign(g.mon[0], { x: 9, y: 5, p: 0, d: null });
    H.bStep(g, R);
    T('chycení', g.score === 15 && g.mon[0].pryc > 0 && g.zivot === 3);
    g.mon[1].boji = false;
    Object.assign(g.mon[1], { x: 9, y: 5, p: 0, d: null });
    H.bStep(g, R);
    T('náraz', g.zivot === 2 && g.x === 9 && g.y === 5 && g.cekej > 0);
    g.cekej = 0;
    g.jidlo = { '9,5': 1 };
    g.zbyva = 1;
    H.bStep(g, R);
    T('další kolo', g.kolo === 2 && g.mon.length === 3 && g.zbyva > 60 && g.score === 46);
  }
  const s = H.fresh('a', 'drak'),
    o = JSON.parse(JSON.stringify(s));
  delete o.best4;
  T('starý postup', H.validate(o).best4 === 0);
} catch (e) {
  out.push('EXC ' + e.stack);
}
document.body.innerHTML = '<pre>PASS ' + pass + '\n' + [...new Set(out)].slice(0, 40).join('\n').replace(/</g, '&lt;') + '</pre>';
