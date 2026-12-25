#!/bin/sh
# Plays several campaigns at once: sh test/sim/many.sh "fighter human standard" "mage elf standard corvin,brannoc" ...
d=$(mktemp -d); i=0; for a in "$@"; do set -- $a; i=$((i+1)); STUCK=1 timeout 100 node test/sim/play.mjs $1 $2 $3 1 ${4:-brannoc,wren} ${5:-home} > "$d/$i" 2>&1 & done; wait
for f in "$d"/*; do grep -E "stuck|run |^  !|│" "$f" | head -${N:-30}; done; rm -r "$d"
