"""Le dernier cadre du film : la lampe seule, vue de la caméra d'arrivée. pres.py K|M DOSSIER LARGEUR ECH. Relit veranda_scene.py sans le modifier ; sortie DOSSIER/V-pres.npy, linéaire.
PYTHONPATH=/home/claude/outils/bpy313 python3.13. Pas de profondeur de champ ici : le site calcule la sienne."""
import sys, os
V, D, L_, E_ = sys.argv[1:5]; os.environ.update(VUE=V, PREF='pres-', MARGE='1'); SRC = '/home/claude/outils/scripts/veranda_scene.py'; s = open(SRC).read()
P = {'K': ((-.499, -1.055, 1.352), 13.1, -5.6, 41., 9/16), 'M': ((-.532, -1.105, 1.41), 2.3, -9.4, 60., 16/9)}[V]
a, b = s.split("for lum in LUM:\n    t0 = time.time()", 1)
pose = f'''
_y, _p = math.radians({P[1]}), math.radians({P[2]}); cam.location = {P[0]}; cam.rotation_euler = Vector((math.sin(_y)*math.cos(_p), math.cos(_y)*math.cos(_p), math.sin(_p))).to_track_quat('-Z', 'Y').to_euler()
cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.lens = 18/math.tan(math.radians({P[3]}/2))/1.08; cd.dof.use_dof = False; S.render.resolution_y = round(W*{P[4]}); bpy.context.view_layer.update(); print('FLAMME-PRES', [round(x, 3) for x in wc(S, cam, FL+Vector((0, 0, .02)))])
'''
sys.argv = ['x', D, L_, E_, 'lampe']; __file__ = SRC; exec(compile(a+pose+"for lum in LUM:\n    t0 = time.time()"+b, SRC, 'exec'))
