# K dořešení

Zatím jen zapsané, ve hře nic z toho není. Hotové věci odsud mazat.

## Opravy

- [ ] **Hlášky po minihře nemají mluvit o konzoli.** V `js/hlasky.js` jsou to „kouká na konzoli a škrábe se na hlavě“ (`hra-nula`) a „tancuje s konzolí po pokoji“ (`hra`). Ukazují se i po Létání a Tenisu, které na konzoli nejsou, a prozradí překvapení dětem, které ji ještě nenašly.
- [ ] **Slovo „patro“ nahradit jeskyní.** V `js/obrazovky.js`: „Otevírá se patro…“, „Všechna patra můžeš procházet znovu“ a „nejdřív poraz bosse o patro výš“ (lépe „nejdřív poraz bosse v předchozí jeskyni“). V `js/minihry/spolecne.js`: „v hlubších patrech“.
- [ ] **Ikonka vchodu do jeskyně** místo dřevěných dveří u výběru výpravy (`pFloors` v `js/obrazovky.js`, ikonky jsou v `ICO` v `js/kresleni.js`).

## Vyzkoušet

- [ ] Skutečný telefon: zmenšení ukazatelů trojúhelníkem, tlačítka v minihrách, první vstup do jeskyně (jestli se hra nezasekne).
- [ ] Obtížnost při hraní s dětmi, zatím je nastavená jen podle simulací.

## Projekt

- [ ] `CLAUDE.md` s pravidly pro AI: co je v kterém souboru, upravovat stávající kód místo připisování na konec, pravidla pro hlášky, postup před nahráním.
- [ ] Test, který ohlásí opakovaný blok `@media` pro stejnou šířku nebo příliš velký soubor.

## Velká hra Letoun (`js/minihry/letoun/`)

- [ ] Obtížnost pro děti: jedna prohra stojí celou konzoli a hra má nastavenou jen nejtěžší obtížnost (`DIFF` v `js/data.js`). Vyzkoušet s dětmi.
- [ ] Vyzkoušet na skutečném telefonu ovládání a plynulost a jestli se celá hra stihne do 30 minut.
- [ ] V popisu 4. mise jsou „sebevražedné drony“, pro malé děti napsat jinak.

## Velká hra Věž (`js/minihry/vez/`)

- [ ] Vyzkoušet s dětmi a na skutečném telefonu. Na jednu konzoli je 10 pokusů (`POKUSU`).

## Velká hra Runa (`js/minihry/runa/`)

- [ ] Vyzkoušet s dětmi a na skutečném telefonu, hlavně obtížnost (4 srdce, 3 životy navíc) a jestli se kolo stihne do spánku.

## Nápady na později

- [ ] Stavění z kostiček v pokoji.
- [ ] Hlášky k proměnám na úrovni 5, 10, 15 a 20.
- [ ] Další místnosti domečku (kuchyň, ložnice a koupelna už jsou), třeba zahrádka nebo dílna, odemykané za mince.
