#!/bin/bash
# Spustí testy hry v Chromu bez okna. Potřebuje jen google-chrome.
#   testy/spust.sh             rychlé testy
#   testy/spust.sh obtiznost   simulace obtížnosti celé hry (jen vypíše čísla),
#                              za ním lze zkusit jiné vyvážení, třeba '{"deep":1.3}'
cd "$(dirname "$0")/.." || exit 1
hra=$PWD; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
stranka(){ # název testu, název stránky: hra s testem přidaným na konec
  { sed "s|<head>|<head><base href=\"file://$hra/\">|; /<\/body>/,\$d" index.html; echo '<script>'; cat "testy/$1.js"; echo '</script></body></html>'; } > "$tmp/$1.html"; }
pust(){ # test, část za #, výstup
  timeout 110 google-chrome --headless=new --disable-gpu --no-sandbox --user-data-dir="$tmp/p_$3" --virtual-time-budget=60000 \
    --dump-dom "file://$tmp/$1.html$2" 2>/dev/null | sed -n '/<pre/,/<\/pre/p' | sed 's/<[^>]*>//g; s/^ *//' > "$tmp/$3.txt"; }
if [ "$1" = obtiznost ]; then
  stranka obtiznost
  b=${2:-\{\}}; b=${b//\"/%22}; b=${b//\{/%7B}; b=${b//\}/%7D}
  for k in drak golem vila; do pust obtiznost "#$k@$b" "$k" & done; wait
  cat "$tmp"/{drak,golem,vila}.txt; exit
fi
testy="logika pruchod minihry pravek bludiste kostky letani-cesta dev"
for t in $testy; do stranka $t; h=; [ $t = dev ] && h="?dev"; pust $t "$h" $t & done; wait
spatne=0
for t in $testy; do echo "== $t"; cat "$tmp/$t.txt"
  if ! grep -qE 'PASS|^ok uloženo' "$tmp/$t.txt" || grep -qE '^(FAIL|ERR|EXC)' "$tmp/$t.txt"; then spatne=1; echo "^^^ CHYBA v testu $t"; fi; done
testy/verze.sh --kontrola || spatne=1
[ $spatne = 0 ] && echo "VŠE V POŘÁDKU" || { echo "NĚCO NESEDÍ"; exit 1; }
