"""Images de la séquence « film » : encoder.py K|M SORTIE. Lit les passes linéaires de la véranda et la ville repeinte (veranda_ville.py, /tmp/film/ville-V.npz).
Écrit des PNG 8 bits, code e = (x/(x+a))^(1/2,2), que encoder.mjs passe en AVIF et WebP. Mêmes échelles que table_web_pack.mjs."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gau
V, O = sys.argv[1:3]; v = V.lower(); P = '/tmp/dl_work/veranda/'; rng = np.random.default_rng(5)
A = dict(ciel=.06, maison=.08, lampe=.35, lampeb=.35, ville=.12, feux=.35)
def ecrire(a, k, nom):
    a = np.maximum(a.astype(np.float32), 0); e = (a/(a+k))**(1/2.2)*255+rng.uniform(-.3, .3, a.shape); Image.fromarray((e.clip(0, 255)+.5).astype(np.uint8)).save(f'{O}/{v}-{nom}.png')
# L'ampoule et son fil sont sortis de l'image : le toit est rebouché derrière eux, et ils vivent sur leur propre petite image (amp-*), placée à leur vraie distance.
from scipy.ndimage import map_coordinates
sys.path.insert(0, '/tmp'); exec(open('/home/claude/outils/scripts/veranda_plan.py').read()); c_ = CAMS[V]; o_ = np.array(c_['pos']); w_ = np.array(c_['cible'])-o_; w_ /= np.linalg.norm(w_); u_ = np.cross(w_, (0, 0, 1)); u_ /= np.linalg.norm(u_); v_ = np.cross(u_, w_)
H0, W0 = np.load(f'{P}{V}-tout-ciel.npy', mmap_mode='r').shape[:2]; F_ = (W0/1.12*c_['mm']/36) if c_['mm'] else H0/1.12/2/np.tan(np.radians(c_['vfov']/2))
def pj(q): d = np.array(q, float)-o_; z = d@w_; return W0/2+(d@u_)/z*F_, H0/2-(d@v_)/z*F_
AX, AY, AZ = AMPOULE; bas, haut = pj((AX, AY, AZ-.040)), pj((AX, AY, AZ+.125)); lb = (pj((AX+.040, AY, AZ))[0]-pj((AX, AY, AZ))[0]); top = pj((AX, AY, ztole(AY)-.10)); r0 = [int(bas[0]-lb*1.5), int(bas[0]+lb*1.5)+1, max(0, int(top[1])-2), int(bas[1])+3]
def reboucher(a):
    a = a.astype(np.float32).copy()
    for y in range(max(0, int(top[1])-4), int(bas[1])+3):
        k = (y-top[1])/(haut[1]-top[1]); xc = top[0]+(haut[0]-top[0])*min(max(k, 0), 1); m = lb*1.12 if y > haut[1]-2 else max(3.5, W0*.0036); x0, x1 = int(xc-m), int(xc+m)+2; t = np.linspace(0, 1, x1-x0)[:, None]; g, d = a[y, x0-4:x0].mean(0), a[y, x1:x1+4].mean(0); a[y, x0:x1] = g*(1-t)+d*t
    return a
import json; pt = f'{O}/amp.json'; J = json.load(open(pt)) if __import__('os').path.exists(pt) else {}; J[V] = [r0[0]/W0, r0[1]/W0, r0[2]/H0, r0[3]/H0]; json.dump(J, open(pt, 'w'))
for n in ('ciel', 'maison', 'lampe', 'lampeb'):
    a = np.load(f'{P}{V}-tout-{n}.npy'); b = a[r0[2]:r0[3], r0[0]:r0[1]]; ecrire(b[..., :3], A[n], 'amp-'+n); a = reboucher(a)
    if n == 'ciel': Image.fromarray((b[..., 3].astype(np.float32).clip(0, 1)*255+.5).astype(np.uint8)).save(f'{O}/{v}-amp-alpha.png')
    ecrire(a[..., :3], A[n], n)
    if n == 'ciel': Image.fromarray((a[..., 3].astype(np.float32).clip(0, 1)*255+.5).astype(np.uint8)).save(f'{O}/{v}-alpha.png')
z = np.load(f'/tmp/film/ville-{V}.npz'); ecrire(z['fond'], A['ville'], 'ville'); ecrire(sum(z[f'r{k}'].astype(np.float32) for k in range(5)), A['feux'], 'feux')
# masques doux : [c0 c1 c2 | c3 c4 ciel], puis relief [montée, distance au bord]
c = z['colline']; W = 800; H = round(c.shape[0]*W/c.shape[1]); M = np.stack([np.asarray(Image.fromarray(gau((c == i).astype(np.float32), 1.1)).resize((W, H), Image.BILINEAR)) for i in (0, 1, 2, 3, 4, 255)], -1); M /= M.sum(-1, keepdims=True).clip(1e-3)
Image.fromarray((np.concatenate([M[..., :3], M[..., 3:]], 1)*255+.5).astype(np.uint8)).save(f'{O}/{v}-collines.png')
r = np.asarray(Image.open(f'{P}relief-{v}.png')); w = r.shape[1]//3; q = [np.asarray(Image.fromarray(r[:, i*w:(i+1)*w]).resize((W, H), Image.LANCZOS)) for i in (0, 1)]; Image.fromarray(np.stack([q[0], q[1], q[0]*0], -1)).save(f'{O}/{v}-relief.png')
print(V, 'ok', z['fond'].shape)
