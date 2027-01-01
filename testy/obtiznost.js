const out = [];
try {
  const H = HRA,
    R = Math.random,
    [kind, js] = decodeURIComponent(location.hash.slice(1)).split('@');
  Object.assign(H.BAL, JSON.parse(js));
  for (const p of [0.6, 0.8, 0.95]) {
    const N = 20,
      z = () => [0, 0, 0, 0, 0];
    let trips = z(),
      lost = z(),
      lv = z(),
      dn = z(),
      cn = z(),
      fq = z(),
      ff = z(),
      q = 0,
      fights = 0,
      stuck = 0;
    for (let n = 0; n < N; n++) {
      const s = H.fresh('a', kind);
      let tries = 0,
        fl = 1,
        cekat = 0;
      while (fl <= 5) {
        if (tries++ > 250) {
          stuck++;
          break;
        }
        trips[fl - 1]++;
        s.food = 100;
        s.clean = 97;
        s.joy = 90;
        while (s.hp < H.maxHp(s) * 0.95) {
          q++;
          if (R() < p) H.heal(s, H.maxHp(s) * 0.2);
        }
        while (s.items.lektvar < 2 && s.coins >= 20) H.buy(s, 'lektvar');
        while (H.buy(s, s.pow <= s.arm ? 'pow' : 'arm'));
        s.run = H.makeRun(fl, R);
        while (s.run) {
          const r = s.run,
            m = H.maxHp(s);
          if (!r.fight) {
            if (s.hp < m * 0.5 && s.items.lektvar) {
              s.items.lektvar--;
              H.heal(s, m * 0.5);
            }
            const goal = r.rooms
              .map((q, i) => i)
              .filter(i => !r.rooms[i].done)
              .sort((a, b) => (r.rooms[a].t === 'boss') - (r.rooms[b].t === 'boss'));
            const d = H.dist(r.rooms, r.at),
              pri = i => (r.rooms[i].t === 'ohen' && s.hp > m * 0.65 ? 50 : 0);
            const g1 = goal.filter(i => r.rooms[i].t !== 'boss').sort((a, b) => d[a] + pri(a) - d[b] - pri(b))[0] ?? goal[0];
            if (s.hp < m * 0.35 || (r.rooms[g1].t === 'boss' && (s.hp < m * 0.6 || s.lvl < cekat))) {
              H.bank(s);
              break;
            }
            const dg = H.dist(r.rooms, g1),
              o = r.rooms[r.at].l.filter(i => r.rooms[i].t !== 'boss' || i === g1).sort((a, b) => dg[a] - dg[b]);
            H.move(s, o[R() < 0.9 ? 0 : Math.floor(R() * o.length)], R);
            if (s.run.fight) {
              fights++;
              ff[fl - 1]++;
            }
            continue;
          }
          const f = r.fight;
          if (s.hp < m * 0.4 && s.items.lektvar && !f.wind) {
            H.act(s, 'lektvar', R);
            continue;
          }
          const w = f.wind;
          H.act(s, w ? 'obrana' : f.charge >= 3 && (kind !== 'vila' || s.hp < m * 0.7) ? 'spec' : 'utok', R);
          q++;
          fq[fl - 1]++;
          const ev = H.answer(s, R() < p ? f.q.ok : (f.q.ok + 1) % f.q.opts.length, R),
            e = ev.find(e => e.t === 'foe');
          if (e && !w && e.n) {
            dn[fl - 1] += e.n / m;
            cn[fl - 1]++;
          }
        }
        if (s.notice) {
          if (s.notice.k === 'lose') {
            lost[fl - 1]++;
            if (s.notice.dolu || s.notice.boss) cekat = s.lvl + 3;
          } else if (s.notice.boss === fl) {
            lv[fl - 1] += s.lvl;
            fl++;
          }
        }
        s.notice = null;
      }
    }
    const a = x => x.map(v => (v / N).toFixed(1)).join('/');
    out.push(
      kind +
        ' ' +
        p +
        ' výprav ' +
        a(trips) +
        ' | z toho proher ' +
        a(lost) +
        ' | úroveň ' +
        a(lv) +
        ' | rána % ' +
        dn.map((x, i) => Math.round((x / cn[i]) * 100)).join('/') +
        ' | úloh na souboj ' +
        fq.map((x, i) => (x / ff[i]).toFixed(1)).join('/') +
        ' | soubojů ' +
        Math.round(fights / N) +
        ' úloh ' +
        Math.round(q / N) +
        (stuck ? ' ZASEKLÝCH ' + stuck : ''),
    );
  }
} catch (e) {
  out.push('EXC ' + e.stack);
}
document.body.innerHTML = '<pre>' + out.join('\n') + '</pre>';
