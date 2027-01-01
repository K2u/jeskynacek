'use strict';
const WEAPONS = [ // přepínatelné zbraně
  { id: 'harpuna', n: 'Harpuna', price: 26000, d: 'Dvojice těžkých raket přímo vpřed. Dobrá na všechno.' },
  { id: 'pumy', n: 'Pumy', price: 17000, d: 'Padají před letoun a ničí jen pozemní cíle. Zato rovnou celé skupiny.' },
  { id: 'oblouk', n: 'Oblouk', price: 74000, d: 'Elektrický výboj si sám najde nejbližší vzdušný cíl.' },
  { id: 'jehla', n: 'Jehla', price: 135000, d: 'Paprsek projde vším, co mu stojí v cestě.' },
];
const SHOP = [
  { id: 'oprava', n: 'Oprava trupu', price: 3500, d: 'Mechanici opraví 25 % trupu.' },
  { id: 'stit', n: 'Štítový článek', price: 24000, max: 4, d: 'Pohltí 50 bodů poškození a za letu se pomalu dobíjí.' },
  { id: 'trist', n: 'Tříšť', price: 8000, max: 5, d: 'Smaže střely a poškodí vše na obrazovce. Na jedno použití.' },
  { id: 'vejir', n: 'Vějíř', price: 15000, max: 1, d: 'Přidá ke kulometům šikmé střely. Střílí stále.' },
  { id: 'vosy', n: 'Vosy', price: 42000, max: 1, d: 'Malé samonaváděcí střely. Střílejí stále.' },
  { id: 'zamer', n: 'Zaměřovač', price: 9000, max: 1, d: 'Ukazuje výdrž cílů a hlásí útok zezadu.' },
  { id: 'letoun', n: 'Náhradní letoun', price: 135000, max: Infinity, d: 'Druhý život. Po sestřelení pokračuješ v něm, zbraně a výbava se ale nepřenesou.' },
  ...WEAPONS.map(w => ({ ...w, max: 1 })),
];
const DIFF = { dmg: 1.5, hp: 1.25, rate: 1.4 }; // jediná obtížnost: Sebevrah
const SECTORS = ['Delta', 'Solné pláně', 'Ledový přístav'];
const MISSIONS = [
  { n: 'Ranní odliv', boss: 'claw', set: 'silo hall radar house turret tank', len: 62, air: ['dart','dart','hunter'], t: 'Přelivový syndikát obsadil čerpadla v deltě. Vyčisti vzduch a cestou rozbij sklady.' },
  { n: 'Most u Tří mlýnů', boss: 'scythe', set: 'bigtank barn windmill house turret truck', len: 70, air: ['dart','hunter','rotor'], t: 'Po silnici jezdí konvoje s municí. Každý spálený náklaďák ti proplatíme.' },
  { n: 'Velryba', boss: 'whale', set: 'bigtank platform mast stilt turret2 boat', len: 76, air: ['dart','hunter','rotor','bomber'], t: 'Nad ústím kotví vzducholoď, ze které syndikát řídí celou deltu. Sestřel ji.' },
  { n: 'Bílá pole', boss: 'scorp', set: 'capsules saltworks mast tent turret2 crawler', len: 76, air: ['dart','hunter','kami','rotor'], t: 'Na solných pánvích staví nové stroje. Pozor na sebevražedné drony, drží se tě.' },
  { n: 'Lom', boss: 'ram', set: 'silo digger derrick tent turret truck', len: 82, air: ['hunter','kami','rotor','bomber'], t: 'V lomu je protiletadlová obrana hustá jako les. Pumy se budou hodit.' },
  { n: 'Mlýn', boss: 'mill', set: 'capsules solar derrick dome turret2 tank', len: 86, air: ['dart','hunter','kami','bomber'], t: 'Točí se to, střílí to na všechny strany a hlídá to celou pláň.' },
  { n: 'Polární noc', boss: 'ray', set: 'bigtank dock radar dome turret3 crawler', len: 86, air: ['hunter','kami','rotor','bomber'], t: 'Zbytek syndikátu ustoupil k ledu. Útočí i zezadu, drž se od spodního okraje.' },
  { n: 'Ledoborci', boss: 'breaker', set: 'capsules depot mast container turret3 boat', len: 92, air: ['hunter','kami','rotor','bomber','dart'], t: 'Poslední sklady paliva před přístavem. Bez nich jejich vlajková loď daleko nedoletí.' },
  { n: 'Kladivoun', boss: 'hammer', set: 'silo block reactor kiosk turret2 truck', len: 96, air: ['hunter','kami','rotor','bomber','dart'], t: 'Jejich největší stroj startuje. Zničíš ho a smlouva je splněná.' },
];
const FOE = {
  dart: { hp: 14, r: 9, cash: 250, sp: 105, fire: 2.6, shot: 'aim' }, hunter: { hp: 34, r: 11, cash: 450, sp: 85, fire: 1.7, shot: 'twin' },
  rotor: { hp: 62, r: 14, cash: 700, sp: 30, fire: 2, shot: 'fan' }, bomber: { hp: 210, r: 22, cash: 1800, sp: 24, fire: 1.5, shot: 'wall' },
  kami: { hp: 18, r: 8, cash: 300, sp: 120 },
};
// pozemní cíle: role určuje vlastnosti, každá mise má pro roli vlastní stavbu (pořadí jako v `set`)
const ROLES = {
  F: { hp: 36, r: 14, cash: 650, blast: 1 }, H: { hp: 110, r: 17, cash: 1100 }, R: { hp: 46, r: 12, cash: 700 }, S: { hp: 30, r: 11, cash: 150, small: 1 },
  T: { hp: 48, r: 11, cash: 400, fire: 1.9, shot: 'aim', gun: 1 }, M: { hp: 32, r: 10, cash: 400, fire: 2.5, shot: 'aim' },
};
for (const m of MISSIONS) { const s = m.set.split(' '); m.set = {}; 'FHRSTM'.split('').forEach((k, i) => { m.set[k] = s[i]; FOE[s[i]] = { ...ROLES[k], g: 1 }; }); }
const BOSS = {
  claw: { n: 'Klepeto', hp: 950, r: 27, cash: 9000, y: 50, mv: 'sway', atk: ['aimed','fan','aimed','ring'] },
  scythe: { n: 'Kosa', hp: 1450, r: 32, cash: 9000, y: 48, mv: 'swing', atk: ['sweep','aimed','sweep','fan'] },
  scorp: { n: 'Štír', hp: 2400, r: 27, cash: 9000, y: 66, mv: 'dash', atk: ['aimed','spawn','fan','sting'] },
  ram: { n: 'Razidlo', hp: 2900, r: 36, cash: 9000, y: 56, mv: 'dive', atk: ['wall','aimed','wall','ring'] },
  ray: { n: 'Rejnok', hp: 3800, r: 36, cash: 9000, y: 60, mv: 'eight', atk: ['cross','spawn','sweep','ring'] },
  breaker: { n: 'Ledoborec', hp: 4300, r: 34, cash: 9000, y: 72, mv: 'dash', atk: ['broad','wall','aimed','broad','fan'] },
  whale: { n: 'Velryba', hp: 3000, r: 34, cash: 24000, y: 72, atk: ['fan','spawn','aimed','ring','spawn'] },
  mill: { n: 'Mlýn', hp: 6500, r: 42, cash: 36000, y: 62, atk: ['spiral','aimed','ring','spiral','spawn'] },
  hammer: { n: 'Kladivoun', hp: 11000, r: 46, cash: 60000, y: 50, atk: ['beam','fan','spawn','spiral','aimed','beam','ring'] },
};
// dráhy v poměrných souřadnicích obrazovky
const PATHS = {
  ess: [[.2,-.1],[.22,.25],[.7,.45],[.75,.75],[.45,1.15]], side: [[-.1,.12],[.35,.18],[.8,.32],[.6,.52],[.2,.42],[-.15,.2]],
  dive: [[.3,-.1],[.32,.3],[.4,.7],[.45,1.15]], turn: [[.12,-.1],[.18,.45],[.5,.62],[.82,.45],[.88,-.15]], back: [[.1,1.12],[.12,.5],[.35,.16],[.65,.2],[.85,.6],[.9,1.15]],
};
// základny: [role, dx, dy], každá mise používá jiný výběr
const BASES = [
  [['F',-20,0],['F',20,0],['T',0,-32]], [['H',0,0],['T',-42,10],['T',42,10]], [['R',0,-14],['S',-30,12],['S',30,12]],
  [['H',-24,0],['H',24,0],['F',0,-34]], [['T',-30,0],['T',30,0]], [['S',-28,-12],['S',0,-4],['S',28,-14],['S',-14,20],['R',24,16]], [['F',-32,0],['F',0,0],['F',32,0]],
  [['R',-24,-16],['R',24,16],['T',0,0]], [['H',0,-20],['S',-26,14],['S',0,18],['S',26,14]], [['T',0,-30],['F',-18,0],['R',18,2],['T',0,30]], [['S',-20,-30],['S',20,-18],['S',-20,-4],['S',20,10],['F',0,34]],
];
