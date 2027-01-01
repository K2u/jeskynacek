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

## Velká konzole (až bude hotový Raptor)

Velké hry jsou odměna. Hlavní je, aby děti chodily opakovaně na výpravy a počítaly a psaly.

- [ ] Bossové od 3. patra mají pokaždé obě konzole, ale postavička unese jen jednu. Dítě si po výhře vybere kapesní, nebo velkou. Bossové v 1. a 2. patře dávají dál jen kapesní. Po prvním vítězství nad bossem 3. patra ji občas mají i příšery od 4. patra, podobně jako kapesní konzoli.
- [ ] Není napořád. Zmizí po dohrání celé hry, nebo když hráč prohraje misi. Na další hru musí získat novou.
- [ ] Když čas vyprší uprostřed mise, hra si zapamatuje, která to byla, a po probuzení ta mise začne od začátku.
- [ ] Dokud je velká hra rozehraná, jinou velkou hru spustit nejde, jen pokračovat v té nedohrané.
- [ ] Celá velká hra se musí dát dohrát do 30 minut, tedy od probuzení do dalšího spánku. Čas ve velké hře se do nich počítá.

## Nápady na později

- [ ] Stavění z kostiček v pokoji.
- [ ] Hlášky k proměnám na úrovni 5, 10, 15 a 20.
- [ ] Další místnosti domečku, třeba kuchyň a koupelna, odemykané za mince.
