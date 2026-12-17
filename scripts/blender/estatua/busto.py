# Prepara el busto de mármol (Poly Haven, CC0) para la app: centrado, a escala, texturas de 1024 px, GLB.
#   python busto.py -- <busto.gltf> <salida.glb>
import bpy, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
src, dst = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print('mallas', [(o.name, len(o.data.polygons)) for o in meshes])
# Caja total en el mundo
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
size = mx - mn
print('tamaño', tuple(round(v, 3) for v in size))
# Altura 1 m, base en z=0, centrado en x/y
s = 1.0 / size.z
for o in meshes:
    o.matrix_world = o.matrix_world.copy()
for o in bpy.context.scene.objects:
    if o.parent is None:
        o.location = (o.location - Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))) * s
        o.scale = o.scale * s
bpy.context.view_layer.update()
for img in bpy.data.images:
    if img.size[0] > 1024:
        img.scale(1024, 1024)
    print('imagen', img.name, tuple(img.size))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86, export_apply=True)
print('LISTO', dst)
