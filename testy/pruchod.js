{
  const o = [];
  const H = HRA;
  window.onerror = (m, s, l) => o.push('ERR ' + m + l);
  const ck = (n, c) => o.push((c ? 'ok ' : 'FAIL ') + n);
  const cl = s => {
    const e = document.querySelector('[data-a="' + s + '"]');
    if (!e || e.disabled) throw Error('chybí ' + s + ' ' + document.getElementById('panel').innerText);
    e.click();
  };
  try {
    localStorage.clear();
    H.S = null;
    document.getElementById('name').value = '<b>Áďa';
    document.getElementById('name').dispatchEvent(new Event('input', { bubbles: true }));
    cl('kind:golem');
    cl('create');
    ck('create', H.S.kind === 'golem' && document.querySelector('#panel h2').textContent === '<b>Áďa');
    cl('feed');
    ck('feed', H.S.food === 100);
    H.S.clean = 40;
    H.S.joy = 60;
    H.render();
    cl('wash');
    ck('hláška před mytím', !!document.querySelector('.vtip') && document.querySelector('.vtip').textContent === H.S.care.q.h);
    ck('mytí chce odpověď', H.S.clean === 40 && !!H.S.care.q);
    cl('care:' + (H.S.care.q.ok ? 0 : 1));
    ck(
      'po chybě zůstane špína a ubude radost',
      H.S.clean === 40 && H.S.joy === 52 && /Špína zůstává/.test(document.getElementById('panel').innerText),
    );
    cl('wash');
    cl('care:' + H.S.care.q.ok);
    ck('po správné odpovědi čisto', H.S.clean === 100 && H.S.joy === 44 && !document.querySelector('[data-a=wash]'));
    cl('home');
    H.S.joy = 20;
    H.render();
    {
      const c = document.getElementById('cv'),
        klep = (x, y) => {
          dojdi();
          const b = c.getBoundingClientRect();
          c.dispatchEvent(
            new MouseEvent('click', {
              bubbles: true,
              clientX: b.left + (x / 192) * b.width,
              clientY: b.top + (y / 128) * b.height,
            }),
          );
        },
        stav = () => [H.S.hp, H.S.food, H.S.clean, H.S.joy].join(),
        pred = stav();
      ck('mytí vede do koupelny', H.pokoj === 'koupelna');
      klep(70, 30);
      ck('vedle postavičky nic', !H.hlazeni);
      klep(84, 90);
      ck('pohlazení ukáže, co chybí', H.hlazeni.chce === 'radost' && !!document.querySelector('.vtip'));
      H.doAct('home');
      H.S.joy = 90;
      klep(84, 90);
      ck('spokojená nic nechce', H.hlazeni.chce === '' && !!document.querySelector('.vtip'));
      H.S.joy = 20;
      ck('pohlazení nemění ukazatele', stav() === pred);
      /* domeček */
      const P = (ty, x, y) => c.dispatchEvent(new PointerEvent(ty, { bubbles: true, pointerId: 7, clientX: x, clientY: y })),
        toast = () => document.getElementById('toast').textContent;
      klep(184, 30);
      ck('za koupelnou nic není', H.pokoj === 'koupelna');
      klep(176, 62);
      ck('kachnička je jen hračka', hracka.co === 'kachna' && stav() === pred);
      klep(140, 90);
      ck('čisté není co mýt', !H.S.care && /Koupel/.test(toast()));
      H.S.clean = 40;
      klep(140, 90);
      ck('vana chce odpověď', !!H.S.care.q && H.S.care.co === 'myti' && H.S.clean === 40);
      klep(6, 30);
      ck('při úloze se nechodí', H.pokoj === 'koupelna');
      H.doAct('home');
      klep(6, 30);
      ck('šipka do ložnice', H.pokoj === 'loznice' && odchod.smer === -1);
      klep(158, 20);
      ck('lampička zhasne', H.tma);
      klep(158, 20);
      klep(160, 70);
      ck('postel se ptá na spaní', !H.tma && H.S.sleep === null && !!document.querySelector('[data-a="sleepyes"]'));
      H.doAct('home');
      P('pointerdown', 100, 100);
      P('pointerup', 190, 110);
      ck('přejetí do kuchyně', H.pokoj === 'kuchyn');
      klep(84, 90);
      ck('klik po přejetí se nepočítá', !H.hlazeni);
      P('pointerdown', 100, 100);
      P('pointerup', 110, 190);
      ck('svislý tah nic', H.pokoj === 'kuchyn');
      H.S.food = 50;
      const maso = H.S.items.maso;
      klep(134, 78);
      ck('miska nakrmí', H.S.food === 75);
      klep(168, 78);
      ck('maso nakrmí', H.S.food === 100 && H.S.items.maso === maso - 1);
      klep(134, 78);
      ck('plné břicho', H.S.food === 100 && /Bříško/.test(toast()));
      dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
      ck('šipka na klávesnici', H.pokoj === 'loznice');
      H.doAct('meat');
      ck('bez masa se nikam nejde', H.pokoj === 'loznice');
      /* sama si něco dělá a ukazuje, co potřebuje */
      const bez = n => {
          for (let i = 0; i < n; i++) {
            if (odchod || prichod) dojdi();
            zijDoma();
          }
        },
        nech = (co, v) => {
          H.S.hp = H.S.food = H.S.clean = H.S.joy = 100;
          H.S.hp = maxHp(H.S);
          H.S.played = 0;
          if (co) H.S[co] = v;
          H.doAct('home');
          vyrus();
          dojdi();
        };
      if (!still.matches) {
        /* do jiné místnosti doskáče: ven pravým krajem, dovnitř zleva */
        nech('food', 50);
        dojdi('loznice');
        H.S.food = 50;
        H.doAct('feed');
        ck('nejdřív je vidět stará místnost', pokoj === 'loznice' && H.pokoj === 'kuchyn' && H.S.food === 75);
        const xs = [];
        for (let i = 0; i < 300 && (odchod || prichod); i++) {
          draw(0);
          xs.push([pokoj, postavaX]);
        }
        const zmena = xs.findIndex(q => q[0] === 'kuchyn');
        ck('odskáče vlevo ven ' + zmena, zmena > 30 && zmena < 90 && xs[zmena - 1][1] < -40);
        ck('přiskáče zprava ' + xs.length, xs[zmena][1] === 192 && xs.at(-1)[1] === 60 && xs.length < 180 && !poPrichodu);
        vedle(1);
        for (let i = 0; i < 20; i++) draw(0);
        vedle(-1);
        ck('cestou si to rozmyslí', !odchod && prichod && H.pokoj === 'kuchyn');
        vedle(1);
        vedle(1);
        for (let i = 0; i < 300 && (odchod || prichod); i++) draw(0);
        ck('dvě šipky hned po sobě', pokoj === 'koupelna' && postavaX === 60);
        for (const [co, v, kde, x] of [
          ['food', 30, 'kuchyn', 74],
          ['clean', 30, 'koupelna', 68],
          ['hp', 5, 'koupelna', 36],
          ['joy', 30, 'loznice', 60],
          ['played', LIMIT - 2 * MIN, 'loznice', 90],
        ]) {
          nech(co, v);
          const odkud = H.pokoj;
          bez(200);
          ck('nejdřív počká ' + co, H.pokoj === odkud);
          bez(600);
          ck('dojde si pro ' + co, H.pokoj === kde && Math.round(postavaX) === x && !cin);
          const S0 = stav();
          bez(300);
          ck('ukazatele stojí ' + co, stav() === S0);
          let hral = false;
          for (let i = 0; i < 400; i++) {
            bez(1);
            hral = hral || !!cin;
          }
          ck('i tak se občas zabaví ' + co, hral && H.pokoj === kde);
        }
        nech();
        H.S.predvede = 2;
        bez(200);
        ck('po bossovi předvádí souboj', cin && cin.co === 'boj' && cin.patro === 2);
        ck('hláška k tomu, co dělá', document.getElementById('vtip').textContent === vtip && !!vtip);
        vyrus();
        ck('vyrušená ho předvede znovu', H.S.predvede === 2);
        const S1 = stav();
        for (const b of FLOORS.keys()) {
          H.S.predvede = b + 1;
          vyrus();
          for (let i = 0; i < 620; i++) draw(0);
          ck('předvedla ' + b, H.S.predvede === 0 && !(cin && cin.co === 'boj'));
        }
        ck('předvádění nic nemění', stav() === S1);
        nech();
        sance = 1;
        H.doAct('home');
        vyrus();
        dojdi('kuchyn');
        napadlo(NAPADY.kuchyn[0]);
        const casti = [];
        for (let i = 0; i < 1100 && (cin || !casti.length); i++) {
          bez(1);
          if (vtip && casti.at(-1) !== vtip) casti.push(vtip);
        }
        ck('příběh má tři části ' + casti.length, casti.length === 3 && sance < 1);
        const videl = new Set();
        for (let i = 0; i < 1e6 && videl.size < 8; i++) {
          bez(1);
          videl.add(H.pokoj);
          if (cin) videl.add(cin.co);
          if (postavaX < 10 || postavaX > 100) throw Error('postavička mimo ' + postavaX);
        }
        ck('vystřídá nápady i místnosti: ' + [...videl], videl.size === 8);
        cin = { co: 'motyl', x: 60, konec: 470, n: 100 };
        P('pointerdown', 5, 5);
        ck('klepnutí ji vyruší', !cin && klid === 0);
        nech('food', 30);
        H.doAct('shop');
        klid = KLID;
        bez(50);
        ck('v obchodě čeká', klid === KLID);
      }
      const tvare = [100, 90, 89, 70, 69, 50, 49, 25, 24, 0].map(oblicej).join();
      ck('obličeje', tvare === 'smich,smich,radost,radost,klid,klid,smutek,smutek,plac,plac');
      const obraz = v => ((H.S.joy = v), H.render(), document.querySelectorAll('#bars .ico')[3].src);
      ck('ukazatel mění obličej', new Set([95, 75, 60, 30, 10].map(obraz)).size === 5);
      const ob = (c, m = 5, d = 21) => obloha(c, new Date(2027, m, d)),
        nebe = c => ob(c).barvy[1];
      ck(
        'ráno, den, večer, noc',
        [0, 0.5, 0.85, 1, 1.5, 2].map(nebe).join() ===
          ['rano', 'den', 'vecer', 'noc', 'noc', 'rano'].map(k => OBLOHA[k][1]).join(),
      );
      ck('stmívá se postupně', new Set([20, 22, 24, 26, 28, 29].map(m => nebe(m / 30))).size === 6);
      ck('měsíc až před spaním', !ob(0.9).noc && ob(0.95).noc && ob(1.9).noc && !ob(2).noc);
      ck('sníh jen v zimě', ob(0.5, 0, 5).zima && !ob(0.5, 6, 5).zima && !ob(0.5, 6, 5).snezi);
      for (let c = 0; c <= 2; c += 0.01) if (!(ob(c).p >= 0 && ob(c).p <= 1)) ck('dráha slunce ' + c, false);
      H.S.played = LIMIT / 2;
      ck('v půlce hraní je poledne', casDne(H.S) === 0.5);
      H.S.sleep = Date.now() - H.NAP;
      ck('vyspaná vidí ráno', casDne(H.S) === 2);
      H.S.sleep = null;
      H.S.items.maso = maso;
      H.S.played = 0;
      [H.S.hp, H.S.food, H.S.clean, H.S.joy] = pred.split(',').map(Number);
      H.doAct('home');
    }
    cl('games');
    ck('hrou pohlazení končí', !H.hlazeni);
    ck(
      'konzole je zatím tajná',
      !document.querySelector('[data-a="play:pravek"]') && !/Pravěk|konzol/i.test(document.body.innerText),
    );
    cl('play:let');
    const cv0 = document.getElementById('cv');
    cv0.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    ck('let začal klepnutím', H.game.phase === 'run');
    dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
    ck('mezerník', H.game.v < 0);
    cl('gend');
    ck('bez bodu bez radosti', H.S.joy === 20 && /nezvedne/.test(document.getElementById('panel').innerText));
    cl('play:let');
    H.game.score = 4;
    cl('gend');
    ck('radost po hře', H.S.joy === 50 && !!document.querySelector('[data-a="play:let"]'));
    cl('games');
    cl('play:tenis');
    {
      const P = (el, ty, o = {}) => el.dispatchEvent(new PointerEvent(ty, { bubbles: true, cancelable: true, ...o })),
        b = cv0.getBoundingClientRect();
      P(document.querySelector('[data-dir="1"]'), 'pointerdown');
      ck('tenis: tlačítko Dolů', H.game.phase === 'run' && H.game.dir === 1);
      P(document.body, 'pointerup');
      ck('tenis: puštění', H.game.dir === 0);
      P(cv0, 'pointermove', { clientY: b.top + b.height / 4 });
      ck('tenis: myš', Math.abs(H.game.to - 32) < 1);
      dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      ck('tenis: šipka', H.game.dir === -1 && H.game.to === null);
      dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }));
      ck('tenis: šipka puštěna', H.game.dir === 0);
      H.game.score = 2;
      H.S.joy = 20;
      cl('gend');
      ck('tenis: radost', H.S.joy === 40 && H.S.best2 === 2);
      H.S.joy = 50;
    }
    cl('home');
    H.S.hp = 20;
    H.render();
    cl('herb');
    cl('care:' + H.S.care.q.ok);
    ck('herb', H.S.hp === 32);
    cl('home');
    cl('bandage');
    cl('floors');
    cl('run:1');
    let n = 0,
      saved = false;
    while (n++ < 600 && H.S.floor === 1) {
      const s = H.S;
      if (s.notice) {
        cl('ok');
        continue;
      }
      if (!s.run) {
        s.hp = H.maxHp(s);
        s.food = s.clean = s.joy = 90;
        H.render();
        cl('floors');
        cl('run:1');
        continue;
      }
      const f = s.run.fight;
      if (!f) {
        const c = [...document.querySelectorAll('.map .can')];
        c[Math.floor(Math.random() * c.length)].click();
        continue;
      }
      if (!f.q && s.hp < H.maxHp(s) * 0.6) s.hp = H.maxHp(s);
      if (f.q) {
        const st = JSON.parse(localStorage.jeskynacek);
        if (!saved) {
          saved = true;
          ck('uložená rozehraná úloha', st.run.fight.q.id === f.q.id && H.validate(st).run.fight.hp === f.hp);
        }
        cl('ans:' + f.q.ok);
      } else if (f.fb && f.fb.wait) cl('understood');
      else cl(f.charge >= 3 ? 'act:spec' : 'act:utok');
    }
    ck('boss poražen v ' + n + ' krocích', H.S.floor === 2 && H.S.notice.boss === 1 && !H.S.run);
    ck('konzole objevena', H.S.konzole && /herní konzole/.test(document.getElementById('panel').innerText));
    cl('ok');
    {
      const K = (code, key = '', t = document.body) =>
          t.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true })),
        je = a => !!document.querySelector('[data-a="' + a + '"]');
      const zal = JSON.stringify(H.S);
      H.S.food = H.S.clean = H.S.joy = 90;
      H.S.hp = H.maxHp(H.S);
      H.render();
      K('Space', ' ');
      ck('mezerník: na výpravu', je('run:1'));
      K('KeyQ', 'q');
      ck('Q: zpátky', je('floors') && !je('run:1'));
      K('Space', ' ');
      K('Digit1', '+');
      ck('1 na české klávesnici', !!H.S.run);
      const r = H.S.run;
      let kam = null;
      for (const [c, x, y] of [
        ['KeyW', 0, -1],
        ['KeyS', 0, 1],
        ['KeyA', -1, 0],
        ['KeyD', 1, 0],
      ]) {
        const h = r.rooms[0],
          i = h.l.find(i => r.rooms[i].x === h.x + x && r.rooms[i].y === h.y + y);
        if (i != null) {
          r.rooms[i].t = 'boj';
          H.render();
          K(c);
          kam = r.at === i;
          break;
        } else {
          K(c);
          if (r.at !== 0) kam = false;
        }
      }
      ck('WASD: chůze po mapě', kam === true && !!r.fight);
      r.fight.hp = r.fight.m.max = 9999;
      K('KeyQ', 'q');
      ck('hláška před odpovědí', document.querySelector('.vtip').textContent === r.fight.q.h && !!r.fight.q.h);
      ck('Q: obrana', r.fight.act === 'obrana' && !!r.fight.q);
      K('Digit' + (r.fight.q.ok + 1), 'ě');
      ck('hláška po odpovědi', !!r.fight.fb.h && document.querySelector('.vtip').textContent === r.fight.fb.h);
      ck('odpověď číslem', !r.fight.q && r.fight.fb.k === 'ok');
      H.S.hp = 50;
      r.fight.charge = 3;
      H.render();
      K('KeyE', 'e');
      ck('E: schopnost', r.fight.act === 'spec');
      K('Digit' + (((r.fight.q.ok + 1) % 2) + 1));
      H.S.hp = 50;
      if (r.fight.fb && r.fight.fb.wait) {
        K('Space', ' ');
        ck('mezerník: rozumím', !r.fight.fb);
      }
      K('Space', ' ');
      ck('mezerník: útok', r.fight.act === 'utok' && !!r.fight.q);
      H.S = H.validate(JSON.parse(zal));
      K('KeyW', 'w');
      K('KeyE', 'e');
      ck('zkratky doma nic nerozbijí', !H.S.run);
    }
    {
      cv0.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          clientX: cv0.getBoundingClientRect().left + cv0.getBoundingClientRect().width * 0.84,
          clientY: cv0.getBoundingClientRect().top + cv0.getBoundingClientRect().height * 0.85,
        }),
      );
      ck('klepnutí na konzoli', !!document.querySelector('[data-a="play:pravek"]'));
      cl('play:pravek');
      ck('konzole zmizí až po startu', H.S.konzole);
      const P = (q, ty, id) =>
        document.querySelector(q).dispatchEvent(new PointerEvent(ty, { bubbles: true, cancelable: true, pointerId: id }));
      P('[data-povel=vpravo]', 'pointerdown', 5);
      ck('pravěk začal', H.game.phase === 'run' && !H.S.konzole);
      P('[data-povel=skok]', 'pointerdown', 6);
      P('[data-povel=skok]', 'pointerup', 6);
      const x0 = H.game.x;
      let ymin = 999;
      for (let i = 0; i < 30; i++) {
        H.pStep(H.game, Math.random);
        ymin = Math.min(ymin, H.game.y);
      }
      ck('běh a skok dvěma prsty', H.game.x > x0 + 20 && ymin < 90);
      P('[data-povel=vpravo]', 'pointerup', 5);
      for (let i = 0; i < 30; i++) H.pStep(H.game, Math.random);
      ck('puštění zastaví', Math.abs(H.game.vx) < 0.1 || H.game.rana > 0);
      dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      ck('úder mezerníkem', H.game.uder > 0);
      H.game.score = 9;
      H.S.joy = 30;
      cl('gend');
      dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      ck('bušení nezavře výsledek', !!H.game && !!H.game.done);
      H.game.done.t -= 2000;
      ck(
        'pravěk rekord',
        H.S.best3 === 9 &&
          H.S.joy === 85 &&
          !document.querySelector('[data-a="play:pravek"]') &&
          /zmizela/.test(document.getElementById('panel').innerText),
      );
      H.doAct('play:bludiste');
      ck('jedna konzole = jedna hra', H.game.type === 'pravek');
      H.doAct('play:pravek');
      ck('bez konzole nejde hrát', H.game.done);
      cl('games');
      ck('z nabídky zmizela', !/Pravěk|Bludiště|Kostky/.test(document.body.innerText));
      cl('home');
      {
        const D = i => document.getElementById(i);
        for (const k in H.MINIHRY) {
          if (H.MINIHRY[k].velka) continue;
          H.S.konzole = 1;
          H.doAct('play:' + k);
          H.game.phase = 'run';
          D('otaznik').click();
          ck(
            'otazník ' + k,
            D('dlg').open && D('dlgIn').innerText.includes(H.MINIHRY[k].navod) && document.body.classList.contains('hraje'),
          );
          const pred = H.game.phase;
          dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }));
          D('dc').click();
          ck('po otazníku se hraje dál ' + k, !D('dlg').open && H.game.type === k && !H.game.done && H.game.phase === pred);
          H.doAct('gend');
          ck('ukazatele po hře zpět', !document.body.classList.contains('hraje'));
          H.game.done.t -= 2000;
          H.doAct('home');
        }
      }
      {
        const u = document.getElementById('ukaz'),
          m = () => document.body.classList.contains('male');
        ck('ukazatele jsou velké', !m() && !u.hidden);
        u.click();
        ck(
          'ukazatele zmenšené a uložené',
          m() && JSON.parse(localStorage.jeskynacek).male === true && document.querySelectorAll('#bars .bar').length === 5,
        );
        u.click();
        ck('ukazatele zase velké', !m() && !H.S.male);
      }
      H.S.konzole = 3;
      H.render();
      cl('games');
      ck('počet konzolí', /Máš 3 konzole/.test(document.getElementById('panel').innerText));
      cl('play:pravek');
      P('[data-povel=vpravo]', 'pointerdown', 5);
      P('[data-povel=vpravo]', 'pointerup', 5);
      ck('ubude jedna', H.S.konzole === 2);
      cl('gend');
      H.game.done.t -= 2000;
      ck(
        'ještě zbývá',
        /Ještě máš 2 konzole/.test(document.getElementById('panel').innerText) &&
          !!document.querySelector('[data-a="play:pravek"]'),
      );
      cl('home');
      H.S.konzole = 1;
      H.render();
      cl('games');
      ck(
        'na výběr dvě hry',
        !!document.querySelector('[data-a="play:pravek"]') && !!document.querySelector('[data-a="play:bludiste"]'),
      );
      cl('play:bludiste');
      ck('bludiště čeká', H.game.phase === 'ready' && H.S.konzole);
      P('[data-smer=vpravo]', 'pointerdown', 7);
      ck('bludiště začalo', H.game.phase === 'run' && !H.S.konzole && H.game.chce[0] === 1);
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
      ck('klávesa W', H.game.chce[1] === -1);
      const M = (ty, x, y) =>
        cv0.dispatchEvent(new PointerEvent(ty, { bubbles: true, cancelable: true, pointerId: 8, clientX: x, clientY: y }));
      M('pointerdown', 100, 100);
      M('pointermove', 60, 104);
      ck('tah prstem', H.game.chce[0] === -1);
      M('pointerup', 60, 104);
      M('pointermove', 60, 200);
      ck('po puštění už ne', H.game.chce[0] === -1);
      {
        const z = H.S.konzole;
        H.S.konzole = 1;
        H.doAct('games');
        cl('play:kostky');
        M('pointerdown', 100, 100);
        M('pointerup', 100, 100);
        const g = H.game;
        ck('kostky začaly', g.phase === 'run' && !H.S.konzole);
        g.kus.x = 4;
        const X = g.kus.x;
        M('pointerdown', 100, 100);
        M('pointermove', 60, 100);
        M('pointerup', 60, 100);
        ck('kostky: tažení', g.kus.x < X);
        const KD = (c, t = 'keydown') => dispatchEvent(new KeyboardEvent(t, { code: c, key: c === 'Space' ? ' ' : c }));
        const x1 = g.kus.x;
        KD('ArrowRight');
        KD('ArrowRight', 'keyup');
        ck('kostky: šipka', g.kus.x === x1 + 1 && g.smer === 0);
        P('[data-kostky=dolu]', 'pointerdown', 9);
        ck('kostky: dolů', g.dolu);
        P('[data-kostky=dolu]', 'pointerup', 9);
        ck('kostky: puštění', !g.dolu);
        KD('Space');
        ck('kostky: shodit', g.lezi === 99);
        cl('gend');
        g.done.t -= 2000;
        H.S.konzole = 1;
        H.doAct('play:bludiste');
        H.game.phase = 'run';
        H.S.konzole = z;
      }
      H.game.score = 50;
      H.S.joy = 30;
      cl('gend');
      ck('bludiště rekord', H.S.best4 === 50 && H.S.joy === 100 && !document.querySelector('[data-a="play:bludiste"]'));
      H.game.done.t -= 2000;
      cl('home');
    }
    H.S.food = H.S.clean = H.S.joy = 90;
    H.S.hp = 50;
    H.render();
    cl('floors');
    cl('run:1');
    n = 0;
    while (!H.S.notice && n++ < 900) {
      const s = H.S,
        f = s.run.fight;
      s.run.loot.coins = 11;
      s.run.loot.items = { maso: 2 };
      if (!f) {
        const c = [...document.querySelectorAll('.map .can')];
        c[Math.floor(Math.random() * c.length)].click();
        continue;
      }
      s.hp = Math.min(s.hp, 5);
      var before = [s.coins, s.items.maso];
      if (f.q) cl('ans:' + (f.q.ok ? 0 : 1));
      else if (f.fb && f.fb.wait) cl('understood');
      else cl('act:utok');
    }
    ck(
      'prohra',
      H.S.notice.k === 'lose' &&
        H.S.hp === Math.round(H.maxHp(H.S) * 0.15) &&
        H.S.coins === before[0] + 5 &&
        H.S.items.maso === before[1] + 1,
    );
    ck('prohra: péče', H.S.food <= 15 && H.S.clean <= 15 && H.S.joy <= 15);
    cl('ok');
    ck('zraněný nesmí ven', document.querySelector('[data-a=floors]').disabled);
    {
      const D = i => document.getElementById(i),
        zal = JSON.stringify(H.S);
      D('cfg').click();
      ck(
        'nastavení: jen zvuk a začít znovu',
        document.querySelectorAll('#dlgIn input').length === 1 && !!D('sz') && /Začít znovu/.test(D('dw').innerText),
      );
      D('dw').click();
      H.S.best3 = 0;
      H.S.best4 = 77;
      H.S.konzole = 0;
      D('dn').click();
      ck(
        'rekordy i bez konzole',
        /Létání/.test(D('dlgIn').innerText) && /Bludiště\s*77/.test(D('dlgIn').innerText) && !/Pravěk/.test(D('dlgIn').innerText),
      );
      D('dw').click();
      ck('ptá se', !!H.S && !!D('dn'));
      D('dn').click();
      ck('rozmyslel si to', !!H.S && !D('dn'));
      D('dw').click();
      D('dw').click();
      ck(
        'začít znovu',
        !H.S && !localStorage.jeskynacek && /Vyber si parťáka/.test(document.getElementById('panel').innerText) && !D('dlg').open,
      );
      H.S = H.validate(JSON.parse(zal));
      H.S.sleep = Date.now();
      D('cfg').click();
      ck('ve spánku začít znovu nejde', D('dw').disabled);
      D('dc').click();
      H.S.sleep = null;
      H.save();
      H.render();
    }
    cl('games');
    cl('play:tenis');
    H.S.played = H.LIMIT - 100;
    H.S.hp = 40;
    setTimeout(() => {
      ck('usnul i během hry', H.game === null && H.S.sleep != null && document.querySelector('[data-a=wake]').disabled);
      H.S.sleep -= H.NAP - 1500;
      setTimeout(() => {
        cl('wake');
        ck('probuzen', H.S.sleep === null && H.S.played < 2000);
        ck('uloženo', JSON.parse(localStorage.jeskynacek).sleep === null);
        end();
      }, 3500);
    }, 2500);
  } catch (e) {
    o.push('EXC ' + e.message);
    end();
  }
  function end() {
    document.body.innerHTML = '<pre>' + o.join('\n').replace(/</g, '&lt;') + '</pre>';
  }
}
