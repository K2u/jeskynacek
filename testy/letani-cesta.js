{
  const H = HRA,
    R = Math.random;
  let ok = 0,
    N = 0,
    min = 1e9;
  while (N < 60) {
    N++;
    const g = H.newGame();
    H.flap(g);
    let st = [[56, -1.75]],
      n = 0;
    while (g.phase === 'run' && g.score < 40 && n++ < 4000 && st.length) {
      const q = g.pipes.find(q => q.x + 18 > 34);
      g.y = q ? q.c : 58;
      g.v = 0;
      H.gStep(g, R);
      const m = new Map();
      for (const [y0, v0] of st)
        for (const f of [0, 1]) {
          let v = Math.min(2.1, (f ? -1.75 : v0) + 0.1),
            y = y0 + v;
          if (y < 12) {
            y = 12;
            v = 0;
          }
          if (y > 108) continue;
          if (g.pipes.some(q => q.x < 52 && q.x + 18 > 36 && (y - 9 < q.c - q.h || y + 9 > q.c + q.h))) continue;
          m.set(Math.round(y) * 100 + Math.round(v * 5), [y, v]);
        }
      st = [...m.values()];
      if (st.length) min = Math.min(min, st.length);
    }
    if (st.length && g.score === 40) ok++;
  }
  document.body.innerHTML = '<pre>PASS proletět jde ' + ok + ' z ' + N + ', nejmíň možností ' + min + '</pre>';
}
