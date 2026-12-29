"""pres_encoder.py K|M DOSSIER SORTIE.png : la passe du dernier cadre, même code que les autres (échelle 0,35)."""
import sys, numpy as np
from PIL import Image
V, D, O = sys.argv[1:4]; a = np.load(f'{D}/{V}-pres-lampe.npy')[..., :3].astype(np.float32).clip(0); e = (a/(a+.35))**(1/2.2)*255+np.random.default_rng(2).uniform(-.3, .3, a.shape); Image.fromarray((e.clip(0, 255)+.5).astype(np.uint8)).save(O)
