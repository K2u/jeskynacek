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
/* s = stupeň proměny 0 až 3, zrcadli() nakreslí tvar vlevo i vpravo */
const zrcadli=(a,c,...q)=>a.poly(c,...q).poly(c,...q.map((v,i)=>i%2?v:48-v));
const PET={
 drak(a,m,s=0){
  if(s>1){zrcadli(a,'#f2b63d',16,28,0,7,1,35,6,32,8,37,12,34,13,39);zrcadli(a,'#a83a2a',16,29,2,12,3,31,7,29,9,34,12,31,13,36);zrcadli(a,'#7c2413',15,29,3,15,5,17)}
  else zrcadli(a,'#a83a2a',15,30,2,16,4,31,10,30,12,36);
  if(s)zrcadli(a,'#f6c859',12,12,5,11,11,17),zrcadli(a,'#f6c859',12,18,5,20,13,23);
  a.blob(37,40,8,3,'#e0693a').poly(s>2?'#e8572e':'#f6c859',42,40,47,s>2?29:34,47,42);if(s>2)a.poly('#f7dc5a',44,39,46,34,47,41);
  a.blob(24,33,11,11,'#e0693a').blob(24,35,7,8,'#f8d58a').box(18,34,12,1,'#d9a759').box(18,38,12,1,'#d9a759');
  a.blob(17,43,5,3,'#e0693a').blob(31,43,5,3,'#e0693a');if(s)zrcadli(a,'#f8e2b0',12,12,6,0,20,7);else zrcadli(a,'#f8e2b0',13,10,11,1,19,7);
  a.blob(24,17,14,11,'#e0693a').blob(24,22,8,5,'#f39a5c').box(21,20,1,1,'#7c2413').box(26,20,1,1,'#7c2413');if(s>2)a.poly('#f2b63d',16,8,16,1,20,5,24,0,28,5,32,1,32,8).box(16,7,16,2,'#c98a1e').box(23,4,2,3,'#c93c22').box(18,5,1,2,'#8fd0dc').box(29,5,1,2,'#8fd0dc');else a.poly('#f6c859',21,8,24,2,27,8);
  a.blob(13,31,3,5,'#e0693a').blob(35,31,3,5,'#e0693a');face(a,24,14,7,m)},
 golem(a,m,s=0){
  if(s)zrcadli(a,'#3fb4c9',4,23,2,12,8,23),zrcadli(a,'#a6eef5',7,23,9,10,12,23);
  a.rock(14,37,8,8,'#7d8a92').rock(26,37,8,8,'#7d8a92').rock(4,22,8,15,'#8d9aa1').rock(36,22,8,15,'#8d9aa1').rock(11,20,26,19,'#8d9aa1');
  if(s>1){a.rock(11,20,26,19,'#5f6c80').box(11,20,26,2,'#f2b63d').box(11,37,26,2,'#f2b63d');for(const x of[4,36])a.rock(x,22,8,6,'#5f6c80').box(x,27,8,1,'#f2b63d');
   const c=s>2?'#ff8a3d':'#7fe3f0';for(const x of[7,40])a.box(x,30,1,5,c).box(x-1,31,1,1,c).box(x+1,33,1,1,c);a.box(14,25,1,4,c).box(15,25,2,1,c).box(33,25,1,4,c).box(31,28,2,1,c)}
  a.rock(12,5,24,17,'#a3afb4').box(12,4,13,3,'#6e9a4e').box(14,7,2,2,'#6e9a4e').box(20,7,2,3,'#6e9a4e').box(30,4,3,2,'#6e9a4e').box(31,1,2,3,'#6e9a4e').blob(33,1.5,2,1.5,'#e87f9b');
  if(s>2){a.blob(24,30,7,7,'#c93c22').blob(24,30,5,5,'#ff8a3d').blob(24,30,2.5,2.5,'#fbe6a2');for(const[x,y,w,h]of[[15,32,3,1],[14,33,1,3],[31,33,3,1],[33,34,1,3],[17,40,1,4],[18,42,2,1],[30,39,1,4],[14,8,1,4],[15,11,2,1],[33,14,1,5],[31,17,2,1]])a.box(x,y,w,h,'#ff8a3d')}
  else a.blob(24,30,5,5,'#f2b63d').box(16,24,1,5,'#5b666d').box(17,28,2,1,'#5b666d').box(32,31,1,5,'#5b666d');face(a,24,12,6,m)},
 vila(a,m,s=0){
  if(s>1){for(const d of[-1,1]){const X=v=>24+d*v;a.blob(X(14),18,10,13,'#f2b63d').blob(X(14),18,9,12,'#b9f0ea').blob(X(15),17,5,7,'#e6fffb',1).blob(X(12),36,9,8,'#f2b63d').blob(X(12),36,8,7,'#8fd6e8').blob(X(17),12,1.6,1.6,'#e87f9b').blob(X(19),24,1.6,1.6,'#e87f9b').blob(X(15),37,1.6,1.6,'#fff6df')}}
  else a.blob(9,22,8,9,'#a8dfe0').blob(39,22,8,9,'#a8dfe0').blob(11,34,6,6,'#7fc3cc').blob(37,34,6,6,'#7fc3cc');
  a.box(20,38,3,7,'#f3c6a4').box(26,38,3,7,'#f3c6a4').blob(21,45,3,1.6,'#4d7a3c').blob(28,45,3,1.6,'#4d7a3c');
  a.poly('#6ea34d',19,24,29,24,36,39,31,37,28,41,24,38,20,41,17,37,12,39).poly('#4d7a3c',26,24,29,24,36,39,31,37).box(19,29,10,2,'#f2b63d');
  a.box(14,26,4,8,'#f3c6a4').box(30,26,4,8,'#f3c6a4').blob(24,14,13,12,'#c0477a').blob(24,17,10,8.5,'#f3c6a4',1).poly('#c0477a',13,14,15,5,33,5,35,14,28,9,22,12).box(15,20,2,1,'#e98f86').box(31,20,2,1,'#e98f86');
  if(s>2)a.poly('#f2b63d',14,9,13,3,18,6,20,0,24,5,28,0,30,6,35,3,34,9).box(14,8,20,2,'#c98a1e').poly('#fff6df',24,1,25.5,4,28,5,25.5,6,24,9,22.5,6,20,5,22.5,4).box(17,7,1,1,'#8fd0dc').box(30,7,1,1,'#8fd0dc');
  else if(s)for(const[x,y,c]of[[12.5,11,'#e87f9b'],[16,8,'#fff6df'],[20,6,'#f2b63d'],[24,5.5,'#e87f9b'],[28,6,'#fff6df'],[32,8,'#f2b63d'],[35.5,11,'#e87f9b']])a.blob(x,y,2.6,2.4,c).box(x-.5,y-.5,1,1,c==='#f2b63d'?'#c93c22':'#f2b63d');
  else a.blob(14,6,3,3,'#f2b63d').blob(19,3.5,3,2.5,'#e8e2f4');face(a,24,15,5,m)}};
const cache={};
const petArt=(k,m,s=0)=>cache[k+m+s]||(cache[k+m+s]=(()=>{const a=new Art();PET[k](a,m,s);return a.done()})());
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
/* jeskyně: hrubá skála, krápníky a vzadu tmavý otvor; barvu má každé patro svou (hue) */
function corridor(fl){
  if(cache['c'+fl])return cache['c'+fl];
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),base=FLOORS[fl-1].hue;
  const R=[.12,.25,.4,.58,.78,1,1.18].map(f=>hex(tone(base,f))),im=g.createImageData(W,H),D=3.4;
  const h3=(x,y,z)=>{const n=Math.sin(x*127.1+y*311.7+z*74.7+fl*19.3)*43758.5;return n-Math.floor(n)};
  /* plynulý šum v prostoru, aby skála navazovala kolem dokola */
  const sum=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),s=t=>t*t*(3-2*t),a=s(x-X),b=s(y-Y),d=s(z-Z),m=(p,q,t)=>p+(q-p)*t;
    const r=k=>m(m(h3(X,Y,k),h3(X+1,Y,k),a),m(h3(X,Y+1,k),h3(X+1,Y+1,k),a),b);return m(r(Z),r(Z+1),d)};
  const tecka=(x,y,l)=>{if(x<0||y<0||x>=W||y>=H)return;const q=R[clamp(Math.floor(l+(B4[(y&3)*4+(x&3)]+.5)/16-.5),0,6)],i=(y*W+x)*4;im.data[i]=q[0];im.data[i+1]=q[1];im.data[i+2]=q[2];im.data[i+3]=255};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=(x+.5-96)/62,v=(y+.5-54)/62,uh=Math.atan2(v,u);
    /* průřez chodby: dole rovná zem, nahoře klenba s hrbolatým okrajem */
    const okraj=1+.13*Math.sin(uh*5+fl)+.07*Math.sin(uh*11+fl*2),klenba=Math.hypot(u/1.06,v/.9)/okraj,zem=v/.82;
    const t=Math.min(1/Math.max(klenba,zem,.001),D),vzadu=t===D,dole=!vzadu&&zem>klenba;
    const a=u*t,b=v*t,n=sum(a*3.2,b*3.2,t*2)*.75+sum(a*7,b*7,t*4)*.25,sv=sum(a*3.2-.35,b*3.2-.45,t*2)*.75+sum(a*7-.35,b*7-.45,t*4)*.25;
    const tl=Math.hypot(Math.abs(x-96)-62,(y-40)*1.1);
    const sila=(dole?.45:1)*Math.min(1,1.9/t);
    let l=4.9-t*1.05+((n-sv)*6+(n-.5)*1.6)*sila+Math.max(0,2-tl/16)+(dole?.1:v<-.35?-.9:-.2);
    if(!vzadu&&Math.abs(zem-klenba)<.05*zem)l-=1.3;
    if(vzadu){const d=Math.hypot(u/.2,Math.max(0,-v-.02)/.24)+.1*Math.sin(uh*7+fl);if(d<1&&v<.25)l=.1;else if(d<1.25)l+=.8}
    tecka(x,y,l);
  }
  /* krápníky od stropu (sm=1) a menší ze země (sm=-1): x, y, šířka, délka, světlost */
  const krapnik=(x,y,w,d,s,sm)=>{for(let j=0;j<d;j++){const k=1-j/d,p=Math.max(.5,w/2*(k*.75+k*k*.25)*(1+.12*Math.sin(j*.9+x)));
    for(let i=Math.floor(-p);i<=p;i++){const e=i/p;tecka(Math.round(x+i),y+j*sm,Math.abs(e)>.85?.4:s-e*1.5-(j%5===3?.6:0))}}};
  for(let i=0;i<11;i++){const q=h3(i,1,0),o=h3(i,2,0),x=8+i*17.6+q*9-4,kraj=Math.abs(x-96)/96;krapnik(x,0,6+o*6,9+q*11+kraj*12,2.6+o,1)}
  for(const[i,x]of[[0,7],[1,23],[2,170],[3,186]]){const q=h3(i,5,0);krapnik(x+q*4,127-(i%3?6:0),9+q*5,12+q*12+(i%3?0:8),2.9+q*.6,-1)}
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
  rc(37,73,2,2,'#f2b63d');rc(37,78,2,2,'#cbbfae');rc(17,104,18,7,'#1c101f');rc(18,105,16,5,'#c0477a');rc(20,107,3,1,'#fff6df');rc(30,107,2,2,'#9be08a');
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
  /* kolik konzolí čeká */
  if(S&&S.konzole>1){G.font='bold 11px "Trebuchet MS",sans-serif';const t='×'+S.konzole;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[0,0]]){G.fillStyle=a||b?'#1c101f':'#ffd84d';G.fillText(t,38+a,112+b)}}
}
let parts=[],nums=[],shake=0,flash=0,hurtT=0,dirty=[];
const burst=(x,y,c,n=14)=>{if(still.matches)return;for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*2.6,vy:-Math.random()*2.4,l:30+Math.random()*20,c:Array.isArray(c)?c[i%c.length]:c})};
const num=(x,y,t,c)=>nums.push({x,y,t,c,l:55});
/* nejvyšší proměna: kolem postavičky poletují jiskry */
function zare(x,y,T){const c={drak:['#e8572e','#f7dc5a'],golem:['#ff8a3d','#c93c22'],vila:['#fff6df','#f2b63d']}[S.kind];
  for(let i=0;i<7;i++){const p=(T/70+i/7)%1,X=x+24+Math.sin(i*2.4)*27+Math.sin(p*5+i)*2,Y=y+44-p*42;if(p<.9){rc(X,Y,2,2,c[i%2]);if(S.kind==='vila'&&p>.3&&p<.6)rc(X-1,Y+.5,4,1,c[1])}}}
let fr=0;
const hash=i=>Math.abs(Math.sin(i*127.1)*43758)%1;
function draw(t=0){
  fr++;const T=still.matches?0:fr,bob=Math.round(Math.sin(T/18)*1.4),blink=T%190>183;
  G.setTransform(1,0,0,1,0,0);
  if(shake>0&&!still.matches){shake--;G.translate(Math.round(Math.sin(fr*2.1)*3),0)}
  const sad=S&&(S.food<30||S.clean<30||S.joy<30||S.hp<maxHp(S)*.35);
  const mood=hurtT>0?(hurtT--,'hurt'):blink?'blink':sad?'sad':'ok';
  const pet=(x,y,m)=>{rc(x+9,y+45,30,3,'rgba(28,16,31,.45)');G.drawImage(petArt(S.kind,m,stupen(S.lvl)),x,y+(m==='sleep'?0:bob));if(stupen(S.lvl)>2)zare(x,y,T)};
  if(!S){G.drawImage(corridor(1),0,0);torches(T);G.drawImage(petArt(draft.kind,blink?'blink':'ok'),72,70+bob)}
  else if(S.sleep!=null){room(true);G.save();G.drawImage(petArt(S.kind,'sleep',stupen(S.lvl)),138,30);rc(137,66,47,20,'#24555a');rc(137,66,47,3,'#b5a88c');for(let i=0;i<4;i++)rc(142+i*11,74+(i%2)*5,3,3,'#f2b63d');G.restore();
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
