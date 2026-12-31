'use strict';
/* ===== Minihra Pravěk: přežij co nejdéle =====
   Prémiová hra na konzoli. Konzole leží v pokladu bosse, od 2. patra ji občas mají i běžné příšery, vystačí na jednu hru a pak zmizí.
   Svět je dvakrát širší než obrazovka, y je vždy výška nohou. */
const SVET=384, ZEM=114, SILA=5;
const PLOS=[[26,86,52],[98,61,48],[164,86,56],[238,61,48],[306,86,52]]; // x, y, šířka
/* hp = kolik ran vydrží, v = rychlost, b = body, od = od které vteřiny chodí */
const PRAMON={sliz:{hp:1,v:.32,b:5,od:0},krysa:{hp:1,v:.62,b:5,od:0},netopyr:{hp:1,v:.55,b:8,od:12},pavouk:{hp:2,v:.5,b:10,od:28},kostra:{hp:2,v:.6,b:12,od:45},skret:{hp:3,v:.5,b:15,od:70}};
const newPravek=()=>({type:'pravek',phase:'ready',score:0,n:0,x:SVET/2,y:ZEM,vx:0,vy:0,dir:1,land:0,chci:0,uder:0,cekej:0,rana:0,zivot:SILA,spawn:80,nahore:0,mon:[],jidlo:[],ruce:{},kl:{},ev:[]});
const drzi=(g,a)=>!!g.kl[a]||Object.values(g.ruce).includes(a);
const skok=g=>{g.chci=7}, uder=g=>{if(!g.uder&&!g.cekej){g.uder=16;g.cekej=22;g.ev.push(['svih'])}};
/* pád s dopadem na zem nebo shora na plošinku */
function padej(o,g=.23){
  const y=o.y;o.vy=Math.min(4,o.vy+g);o.y+=o.vy;o.stoji=false;
  if(o.vy>=0){const p=PLOS.find(([x,py,w])=>o.x>x-3&&o.x<x+w+3&&y<=py+.01&&o.y>=py);
    if(p||o.y>=ZEM){o.y=p?p[1]:ZEM;o.vy=0;o.stoji=true}}
}
function prisera(g,r,jen){
  const s=g.n/60,k=jen||pick(Object.keys(PRAMON).filter(k=>PRAMON[k].od<=s),r),M=PRAMON[k];
  let st=r()<.5?-1:1;if(g.x+st*120<-12||g.x+st*120>SVET+12)st=-st;
  g.mon.push({k,x:g.x+st*(115+r()*25),y:k==='netopyr'?40+r()*45:ZEM,vy:0,dir:-st,hp:M.hp,v:M.v*(.85+r()*.3)*(1+Math.min(.7,s/150)),t:r()*99,odraz:0,zasah:0});
}
/* vrací '' | 'bod' (něco se stalo, viz g.ev) | 'konec' */
function pStep(g,r){
  if(g.phase!=='run')return'';
  g.n++;const s=g.n/60;
  const sm=(drzi(g,'vpravo')?1:0)-(drzi(g,'vlevo')?1:0);
  if(sm&&!g.uder)g.dir=sm;
  g.vx+=clamp(sm*1.3-g.vx,-.16,.16);g.x=clamp(g.x+g.vx,8,SVET-8);
  g.land=g.stoji?6:Math.max(0,g.land-1);
  if(g.chci>0){g.chci--;if(g.land){g.vy=-4.2;g.land=0;g.chci=0;g.stoji=false;g.ev.push(['skok'])}}
  padej(g);
  if(g.uder)g.uder--;else if(g.cekej)g.cekej--;
  if(g.rana)g.rana--;
  /* kdo dlouho stojí na plošince, na toho přiletí netopýři */
  g.nahore=g.y<ZEM-20?g.nahore+1:Math.max(0,g.nahore-3);
  if(--g.spawn<=0){const vys=g.nahore>300;if(g.mon.length<(vys?10:Math.min(8,2+Math.floor(s/16))))prisera(g,r,vys&&r()<.7?'netopyr':'');g.spawn=Math.max(42,150-s)*(.7+r()*.6)}
  for(const m of g.mon){m.t++;
    if(m.zasah)m.zasah--;
    if(m.k==='netopyr'){if(Math.abs(g.x-m.x)>30)m.dir=Math.sign(g.x-m.x);m.x+=m.dir*m.v+m.odraz;m.y+=clamp(g.y-6-m.y,-.28,.28)+Math.sin(m.t/11)*.6}
    else{if(Math.abs(g.x-m.x)>26&&m.t%20<1)m.dir=Math.sign(g.x-m.x);
      if(m.stoji&&Math.abs(g.x-m.x)<80&&r()<(m.k==='pavouk'?.02:g.y<m.y-12?.014:0)){m.vy=-4.2;m.stoji=false}
      m.x+=m.dir*m.v+m.odraz;padej(m)}
    m.odraz*=.86;m.x=clamp(m.x,-30,SVET+30);
    /* úder palcátem platí jen uprostřed švihu a každého zasáhne jednou */
    const dx=(m.x-g.x)*g.dir;
    if(g.uder>4&&g.uder<13&&!m.zasah&&dx>-6&&dx<30&&m.y>g.y-34&&m.y<g.y+16){m.hp--;m.zasah=14;m.odraz=g.dir*2.6;
      if(m.hp<=0){g.score+=PRAMON[m.k].b;g.ev.push(['skolen',m.x,m.y,PRAMON[m.k].b]);if(r()<(g.zivot<SILA?.32:.1))g.jidlo.push({x:clamp(m.x,8,SVET-8),y:m.y,vy:-1.5,t:480})}
      else g.ev.push(['zasah',m.x,m.y])}
    else if(m.hp>0&&!m.zasah&&!g.rana&&Math.abs(m.x-g.x)<14&&Math.abs(m.y-g.y)<20){g.zivot--;g.rana=100;g.vx=Math.sign(g.x-m.x||1)*2.4;g.vy=-1.8;g.ev.push(['au'])}
  }
  g.mon=g.mon.filter(m=>m.hp>0);
  for(const j of g.jidlo){j.t--;padej(j);if(Math.abs(j.x-g.x)<13&&Math.abs(j.y-g.y)<20){j.t=0;g.score+=3;g.zivot=Math.min(SILA,g.zivot+1);g.ev.push(['mnam',j.x,j.y])}}
  g.jidlo=g.jidlo.filter(j=>j.t>0);
  if(g.n%60===0){g.score++;g.ev.push(['cas'])}
  if(g.zivot<=0){g.phase='over';return'konec'}
  return g.ev.length?'bod':'';
}
const kamera=g=>Math.round(clamp(g.x-W/2,0,SVET-W));
const miniFoe=k=>cache['n'+k]||(cache['n'+k]=(()=>{const a=new Art(k==='skret'?.68:.56);MON[k].kresli(a);return a.done()})());
const masoArt=()=>cache.maso||(cache.maso=(()=>{const c=document.createElement('canvas');c.width=c.height=10;const q=c.getContext('2d');ICO.maso.split('|').forEach((l,y)=>[...l].forEach((ch,x)=>{if(PAL[ch]){q.fillStyle=PAL[ch];q.fillRect(x,y,1,1)}}));return c})());
function drawPravek(){
  const g=game,K=kamera(g),T=g.n;
  const obr=(a,x,y,zrc)=>{const X=Math.round(x-K-a.width/2),Y=Math.round(y-a.height+1);if(!zrc)return G.drawImage(a,X,Y);G.save();G.translate(X+a.width,Y);G.scale(-1,1);G.drawImage(a,0,0);G.restore()};
  rc(0,0,W,H,'#f0b46a');rc(0,0,W,34,'#e8935a');rc(0,34,W,8,'#eca262');rc(128,16,22,22,'#fbe6a2');rc(132,13,14,28,'#fbe6a2');rc(125,20,28,14,'#fbe6a2');
  /* sopka a kopce se posouvají pomaleji než popředí */
  {const X=70-K*.25;for(let j=0;j<12;j++)rc(X-10-j*4,40+j*6,20+j*8,6,'#a8564a');rc(X-10,40,20,3,'#e8572e');rc(X-3,43,4,14,'#e8572e');rc(X+3,43,2,7,'#e8572e');for(let i=0;i<3;i++)rc(X-5+i*4,32-i*7-(T>>4)%3,9+i*3,5,'#8f6a6a')}
  for(let i=0;i<9;i++){const X=i*52-K*.5-20;for(let j=0;j<6;j++)rc(X+j*4,ZEM-8-j*5-(i%3)*7,56-j*8,8+(i%3)*7,'#8a8a4a')}
  for(let i=0;i<8;i++){const X=i*54+14-K;if(X<-20||X>W+20)continue;rc(X,ZEM-26,4,26,'#6e4527');rc(X-9,ZEM-30,22,4,'#4d7a3c');rc(X-13,ZEM-27,7,4,'#4d7a3c');rc(X+10,ZEM-27,7,4,'#4d7a3c');rc(X-4,ZEM-34,12,4,'#6ea34d')}
  rc(0,ZEM,W,H-ZEM,'#8a5a34');rc(0,ZEM,W,3,'#6ea34d');for(let i=0;i<26;i++){const X=i*16-K;rc(X+(i%3)*4,ZEM+6+(i%2)*4,5,2,'#6e4527')}
  for(const[x,y,w]of PLOS){const X=x-K;rc(X-1,y-1,w+2,10,'#1c101f');rc(X,y,w,8,'#9a8f86');rc(X,y,w,2,'#cbbfae');rc(X,y+6,w,2,'#6d625c');for(let i=9;i<w;i+=13)rc(X+i,y+2,1,5,'#6d625c')}
  for(const j of g.jidlo)if(j.t>90||j.t%10<6)G.drawImage(masoArt(),Math.round(j.x-K-5),Math.round(j.y-10-(T>>4)%2));
  for(const m of g.mon){if(m.zasah%6>2)G.globalAlpha=.45;obr(miniFoe(m.k),m.x,m.y+(m.k==='netopyr'||still.matches?0:-(Math.floor(m.t/8)%2)),m.dir>0);G.globalAlpha=1}
  /* postavička a palcát: ruka je střed, násada míří podle úhlu */
  if(!(g.rana%10>5&&g.phase==='run')){const u=g.uder?(16-g.uder)/16:-1,uhel=u<0?-1.9:-2.3+Math.min(1,u*1.6)*3,hx=g.x-K+g.dir*9,hy=g.y-11,krok=g.stoji&&Math.abs(g.vx)>.3?Math.floor(T/6)%2:0;
    const pal=()=>{for(let i=0;i<7;i++)rc(hx+Math.cos(uhel)*i*2*g.dir-1,hy+Math.sin(uhel)*i*2-1,3,3,i%2?'#8a5a34':'#6e4527');
      const X=hx+Math.cos(uhel)*16*g.dir,Y=hy+Math.sin(uhel)*16;rc(X-5,Y-4,10,8,'#1c101f');rc(X-4,Y-5,8,10,'#1c101f');rc(X-4,Y-4,8,8,'#9fb0b8');rc(X-3,Y-3,3,3,'#fff');for(const[a,b]of[[-6,-1],[5,-1],[-1,-6],[-1,5]])rc(X+a,Y+b,2,2,'#e9dfc6')};
    if(u<0)pal();obr(mini(S.kind),g.x,g.y-krok,g.dir<0);if(u>=0)pal()}
  for(let i=0;i<SILA;i++){rc(5+i*11,5,10,6,'#1c101f');rc(6+i*11,6,8,4,i<g.zivot?(g.zivot<2?'#e0523a':'#8cc063'):'#5e3f5b')}
  if(g.phase==='ready'){G.font='bold 13px "Trebuchet MS",sans-serif';G.textAlign='center';G.fillStyle='#2a1a2c';G.fillText('Klepni a braň se!',W/2,28);G.textAlign='left'}
}
/* první dotek nebo klávesa hru spustí a teprve tím spotřebuje konzoli */
const zacni=g=>{if(g.phase==='ready'){g.phase='run';S.konzole=false;save()}};
const PKL={ArrowLeft:'vlevo',a:'vlevo',A:'vlevo',ArrowRight:'vpravo',d:'vpravo',D:'vpravo',ArrowUp:'skok',w:'skok',W:'skok',' ':'uder',x:'uder',X:'uder',e:'uder',E:'uder'};
const povel=(g,a)=>{zacni(g);if(a==='skok')skok(g);if(a==='uder')uder(g)};
MINIHRY.pravek={n:'Pravěk',popis:'braň se palcátem a přežij co nejdéle',ikona:'konzole',rekord:'best3',body:'Body',vyhra:'Nový rekord!',prohra:'Konec hry',cil:null,
  objevena:s=>s.konzole,pak:'Konzole dohrála a zmizela. Další hlídá boss a v hlubších patrech ji občas mají i jiné příšery.',
  nova:newPravek,krok:pStep,kresli:drawPravek,
  efekt(g){const K=kamera(g);for(const[e,x,y,b]of g.ev){
    if(e==='skolen'){snd('hit');burst(x-K,y-12,['#fff','#ffd84d','#e8772e'],14);num(x-K,y-18,'+'+b,'#ffd84d')}
    if(e==='zasah'){snd('hit');burst(x-K,y-12,'#fff',6)}
    if(e==='au'){snd('hurt');shake=10}
    if(e==='mnam'){snd('coin');num(x-K,y-12,'mňam','#9be08a')}}
    g.ev=[]},
  panel:()=>`<p>Přežij co nejdéle a palcátem srážej příšery. Maso vrací sílu. Na počítači šipky a mezerník.</p><div class="btns hold pad">${[['vlevo','◀\uFE0E','Doleva'],['vpravo','▶\uFE0E','Doprava'],['skok','Skok','Skok'],['uder','Úder','Úder']].map(([a,t,l])=>`<button type="button" class="b go" data-povel="${a}" aria-label="${l}" tabindex="-1">${t}</button>`).join('')}</div>`,
  stisk(g,e){const b=e.target.closest('[data-povel]');if(e.target!==cv&&!b)return;e.preventDefault();
    if(b){g.ruce[e.pointerId]=b.dataset.povel;povel(g,b.dataset.povel)}else povel(g,g.phase==='ready'?'':'uder')},
  klavesa(g,e){const a=PKL[e.key];if(!a||e.ctrlKey||e.altKey||e.metaKey)return;e.preventDefault();g.kl[a]=true;if(!e.repeat)povel(g,a)},
  klavesaKonec(g,e){if(PKL[e.key])g.kl[PKL[e.key]]=false},
  pusteni(g,e){if(e.type==='blur'){g.ruce={};g.kl={}}else delete g.ruce[e.pointerId]}};
