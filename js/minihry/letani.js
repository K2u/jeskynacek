'use strict';
/* ===== Minihra Létání (60 kroků za sekundu) ===== */
const PX = 44;
const newGame = () => ({ type: 'let', phase: 'ready', y: 56, v: 0, score: 0, left: 0, gap: 75, last: [], pipes: [] });
/* výška průletu: vždy výrazně jinde než minule a jinde než předminule */
const nextGap = ([a, b], r) => {
  const o = [];
  for (let c = 36; c <= 82; c++)
    if (
      a == null ? Math.abs(c - 59) <= 15 : Math.abs(c - a) >= 16 && Math.abs(c - a) <= 36 && (b == null || Math.abs(c - b) >= 8)
    )
      o.push(c);
  return pick(o, r);
};
const flap = g => {
  if (g.phase === 'ready') g.phase = 'run';
  if (g.phase === 'run') g.v = -1.75;
};
/* vrací '' | 'bod' | 'konec'; první náraz ukončí let */
function gStep(g, r) {
  if (g.phase !== 'run') return '';
  g.v = Math.min(2.1, g.v + 0.1);
  g.y += g.v;
  if (g.y < 12) {
    g.y = 12;
    g.v = 0;
  }
  const l = g.pipes[g.pipes.length - 1];
  if (!l || l.x + g.gap < 205) {
    g.pipes.push({ x: l ? l.x + g.gap : 205, c: nextGap(g.last, r), h: g.left < 5 ? 29 : g.left < 10 ? 27 : 25, ok: false });
    g.last = [g.pipes[g.pipes.length - 1].c, ...g.last].slice(0, 2);
    g.left++;
    g.gap = g.left < 5 ? ri(70, 80, r) : g.left < 10 ? ri(64, 76, r) : ri(60, 72, r);
  }
  let e = '',
    hit = false;
  const sp = Math.min(1.4, 0.95 + g.score * 0.018); // od 25. překážky už nezrychluje
  for (const q of g.pipes) {
    q.x -= sp;
    if (!q.ok && q.x + 18 < PX - 9) {
      q.ok = true;
      g.score++;
      e = 'bod';
    }
    if (q.x < PX + 8 && q.x + 18 > PX - 8 && (g.y - 9 < q.c - q.h || g.y + 9 > q.c + q.h)) hit = true;
  }
  g.pipes = g.pipes.filter(q => q.x > -20);
  if (g.y > 108) {
    g.y = 108;
    hit = true;
  }
  if (hit) {
    g.phase = 'over';
    e = 'konec';
  }
  return e;
}
function drawFly(t) {
  const g = game;
  const T = g.phase === 'run' ? t * 0.05 : 0,
    far = x => (((x % 240) + 240) % 240) - 40;
  rc(0, 0, W, H, '#8fd0dc');
  rc(0, 66, W, 62, '#a9dcdf');
  rc(150, 14, 16, 16, '#f8eec0');
  rc(153, 11, 10, 22, '#f8eec0');
  rc(147, 17, 22, 10, '#f8eec0');
  for (const [x, y, w] of [
    [20, 22, 26],
    [110, 38, 20],
    [190, 16, 30],
  ]) {
    const X = far(x - T * 0.25);
    rc(X, y, w, 6, '#fff');
    rc(X + 5, y - 4, w - 12, 4, '#fff');
  }
  for (let i = 0; i < 5; i++) {
    const X = far(i * 48 - T * 0.5);
    for (let j = 0; j < 7; j++) rc(X + j * 3, 118 - j * 5 - (i % 2) * 8, 46 - j * 6, 6 + (i % 2) * 8, '#7fb58d');
  }
  rc(0, 118, W, 10, '#6ea34d');
  rc(0, 118, W, 2, '#8cc063');
  for (let i = 0; i < 9; i++) rc(far(i * 27 - T), 122, 8, 2, '#4d7a3c');
  for (const q of g.pipes) {
    const x = Math.round(q.x);
    for (const [y, b] of [
      [-2, q.c - q.h],
      [q.c + q.h, 118],
    ]) {
      rc(x - 1, y, 20, b - y, '#1c101f');
      rc(x, y, 18, b - y, '#8d7a92');
      rc(x, y, 4, b - y, '#b3a1b6');
      rc(x + 14, y, 4, b - y, '#665470');
      for (let j = y + 8; j < b - 2; j += 10) rc(x, j, 18, 1, '#665470');
    }
    rc(x - 4, q.c - q.h - 6, 26, 7, '#1c101f');
    rc(x - 3, q.c - q.h - 5, 24, 5, '#a893ac');
    rc(x - 4, q.c + q.h - 1, 26, 7, '#1c101f');
    rc(x - 3, q.c + q.h, 24, 5, '#a893ac');
  }
  {
    const a = mini(S.kind),
      y = Math.round(g.y);
    if (S.kind === 'golem') {
      rc(PX, y - 20, 1, 8, '#1c101f');
      G.fillStyle = '#1c101f';
      G.beginPath();
      G.arc(PX, y - 27, 9, 0, 7);
      G.fill();
      G.fillStyle = '#c93c22';
      G.beginPath();
      G.arc(PX, y - 27, 8, 0, 7);
      G.fill();
      rc(PX - 4, y - 32, 3, 4, '#f39a8a');
    }
    G.drawImage(a, PX - a.width / 2, y - a.height / 2);
  }
  if (g.phase === 'ready') {
    G.font = 'bold 13px "Trebuchet MS",sans-serif';
    G.textAlign = 'center';
    G.fillStyle = '#2a1a2c';
    G.fillText('Klepni a leť!', 118, 62);
    G.textAlign = 'left';
  }
}
MINIHRY.let = {
  n: 'Létání',
  popis: 'proleť mezi sloupy',
  ikona: 'radost',
  rekord: 'best',
  body: 'Překážky',
  prohra: 'Konec letu',
  nova: newGame,
  krok: gStep,
  kresli: drawFly,
  efekt(g, e) {
    if (e === 'bod') {
      snd('coin');
      burst(PX, g.y, ['#f2b63d', '#fff'], 8);
    }
  },
  navod:
    'Klepej na obrázek nebo na tlačítko, na počítači stačí mezerník. Proleť mezi sloupy, první náraz let ukončí. Jak daleko doletíš?',
  panel: () => `<button type="button" class="b go" id="flap" tabindex="-1">Mávnout</button>`,
  stisk(g, e) {
    if (e.target === cv || e.target.closest('#flap')) {
      e.preventDefault();
      flap(g);
    }
  },
  klavesa(g, e) {
    if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) flap(g);
    }
  },
};
