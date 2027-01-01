'use strict';
/* ===== Rozhraní ===== */
const $=id=>document.getElementById(id),esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let view='home',draft={name:'',kind:'drak'},kb=false,wipe=false,toastT=0,msg='';
try{Object.assign(draft,JSON.parse(localStorage.getItem(KEY+'-draft'))||{});if(!KINDS[draft.kind])draft.kind='drak'}catch(e){}
const btn=(a,t,o={})=>`<button type="button" class="b ${o.c||''}" data-a="${a}"${o.d?' disabled':''}${o.p!=null?` aria-pressed="${o.p}"`:''}>${o.i?ico(o.i):''}<span>${t}${o.s?`<small>${o.s}</small>`:''}</span></button>`;
const toast=t=>{$('toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').textContent='',4500)};
const mmss=ms=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const lootT=L=>[L.coins?coinsT(L.coins):'',...Object.keys(L.items).filter(k=>L.items[k]).map(k=>`${ITEMS[k].n} ×${L.items[k]}`)].filter(Boolean).join(', ')||'zatím nic';
/* na mobilu jdou ukazatele zmenšit do proužku přes horní okraj obrázku; volba se ukládá se hrou */
const mobil=matchMedia('(max-width:899px)'),maleUkaz=()=>!!S&&S.male&&mobil.matches;
function bars(){
  const u=$('ukaz');u.hidden=!S;document.body.classList.toggle('male',!!S&&S.male);
  if(S){u.textContent=S.male?'▼':'▲ Zmenšit';u.setAttribute('aria-label',S.male?'Zvětšit ukazatele':'Zmenšit ukazatele')}
  if(!S){$('bars').innerHTML='';$('rest').textContent='';return}
  const m=maxHp(S),left=Math.max(0,LIMIT-S.played),e=S.sleep!=null?100*(1-napLeft(S,Date.now())/NAP):left/LIMIT*100;
  $('bars').innerHTML=[['srdce','Zdraví',S.hp/m*100,'#e0523a',`${S.hp}/${m}`],['jidlo','Sytost',S.food,'#e8932e'],['kapka','Čistota',S.clean,'#4a9fc9'],['radost','Radost',S.joy,'#e87f9b'],['blesk','Energie',e,'#f2b63d']]
   .map(([i,n,v,c,t])=>`<div class="bar" style="--c:${c}">${ico(i)}<span>${n}<span>${t||Math.round(v)+' %'}</span></span><i><b style="width:${clamp(v,0,100)}%"></b></i></div>`).join('');
  $('rest').textContent=S.sleep!=null?'':left?`Do spánku ${Math.ceil(left/MIN)} min`:'Po souboji spát';
}
const vtipP=h=>h?`<p class="vtip">${esc(h)}</p>`:'';
const fbBox=f=>f?`<div class="fb ${f.k}"><p><strong>${esc(f.t)}</strong></p>${f.rule?`<p>${esc(f.rule)}</p>`:''}</div>${vtipP(f.h)}`:'';
const qBox=(q,a)=>`<p class="q ${q.num?'num':''}">${q.ask?`${esc(q.ask[0])} <span class="${q.zle?'zle':'dobre'}">${esc(q.ask[1])}</span>?`:esc(q.text)}${q.num?' = ?':''}</p><div class="btns opts ${q.opts.length>2&&!q.wide?'':'one'}${q.wide?' wide':''}">${q.opts.map((o,i)=>btn(a+':'+i,esc(o))).join('')}</div>${vtipP(q.h)}`;
function pCreate(){return`<h2>Vyber si parťáka</h2><p>Jeskyňáček bydlí doma v pokojíčku a chodí na výpravy do jeskyní. Doma se o něj staráš, v jeskyních spolu bojujete. Útok se povede, když správně odpovíš.</p>
 <div class="btns pets">${Object.keys(KINDS).map(k=>`<button type="button" class="b ${draft.kind===k?'on':''}" data-a="kind:${k}" aria-pressed="${draft.kind===k}"><canvas width="48" height="48" data-pet="${k}"></canvas><span>${KINDS[k].n}<small>${KINDS[k].d}</small></span></button>`).join('')}</div>
 <label>Jméno<input type="text" id="name" maxlength="14" autocomplete="off" value="${esc(draft.name)}" placeholder="${KINDS[draft.kind].n}"></label>
 ${btn('create','Začít hrát',{c:'go'})}`}
/* proč souboj skončil prohrou; po správné odpovědi musí být jasné, že za ni nemůže */
const RADY={sila:'Když se příšera napřahuje k silnému útoku, vyplatí se obrana.',pece:'Čistá a veselá postavička vydrží větší rány.',lektvar:'Až bude mít příště málo zdraví, vypij včas lektvar.',zdravi:'Příště pomůže víc zdraví před výpravou, obrana nebo lepší výbava.'};
const pProc=n=>!n.ubral?'':`${n.dobre?'<div class="fb ok"><p><strong>Tvoje odpověď byla správně!</strong></p><p>Prohra není kvůli ní.</p></div>':''}
 <p>${esc(n.m)} ${n.dobre?'ale vrací':'dává'} ${n.silny?'silnou ':''}ránu za ${n.ubral} a ${esc(S.name)} má jen ${n.zbylo} zdraví.${n.kousek?` Do výhry chybí kousek, příšera má jen ${n.kousek} zdraví!`:''}</p>${n.dobre?`<p><strong>Tip:</strong> ${RADY[n.rada]}</p>`:''}`;
function pNotice(n){
  if(n.k==='lose')return`<h2>${n.dobre?`${esc(n.m)} má větší sílu`:`${esc(n.m)} vyhrává`}</h2>${n.dobre?pProc(n):''}<p>${esc(S.name)} se vrací domů.${n.dobre?'':' Bolí to, kručí v břiše, všude je bláto a nálada je pryč.'}</p>${vtipP(n.h)}${n.fb&&n.fb.rule?fbBox(n.fb):''}${n.dobre?'':pProc(n)}<p>Ztracená kořist: ${esc(lootT({coins:n.c,items:n.lost.reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{})})).replace('zatím nic','žádná')}. ${n.dolu?'':'Zkušenosti zůstávají.'}</p>${n.dolu?`<div class="fb no"><strong>Úroveň klesla na ${n.lvl}.</strong> Dalšími výhrami ji získáš zpátky.</div>`:''}${btn('ok','Domů',{c:'go'})}`;
  return`<h2>${n.boss===FLOORS.length&&n.first?'Jeskyně jsou zachráněné!':`${esc(n.m)} je pryč!`}</h2>${vtipP(n.h)}<p>${ico('mince')} ${coinsT(n.c)} &nbsp; ${ico('hvezda')} ${n.x} zkušeností${n.it?` &nbsp; ${ico(n.it)} ${ITEMS[n.it].n}`:''}</p>
  ${n.up?`<div class="fb ok"><strong>Nová úroveň ${n.lvl}!</strong> Větší síla, obrana i zdraví.</div>`:''}
  ${n.slabost?`<div class="fb no"><strong>Úplné vyčerpání! Úroveň klesla na ${n.lvl}.</strong> Vraťte se domů odpočívat.</div>`:''}
  ${n.promena?`<div class="fb nalez promena"><canvas width="48" height="48" data-pet="${S.kind}" data-st="${n.promena}"></canvas><strong>${esc(S.name)} má novou podobu!</strong></div>`:''}
  ${n.boss?`<p>Domů si nesete: ${esc(lootT(n.loot))}.${n.first&&n.boss<FLOORS.length?` Otevírá se patro ${n.boss+1}: ${FLOORS[n.boss].n}.`:n.boss===FLOORS.length?' Všechna patra můžeš procházet znovu.':''}</p>`:''}${n.konzole?`<div class="fb nalez">${ico('konzole')}<strong>${n.konzole>1?`${n.boss?'V pokladu':'Na zemi'} leží další herní konzole! Doma už máš ${konzoliT(n.konzole)}, každá vystačí na jednu hru.`:(n.boss?'V pokladu':'Na zemi')+' leží něco zvláštního… herní konzole! Čeká doma v pokoji a vystačí na jednu hru. Kterou, to si vybereš.'}</strong></div>`:''}${btn('ok','Pokračovat',{c:'go'})}`}
function pSleep(){const l=napLeft(S,Date.now());return`<h2>${esc(S.name)} spí</h2>${vtipP(S.sen)}${l?`<p class="q num" id="nap">${mmss(l)}</p><p>Potom půjde vzbudit. Spánek běží, i když hru zavřeš, a může trvat, jak dlouho chceš.</p>`:'<p>Energie je zpátky. Můžete vstávat, nebo ještě chvíli odpočívat.</p>'}${btn('wake','Vzbudit',{c:'go',d:l>0})}`}
function pHome(){const g=canGo(S);return`<div class="row"><h2>${esc(S.name)}</h2><strong>${ico('mince')} ${S.coins}</strong></div>
 <p>Úroveň ${S.lvl}, zkušenosti ${S.xp} z ${need(S)}. </p>${malus(S)?`<p class="malus">${malus(S)}</p>`:''}${vtipP(vtip)}
 <div class="btns">${btn('feed','Dát kaši',{i:'jidlo',s:'zdarma',d:S.food>=100})}${btn('meat','Dát maso',{i:'maso',s:`máš ${S.items.maso}`,d:!S.items.maso||S.food>=100})}
 ${btn('bandage','Obvázat',{i:'obvaz',s:`máš ${S.items.obvaz}`,d:!S.items.obvaz||S.hp>=maxHp(S)})}${btn('herb','Bylinkový obklad',{i:'srdce',s:'za správnou odpověď',d:S.hp>=maxHp(S)})}
 ${btn('wash','Umýt',{i:'kapka',s:'za správnou odpověď',d:S.clean>=100})}${btn('games','Hrát si',{i:'radost',s:'zvedne radost'})}</div>
 ${btn('floors','Na výpravu',{i:'mec',c:'go',d:!!g,s:g})}<div class="btns">${btn('shop','Obchod',{i:'mince',s:'jídlo, léky, výbava'})}${btn('sleep','Jít spát',{i:'mesic',s:`nejméně ${NAP/MIN} minut`})}</div>`}
function pGames(){return`<h2>Co si zahrajete?</h2><div class="btns one">${Object.entries(MINIHRY).filter(([k])=>hratelna(k)).map(([k,h])=>btn('play:'+k,h.n,{i:h.ikona,s:`${h.popis}, rekord ${S[h.rekord]}${h.objevena?'. Hra na konzoli':''}`})).join('')}</div>${S.konzole?`<p><strong>Máš ${konzoliT(S.konzole)}.</strong> ${S.konzole>1?'Každá':'Konzole'} vystačí na jednu hru. Vyber si, kterou chceš hrát.</p>`:''}${btn('home','Zpátky')}`}
function pGame(){const g=game,h=MINIHRY[g.type];if(g.done)return`<h2>${g.done.rec?'Nový rekord!':h.prohra}</h2><p>${h.body}: ${g.score}.${g.done.rec?'':` Rekord je ${S[h.rekord]}.`}</p>${vtipP(g.done.h)}<div class="fb ${g.score?'ok':''}"><strong>${g.score?`Radost ${g.done.joy?`+${g.done.joy} %`:'je na maximu'}`:'Bez bodu se radost nezvedne. Zkus to znovu!'}</strong></div>${h.pak?`<p>${hratelna(g.type)?`Ještě máš ${konzoliT(S.konzole)}.`:h.pak}</p>`:''}<div class="btns">${hratelna(g.type)?btn('play:'+g.type,'Ještě jednou'):''}${btn('games','Jiná hra')}</div>${btn('home','Domů',{c:'go'})}`;
 return`<div class="row"><div class="nadpis"><h2>${h.n}</h2><button type="button" class="b" id="otaznik" aria-label="Jak se hraje" tabindex="-1">?</button></div><strong>${h.body}: <span id="gs">${g.score}</span></strong></div><p class="navod">${h.navod}</p>${h.panel()}${btn('gend','Skončit')}`}
function pSleepQ(){return`<h2>Uložit ke spánku?</h2><p>${esc(S.name)} pak bude spát nejméně ${NAP/MIN} minut.</p><div class="btns">${btn('sleepyes','Dobrou noc',{c:'go'})}${btn('home','Ještě ne')}</div>`}
/* obklad i mytí jsou za správnou odpověď */
function pCare(){const c=S.care,my=c.co==='myti',h=`<h2>${my?'Mytí':'Bylinkový obklad'}</h2>`;return c.q?h+qBox(c.q,'care'):`${h}${fbBox(c.fb)}<div class="btns">${my?(S.clean<100?btn('wash','Zkusit znovu',{i:'kapka'}):''):btn('herb','Další obklad',{d:S.hp>=maxHp(S)})}${btn('home','Hotovo',{c:'go'})}</div>`}
function pShop(){return`<div class="row"><h2>Obchod</h2><strong>${ico('mince')} ${S.coins}</strong></div><div class="btns">
 ${Object.keys(ITEMS).map(k=>btn('buy:'+k,ITEMS[k].n,{i:k,s:`${coinsT(ITEMS[k].c)}, máš ${S.items[k]}`,d:S.coins<ITEMS[k].c})).join('')}
 ${btn('buy:pow','Lepší drápy',{i:'mec',s:`${coinsT(cena(S,'pow'))}, útok +1,5`,d:S.coins<cena(S,'pow')})}${btn('buy:arm','Pevnější brnění',{i:'stit',s:`${coinsT(cena(S,'arm'))}, obrana +0,8`,d:S.coins<cena(S,'arm')})}${btn('home','Zpátky domů',{c:'go'})}</div>`}
function pFloors(){return`<h2>Kam se vydáte?</h2><div class="btns one">${FLOORS.map((f,i)=>btn('run:'+(i+1),`${i+1}. ${f.n}`,{i:i<S.floor?'dvere':'',d:i>=S.floor,s:i<S.floor?`na konci čeká ${f.boss[1]}`:'nejdřív poraz bosse o patro výš'})).join('')}</div>${btn('home','Zpátky')}`}
const RT={boj:['mec','příšera'],boss:['koruna','boss'],truhla:['truhla','truhla'],ohen:['ohen','ohniště'],start:['dvere','vchod']};
function pMap(){const R=S.run,rs=R.rooms,seen=i=>rs[i].done||rs[i].l.some(j=>rs[j].done),here=rs[R.at];
 const lines=rs.flatMap((q,a)=>q.l.filter(b=>b>a&&seen(a)&&seen(b)&&(q.done||rs[b].done)).map(b=>`<line x1="${q.x+.5}" y1="${q.y+.5}" x2="${rs[b].x+.5}" y2="${rs[b].y+.5}" stroke="#a98ba4" stroke-width="6" vector-effect="non-scaling-stroke"/>`)).join('');
 return`<h2>${FLOORS[R.floor-1].n}</h2>${msg?`<div class="fb">${esc(msg)}</div>`:'<p>Vyber sousední místnost se žlutým okrajem.</p>'}${muzeDolu(S)&&!S.vycerpan&&Math.max(S.food,S.clean,S.joy)<=20?'<p class="malus">Síly docházejí! Když sytost, čistota i radost klesnou na nulu, ztratíš úroveň.</p>':''}
 <div class="map"><svg viewBox="0 0 5 3" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${rs.map((q,i)=>{if(!seen(i))return'';const h=i===R.at,can=here.l.includes(i);return`<button type="button" data-a="go:${i}" class="${h?'here':can?'can':''} ${q.done?'done':''}" style="left:${(q.x+.5)*20}%;top:${(q.y+.5)*33.33}%"${can?'':' disabled'} aria-label="${RT[q.t][1]}${h?', tady jste':q.done?', hotovo':''}">${ico(h?'hvezda':RT[q.t][0])}</button>`}).join('')}</div>
 <p>Kořist: ${esc(lootT(R.loot))}</p><div class="btns">${btn('potion','Vypít lektvar',{i:'lektvar',s:`máš ${S.items.lektvar}`,d:!S.items.lektvar||S.hp>=maxHp(S)})}${btn('leave','Domů s kořistí',{i:'dvere'})}</div>`}
function pFight(){const f=S.run.fight,K=KINDS[S.kind];
 const foe=`<div class="foe"><div class="row"><h2>${esc(f.m.n)}</h2><strong>${f.m.boss?'boss, ':f.m.pw?`síla ${f.m.pw}, `:''}${f.hp}/${f.m.max}</strong></div><i><b style="width:${f.hp/f.m.max*100}%"></b></i></div>${f.wind?`<p class="wind">${esc(f.m.n)} se napřahuje k silnému útoku! Teď se vyplatí obrana.</p>`:''}${f.m.boss&&f.hp===f.m.max&&muzeDolu(S)?'<p class="malus">Pozor, prohra s bossem stojí jednu úroveň!</p>':''}${malus(S)?`<p class="malus">${malus(S)}</p>`:''}`;
 if(f.q)return foe+qBox(f.q,'ans');
 const l=f.last!=null&&f.fb?`<p>${f.last?`${esc(f.m.n)} ${f.big?'útočí vší silou':'útočí'}: −${f.last} zdraví.`:'Štít zásah zastavil.'}</p>`:'';
 if(f.fb&&f.fb.wait)return foe+fbBox(f.fb)+l+btn('understood','Rozumím',{c:'go'});
 return foe+fbBox(f.fb)+l+`<div class="btns">${btn('act:utok','Útok',{i:'mec',c:'go',s:'vyřeš úlohu'})}${btn('act:spec',K.sp,{i:'hvezda',c:f.charge>=3?'on':'',d:f.charge<3,s:f.charge<3?`nabije se za ${pl(3-f.charge,'tah','tahy','tahů')}`:K.sd})}${btn('act:obrana','Obrana',{i:'stit',c:f.wind?'on':'',s:'vyřeš úlohu a vykryj zásah'})}${btn('act:lektvar','Lektvar',{i:'lektvar',s:`máš ${S.items.lektvar}`,d:!S.items.lektvar||S.hp>=maxHp(S)})}</div>`}
function render(){
  bars();
  document.body.classList.toggle('hraje',!!(game&&!game.done));
  $('panel').innerHTML=!S?pCreate():S.notice?pNotice(S.notice):S.sleep!=null?pSleep():S.run?(S.run.fight?pFight():pMap()):game?pGame():S.care?pCare():view==='shop'?pShop():view==='floors'?pFloors():view==='games'?pGames():view==='sleep'?pSleepQ():pHome();
  $('panel').querySelectorAll('[data-pet]').forEach(c=>c.getContext('2d').drawImage(petArt(c.dataset.pet,'ok',+c.dataset.st||0),0,0));
  if(kb){const b=$('panel').querySelector('button:not(:disabled)');if(b)b.focus()}
}
function play(ev){
  if(!ev)return;let d=0;
  for(const e of ev){const g=d;d+=e.t==='hit'||e.t==='miss'?420:200;
    setTimeout(()=>{
      if(e.t==='hit'){flash=24;num(104,58,'−'+e.n,'#ffd84d');burst(104,75,e.spec?{drak:['#e8772e','#f7dc5a'],golem:['#9fb0b8','#fff'],vila:['#8fd0dc','#e87f9b']}[S.kind]:['#fff','#ffd84d'],e.spec?34:14);snd('ok');snd('hit',.1)}
      if(e.t==='miss'){num(104,58,'vedle','#fff');snd('no')}
      if(e.t==='good'){burst(28,95,['#8fd0dc','#fff'],16);snd('ok')}
      if(e.t==='bad')snd('no');
      if(e.t==='heal'){num(30,78,'+'+e.n,'#9be08a');burst(28,100,['#9be08a','#fff'],12)}
      if(e.t==='foe'){num(30,78,e.n?'−'+e.n:'blok',e.n?'#ff8a70':'#8fd0dc');if(e.n){shake=e.big?26:12;hurtT=24;snd('hurt')}}
      if(e.t==='win'){burst(104,80,['#f2b63d','#fff','#c93c22'],44);snd('win',.15)}
    },g)}
}
/* konec souboje po vypršení času */
function late(){if(S&&S.sleep==null&&S.played>=LIMIT&&!(S.run&&S.run.fight)){goSleep(S,Date.now());view='home'}}
const R=Math.random;
let vtip='';
/* hlášky k souboji: než dítě odpoví a potom podle toho, jak to dopadlo */
function vtipAct(){const f=S.run&&S.run.fight;if(!f)return;const K=S.kind;
  if(f.q)f.q.h=hlaska(f.act==='spec'?'uvod-spec-'+K:'uvod-'+f.act,K,f.m.n);else if(f.fb)f.fb.h=hlaska('lektvar',K,f.m.n)}
function vtipAns(a,m){const K=S.kind,f=S.run&&S.run.fight,n=S.notice;
  if(n)n.h=hlaska(n.k==='win'?['vyhra','vyhra-'+m.k]:'prohra',K,m.n);
  else if(f&&f.fb)f.fb.h=hlaska(f.fb.k==='no'?[a==='spec'?'chyba-spec-'+K:'chyba-'+a,...(a==='utok'?['chyba-'+m.k]:[])]:a==='obrana'?'kryti':a==='spec'?'trefa-spec-'+K:['trefa','trefa-'+m.k],K,m.n)}
function doAct(a){
  const[k,v]=a.split(':'),pet=(c)=>burst(84,85,c,18);
  if(k==='kind'){draft.kind=v;keep();return render()}
  if(k==='create'){const o=draft.carry||0;S=fresh((draft.name.trim()||KINDS[draft.kind].n).slice(0,14),draft.kind);S.played=o;draft={name:'',kind:'drak'};try{localStorage.removeItem(KEY+'-draft')}catch(e){}view='home';save();if(!canSave)toast('Prohlížeč nedovoluje ukládání, postup se neuloží.');return render()}
  if(!S)return;vtip='';
  if(k==='ok'){S.notice=null;msg='';view='home'}
  else if(k==='wake'){if(wake(S,Date.now())){snd('win');view='home'}}
  else if(k==='understood'){if(S.run&&S.run.fight&&S.run.fight.fb)S.run.fight.fb=null}
  else if(S.sleep!=null)return;
  else if(k==='feed'||k==='meat'){if(feed(S,k==='meat')){pet(['#e8932e','#f3e3bf']);snd('eat');vtip=hlaska(k==='meat'?'maso':'kase',S.kind)}}
  else if(k==='wash'){if(S.clean<100){S.care={co:'myti',q:nextQ(S,R)};S.care.q.h=hlaska('uvod-myti',S.kind)}}
  else if(k==='bandage'){if(bandage(S)){pet(['#fff','#9be08a']);snd('coin');vtip=hlaska('obvaz',S.kind)}}
  else if(k==='herb'){if(S.hp<maxHp(S)){S.care={q:nextQ(S,R)};S.care.q.h=hlaska('uvod-obklad',S.kind)}}
  else if(k==='care'){const q=S.care&&S.care.q;if(q){const ok=+v===q.ok;mark(S,q,ok,+v);
    if(S.care.co==='myti'){if(ok){wash(S);pet(['#8fd0dc','#fff']);snd('wash')}else{bored(S,8);snd('no')}S.care={co:'myti',fb:ok?{k:'ok',t:'Správně! '+S.name+' se leskne čistotou.'}:{...miss(q,+v),t:dot(miss(q,+v).t)+' Špína zůstává a radost klesla.'}}}
    else if(ok){const h=heal(S,maxHp(S)*.2);S.care={fb:{k:'ok',t:`Správně! Zdraví +${h}.`}};num(84,60,'+'+h,'#9be08a');pet(['#9be08a','#fff']);snd('ok')}else{S.care={fb:miss(q,+v)};snd('no')}
    S.care.fb.h=hlaska((S.care.co==='myti'?'myti-':'obklad-')+(ok?'ok':'chyba'),S.kind)}}
  else if(k==='games'){game=null;view=k}
  else if(k==='play'){if(!S.run&&hratelna(v)){game=MINIHRY[v].nova();gAcc=0;gLast=performance.now();cv.classList.add('fly');kb=false}}
  else if(k==='gend')endGame();
  else if(k==='home'){S.care=null;game=null;view='home'}
  else if(k==='shop'||k==='floors'||k==='sleep')view=k;
  else if(k==='sleepyes'){goSleep(S,Date.now());view='home';snd('sleep')}
  else if(k==='buy'){if(buy(S,v))snd('coin')}
  else if(k==='run'){if(!canGo(S)&&+v<=S.floor&&!S.run){S.run=makeRun(+v,R);msg='';view='home';snd('click')}}
  else if(k==='go'){const e=move(S,+v,R);msg='';if(S.run&&S.run.dolu){delete S.run.dolu;toast(`Úplné vyčerpání! Úroveň klesla na ${S.lvl}.`)}if(e){if(e.t==='truhla'){msg=`V truhle je ${coinsT(e.c)} a ${ITEMS[e.k].n.toLowerCase()}.`;burst(104,84,['#f2b63d','#fff'],26);snd('coin')}else if(e.t==='ohen'){msg=`Odpočinek u ohně: zdraví +${e.h}.`;snd('coin')}else snd('click')}}
  else if(k==='potion'){if(S.run&&!S.run.fight&&S.items.lektvar&&S.hp<maxHp(S)){S.items.lektvar--;const h=heal(S,maxHp(S)*.5);msg=`Lektvar vrací ${h} zdraví.`;num(30,78,'+'+h,'#9be08a');snd('coin')}}
  else if(k==='leave'){if(S.run&&!S.run.fight){toast('Kořist je doma: '+lootT(S.run.loot).replace('zatím nic','nic'));bank(S);view='home'}}
  else if(k==='act'){const e=act(S,v,R);if(e){if(S.notice)S.notice.h=hlaska('prohra',S.kind);else vtipAct()}play(e)}
  else if(k==='ans'){const f=S.run&&S.run.fight;if(f&&f.q){const a=f.act,m=f.m,e=answer(S,+v,R);vtipAns(a,m);play(e)}}
  late();save();render();
}
const keep=()=>{try{localStorage.setItem(KEY+'-draft',JSON.stringify(draft))}catch(e){}};
/* pravidla minihry pod otazníkem; otevřené okno hru zastaví */
function navod(){const h=MINIHRY[game.type];$('dlgIn').innerHTML=`<h2>${h.n}</h2><p>${h.navod}</p><button type="button" class="b go" id="dc">Hrát</button>`;$('dlg').showModal()}
$('panel').addEventListener('click',e=>{if(e.target.id==='otaznik'&&live())return navod();const b=e.target.closest('[data-a]');if(b&&!b.disabled){kb=e.detail===0;doAct(b.dataset.a)}});
$('ukaz').onclick=()=>{if(S){S.male=!S.male;save();bars()}};
$('panel').addEventListener('input',e=>{if(e.target.id==='name')draft.name=e.target.value;keep()});
const live=()=>game&&!game.done&&S&&S.sleep==null&&!$('dlg').open;
/* pošle ovládání rozehrané minihře */
const send=(k,e)=>{const f=game&&MINIHRY[game.type][k];if(f)f(game,e)};
const tap=e=>{if(live())send('stisk',e)};
/* klepnutí na konzoli v pokoji otevře nabídku her */
cv.addEventListener('click',e=>{if(!S||game||S.run||S.notice||S.sleep!=null||S.care||!S.konzole)return;const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,y=(e.clientY-b.top)/b.height*H;if(x<50&&y>60)doAct('games')});
cv.addEventListener('pointermove',e=>{if(live())send('pohyb',e)});
for(const x of['pointerup','pointercancel','blur'])addEventListener(x,e=>send('pusteni',e));
addEventListener('contextmenu',e=>{if(live()&&(e.target===cv||e.target.closest('#flap,.hold')))e.preventDefault()});
cv.addEventListener('pointerdown',tap);$('panel').addEventListener('pointerdown',tap);
addEventListener('keydown',e=>{if(live())send('klavesa',e)},true);
addEventListener('keyup',e=>{if(!live())return;if(e.key===' ')e.preventDefault();send('klavesaKonec',e)},true);
/* zkratky mimo minihry; e.code = místo na klávesnici, takže čísla fungují i na české */
const SMER={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
let tab=false;addEventListener('pointerdown',()=>tab=false,true);
/* najde tlačítko, které klávese v dané chvíli odpovídá */
function zkratka(c){
  const P=$('panel'),akce=(...a)=>a.map(k=>P.querySelector(`[data-a="${k}"]`)).find(b=>b),n=/^(Digit|Numpad)([1-9])$/.exec(c);
  if(n)return P.querySelectorAll('.btns .b')[n[2]-1];
  if(c==='Space')return P.querySelector('.b.go');
  if(c==='KeyQ')return akce('act:obrana','home');
  if(c==='KeyE')return akce('act:spec','potion');
  const m=SMER[c],r=S&&S.run;
  if(m&&r&&P.querySelector('.map')){const h=r.rooms[r.at],i=h.l.find(i=>r.rooms[i].x===h.x+m[0]&&r.rooms[i].y===h.y+m[1]);return i==null?null:akce('go:'+i)}
}
addEventListener('keydown',e=>{
  if(e.key==='Tab')tab=true;
  if($('dlg').open||live()||e.repeat||e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT/.test(e.target.tagName))return;
  if(e.code==='Space'&&tab&&e.target.tagName==='BUTTON')return; // kdo chodí tabulátorem, tomu mezerník mačká vybrané tlačítko
  if(game&&game.done&&performance.now()-game.done.t<900)return e.preventDefault(); // dobíhající bušení z minihry nesmí zavřít výsledek
  if(SMER[e.code]&&$('panel').querySelector('.map'))e.preventDefault();
  const b=zkratka(e.code);if(b&&!b.disabled&&b.dataset.a){e.preventDefault();kb=true;doAct(b.dataset.a)}});

/* ===== Nastavení ===== */
/* během povinného spánku začít znovu nejde, jinak by se dal obejít */
const spi=()=>S.sleep!=null&&napLeft(S,Date.now())>0;
/* hry na konzoli zůstanou překvapením, dokud je hráč neobjeví; jejich rekord je pak vidět i bez konzole */
const rekordy=()=>Object.entries(MINIHRY).filter(([k,h])=>S[h.rekord]>0||hratelna(k)).map(([,h])=>[h.n,S[h.rekord]]);
function cfg(){
  $('dlgIn').innerHTML=`<h2>Nastavení</h2>${S?`<label class="chk"><input type="checkbox" id="sz"${S.sound?' checked':''}>Zvuky</label>
  <h3>Rekordy v minihrách</h3><ul class="rekordy">${rekordy().map(([n,r])=>`<li><span>${n}</span><strong>${r}</strong></li>`).join('')}</ul>
  <p>Úlohy: správně ${S.stats[0]}, špatně ${S.stats[1]}.</p>
  <p>Klávesnice: 1 až 9 vybírá tlačítka a odpovědi, mezerník mačká červené tlačítko, W A S D nebo šipky chodí po mapě, Q je zpátky (v souboji obrana), E je schopnost (na mapě lektvar).</p>`:'<p>Zvuky půjdou nastavit, až si vybereš postavičku.</p>'}
  <button type="button" class="b go" id="dc">Zavřít</button>
  ${!S?'':wipe?`<p><strong>Opravdu začít znovu?</strong> ${esc(S.name)} i celý postup se smažou a nepůjdou vrátit.</p><div class="btns"><button type="button" class="b" id="dw">Ano, smazat vše</button><button type="button" class="b" id="dn">Ne, hrát dál</button></div>`
    :`<button type="button" class="b" id="dw"${spi()?' disabled':''}><span>Začít znovu<small>${spi()?'půjde to, až se postavička vyspí':'smaže celý postup a vybereš si novou postavičku'}</small></span></button>`}`;
}
$('cfg').onclick=()=>{wipe=false;cfg();$('dlg').showModal()};
$('dlg').addEventListener('change',e=>{const t=e.target;if(!S)return;if(t.id==='sz')S.sound=t.checked;save()});
$('dlg').addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===$('dlg')||b&&b.id==='dc')return $('dlg').close();
  if(b&&b.id==='dn'){wipe=false;return cfg()}
  if(b&&b.id==='dw'&&S&&!spi()){if(!wipe){wipe=true;cfg();$('dn').focus();return}draft={name:'',kind:'drak',carry:S.sleep!=null?0:S.played};view='home';game=null;cv.classList.remove('fly');S=null;keep();try{localStorage.removeItem(KEY)}catch(e){}$('dlg').close();render()}});

/* ===== Čas ===== */
let last=Date.now(),beat=0;
function second(){
  const now=Date.now(),dt=clamp(now-last,0,3000);last=now;
  if(!S||document.visibilityState!=='visible')return;
  const e=tick(S,dt,now);
  if(e==='w5')toast('Za 5 minut půjde '+S.name+' spát.');
  if(e==='w1')toast('Poslední minuta! Pak je čas na spánek.');
  if(e==='sleep'){if(game)$('dlg').close();endGame();game=null;view='home';toast('30 minut uteklo, je čas spát. Kořist je v bezpečí doma.');snd('sleep');save();return render()}
  if(S.sleep!=null&&!S.notice){const l=napLeft(S,now);if(!l&&$('nap'))render();else if($('nap'))$('nap').textContent=mmss(l)}
  bars();if(++beat%5===0||e)save();
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();else{last=Date.now();if(S)render()}});
addEventListener('pagehide',save);
addEventListener('storage',e=>{if(e.key===KEY){game=null;S=read();render()}});

S=read();late();render();draw();requestAnimationFrame(loop);setInterval(second,1000);
/* pro testy */
window.HRA={newKostky,kStep,kPosun,kOtoc,kShod,newBludiste,bStep,HLASKY,hlaska,zachyt,muzeDolu,dolu,vycerpani,petArt,stupen,PROMENY,MINIHRY,newPravek,pStep,skok,uder,PRAMON,PLOS,czQ,kindOf,poolOf,miss,weak,malus,BAL,newTennis,tStep,newGame,flap,gStep,reward,get game(){return game},KINDS,ITEMS,MON,FLOORS,BANK,LIMIT,NAP,forms,mathId,mixG,mathQ,nextQ,build,mark,fresh,maxHp,canGo,feed,wash,bandage,buy,heal,tick,goSleep,wake,napLeft,makeRun,dist,move,act,answer,bank,validate,need,cond,save,second,get S(){return S},set S(x){S=x;render()},doAct,render};
