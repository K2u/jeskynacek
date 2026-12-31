'use strict';
/* ===== Vtipné hlášky =====
   Nová hláška: připiš řádek do některého seznamu.
     {1} {3} {4} = postavička v 1., 3. a 4. pádě (Dráček, Dráčkovi, Dráčka), {p} = příšera v 1. pádě (piš v přítomném čase),
     [l|la] = tvar pro dráčka a golema | tvar pro vílu.
   Klíč s příponou, třeba chyba-krysa nebo uvod-spec-drak, platí jen pro danou příšeru nebo postavičku. */
const KDO={drak:['Dráček','Dráčkovi','Dráčka'],golem:['Golem','Golemovi','Golema'],vila:['Víla','Víle','Vílu']};
const HLASKY={
 /* ----- souboj: než dítě odpoví ----- */
 'uvod-utok':[
  '{1} se rozbíhá a už teď trochu funí…',
  '{1} mhouří jedno oko a míří. Tím druhým kouká, co bude k večeři.',
  '{1} se napřahuje tak moc, že málem přepad[l|la] dozadu.',
  '{1} zkouší svůj nejdrsnější pohled. Vypadá to spíš, že bude kýchat.',
  '{1} si bere rozběh až od protější zdi.',
  '{1} šeptá: „Tohle bude velkolepé.“',
  'Bubny víří, pavučiny se chvějí, {1} se chystá udeřit…',
  '{1} si protahuje záda. Křuplo to až ve vedlejší místnosti.',
  '{p} se tváří drsně. {1} se tváří ještě drsněji.'],
 'uvod-spec-drak':[
  '{1} se nadechuje. V břiše mu to bublá jako v papiňáku…',
  '{1} si odkašlal a připálil si čumák. Ohnivý dech je připravený!',
  '{1} spolkl tři feferonky. Teď všichni radši ustupte…'],
 'uvod-spec-golem':[
  '{1} dupl a celá jeskyně nadskočila…',
  '{1} zatíná svaly. Tedy kameny.',
  '{1} se soustředí tak silně, že mu na hlavě roste mech.'],
 'uvod-spec-vila':[
  '{1} loví v kapse kouzelný prášek. Zatím našla jen drobky.',
  '{1} mává hůlkou a doufá, že ji drží za správný konec…',
  '{1} zpívá léčivou písničku. Trochu falešně, ale od srdce.'],
 'uvod-obrana':[
  '{1} se schovává za štít. Kouká jen jedno ucho.',
  '{1} si drží před nosem pánvičku. Lepší štít zrovna nebyl.',
  '{1} dělá, že je kámen. Velmi statečný kámen.',
  '{1} se krčí a šeptá: „Mě tu nevidíš.“',
  '{1} staví hradbu ze všeho, co má po kapsách.',
  '{p} se rozhlíží, kam udeřit. {1} ukazuje jinam.'],
 /* ----- souboj: správná odpověď ----- */
 'trefa':[
  'Prásk! {p} teď vidí hvězdičky a počítá je.',
  'Rána jako z děla! I louče si zatleskaly.',
  '{1} trefi[l|la] přesně a ještě se u toho stih[l|la] uklonit.',
  '{p} se diví. Tohle v plánu nebylo.',
  'Bum! Ozvěna to musela zopakovat, jak se jí to líbilo.',
  '{1} se tváří, že to byla náhoda. Nebyla.',
  '{p} si mne čelo a hledá v kapse náplast.',
  'Tomu se říká zásah! {1} si v duchu dává medaili.'],
 'trefa-spec-drak':['Fúúú! {p} je teď lehce dokřupava.','Ohnivý dech! Někde v dálce se samy opekly buřty.','{1} vychrlil plamen a pak malé roztomilé škytnutí.'],
 'trefa-spec-golem':['Dunivá rána! Prach se usadí nejdřív ve čtvrtek.','{1} se obalil kamením. Teď je z něj malý hrad.','{p} bouchá do skály a diví se, že to bolí.'],
 'trefa-spec-vila':['Třpytky jsou úplně všude. {p} je bude vyklepávat týden.','{1} zářivě mrkla a bolístky se samy sbalily a odešly.','Cink! Voní to tu po malinách a {3} je hned líp.'],
 'kryti':[
  'Cink! {p} kouše do štítu a teď má brnění v zubech.',
  '{1} uhnu[l|la] tak elegantně, že to vypadalo jako tanec.',
  '{p} se rozbíhá, míjí a zdraví se se zdí.',
  'Štít zaduněl jako zvon. Oběd to ale neznamená.',
  'Skoro nic to nebylo! {1} si jen oprášil[|a] rameno.',
  '{1} ani nemrk[l|la]. Dobře, jednou ano.'],
 /* ----- souboj: chyba ----- */
 'chyba-utok':[
  '{1} se netrefi[l|la] a narazi[l|la] hlavou do zdi. Zeď vyhrála.',
  '{1} uklouz[l|la] a předved[l|la] nádherné salto. Za styl deset bodů, za zásah nula.',
  'Útok trefil jen louč. Louč se urazila.',
  '{1} se roztoči[l|la] jako káča a teď tu vidí tři protivníky.',
  '{1} zakop[l|la] o vlastní nohu. Druhá noha se směje.',
  '{1} trefi[l|la] strop. Spadl z něj kamínek. Přímo na hlavu.',
  '{p} jen zívá a kouše {4} do zadku. Au!',
  '{1} se rozmách[l|la] a trefi[l|la] úplně všechno kromě protivníka.',
  '{1} zavře[l|la] při útoku oči. Teď už ví, že to není dobrý nápad.',
  'Vedle jak ta jedle! {1} sbírá zuby. Naštěstí jsou to jen kamínky.'],
 'chyba-spec-drak':['Místo plamene vyšel jen obláček kouře a škyt. {p} se chechtá.','{1} si připálil vlastní ocas a teď s ním mává jako s prskavkou.','Ohnivý dech došel. Zbyl jen dech po obědě.'],
 'chyba-spec-golem':['{1} se rozeběhl, ale zapomněl zatáčet. Zeď má nové okno.','Štít upadl na palec. Na ten nejcitlivější kamenný palec.','{1} zatnul svaly a odpadl mu kousek ramene. Hledá ho pod nohama.'],
 'chyba-spec-vila':['Hůlka udělala prd a vyletěla z ní ponožka.','{1} si popletla kouzlo a na chvíli jí narostly vousy.','Kouzelný prášek se rozletěl jinam. Všichni kýchají, i {p}.'],
 'chyba-obrana':[
  '{1} drž[el|ela] štít vzhůru nohama. Moc to nepomohlo.',
  '{1} uhnu[l|la] přesně tam, kam mířila rána. Šikovné, ale ne moc.',
  'Pánvička nevydržela. Vajíčka už si na ní nikdo neusmaží.',
  '{1} se schova[l|la] za sloup. Ten sloup byl ale moc hubený.',
  '{p} klepe na štít. {1} otevře[l|la], a to byla chyba.',
  '{1} zakry[l|la] nos a zapomně[l|la] na všechno ostatní.'],
 /* co se při chybě přihodí jen s některou příšerou */
 'chyba-sliz':['{1} skoči[l|la] po hlavě do slizu. Udělalo to mlask.','Ruka uvízla ve slizu. {p} ji nechce vrátit.'],
 'chyba-netopyr':['{p} obrací všechno vzhůru nohama. {3} se z toho motá hlava.','{p} krouží kolem a {1} bouchá do vzduchu.'],
 'chyba-krysa':['{p} mezitím krade svačinu a ještě si pobrukuje.','{p} hryže do palce a tváří se, že je to sýr.'],
 'chyba-pavouk':['{1} se zamota[l|la] do pavučiny. Vypadá jako cukrová vata.','{p} si mne všech osm rukou. Nebo nohou? Kdo to má počítat…'],
 'chyba-kostra':['{p} se směje, až chrastí. Jedno žebro se kutálí pryč.','{p} si sundává vlastní ruku a plácá jí {4} po hlavě.'],
 'chyba-skret':['{p} zkouší říct něco chytrého. Nejde to, tak radši bouchá kyjem.','{p} dýchá zblízka. To je horší než rána kyjem.'],
 'chyba-drakb':['{p} se ani nehne. Je z kamene, tak má výhodu.','{p} kýchá a {1} letí přes půl jeskyně.'],
 'lektvar':['Glo, glo, glo… Chutná to jako ponožka s malinou.','{1} si krk[l|la] a hned je líp.','Lektvar bublá v břiše i v uších.','Fuj! Ale funguje to.'],
 'vyhra':[
  '{1} tančí vítězný tanec. Radši se nedívejte.',
  'Bylo to těsné. Tedy nebylo, ale takhle to zní líp.',
  'Protivník utekl a zapomněl si tu poklad. Děkujeme!',
  'Jeskyně tleská. Možná to jen kape voda.',
  '{1} si fouk[l|la] na bouli a hned chce další souboj.'],
 'prohra':[
  '{1} se vrací domů po čtyřech. Prý je to rychlejší.',
  'To nebyla prohra, to byl ústup s kotoulem.',
  '{1} tvrdí, že protivník byl nejmíň desetkrát větší.',
  'Příště to vyjde! Teď hlavně něco k snědku.'],
 /* ----- doma ----- */
 'uvod-myti':[
  '{1} zkouší vodu jedním palcem. Brr!',
  '{1} se schovává pod postelí. Prý tam žádná špína není.',
  'Vana je plná pěny a kachnička už čeká.',
  '{1} tvrdí, že bláto hřeje a je zdravé…',
  'Mýdlo je připravené. A kluzké. Velmi kluzké.'],
 'myti-ok':[
  '{1} se leskne tak, že k zrcadlu potřebuje sluneční brýle.',
  'Špína utekla odtokem a ještě mávala.',
  'Kachnička je spokojená. {1} taky.',
  '{1} voní jako celá louka i s včelami.'],
 'myti-chyba':[
  'Mýdlo vystřelilo z ruky, odrazilo se od stropu a zmizelo za skříní.',
  '{1} uklouz[l|la] a vana je najednou prázdná. Zato koberec je čistý.',
  'Voda utekla. {1} zapomně[l|la] na špunt.',
  'Místo šampónu to byl med. Lepí se úplně všechno.',
  '{1} vylez[l|la] z vany a rovnou do kbelíku s blátem.'],
 'uvod-obklad':['Bylinky voní, ošetřovatel si myje ruce…','{1} drží statečně. Zatím se nikdo ničeho nedotkl.','Kopřivy ne! Snad to jsou ty správné bylinky…'],
 'obklad-ok':['{1} si olízl[|a] obklad. Prý chutná po mátě.','Boule se zmenšila a pak se stydlivě ztratila.','Hojí se to jako kouzlem!'],
 'obklad-chyba':['Obklad skončil na nose. Ten ale nebolel.','Ty bylinky byly špenát. Večeře bude, léčba ne.','{1} si na obklad sed[l|la]. Teď tam má zelený flek.'],
 'kase':['Mňam! Půlka kaše je v puse, půlka na stropě.','{1} vylíza[l|la] misku tak, že v ní je díra.','Letí letadlo, letí… a přistálo za uchem.','{1} krk[l|la], až spadla knížka z poličky.'],
 'maso':['Chramst! Kde bylo maso, je teď jen úsměv.','{1} žvýká tak nahlas, že si soused stěžuje.','{1} schova[l|la] kost pod polštář. Na horší časy.'],
 'obvaz':['{1} vypadá trochu jako mumie. Velmi elegantní mumie.','Obvaz drží! Jen se nesmí tahat za ten konec.','{1} chce na obvaz namalovat sluníčko.'],
 'spanek':['{1} chrápe tak, že se houpou obrazy.','Zdá se {3} o obří kaši s malinami.','{1} mluví ze spaní: „Sedm krát osm je… chrrr.“','Ticho! {1} právě ve snu vyhrává závod šneků.'],
 'hra-nula':['To byl nejkratší pokus na světě. Taky rekord!','{1} říká, že to byla jen zkouška.','Tak rychle to skončilo, že si toho nikdo nevšiml.'],
 'hra':['{1} se klaní neviditelnému obecenstvu.','Obecenstvo šílí! Tedy aspoň ta kytka na poličce.','{1} chce hned další kolo.'],
};
const minule={};
/* vybere náhodnou hlášku z daných klíčů, nikdy dvakrát po sobě stejnou */
function hlaska(klice,kind,prisera=''){
  const vse=[].concat(klice).flatMap(k=>HLASKY[k]||[]),k=[].concat(klice)[0];if(!vse.length)return'';
  const t=pick(vse.length>1?vse.filter(x=>x!==minule[k]):vse,Math.random),z=kind==='vila'?1:0,[a,b,c]=KDO[kind];minule[k]=t;
  return t.replace(/\[([^|\]]*)\|([^\]]*)\]/g,(_,m,f)=>z?f:m).replace(/\{1\}/g,a).replace(/\{3\}/g,b).replace(/\{4\}/g,c).replace(/\{p\}/g,prisera);
}
