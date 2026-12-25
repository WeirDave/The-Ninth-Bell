#!/bin/sh
# Average results over several campaigns per class.
for a in "fighter human" "paladin human" "ranger elf" "cleric dwarf" "thief halfling" "mage human"; do set -- $a; (timeout 55 node test/sim/play.mjs $1 $2 ${2:+${D:-standard}} ${R:-2} ${F:-brannoc,isaude} > /tmp/nb_$1 2>&1) & done; wait
for c in fighter paladin ranger cleric thief mage; do echo "== $c"; grep -E "^  !" /tmp/nb_$c | sort | uniq -c; grep "│" /tmp/nb_$c; done
