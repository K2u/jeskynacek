'use strict';
/* ===== Velké hry =====
   Každá je samostatná stránka ve vlastní složce a běží v okně přes celou obrazovku, čas do spánku při ní utíká dál.
   Jedna velká konzole = jedna hra. Rozehraná zůstává v S.velkaHra, dokud neskončí, a do té doby jinou velkou spustit nejde.
   Hra dostane v adrese profil=klíč, pod kterým si má ukládat postup, a zvuk=0, když jsou zvuky vypnuté. Zpátky posílá:
     {klíč: 'konec', mise} hned po výhře nebo prohře, mise = výsledek do rekordu; {klíč: 'domu'} = zavřít okno.
     vysledek(m) = výsledek slovy; znovu = věta u rozehrané hry; za = kolik výsledku přidá radost jako jeden bod (jinak 1);
     drzi:true = uložené údaje jsou rekordy a nová hra je nemaže (smažou se, až když rekord nemá ani postavička);
     postava:true = hra dostane v adrese za # obrázek postavičky; postava:'vyrazy' = zmenšený ve čtyřech výrazech vedle sebe
     a navíc kdo=druh postavičky. */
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
MINIHRY.runa = {
  velka: true,
  n: 'Runa',
  popis: 'skákej, sbírej jídlo a poraz bosse ve třech kolech',
  ikona: 'konzole',
  rekord: 'best8',
  adresa: 'js/minihry/runa/index.html',
  profil: 'runa-',
  vysledek: m => pl(m, 'bod', 'body', 'bodů'),
  znovu: 'Pokračuješ od posledního ohně.',
  celkem: 9999999,
  za: 2000,
  postava: 'vyrazy',
};
function vyrazy() {
  const o = ['ok', 'blink', 'hurt', 'zivnuti'].map(m => mini(S.kind, m)),
    c = document.createElement('canvas');
  c.width = o[0].width * o.length;
  c.height = o[0].height;
  o.forEach((q, i) => c.getContext('2d').drawImage(q, i * q.width, 0));
  return c;
}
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
  const obr = h.postava && (h.postava === 'vyrazy' ? vyrazy() : petArt(S.kind, 'ok', S.promena));
  ram.src = `${h.adresa}?profil=${KEY}&kdo=${S.kind}${S.sound ? '' : '&zvuk=0'}${obr ? '#' + obr.toDataURL() : ''}`;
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
