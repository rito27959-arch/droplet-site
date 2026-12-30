"""La peau du tambour vu du dedans : interieur.py SORTIE. Développée : x de -0,55 à 0,55 m en largeur, tour complet en hauteur (raccord parfait).
bois.png : couleur. relief.png : pente en x, pente autour, creux. Coups d'herminette dans le sens du fil, puis bois photographié rough_wood (Poly Haven, CC0)."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gau, map_coordinates
O = sys.argv[1]; W, H = 2048, 1536; LX, LT = 1.10, .83; r = np.random.default_rng(21)
x = (np.arange(W)+.5)/W*LX; t = (np.arange(H)+.5)/H*LT; X, T = np.meshgrid(x, t); X, T = X.astype('f4'), T.astype('f4')
nz = lambda s, sy=None: (lambda q: q/q.std())(gau(r.normal(size=(H, W)).astype('f4'), (sy or s, s), mode='wrap'))
X_, T_ = X+.004*nz(60), T+.0022*nz(45)
def coups(GL, GW, prof, g):
    ni, nj = int(LX/GL)+2, max(3, round(LT/GW)); GW = LT/nj; a, b, c, d, e = (g.uniform(-1, 1, (ni+4, nj)) for _ in range(5)); i0, j0 = np.floor(X_/GL).astype(int), np.floor(T_/GW).astype(int); h = np.full(X.shape, 9., 'f4')
    for di in (-1, 0, 1):
        for dj in (-2, -1, 0, 1, 2):
            i, j = i0+di, j0+dj; ii, jj = np.clip(i+2, 0, ni+3), j % nj; cx = (i+.5+.25*(-1.)**(j % nj)+.4*a[ii, jj])*GL; ct = (j+.5+.34*b[ii, jj])*GW; dx = X_-cx; ds = T_-ct-.14*d[ii, jj]*dx
            h = np.minimum(h, prof*((dx/(GL*(.72+.16*e[ii, jj])))**2+(ds/(GW*(.70+.14*c[ii, jj])))**2)+prof*.45*(1+c[ii, jj]))
    return h
h = coups(.085, .034, .0046, r)*.8+coups(.045, .019, .0018, r)*.5
im = np.asarray(Image.open('/home/claude/outils/sources-nkul/rough_wood_diff_2k.jpg').convert('RGB')).astype('f4')/255; im = np.rot90(im).copy(); n = im.shape[0]
def lire(k, dx=0.):                                             # le fil suit X ; un tour complet = un nombre entier de répétitions
    u = (X_/LT*k+dx) % 1*n; v = (T_/LT*k+dx*.37) % 1*n; return np.stack([map_coordinates(im[..., c], [v, u], order=1, mode='wrap') for c in range(3)], -1)
b = lire(1.); l = b.mean(-1); hp = l-gau(l, 14, mode='wrap'); fil = gau(r.normal(size=(H, W)).astype('f4'), (.7, 60), mode='wrap'); fil /= fil.std()
h += np.clip(hp, -.25, .15)*.0052+fil*.00010; cr = np.clip((.02-gau(hp, 1.2, mode='wrap')-.10)/-.1, 0, 1)
px, pt = LX/W, LT/H; gx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))/(2*px); gt = (np.roll(h, -1, 0)-np.roll(h, 1, 0))/(2*pt); gx[:, 0] = gx[:, -1] = 0
creux = np.clip(.5+(h-gau(h, 22, mode='wrap'))*170, 0, 1)*np.clip(1+(hp-gau(hp, 6, mode='wrap'))*2.2, .25, 1.1)
teinte = np.array((.56, .285, .135)); lum = l/l.mean(); m = nz(120, 50); col = teinte*(lum[..., None]**1.25)*(1+.10*m[..., None])*np.array((1., 1., 1.))*(1+.07*np.clip(fil, -2, 2)[..., None]); col = col*(.72+.28*(b/b.mean((0, 1)))); arete = np.clip((h-gau(h, 9, mode='wrap'))*420, 0, 1)[..., None]; col = col*(1-.25*arete)+arete*.25*np.array((.80, .52, .30))
s8 = lambda q: (np.clip(q, 0, 1)*255+.5).astype('u1'); Image.fromarray(s8(np.clip(col, 0, 1)**(1/2.2))).save(O+'/bois.png'); Image.fromarray(s8(np.stack([.5+gx*.9, .5+gt*.9, creux], -1))).save(O+'/relief.png'); print('pentes', np.abs(gx).mean(), np.abs(gt).mean(), col.mean((0, 1)))
