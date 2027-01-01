'use strict';
/* ===== Velké hry =====
   Každá je samostatná stránka ve vlastní složce a běží v okně přes celou obrazovku, čas do spánku při ní utíká dál.
   Jedna velká konzole = jedna hra. Rozehraná zůstává v S.velkaHra, dokud neskončí, a do té doby jinou velkou spustit nejde.
   Hra dostane v adrese profil=klíč, pod kterým si má ukládat postup, a zvuk=0, když jsou zvuky vypnuté. Zpátky posílá:
     {letoun: 'konec', mise} hned po výhře nebo prohře, mise = kolik jich hráč splnil; {letoun: 'domu'} = zavřít okno. */
MINIHRY.letoun = {
  velka: true,
  n: 'Letoun',
  popis: 'sestřel nepřátele a vylepšuj letoun',
  ikona: 'konzole',
  rekord: 'best6',
  adresa: 'js/minihry/letoun/index.html',
  profil: 'srsen-',
  celkem: 9,
};
let velkaOkno = null; // otevřená hra: {k: klíč, ram: iframe, konec: věta po dohrání}
function spustVelkou(k) {
  const h = MINIHRY[k];
  if (!S.velkaHra) {
    S.velka--;
    S.velkaHra = k;
    try {
      localStorage.removeItem(h.profil + KEY);
    } catch (e) {}
  }
  const ram = document.createElement('iframe');
  ram.title = h.n;
  ram.src = `${h.adresa}?profil=${KEY}${S.sound ? '' : '&zvuk=0'}`;
  ram.onload = () => ram.focus();
  $('velkaNazev').textContent = h.n;
  $('velka').append(ram);
  $('velka').hidden = false;
  toast('');
  velkaOkno = { k, ram, konec: '' };
}
function zavriVelkou() {
  if (!velkaOkno) return;
  velkaOkno.ram.remove();
  $('velka').hidden = true;
  if (velkaOkno.konec) toast(velkaOkno.konec);
  velkaOkno = null;
  view = 'home';
}
addEventListener('message', e => {
  const o = velkaOkno,
    z = e.data;
  if (!o || e.source !== o.ram.contentWindow || !z || !S) return;
  if (z[o.k] === 'konec' && S.velkaHra === o.k) {
    const h = MINIHRY[o.k],
      mise = clamp(Math.floor(+z.mise) || 0, 0, h.celkem),
      d = reward(S, { type: o.k, score: mise });
    S.velkaHra = '';
    o.konec = `${h.n}: splněné mise ${mise} z ${h.celkem}.${d.joy ? ` Radost +${d.joy} %.` : ''}`;
    save();
  }
  if (z[o.k] === 'domu') {
    zavriVelkou();
    render();
  }
});
