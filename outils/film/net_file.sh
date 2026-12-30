# net_file.sh DOSSIER : toutes les passes nettes, téléphone d'abord. Reprenable : relancer la même commande. Journal : DOSSIER/journal.txt. Il faut DOSSIER/portable.glb (devices.py laptop).
D=$1; R=$(cd "$(dirname "$0")" && pwd); export PYTHONPATH=/home/claude/outils/bpy313; mkdir -p "$D/png"; exec 9> "$D/verrou"; flock -n 9 || { echo "déjà en cours"; exit 1; }
while read -r S V P W E; do [ -z "$S" ] && continue; N=$S-$V-$P; [ "$S" = vue ] && N=$P-$V; [ -f "$D/$N.fait" ] && continue
  L=$(df --output=avail -m / | tail -1); [ "$L" -gt 330 ] || { echo "$(date +%H:%M) ARRET disque $L Mo" >> "$D/journal.txt"; exit 1; }
  if [ ! -f "$D/$N.npy" ]; then if [ "$S" = vue ]; then nice -n 15 python3.13 "$R/vues.py" $P $V "$D" $W $E > "$D/dernier.log" 2>&1 9>&-; else nice -n 15 python3.13 "$R/net.py" $S $V $P "$D" $W $E > "$D/dernier.log" 2>&1 9>&-; fi; fi
  [ -f "$D/$N.npy" ] || { echo "$(date +%H:%M) ECHEC $N $(grep -E 'Error|line ' "$D/dernier.log" | tail -2 | tr '\n' ' ')" >> "$D/journal.txt"; continue; }
  env -u PYTHONPATH nice -n 15 python3 "$R/net_encoder.py" "$D/$N.npy" "$D/png" >> "$D/dernier.log" 2>&1 && nice -n 15 node "$R/net_avif.mjs" "$D/png" "$D" > "$D/poids.log" 2>&1 && { rm -f "$D/$N.npy"; touch "$D/$N.fait"; }
  echo "$(date +%H:%M) $N $(grep '^RENDU' "$D/dernier.log" | tail -1 | awk '{print $NF" s"}') | $(tr '\n' ';' < "$D/poids.log")" >> "$D/journal.txt"
done <<'L'
table M tout-lampe 2100 24
table M tout-soir 2100 24
table M table-lampe 2100 24
table M table-soir 2100 24
table M fin-lampe 5818 24
pres M lampe 1900 24
veranda M lampe 2100 24
veranda M ciel 2100 24
veranda M maison 2100 24
vue M A 2240 20
vue M B 1800 20
vue M D 1440 20
vue M C 1620 20
table K tout-lampe 2560 24
table K tout-soir 2560 24
table K table-lampe 2560 24
table K table-soir 2560 24
table K fin-lampe 4830 24
pres K lampe 2560 24
veranda K lampe 2560 24
veranda K ciel 2560 24
veranda K maison 2560 24
vue K A 2560 20
vue K B 2200 20
vue K D 1600 20
vue K C 1920 20
L
echo "$(date +%H:%M) FINI" >> "$D/journal.txt"
