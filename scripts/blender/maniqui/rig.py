# Maniquí de artista en mármol con articulaciones de oro.
# Las poses se arman con cinemática inversa de dos huesos: se da dónde va la pelvis, hacia dónde
# mira el torso y dónde van manos y pies; codos y rodillas se calculan solos (con un "polo" que dice
# hacia dónde se doblan).
import math
import bpy
from mathutils import Vector, Matrix

# Proporciones (metros), figura de ~1,78 m.
L = dict(upper=0.29, fore=0.25, hand=0.085, thigh=0.43, shin=0.43, foot=0.21, heel=0.05,
         spine=0.50, neck=0.08, head=0.24, shoulder=0.19, hip=0.095)

V = lambda *a: Vector(a)


def norm(v):
    v = Vector(v)
    return v.normalized() if v.length > 1e-9 else Vector((0, 0, 1))


def two_bone(root, target, a, b, pole):
    """Codo/rodilla para una cadena de dos huesos que va de root hacia target."""
    root, target, pole = Vector(root), Vector(target), Vector(pole)
    d_vec = target - root
    d = max(abs(a - b) + 1e-3, min(a + b - 1e-4, d_vec.length))
    along = norm(d_vec)
    perp = pole - along * pole.dot(along)
    if perp.length < 1e-6:
        perp = Vector((0, 0, 1)) - along * along.z
    perp.normalize()
    cos_a = (a * a + d * d - b * b) / (2 * a * d)
    cos_a = max(-1, min(1, cos_a))
    sin_a = math.sqrt(1 - cos_a * cos_a)
    mid = root + along * (a * cos_a) + perp * (a * sin_a)
    end = root + along * d
    return mid, end


class Pose:
    """Una pose: posiciones de articulaciones en el mundo."""

    def __init__(self, pelvis, up=(0, 0, 1), fwd=(0, 1, 0), head_dir=None):
        self.pelvis = Vector(pelvis)
        up = norm(up)
        fwd = Vector(fwd)
        fwd = norm(fwd - up * fwd.dot(up))
        self.up, self.fwd = up, fwd
        self.right = norm(fwd.cross(up))
        self.j = {}
        p = self.pelvis
        self.j['pelvis'] = p
        self.j['chest'] = p + up * 0.32
        self.j['neck'] = p + up * L['spine']
        hd = norm(head_dir) if head_dir else up
        self.j['head'] = self.j['neck'] + hd * (L['neck'] + L['head'] * 0.5)
        self.head_dir = hd
        sh = p + up * (L['spine'] - 0.05)
        self.j['sh_r'] = sh + self.right * L['shoulder']
        self.j['sh_l'] = sh - self.right * L['shoulder']
        hp = p - up * 0.04
        self.j['hip_r'] = hp + self.right * L['hip']
        self.j['hip_l'] = hp - self.right * L['hip']

    # --- brazos ---
    def arm(self, side, hand, pole=None, hand_dir=None):
        """Mano (centro del agarre) en `hand`. El codo se dobla hacia `pole` (por defecto, atrás y afuera)."""
        s = 'r' if side == 'r' else 'l'
        sh = self.j['sh_' + s]
        out = self.right if s == 'r' else -self.right
        pole = Vector(pole) if pole is not None else (-self.fwd * 0.7 + out * 0.3 - self.up * 0.2)
        reach = L['fore'] + L['hand'] * 0.5
        elbow, grip = two_bone(sh, hand, L['upper'], reach, pole)
        fdir = norm(grip - elbow)
        wrist = elbow + fdir * L['fore']
        self.j['el_' + s], self.j['wr_' + s], self.j['hand_' + s] = elbow, wrist, grip
        self.j['hdir_' + s] = norm(hand_dir) if hand_dir is not None else fdir
        return self

    def arm_dir(self, side, direction, bend=0.0, pole=None):
        """Brazo apuntando en una dirección; bend en grados dobla el codo."""
        s = 'r' if side == 'r' else 'l'
        sh = self.j['sh_' + s]
        direction = norm(direction)
        reach = L['upper'] + L['fore'] + L['hand'] * 0.5
        if bend:
            # Distancia hombro-mano con el codo flexionado `bend` grados.
            a, b = L['upper'], L['fore'] + L['hand'] * 0.5
            th = math.radians(180 - bend)
            reach = math.sqrt(a * a + b * b - 2 * a * b * math.cos(th))
        return self.arm(side, sh + direction * reach, pole)

    # --- piernas ---
    def leg(self, side, ankle, pole=None, foot_dir=None, toe_down=0.0):
        """Tobillo en `ankle`. La rodilla va hacia `pole` (por defecto, adelante)."""
        s = 'r' if side == 'r' else 'l'
        hip = self.j['hip_' + s]
        pole = Vector(pole) if pole is not None else self.fwd
        knee, ank = two_bone(hip, ankle, L['thigh'], L['shin'], pole)
        fd = norm(foot_dir) if foot_dir is not None else self.fwd
        if toe_down:
            fd = norm(fd + Vector((0, 0, -math.tan(math.radians(toe_down)))))
        self.j['kn_' + s], self.j['an_' + s] = knee, ank
        self.j['toe_' + s] = ank + fd * L['foot'] + Vector((0, 0, -0.04))
        self.j['heel_' + s] = ank - fd * L['heel'] + Vector((0, 0, -0.05))
        return self

    def stand_legs(self, width=0.11, fwd_offset=0.0, floor=0.0, stagger=0.0):
        """Piernas paradas con los pies en el piso, debajo de la cadera. stagger adelanta el pie derecho."""
        f2 = Vector((self.fwd.x, self.fwd.y, 0))
        f2 = f2.normalized() if f2.length > 1e-6 else Vector((0, 1, 0))
        r2 = Vector((self.right.x, self.right.y, 0)).normalized()
        for s, sg in (('r', 1), ('l', -1)):
            base = Vector((self.pelvis.x, self.pelvis.y, 0)) + r2 * sg * width + f2 * (fwd_offset + (stagger if s == 'r' else -stagger))
            self.leg(s, Vector((base.x, base.y, floor + 0.08)), pole=f2, foot_dir=f2)
        return self


# ---------- Construcción ----------

def _ellipsoid(name, a, b, rx, ry, mat, coll):
    """Elipsoide entre a y b (eje largo), con radios rx/ry en el plano transversal."""
    a, b = Vector(a), Vector(b)
    mid = (a + b) / 2
    length = (b - a).length
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=mid)
    o = bpy.context.active_object
    o.name = name
    o.scale = (rx, ry, max(length / 2, 0.01))
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler() if length > 1e-6 else (0, 0, 0)
    _finish(o, mat, coll)
    return o


def _oriented_ellipsoid(name, center, size, z_axis, y_axis, mat, coll):
    z = norm(z_axis)
    y = Vector(y_axis)
    y = norm(y - z * y.dot(z))
    x = y.cross(z)
    m = Matrix((x, y, z)).transposed()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=18, radius=1, location=center)
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = m.to_euler()
    o.scale = size
    _finish(o, mat, coll)
    return o


def _ball(name, c, r, mat, coll):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=c)
    o = bpy.context.active_object
    o.name = name
    _finish(o, mat, coll)
    return o


def _finish(o, mat, coll):
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(mat)
    for c in o.users_collection:
        c.objects.unlink(o)
    coll.objects.link(o)


def build(pose, marble, gold, name='Maniqui'):
    coll = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    j = pose.j
    up, fwd, right = pose.up, pose.fwd, pose.right
    # Torso: pecho, abdomen y pelvis como volúmenes separados (maniquí clásico).
    _oriented_ellipsoid('pecho', j['pelvis'] + up * 0.34, (0.18, 0.115, 0.17), up, fwd, marble, coll)
    _oriented_ellipsoid('abdomen', j['pelvis'] + up * 0.16, (0.135, 0.095, 0.1), up, fwd, marble, coll)
    _oriented_ellipsoid('pelvis', j['pelvis'] - up * 0.0, (0.165, 0.105, 0.095), up, fwd, marble, coll)
    _ball('cintura', j['pelvis'] + up * 0.07, 0.07, gold, coll)
    # Cuello y cabeza.
    _ellipsoid('cuello', j['neck'] - up * 0.02, j['neck'] + pose.head_dir * L['neck'], 0.045, 0.045, marble, coll)
    _oriented_ellipsoid('cabeza', j['head'], (0.088, 0.105, 0.122), pose.head_dir, fwd if abs(pose.head_dir.dot(fwd)) < 0.9 else up, marble, coll)
    _ball('nuca', j['neck'], 0.042, gold, coll)
    for s in ('r', 'l'):
        if 'el_' + s in j:
            _ball('hombro_' + s, j['sh_' + s], 0.052, gold, coll)
            _ellipsoid('brazo_' + s, j['sh_' + s], j['el_' + s], 0.05, 0.05, marble, coll)
            _ball('codo_' + s, j['el_' + s], 0.038, gold, coll)
            _ellipsoid('antebrazo_' + s, j['el_' + s], j['wr_' + s], 0.04, 0.04, marble, coll)
            _ball('muneca_' + s, j['wr_' + s], 0.027, gold, coll)
            hd = j['hdir_' + s]
            _ellipsoid('mano_' + s, j['wr_' + s], j['wr_' + s] + hd * L['hand'], 0.036, 0.022, marble, coll)
        if 'kn_' + s in j:
            _ball('cadera_' + s, j['hip_' + s], 0.06, gold, coll)
            _ellipsoid('muslo_' + s, j['hip_' + s], j['kn_' + s], 0.07, 0.07, marble, coll)
            _ball('rodilla_' + s, j['kn_' + s], 0.048, gold, coll)
            _ellipsoid('pierna_' + s, j['kn_' + s], j['an_' + s], 0.052, 0.052, marble, coll)
            _ball('tobillo_' + s, j['an_' + s], 0.034, gold, coll)
            _ellipsoid('pie_' + s, j['heel_' + s], j['toe_' + s], 0.042, 0.03, marble, coll)
    return coll
