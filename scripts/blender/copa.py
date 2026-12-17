# Copa de Salud: torno (screw) + serpiente de oro en espiral.
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from studio import *

def lathe(name, prof, mat, steps=96):
    me = bpy.data.meshes.new(name)
    verts = [(r, 0, z) for r, z in prof]
    edges = [(i, i + 1) for i in range(len(prof) - 1)]
    me.from_pydata(verts, edges, []); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    s = o.modifiers.new('Torno', 'SCREW'); s.angle = math.tau; s.steps = steps; s.render_steps = steps
    s.use_merge_vertices = True; s.use_normal_calculate = True; s.use_smooth_shade = True
    sub = o.modifiers.new('Suave', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    me.materials.append(mat)
    return o

def build(seed=0.0):
    root = bpy.data.objects.new('Copa', None); bpy.context.scene.collection.objects.link(root)
    prof = [(0, 0), (0.52, 0), (0.56, 0.03), (0.56, 0.07), (0.50, 0.10), (0.44, 0.12), (0.43, 0.16),
            (0.34, 0.19), (0.24, 0.24), (0.15, 0.32), (0.11, 0.45), (0.10, 0.62), (0.11, 0.74),
            (0.17, 0.78), (0.18, 0.83), (0.12, 0.88), (0.10, 1.00), (0.12, 1.08), (0.20, 1.12),
            (0.36, 1.18), (0.52, 1.30), (0.63, 1.46), (0.69, 1.62), (0.71, 1.74), (0.70, 1.78),
            (0.665, 1.78), (0.65, 1.66), (0.60, 1.50), (0.50, 1.36), (0.34, 1.26), (0.15, 1.21), (0, 1.20)]
    cup = lathe('CopaMarmol', prof, marble_material(gold_amount=0.55, scale=2.2, seed=seed))
    cup.parent = root
    # Serpiente: hélice que sube por el tallo, se afina en la cola.
    cu = bpy.data.curves.new('Serpiente', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('NURBS'); n = 60
    sp.points.add(n - 1)
    for i in range(n):
        t = i / (n - 1)
        a = t * math.tau * 2.6
        z = 0.26 + t * 0.92
        r = 0.20 - 0.05 * math.sin(t * math.pi) + (0.06 if t > 0.92 else 0)
        sp.points[i].co = (r * math.cos(a), r * math.sin(a), z, 1)
        sp.points[i].radius = 0.35 + 0.65 * min(1, t * 3) * (1.25 if t > 0.94 else 1)
    sp.use_endpoint_u = True; sp.order_u = 4
    cu.bevel_depth = 0.05; cu.bevel_resolution = 6; cu.resolution_u = 24
    sn = bpy.data.objects.new('Serpiente', cu); bpy.context.scene.collection.objects.link(sn)
    cu.materials.append(gold_material()); sn.parent = root
    return root

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    mode = argv[0] if argv else 'still'
    out = argv[1] if len(argv) > 1 else '/tmp/copa.png'
    night = 'night' in argv
    reset()
    studio(res=(512, 512), samples=48 if mode == 'loop' else 96, night=night)
    camera(loc=(0, -7.5, 1.9), target=(0, 0, 1.45), lens=72)
    copa = build(); copa.location = (0, 0, 0.75)
    if mode == 'loop':
        float_loop(copa, frames=96, height=0.1, turns=1.0)
        bpy.context.scene.render.filepath = out
        bpy.ops.render.render(animation=True)
    else:
        bpy.context.scene.frame_set(1)
        bpy.context.scene.render.filepath = out
        bpy.ops.render.render(write_still=True)
