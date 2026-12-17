# Renderiza las ilustraciones de ejercicios: dos cuadros (inicio y fin) con la misma cámara.
#   python render.py -- <clave> [<clave> ...] [--out DIR] [--fast]
import math, os, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import studio as st  # noqa: E402
import rig  # noqa: E402
import equip as eq  # noqa: E402
import poses  # noqa: E402

RES = (720, 480)


def scene(fast=False):
    st.reset()
    eq._coll = None
    sc = st.studio(res=RES, samples=24 if fast else 64)
    sc.view_settings.exposure = 0.85
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.85
    sc.cycles.max_bounces = 4
    eq.materials()
    marble = st.marble_material('MarmolFigura', gold_amount=0.12, scale=3.4, seed=0.7)
    nodes = marble.node_tree.nodes
    for n in nodes:
        if n.type == 'BSDF_PRINCIPLED' and n.inputs['Metallic'].default_value < 0.5:
            n.inputs['Subsurface Weight'].default_value = 0.15
    gold = st.gold_material('OroFigura')
    return sc, marble, gold


def bbox(objs):
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    bpy.context.view_layer.update()
    for o in objs:
        if o.type != 'MESH':
            continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    return lo, hi


def build_frame(spec, frame, fast):
    sc, marble, gold = scene(fast)
    spec['equip'](frame)
    pose = spec['pose'](frame)
    rig.build(pose, marble, gold)
    objs = [o for o in bpy.data.objects if o.name not in ('Ciclorama',) and o.type == 'MESH']
    return sc, objs


def place_camera(lo, hi, az, el, lens=50, margin=1.06):
    c = (lo + hi) / 2
    d = Vector((math.sin(math.radians(az)) * math.cos(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el))))
    fwd = -d
    right = fwd.cross(Vector((0, 0, 1))).normalized()
    up = right.cross(fwd).normalized()
    corners = [Vector((x, y, z)) for x in (lo.x, hi.x) for y in (lo.y, hi.y) for z in (lo.z, hi.z)]
    w = max(abs((p - c).dot(right)) for p in corners) * 2
    h = max(abs((p - c).dot(up)) for p in corners) * 2
    depth = max(abs((p - c).dot(fwd)) for p in corners)
    sensor = 36.0
    hfov = 2 * math.atan(sensor / 2 / lens)
    vfov = 2 * math.atan(sensor * RES[1] / RES[0] / 2 / lens)
    dist = max(w / 2 / math.tan(hfov / 2), h / 2 / math.tan(vfov / 2)) * margin + depth * 0.6
    cam = st.camera(loc=tuple(c + d * dist), target=tuple(c), lens=lens)
    cam.data.sensor_fit = 'HORIZONTAL'
    return cam


def render(key, out, fast=False):
    spec = poses.SPECS[key]
    # Encuadre común a los dos cuadros: se arma cada uno y se junta la caja.
    los, his = [], []
    for f in (0, 1):
        _, objs = build_frame(spec, f, fast)
        figure = [o for o in objs if o.users_collection[0].name.startswith('Maniqui')]
        eqp = [o for o in objs if o.users_collection[0].name == 'Equipo' and spec.get('frame_equipment', True)]
        lo, hi = bbox(figure + eqp)
        los.append(lo); his.append(hi)
    lo = Vector(map(min, *los)); hi = Vector(map(max, *his))
    lo.z = min(lo.z, 0.0)
    for f in (0, 1):
        sc, objs = build_frame(spec, f, fast)
        place_camera(lo, hi, spec.get('az', 60), spec.get('el', 10), spec.get('lens', 50), spec.get('margin', 1.06))
        sc.render.filepath = os.path.join(out, f'{key}-{f}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = os.path.join(HERE, 'out')
    if '--out' in argv:
        out = argv[argv.index('--out') + 1]
        argv = [a for a in argv if a not in ('--out', out)]
    fast = '--fast' in argv
    if '--res' in argv:
        w, h = argv[argv.index('--res') + 1].split('x')
        RES = (int(w), int(h))
        argv = [a for i, a in enumerate(argv) if a != '--res' and (i == 0 or argv[i - 1] != '--res')]
    keys = [a for a in argv if not a.startswith('--')] or list(poses.SPECS)
    os.makedirs(out, exist_ok=True)
    for k in keys:
        render(k, out, fast)
        print('LISTO', k, flush=True)
