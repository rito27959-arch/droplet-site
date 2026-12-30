"""ampoule.py [k,m] : détoure l'ampoule et son fil dans labs/public/film/*-amp-*.avif. Sans cela, un morceau de toit reste collé derrière eux. À lancer après net_poser.py (sans effet si c'est déjà fait)."""
import sys, subprocess, numpy as np, os
from PIL import Image
P = '/home/claude/labs-film/labs/public/film/'; SH = "const s=require('/home/claude/labs-film/labs/node_modules/sharp');const a=process.argv.slice(1);"
def lire(f): subprocess.run(['node', '-e', SH+"s(a[0]).png().toFile('/tmp/film/v/i.png')", f], check=True); return np.asarray(Image.open('/tmp/film/v/i.png').convert('RGB')).astype(np.float32)
def ecrire(a, f): Image.fromarray(a.clip(0, 255).astype(np.uint8)).save('/tmp/film/v/o.png'); subprocess.run(['node', '-e', SH+"s('/tmp/film/v/o.png').avif({quality:72,chromaSubsampling:'4:4:4',effort:6}).toFile(a[0])", f], check=True)
for v in (sys.argv[1] if len(sys.argv) > 1 else 'k,m').split(','):
    al = lire(P+v+'-amp-alpha.avif')[..., 0]/255; m = lire(P+v+'-amp-maison.avif'); h, w = al.shape
    if al[:h//4].mean() < .5: print(v, 'déjà détourée'); continue
    r = int(np.argmax(al[:, 0] < .5)); r = r if al[-1, 0] < .5 else h                                   # rangée où s'arrête le fond opaque
    bas = al[min(r+3, h-1):, :]; larg = [np.where(q > .5)[0] for q in bas]; larg = [(q[0], q[-1]) for q in larg if len(q)]; cx = np.mean([(a+b)/2 for a, b in larg[:max(3, len(larg)//3)]]); douille = (larg[0][1]-larg[0][0])/2
    # Le fil : la ligne la plus claire, ajustée par une droite, entre le haut et la douille.
    g = m.mean(-1); g = g-np.stack([np.convolve(q, np.ones(max(5, w//5))/max(5, w//5), 'same') for q in g]); ys = np.arange(int(h*.12), int(r*.90)); xs = np.array([np.argmax(g[y, int(cx-w*.22):int(cx+w*.22)])+int(cx-w*.22) for y in ys]); k = np.ones(len(ys), bool)
    for _ in range(6): c = np.polyfit(ys[k], xs[k], 1); k = np.abs(np.polyval(c, ys)-xs) < max(2., w*.03)
    y, x = np.mgrid[0:h, 0:w]; ax = np.polyval(c, y); f = w*.040; haut = r-w*.30; t = ((y-haut)/(w*.30)).clip(0, 1); demi = f+(douille-f)*t**.6; ma = (demi+.5-np.abs(x-(ax*(1-t)+cx*t))).clip(0, 1); ma[y >= r+3] = al[y >= r+3]; ma[y < h*.055] = 0; ma = ((ma-.12)/.8).clip(0, 1)
    print(v, w, h, 'fond', r, 'fil', c.round(3), 'gardés', k.mean().round(2)); ecrire(np.dstack([ma*255]*3), P+v+'-amp-alpha.avif')
    for n in ('ciel', 'maison', 'lampe'): q = lire(P+f'{v}-amp-{n}.avif'); q *= ma[..., None]**(1/2.2); ecrire(q, P+f'{v}-amp-{n}.avif')
