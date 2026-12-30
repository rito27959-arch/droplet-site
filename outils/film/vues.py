"""Le voyage de nuit : vues.py VUE FORMAT DOSSIER LARGEUR ECH. VUE : A (table, téléphone et portable), C (garde-corps, portable), B (mur de gauche et chaise), P (panorama du demi-tour, format K).
Relit veranda_scene.py sans le modifier, ajoute les objets des projets. Lampe et reste de ciel dans une seule image, comme « après la coupure ». Sortie : DOSSIER/VUE-FORMAT.npy (RVBA linéaire) et vues.json (caméras, écrans).
PYTHONPATH=/home/claude/outils/bpy313 nice -n 15 python3.13 vues.py …"""
import sys, os, json
N, V, D, L_, E_ = sys.argv[1:6]; os.environ.update(VUE='K' if N in 'BDP' else V, PREF='x-', MARGE='1'); SRC = '/home/claude/outils/scripts/veranda_scene.py'; s = open(SRC).read(); LARG = int(L_)
# (place, cap, site, champ vertical, rapport l/h) ; cap 0 = vers la ville, positif à droite.
Q = (-.35, -1.25, 1.50)
CAMV = {('A', 'M'): ((.10, -.36, 1.36), 51., -32., 68., .60), ('A', 'K'): ((.06, -.44, 1.38), 55., -33., 53., 16/9),
        ('C', 'M'): ((.92, 1.34, 1.31), 9., -6., 66., .60), ('C', 'K'): ((.84, 1.24, 1.27), 11., -3., 46., 16/9),
        ('B', 'M'): (Q, -63., -11., 70., .60), ('B', 'K'): (Q, -58., -10., 50., 16/9), ('D', 'M'): (Q, -61., -34., 27., .60), ('D', 'K'): (Q, -68., -32., 24., 16/9), ('P', 'K'): (Q, -110., -5., 80., 170/80)}
a, _ = s.split("for lum in LUM:\n    t0 = time.time()", 1); sys.argv = ['x', D, L_, E_, 'lampe']; __file__ = SRC; exec(compile(a, SRC, 'exec'))
OBJ = {}
def portable(n, x, y, z, rz):
    av = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=''+D+'/portable.glb'); nv = [o for o in bpy.data.objects if o not in av]; e = bpy.data.objects.new(n, None); C.objects.link(e)
    for o in nv:
        if o.parent is None: o.parent = e
    for o in nv:
        if o.name.startswith('Capot'): o.rotation_mode = 'XYZ'; o.rotation_euler = (math.radians(-107), 0, 0)      # ouvert
    e.location = (x, y, z); e.rotation_euler.z = math.radians(rz); return nv
def telephone(n, loc, rx, rz):
    av = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=R_+'sources-table/phone_plain.glb'); nv = [o for o in bpy.data.objects if o not in av]; e = bpy.data.objects.new(n, None); C.objects.link(e)
    for o in nv:
        if o.parent is None: o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, 0); o.parent = e
    e.location = loc; e.rotation_mode = 'XYZ'; e.rotation_euler = (math.radians(rx), 0, math.radians(rz)); return nv
nvA = portable('PortableA', 1.00, .10, ZT, -56); nvC = portable('PortableC', 1.02, 2.03, LISSE[3], -9)
CH = (-1.56, -.62, 62.); e_, ms = gltf('plastic_monobloc_chair_01', 'plastic_monobloc_chair_01_2k.gltf', (CH[0], CH[1], SOL), CH[2])
for o in ms: [setattr(p, 'use_smooth', True) for p in o.data.polygons]; o.modifiers.new('s', 'SUBSURF').render_levels = 1
bpy.context.view_layer.update(); f_ = Vector((math.sin(math.radians(CH[2])), -math.cos(math.radians(CH[2])), 0)); dg = bpy.context.evaluated_depsgraph_get()
def tombe(x, y, z): h = S.ray_cast(dg, Vector((x, y, z)), Vector((0, 0, -1))); return h[1].z
pp = Vector((CH[0], CH[1], 0))-f_*.045; za = tombe(pp.x, pp.y, SOL+.62); nvB = telephone('TelB', (pp.x, pp.y, za+.074), 72, CH[2])
fini = lambda o: [setattr(p, 'use_smooth', True) for p in o.data.polygons]
NOIR = pbr('Dalle', '#050607', .12)
for grp in (nvA, nvC, nvB):
    for o in grp:
        if o.type == 'MESH':
            fini(o)
            for i, m in enumerate(o.data.materials):
                if m and m.name.startswith('Ecran'): o.data.materials[i] = NOIR
bpy.context.view_layer.update()
def coins(o):                                                   # les quatre coins de la dalle, dans l'ordre de lecture : haut gauche, haut droit, bas gauche
    if o.data.uv_layers:
        uv = o.data.uv_layers[0].data; best = {}
        for l in o.data.loops:
            u = uv[l.index].uv; w = o.matrix_world @ o.data.vertices[l.vertex_index].co
            for n, c in (('hg', (0, 1)), ('hd', (1, 1)), ('bg', (0, 0))):
                k = (u[0]-c[0])**2+(u[1]-c[1])**2
                if n not in best or k < best[n][0]: best[n] = (k, w.copy())
        return [[round(q, 5) for q in best[n][1]] for n in ('hg', 'hd', 'bg')]
for n, grp in (('A', nvA), ('C', nvC), ('B', nvB)):
    for o in grp:
        if o.type == 'MESH' and any(m and m.name.startswith('Dalle') for m in o.data.materials) : OBJ[n] = dict(ecran=coins(o), boites=[[[round(q, 4) for q in (x.matrix_world @ Vector(c))] for c in x.bound_box] for x in grp if x.type == 'MESH'])
OBJ['chaise'] = [round(CH[0], 3), round(CH[1], 3), CH[2], round(za, 4)]
p, cap_, site, champ, rap = CAMV[N, V]; y_, p_ = math.radians(cap_), math.radians(site); cam.location = p; cam.rotation_euler = Vector((math.sin(y_)*math.cos(p_), math.cos(y_)*math.cos(p_), math.sin(p_))).to_track_quat('-Z', 'Y').to_euler(); cd.dof.use_dof = False
S.render.resolution_x = LARG; S.render.resolution_y = round(LARG/rap)
if N == 'P':
    cam.rotation_euler = Vector((math.sin(y_), math.cos(y_), 0)).to_track_quat('-Z', 'Y').to_euler(); cd.type = 'PANO'; t_ = cd if hasattr(cd, 'panorama_type') else cd.cycles
    t_.panorama_type = 'EQUIRECTANGULAR'; r_ = math.radians; t_.longitude_min, t_.longitude_max, t_.latitude_min, t_.latitude_max = r_(-85), r_(85), r_(-45), r_(35)
else: cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.lens = 18/math.tan(math.radians(champ/2))
J_ = f'{D}/vues.json'; J = json.load(open(J_)) if os.path.exists(J_) else {}; J[N+V] = dict(oeil=[p[0], p[2], -p[1]], cap=cap_, site=site, champ=champ, ratio=rap); J['objets'] = OBJ; json.dump(J, open(J_, 'w'))
if os.environ.get('CONSTRUIRE2'): sys.exit()
bg.inputs[1].default_value = .19; KA.outputs[0].default_value = 0; fl.hide_render = False
for k_, os_ in L.items():
    for o in os_: o.hide_render = k_ != 'lampe'
cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; cy.denoising_prefilter = 'ACCURATE'; cy.denoising_quality = 'HIGH'; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.adaptive_min_samples = 8
t0 = time.time(); F_ = f'{D}/{N}-{V}'; S.render.filepath = F_+'.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(F_+'.exr'); W2, H2 = im.size; q = np.empty(W2*H2*4, np.float32); im.pixels.foreach_get(q); assert np.isfinite(q).all() and q.max() > 0; np.save(F_+'.npy', q.reshape(H2, W2, 4)[::-1].clip(0, 6e4).astype(np.float16)); os.remove(F_+'.exr'); print('RENDU', N, V, W2, H2, E_, round(time.time()-t0, 1), flush=True)
