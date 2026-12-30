"""Passes nettes (30/12), pour un écran de 1440 px : net.py SCENE VUE PASSE DOSSIER LARGEUR ECH. Même cadre, même lumière, mêmes objets ; aucun script de scène n'est modifié.
SCENE : table (PASSE : tout-soir, tout-lampe, table-soir, table-lampe, fin-lampe), veranda (ciel, maison, lampe), pres (lampe). Les vues de nuit : vues.py.
« soir » : ciel et porte ensemble, déjà dosés comme le site les dosait (scene.json, etats.courant). Pas de profondeur de champ : le site calcule la sienne.
Débruitage guidé par la couleur et le relief : 24 échantillons valent les 64 d'avant. Sortie : DOSSIER/SCENE-VUE-PASSE.npy, linéaire, demi-précision.
PYTHONPATH=/home/claude/outils/bpy313 nice -n 15 python3.13 net.py …"""
import sys, os
SC, V, PA, D, LA, EC = sys.argv[1:7]; R = '/home/claude/outils/scripts/'
REGLE = "cd.dof.use_dof = False; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; cy.denoising_prefilter = 'ACCURATE'; cy.denoising_quality = 'HIGH'; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.adaptive_min_samples = 8\n"
if SC == 'table':
    ob, lum = PA.split('-'); zone = {'K': '0,.53,.285,.815', 'M': '.335,.610,.530,.885'}[V] if ob == 'fin' else '-'
    SRC = R+'table_web.py'; s = open(SRC).read(); s = s.replace("ESSAI = os.environ.get('ESSAI', '')", REGLE+"ESSAI = ''")
    s = s.replace("bg.inputs[1].default_value = 1. if lum == 'ciel' else 0.", "bg.inputs[1].default_value = 1. if lum == 'soir' else 0.").replace("o.hide_render = k_ != lum[:5].rstrip('b')", "o.hide_render = (k_ not in ('ciel', 'porte')) if lum == 'soir' else k_ != 'lampe'")
    s = s.replace('for lum in LUM:\n', "for o_ in L['porte']: o_.data.energy *= .85\nprint('LUMIERES', {k_: len(o_) for k_, o_ in L.items()})\nfor lum in LUM:\n"); sys.argv = ['x', 'rendu', D, V, ob, LA, EC, zone, lum]; sortie = f'{V}-{ob}-{lum}'
elif SC == 'veranda':
    os.environ.update(VUE=V, PREF='tout-', MARGE='1.12'); SRC = R+'veranda_scene.py'; s = open(SRC).read(); s = s.replace('for lum in LUM:\n', REGLE+'for lum in LUM:\n'); sys.argv = ['x', D, LA, EC, PA]; sortie = f'{V}-tout-{PA}'
else:
    SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pres.py'); s = open(SRC).read().replace('exec(compile(a+pose+', 'exec(compile(a+pose+REGLE+'); sys.argv = ['x', V, D, LA, EC]; sortie = f'{V}-pres-lampe'
NET_DE, NET_VERS = f'{D}/{sortie}.npy', f'{D}/{SC}-{V}-{PA}.npy'; __file__ = SRC; exec(compile(s, SRC, 'exec')); os.replace(NET_DE, NET_VERS)
