# Estrella de Propósito: ocho puntas en el plano, más una punta corta adelante y atrás.
import bpy, bmesh, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from studio import *

def build(seed=1.3):
    bm = bmesh.new()
    n = 8
    pts = []
    for i in range(2 * n):
        a = math.pi / 2 + i * math.pi / n  # empieza arriba
        if i % 2 == 0:
            k = i // 2
            r = 1.25 if k == 0 else (1.0 if k % 2 == 0 else 0.7)  # punta de arriba más larga
        else:
            r = 0.34
        pts.append(bm.verts.new((r * math.cos(a), 0, r * math.sin(a))))
    front = bm.verts.new((0, -0.5, 0))
    back = bm.verts.new((0, 0.5, 0))
    for i in range(2 * n):
        a, b = pts[i], pts[(i + 1) % (2 * n)]
        bm.faces.new((front, a, b))
        bm.faces.new((back, b, a))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('Estrella'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('Estrella', me); bpy.context.scene.collection.objects.link(o)
    bev = o.modifiers.new('Bisel', 'BEVEL'); bev.width = 0.012; bev.segments = 3; bev.limit_method = 'ANGLE'
    me.materials.append(marble_material(gold_amount=0.6, scale=2.6, seed=seed))
    return o

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    mode = argv[0] if argv else 'still'
    out = argv[1] if len(argv) > 1 else '/tmp/estrella.png'
    reset()
    studio(res=(384, 384) if mode == 'loop' else (512, 512), samples=40 if mode == 'loop' else 64, night='night' in argv)
    camera(loc=(0, -7.5, 1.9), target=(0, 0, 1.45), lens=72)
    root = bpy.data.objects.new('Raiz', None); bpy.context.scene.collection.objects.link(root)
    star = build(); star.parent = root; star.location = (0, 0, 0)
    root.location = (0, 0, 1.75)
    if mode == 'loop':
        float_loop(root, frames=96, height=0.1, turns=1.0)
        bpy.context.scene.render.filepath = out
        bpy.ops.render.render(animation=True)
    else:
        root.rotation_euler.z = math.radians(28)
        star.rotation_euler.x = math.radians(-8)
        bpy.context.scene.render.filepath = out
        bpy.ops.render.render(write_still=True)
