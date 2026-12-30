"""net_poser.py DOSSIER : pose dans labs/public les passes nettes déjà prêtes (DOSSIER/web), et le cadre de l'ampoule."""
import sys, glob, os, shutil, json
D = sys.argv[1]; P = '/home/claude/labs-film/labs/public/'
for f in sorted(glob.glob(D+'/web/*.avif')): d, n = os.path.basename(f).split('_', 1); shutil.copy(f, f'{P}{d}/{n}'); print(d, n, os.path.getsize(f)//1024, 'Ko')
p = P+'film/amp.json'; J = json.load(open(p))
for V in 'KM':
    if os.path.exists(f'{D}/amp-{V}.json'): J[V] = json.load(open(f'{D}/amp-{V}.json'))
json.dump(J, open(p, 'w'))
