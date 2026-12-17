# Equipamiento de gimnasio hecho con primitivas: grafito mate con detalles de oro, para que
# todas las ilustraciones compartan la misma estética.
import math
import bpy
from mathutils import Vector

_coll = None
M = {}


def materials():
    def principled(name, color, metallic=0.0, rough=0.5):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        p = m.node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (*color, 1)
        p.inputs['Metallic'].default_value = metallic
        p.inputs['Roughness'].default_value = rough
        return m
    M['frame'] = principled('Grafito', (0.055, 0.055, 0.06), 0.6, 0.38)
    M['pad'] = principled('Tapizado', (0.035, 0.034, 0.036), 0.0, 0.62)
    M['steel'] = principled('Acero', (0.55, 0.55, 0.57), 1.0, 0.25)
    M['plate'] = principled('Disco', (0.05, 0.05, 0.055), 0.2, 0.45)
    M['gold'] = principled('OroEquipo', (1.0, 0.64, 0.24), 1.0, 0.22)
    M['cable'] = principled('Cable', (0.02, 0.02, 0.02), 0.0, 0.5)
    M['rope'] = principled('Cuerda', (0.08, 0.075, 0.07), 0.0, 0.7)
    M['mat'] = principled('Colchoneta', (0.62, 0.6, 0.57), 0.0, 0.8)
    M['wall'] = principled('Pared', (0.93, 0.93, 0.92), 0.0, 0.7)
    return M


def collection():
    global _coll
    if _coll is None:
        _coll = bpy.data.collections.new('Equipo')
        bpy.context.scene.collection.children.link(_coll)
    return _coll


def _put(o, mat):
    for c in o.users_collection:
        c.objects.unlink(o)
    collection().objects.link(o)
    o.data.materials.append(M[mat])
    return o


def box(center, size, mat='frame', rot=(0, 0, 0), bevel=0.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    return _put(o, mat)


def rod(a, b, r, mat='frame', verts=24):
    """Cilindro de a a b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.active_object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    for p in o.data.polygons:
        p.use_smooth = True
    return _put(o, mat)


def disc(center, axis, r, thick, mat='plate'):
    axis = Vector(axis).normalized()
    return rod(Vector(center) - axis * thick / 2, Vector(center) + axis * thick / 2, r, mat, 48)


def ball(c, r, mat='gold'):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=c)
    o = bpy.context.active_object
    for p in o.data.polygons:
        p.use_smooth = True
    return _put(o, mat)


# ---------- Pesos libres ----------

def barbell(center, axis=(1, 0, 0), length=1.9, plate_r=0.2, plates=1):
    c, ax = Vector(center), Vector(axis).normalized()
    rod(c - ax * length / 2, c + ax * length / 2, 0.014, 'steel')
    for s in (-1, 1):
        rod(c + ax * s * 0.43, c + ax * s * 0.47, 0.025, 'steel')  # topes
        for k in range(plates):
            disc(c + ax * s * (0.52 + k * 0.05), ax, plate_r - k * 0.02, 0.045)


def ezbar(center, axis=(1, 0, 0), plate_r=0.12):
    c, ax = Vector(center), Vector(axis).normalized()
    # Barra Z: tramo central con dos quiebres suaves.
    pts = [c - ax * 0.6, c - ax * 0.3, c - ax * 0.17 + Vector((0, 0.025, 0)), c - ax * 0.06, c + ax * 0.06,
           c + ax * 0.17 + Vector((0, 0.025, 0)), c + ax * 0.3, c + ax * 0.6]
    for a, b in zip(pts, pts[1:]):
        rod(a, b, 0.013, 'steel')
    for s in (-1, 1):
        disc(c + ax * s * 0.42, ax, plate_r, 0.04)


def dumbbell(center, axis=(1, 0, 0), head_r=0.055):
    c, ax = Vector(center), Vector(axis).normalized()
    rod(c - ax * 0.09, c + ax * 0.09, 0.015, 'steel')
    for s in (-1, 1):
        disc(c + ax * s * 0.125, ax, head_r, 0.07, 'plate')


# ---------- Bancos y apoyos ----------

def bench(center, length=1.15, height=0.44, yaw=0.0):
    """Banco plano. center = centro de la superficie del asiento (z = altura)."""
    c = Vector(center)
    r = (0, 0, yaw)
    dx = Vector((math.cos(yaw), math.sin(yaw), 0))
    box(c - Vector((0, 0, 0.04)), (length, 0.29, 0.08), 'pad', r, 0.02)
    for s in (-1, 1):
        p = c + dx * s * (length / 2 - 0.12)
        rod(p - Vector((0, 0, 0.08)), Vector((p.x, p.y, 0.02)), 0.03)
        box((p.x, p.y, 0.02), (0.06, 0.42, 0.04), 'frame', r)


def incline_bench(seat_center, angle=40, yaw=0.0, back_len=0.85, seat_len=0.38, height=0.46):
    """Banco inclinado. El respaldo sube hacia -dirección (la cabeza queda atrás del asiento)."""
    c = Vector(seat_center)
    dx = Vector((math.cos(yaw), math.sin(yaw), 0))
    box(c - Vector((0, 0, 0.04)) + dx * 0.0, (seat_len, 0.29, 0.08), 'pad', (0, 0, yaw), 0.02)
    a = math.radians(angle)
    # El respaldo arranca en el borde trasero del asiento.
    base = c - dx * (seat_len / 2) + Vector((0, 0, 0.0))
    mid = base - dx * math.cos(a) * back_len / 2 + Vector((0, 0, math.sin(a) * back_len / 2))
    o = box(mid, (back_len, 0.29, 0.08), 'pad', (0, 0, 0), 0.02)
    o.rotation_euler = (0, a, yaw) if abs(yaw) < 1e-6 else (0, 0, 0)
    if abs(yaw) > 1e-6:
        o.rotation_mode = 'ZYX'
        o.rotation_euler = (0, a, yaw)
    # Patas
    rod(c - Vector((0, 0, 0.08)), Vector((c.x, c.y, 0.02)), 0.03)
    tail = base - dx * math.cos(a) * back_len * 0.8
    rod(Vector((tail.x, tail.y, 0.02)), base - dx * math.cos(a) * back_len * 0.5 + Vector((0, 0, math.sin(a) * back_len * 0.5 - 0.05)), 0.025)
    box(Vector((c.x, c.y, 0.02)) - dx * 0.3, (0.9, 0.06, 0.04), 'frame', (0, 0, yaw))


def mat_floor(center, size=(1.9, 0.65)):
    box((center[0], center[1], 0.008), (size[0], size[1], 0.016), 'mat', (0, 0, 0), 0.006)


def rack(center, width=1.2, height=1.9, depth=0.0):
    c = Vector(center)
    for s in (-1, 1):
        p = c + Vector((s * width / 2, 0, 0))
        rod(Vector((p.x, p.y, 0)), Vector((p.x, p.y, height)), 0.03)
        box((p.x, p.y, 0.02), (0.1, 0.6, 0.04))


# ---------- Barras y paralelas ----------

def pullup_bar(z, center=(0, 0), width=1.25, neutral=False):
    cx, cy = center
    for s in (-1, 1):
        rod((cx + s * width / 2, cy, 0), (cx + s * width / 2, cy, z + 0.12), 0.035)
    rod((cx - width / 2, cy, z), (cx + width / 2, cy, z), 0.016, 'steel')
    if neutral:
        # Agarres paralelos: dos barritas perpendiculares a la barra principal.
        for s in (-1, 1):
            x = cx + s * 0.13
            rod((x, cy - 0.12, z - 0.06), (x, cy + 0.12, z - 0.06), 0.015, 'steel')
            rod((x, cy, z), (x, cy, z - 0.06), 0.012, 'steel')


def dip_bars(center=(0, 0), height=1.25, gap=0.56, length=0.9):
    cx, cy = center
    for s in (-1, 1):
        x = cx + s * gap / 2
        rod((x, cy - length / 2, height), (x, cy + length / 2, height), 0.022, 'steel')
        for t in (-1, 1):
            rod((x, cy + t * length / 2, 0), (x, cy + t * length / 2, height), 0.03)


def parallettes(center=(0, 0), gap=0.5, height=0.2):
    cx, cy = center
    for s in (-1, 1):
        x = cx + s * gap / 2
        rod((x, cy - 0.22, height), (x, cy + 0.22, height), 0.018, 'steel')
        for t in (-1, 1):
            rod((x, cy + t * 0.2, 0), (x, cy + t * 0.2, height), 0.015)


def wall(x=None, y=None, w=3.0, h=2.6):
    if y is not None:
        box((0, y, h / 2), (w, 0.08, h), 'wall', (0, 0, 0), 0)
    else:
        box((x, 0, h / 2), (0.08, w, h), 'wall', (0, 0, 0), 0)


# ---------- Poleas ----------

def cable_column(base, pulley_z, toward, height=2.25):
    """Columna con polea a la altura pulley_z. Devuelve el punto de salida del cable."""
    b = Vector(base)
    rod((b.x, b.y, 0), (b.x, b.y, height), 0.05)
    box((b.x, b.y, 0.03), (0.5, 0.5, 0.06))
    box((b.x, b.y, height), (0.16, 0.16, 0.08))
    t = Vector(toward); t.z = 0; t.normalize()
    p = Vector((b.x, b.y, pulley_z)) + t * 0.09
    disc(p, Vector((-t.y, t.x, 0)), 0.045, 0.03, 'gold')
    return p


def cable(a, b):
    rod(a, b, 0.0045, 'cable', 8)


def rope_attachment(hands, apex):
    """Cuerda: dos tramos desde el gancho (apex) hasta cada mano."""
    for h in hands:
        rod(apex, h, 0.011, 'rope', 12)
        ball(h, 0.018, 'rope')
    ball(apex, 0.02, 'steel')


def handle(center, axis=(1, 0, 0), w=0.14):
    c, ax = Vector(center), Vector(axis).normalized()
    rod(c - ax * w / 2, c + ax * w / 2, 0.014, 'steel')


# ---------- Máquinas ----------

def seat(center, size=(0.4, 0.38, 0.08), yaw=0.0):
    c = Vector(center)
    box(c - Vector((0, 0, 0.04)), size, 'pad', (0, 0, yaw), 0.02)
    rod(c - Vector((0, 0, 0.08)), Vector((c.x, c.y, 0.03)), 0.035)
    box((c.x, c.y, 0.02), (0.6, 0.5, 0.04))


def backrest(bottom, top, width=0.36, thick=0.08):
    """Respaldo entre dos puntos (centro de la cara)."""
    a, b = Vector(bottom), Vector(top)
    d = b - a
    bpy.ops.mesh.primitive_cube_add(size=1, location=(a + b) / 2)
    o = bpy.context.active_object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.scale = (width, thick, d.length)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.02; bv.segments = 3
    return _put(o, 'pad')


def pad_roller(center, axis=(1, 0, 0), length=0.32, r=0.05):
    c, ax = Vector(center), Vector(axis).normalized()
    rod(c - ax * length / 2, c + ax * length / 2, r, 'pad', 32)


def frame_post(a, b, r=0.04):
    rod(a, b, r)


def smith(center, width=1.5, height=2.2, bar_z=1.45):
    c = Vector(center)
    for s in (-1, 1):
        x = c.x + s * width / 2
        rod((x, c.y, 0), (x, c.y, height), 0.04)
        rod((x - 0.04 * s, c.y, 0.05), (x - 0.04 * s, c.y, height - 0.05), 0.012, 'steel')
    rod((c.x - width / 2, c.y, height), (c.x + width / 2, c.y, height), 0.04)
    rod((c.x - width / 2 + 0.05, c.y, bar_z), (c.x + width / 2 - 0.05, c.y, bar_z), 0.016, 'steel')
    for s in (-1, 1):
        disc((c.x + s * 0.55, c.y, bar_z), (1, 0, 0), 0.18, 0.045)


def step_block(center, size=(0.6, 0.32, 0.12)):
    c = Vector(center)
    box((c.x, c.y, size[2] / 2), size, 'pad', (0, 0, 0), 0.015)
