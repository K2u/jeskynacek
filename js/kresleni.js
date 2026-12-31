'use strict';
/* ===== Pixel art ===== */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const tone=(h,f)=>'#'+hex(h).map((c,i)=>clamp(Math.round(f<1?c*f+(i===2?14:4)*(1-f):c+(255-c)*(f-1)),0,255).toString(16).padStart(2,'0')).join('');
const B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
class Art{
  constructor(k=1,w=48){this.k=k;this.w=Math.round(w*k);this.p=new Array(this.w*this.w).fill(null)}
  set(x,y,c){x=Math.floor(x);y=Math.floor(y);if(x>=0&&y>=0&&x<this.w&&y<this.w)this.p[y*this.w+x]=c}
  blob(cx,cy,rx,ry,c,soft){const k=this.k;cx*=k;cy*=k;rx*=k;ry*=k;const R=soft?[tone(c,.86),tone(c,.93),c,tone(c,1.15)]:[tone(c,.6),tone(c,.8),c,tone(c,1.3)];
    for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const u=(x+.5-cx)/rx,v=(y+.5-cy)/ry;if(u*u+v*v>1)continue;
      const l=1.75-(u*.7+v*1.05)+((x+y)%2?.12:-.12);this.set(x,y,R[clamp(Math.floor(l),0,3)])}return this}
  poly(c,...q){const k=this.k,P=[];for(let i=0;i<q.length;i+=2)P.push([q[i]*k,q[i+1]*k]);
    for(let y=0;y<this.w;y++)for(let x=0;x<this.w;x++){let on=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[d,e]=P[j];if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)on=!on}if(on)this.set(x,y,c)}return this}
  box(x,y,w,h,c){const k=this.k,X=Math.round(x*k),Y=Math.round(y*k),W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k));for(let j=0;j<H;j++)for(let i=0;i<W;i++)this.set(X+i,Y+j,c);return this}
  rock(x,y,w,h,c){this.box(x,y,w,h,c).box(x,y,w,2,tone(c,1.3)).box(x,y+h-2,w,2,tone(c,.62)).box(x+w-2,y+2,2,h-3,tone(c,.75));return this}
  done(){const w=this.w,o=this.p.slice(),ink='#1c101f';for(let y=0;y<w;y++)for(let x=0;x<w;x++)if(!this.p[y*w+x]&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>x+a>=0&&x+a<w&&y+b>=0&&y+b<w&&this.p[(y+b)*w+x+a]))o[y*w+x]=ink;
    const c=document.createElement('canvas');c.width=c.height=w;const g=c.getContext('2d');o.forEach((q,i)=>{if(q){g.fillStyle=q;g.fillRect(i%w,Math.floor(i/w),1,1)}});return c}
}
function face(a,x,y,dx,m,eye='#1c101f'){
  for(const s of[-1,1]){const X=x+s*dx-(s<0?3:0);
    if(m==='sleep'||m==='blink')a.box(X,y+2,3,1,eye);
    else if(m==='hurt'){a.box(X,y,1,1,eye).box(X+1,y+1,1,1,eye).box(X+2,y,1,1,eye).box(X,y+2,1,1,eye).box(X+2,y+2,1,1,eye)}
    else a.box(X,y,3,4,eye).box(X+(s<0?0:0),y,1,2,'#ffffff')}
  if(m==='sad'||m==='hurt')a.box(x-2,y+6,4,1,eye).box(x-3,y+7,1,1,eye).box(x+2,y+7,1,1,eye);
  else if(m==='sleep')a.box(x-1,y+6,2,1,eye);
  else a.box(x-3,y+5,1,1,eye).box(x+2,y+5,1,1,eye).box(x-2,y+6,4,1,eye);
}
const PET={
 drak(a,m){a.poly('#a83a2a',15,30,2,16,4,31,10,30,12,36).poly('#a83a2a',33,30,46,16,44,31,38,30,36,36);
  a.blob(37,40,8,3,'#e0693a').poly('#f6c859',42,40,47,34,47,42);
  a.blob(24,33,11,11,'#e0693a').blob(24,35,7,8,'#f8d58a').box(18,34,12,1,'#d9a759').box(18,38,12,1,'#d9a759');
  a.blob(17,43,5,3,'#e0693a').blob(31,43,5,3,'#e0693a').poly('#f8e2b0',13,10,11,1,19,7).poly('#f8e2b0',35,10,37,1,29,7);
  a.blob(24,17,14,11,'#e0693a').blob(24,22,8,5,'#f39a5c').box(21,20,1,1,'#7c2413').box(26,20,1,1,'#7c2413').poly('#f6c859',21,8,24,2,27,8);
  a.blob(13,31,3,5,'#e0693a').blob(35,31,3,5,'#e0693a');face(a,24,14,7,m)},
 golem(a,m){a.rock(14,37,8,8,'#7d8a92').rock(26,37,8,8,'#7d8a92').rock(4,22,8,15,'#8d9aa1').rock(36,22,8,15,'#8d9aa1').rock(11,20,26,19,'#8d9aa1');
  a.rock(12,5,24,17,'#a3afb4').box(12,4,13,3,'#6e9a4e').box(14,7,2,2,'#6e9a4e').box(20,7,2,3,'#6e9a4e').box(30,4,3,2,'#6e9a4e').box(31,1,2,3,'#6e9a4e').blob(33,1.5,2,1.5,'#e87f9b');
  a.blob(24,30,5,5,'#f2b63d').box(16,24,1,5,'#5b666d').box(17,28,2,1,'#5b666d').box(32,31,1,5,'#5b666d');face(a,24,12,6,m)},
 vila(a,m){a.blob(9,22,8,9,'#a8dfe0').blob(39,22,8,9,'#a8dfe0').blob(11,34,6,6,'#7fc3cc').blob(37,34,6,6,'#7fc3cc');
  a.box(20,38,3,7,'#f3c6a4').box(26,38,3,7,'#f3c6a4').blob(21,45,3,1.6,'#4d7a3c').blob(28,45,3,1.6,'#4d7a3c');
  a.poly('#6ea34d',19,24,29,24,36,39,31,37,28,41,24,38,20,41,17,37,12,39).poly('#4d7a3c',26,24,29,24,36,39,31,37).box(19,29,10,2,'#f2b63d');
  a.box(14,26,4,8,'#f3c6a4').box(30,26,4,8,'#f3c6a4').blob(24,14,13,12,'#c0477a').blob(24,17,10,8.5,'#f3c6a4',1).poly('#c0477a',13,14,15,5,33,5,35,14,28,9,22,12).box(15,20,2,1,'#e98f86').box(31,20,2,1,'#e98f86').blob(14,6,3,3,'#f2b63d').blob(19,3.5,3,2.5,'#e8e2f4');face(a,24,15,5,m)}};
const cache={};
const petArt=(k,m)=>cache[k+m]||(cache[k+m]=(()=>{const a=new Art();PET[k](a,m);return a.done()})());
const foeArt=(k,boss)=>cache['f'+k+boss]||(cache['f'+k+boss]=(()=>{const a=new Art(boss?1.7:1.35);MON[k].kresli(a);if(boss&&MON[k].koruna!=null){const y=MON[k].koruna;a.poly('#f2b63d',16,y+7,15,y,20,y+4,24,y,28,y+4,33,y,32,y+7).box(23,y+4,2,2,'#c93c22')}return a.done()})());
/* ikony 10×10 */
const PAL={r:'#c93c22',w:'#fff6df',k:'#2a1a2c',g:'#f2b63d',b:'#3f8fb8',n:'#8a5a34',s:'#9fb0b8',o:'#e8772e',t:'#24706b',p:'#c0477a'};
const ICO={
 srdce:'..........|.rr...rr..|rwrr.rrrr.|rwrrrrrrr.|rrrrrrrrr.|.rrrrrrr..|..rrrrr...|...rrr....|....r.....|..........',
 jidlo:'..........|...nnnn...|..noooon..|.noooooon.|.nooooonn.|..nooonn..|...nnnw...|......ww..|.......www|........w.',
 kapka:'....b.....|....b.....|...bbb....|..bbbbb...|..bwbbb...|.bwbbbbb..|.bbbbbbb..|.bbbbbbb..|..bbbbb...|..........',
 blesk:'.....gg...|....gg....|...gg.....|..ggggg...|....gg....|...gg.....|..gg......|..g.......|..........|..........',
 mince:'..........|...gggg...|..gwwggg..|.gwgnnggg.|.gwgnnggg.|.gggnnggg.|.gggnnggg.|..gggggg..|...gggg...|..........',
 mec:'........ss|.......sws|......sws.|.....sws..|.n..sws...|.nnsws....|..nns.....|.n.nn.....|n...nn....|..........',
 truhla:'..........|.nnnnnnnn.|nnnnnnnnnn|nggggggggn|nnnnggnnnn|kkkkggkkkk|nnnnggnnnn|nnnnnnnnnn|nggggggggn|..........',
 ohen:'....r.....|...rr.....|...rro.r..|..rroorr..|..rooogr..|.rroggor..|..roggor..|...roor...|.nnnnnnnn.|..n....n..',
 koruna:'..........|g...gg...g|gg..gg..gg|ggg.gg.ggg|gggggggggg|grgggggrgg|gggggggggg|nnnnnnnnnn|..........|..........',
 dvere:'..nnnnnn..|.nooooonn.|.nonononn.|.nonononn.|.nonononn.|.nononggn.|.nonononn.|.nonononn.|.nonononn.|..........',
 obvaz:'..........|..ssssss..|.sssrrsss.|.sssrrsss.|.srrrrrrs.|.srrrrrrs.|.sssrrsss.|.sssrrsss.|..ssssss..|..........',
 lektvar:'...nnn....|...sss....|...s.s....|...s.s....|..spppss..|.sppwpps..|.sppppps..|.sppppps..|..sssss...|..........',
 maso:'..........|...rrrr...|..roorrr..|.roorrrrr.|.rorrrrrr.|.rrrrrrr..|..rrrrs...|......ss..|.......sss|........s.',
 radost:'..........|..gggggg..|.gggggggg.|.ggkggkgg.|.ggkggkgg.|.gggggggg.|.gkggggkg.|.ggkkkkgg.|..gggggg..|..........',
 mesic:'...ttt....|..tt......|.tt.......|.tt.......|.tt.......|.ttt....t.|..tttttt..|...tttt...|..........|..........',
 konzole:'..........|....k.....|....k.....|.pppppppp.|pwppppprpp|wwwppprppp|pwppppprpp|pppppppppp|ppp....ppp|.p......p.',
 stit:'.ssssssss.|.sttttwts.|.stttwwts.|.sttwwtts.|.stwwttts.|.sttttts..|..stttts..|...stts...|....ss....|..........',
 hvezda:'....g.....|....g.....|...ggg....|ggggggggg.|.ggggggg..|..ggggg...|..ggggg...|.ggg.ggg..|.g.....g..|..........'};
const icoUrl={};
for(const k in ICO){const c=document.createElement('canvas');c.width=c.height=10;const g=c.getContext('2d');ICO[k].split('|').forEach((l,y)=>[...l].forEach((ch,x)=>{if(PAL[ch]){g.fillStyle=PAL[ch];g.fillRect(x,y,1,1)}}));icoUrl[k]=c.toDataURL()}
const ico=k=>`<img class="ico" src="${icoUrl[k]}" alt="">`;

/* ===== Scéna ===== */
const W=192,H=128,cv=document.getElementById('cv'),VG=cv.getContext('2d'),low=document.createElement('canvas');low.width=W;low.height=H;const G=low.getContext('2d');VG.imageSmoothingEnabled=false;
const still=matchMedia('(prefers-reduced-motion:reduce)');
function corridor(fl){
  if(cache['c'+fl])return cache['c'+fl];
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),base=FLOORS[fl-1].hue;
  const R=[.12,.25,.4,.58,.78,1,1.18].map(f=>hex(tone(base,f))),im=g.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=(x+.5-96)/62,v=(y+.5-54)/62,tw=1/Math.abs(u),tf=.82/Math.abs(v),D=3.4,t=Math.min(tw,tf,D);
    let a,b,k=0;
    if(t===D){a=u*D*2;b=v*D*2.4}else if(t===tw){a=t*2.2;b=v*t*2.4}else{a=u*t*1.6;b=t*1.6;k=v>0?-.5:-1.4}
    const row=Math.floor(b),aa=a+(row&1?.5:0),fa=aa-Math.floor(aa),fb=b-row,joint=fa<.07||fb<.1;
    const n=Math.abs(Math.sin(Math.floor(aa)*12.9+row*78.2)*43758)%1;
    const tl=Math.hypot(Math.abs(x-96)-62,(y-40)*1.1);
    let l=5.4-t*1.05+k+(n-.5)*1.1+Math.max(0,2-tl/16)-(joint?1.8:0);
    if(t===D){const dx=Math.abs(u*D),dy=v*D;if(dx<.42&&dy>-.38)l=dx>.34||dy<-.3?4.2:.2}
    l=clamp(Math.floor(l+(B4[(y&3)*4+(x&3)]+.5)/16-.5),0,6);
    const q=R[l],i=(y*W+x)*4;im.data[i]=q[0];im.data[i+1]=q[1];im.data[i+2]=q[2];im.data[i+3]=255}
  g.putImageData(im,0,0);return cache['c'+fl]=c;
}
const rc=(x,y,w,h,c)=>{G.fillStyle=c;G.fillRect(Math.round(x),Math.round(y),w,h)};
// nápis nad postelí: vlastní bodové písmo, aby byl ostrý na každém zařízení
const GLYPH={T:['#####','..#..','..#..','..#..','..#..','..#..','..#..'],a:['....','....','.##.','...#','.###','#..#','.###'],n:['....','....','###.','#..#','#..#','#..#','#..#'],k:['#...','#...','#..#','#.#.','##..','#.#.','#..#'],b:['#...','#...','###.','#..#','#..#','#..#','###.'],'♥':['.......','.##.##.','#######','#######','.#####.','..###..','...#...']};
function sign(x,y,night){
  rc(x,y,62,15,'#4a2e1a');rc(x+1,y+1,60,13,night?'#b5a88c':'#f3e3bf');
  let cx=x+4;for(const ch of 'Tankabank♥'){const g=GLYPH[ch];if(ch==='♥')cx+=2;
    g.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==='#')rc(cx+i,y+4+j,1,1,ch==='♥'?(night?'#8f2f3a':'#c93c22'):'#4a2e1a')}));cx+=g[0].length+1}
}
/* herní konzole v pokoji: televize, krabička a ovladač */
function konzole(night){
  rc(6,96,40,4,'#4a2e1a');rc(9,100,4,14,'#4a2e1a');rc(39,100,4,14,'#4a2e1a');
  rc(10,68,32,28,'#1c101f');rc(11,69,30,26,'#6d625c');rc(13,71,22,20,'#1c101f');
  if(night)rc(14,72,20,18,'#241a38');else{rc(14,72,20,18,'#f0b46a');rc(14,86,20,4,'#6ea34d');rc(18,81,5,2,'#cbbfae');rc(25,79,3,7,'#e0693a');rc(28,77,3,3,'#9fb0b8')}
  rc(37,73,2,2,'#f2b63d');rc(37,78,2,2,'#cbbfae');rc(17,104,18,7,'#1c101f');rc(18,105,16,5,'#c0477a');rc(20,107,3,1,'#fff6df');rc(30,107,2,2,S.baterie?'#9be08a':'#5e3f5b');
}
function room(night){
  const a=night?'#3a2b52':'#b5654a',b=night?'#33254a':'#a95a42';
  rc(0,0,W,88,a);for(let x=0;x<W;x+=16)rc(x,0,8,88,b);
  rc(0,82,W,6,night?'#241a38':'#6e3626');rc(0,88,W,40,night?'#2d2140':'#8a5a34');
  for(let y=88,i=0;y<128;y+=10,i++){rc(0,y,W,1,night?'#221833':'#6e4527');for(let x=(i%2)*24;x<W;x+=48)rc(x,y,1,10,night?'#221833':'#6e4527')}
  rc(20,14,46,42,'#4a2e1a');rc(23,17,40,36,night?'#1b2350':'#8fd0dc');
  if(night){rc(48,21,8,8,'#f8eec0');rc(46,20,6,6,'#1b2350');for(const[x,y]of[[28,22],[36,30],[30,40],[54,40],[42,24]])rc(x,y,1,1,'#fff')}
  else{rc(23,42,40,11,'#6ea34d');rc(28,39,14,4,'#6ea34d');rc(30,22,12,4,'#fff');rc(33,20,6,2,'#fff');rc(50,28,9,3,'#fff')}
  rc(42,17,2,36,'#4a2e1a');rc(23,34,40,2,'#4a2e1a');rc(17,56,52,3,'#6e4527');
  rc(84,30,34,3,'#4a2e1a');rc(87,20,4,10,'#24706b');rc(92,18,5,12,'#f2b63d');rc(98,22,4,8,'#c93c22');rc(106,23,8,7,'#9fb0b8');rc(108,19,4,4,'#6ea34d');
  rc(134,62,54,6,'#4a2e1a');rc(184,44,5,50,'#4a2e1a');rc(132,54,5,40,'#4a2e1a');rc(137,68,47,18,night?'#24555a':'#24706b');rc(137,68,47,4,night?'#b5a88c':'#f3e3bf');rc(168,60,15,9,'#fff6df');
  sign(127,5,night);
  if(S&&S.konzole)konzole(night);
  G.fillStyle=night?'#43305c':'#c93c22';G.beginPath();for(let y=-9;y<=9;y++){const w=Math.round(42*Math.sqrt(1-y*y/100));G.rect(84-w,110+y,w*2,1)}G.fill();
  G.fillStyle=night?'#574070':'#f2b63d';for(let y=-6;y<=6;y++){const w=Math.round(33*Math.sqrt(1-y*y/49));G.fillRect(84-w,110+y,2,1);G.fillRect(84+w,110+y,2,1)}
}
let parts=[],nums=[],shake=0,flash=0,hurtT=0,dirty=[];
const burst=(x,y,c,n=14)=>{if(still.matches)return;for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*2.6,vy:-Math.random()*2.4,l:30+Math.random()*20,c:Array.isArray(c)?c[i%c.length]:c})};
const num=(x,y,t,c)=>nums.push({x,y,t,c,l:55});
let fr=0;
const hash=i=>Math.abs(Math.sin(i*127.1)*43758)%1;
function draw(t=0){
  fr++;const T=still.matches?0:fr,bob=Math.round(Math.sin(T/18)*1.4),blink=T%190>183;
  G.setTransform(1,0,0,1,0,0);
  if(shake>0&&!still.matches){shake--;G.translate(Math.round(Math.sin(fr*2.1)*3),0)}
  const sad=S&&(S.food<30||S.clean<30||S.joy<30||S.hp<maxHp(S)*.35);
  const mood=hurtT>0?(hurtT--,'hurt'):blink?'blink':sad?'sad':'ok';
  const pet=(x,y,m)=>{rc(x+9,y+45,30,3,'rgba(28,16,31,.45)');G.drawImage(petArt(S.kind,m),x,y+(m==='sleep'?0:bob))};
  if(!S){G.drawImage(corridor(1),0,0);torches(T);G.drawImage(petArt(draft.kind,blink?'blink':'ok'),72,70+bob)}
  else if(S.sleep!=null){room(true);G.save();G.drawImage(petArt(S.kind,'sleep'),138,30);rc(137,66,47,20,'#24555a');rc(137,66,47,3,'#b5a88c');for(let i=0;i<4;i++)rc(142+i*11,74+(i%2)*5,3,3,'#f2b63d');G.restore();
    G.fillStyle='#fff6df';G.font='bold 10px monospace';for(let i=0;i<3;i++){const p=(T/90+i/3)%1;G.fillText('z',131-p*10,48-p*18)}}
  else if(game){stepGame(t);MINIHRY[game.type].kresli(t)}
  else if(!S.run){room(false);pet(60,64,mood);
    if(S.clean<50)for(let i=0;i<Math.ceil((50-S.clean)/8);i++)rc(70+hash(i)*26,80+hash(i+9)*24+bob,3,2,'#5a3a22');
    if(S.clean<30&&(T>>4)%2)rc(66,66,1,1,'#1c101f'),rc(104,74,1,1,'#1c101f')}
  else{const run=S.run,q=run.rooms[run.at],f=run.fight;G.drawImage(corridor(run.floor),0,0);torches(T);
    if(f){const a=foeArt(f.m.k,f.m.boss),w=a.width,x=Math.round(104-w/2),y=112-w+(MON[f.m.k].leti?Math.round(Math.sin(T/9)*3)-12:Math.round(Math.sin(T/22)));
      rc(104-w*.36,110,Math.round(w*.72),3,'rgba(20,10,22,.55)');
      if(flash>0){flash--;if(flash%6<3)G.globalAlpha=.25}G.drawImage(a,x+(f.wind&&!still.matches?Math.round(Math.sin(T/2)):0),y);G.globalAlpha=1;
      if(f.wind){const X=Math.min(170,Math.round(104+w*.42)),Y=Math.max(6,y+4+((T>>4)%2));rc(X-3,Y-2,9,20,'#1c101f');rc(X,Y,3,10,'#ffd84d');rc(X,Y+13,3,3,'#ffd84d')}}
    else if(q.t==='truhla'){rc(84,88,40,22,'#6e4527');rc(84,76,40,10,'#8a5a34');rc(86,84,36,5,'#1c101f');for(let i=0;i<9;i++)rc(88+i*4,83-(i%3),3,3,'#f2b63d');rc(84,92,40,3,'#f2b63d');rc(101,90,6,8,'#f2b63d')}
    else if(q.t==='ohen'){rc(88,106,32,4,'#5a3a22');rc(92,102,24,4,'#8a5a34');for(let i=0;i<9;i++){const h=10+hash(i+(T>>3))*14-Math.abs(i-4)*2;rc(95+i*2,102-h,2,h,'#e8772e');rc(95+i*2,102-h/2,2,h/2,'#f7dc5a')}}
    pet(4,80,mood);if(f&&f.shield){G.strokeStyle='#8fd0dc';G.strokeRect(5.5,81.5,46,44)}}
  parts=parts.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.09;rc(p.x,p.y,2,2,p.c);return--p.l>0});
  G.font='bold 13px "Trebuchet MS",sans-serif';G.textAlign='center';
  nums=nums.filter(n=>{const y=n.y-(55-n.l)*.35;G.fillStyle='#1c101f';for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])G.fillText(n.t,n.x+a,y+b);G.fillStyle=n.c;G.fillText(n.t,n.x,y);return--n.l>0});
  G.textAlign='left';VG.drawImage(low,0,0,W*4,H*4);
}
function torches(T){for(const x of[34,158]){rc(x-1,42,3,12,'#5a3a22');rc(x-3,40,7,3,'#8a5a34');for(let i=0;i<5;i++){const h=5+hash(i+(T>>3)+x)*8-Math.abs(i-2)*2;rc(x-3+i*1.5,40-h,2,h,'#e8772e');rc(x-2+i,40-h/2,1,h/2,'#f7dc5a')}}}
let lastF=0;const loop=t=>{requestAnimationFrame(loop);if(t-lastF<15)return;lastF=t;draw(t)};
