'use strict';
/* ===== Zvuk ===== */
let AC = null;
const SND = {
  ok: [523, 659, 784],
  no: [220, 165],
  hit: [180, 120],
  hurt: [140, 90],
  win: [523, 659, 784, 1047],
  coin: [988, 1319],
  eat: [300, 360, 300],
  wash: [700, 900, 1100],
  sleep: [440, 392, 330, 262],
  click: [420],
  pip: [1500, 1900],
  hrnec: [200, 260, 220, 280],
};
function snd(k, delay = 0) {
  if (!S || !S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    SND[k].forEach((f, i) => {
      const o = AC.createOscillator(),
        g = AC.createGain(),
        t = AC.currentTime + delay + i * 0.09;
      o.type = k === 'hit' || k === 'hurt' ? 'sawtooth' : 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g).connect(AC.destination);
      o.start(t);
      o.stop(t + 0.13);
    });
  } catch (e) {}
}
