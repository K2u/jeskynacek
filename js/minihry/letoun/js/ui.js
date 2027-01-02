'use strict';
const ui = $('ui');
function show(cls, html) { ui.className = cls; ui.innerHTML = html; $('hud').hidden = mode !== 'fly'; stage.classList.toggle('fly', mode === 'fly'); const f = ui.querySelector('.go') || ui.querySelector('button:not(:disabled)'); if (f) f.focus({ preventScroll: true }); }
const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { Snd.init(); Snd.play('click'); f(); }; };
function hud() {
  $('cash').textContent = fmt(prof.money + G.earn); const w = WEAPONS.find(w => w.id === prof.sel); $('wpn').textContent = w ? w.n : 'Kulomety';
  const n = prof.own.trist || 0; $('bmb').textContent = $('tB').textContent = n ? 'Tříšť ' + n : ''; $('tW').textContent = w ? w.n : ''; $('tB').hidden = !n; $('tW').hidden = WEAPONS.filter(w => prof.own[w.id]).length < 2;
}
function uiFly() { acc = 0; show('', ''); hud(); if (document.activeElement) document.activeElement.blur(); }
function pause() {
  mode = 'pause'; drag = null;
  show('mid', '<h2>Pauza</h2><button class="btn go" id="a">Pokračovat</button><button class="btn" id="m">' + (Snd.on ? 'Vypnout' : 'Zapnout') + ' zvuk</button>');
  on('a', resume); on('m', () => { Snd.toggle(); pause(); });
}
function resume() { mode = 'fly'; uiFly(); }

function uiHangar() {
  mode = 'hangar'; G = null; save(); Snd.music('hangar'); const i = prof.cur, M = MISSIONS[i], sh = prof.own.stit || 0;
  show('hangar', `<header><div><h2>Hangár</h2>Trup ${Math.round(prof.hull)} %${sh ? ', štít ' + sh * 50 : ''}<br>Náhradní letouny: ${prof.own.letoun || 0}</div><span class="money">${fmt(prof.money)}</span></header>
  <footer><p><b>Mise ${i + 1}: ${M.n}</b> (${SECTORS[i / 3 | 0]}${i < prof.next ? ', opakování za polovinu' : ''}). ${M.t}</p><div class="row"><button class="btn go" id="a">Vzlétnout</button><button class="btn" id="s">Obchod</button><button class="btn" id="m">Mise</button></div></footer>`);
  on('a', launch); on('s', uiShop); on('m', uiMissions);
}
let backup = '';
function launch() { backup = JSON.stringify(prof); show('mid', '<h2>Startuju motory</h2>'); setTimeout(() => startMission(prof.cur), 40); }
function uiMissions() {
  show('panel', `<header><h2>Mise</h2>${DOMA ? '' : '<button class="btn" id="n">Nová hra</button>'}<button class="btn" id="z">Zpět</button></header><div class="list">${MISSIONS.map((m, i) => `<button class="msn ${i === prof.cur ? 'on' : ''}" data-i="${i}" ${i > prof.next ? 'disabled' : ''}><b>${i + 1}. ${m.n}</b><span>${SECTORS[i / 3 | 0]}. ${i < prof.next ? 'Splněno' : i === prof.next ? 'Čeká na tebe' : 'Zamčeno'}</span></button>`).join('')}</div>`);
  let sure = false; on('n', () => { if (!sure) { sure = true; $('n').textContent = 'Opravdu smazat?'; return; } prof = fresh(); uiHangar(); });
  on('z', uiHangar); ui.querySelectorAll('.msn').forEach(b => b.onclick = () => { prof.cur = +b.dataset.i; Snd.play('click'); uiHangar(); });
}
function icon(id, c) {
  const q = c.getContext('2d'), put = (n, s = 1, a = 0) => { const v = art(...SIZE[n], DRAW[n], { s, a }); q.drawImage(v.c, 12 - v.w / 2, 12 - v.h / 2); }, r = (f, ...a) => { q.fillStyle = f; q.fillRect(...a); };
  if (id === 'letoun') put('player', .6); else if (id === 'oprava') put('repair', 1.3); else if (id === 'stit') put('cell', 1.5); else if (id === 'zamer') put('radar', .85);
  else if (id === 'trist') { q.drawImage(BOOM[0][4], -2, -2); }
  else if (id === 'vejir') for (const a of [-2, -1, 0, 1, 2]) for (let k = 0; k < 3; k++) r(k ? '#ffe9a0' : '#e2482d', 11 + a * (k * 2 + 1), 17 - k * 6, 2, 4);
  else if (id === 'vosy') for (const [x, y] of [[5,13],[11,6],[16,14]]) { r('#ffc629', x, y, 3, 2); r('#1d1408', x, y + 2, 3, 2); r('#ffc629', x, y + 4, 3, 2); r('#ff7a1a', x + 1, y + 6, 1, 3); }
  else if (id === 'harpuna') for (const x of [6, 14]) { r('#e2482d', x + 1, 2, 2, 3); r('#f6e8c9', x, 5, 4, 10); r('#8f989b', x - 1, 13, 6, 3); r('#ffc629', x + 1, 16, 2, 5); }
  else if (id === 'pumy') { r('#4b4852', 8, 7, 8, 10); r('#24232b', 9, 17, 6, 3); r('#ffc629', 8, 11, 8, 2); r('#8f989b', 7, 3, 10, 2); r('#8f989b', 11, 4, 2, 3); }
  else if (id === 'oblouk') { q.strokeStyle = '#7df3ff'; q.lineWidth = 2; q.beginPath(); q.moveTo(7, 2); q.lineTo(15, 9); q.lineTo(8, 13); q.lineTo(17, 22); q.stroke(); }
  else if (id === 'jehla') { r('#ff9a1e', 9, 0, 6, 24); r('#ffe07a', 10, 0, 4, 24); r('#fff', 11, 0, 2, 24); }
}
function uiShop() {
  const top = ui.querySelector('.list') ? ui.querySelector('.list').scrollTop : 0;
  show('panel', `<header><h2>Obchod</h2><span class="money">${fmt(prof.money)}</span><button class="btn" id="z">Zpět</button></header><div class="list">${SHOP.map(s => {
    const n = prof.own[s.id] || 0, rep = s.id === 'oprava', full = rep ? prof.hull >= 100 : n >= s.max;
    return `<div class="item"><canvas width="24" height="24" data-c="${s.id}"></canvas><div><b>${s.n}<i>${fmt(s.price)}</i></b><p>${s.d}</p></div><div class="row"><button class="btn" id="b-${s.id}" ${full || prof.money < s.price ? 'disabled' : ''}>${full ? rep ? 'Trup je v pořádku' : 'Máš' : 'Koupit'}</button>${n ? `<button class="btn" id="s-${s.id}">Prodat za ${fmt(s.price / 2)}</button>` : ''}<small>${rep ? 'Trup ' + Math.round(prof.hull) + ' %' : s.max === Infinity ? 'Máš ' + n : s.max > 1 ? n + ' z ' + s.max : ''}</small></div></div>`; }).join('')}</div>`);
  ui.querySelectorAll('[data-c]').forEach(c => icon(c.dataset.c, c)); const L = ui.querySelector('.list'); L.scrollTop = top; const after = id => { save(); Snd.play('cash'); uiShop(); const b = $(id); if (b && !b.disabled) b.focus({ preventScroll: true }); };
  on('z', uiHangar);
  for (const s of SHOP) {
    on('b-' + s.id, () => { if (prof.money < s.price) return; prof.money -= s.price; if (s.id === 'oprava') prof.hull = Math.min(100, prof.hull + 25); else { prof.own[s.id] = (prof.own[s.id] || 0) + 1; if (WEAPONS.some(w => w.id === s.id)) prof.sel = s.id; } after('b-' + s.id); });
    on('s-' + s.id, () => { prof.money += s.price / 2; prof.own[s.id]--; if (prof.sel === s.id && !prof.own[s.id]) { const w = WEAPONS.find(w => prof.own[w.id]); prof.sel = w ? w.id : null; } after('s-' + s.id); });
  }
}
function finish(win) {
  const g = G; mode = 'end'; Snd.music('hangar');
  if (!win) {
    const spare = prof.own.letoun > 0, at = prof.next + 1, celkem = bodu(); prof = g.after; save();
    show('mid', spare
      ? `<h2>Sestřelen</h2><p>Přesedáš do náhradního letounu. Zbraně a výbava shořely i s výdělkem ${fmt(g.earn)} z této mise. Na účtu máš ${fmt(prof.money)}.</p><button class="btn go" id="a">Do hangáru</button>`
      : `<h2>Konec hry</h2><p>Náhradní letoun jsi neměl. ${at > 9 ? 'Smlouvu jsi splnil celou.' : 'Dostal ses k misi ' + at + ' z 9.'} Body celkem: ${fmt(celkem)}. ${DOMA ? 'Na další hru potřebuješ novou konzoli.' : 'Začínáš znovu od nuly.'}</p><button class="btn go" id="a">${DOMA ? 'Zpátky domů' : 'Nová hra'}</button>`);
    on('a', DOMA && !spare ? () => ohlas('domu') : uiHangar); return;
  }
  const pct = Math.min(100, Math.round(g.kills / (g.total + 1) * 100)), bonus = Math.round(g.earn * pct / 400 / 100) * 100; prof.money = Math.round(prof.money + g.earn + bonus); prof.hull = Math.max(1, g.p.hull); prof.kills += g.kills; prof.body = bodu();
  const last = g.i === 8 && prof.next === 8; if (g.i === prof.next) prof.next++; prof.cur = Math.min(8, g.i + 1); save(); if (last) ohlas('konec', prof.body);
  show('mid', `<h2>${last ? 'Smlouva splněna' : 'Mise splněna'}</h2>${last ? '<p>Kladivoun leží pod ledem a syndikát s ním. Nebe nad přílivem je zase volné.</p>' : ''}<dl class="tally"><dt>Zničené cíle</dt><dd>${pct} %</dd><dt>Výdělek</dt><dd>${fmt(g.earn)}</dd><dt>Bonus</dt><dd>${fmt(bonus)}</dd><dt>Stav konta</dt><dd>${fmt(prof.money)}</dd><dt>Body celkem</dt><dd>${fmt(prof.body)}</dd></dl><button class="btn go" id="a">${last && DOMA ? 'Zpátky domů' : 'Do hangáru'}</button>`);
  on('a', last && DOMA ? () => ohlas('domu') : uiHangar);
}
// pointerdown místo click: click se u druhého prstu nemusí vyvolat, když první řídí
const tap = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); if (mode === 'fly') f(); });
tap('tW', () => cycle()); tap('tB', trist);
$('tP').addEventListener('pointerup', () => { if (mode === 'fly') pause(); });
// kovové obložení kolem obrazovky
document.body.style.background = '#3b3a36 url(' + art(96, 96, g => { g.sym = false; g.r('concrete', 0, -48, -48, 48, 48, 3); for (const x of [-40, 40]) for (const y of [-40, 0, 40]) g.e('steel', 3, x, y, 2.5); }).c.toDataURL() + ')';
// při nové verzi stránky se profil obnoví, i když prohlížeč nic neukládá
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ prof: mode === 'fly' || mode === 'pause' ? JSON.parse(backup) : prof }));
const boot = d => { prof = prof || (d && d.prof) || fresh(); uiHangar(); requestAnimationFrame(frame); };
if (PARAM.get('zvuk') === '0') Snd.toggle();
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
