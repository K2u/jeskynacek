'use strict';
const Snd = (() => {
  let ac, out, mus, fx, nb, timer, track, step = 0, next = 0, vol = true; const last = {};
  function init() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const cmp = ac.createDynamicsCompressor(); cmp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = vol ? .7 : 0; out.connect(cmp);
    mus = ac.createGain(); mus.gain.value = .32; mus.connect(out); fx = ac.createGain(); fx.gain.value = .6; fx.connect(out);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ac.currentTime + .05; timer = setInterval(sched, 40);
  }
  const env = (t, a, v, d, dst) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + d); g.connect(dst); return g; };
  // dvouoperátorová FM syntéza, zvuk starých zvukovek
  function fm(t, f, d, v, ratio = 1, idx = 2, dst = mus, slide = 0) {
    const c = ac.createOscillator(), m = ac.createOscillator(), mg = env(t, .002, f * idx, d * .7, c.frequency), g = env(t, .004, v, d, dst);
    c.frequency.setValueAtTime(f, t); if (slide) c.frequency.exponentialRampToValueAtTime(slide, t + d);
    m.frequency.value = f * ratio; m.connect(mg); c.connect(g); c.start(t); m.start(t); c.stop(t + d + .05); m.stop(t + d + .05);
  }
  function nz(t, d, v, f0, f1, dst = fx, type = 'lowpass') {
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; q.type = type;
    q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(q); q.connect(env(t, .002, v, d, dst)); s.start(t, Math.random() * .5); s.stop(t + d + .05);
  }
  const hz = n => 440 * 2 ** ((n - 69) / 12), _ = 0;
  const T = {
    hangar: { bpm: 92, root: [45,45,41,43], bass: [1,_,_,_,_,_,1,_,_,_,1,_,_,_,_,_], lead: [64,_,_,_,_,_,67,_,69,_,_,_,_,_,_,_, 72,_,_,71,_,_,67,_,64,_,_,_,_,_,_,_, 65,_,_,_,_,_,69,_,72,_,_,_,76,_,_,_, 74,_,_,_,71,_,_,_,67,_,_,_,_,_,_,_], k: [1,_,_,_,_,_,_,_,1,_,_,_,_,_,_,_], s: [_,_,_,_,_,_,_,_,_,_,_,_,1,_,_,_], minor: [1,1,0,0] },
    fly: { bpm: 138, root: [38,34,43,45], bass: [1,_,1,2,1,_,1,1,2,_,1,_,1,2,1,2], lead: [_,_,69,_,74,_,_,77,_,_,76,_,74,_,72,_, 74,_,_,_,70,_,_,_,_,_,65,_,70,_,74,_, _,_,79,_,_,77,_,74,_,_,70,_,74,_,_,_, 73,_,_,76,_,_,81,_,_,_,79,_,76,_,73,_], k: [1,_,_,_,1,_,_,1,1,_,_,_,1,_,_,_], s: [_,_,_,_,1,_,_,_,_,_,_,_,1,_,_,1], minor: [1,0,1,0] },
    boss: { bpm: 158, root: [40,41,40,46], bass: [1,1,2,1,1,2,1,1,2,1,1,2,1,2,1,2], lead: [76,_,_,_,_,_,75,_,76,_,_,_,71,_,_,_, 77,_,_,_,_,_,76,_,72,_,_,_,69,_,_,_, 76,_,79,_,_,_,78,_,76,_,71,_,_,_,67,_, 70,_,_,74,_,_,77,_,_,_,76,_,74,_,70,_], k: [1,_,_,1,_,_,1,_,1,_,_,1,_,_,1,_], s: [_,_,_,_,1,_,_,_,_,_,_,_,1,_,1,_], minor: [1,0,1,0] },
  };
  function sched() {
    if (!track || ac.state !== 'running') { next = ac.currentTime + .05; return; }
    if (next < ac.currentTime - .3) next = ac.currentTime;
    while (next < ac.currentTime + .15) {
      const K = T[track], i = step % 16, bar = (step >> 4) % 4, big = (step >> 6) % 4, t = next, len = 15 / K.bpm, r = K.root[bar];
      if (K.bass[i]) fm(t, hz(r + (K.bass[i] - 1) * 12), len * 1.8, .5, 1, 2.6);
      if (big && K.lead[step % 64]) fm(t, hz(K.lead[step % 64] + (big === 3 ? 12 : 0)), len * 4, .2, 2, big === 2 ? 3 : 1.4);
      if (i % 8 === 0) for (const q of [12, K.minor[bar] ? 15 : 16, 19]) fm(t, hz(r + q), len * 7, .085, 1, 1);
      if (track !== 'hangar' && i % 2 === 0) fm(t, hz(r + 24 + [0, 7, 12, 7][(i >> 1) % 4]), len, .05, 3, 1);
      if (K.k[i]) fm(t, 140, .16, .75, .5, 1, mus, 42);
      if (K.s[i]) { nz(t, .13, .4, 5200, 1400, mus, 'bandpass'); fm(t, 190, .08, .25, 1.4, 2); }
      if (i % 2 === 0) nz(t, .03, i % 4 ? .15 : .08, 9000, 8000, mus, 'highpass');
      step++; next += len;
    }
  }
  const F = {
    gun: t => { nz(t, .05, .16, 3000, 700); fm(t, 300, .05, .09, 1.5, 3, fx, 120); },
    rocket: t => nz(t, .28, .25, 500, 2600), bomb: t => fm(t, 700, .3, .1, 1, .2, fx, 200),
    beam: t => fm(t, 210, .09, .12, 7, 3, fx), arc: t => nz(t, .07, .16, 2500, 6000, fx, 'bandpass'),
    hit: t => fm(t, 900, .03, .06, 2.7, 2, fx), boom0: t => nz(t, .35, .5, 1500, 90),
    boom1: t => { nz(t, .6, .75, 1100, 50); fm(t, 110, .4, .4, .5, 2, fx, 30); }, boom2: t => { nz(t, 1.3, 1, 900, 35); fm(t, 90, 1, .6, .5, 3, fx, 22); },
    shield: t => fm(t, 520, .14, .2, 1.4, 4, fx, 260), hurt: t => { nz(t, .2, .5, 2400, 200); fm(t, 160, .2, .35, 1.4, 5, fx, 70); },
    cash: t => { fm(t, 880, .08, .18, 2, 1, fx); fm(t + .07, 1320, .14, .18, 2, 1, fx); }, click: t => fm(t, 440, .05, .14, 2, 1, fx),
    no: t => fm(t, 130, .18, .25, 1, 3, fx), alarm: t => { for (let i = 0; i < 3; i++) fm(t + i * .36, 620, .28, .22, 1, 1.2, fx, 410); }, shoot: t => fm(t, 420, .09, .07, 2, 2, fx, 180),
  };
  return {
    init, play(n) { if (!ac || !vol || ac.state !== 'running') return; const t = ac.currentTime; if (t - (last[n] || 0) < .045) return; last[n] = t; F[n](t); },
    music(n) { if (track !== n) { track = n; step = 0; } },
    toggle() { vol = !vol; if (ac) out.gain.value = vol ? .7 : 0; return vol; }, get on() { return vol; },
  };
})();
