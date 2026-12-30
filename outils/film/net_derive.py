"""net_derive.py SRC PUBLIC : images dérivées des passes déjà publiées (git), sans calcul Cycles.
- table/{k,m}-{tout,table}-soir : ciel + 0,85 porte, une image au lieu de deux (en attendant les passes nettes).
- {table,film}/*-vac : rapport entre les deux places de la flamme, divisé par 2, en petit : la lumière bouge, le détail reste celui de la grande image.
SRC : dossier « public » de départ."""
import sys, subprocess, tempfile, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gau
S, P = sys.argv[1:3]; T = tempfile.mkdtemp(); SH = "const s=require('/home/claude/labs-film/labs/node_modules/sharp');const a=process.argv.slice(1);"
def lire(f, k): subprocess.run(['node', '-e', SH+"s(a[0]).png().toFile(a[1])", f, T+'/i.png'], check=True); q = (np.asarray(Image.open(T+'/i.png').convert('RGB'))/255.)**2.2; return k*q/np.maximum(1-q, .004)
def ecrire(a, f, q): Image.fromarray((a*255+.5).clip(0, 255).astype(np.uint8)).save(T+'/o.png'); subprocess.run(['node', '-e', SH+"s(a[0]).avif({quality:+a[2],chromaSubsampling:'4:4:4',effort:5}).toFile(a[1])", T+'/o.png', f, str(q)], check=True); print(f, os.path.getsize(f))
for v in 'km':
    for o in ('tout', 'table'):
        f = f'{S}/table/{v}-{o}-'; c = lire(f+'ciel.avif', .06)+.85*lire(f+'porte.avif', .08); ecrire((c/(c+.06))**(1/2.2), f'{P}/table/{v}-{o}-soir.avif', 72)
    for d, o in (('table', 'tout-'), ('table', 'table-'), ('film', '')):
        a, b = (lire(f'{S}/{d}/{v}-{o}{n}.avif', .35).mean(-1) for n in ('lampe', 'lampeb')); g = a.shape[1]/480; r = (gau(b, g)+.0015)/(gau(a, g)+.0015); L = 420; im = Image.fromarray((r/2).clip(0, 1).astype(np.float32)).resize((L, round(L*a.shape[0]/a.shape[1])), Image.LANCZOS); ecrire(np.asarray(im), f'{P}/{d}/{v}-{o}vac.avif', 70)
