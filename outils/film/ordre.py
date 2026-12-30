"""ordre.py : le ciel de {m,k}-ordre.webp, au-dessus de la plus haute crête, prend la valeur 240 (la page Vision y fait passer la vague). À lancer après fixes.mjs ordre,nuit."""
import subprocess, numpy as np
from PIL import Image
from scipy.ndimage import median_filter
F = '/home/claude/labs-film/labs/public/fixe/'
for v in 'mk':
    o = np.array(Image.open(f'{F}{v}-ordre.webp').convert('L')); h, w = o.shape; subprocess.run(['node', '-e', f"require('/home/claude/labs-film/labs/node_modules/sharp')('{F}{v}-nuit.avif').resize({w},{h},{{fit:'fill'}}).png().toFile('/tmp/film/v/ciel.png')"], check=True); n = np.asarray(Image.open('/tmp/film/v/ciel.png').convert('RGB')).astype(int)
    # La crête : là où le ciel, plus clair et plus rouge, tombe d'un coup dans le bleu de la colline.
    from scipy.ndimage import gaussian_filter as gau
    R = gau(n[..., 0].astype(float), (1.5, 3)); y0, y1 = int(h*(.36 if v == 'm' else .24)), int(h*(.50 if v == 'm' else .46)); d = R[y0-4:y1-4]-R[y0+4:y1+4]; c = np.argmax(d, 0)+float(y0); c[d.max(0) < 6] = -1
    c[c < 0] = np.median(c[c >= 0]); c = median_filter(c, 41); y = np.arange(h)[:, None]; ciel = (y < c) & (n[..., 2] > 46) & (n[..., 2] > n[..., 0]*.92) & (y > h*.05); o[(y >= c) & (y < c+h*.07) & (o == 0) & (n[..., 2] > 24) & (n[..., 2] > n[..., 0])] = 200; o[(y < c) & (o > 0)] = 0; o[ciel] = 240; o = median_filter(o, 5)
    o[(y > c+h*(.30 if v == 'm' else .36))] = 0; Image.fromarray(o).save(f'{F}{v}-ordre.webp', lossless=True); Image.fromarray(o).save(f'/tmp/film/v/ord-{v}.png')
