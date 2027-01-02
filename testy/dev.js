/* zkušební režim: všechna tlačítka, spouští se s ?dev */
const out = [];
let pass = 0;
const T = (n, c) => {
  if (!c) out.push('FAIL ' + n);
  else pass++;
};
window.onerror = (m, s, l) => {
  out.push('ERR ' + m + ' ' + l);
};
try {
  const H = HRA,
    B = () => [...document.querySelectorAll('#dev button')],
    cl = t => {
      const b = B().find(b => b.textContent === t);
      if (!b) return T('chybí ' + t, false);
      b.click();
    };
  localStorage.clear();
  localStorage.jeskynacek = 'skutečný';
  H.S = null;
  cl('Úroveň 10');
  T('založí postavičku', H.S && H.S.lvl === 10);
  cl('Golem');
  T('golem', H.S.kind === 'golem');
  cl('Úroveň 1');
  cl('Těsně před proměnou');
  T('před proměnou', H.S.lvl === 4);
  H.S.joy = 20;
  doAct('shop');
  const delala = [];
  for (let i = 0; i < 7; i++) {
    cl('Ať si něco dělá');
    delala.push(cin && H.pokoj + ':' + cin.co);
  }
  T('pokaždé něco jiného ' + delala, view === 'home' && !delala.includes(null) && new Set(delala).size === 7);
  cl('1. patro: příšera');
  T('souboj', !!H.S.run.fight);
  cl('Příšera má 1 zdraví');
  H.doAct('act:utok');
  cl('Odpovědět správně');
  T('proměna', H.S.lvl === 5 && H.S.notice && H.S.notice.promena === 1);
  H.FLOORS.forEach((f, i) => {
    cl(i + 1 + '. patro: boss');
    T('boss ' + (i + 1), H.S.run.floor === i + 1 && !!H.S.run.fight.m.boss && !H.S.notice);
  });
  cl('Já mám 1 zdraví');
  H.doAct('act:utok');
  for (let i = 0; i < 20 && !H.S.notice; i++) {
    if (H.S.run.fight.q) cl('Odpovědět špatně');
    else {
      H.doAct('understood');
      H.S.hp = 1;
      H.doAct('act:utok');
    }
  }
  T('prohra', H.S.notice && H.S.notice.k === 'lose');
  for (const k in H.MINIHRY) {
    cl(H.MINIHRY[k].n);
    if (H.MINIHRY[k].velka) {
      T('velká hra ' + k, H.velkaOkno && H.velkaOkno.k === k);
      document.getElementById('velkaDomu').click();
      H.S.velkaHra = '';
      continue;
    }
    T('minihra ' + k, H.game && H.game.type === k && !H.S.notice && !H.S.run);
  }
  cl('Vše na 15 %');
  T('péče', H.S.food === 15);
  cl('Hned se vyspat');
  H.S.sleep = Date.now();
  cl('Hned se vyspat');
  T('vyspaná', H.napLeft(H.S, Date.now()) === 0);
  for (let i = 0; i < 3; i++)
    for (const b of B()) {
      b.click();
      T('tlačítko ' + b.textContent, !!H.S && document.getElementById('panel').innerHTML.length > 50);
    }
  T('uloženo zvlášť', localStorage.jeskynacek === 'skutečný' && !!localStorage['jeskynacek-dev']);
} catch (e) {
  out.push('EXC ' + e.stack);
}
document.body.innerHTML = '<pre>PASS ' + pass + '\n' + [...new Set(out)].slice(0, 40).join('\n').replace(/</g, '&lt;') + '</pre>';
