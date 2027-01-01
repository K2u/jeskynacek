'use strict';
/* ===== Obrazovky: HTML panelu pod obrázkem =====
   Každá funkce p… vrací obsah jedné obrazovky, obrazovka() vybere tu správnou.
   Nic nemění, jen čte stav; co se stane po kliknutí, je v doAct v rozhrani.js. */
const $ = id => document.getElementById(id),
  esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/* tlačítko: a = akce pro doAct, t = text; i = ikona, s = malý popisek, c = třída, d = nejde stisknout, p = je vybrané */
function btn(a, t, o = {}) {
  const stav = (o.d ? ' disabled' : '') + (o.p != null ? ` aria-pressed="${o.p}"` : '');
  return html(
    `<button type="button" class="b ${o.c || ''}" data-a="${a}"${stav}>`,
    o.i && ico(o.i),
    `<span>${t}${o.s ? `<small>${o.s}</small>` : ''}</span></button>`,
  );
}
const mmss = ms => {
  const s = Math.ceil(ms / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
const lootT = L =>
  [
    L.coins ? coinsT(L.coins) : '',
    ...Object.keys(L.items)
      .filter(k => L.items[k])
      .map(k => `${ITEMS[k].n} ×${L.items[k]}`),
  ]
    .filter(Boolean)
    .join(', ') || 'zatím nic';
/* spojí kusy HTML; prázdné a nepravdivé vynechá, takže jde psát podmínka && kus */
const html = (...kusy) => kusy.filter(Boolean).join('');
const vtipP = h => (h ? `<p class="vtip">${esc(h)}</p>` : '');
const malusP = t => (t ? `<p class="malus">${t}</p>` : '');
const fbBox = f =>
  f
    ? html(`<div class="fb ${f.k}"><p><strong>${esc(f.t)}</strong></p>`, f.rule && `<p>${esc(f.rule)}</p>`, '</div>', vtipP(f.h))
    : '';
/* otázka s odpověďmi; slovo správně/špatně je podbarvené */
function qBox(q, a) {
  const text = q.ask
    ? `${esc(q.ask[0])} <span class="${q.zle ? 'zle' : 'dobre'}">${esc(q.ask[1])}</span>?`
    : esc(q.text) + (q.num ? ' = ?' : '');
  const sloupce = q.opts.length > 2 && !q.wide ? '' : 'one';
  return html(
    `<p class="q ${q.num ? 'num' : ''}">${text}</p>`,
    `<div class="btns opts ${sloupce}${q.wide ? ' wide' : ''}">`,
    ...q.opts.map((o, i) => btn(a + ':' + i, esc(o))),
    '</div>',
    vtipP(q.h),
  );
}
function pCreate() {
  const vyber = k => {
    const on = draft.kind === k;
    return html(
      `<button type="button" class="b ${on ? 'on' : ''}" data-a="kind:${k}" aria-pressed="${on}">`,
      `<canvas width="48" height="48" data-pet="${k}"></canvas>`,
      `<span>${KINDS[k].n}<small>${KINDS[k].d}</small></span></button>`,
    );
  };
  return html(
    '<h2>Vyber si parťáka</h2>',
    '<p>Jeskyňáček bydlí doma v pokojíčku a chodí na výpravy do jeskyní. ',
    'Doma se o něj staráš, v jeskyních spolu bojujete. Útok se povede, když správně odpovíš.</p>',
    `<div class="btns pets">${Object.keys(KINDS).map(vyber).join('')}</div>`,
    '<label>Jméno<input type="text" id="name" maxlength="14" autocomplete="off" ',
    `value="${esc(draft.name)}" placeholder="${KINDS[draft.kind].n}"></label>`,
    btn('create', 'Začít hrát', { c: 'go' }),
  );
}
/* proč souboj skončil prohrou; po správné odpovědi musí být jasné, že za ni nemůže */
const RADY = {
  sila: 'Když se příšera napřahuje k silnému útoku, vyplatí se obrana.',
  pece: 'Čistá a veselá postavička vydrží větší rány.',
  lektvar: 'Až bude mít příště málo zdraví, vypij včas lektvar.',
  zdravi: 'Příště pomůže víc zdraví před výpravou, obrana nebo lepší výbava.',
};
function pProc(n) {
  if (!n.ubral) return '';
  return html(
    n.dobre && '<div class="fb ok"><p><strong>Tvoje odpověď byla správně!</strong></p><p>Prohra není kvůli ní.</p></div>',
    `<p>${esc(n.m)} ${n.dobre ? 'ale vrací' : 'dává'} ${n.silny ? 'silnou ' : ''}ránu za ${n.ubral} `,
    `a ${esc(S.name)} má jen ${n.zbylo} zdraví.`,
    n.kousek && ` Do výhry chybí kousek, příšera má jen ${n.kousek} zdraví!`,
    '</p>',
    n.dobre && `<p><strong>Tip:</strong> ${RADY[n.rada]}</p>`,
  );
}
const pNotice = n => (n.k === 'lose' ? pProhra(n) : pVyhra(n));
function pProhra(n) {
  const veci = n.lost.reduce((o, k) => ((o[k] = (o[k] || 0) + 1), o), {});
  const ztrata = esc(lootT({ coins: n.c, items: veci })).replace('zatím nic', 'žádná');
  return html(
    `<h2>${esc(n.m)} ${n.dobre ? 'má větší sílu' : 'vyhrává'}</h2>`,
    n.dobre && pProc(n),
    `<p>${esc(S.name)} se vrací domů.${n.dobre ? '' : ' Bolí to, kručí v břiše, všude je bláto a nálada je pryč.'}</p>`,
    vtipP(n.h),
    n.fb && n.fb.rule && fbBox(n.fb),
    !n.dobre && pProc(n),
    `<p>Ztracená kořist: ${ztrata}. ${n.dolu ? '' : 'Zkušenosti zůstávají.'}</p>`,
    n.dolu && `<div class="fb no"><strong>Úroveň klesla na ${n.lvl}.</strong> Dalšími výhrami ji získáš zpátky.</div>`,
    btn('ok', 'Domů', { c: 'go' }),
  );
}
function pVyhra(n) {
  const konec = n.boss === FLOORS.length;
  const dal =
    n.boss && n.first && !konec
      ? ` Otevírá se patro ${n.boss + 1}: ${FLOORS[n.boss].n}.`
      : konec
        ? ' Všechna patra můžeš procházet znovu.'
        : '';
  return html(
    `<h2>${konec && n.first ? 'Jeskyně jsou zachráněné!' : `${esc(n.m)} je pryč!`}</h2>`,
    vtipP(n.h),
    `<p>${ico('mince')} ${coinsT(n.c)} &nbsp; ${ico('hvezda')} ${n.x} zkušeností`,
    n.it && ` &nbsp; ${ico(n.it)} ${ITEMS[n.it].n}`,
    '</p>',
    n.up && `<div class="fb ok"><strong>Nová úroveň ${n.lvl}!</strong> Větší síla, obrana i zdraví.</div>`,
    n.slabost &&
      `<div class="fb no"><strong>Úplné vyčerpání! Úroveň klesla na ${n.lvl}.</strong> Vraťte se domů odpočívat.</div>`,
    n.promena &&
      html(
        `<div class="fb nalez promena"><canvas width="48" height="48" data-pet="${S.kind}" data-st="${n.promena}"></canvas>`,
        `<strong>${esc(S.name)} má novou podobu!</strong></div>`,
      ),
    n.boss && `<p>Domů si nesete: ${esc(lootT(n.loot))}.${dal}</p>`,
    n.konzole && `<div class="fb nalez">${ico('kapesni')}<strong>${nalezKonzole(n)}</strong></div>`,
    n.velka && `<div class="fb nalez">${ico('konzole')}<strong>${nalezVelke(n)}</strong></div>`,
    n.vyber ? pVyber() : btn('ok', 'Pokračovat', { c: 'go' }),
  );
}
/* poklad bosse od 3. patra: dokud si hráč nevybere, dál to nejde */
function pVyber() {
  const hry = velka =>
    Object.values(MINIHRY)
      .filter(h => (velka ? h.velka : h.objevena))
      .map(h => h.n)
      .join(', ');
  return html(
    `<p><strong>V pokladu leží dvě konzole, ale ${esc(S.name)} unese jen jednu. Kterou si vezmete?</strong></p>`,
    '<div class="btns vyber">',
    btn('vezmi:konzole', 'Kapesní', { i: 'kapesni', s: hry(false) }),
    btn('vezmi:velka', 'Velká', { i: 'konzole', s: hry(true) }),
    '</div>',
  );
}
const nalezVelke = n =>
  `${n.boss ? 'Nesete si domů' : 'Na zemi leží'} ${n.boss ? 'velkou konzoli' : 'velká konzole'}! Čeká v pokoji u televize a vystačí na jednu hru.`;
function nalezKonzole(n) {
  const kde = n.boss ? 'V pokladu' : 'Na zemi';
  return n.konzole > 1
    ? `${kde} leží další herní konzole! Doma už máš ${konzoliT(n.konzole)}, každá vystačí na jednu hru.`
    : `${kde} leží něco zvláštního… herní konzole! Čeká doma v pokoji a vystačí na jednu hru. Kterou, to si vybereš.`;
}
function pSleep() {
  const l = napLeft(S, Date.now());
  return html(
    `<h2>${esc(S.name)} spí</h2>`,
    vtipP(S.sen),
    l
      ? `<p class="q num" id="nap">${mmss(l)}</p><p>Potom půjde vzbudit. Spánek běží, i když hru zavřeš, a může trvat, jak dlouho chceš.</p>`
      : '<p>Energie je zpátky. Můžete vstávat, nebo ještě chvíli odpočívat.</p>',
    btn('wake', 'Vzbudit', { c: 'go', d: l > 0 }),
  );
}
const mince = nadpis => `<div class="row"><h2>${nadpis}</h2><strong>${ico('mince')} ${S.coins}</strong></div>`;
function pHome() {
  const g = canGo(S),
    zdravy = S.hp >= maxHp(S);
  return html(
    mince(esc(S.name)),
    `<p>Úroveň ${S.lvl}, zkušenosti ${S.xp} z ${need(S)}. </p>`,
    malusP(malus(S)),
    vtipP(vtip),
    '<div class="btns">',
    btn('feed', 'Dát kaši', { i: 'jidlo', s: 'zdarma', d: S.food >= 100 }),
    btn('meat', 'Dát maso', { i: 'maso', s: `máš ${S.items.maso}`, d: !S.items.maso || S.food >= 100 }),
    btn('bandage', 'Obvázat', { i: 'obvaz', s: `máš ${S.items.obvaz}`, d: !S.items.obvaz || zdravy }),
    btn('herb', 'Bylinkový obklad', { i: 'srdce', s: 'za správnou odpověď', d: zdravy }),
    btn('wash', 'Umýt', { i: 'kapka', s: 'za správnou odpověď', d: S.clean >= 100 }),
    btn('games', 'Hrát si', { i: 'radost', s: 'zvedne radost' }),
    '</div>',
    btn('floors', 'Na výpravu', { i: 'mec', c: 'go', d: !!g, s: g }),
    '<div class="btns">',
    btn('shop', 'Obchod', { i: 'mince', s: 'jídlo, léky, výbava' }),
    btn('sleep', 'Jít spát', { i: 'mesic', s: `nejméně ${NAP / MIN} minut` }),
    '</div>',
  );
}
function pGames() {
  const hry = Object.entries(MINIHRY).filter(([k]) => hratelna(k));
  return html(
    '<h2>Co si zahrajete?</h2><div class="btns one">',
    ...hry.map(([k, h]) =>
      btn('play:' + k, h.n, {
        i: h.ikona,
        s: `${h.popis}, rekord ${S[h.rekord]}${h.velka ? ` z ${h.celkem} misí. ${S.velkaHra ? 'Rozehraná hra' : 'Velká hra'}` : h.objevena ? '. Hra na konzoli' : ''}`,
      }),
    ),
    '</div>',
    S.konzole &&
      html(
        `<p><strong>Máš ${konzoliT(S.konzole)}.</strong> ${S.konzole > 1 ? 'Každá' : 'Konzole'} vystačí na jednu hru. `,
        'Vyber si, kterou chceš hrát.</p>',
      ),
    S.velkaHra
      ? `<p><strong>${MINIHRY[S.velkaHra].n} čeká rozehraná.</strong> Nedokončená mise začne od začátku.</p>`
      : S.velka &&
          `<p><strong>Máš ${velkeT(S.velka)}.</strong> ${S.velka > 1 ? 'Každá' : 'Konzole'} vystačí na jednu velkou hru. Prohraná mise ji ukončí.</p>`,
    btn('home', 'Zpátky'),
  );
}
const pGame = () => (game.done ? pKonecHry(game, MINIHRY[game.type]) : pHraje(game, MINIHRY[game.type]));
function pHraje(g, h) {
  return html(
    `<div class="row"><div class="nadpis"><h2>${h.n}</h2>`,
    `<button type="button" id="otaznik" aria-label="Jak se hraje" tabindex="-1">${ico('otaznik')}</button></div>`,
    `<strong>${h.body}: <span id="gs">${g.score}</span></strong></div>`,
    `<p class="navod">${h.navod}</p>`,
    h.panel(),
    btn('gend', 'Skončit'),
  );
}
function pKonecHry(g, h) {
  const d = g.done,
    znovu = hratelna(g.type);
  const radost = g.score ? `Radost ${d.joy ? `+${d.joy} %` : 'je na maximu'}` : 'Bez bodu se radost nezvedne. Zkus to znovu!';
  return html(
    `<h2>${d.rec ? 'Nový rekord!' : h.prohra}</h2>`,
    `<p>${h.body}: ${g.score}.${d.rec ? '' : ` Rekord je ${S[h.rekord]}.`}</p>`,
    vtipP(d.h),
    `<div class="fb ${g.score ? 'ok' : ''}"><strong>${radost}</strong></div>`,
    h.pak && `<p>${znovu ? `Ještě máš ${konzoliT(S.konzole)}.` : h.pak}</p>`,
    '<div class="btns">',
    znovu && btn('play:' + g.type, 'Ještě jednou'),
    btn('games', 'Jiná hra'),
    '</div>',
    btn('home', 'Domů', { c: 'go' }),
  );
}
function pSleepQ() {
  return html(
    `<h2>Uložit ke spánku?</h2><p>${esc(S.name)} pak bude spát nejméně ${NAP / MIN} minut.</p>`,
    '<div class="btns">',
    btn('sleepyes', 'Dobrou noc', { c: 'go' }),
    btn('home', 'Ještě ne'),
    '</div>',
  );
}
/* obklad i mytí jsou za správnou odpověď */
function pCare() {
  const c = S.care,
    myti = c.co === 'myti',
    nadpis = `<h2>${myti ? 'Mytí' : 'Bylinkový obklad'}</h2>`;
  if (c.q) return nadpis + qBox(c.q, 'care');
  return html(
    nadpis,
    fbBox(c.fb),
    '<div class="btns">',
    myti && S.clean < 100 && btn('wash', 'Zkusit znovu', { i: 'kapka' }),
    !myti && btn('herb', 'Další obklad', { d: S.hp >= maxHp(S) }),
    btn('home', 'Hotovo', { c: 'go' }),
    '</div>',
  );
}
function pShop() {
  const vec = k => btn('buy:' + k, ITEMS[k].n, { i: k, s: `${coinsT(ITEMS[k].c)}, máš ${S.items[k]}`, d: S.coins < ITEMS[k].c });
  const vylepseni = (k, i, ucinek) =>
    btn('buy:' + k, KINDS[S.kind][k], { i, s: `${coinsT(cena(S, k))}, ${ucinek}`, d: S.coins < cena(S, k) });
  return html(
    mince('Obchod'),
    '<div class="btns">',
    ...Object.keys(ITEMS).map(vec),
    vylepseni('pow', 'mec', 'útok +1,5'),
    vylepseni('arm', 'stit', 'obrana +0,8'),
    btn('home', 'Zpátky domů', { c: 'go' }),
    '</div>',
  );
}
function pFloors() {
  const patro = (f, i) => {
    const jde = i < S.floor;
    return btn('run:' + (i + 1), `${i + 1}. ${f.n}`, {
      i: jde ? 'dvere' : '',
      d: !jde,
      s: jde ? `na konci čeká ${f.boss[1]}` : 'nejdřív poraz bosse o patro výš',
    });
  };
  return html('<h2>Kam se vydáte?</h2><div class="btns one">', ...FLOORS.map(patro), '</div>', btn('home', 'Zpátky'));
}
/* druh místnosti na mapě: ikona a popis pro čtečku */
const RT = {
  boj: ['mec', 'příšera'],
  boss: ['koruna', 'boss'],
  truhla: ['truhla', 'truhla'],
  ohen: ['ohen', 'ohniště'],
  start: ['dvere', 'vchod'],
};
function pMap() {
  const run = S.run,
    rs = run.rooms,
    tady = rs[run.at],
    seen = i => rs[i].done || rs[i].l.some(j => rs[j].done);
  const cara = (q, r) =>
    html(
      `<line x1="${q.x + 0.5}" y1="${q.y + 0.5}" x2="${r.x + 0.5}" y2="${r.y + 0.5}" `,
      'stroke="#a98ba4" stroke-width="6" vector-effect="non-scaling-stroke"/>',
    );
  const cary = rs.flatMap((q, a) =>
    q.l.filter(b => b > a && seen(a) && seen(b) && (q.done || rs[b].done)).map(b => cara(q, rs[b])),
  );
  const mistnost = (q, i) => {
    if (!seen(i)) return '';
    const h = i === run.at,
      can = tady.l.includes(i);
    return html(
      `<button type="button" data-a="go:${i}" class="${h ? 'here' : can ? 'can' : ''} ${q.done ? 'done' : ''}" `,
      `style="left:${(q.x + 0.5) * 20}%;top:${(q.y + 0.5) * 33.33}%"${can ? '' : ' disabled'} `,
      `aria-label="${RT[q.t][1]}${h ? ', tady jste' : q.done ? ', hotovo' : ''}">${ico(h ? 'hvezda' : RT[q.t][0])}</button>`,
    );
  };
  const slaby = muzeDolu(S) && !S.vycerpan && Math.max(S.food, S.clean, S.joy) <= 20;
  return html(
    `<h2>${FLOORS[run.floor - 1].n}</h2>`,
    msg ? `<div class="fb">${esc(msg)}</div>` : '<p>Vyber sousední místnost se žlutým okrajem.</p>',
    malusP(slaby && 'Síly docházejí! Když sytost, čistota i radost klesnou na nulu, ztratíš úroveň.'),
    `<div class="map"><svg viewBox="0 0 5 3" preserveAspectRatio="none" aria-hidden="true">${cary.join('')}</svg>`,
    ...rs.map(mistnost),
    '</div>',
    `<p>Kořist: ${esc(lootT(run.loot))}</p><div class="btns">`,
    btn('potion', 'Vypít lektvar', { i: 'lektvar', s: `máš ${S.items.lektvar}`, d: !S.items.lektvar || S.hp >= maxHp(S) }),
    btn('leave', 'Domů s kořistí', { i: 'dvere' }),
    '</div>',
  );
}
/* příšera se zdravím a varování */
function pPrisera(f) {
  const m = f.m,
    druh = m.boss ? 'boss, ' : m.pw ? `síla ${m.pw}, ` : '';
  return html(
    `<div class="foe"><div class="row"><h2>${esc(m.n)}</h2><strong>${druh}${f.hp}/${m.max}</strong></div>`,
    `<i><b style="width:${(f.hp / m.max) * 100}%"></b></i></div>`,
    f.wind && `<p class="wind">${esc(m.n)} se napřahuje k silnému útoku! Teď se vyplatí obrana.</p>`,
    malusP(m.boss && f.hp === m.max && muzeDolu(S) && 'Pozor, prohra s bossem stojí jednu úroveň!'),
    malusP(malus(S)),
  );
}
function pFight() {
  const f = S.run.fight,
    K = KINDS[S.kind];
  if (f.q) return pPrisera(f) + qBox(f.q, 'ans');
  const utok = f.last ? `${esc(f.m.n)} ${f.big ? 'útočí vší silou' : 'útočí'}: −${f.last} zdraví.` : 'Štít zásah zastavil.';
  const hlava = html(pPrisera(f), fbBox(f.fb), f.last != null && f.fb && `<p>${utok}</p>`);
  if (f.fb && f.fb.wait) return hlava + btn('understood', 'Rozumím', { c: 'go' });
  const nabito = f.charge >= 3;
  return html(
    hlava,
    '<div class="btns">',
    btn('act:utok', 'Útok', { i: 'mec', c: 'go', s: 'vyřeš úlohu' }),
    btn('act:spec', K.sp, {
      i: 'hvezda',
      c: nabito ? 'on' : '',
      d: !nabito,
      s: nabito ? K.sd : `nabije se za ${pl(3 - f.charge, 'tah', 'tahy', 'tahů')}`,
    }),
    btn('act:obrana', 'Obrana', { i: 'stit', c: f.wind ? 'on' : '', s: 'vyřeš úlohu a vykryj zásah' }),
    btn('act:lektvar', 'Lektvar', { i: 'lektvar', s: `máš ${S.items.lektvar}`, d: !S.items.lektvar || S.hp >= maxHp(S) }),
    '</div>',
  );
}
/* co je právě v panelu */
function obrazovka() {
  if (!S) return pCreate();
  if (S.notice) return pNotice(S.notice);
  if (S.sleep != null) return pSleep();
  if (S.run) return S.run.fight ? pFight() : pMap();
  if (game) return pGame();
  if (S.care) return pCare();
  return ({ shop: pShop, floors: pFloors, games: pGames, sleep: pSleepQ }[view] || pHome)();
}
