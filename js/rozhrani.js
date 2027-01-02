'use strict';
/* ===== Rozhraní ===== */
let view = 'home',
  draft = { name: '', kind: 'drak' },
  kb = false,
  wipe = false,
  toastT = 0,
  msg = '';
try {
  Object.assign(draft, JSON.parse(localStorage.getItem(KEY + '-draft')) || {});
  if (!KINDS[draft.kind]) draft.kind = 'drak';
} catch (e) {}
const toast = t => {
  $('toast').textContent = t;
  clearTimeout(toastT);
  toastT = setTimeout(() => ($('toast').textContent = ''), 4500);
};
/* na mobilu jdou ukazatele zmenšit do proužku přes horní okraj obrázku; volba se ukládá se hrou */
function bars() {
  const u = $('ukaz');
  u.hidden = !S;
  document.body.classList.toggle('male', !!S && S.male);
  if (S) {
    u.textContent = S.male ? '▼' : '▲';
    u.setAttribute('aria-label', S.male ? 'Zvětšit ukazatele' : 'Zmenšit ukazatele');
  }
  if (!S) {
    $('bars').innerHTML = '';
    $('rest').textContent = '';
    return;
  }
  const m = maxHp(S),
    left = Math.max(0, LIMIT - S.played),
    e = S.sleep != null ? 100 * (1 - napLeft(S, Date.now()) / NAP) : (left / LIMIT) * 100;
  $('bars').innerHTML = [
    ['srdce', 'Zdraví', (S.hp / m) * 100, '#e0523a', `${S.hp}/${m}`],
    ['jidlo', 'Sytost', S.food, '#e8932e'],
    ['kapka', 'Čistota', S.clean, '#4a9fc9'],
    [oblicej(S.joy), 'Radost', S.joy, '#e87f9b'],
    ['blesk', 'Energie', e, '#f2b63d'],
  ]
    .map(
      ([i, n, v, c, t]) =>
        `<div class="bar" style="--c:${c}">${ico(i)}<span>${n}<span>${t || Math.round(v) + ' %'}</span></span><i><b style="width:${clamp(v, 0, 100)}%"></b></i></div>`,
    )
    .join('');
  $('velkaCas').textContent = $('rest').textContent =
    S.sleep != null ? '' : left ? `Do spánku ${Math.ceil(left / MIN)} min` : 'Po souboji spát';
}
function render() {
  bars();
  document.body.classList.toggle('hraje', !!(game && !game.done));
  $('panel').innerHTML = obrazovka();
  $('panel')
    .querySelectorAll('[data-pet]')
    .forEach(c => c.getContext('2d').drawImage(petArt(c.dataset.pet, 'ok', +c.dataset.st || 0), 0, 0));
  if (kb) {
    const b = $('panel').querySelector('button:not(:disabled)');
    if (b) b.focus();
  }
}
function play(ev) {
  if (!ev) return;
  let d = 0;
  for (const e of ev) {
    const g = d;
    d += e.t === 'hit' || e.t === 'miss' ? 420 : 200;
    setTimeout(() => {
      if (e.t === 'hit') {
        flash = 24;
        num(104, 58, '−' + e.n, '#ffd84d');
        burst(104, 75, e.spec ? SPEC_BARVY[S.kind] : ['#fff', '#ffd84d'], e.spec ? 34 : 14);
        snd('ok');
        snd('hit', 0.1);
      }
      if (e.t === 'miss') {
        num(104, 58, 'vedle', '#fff');
        snd('no');
      }
      if (e.t === 'good') {
        burst(28, 95, ['#8fd0dc', '#fff'], 16);
        snd('ok');
      }
      if (e.t === 'bad') snd('no');
      if (e.t === 'heal') {
        num(30, 78, '+' + e.n, '#9be08a');
        burst(28, 100, ['#9be08a', '#fff'], 12);
      }
      if (e.t === 'foe') {
        num(30, 78, e.n ? '−' + e.n : 'blok', e.n ? '#ff8a70' : '#8fd0dc');
        if (e.n) {
          shake = e.big ? 26 : 12;
          hurtT = 24;
          snd('hurt');
        }
      }
      if (e.t === 'win') {
        burst(104, 80, ['#f2b63d', '#fff', '#c93c22'], 44);
        snd('win', 0.15);
      }
    }, g);
  }
}
/* konec souboje po vypršení času */
function late() {
  if (S && S.sleep == null && S.played >= LIMIT && !(S.run && S.run.fight)) {
    goSleep(S, Date.now());
    view = 'home';
  }
}
const R = Math.random;
let vtip = '';
/* vymění hlášku doma bez překreslení panelu */
let pribeh = null, // rozvyprávěný příběh: {klic, casti: co ještě zbývá}
  sance = 0.35; // jak často místo hlášky začne příběh
const SANCE = sance;
function rekni(klic, navic = '') {
  const p = PRIBEHY[klic];
  if (pribeh && (pribeh.klic !== klic || !pribeh.casti.length)) pribeh = null;
  else if (pribeh) vtip = sklonuj(pribeh.casti.shift(), S.kind);
  if (!pribeh) {
    if (p && Math.random() < sance) {
      sance = SANCE;
      pribeh = { klic, casti: [...nove('pribeh-' + klic + S.kind, p[S.kind])] };
      vtip = sklonuj(pribeh.casti.shift(), S.kind);
    } else vtip = hlaska(klic, S.kind, '', navic);
  }
  if ($('vtip')) $('vtip').textContent = vtip;
  return vtip;
}
/* hlášky k souboji: než dítě odpoví a potom podle toho, jak to dopadlo */
function vtipAct() {
  const f = S.run && S.run.fight;
  if (!f) return;
  const K = S.kind;
  if (f.q)
    f.q.h = hlaska(f.act === 'spec' ? 'uvod-spec-' + K : 'uvod-' + f.act, K, f.m.n, S.hp < maxHp(S) * 0.35 ? 'malo-zdravi' : '');
  else if (f.fb) f.fb.h = hlaska('lektvar', K, f.m.n);
}
function vtipAns(a, m) {
  const K = S.kind,
    f = S.run && S.run.fight,
    n = S.notice;
  if (n) n.h = hlaska(n.k === 'win' ? ['vyhra', 'vyhra-' + m.k] : 'prohra', K, m.n);
  else if (f && f.fb)
    f.fb.h = hlaska(
      f.fb.k === 'no'
        ? [a === 'spec' ? 'chyba-spec-' + K : 'chyba-' + a, ...(a === 'utok' ? ['chyba-' + m.k] : [])]
        : a === 'obrana'
          ? 'kryti'
          : a === 'spec'
            ? 'trefa-spec-' + K
            : ['trefa', 'trefa-' + m.k],
      K,
      m.n,
      f.fb.k !== 'no' && a !== 'obrana' && S.run.streak > 2 ? 'serie' : '',
    );
}
function doAct(a) {
  const [k, v] = a.split(':'),
    /* když postavička teprve přichází, jiskry počkají */
    pet = c => {
      const vana = S.care && S.care.co === 'myti';
      const jiskry = () => burst(vana ? 146 : Math.round(postavaX) + 24, vana ? 58 : 85, c, 18);
      if (odchod || prichod) poPrichodu = jiskry;
      else jiskry();
    };
  if (k === 'kind') {
    draft.kind = v;
    keep();
    return render();
  }
  if (k === 'create') {
    const o = draft.carry || 0;
    S = fresh((draft.name.trim() || KINDS[draft.kind].n).slice(0, 14), draft.kind);
    S.played = o;
    dojdi('loznice');
    draft = { name: '', kind: 'drak' };
    try {
      localStorage.removeItem(KEY + '-draft');
    } catch (e) {}
    view = 'home';
    save();
    if (!canSave) toast('Prohlížeč nedovoluje ukládání, postup se neuloží.');
    return render();
  }
  if (!S) return;
  vtip = '';
  hlazeni = null;
  if (k === 'vezmi') {
    if (S.notice && S.notice.vyber && (v === 'konzole' || v === 'velka')) {
      vezmi(S, v);
      snd('win');
    }
  } else if (k === 'ok') {
    if (S.notice && S.notice.vyber) return;
    S.notice = null;
    msg = '';
    view = 'home';
  } else if (k === 'wake') {
    if (wake(S, Date.now())) {
      snd('win');
      view = 'home';
      dojdi('loznice');
      tma = false;
      vtip = hlaska('vstavani', S.kind);
    }
  } else if (k === 'understood') {
    if (S.run && S.run.fight && S.run.fight.fb) S.run.fight.fb = null;
  } else if (S.sleep != null) return;
  else if (k === 'feed' || k === 'meat') {
    if (feed(S, k === 'meat')) {
      jdi('kuchyn');
      pet(['#e8932e', '#f3e3bf']);
      snd('eat');
      vtip = hlaska(k === 'meat' ? 'maso' : 'kase', S.kind);
    }
  } else if (k === 'wash') {
    if (S.clean < 100) {
      jdi('koupelna');
      S.care = { co: 'myti', q: nextQ(S, R) };
      S.care.q.h = hlaska('uvod-myti', S.kind);
    }
  } else if (k === 'bandage') {
    if (bandage(S)) {
      jdi('koupelna');
      pet(['#fff', '#9be08a']);
      snd('coin');
      vtip = hlaska('obvaz', S.kind);
    }
  } else if (k === 'herb') {
    if (S.hp < maxHp(S)) {
      jdi('koupelna');
      S.care = { q: nextQ(S, R) };
      S.care.q.h = hlaska('uvod-obklad', S.kind);
    }
  } else if (k === 'care') {
    const q = S.care && S.care.q;
    if (q) {
      const ok = +v === q.ok;
      mark(S, q, ok, +v);
      if (S.care.co === 'myti') {
        if (ok) {
          wash(S);
          pet(['#8fd0dc', '#fff']);
          snd('wash');
        } else {
          bored(S, 8);
          snd('no');
        }
        S.care = {
          co: 'myti',
          fb: ok
            ? { k: 'ok', t: 'Správně! ' + S.name + ' se leskne čistotou.' }
            : { ...miss(q, +v), t: dot(miss(q, +v).t) + ' Špína zůstává a radost klesla.' },
        };
      } else if (ok) {
        const h = heal(S, maxHp(S) * 0.2);
        S.care = { fb: { k: 'ok', t: `Správně! Zdraví +${h}.` } };
        num(84, 60, '+' + h, '#9be08a');
        pet(['#9be08a', '#fff']);
        snd('ok');
      } else {
        S.care = { fb: miss(q, +v) };
        snd('no');
      }
      S.care.fb.h = hlaska((S.care.co === 'myti' ? 'myti-' : 'obklad-') + (ok ? 'ok' : 'chyba'), S.kind);
    }
  } else if (k === 'games') {
    jdi('loznice');
    game = null;
    view = k;
  } else if (k === 'play') {
    if (!S.run && hratelna(v) && MINIHRY[v].velka) spustVelkou(v);
    else if (!S.run && hratelna(v)) {
      game = MINIHRY[v].nova();
      gAcc = 0;
      gLast = performance.now();
      cv.classList.add('fly');
      kb = false;
    }
  } else if (k === 'gend') endGame();
  else if (k === 'home') {
    S.care = null;
    game = null;
    view = 'home';
  } else if (k === 'shop' || k === 'floors' || k === 'sleep') {
    if (k === 'sleep') jdi('loznice');
    view = k;
  } else if (k === 'sleepyes') {
    goSleep(S, Date.now());
    view = 'home';
    snd('sleep');
  } else if (k === 'buy') {
    if (buy(S, v)) snd('coin');
  } else if (k === 'run') {
    if (!canGo(S) && +v <= S.floor && !S.run) {
      S.run = makeRun(+v, R);
      dojdi('loznice');
      tma = false;
      msg = '';
      view = 'home';
      snd('click');
    }
  } else if (k === 'go') {
    const e = move(S, +v, R);
    msg = '';
    if (S.run && S.run.dolu) {
      delete S.run.dolu;
      toast(`Úplné vyčerpání! Úroveň klesla na ${S.lvl}.`);
    }
    if (e) {
      if (e.t === 'truhla') {
        msg = `V truhle je ${coinsT(e.c)} a ${ITEMS[e.k].n.toLowerCase()}.`;
        burst(104, 84, ['#f2b63d', '#fff'], 26);
        snd('coin');
      } else if (e.t === 'ohen') {
        msg = `Odpočinek u ohně: zdraví +${e.h}.`;
        snd('coin');
      } else snd('click');
    }
  } else if (k === 'potion') {
    if (S.run && !S.run.fight && S.items.lektvar && S.hp < maxHp(S)) {
      S.items.lektvar--;
      const h = heal(S, maxHp(S) * 0.5);
      msg = `Lektvar vrací ${h} zdraví.`;
      num(30, 78, '+' + h, '#9be08a');
      snd('coin');
    }
  } else if (k === 'leave') {
    if (S.run && !S.run.fight) {
      toast('Kořist je doma: ' + lootT(S.run.loot).replace('zatím nic', 'nic'));
      bank(S);
      view = 'home';
    }
  } else if (k === 'act') {
    const e = act(S, v, R);
    if (e) {
      if (S.notice) S.notice.h = hlaska('prohra', S.kind);
      else vtipAct();
    }
    play(e);
  } else if (k === 'ans') {
    const f = S.run && S.run.fight;
    if (f && f.q) {
      const a = f.act,
        m = f.m,
        e = answer(S, +v, R);
      vtipAns(a, m);
      play(e);
    }
  }
  late();
  save();
  render();
}
const keep = () => {
  try {
    localStorage.setItem(KEY + '-draft', JSON.stringify(draft));
  } catch (e) {}
};
/* pravidla minihry pod otazníkem; otevřené okno hru zastaví */
function navod() {
  const h = MINIHRY[game.type];
  $('dlgIn').innerHTML = `<h2>${h.n}</h2><p>${h.navod}</p><button type="button" class="b go" id="dc">Hrát</button>`;
  $('dlg').showModal();
}
$('panel').addEventListener('click', e => {
  if (e.target.closest('#otaznik') && live()) return navod();
  const b = e.target.closest('[data-a]');
  if (b && !b.disabled) {
    kb = e.detail === 0;
    doAct(b.dataset.a);
  }
});
$('ukaz').onclick = () => {
  if (S) {
    S.male = !S.male;
    save();
    bars();
  }
};
$('panel').addEventListener('input', e => {
  if (e.target.id === 'name') draft.name = e.target.value;
  keep();
});
const live = () => game && !game.done && S && S.sleep == null && !$('dlg').open;
/* pošle ovládání rozehrané minihře */
const send = (k, e) => {
  const f = game && MINIHRY[game.type][k];
  if (f) f(game, e);
};
const tap = e => {
  if (live()) send('stisk', e);
};
/* pohlazení je jen pro zábavu, ukazatele nemění */
function pohlad() {
  hlazeni = { n: 0, chce: potreba(S) };
  snd(hlazeni.chce ? 'no' : 'ok');
  if (view !== 'home') return;
  vtip = hlaska(hlazeni.chce ? 'chce-' + hlazeni.chce : 'pohlazeni', S.kind);
  render();
}
/* odchod domů o konzoli nepřipraví, mise počká */
$('velkaDomu').addEventListener('click', () => {
  zavriVelkou();
  if (S.velkaHra) toast(`Hra ${MINIHRY[S.velkaHra].n} na tebe počká u televize.`);
  render();
});
cv.addEventListener('pointermove', e => {
  if (live()) send('pohyb', e);
});
for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, e => send('pusteni', e));
addEventListener('contextmenu', e => {
  if (live() && (e.target === cv || e.target.closest('#flap,.hold'))) e.preventDefault();
});
cv.addEventListener('pointerdown', tap);
$('panel').addEventListener('pointerdown', tap);
addEventListener(
  'keydown',
  e => {
    if (live()) send('klavesa', e);
  },
  true,
);
addEventListener(
  'keyup',
  e => {
    if (!live()) return;
    if (e.key === ' ') e.preventDefault();
    send('klavesaKonec', e);
  },
  true,
);
/* zkratky mimo minihry; e.code = místo na klávesnici, takže čísla fungují i na české */
const SMER = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
let tab = false;
addEventListener('pointerdown', () => (tab = false), true);
/* najde tlačítko, které klávese v dané chvíli odpovídá */
function zkratka(c) {
  const P = $('panel'),
    akce = (...a) => a.map(k => P.querySelector(`[data-a="${k}"]`)).find(b => b),
    n = /^(Digit|Numpad)([1-9])$/.exec(c);
  if (n) return P.querySelectorAll('.btns .b')[n[2] - 1];
  if (c === 'Space') return P.querySelector('.b.go');
  if (c === 'KeyQ') return akce('act:obrana', 'home');
  if (c === 'KeyE') return akce('act:spec', 'potion');
  const m = SMER[c],
    r = S && S.run;
  if (m && r && P.querySelector('.map')) {
    const h = r.rooms[r.at],
      i = h.l.find(i => r.rooms[i].x === h.x + m[0] && r.rooms[i].y === h.y + m[1]);
    return i == null ? null : akce('go:' + i);
  }
}
addEventListener('keydown', e => {
  if (e.key === 'Tab') tab = true;
  if (
    $('dlg').open ||
    velkaOkno ||
    live() ||
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    /INPUT|SELECT/.test(e.target.tagName)
  )
    return;
  if (e.code === 'Space' && tab && e.target.tagName === 'BUTTON') return; // kdo chodí tabulátorem, tomu mezerník mačká vybrané tlačítko
  if (game && game.done && performance.now() - game.done.t < 900) return e.preventDefault(); // dobíhající bušení z minihry nesmí zavřít výsledek
  if (SMER[e.code] && $('panel').querySelector('.map')) e.preventDefault();
  if (SMER[e.code] && SMER[e.code][0] && doma() && !S.care) {
    e.preventDefault();
    return vedle(SMER[e.code][0]);
  }
  const b = zkratka(e.code);
  if (b && !b.disabled && b.dataset.a) {
    e.preventDefault();
    kb = true;
    doAct(b.dataset.a);
  }
});

/* ===== Nastavení ===== */
/* během povinného spánku začít znovu nejde, jinak by se dal obejít */
const spi = () => S.sleep != null && napLeft(S, Date.now()) > 0;
/* hry na konzoli zůstanou překvapením, dokud je hráč neobjeví; jejich rekord je pak vidět i bez konzole */
const rekordy = () =>
  Object.entries(MINIHRY)
    .filter(([k, h]) => S[h.rekord] > 0 || hratelna(k))
    .map(([, h]) => [h.n, S[h.rekord]]);
function cfg() {
  $('dlgIn').innerHTML = html(
    '<h2>Nastavení</h2>',
    S ? cfgHra() : '<p>Zvuky půjdou nastavit, až si vybereš postavičku.</p>',
    '<button type="button" class="b go" id="dc">Zavřít</button>',
    S && (wipe ? cfgOpravdu() : cfgZnovu()),
  );
}
const cfgHra = () =>
  html(
    `<label class="chk"><input type="checkbox" id="sz"${S.sound ? ' checked' : ''}>Zvuky</label>`,
    '<h3>Rekordy v minihrách</h3><ul class="rekordy">',
    ...rekordy().map(([n, r]) => `<li><span>${n}</span><strong>${r}</strong></li>`),
    '</ul>',
    `<p>Úlohy: správně ${S.stats[0]}, špatně ${S.stats[1]}.</p>`,
    '<p>Klávesnice: 1 až 9 vybírá tlačítka a odpovědi, mezerník mačká červené tlačítko, W A S D nebo šipky chodí po mapě a po domečku, ',
    'Q je zpátky (v souboji obrana), E je schopnost (na mapě lektvar).</p>',
  );
const cfgOpravdu = () =>
  html(
    `<p><strong>Opravdu začít znovu?</strong> ${esc(S.name)} i celý postup se smažou a nepůjdou vrátit.</p>`,
    '<div class="btns"><button type="button" class="b" id="dw">Ano, smazat vše</button>',
    '<button type="button" class="b" id="dn">Ne, hrát dál</button></div>',
  );
const cfgZnovu = () =>
  html(
    `<button type="button" class="b" id="dw"${spi() ? ' disabled' : ''}><span>Začít znovu<small>`,
    spi() ? 'půjde to, až se postavička vyspí' : 'smaže celý postup a vybereš si novou postavičku',
    '</small></span></button>',
  );
$('cfg').onclick = () => {
  wipe = false;
  cfg();
  $('dlg').showModal();
};
$('dlg').addEventListener('change', e => {
  const t = e.target;
  if (!S) return;
  if (t.id === 'sz') S.sound = t.checked;
  save();
});
$('dlg').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (e.target === $('dlg') || (b && b.id === 'dc')) return $('dlg').close();
  if (b && b.id === 'dn') {
    wipe = false;
    return cfg();
  }
  if (b && b.id === 'dw' && S && !spi()) {
    if (!wipe) {
      wipe = true;
      cfg();
      $('dn').focus();
      return;
    }
    draft = { name: '', kind: 'drak', carry: S.sleep != null ? 0 : S.played };
    view = 'home';
    game = null;
    cv.classList.remove('fly');
    S = null;
    keep();
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
    $('dlg').close();
    render();
  }
});

/* ===== Čas ===== */
let last = Date.now(),
  beat = 0;
function second() {
  const now = Date.now(),
    dt = clamp(now - last, 0, 3000);
  last = now;
  if (!S || document.visibilityState !== 'visible') return;
  const e = tick(S, dt, now);
  if (e === 'w5') toast('Za 5 minut půjde ' + S.name + ' spát.');
  if (e === 'w1') toast('Poslední minuta! Pak je čas na spánek.');
  if (e === 'sleep') {
    if (game) $('dlg').close();
    zavriVelkou();
    endGame();
    game = null;
    view = 'home';
    toast('30 minut uteklo, je čas spát. Kořist je v bezpečí doma.');
    snd('sleep');
    save();
    return render();
  }
  if (S.sleep != null && !S.notice) {
    const l = napLeft(S, now);
    if (beat % 20 === 19) S.sen = rekni('spanek');
    if (!l && $('nap')) render();
    else if ($('nap')) $('nap').textContent = mmss(l);
  }
  bars();
  if (++beat % 5 === 0 || e) save();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') save();
  else {
    last = Date.now();
    if (S) render();
  }
});
addEventListener('pagehide', save);
addEventListener('storage', e => {
  if (e.key === KEY) {
    zavriVelkou();
    game = null;
    S = read();
    render();
  }
});

S = read();
second();
late();
render();
draw();
requestAnimationFrame(loop);
setInterval(second, 1000);
/* pro testy */
window.HRA = {
  newKostky,
  kStep,
  kPosun,
  kOtoc,
  kShod,
  newBludiste,
  bStep,
  HLASKY,
  hlaska,
  potreba,
  get pokoj() {
    return kamJde();
  },
  get tma() {
    return tma;
  },
  get velkaOkno() {
    return velkaOkno;
  },
  get hlazeni() {
    return hlazeni;
  },
  muzeDolu,
  dolu,
  vycerpani,
  petArt,
  stupen,
  PROMENY,
  MINIHRY,
  newPravek,
  pStep,
  skok,
  uder,
  PRAMON,
  PLOS,
  czQ,
  kindOf,
  poolOf,
  miss,
  weak,
  malus,
  BAL,
  newTennis,
  tStep,
  newGame,
  flap,
  gStep,
  reward,
  get game() {
    return game;
  },
  KINDS,
  ITEMS,
  MON,
  FLOORS,
  BANK,
  LIMIT,
  NAP,
  forms,
  mathId,
  mixG,
  mathQ,
  nextQ,
  build,
  mark,
  fresh,
  maxHp,
  canGo,
  feed,
  wash,
  bandage,
  buy,
  heal,
  tick,
  goSleep,
  wake,
  napLeft,
  makeRun,
  dist,
  move,
  act,
  answer,
  bank,
  validate,
  need,
  cond,
  save,
  second,
  get S() {
    return S;
  },
  set S(x) {
    S = x;
    render();
  },
  doAct,
  render,
};
