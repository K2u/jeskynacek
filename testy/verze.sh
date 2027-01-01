#!/bin/bash
# Zapíše do odkazů v index.html verzi podle obsahu odkazovaných souborů, aby prohlížeče nepoužily staré.
# Spustit po každé změně CSS nebo JS. S parametrem --kontrola jen ověří, že verze sedí.
cd "$(dirname "$0")/.." || exit 1
v=$(cat $(grep -oE '[a-z/-]+\.(css|js)\?v=' index.html | sed 's/?v=//') | md5sum | cut -c1-8)
if [ "$1" = --kontrola ]; then
  n=$(grep -c '?v=' index.html); m=$(grep -c "?v=$v\"" index.html)
  [ "$n" -gt 0 ] && [ "$n" = "$m" ] && echo "verze v pořádku" || { echo "CHYBA: spusť testy/verze.sh"; exit 1; }
else sed -i "s/?v=[0-9a-f]*\"/?v=$v\"/" index.html; echo "verze $v"; fi
