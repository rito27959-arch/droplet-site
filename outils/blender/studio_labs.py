# Le studio qui se reflète dans la goutte de Droplet Labs : rendu dans
# Blender (Cycles), panoramique équirectangulaire, JPEG en tons AgX.
#   python3 outils/blender/studio_labs.py labs/public/liquide/studio.jpg
# Des boîtes à lumière douces (dégradé du centre vers le bord), deux barres
# nettes, un anneau de petites lampes et deux touches de couleur : de quoi
# donner au liquide des reflets riches et des hautes lumières franches.
import sys, math, bpy

sortie = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 64
sc.render.resolution_x = 1536
sc.render.resolution_y = 768
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 90
sc.view_settings.view_transform = 'AgX'

monde = bpy.data.worlds.new('nuit')
monde.use_nodes = True
fond = monde.node_tree.nodes.get('Background')
fond.inputs[0].default_value = (0.004, 0.005, 0.008, 1)
fond.inputs[1].default_value = 1.0
sc.world = monde

def lampe(nom, pos, rot, taille, couleur, force, douce=True):
    bpy.ops.mesh.primitive_plane_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object
    o.name = nom
    o.scale = (taille[0], taille[1], 1)
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    nt = m.node_tree
    for x in list(nt.nodes):
        nt.nodes.remove(x)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*couleur, 1)
    s = nt.nodes.new('ShaderNodeOutputMaterial')
    if douce:
        # Une boîte à lumière : forte au centre, douce vers les bords.
        tc = nt.nodes.new('ShaderNodeTexCoord')
        g = nt.nodes.new('ShaderNodeTexGradient')
        g.gradient_type = 'SPHERICAL'
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Location'].default_value = (0.5, 0.5, 0)
        mp.inputs['Scale'].default_value = (1.6, 1.6, 1)
        nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
        # Recentrer : (uv - 0.5) * 2
        sub = nt.nodes.new('ShaderNodeVectorMath')
        sub.operation = 'SUBTRACT'
        sub.inputs[1].default_value = (0.5, 0.5, 0)
        mul = nt.nodes.new('ShaderNodeVectorMath')
        mul.operation = 'SCALE'
        mul.inputs['Scale'].default_value = 1.9
        nt.links.new(tc.outputs['UV'], sub.inputs[0])
        nt.links.new(sub.outputs[0], mul.inputs[0])
        nt.links.new(mul.outputs[0], g.inputs['Vector'])
        f = nt.nodes.new('ShaderNodeMath')
        f.operation = 'MULTIPLY'
        f.inputs[1].default_value = force
        p = nt.nodes.new('ShaderNodeMath')
        p.operation = 'POWER'
        p.inputs[1].default_value = 1.6
        nt.links.new(g.outputs['Fac'], p.inputs[0])
        nt.links.new(p.outputs[0], f.inputs[0])
        nt.links.new(f.outputs[0], e.inputs['Strength'])
    else:
        e.inputs['Strength'].default_value = force
    nt.links.new(e.outputs[0], s.inputs[0])
    o.data.materials.append(m)

# La grande boîte au-dessus, légèrement froide.
lampe('dessus', (0.6, 0.8, 5), (0, 0, math.radians(20)), (3.2, 2.2), (0.85, 0.92, 1.0), 9)
# Une boîte à gauche, chaude et douce.
lampe('gauche', (-5, 1, 1), (0, math.radians(90), 0), (3, 3.5), (1.0, 0.86, 0.72), 7)
# Deux barres nettes, hautes et fines : les reflets vifs.
lampe('barre1', (5, 1.8, 0.8), (0, math.radians(-90), 0), (6, 0.28), (1, 1, 1), 40, douce=False)
lampe('barre2', (3.5, -4, 0.5), (math.radians(90), 0, math.radians(35)), (5, 0.2), (1, 1, 1), 30, douce=False)
# Deux touches de couleur, basses : l'irisation trouve de quoi jouer.
lampe('cyan', (-2.5, -5, -0.6), (math.radians(90), 0, 0), (3.5, 1.2), (0.1, 0.75, 1.0), 9)
lampe('magenta', (3, 5, -0.8), (math.radians(-90), 0, 0), (3, 1), (1.0, 0.2, 0.6), 7)
# Un anneau de petites lampes à l'horizon.
for i in range(14):
    a = i / 14 * math.tau
    lampe(f'point{i}', (math.cos(a) * 7, math.sin(a) * 7, 0.3), (math.radians(90), 0, a + math.pi / 2), (0.25, 0.25), (1, 0.95, 0.9), 30, douce=False)
# Le sol : un sombre dégradé.
lampe('sol', (0, 0, -3), (0, 0, 0), (16, 16), (0.05, 0.06, 0.09), 0.35)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
cam.rotation_euler = (math.radians(90), 0, 0)
cam.data.type = 'PANO'
cam.data.panorama_type = 'EQUIRECTANGULAR'
sc.camera = cam
sc.render.filepath = sortie
bpy.ops.render.render(write_still=True)
print('ok', sortie)
