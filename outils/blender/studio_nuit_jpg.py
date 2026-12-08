# Le studio de nuit qui se reflète dans les éclats de verre : rendu dans
# Blender (Cycles), en panoramique équirectangulaire, enregistré en HDR.
#   python3 outils/blender/studio_nuit_jpg.py labs/public/liquide/studio.jpg  (version JPEG, tons compressés)
import sys, math, bpy

sortie = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 48
sc.render.resolution_x = 1024
sc.render.resolution_y = 512
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'

monde = bpy.data.worlds.new('nuit')
monde.use_nodes = True
fond = monde.node_tree.nodes.get('Background')
fond.inputs[0].default_value = (0.0, 0.0, 0.0, 1)
fond.inputs[1].default_value = 0.0
sc.world = monde

def boite(nom, pos, rot, taille, couleur, force):
    bpy.ops.mesh.primitive_plane_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object
    o.name = nom
    o.scale = (taille[0], taille[1], 1)
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    n = m.node_tree.nodes
    for x in list(n):
        n.remove(x)
    e = n.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*couleur, 1)
    e.inputs[1].default_value = force
    s = n.new('ShaderNodeOutputMaterial')
    m.node_tree.links.new(e.outputs[0], s.inputs[0])
    o.data.materials.append(m)
    return o

# Une grande boîte à lumière froide, en haut à gauche.
boite('froide', (-4, 3, 4), (math.radians(-45), math.radians(-35), 0), (5, 3), (0.35, 0.65, 1.0), 6)
# Une barre blanche, fine et haute, à droite : le reflet net sur la tranche.
boite('barre', (5, 1, 0.5), (0, math.radians(-90), 0), (6, 0.35), (1, 1, 1), 18)
# Une lueur bleue Droplet, face aux éclats.
boite('goutte', (0, -6, 0.5), (math.radians(90), 0, 0), (4, 2), (0.04, 0.4, 1.0), 5)
# Une touche chaude, basse et lointaine : la ville.
boite('ville', (-2, 6, -2.5), (math.radians(-80), 0, 0), (8, 0.6), (1.0, 0.55, 0.2), 2.5)
# Le sol : un dégradé à peine visible.
boite('sol', (0, 0, -3), (0, 0, 0), (14, 14), (0.02, 0.03, 0.05), 1)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
cam.rotation_euler = (math.radians(90), 0, 0)
cam.data.type = 'PANO'
cam.data.panorama_type = 'EQUIRECTANGULAR'
sc.camera = cam
sc.render.filepath = sortie
bpy.ops.render.render(write_still=True)
print('ok', sortie)
