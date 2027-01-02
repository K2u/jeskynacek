'use strict';
/* ===== Velké hry =====
   Každá je samostatná stránka ve vlastní složce a běží v okně přes celou obrazovku, čas do spánku při ní utíká dál.
   Jedna velká konzole = jedna hra. Rozehraná zůstává v S.velkaHra, dokud neskončí, a do té doby jinou velkou spustit nejde.
   Hra dostane v adrese profil=klíč, pod kterým si má ukládat postup, a zvuk=0, když jsou zvuky vypnuté. Zpátky posílá:
     {klíč: 'konec', mise} hned po výhře nebo prohře, mise = výsledek do rekordu; {klíč: 'domu'} = zavřít okno.
     vysledek(m) = výsledek slovy; znovu = věta u rozehrané hry; za = kolik výsledku přidá radost jako jeden bod (jinak 1);
     drzi:true = uložené údaje jsou rekordy a nová hra je nemaže (smažou se, až když rekord nemá ani postavička);
     postava:true = hra dostane v adrese za # obrázek postavičky. */
MINIHRY.letoun = {
  velka: true,
  n: 'Letoun',
  popis: 'sestřel nepřátele a vylepšuj letoun',
  ikona: 'konzole',
  rekord: 'best6',
  adresa: 'js/minihry/letoun/index.html',
  profil: 'srsen-',
  vysledek: m => pl(m, 'bod', 'body', 'bodů'),
  znovu: 'Nedokončená mise začne od začátku.',
  celkem: 999999,
  za: 500,
};
MINIHRY.vez = {
  velka: true,
  n: 'Věž',
  popis: 'skákej nahoru a uteč před vodou, na jednu konzoli 10 pokusů',
  ikona: 'konzole',
  rekord: 'best7',
  adresa: 'js/minihry/vez/index.html',
  profil: 'vez-',
  vysledek: m => `${m}. patro`,
  znovu: 'Zbylé pokusy ti zůstaly.',
  celkem: 9999,
  za: 10,
  drzi: true,
  postava: true,
};
let velkaOkno = null; // otevřená hra: {k: klíč, ram: iframe, konec: věta po dohrání}
function spustVelkou(k) {
  const h = MINIHRY[k];
  if (!S.velkaHra) {
    S.velka--;
    S.velkaHra = k;
    try {
      if (!h.drzi || !S[h.rekord]) localStorage.removeItem(h.profil + KEY);
    } catch (e) {}
  }
  const ram = document.createElement('iframe');
  ram.title = h.n;
  ram.src = `${h.adresa}?profil=${KEY}${S.sound ? '' : '&zvuk=0'}${h.postava ? '#' + petArt(S.kind, 'ok', S.promena).toDataURL() : ''}`;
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
    o.konec = `${h.n}: ${h.vysledek(mise)}.${d.joy ? ` Radost +${d.joy} %.` : ''}`;
    save();
  }
  if (z[o.k] === 'domu') {
    zavriVelkou();
    render();
  }
});
