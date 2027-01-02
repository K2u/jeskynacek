'use strict';
/* Syntetizované zvuky a původní hudba (WebAudio, žádné soubory). */
const Sound = (() => {
  let ac = null, master, music, noiseBuf, muted = false, song = null, step = 0, next = 0;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .5;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    music = ac.createGain(); music.gain.value = .5; music.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(tick, 40);
  }
  function tone(f0, f1, dur, type = 'square', vol = .2, t = 0, out = master) {
    if (!ac) return; const s = Math.max(ac.currentTime, t), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + dur);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.001, s + dur); o.connect(g); g.connect(out); o.start(s); o.stop(s + dur + .02);
  }
  function noise(dur, freq, vol = .2, t = 0, type = 'lowpass', out = master) {
    if (!ac) return; const s = Math.max(ac.currentTime, t), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.001, s + dur);
    n.connect(f); f.connect(g); g.connect(out); n.start(s, Math.random() * .4, dur + .02);
  }
  const now = d => ac ? ac.currentTime + d : 0;
  const fx = {
    jump: () => tone(190, 430, .14, 'square', .1), swing: () => noise(.1, 1500, .16, 0, 'bandpass'), step: () => noise(.03, 500, .05),
    hit: () => { noise(.1, 900, .4); tone(160, 55, .12, 'square', .22); }, kill: () => { noise(.16, 700, .35); tone(330, 70, .22, 'sawtooth', .16); },
    clang: () => { tone(900, 700, .12, 'square', .1); tone(1370, 1100, .1, 'triangle', .14); },
    eat: () => { tone(520, 620, .06, 'square', .1); tone(780, 940, .08, 'square', .1, now(.06)); }, flint: () => { tone(1200, 1500, .05, 'triangle', .2); tone(1600, 1900, .07, 'triangle', .2, now(.05)); },
    hurt: () => { tone(420, 110, .28, 'sawtooth', .22); noise(.08, 1200, .2); }, slam: () => { tone(120, 32, .32, 'sine', .7); noise(.25, 400, .5); },
    crack: () => { noise(.3, 800, .5); for (let i = 0; i < 3; i++) noise(.07, 1800, .2, now(.05 * i + .05)); }, bounce: () => tone(160, 620, .24, 'triangle', .35),
    toss: () => { tone(600, 380, .1, 'triangle', .15); noise(.06, 2500, .1, 0, 'bandpass'); }, splash: () => { noise(.4, 1300, .35, 0, 'bandpass'); tone(300, 80, .3, 'sine', .25); },
    fire: () => { noise(.5, 700, .3); [57, 64, 69, 76].forEach((n, i) => tone(hz(n), hz(n), .3, 'triangle', .22, now(i * .08))); },
    idol: () => [62, 69, 74, 78, 81].forEach((n, i) => tone(hz(n), hz(n), .4, 'triangle', .25, now(i * .09))),
    life: () => [67, 71, 74, 79].forEach((n, i) => tone(hz(n), hz(n), .2, 'square', .1, now(i * .1))),
    sizzle: () => { noise(.5, 3500, .3, 0, 'highpass'); tone(260, 60, .35, 'sawtooth', .14); }, geyser: () => noise(.7, 2200, .14, 0, 'bandpass'), spit: () => { noise(.15, 900, .25); tone(300, 120, .16, 'sawtooth', .12); },
    thunder: () => { noise(1.1, 260, .6); noise(.12, 3000, .22); }, gust: () => noise(1, 800, .2, 0, 'bandpass'), stone: () => { noise(.6, 300, .5); tone(80, 50, .5, 'square', .12); },
    zap: () => { for (let i = 0; i < 5; i++) tone(1500 - i * 160, 200, .05, 'sawtooth', .13, now(i * .04)); noise(.25, 5000, .2, 0, 'highpass'); }, tide: () => noise(1.6, 600, .25, 0, 'bandpass'), blop: () => tone(300, 900, .09, 'sine', .25),
    roar: () => { tone(95, 42, .9, 'sawtooth', .45); tone(70, 38, 1, 'square', .25); noise(.9, 350, .5); },
    die: () => [64, 60, 57, 50].forEach((n, i) => tone(hz(n), hz(n - 1), .24, 'square', .13, now(i * .17))),
    win: () => [57, 60, 64, 69, 67, 69, 72, 76].forEach((n, i) => tone(hz(n), hz(n), i === 7 ? .9 : .2, 'triangle', .3, now(i * .15))), menu: () => tone(440, 660, .08, 'square', .1)
  };
  /* Notace: každý znak = šestnáctina, '.' pauza, písmeno = stupeň stupnice. */
  const SONGS = {
    field: { bpm: 108, root: 57, scale: [0, 3, 5, 7, 10], lead: ['f..e.c..e.f.h...', 'g..f.e..c...b...', 'f..e.c..e.f.i...', 'h.g.f..e.c......', 'c.c.e..f..h.f...', 'i..h.f..g...e...', 'c.c.e..f..h.k...', 'j.h.g..e.f......'], bass: ['a..a..c.a...d...', 'a..a..c.e...d...'], drum: ['x..o..x.x.o...s.', 'x..o..x.x.o.s.ss'] },
    cave: { bpm: 84, root: 50, scale: [0, 2, 3, 7, 8], lead: ['f.......h...g...', '....e.......c...', 'f.......i...h...', '....g...e.......'], bass: ['a.......a.....b.', 'a.......d.......'], drum: ['x.........o.....', 'x.....x.........'] },
    ice: { bpm: 96, root: 62, scale: [0, 2, 5, 7, 9], lead: ['f...h...j...h.g.', 'e...g...h.......', 'f...h...k...j.h.', 'g.e.c...d.......'], bass: ['a.....c.....d...', 'd.....c.....b...'], drum: ['x.....s...o...s.', 'x...s.....o.s...'] },
    hot: { bpm: 116, root: 55, scale: [0, 2, 3, 7, 9], lead: ['c.f..e.f....h.g.', 'f..e..c.e.......', 'c.f..e.f....i.h.', 'k.h.g..e.f......'], bass: ['a..a.a..d..d.c..', 'a..a.a..c..b....'], drum: ['x.sox.s.xo.sx.o.', 'x.sox.s.xoosx.oo'] },
    lava: { bpm: 126, root: 48, scale: [0, 1, 3, 7, 8], lead: ['k..j..h.k.......', 'k..j..h.i.h.....', 'm..k..j.h..i.h..', 'g...h...f.......'], bass: ['a.a.a.a.b.a.a.d.', 'a.a.a.a.e.d.c.b.'], drum: ['x..sx..ox..sx.oo', 'x..sx..ox.osxoxo'] },
    sea: { bpm: 112, root: 60, scale: [0, 2, 4, 7, 9], lead: ['c..e..f...h.f...', 'e..c..d...b.....', 'c..e..f...i.h...', 'f.e.c..d.c......'], bass: ['a...d...c...b...', 'd...c...b...a...'], drum: ['x..so..sx.xso.s.', 'x..so..sx.xsoxoo'] },
    deep: { bpm: 92, root: 47, scale: [0, 2, 3, 7, 10], lead: ['f...j...i...h...', 'g.......e.......', 'f...j...k...i...', 'h...g...f.......'], bass: ['a.....a...d.....', 'c.....c...b.....'], drum: ['x...s...o.....s.', 'x...s...o..x..s.'] },
    boss4: { bpm: 160, root: 46, scale: [0, 1, 3, 6, 8], lead: ['k..n..m.k..j..h.', 'k..n..p.o.n.m...', 'p.p.o.n.m.n.k...', 'h.j.k.m.n.m.k.j.'], bass: ['a.a.d.a.a.a.e.d.', 'b.b.e.b.d.c.b.a.'], drum: ['x.sox.sxx.sox.oo', 'x.sox.sxxoxoxsoo'] },
    jungle: { bpm: 104, root: 52, scale: [0, 3, 5, 7, 10], lead: ['k...h.i...g.....', 'f..g.h......e...', 'k...m.k...i.h...', 'g..h.f..........'], bass: ['a..c..a...d..c..', 'a..c..e...d.....'], drum: ['x..oo.x..s.o..s.', 'x..oo.xs.o.oo.s.'] },
    ruin: { bpm: 88, root: 49, scale: [0, 1, 5, 7, 8], lead: ['f.....g.f...e...', 'd.......e.......', 'f.....i.h...g...', 'f...............'], bass: ['a.......b.......', 'a.......d...c...'], drum: ['x.....o.....o...', 'x.....o...s.s...'] },
    storm: { bpm: 132, root: 54, scale: [0, 2, 3, 7, 8], lead: ['h..i..h.f...g...', 'e..f..g.h.......', 'k..j..h.i..h..g.', 'f...g...h.......'], bass: ['a.a.c.a.d.a.c.a.', 'd.d.e.d.c.c.b.b.'], drum: ['x.s.ox.sx.s.oxss', 'x.s.ox.sx.xxo.oo'] },
    boss3: { bpm: 156, root: 50, scale: [0, 2, 3, 6, 7], lead: ['k.n.m.k.j.k.h...', 'k.n.m.k.o.n.m...', 'p.o.n.m.n.m.k.j.', 'h.j.k...m.k.....'], bass: ['a.aab.a.d.ddc.b.', 'c.ccd.c.e.eed.b.'], drum: ['x.sxo.s.xxs.o.ss', 'x.sxo.s.xoxoxoxo'] },
    boss2: { bpm: 150, root: 45, scale: [0, 3, 5, 6, 10], lead: ['k.kmk.i.k.n.m.k.', 'k.kmk.i.h...i...', 'p..n..m.n.m.k.i.', 'h.i.k.m.k.......'], bass: ['a.aaa.a.c.a.d.c.', 'a.aaa.a.e.d.c.b.'], drum: ['x.s.o.sxx.x.o.s.', 'xxs.o.s.x.xoooxo'] },
    boss: { bpm: 142, root: 52, scale: [0, 1, 4, 5, 7], lead: ['f.f.g.f.h.g.f.e.', 'f.f.g.f.i...h...', 'k.j.i.h.i.h.g.f.', 'g.g.h.g.e...f...'], bass: ['a.aba.a.a.aba.c.', 'd.ded.d.c.cbc.b.'], drum: ['x.s.o.s.x.x.o.s.', 'x.s.o.s.x.xoo.oo'] }
  };
  const note = (s, ch) => { const d = ch.charCodeAt(0) - 97; return s.root + s.scale[d % 5] + 12 * Math.floor(d / 5); };
  function tick() {
    if (!ac || !song || ac.state !== 'running') return;
    const s = SONGS[song], dt = 60 / s.bpm / 4;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .15) {
      const bar = step >> 4, i = step & 15, at = next;
      const l = s.lead[bar % s.lead.length][i], b = s.bass[bar % s.bass.length][i], d = s.drum[bar % s.drum.length][i];
      if (l !== '.') { const f = hz(note(s, l)); tone(f, f, .32, 'triangle', .34, at, music); tone(f * 4, f * 4, .07, 'sine', .1, at, music); if (song === 'cave') tone(f, f, .3, 'triangle', .1, at + dt * 3, music); }
      if (b !== '.') { const f = hz(note(s, b) - 24); tone(f, f, .22, 'square', .15, at, music); }
      if (d === 'x') { tone(130, 42, .2, 'sine', .65, at, music); noise(.03, 600, .15, at, 'lowpass', music); }
      if (d === 'o') { tone(240, 120, .13, 'sine', .42, at, music); noise(.04, 1600, .12, at, 'bandpass', music); }
      if (d === 's') noise(.045, 6000, .13, at, 'highpass', music);
      next += dt; step++;
    }
  }
  return {
    init, play: n => { if (ac) fx[n](); }, song: n => { if (n !== song) { song = n; step = 0; next = 0; } },
    toggle: () => { muted = !muted; if (ac) master.gain.value = muted ? 0 : .5; return muted; }, get muted() { return muted; }
  };
})();
