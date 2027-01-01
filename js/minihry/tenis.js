'use strict';
/* ===== Minihra Tenis ===== */
const PADX = 38,
  OPPX = 150,
  PADH = 16;
const newTennis = () => ({
  type: 'tenis',
  phase: 'ready',
  y: 64,
  dir: 0,
  to: null,
  oy: 64,
  aim: 0,
  bx: 96,
  by: 64,
  vx: 1.1,
  vy: 0.35,
  sp: 1.1,
  score: 0,
});
/* vrací '' | 'odraz' | 'bod' | 'gol' | 'konec' */
function tStep(g, r) {
  if (g.phase !== 'run') return '';
  const lim = y => clamp(y, 10 + PADH, 118 - PADH);
  let e = '';
  if (g.dir) g.y += g.dir * 2.2;
  else if (g.to != null) g.y += clamp(g.to - g.y, -4, 4);
  g.y = lim(g.y);
  if (g.vx > 0) g.oy = lim(g.oy + clamp(g.by + g.aim - g.oy, -0.85, 0.85));
  const px = g.bx;
  g.bx += g.vx;
  g.by += g.vy;
  if (g.by < 13) {
    g.by = 13;
    g.vy = Math.abs(g.vy);
    e = 'odraz';
  }
  if (g.by > 115) {
    g.by = 115;
    g.vy = -Math.abs(g.vy);
    e = 'odraz';
  }
  const hit = (y, s) => {
    g.sp = Math.min(3.2, g.sp + (g.sp < 2.1 ? 0.05 : 0.02));
    g.vx = s * g.sp;
    g.vy = clamp(((g.by - y) / PADH) * g.sp * 0.8 + (r() - 0.5) * 0.3, -g.sp * 0.85, g.sp * 0.85);
  };
  if (g.vx < 0 && px - 3 >= PADX + 4 && g.bx - 3 < PADX + 4 && Math.abs(g.by - g.y) <= PADH + 3) {
    g.bx = PADX + 7;
    hit(g.y, 1);
    g.aim = (r() - 0.5) * 24;
    g.score++;
    e = 'bod';
  } else if (g.vx > 0 && px + 3 <= OPPX && g.bx + 3 > OPPX && Math.abs(g.by - g.oy) <= PADH + 3) {
    g.bx = OPPX - 3;
    hit(g.oy, -1);
    e = 'odraz';
  }
  if (g.bx > 181) {
    g.score += 3;
    g.bx = 96;
    g.by = 64;
    g.vx = g.sp;
    g.vy = (r() - 0.5) * g.sp;
    e = 'gol';
  }
  if (g.bx < 11) {
    g.phase = 'over';
    e = 'konec';
  }
  return e;
}
function drawTennis() {
  const g = game,
    wall = (x, c) => {
      rc(x, 8, 10, 112, tone(c, 0.6));
      for (let j = 0; j < 14; j++)
        for (let i = -1; i < 2; i++) {
          const a = Math.max(x, x + i * 7 + (j % 2) * 3),
            b = Math.min(x + 10, x + i * 7 + 6 + (j % 2) * 3);
          if (b > a) rc(a, 8 + j * 8, b - a, 7, c);
        }
    };
  rc(0, 0, W, H, '#3b2740');
  rc(0, 8, W, 112, '#b5654a');
  for (let i = 0; i < 7; i++) rc(0, 8 + i * 16, W, 8, '#ae5f45');
  rc(0, 8, W, 2, '#f3e3bf');
  rc(0, 118, W, 2, '#f3e3bf');
  for (let y = 12; y < 116; y += 10) rc(95, y, 2, 6, '#f3e3bf');
  wall(0, '#4a8f89');
  wall(182, '#a5472f');
  const a = mini(S.kind),
    b =
      cache.oponent ||
      (cache.oponent = (() => {
        const q = new Art(0.62);
        MON.skret.kresli(q);
        return q.done();
      })());
  G.drawImage(a, 9, Math.round(g.y - a.height / 2));
  G.drawImage(b, 153, Math.round(g.oy - b.height / 2));
  for (const [x, y, c] of [
    [PADX, g.y, '#f2b63d'],
    [OPPX, g.oy, '#c93c22'],
  ]) {
    const Y = Math.round(y - PADH);
    rc(x - 1, Y - 1, 6, PADH * 2 + 2, '#1c101f');
    rc(x, Y, 4, PADH * 2, c);
    rc(x, Y, 1, PADH * 2, '#fff6df');
  }
  const X = Math.round(g.bx),
    Y = Math.round(g.by);
  rc(X - 3, Y - 2, 6, 4, '#1c101f');
  rc(X - 2, Y - 3, 4, 6, '#1c101f');
  rc(X - 2, Y - 2, 4, 4, '#fff6df');
  if (g.phase === 'ready') {
    G.font = 'bold 13px "Trebuchet MS",sans-serif';
    G.textAlign = 'center';
    G.fillStyle = '#fff6df';
    G.fillText('Klepni a hraj!', 96, 40);
    G.textAlign = 'left';
  }
}
const aimAt = (g, e) => {
  const b = cv.getBoundingClientRect();
  g.to = ((e.clientY - b.top) / b.height) * H;
  g.dir = 0;
};
const KD = { ArrowUp: -1, w: -1, W: -1, ArrowDown: 1, s: 1, S: 1 };
MINIHRY.tenis = {
  n: 'Tenis',
  popis: 'ubraň svou zeď',
  ikona: 'stit',
  rekord: 'best2',
  body: 'Body',
  prohra: 'Míček trefil zeď',
  nova: newTennis,
  krok: tStep,
  kresli: drawTennis,
  efekt(g, e) {
    if (e === 'bod') {
      snd('coin');
      burst(PADX + 6, g.by, ['#f2b63d', '#fff'], 8);
    }
    if (e === 'odraz') snd('click');
    if (e === 'gol') {
      snd('win');
      burst(180, g.oy, ['#c93c22', '#f2b63d'], 20);
      num(140, 40, '+3', '#ffd84d');
    }
  },
  navod:
    'Táhni prstem nebo myší po obrázku, drž tlačítka nebo šipky. Za odražený míček je bod, za zásah skřetovy zdi tři. Hraje se, dokud míček netrefí tvou zeď.',
  panel: () =>
    `<div class="btns hold"><button type="button" class="b go" data-dir="-1" tabindex="-1">Nahoru</button><button type="button" class="b go" data-dir="1" tabindex="-1">Dolů</button></div>`,
  stisk(g, e) {
    const d = e.target.closest('[data-dir]');
    if (e.target !== cv && !d) return;
    e.preventDefault();
    if (g.phase === 'ready') g.phase = 'run';
    if (d) {
      g.dir = +d.dataset.dir;
      g.to = null;
    } else aimAt(g, e);
  },
  pohyb(g, e) {
    if (g.phase === 'run') aimAt(g, e);
  },
  klavesa(g, e) {
    if (e.key !== ' ' && !KD[e.key]) return;
    e.preventDefault();
    if (g.phase === 'ready') g.phase = 'run';
    if (KD[e.key]) {
      g.dir = KD[e.key];
      g.to = null;
    }
  },
  klavesaKonec(g, e) {
    if (KD[e.key] === g.dir) g.dir = 0;
  },
  pusteni(g) {
    g.dir = 0;
  },
};
