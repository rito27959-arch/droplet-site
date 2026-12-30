# vues_file.sh DOSSIER : les sept passes de nuit, reprenable (relancer la même commande). Il faut DOSSIER/portable.glb, fait par devices.py laptop.
D=$1; R=$(dirname "$0"); export PYTHONPATH=/home/claude/outils/bpy313; exec 9> "$D/verrou"; flock -n 9 || exit 1
for q in "A M 1080 32" "C M 1080 32" "B M 960 24" "A K 1600 32" "C K 1600 32" "B K 1600 24" "P K 2400 24" "D M 720 24" "D K 1200 24"; do set -- $q; [ -f "$D/$1-$2.npy" ] && continue
  P=$(df --output=avail -m / | tail -1); [ "$P" -gt 300 ] || { echo "ARRET disque $P" >> "$D/journal.txt"; exit 1; }
  nice -n 15 python3.13 "$R/vues.py" $1 $2 "$D" $3 $4 > "$D/dernier.log" 2>&1 9>&-; echo "$(date +%H:%M) $(grep -E '^RENDU|Error' "$D/dernier.log" | tail -1)" >> "$D/journal.txt"; done; echo FINI >> "$D/journal.txt"
