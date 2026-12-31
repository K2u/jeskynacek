'use strict';
/* ===== Vtipné hlášky =====
   Hrají je děti od 6 let: krátká věta o tom, co se právě děje. Žádná přirovnání, narážky ani ironie.
   Nová hláška: připiš řádek do některého seznamu.
     {1} {3} {4} = postavička v 1., 3. a 4. pádě (Dráček, Dráčkovi, Dráčka), {p} = příšera v 1. pádě (piš v přítomném čase),
     [l|la] = tvar pro dráčka a golema | tvar pro vílu.
   Klíč s příponou, třeba chyba-krysa nebo uvod-spec-drak, platí jen pro danou příšeru nebo postavičku. */
const KDO={drak:['Dráček','Dráčkovi','Dráčka'],golem:['Golem','Golemovi','Golema'],vila:['Víla','Víle','Vílu']};
const HLASKY={
 /* ----- souboj: než dítě odpoví ----- */
 'uvod-utok':[
  '{1} se rozbíhá a chystá se udeřit.',
  '{1} se napřahuje k velké ráně.',
  '{1} zvedá palcát nad hlavu.',
  '{1} se potichu plíží blíž.',
  '{1} se mračí a dupe nohou.',
  '{1} si vybírá, kam udeří.',
  '{1} běží dopředu a hlasitě křičí.',
  '{p} vrčí, ale {1} se nebojí.'],
 'uvod-spec-drak':[
  '{1} se zhluboka nadechuje. Z nosu mu jde kouř.',
  '{1} otevírá pusu a chystá se chrlit oheň.',
  '{1} nafukuje břicho. Za chvíli vyletí plamen.'],
 'uvod-spec-golem':[
  '{1} dupe, až se třese celá jeskyně.',
  '{1} sbírá kameny a staví si z nich štít.',
  '{1} zvedá obě pěsti nad hlavu.'],
 'uvod-spec-vila':[
  '{1} mává křídly a sype kouzelný prášek.',
  '{1} zvedá ruce a začíná kouzlit.',
  '{1} sbírá kapky kouzelné rosy.'],
 'uvod-obrana':[
  '{1} zvedá štít a čeká na ránu.',
  '{1} se schovává za štít. Koukají jen oči.',
  '{1} se krčí a drží štít oběma rukama.',
  '{1} couvá a dává dobrý pozor.',
  '{p} se blíží. {1} se připravuje na obranu.'],
 /* ----- souboj: správná odpověď ----- */
 'trefa':[
  'Bum! {1} trefi[l|la] přesně.',
  'Prásk! {p} padá na zadek.',
  '{1} udeři[l|la] tak silně, že {p} letí dozadu.',
  '{p} se drží za hlavu a naříká.',
  '{1} se trefi[l|la] a radostí vyskoči[l|la].',
  'To byla rána! {p} se sotva drží na nohou.',
  '{p} chce utéct, ale {1} je rychlejší.'],
 'trefa-spec-drak':['Fúúú! {1} vychrlil velký plamen.','{p} má spálený zadek a skáče bolestí.','{1} chrlí oheň. Celá jeskyně svítí.'],
 'trefa-spec-golem':['Bác! {1} udeřil kamennou pěstí.','{1} dupl a na všechny strany letí kameny.','{1} udeřil a hned se schoval za kamenný štít.'],
 'trefa-spec-vila':['Kouzlo se povedlo! Bolístky se zahojily.','{1} vyčarovala rosu a hned se cítí líp.','Všude létají třpytky. {p} kýchá.'],
 'kryti':[
  'Cink! Rána skončila na štítu.',
  '{1} včas uskoči[l|la] na stranu.',
  '{p} naráží do štítu a padá na zem.',
  '{1} se skrči[l|la] a rána proletěla nad hlavou.',
  '{1} drž[el|ela] štít pevně. Skoro nic to nebolelo.'],
 /* ----- souboj: chyba ----- */
 'chyba-utok':[
  '{1} se roztoči[l|la] a narazi[l|la] do zdi. Bác!',
  '{1} zakop[l|la] o kámen a spad[l|la] na břicho.',
  '{1} uklouz[l|la] a spad[l|la] na zadek.',
  '{1} se rozběh[l|la] moc rychle a narazi[l|la] hlavou do zdi.',
  '{1} udeři[l|la] vedle a prašti[l|la] se do nohy. Au!',
  '{1} šláp[l|la] do louže a uklouz[l|la].',
  'Palcát vyletěl z ruky a spadl do kaluže.',
  '{p} uskakuje a {1} padá na nos.',
  '{p} kouše {4} do zadku. Au!'],
 'chyba-spec-drak':['Místo ohně vyšel jen kouř. {1} se rozkašlal.','{1} si omylem připálil ocas a běhá dokola.','{1} škytl a oheň zhasl.'],
 'chyba-spec-golem':['{1} zakopl a kamenný štít se rozsypal.','Štít spadl {3} na nohu. Au!','{1} se rozeběhl a narazil do zdi. Zeď praskla.'],
 'chyba-spec-vila':['{1} rozsypala prášek na zem a rozkýchala se.','Kouzlo se nepovedlo. Místo rosy začalo pršet bláto.','{1} se zamotala do vlastních křídel a spadla.'],
 'chyba-obrana':[
  '{1} drž[el|ela] štít obráceně a dosta[l|la] ránu.',
  'Štít vypadl z ruky a spadl na nohu. Au!',
  '{1} uskoči[l|la] na špatnou stranu.',
  '{1} zakop[l|la] o štít a spad[l|la].',
  '{1} zavře[l|la] oči a nevidě[l|la] ránu přicházet.',
  '{p} bere {3} štít a hází ho pryč.'],
 /* co se při chybě přihodí jen s některou příšerou */
 'chyba-sliz':['{1} šláp[l|la] do slizu a přilepi[l|la] se.','{1} uklouz[l|la] na slizu a spad[l|la] do něj.'],
 'chyba-netopyr':['{p} lítá kolem hlavy a {1} se nemůže trefit.','{p} tahá {4} za ucho a odlétá.'],
 'chyba-krysa':['{p} kouše {4} do palce u nohy.','{p} běhá {3} mezi nohama.'],
 'chyba-pavouk':['{1} se zamota[l|la] do pavučiny a nemůže ven.','{p} hází pavučinu {3} na hlavu.'],
 'chyba-kostra':['{p} bouchá {4} kostí po hlavě.','{p} se směje, až chrastí kosti.'],
 'chyba-skret':['{p} bouchá kyjem a {1} odlétá ke zdi.','{p} šlape {3} na nohu a směje se.'],
 'chyba-drakb':['{p} mává křídly a {1} padá na zem.','{1} udeři[l|la] do kamene. Teď bolí ruka.'],
 'lektvar':['{1} pije lektvar. Glo, glo, glo.','{1} vypi[l|la] lektvar a hlasitě si krk[l|la].','Lektvar je hořký, ale {3} je hned líp.'],
 'vyhra':[
  '{1} skáče radostí a zvedá ruce nad hlavu.',
  '{1} tancuje kolem dokola.',
  '{1} se směje a sbírá mince ze země.',
  'Příšera utekla a {1} jí mává.'],
 'prohra':[
  '{1} kulhá domů a drží se za bouli.',
  '{1} utíká domů, cel[ý|á] od bláta.',
  '{1} je smutn[ý|á] a má velký hlad.'],
 /* ----- doma ----- */
 'uvod-myti':[
  '{1} zkouší vodu jedním prstem. Není studená?',
  '{1} leze do vany. Voda cáká ven.',
  '{1} hledá mýdlo.',
  'Ve vaně je plno pěny. {1} do ní fouká.',
  '{1} se nechce mýt a schovává se pod postel.'],
 'myti-ok':[
  '{1} je krásně čist[ý|á] a voní mýdlem.',
  '{1} se otřepa[l|la] a kapky létají po celém pokoji.',
  '{1} si umy[l|la] i uši a všechny prsty.',
  '{1} se zabali[l|la] do velkého ručníku.'],
 'myti-chyba':[
  'Mýdlo vyklouzlo z ruky a zmizelo pod postelí.',
  '{1} uklouz[l|la] a spad[l|la] vedle vany.',
  'Voda vytekla z vany a {1} je pořád od bláta.',
  '{1} má mýdlo v očích a zlobí se.',
  '{1} vyskoči[l|la] z vany a utek[l|la].'],
 'uvod-obklad':['{1} ukazuje, kde to bolí.','{1} sedí na posteli a čeká na obklad.','Bylinky jsou připravené. {1} k nim čichá.'],
 'obklad-ok':['Obklad příjemně chladí. {1} se usmívá.','Boule se zmenšila a už skoro nebolí.','{1} se cítí líp a mává nohama.'],
 'obklad-chyba':['Obklad sklouzl a spadl na zem.','To byly špatné bylinky. {1} kýchá.','{1} se zavrtě[l|la] a obklad upadl.'],
 'kase':[
  '{1} se pouští do kaše, spokojeně mlaská a olizuje si prsty.',
  '{1} má kaši na nose, na bradě i na břiše.',
  '{1} sněd[l|la] celou misku a ještě ji vylíza[l|la].',
  '{1} jí tak rychle, že kaše kape na zem.'],
 'maso':['{1} drží maso oběma rukama a kouše velká sousta.','{1} má mastnou pusu i prsty. Bylo to dobré!','{1} okousa[l|la] maso až na kost.'],
 'obvaz':['{1} má nový obvaz a všem ho ukazuje.','Obvaz drží. {1} už zase poskakuje.','{1} sedě[l|la] při obvazování pěkně v klidu.'],
 'spanek':['{1} spí a hlasitě chrápe.','{1} se zachumla[l|la] pod peřinu.','{3} se zdá o velké misce kaše.','{1} se ve spánku usmívá.'],
 'hra-nula':['{1} se mračí. Příště to půjde líp.','{1} krčí rameny. Tentokrát to nevyšlo.','{1} to chce zkusit znovu.'],
 'hra':['{1} se směje a je cel[ý|á] udýchan[ý|á].','{1} skáče radostí. To byla zábava!','{1} chce hrát ještě jednou.'],
};
const minule={};
/* vybere náhodnou hlášku z daných klíčů, nikdy dvakrát po sobě stejnou */
function hlaska(klice,kind,prisera=''){
  const vse=[].concat(klice).flatMap(k=>HLASKY[k]||[]),k=[].concat(klice)[0];if(!vse.length)return'';
  const t=pick(vse.length>1?vse.filter(x=>x!==minule[k]):vse,Math.random),z=kind==='vila'?1:0,[a,b,c]=KDO[kind];minule[k]=t;
  return t.replace(/\[([^|\]]*)\|([^\]]*)\]/g,(_,m,f)=>z?f:m).replace(/\{1\}/g,a).replace(/\{3\}/g,b).replace(/\{4\}/g,c).replace(/\{p\}/g,prisera);
}
