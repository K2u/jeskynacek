const out=[];let pass=0;const T=(n,c)=>{if(!c)out.push('FAIL '+n);else pass++};
window.onerror=(m,s,l)=>{out.push('ERR '+m+' '+l)};
try{const H=HRA,R=Math.random;
const run=(bot,max=60*600)=>{const g=H.newPravek();g.phase='run';while(g.phase==='run'&&g.n<max){bot(g);g.ev=[];H.pStep(g,R);
  if(!(g.x>=8&&g.x<=376&&g.y<=114&&g.y>-20&&g.zivot<=5&&g.mon.length<=10&&g.mon.every(m=>isFinite(m.x+m.y)&&m.y<150)))T('meze',false)}return g};
const near=g=>g.mon.slice().sort((a,b)=>Math.abs(a.x-g.x)+Math.abs(a.y-g.y)-Math.abs(b.x-g.x)-Math.abs(b.y-g.y))[0];
/* hráč, který reaguje se zpožděním z a mine se úderem s pravděpodobností p */
const hrac=(z,p)=>g=>{if(g.n%z)return;g.kl={};const m=near(g);if(!m)return;const dx=m.x-g.x,ax=Math.abs(dx),dy=m.y-g.y;
  if(ax<34&&Math.abs(dy)<26){if(Math.sign(dx)!==g.dir&&!g.uder)g.kl[dx>0?'vpravo':'vlevo']=true;else if(R()>p)H.uder(g);if(ax<16&&R()<.3)H.skok(g)}
  else if(g.jidlo[0]&&g.zivot<5)g.kl[g.jidlo[0].x>g.x?'vpravo':'vlevo']=true};
const bots={'nic':()=>{},'jen mlátí':g=>{if(R()<.05)H.uder(g)},'dítě':hrac(24,.5),'průměrně':hrac(14,.3),'šikovně':hrac(7,.1)};
for(const b in bots){let t=0,s=0,mx=0;const N=60;for(let i=0;i<N;i++){const g=run(bots[b]);t+=g.n/60;s+=g.score;mx=Math.max(mx,g.n/60);T('konec '+b,g.phase==='over')}out.push(`pravěk ${b}: přežije ${(t/N).toFixed(0)} s (nejvíc ${mx.toFixed(0)}), bodů ${(s/N).toFixed(0)}`)}
/* na každou plošinku jde vyskočit: z ní nebo ze země je nejvýš o výšku skoku */
{const g=H.newPravek();g.phase='run';g.spawn=1e9;H.pStep(g,R);H.skok(g);let min=999;for(let i=0;i<60;i++){H.pStep(g,R);min=Math.min(min,g.y)}const vys=114-min;out.push('skok do výšky '+vys.toFixed(0));H.PLOS.forEach(([x,y])=>T('plošinka '+x,[114,...H.PLOS.map(p=>p[1])].some(q=>q>y&&q-y<vys-2)))}
/* stát se dá i na plošince, příšery tam vyskočí */
{let t=0;for(let i=0;i<30;i++){const g=H.newPravek();g.phase='run';g.x=122;g.y=61;while(g.phase==='run'&&g.n<60*300)H.pStep(g,R);t+=g.n/60;T('na plošince se nedá schovat',g.phase==='over')}out.push('schovaný na plošince přežije '+(t/30).toFixed(0)+' s')}
/* jak často má konzoli běžná příšera a boss */
{const sance=(fl,t,ma)=>{let n=0;const N=t==='boss'?60:3000;for(let i=0;i<N;i++){const s=H.fresh('a','drak');s.konzole=ma;s.run=H.makeRun(fl,R);const k=s.run.rooms.findIndex(q=>q.t===t);s.run.at=s.run.rooms[k].l[0];H.move(s,k,R);s.run.fight.hp=1;H.act(s,'utok',R);H.answer(s,s.run.fight.q.ok,R);if(s.notice.konzole==='nova'&&s.konzole)n++}return n/N};
const a=sance(1,'boj',false),b=sance(2,'boj',false),c=sance(1,'boss',false),d=sance(3,'boj',true);out.push(`konzole: 1. patro ${a*100} %, 2. patro ${(b*100).toFixed(1)} %, boss ${c*100} %`);T('konzole šance',a===0&&b>.03&&b<.07&&c===1&&d===0)}
const s=H.fresh('a','drak');T('na začátku bez konzole',!s.konzole);const o=JSON.parse(JSON.stringify(s));delete o.konzole;delete o.best3;const v=H.validate(o);T('starý postup',v.konzole===false&&v.best3===0);
for(const[b,k]of[[0,false],[2,true]]){const v=H.validate({...JSON.parse(JSON.stringify(s)),konzole:true,baterie:b});T('uložená hra s bateriemi '+b,v.konzole===k&&!('baterie' in v))}
}catch(e){out.push('EXC '+e.stack)}
document.body.innerHTML='<pre>PASS '+pass+'\n'+[...new Set(out)].slice(0,40).join('\n').replace(/</g,'&lt;')+'</pre>';
