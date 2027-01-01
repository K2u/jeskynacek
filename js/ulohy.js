'use strict';
/* ===== Čeština: [správně|špatně] uvnitř slova ===== */
const V = {
  b: 'být, bydlet, obyvatel, byt, příbytek, nábytek, dobytek, obyčej, bystrý, bylina, kobyla, býk',
  l: 'slyšet, mlýn, blýskat se, polykat, plynout, plýtvat, vzlykat, lysý, lýtko, lýko, lyže, pelyněk, plyš',
  m: 'my, mýt, myslet, mýlit se, hmyz, myš, hlemýžď, mýtit, zamykat, smýkat, dmýchat, chmýří, nachomýtnout se',
  p: 'pýcha, pytel, pysk, netopýr, slepýš, pyl, kopyto, klopýtat, třpytit se, zpytovat, pykat, pýr, pýřit se, čepýřit se',
  s: 'syn, sytý, sýr, syrový, sychravý, usychat, sýkora, sýček, sysel, syčet, sypat',
  v: 'vy, vysoký, výt, výskat, zvykat, žvýkat, vydra, výr, vyžle, povyk, výheň',
  z: 'brzy, jazyk, nazývat (se)',
};
const BANK = [];
const add = (g, rule, s, shoda) =>
  s.split(';').forEach(t => {
    t = t.trim();
    if (t) BANK.push({ g, rule, t, shoda: !!shoda });
  });
add(
  1,
  'Uvnitř a na konci slova píšeme ů s kroužkem.',
  'd[ů|ú]m;st[ů|ú]l;k[ů|ú]ň;m[ů|ú]j;s[ů|ú]l;v[ů|ú]z;k[ů|ú]že;r[ů|ú]že;kr[ů|ú]ta;dol[ů|ú];dom[ů|ú]',
);
add(1, 'Na začátku slova píšeme ú s čárkou.', '[ú|ů]kol;[ú|ů]nor;[ú|ů]sta;[ú|ů]terý;[ú|ů]l;[ú|ů]dolí;[ú|ů]klid');
add(1, 'Na začátku slova píšeme ú s čárkou. Na konci je z, protože říkáme úraz – úrazy.', '[ú|ů]ra[z|s]');
add(
  1,
  'Po tvrdých souhláskách h, ch, k, r, d, t, n píšeme tvrdé y.',
  'ch[y|i]ba;r[y|i]ba;k[y|i]tara;k[y|i]tka;h[ý|í]bat;d[ý|í]ně;t[y|i]gr;mot[ý|í]l;r[ý|í]ma;kuch[y|i]ně;ch[y|i]trý;jahod[y|i];schod[y|i];r[y|i]tíř',
);
add(
  1,
  'Po měkkých souhláskách ž, š, č, ř, c, j píšeme měkké i.',
  'ž[i|y]rafa;ž[i|y]to;ž[i|y]vot;š[í|ý]p;š[i|y]kovný;č[í|ý]slo;č[i|y]stý;ř[í|ý]jen;ř[í|ý]kat;c[i|y]bule;c[i|y]tron;c[í|ý]l;j[í|ý]dlo;ž[í|ý]zeň',
);
add(1, 'Slyšíš ď, ť, ň? Pak píšeme di, ti, ni s měkkým i.', 'd[i|y]vadlo;t[i|y]cho;n[i|y]tka;d[í|ý]tě;hod[i|y]ny;d[í|ý]vka');
add(
  2,
  'Slabiky ďe, ťe, ňe píšeme dě, tě, ně.',
  'd[ě|je]ti;t[ě|je]lo;n[ě|je]co;d[ě|je]deček;d[ě|je]lat;t[ě|je]sto;d[ě|je]kuji;vid[ě|je]l;kot[ě|je];sn[ě|je]hulák',
);
add(
  2,
  'Slyšíš bje, pje, vje? Většinou píšeme bě, pě, vě.',
  'p[ě|je]vec;Pepa ob[ě|je]dval.;b[ě|je]hat;p[ě|je]na;zp[ě|je]v;p[ě|je]šky;op[ě|je]t;v[ě|je]ž;kv[ě|je]tina;sv[ě|je]t;hv[ě|je]zda;člov[ě|je]k;v[ě|je]trník;nev[ě|je]sta;sob[ě|je]',
);
add(
  3,
  'Tady je předpona ob- nebo v- a za ní je, proto píšeme bje a vje.',
  'ob[je|ě]vit;ob[je|ě]dnat;ob[je|ě]zd;Auto v[je|ě]lo do garáže.',
);
add(
  2,
  'Většinou píšeme mě. Mně píšeme, když je n v příbuzném slově.',
  'm[ě|ně]sto;m[ě|ně]síc;m[ě|ně]kký;nám[ě|ně]stí;pam[ě|ně]ť;m[ě|ně]řit;sm[ě|ně]r;um[ě|ně]t;úsm[ě|ně]v',
);
add(
  3,
  'Píšeme mně, protože v příbuzném slově je n: zapomenout, vzpomenout, jemný, příjemný, rozumný.',
  'zapom[ně|ě]l;vzpom[ně|ě]l si;jem[ně|ě];příjem[ně|ě];rozum[ně|ě]',
);
add(
  2,
  'Řekni si slovo jinak, aby byla souhláska dobře slyšet: zub – zuby, had – hadi, nůž – nože.',
  'zu[b|p];du[b|p];chlé[b|p];ha[d|t];hra[d|t];mrá[z|s];obra[z|s];vla[k|g];sní[h|ch];no[s|z];kre[v|f];mrke[v|f];klobou[k|g];lo[ď|ť];labu[ť|ď];gará[ž|š];hla[d|t];jeřá[b|p]',
);
add(
  2,
  'Řekni si slovo jinak, aby byla souhláska dobře slyšet: tužka – tužek, pohádka – pohádek.',
  'tu[ž|š]ka;kni[ž|š]ka;pohá[d|t]ka;bu[d|t]ka;lo[ď|ť]ka',
);
const vyj = (k, y, i) => {
  add(3, `Vyjmenovaná slova po ${k}: ${V[k]}. Tvrdé y píšeme i v příbuzných slovech.`, y);
  if (i) add(3, `Není to vyjmenované ani příbuzné slovo, proto po ${k} píšeme měkké i.`, i);
};
vyj(
  'b',
  'b[y|i]dlet;ob[y|i]vatel;náb[y|i]tek;ob[y|i]čej;b[y|i]strý;b[y|i]lina;kob[y|i]la;b[ý|í]k;Chci b[ý|í]t hasičem.',
  'b[í|ý]lý;b[i|y]tva;b[i|y]č;nab[í|ý]ječka',
);
vyj(
  'l',
  'sl[y|i]šet;ml[ý|í]n;bl[ý|í]skat se;pol[y|i]kat;pl[y|i]nout;pl[ý|í]tvat;vzl[y|i]kat;l[ý|í]tko;pl[y|i]šový;Na horách mám nové l[y|i]že.',
  'l[i|y]ška;l[i|y]st;l[í|ý]pa;sl[i|y]b;kl[i|y]ka',
);
vyj(
  'm',
  'm[y|i]slet;m[ý|í]lit se;m[y|i]š;hlem[ý|í]žď;zam[y|i]kat;m[ý|í]dlo;chm[ý|í]ří;Musím si um[ý|í]t ruce.;přem[ý|í]šlet',
  'm[i|y]nuta;m[í|ý]č;m[i|y]ska;m[í|ý]sto;usm[í|ý]vat se',
);
vyj(
  'p',
  'p[y|i]tel;kop[y|i]to;slep[ý|í]š;třp[y|i]tit se;klop[ý|í]tat;netop[ý|í]r;p[y|i]sk;Včely sbírají p[y|i]l.;P[ý|í]cha předchází pád.',
  'p[i|y]lník;p[í|ý]smeno;kap[i|y]tán;op[i|y]ce;p[í|ý]seň',
);
vyj(
  's',
  's[y|i]n;s[ý|í]r;s[y|i]tý;s[y|i]rový;s[ý|í]kora;s[y|i]chravý;us[y|i]chat;s[y|i]pat;s[ý|í]ček;s[y|i]sel;s[y|i]čet',
  's[i|y]lný;s[i|y]lnice;s[í|ý]to',
);
vyj(
  'v',
  'v[y|i]soký;žv[ý|í]kat;zv[y|i]k;pov[y|i]k;v[y|i]dra;V lese houká v[ý|í]r.;Vlci uměli v[ý|í]t na měsíc.',
  'zv[í|ý]ře;v[í|ý]no;v[i|y]dlička;v[í|ý]tr;v[í|ý]kend',
);
vyj('z', 'brz[y|i];jaz[y|i]k;naz[ý|í]vat', 'z[i|y]ma;z[í|ý]tra;z[í|ý]vat');
add(
  3,
  'Podmět je v rodě mužském životném (ti), proto píšeme -li.',
  'Kluci hrál[i|y] fotbal.;Psi štěkal[i|y] na kočku.;Ptáci letěl[i|y] na jih.;Žáci psal[i|y] úkol.;Vojáci pochodoval[i|y].;Sousedé sekal[i|y] trávu.',
  1,
);
add(
  3,
  'Podmět je v rodě ženském (ty), proto píšeme -ly.',
  'Holky skákal[y|i] přes švihadlo.;Kočky spal[y|i] na peci.;Ženy zpíval[y|i] písničku.;Hvězdy svítil[y|i] celou noc.;Ryby plaval[y|i] v rybníce.;Maminky vařil[y|i] oběd.',
  1,
);
add(
  3,
  'Podmět je v rodě mužském neživotném (ty), proto píšeme -ly.',
  'Stromy rostl[y|i] u cesty.;Vlaky stál[y|i] na nádraží.;Hrady stál[y|i] na kopcích.',
  1,
);
add(
  3,
  'Podmět je v rodě středním (ta), proto píšeme -la.',
  'Koťata pil[a|y] mléko.;Auta jel[a|y] po silnici.;Kuřata běhal[a|y] po dvoře.;Letadla letěl[a|y] vysoko.',
  1,
);
add(
  3,
  'Slovo děti je v množném čísle rodu ženského (ty děti), proto píšeme -ly.',
  'Děti šl[y|i] do školy.;Děti stavěl[y|i] sněhuláka.',
  1,
);
add(
  3,
  'Když je v podmětu i někdo mužského rodu životného, píšeme -li.',
  'Pepa a Jana jel[i|y] na kole.;Tatínek a maminka tančil[i|y].',
  1,
);
/* čtyři možnosti: dva chytáky v jednom slově */
add(2, 'Uvnitř slova píšeme ů s kroužkem. Na konci je ž, protože říkáme nůž – nože.', 'n[ů|ú][ž|š]');
add(2, 'Slyšíš vje? Většinou píšeme vě. Na konci je d, protože říkáme medvěd – medvědi.', 'medv[ě|je][d|t]');
add(2, 'Uvnitř slova slyšíme krátké o. Na konci je b, protože říkáme holub – holubi.', 'h[o|ó]lu[b|p]');
add(3, `Vyjmenovaná slova po m: ${V.m}. Na konci je z, protože říkáme hmyz – hmyzu.`, 'hm[y|i][z|s]');
add(3, `Vyjmenovaná slova po b: ${V.b}. V koncovce -tek slyšíme i píšeme t.`, 'dob[y|i][t|d]ek');
add(3, 'Předpona v- a jezd, proto píšeme vje. Na konci je zd, protože říkáme vjezd – vjezdy.', 'v[je|ě][zd|st]');
/* víc závorek ve slově = všechny kombinace, první je vždy správně */
const forms = t => t.split(/\[(.+?)\]/).reduce((a, p, i) => a.flatMap(x => (i % 2 ? p.split('|') : [p]).map(y => x + y)), ['']);

/* ===== Matematika ===== */
function mathQ(id, r) {
  const m = id.match(/^(\d+)([+\-*])(\d+)$/),
    a = +m[1],
    b = +m[3],
    o = m[2];
  const res = o === '+' ? a + b : o === '-' ? a - b : a * b,
    max = o === '*' ? 120 : res <= 20 && a <= 20 ? 20 : a <= 100 && res <= 100 ? 100 : 1000;
  let near =
    o === '*'
      ? [res + a, res - a, res + b, res - b, res + 1, res - 1, res + 10, a + b]
      : [res + 1, res - 1, res + 2, res - 2, res + 10, res - 10, o === '+' ? Math.abs(a - b) : a + b];
  near = [...new Set(near)].filter(x => x >= 0 && x !== res && x <= max);
  let k = 1;
  while (near.length < 3) {
    for (const x of [res + k, res - k]) if (x >= 0 && x !== res && !near.includes(x)) near.push(x);
    k++;
  }
  const opts = shuffle([res, ...shuffle(near, r).slice(0, 3)], r);
  return {
    id,
    num: 1,
    text: `${a} ${{ '+': '+', '-': '−', '*': '×' }[o]} ${b}`,
    opts: opts.map(String),
    ok: opts.indexOf(res),
    right: `${a} ${{ '+': '+', '-': '−', '*': '×' }[o]} ${b} = ${res}`,
    rule:
      o === '-'
        ? `Zkouška: ${res} + ${b} = ${a}`
        : o === '*'
          ? `Stejný výsledek má i ${b} × ${a}.`
          : `Zkouška: ${res} − ${b} = ${a}`,
  };
}
function mathId(g, r) {
  if (g === 1) {
    if (r() < 0.5) {
      const s = ri(3, 20, r),
        a = ri(1, s - 1, r);
      return `${a}+${s - a}`;
    }
    const a = ri(3, 20, r);
    return `${a}-${ri(1, a, r)}`;
  }
  if (g === 2 && r() < 0.4) return `${ri(1, 10, r)}*${ri(2, 5, r)}`;
  if (g === 3 && r() < 0.6) return `${ri(2, 10, r)}*${ri(1, 10, r)}`;
  if (g === 2) {
    if (r() < 0.5) {
      const s = ri(20, 100, r),
        a = ri(5, s - 3, r);
      return `${a}+${s - a}`;
    }
    const a = ri(20, 100, r);
    return `${a}-${ri(2, a - 1, r)}`;
  }
  const b = r() < 0.5 ? ri(1, 40, r) * 10 : ri(5, 99, r);
  if (r() < 0.5) return `${ri(10, Math.floor((1000 - b) / 10), r) * 10}+${b}`;
  return `${ri(Math.ceil((b + 10) / 10), 100, r) * 10}-${b}`;
}
const sent = t => / /.test(t) && /\.$/.test(t);
/* druh učiva: do jedné čtveřice patří jen úlohy se stejným chytákem */
const kindOf = e =>
  e.shoda
    ? 'shoda'
    : e.t.split('[').length > 2
      ? ''
      : sent(e.t)
        ? 'věta'
        : /\[[úů]/.test(e.t)
          ? 'ú'
          : /\[[iyíý]/.test(e.t)
            ? 'i'
            : /\[(ě|je|m?ně)\|/.test(e.t)
              ? 'ě'
              : 'hláska';
const poolOf = e => BANK.filter(x => x !== e && kindOf(x) === kindOf(e) && (sent(e.t) || (x.g <= e.g && x.g >= e.g - 1)));
const dot = t => (/\.$/.test(t) ? t : t + '.');
/* k: 'dva' = tvary jednoho slova, 'zle' = najdi chybu mezi čtyřmi, 'dobre' = najdi jediné správné */
function czQ(t, r, k) {
  const e = BANK.find(x => x.t === t),
    f = forms(t),
    v = sent(t);
  if (!k) {
    const x = r();
    k = f.length > 2 || x < 0.2 ? 'dva' : x < 0.75 ? 'zle' : 'dobre';
  }
  if (k === 'dva') {
    const opts = shuffle(f, r);
    return {
      id: 'c:' + t,
      ask: [v ? 'Která věta je napsaná' : 'Co je napsané', 'správně'],
      text: v ? 'Která věta je napsaná správně?' : 'Co je napsané správně?',
      opts,
      ok: opts.indexOf(f[0]),
      right: f[0],
      rule: e.rule,
    };
  }
  const zle = k === 'zle',
    all = shuffle([e, ...shuffle(poolOf(e), r).slice(0, 3)], r),
    ok = all.indexOf(e);
  return {
    id: 'c:' + t,
    wide: v,
    ask: [v ? 'Která věta je napsaná' : 'Které slovo je napsané', zle ? 'špatně' : 'správně'],
    zle,
    text: `${v ? 'Která věta je napsaná' : 'Které slovo je napsané'} ${zle ? 'špatně' : 'správně'}?`,
    opts: all.map(x => forms(x.t)[(x === e) === zle ? 1 : 0]),
    ok,
    right: f[0],
    rule: e.rule,
    tips: all.map(x =>
      zle
        ? { t: `Chyba je tady: ${dot(f[1])} Správně píšeme: ${dot(f[0])}`, rule: e.rule, id: 'c:' + t }
        : {
            t: `Tady je chyba: ${dot(forms(x.t)[1])} Správně píšeme: ${dot(forms(x.t)[0])} Bez chyby je: ${dot(f[0])}`,
            rule: x.rule,
            id: 'c:' + x.t,
          },
    ),
  };
}
/* vysvětlení po chybné odpovědi */
const miss = (q, i) => {
  const x = q.tips && q.tips[i];
  return { k: 'no', t: `Vedle. ${x ? x.t : 'Správně je: ' + q.right}`, rule: x ? x.rule : q.rule };
};
/* podíl tříd v mixu: 70 % třetí, 20 % druhá, 10 % první */
const mixG = r => {
  const x = r();
  return x < 0.7 ? 3 : x < 0.9 ? 2 : 1;
};
const build = (id, r) => (id.startsWith('c:') ? czQ(id.slice(2), r) : mathQ(id, r));
function nextQ(s, r) {
  const old = Object.keys(s.wrong).filter(
    id => !s.recent.includes(id) && (!id.startsWith('c:') || BANK.some(e => e.t === id.slice(2))),
  );
  let id;
  if (old.length && r() < 0.35) id = pick(old, r);
  else
    for (let i = 0; i < 50; i++) {
      const g = mixG(r);
      if (r() < 0.5) id = mathId(g, r);
      else
        id =
          'c:' +
          pick(
            BANK.filter(e => e.g === g && e),
            r,
          ).t;
      if (!s.recent.includes(id)) break;
    }
  s.recent = [...s.recent, id].slice(-12);
  return build(id, r);
}
function mark(s, q, ok, i) {
  s.stats[ok ? 0 : 1]++;
  if (!ok) {
    s.wrong[q.tips && q.tips[i] ? q.tips[i].id : q.id] = { n: 2 };
    const k = Object.keys(s.wrong);
    if (k.length > 40) delete s.wrong[k[0]];
  } else if (s.wrong[q.id] && --s.wrong[q.id].n <= 0) delete s.wrong[q.id];
}
