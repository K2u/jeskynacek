'use strict';
/* ===== Minihry: společná část =====
   Nová minihra: nový soubor v js/minihry/, v něm MINIHRY.klíč={…}, a odkaz na něj v index.html.
     n, popis, ikona = název a text v nabídce; rekord = pod jakým jménem se ukládá rekord;
     nova() = počáteční stav, vždy s type (stejný jako klíč), phase:'ready' a score:0;
     krok(g,r) = jeden krok, 60 za sekundu, vrací '' | název události | 'konec';
     efekt(g,e) = zvuk a jiskry k události; kresli(t) = celý obrázek;
     každá hra běží, dokud hráč neprohraje, a hraje se o rekord; nepovinně objevena(s) = kdy je v nabídce, pak = věta po dohrání, když už hrát nejde;
     velka:true = velká hra ve vlastní složce, hraje se na velké konzoli a má jiná pole, viz velke.js;
     ostatní jsou na kapesní (ikona 'kapesni'). Velkou konzoli jde získat, teprve když ve hře nějaká velká hra je;
     body = slovo u skóre, prohra = nadpis po konci bez rekordu, navod = pravidla (na mobilu schovaná pod otazníkem), panel() = tlačítka;
     ovládání: stisk(g,e), klavesa(g,e), nepovinně pohyb(g,e), klavesaKonec(g,e), pusteni(g). */
const MINIHRY = {};
const jeVelka = () => Object.values(MINIHRY).some(h => h.velka);
/* bez jediného bodu se radost nezvedne (a neubude ani sytost) */
function reward(s, g) {
  if (!g.score) return { joy: 0, rec: false };
  const o = s.joy,
    h = MINIHRY[g.type] || MINIHRY.let,
    b = h.rekord,
    rec = g.score > s[b];
  s.joy = clamp(s.joy + 10 + Math.floor(g.score / (h.za || 1)) * 5, 0, 100);
  if (rec) s[b] = g.score;
  tire(s, 6, 0);
  return { joy: s.joy - o, rec };
}

let game = null,
  gAcc = 0,
  gLast = 0;
const mini = (k, m = 'ok') => {
  const s = S.promena;
  return (
    cache['m' + k + s + m] ||
    (cache['m' + k + s + m] = (() => {
      const a = new Art(0.62);
      PET[k](a, m, s);
      return a.done();
    })())
  );
};
function stepGame(t) {
  const g = game,
    dt = clamp(t - gLast, 0, 60);
  gLast = t;
  if ($('dlg').open) gAcc = 0;
  else gAcc += dt;
  while (gAcc >= 16.6) {
    gAcc -= 16.6;
    const e = MINIHRY[g.type].krok(g, Math.random);
    if (e && e !== 'konec') {
      MINIHRY[g.type].efekt(g, e);
      if ($('gs')) $('gs').textContent = g.score;
    }
    if (e === 'konec') {
      shake = 10;
      endGame();
      save();
      render();
      break;
    }
  }
}
const hratelna = k => {
  const h = MINIHRY[k];
  if (h && h.velka) return S.velkaHra ? S.velkaHra === k : S.velka > 0;
  return !!h && (!h.objevena || h.objevena(S));
};
function endGame() {
  if (!game || game.done) return;
  game.phase = 'over';
  game.done = reward(S, game);
  game.done.t = performance.now();
  game.done.h = hlaska(game.score ? 'hra' : 'hra-nula', S.kind);
  cv.classList.remove('fly');
  snd(game.done.rec ? 'win' : 'no');
}
/* hry na konzoli: hráč si vybere jednu,
   první dotek nebo klávesa ji spustí a teprve tím jednu konzoli spotřebuje */
const zacni = g => {
  if (g.phase === 'ready') {
    g.phase = 'run';
    if (S.konzole) S.konzole--;
    save();
  }
};
const KONZOLE_PAK =
  'Konzole dohrála a zmizela, další už doma není. Hlídá ji boss a v hlubších patrech ji občas mají i jiné příšery.';
