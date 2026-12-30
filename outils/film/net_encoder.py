"""net_encoder.py NPY PNG_DIR : une passe linéaire en PNG 8 bits, e = (x/(x+a))^(1/2,2), même code que le site. L'ampoule de la véranda est sortie de l'image, comme dans encoder.py."""
import sys, os, json, numpy as np
from PIL import Image
f, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True); n = os.path.basename(f)[:-4]; rng = np.random.default_rng(5); im = np.load(f)
def ecrire(a, k, nom):
    a = np.maximum(a.astype(np.float32), 0); e = (a/(a+k))**(1/2.2)*255+rng.uniform(-.3, .3, a.shape).astype(np.float32); Image.fromarray((e.clip(0, 255)+.5).astype(np.uint8)).save(f'{O}/{nom}.png', compress_level=1)
gris = lambda a, nom: Image.fromarray((a.astype(np.float32).clip(0, 1)*255+.5).astype(np.uint8)).save(f'{O}/{nom}.png')
A = dict(ciel=.06, soir=.06, maison=.08, lampe=.35); p = n.split('-')
if p[0] == 'table':
    v = p[1].lower(); ecrire(im[..., :3], A[p[3]], f'table_{v}-{p[2]}-{p[3]}')
    if p[3] == 'soir': gris(im[..., 3], f'table_{v}-{p[2]}-alpha')
elif p[0] == 'pres': ecrire(im[..., :3], .35, f'film_{p[1].lower()}-pres')
elif p[0] == 'veranda':
    V = p[1]; v = V.lower(); s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'encoder.py')).read(); H0, W0 = im.shape[:2]
    a, b = s.index('exec(open('), s.index('import json; pt'); exec(s[a:b].replace("H0, W0 = np.load(f'{P}{V}-tout-ciel.npy', mmap_mode='r').shape[:2]; ", ''))
    c = im[r0[2]:r0[3], r0[0]:r0[1]]; k = A[p[2]]; ecrire(c[..., :3], k, f'film_{v}-amp-{p[2]}'); ecrire(reboucher(im)[..., :3], k, f'film_{v}-{p[2]}')
    if p[2] == 'ciel': gris(c[..., 3], f'film_{v}-amp-alpha'); gris(reboucher(im)[..., 3], f'film_{v}-alpha'); json.dump([r0[0]/W0, r0[1]/W0, r0[2]/H0, r0[3]/H0], open(f'{O}/../amp-{V}.json', 'w'))
else:                                                          # vues de nuit : X-V
    a = im.astype(np.float32); c = a[..., :3].clip(0); e = (c/(c+.35))**(1/2.2)*255+rng.uniform(-.3, .3, c.shape).astype(np.float32); al = a[..., 3:4].clip(0, 1)*255
    Image.fromarray((np.concatenate([e, al], -1).clip(0, 255)+.5).astype(np.uint8)).save(f"{O}/film_{p[1].lower()}-nuit-{p[0].lower()}.png", compress_level=1)
