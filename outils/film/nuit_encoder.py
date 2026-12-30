"""nuit_encoder.py DOSSIER PNG_DIR : les vues de nuit (RVBA linéaire) en PNG, échelle 0,35, opacité gardée. encoder via nuit_encoder.mjs."""
import sys, glob, os, numpy as np
from PIL import Image
D, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True)
for f in sorted(glob.glob(D+'/[ABCDP]-[KM].npy')):
    n, v = os.path.basename(f)[:-4].split('-'); a = np.load(f).astype(np.float32); c = a[..., :3].clip(0); e = (c/(c+.35))**(1/2.2)*255+np.random.default_rng(2).uniform(-.3, .3, c.shape); al = a[..., 3:4].clip(0, 1)*255; Image.fromarray((np.concatenate([e, al], -1).clip(0, 255)+.5).astype(np.uint8)).save(f"{O}/{'nuit-p' if n == 'P' else v.lower()+'-nuit-'+n.lower()}.png")
