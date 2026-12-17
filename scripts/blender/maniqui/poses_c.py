# Poses de ejercicios del catálogo general (ver poses.py para la convención y poses_a/poses_b para ejemplos).
import math
from mathutils import Vector, Matrix
import equip as eq
from rig import Pose, L
from poses import spec, lerp

V = lambda *a: Vector(a)
SIDES = (('r', 1), ('l', -1))
UA = L['upper']                      # hombro -> codo
FA = L['fore'] + L['hand'] * 0.5     # codo -> centro de la mano


# =====================================================================
# Ayudas (copiadas/adaptadas de poses_a y poses_b)
# =====================================================================

def nrm(*a):
    v = Vector(a[0]) if len(a) == 1 else Vector(a)
    return v.normalized()


def tilt(deg):
    """Dirección 'arriba' del torso inclinada `deg` grados hacia adelante (+Y)."""
    a = math.radians(deg)
    return V(0, math.sin(a), math.cos(a))


def reach(elbow_deg):
    """Distancia hombro-centro de la mano con el codo a `elbow_deg` grados (180 = recto)."""
    a, b = UA, FA
    return math.sqrt(a * a + b * b - 2 * a * b * math.cos(math.radians(elbow_deg)))


def obox(center, xaxis, yaxis, size, mat='pad', bevel=0.012):
    """Caja orientada: ejes locales x, y (se ortogonaliza) y z = x × y; size en ese orden."""
    x = nrm(xaxis)
    y = Vector(yaxis)
    y = (y - x * y.dot(x)).normalized()
    z = x.cross(y)
    rot = Matrix((x, y, z)).transposed().to_euler()
    return eq.box(tuple(center), size, mat, tuple(rot), bevel)


def slab(a, b, normal, width=0.3, thick=0.07, mat='pad'):
    """Colchoneta/respaldo: a y b están sobre la cara de apoyo; el bloque crece hacia -normal."""
    a, b, n = Vector(a), Vector(b), nrm(normal)
    d = b - a
    c = (a + b) / 2 - n * (thick / 2)
    return obox(c, d, n, (d.length, thick, width), mat)


def pulley_pt(base, z, toward):
    t = Vector(toward)
    t.z = 0
    t.normalize()
    return V(base[0], base[1], z) + t * 0.09


def d_handle(grip, axis, toward, w=0.13):
    """Manija en D: barra de agarre centrada en la mano y triángulo hacia el cable. Devuelve el enganche."""
    g, ax = Vector(grip), nrm(axis)
    t = Vector(toward)
    t = t - ax * t.dot(ax)
    t = t.normalized() if t.length > 1e-6 else V(0, 0, 1)
    eq.handle(g, ax, w)
    apex = g + t * 0.1
    for s in (-1, 1):
        eq.rod(g + ax * s * (w / 2), apex, 0.007, 'steel')
    eq.ball(apex, 0.014, 'steel')
    return apex


def grip_axis(p, s, toward):
    """Eje de una manija sostenida por la mano s: perpendicular al antebrazo y al cable."""
    fa = p.j['hand_' + s] - p.j['el_' + s]
    ax = fa.cross(Vector(toward))
    if ax.length < 1e-4:
        ax = fa.cross(V(0, 0, 1))
    return ax.normalized()


def v_handle(p, toward):
    """Manija en V (agarre cerrado neutro): dos empuñaduras paralelas y un triángulo hacia el cable.
    Devuelve el enganche."""
    hr, hl = p.j['hand_r'], p.j['hand_l']
    mid = (hr + hl) / 2
    t = nrm(Vector(toward) - mid)
    apex = mid + t * 0.17
    for s in ('r', 'l'):
        h = p.j['hand_' + s]
        fa = h - p.j['el_' + s]
        ax = fa.cross(V(1, 0, 0))
        ax = ax.normalized() if ax.length > 1e-4 else V(0, 1, 0)
        eq.rod(h - ax * 0.065, h + ax * 0.065, 0.016, 'pad')          # empuñadura
        eq.rod(h - ax * 0.075, h + ax * 0.075, 0.009, 'steel')
        for e in (-1, 1):
            eq.rod(h + ax * e * 0.075, apex, 0.008, 'steel')
    eq.ball(apex, 0.016, 'steel')
    return apex


def dark_mat(center, size):
    """Colchoneta de ejercicio en grafito (mismo tapizado que los bancos), para que la figura resalte."""
    eq.box((center[0], center[1], 0.006), (size[0], size[1], 0.012), 'pad', (0, 0, 0), 0.004)


def arm_fk(p, s, upper_dir, fore_dir, hand_dir=None):
    """Brazo por direcciones: brazo (hombro->codo) y antebrazo (codo->mano). Devuelve la mano."""
    S = p.j['sh_' + s]
    E = S + nrm(upper_dir) * UA
    H = E + nrm(fore_dir) * FA
    p.arm(s, H, pole=E - (S + H) / 2, hand_dir=hand_dir)
    return H


def leg_fk(p, s, thigh_dir, shin_dir, foot_dir=None, toe_down=0.0):
    """Pierna por direcciones: muslo (cadera->rodilla) y pierna (rodilla->tobillo). Devuelve el tobillo."""
    Hp = p.j['hip_' + s]
    K = Hp + nrm(thigh_dir) * L['thigh']
    A = K + nrm(shin_dir) * L['shin']
    p.leg(s, A, pole=K - (Hp + A) / 2, foot_dir=foot_dir, toe_down=toe_down)
    return A


def leg_knee(p, s, knee, shin_dir, foot_dir=None, toe_down=0.0):
    """Pierna con la rodilla exactamente en `knee` (el muslo debe medir L['thigh'] hasta ahí)."""
    knee = Vector(knee)
    an = knee + nrm(shin_dir) * L['shin']
    hip = p.j['hip_' + s]
    ax = nrm(an - hip)
    pole = (knee - hip) - ax * (knee - hip).dot(ax)
    p.leg(s, an, pole=pole, foot_dir=foot_dir, toe_down=toe_down)
    return an


def flat_bench_y(y_center=-0.08, length=1.2, top=0.44):
    eq.bench((0, y_center, top), length=length, yaw=math.pi / 2)


def supine(py, pz, head_lift=0.15):
    """Acostado boca arriba a lo largo de Y (cabeza hacia -Y)."""
    return Pose(V(0, py, pz), up=(0, -1, 0), fwd=(0, 0, 1), head_dir=nrm(0, -1, head_lift))


# =====================================================================
# Pecho
# =====================================================================

@spec('press-mancuernas', az=55, el=22, margin=0.92)
def press_mancuernas(f):
    p = supine(0.28, 0.555)
    hands = {}
    for s, sg in SIDES:
        S = p.j['sh_' + s]
        if f == 0:
            h = S + V(sg * 0.21, 0.04, 0.10)
            p.arm(s, h, pole=V(sg * 0.7, 0.1, -1))
        else:
            h = S + V(sg * 0.03, 0.05, math.sqrt(reach(176) ** 2 - 0.03 ** 2 - 0.05 ** 2))
            p.arm(s, h, pole=V(sg * 0.7, 0.1, -0.6))
        hands[s] = h
        p.leg(s, V(sg * 0.24, 0.78, 0.09), pole=V(sg * 0.2, 0.3, 1))

    def equipment():
        flat_bench_y()
        for h in hands.values():
            eq.dumbbell(h, (1, 0, 0))
    return p, equipment


@spec('aperturas', az=32, el=30, margin=0.8)
def aperturas(f):
    p = supine(0.28, 0.555)
    hands = {}
    for s, sg in SIDES:
        S = p.j['sh_' + s]
        if f == 0:
            h = S + nrm(-sg * 0.19, 0.05, 1) * reach(162)
            p.arm(s, h, pole=V(sg, 0, 0.1))
        else:
            h = S + nrm(sg, 0.06, 0.16) * reach(150)
            p.arm(s, h, pole=V(0, 0.25, -1))
        hands[s] = h
        p.leg(s, V(sg * 0.24, 0.78, 0.09), pole=V(sg * 0.2, 0.3, 1))

    def equipment():
        flat_bench_y()
        for h in hands.values():
            eq.dumbbell(h, (0, 1, 0))
    return p, equipment


@spec('flexiones', az=74, el=18, lens=70, margin=0.92)
def flexiones(f):
    # Pies fijos en puntas; el cuerpo, recto, gira alrededor de ellos.
    A_y, A_z = -0.70, 0.25            # tobillos (en puntas de pie)
    zs = 0.555 if f == 0 else 0.255   # altura de la línea de hombros
    dist = 0.45 + 0.04 + L['thigh'] + L['shin'] - 0.005
    s_ = (zs - A_z) / dist
    up = V(0, math.sqrt(1 - s_ * s_), s_)
    smid = V(0, A_y, A_z) + up * dist
    p = Pose(smid - up * 0.45, up=up, fwd=(0, 0, -1), head_dir=nrm(up + V(0, 0, -0.2)))
    hy = A_y + 1.27
    for s, sg in SIDES:
        h = V(sg * 0.27, hy, -0.012)
        if f == 0:
            p.arm(s, h, pole=V(sg * 0.5, -1, 0.2), hand_dir=(sg * 0.15, 1, -0.05))
        else:
            p.arm(s, h, pole=V(sg * 0.8, -0.8, 1), hand_dir=(sg * 0.15, 1, -0.05))
        p.leg(s, V(sg * 0.10, A_y, A_z), pole=V(0, 0, -1), foot_dir=(0, -0.3, -1))

    def equipment():
        dark_mat((0, -0.1), (0.75, 1.9))
    return p, equipment


# =====================================================================
# Brazos
# =====================================================================

def _standing():
    p = Pose((0, 0, 0.97))
    p.stand_legs(width=0.12)
    return p


@spec('curl-mancuernas', az=30, el=8, margin=0.92)
def curl_mancuernas(f):
    p = _standing()
    hands, axes = {}, {}
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + nrm(sg * 0.12, 0.08, -1) * reach(172)
            p.arm(s, h, pole=V(sg * 0.2, -1, 0))
            axes[s] = V(0, 1, 0)                      # palmas hacia los muslos
        else:
            h = V(sg * 0.23, 0.21, 1.33)
            p.arm(s, h, pole=V(sg * 0.15, -0.3, -1))
            axes[s] = V(1, 0, 0)                      # supinado: palmas hacia arriba/atrás
        hands[s] = h

    def equipment():
        for s, _ in SIDES:
            eq.dumbbell(hands[s], axes[s])
    return p, equipment


@spec('curl-martillo', az=30, el=8, margin=0.92)
def curl_martillo(f):
    p = _standing()
    hands, axes = {}, {}
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + nrm(sg * 0.12, 0.08, -1) * reach(172)
            p.arm(s, h, pole=V(sg * 0.2, -1, 0))
            axes[s] = V(0, 1, 0)
        else:
            h = V(sg * 0.23, 0.21, 1.33)
            p.arm(s, h, pole=V(sg * 0.15, -0.3, -1))
            e = (p.j['hand_' + s] - p.j['el_' + s]).normalized()
            n = V(0, 0, -1).cross(e).normalized()
            axes[s] = n.cross(e)                       # neutro: perpendicular al antebrazo, en el plano sagital
        hands[s] = h

    def equipment():
        for s, _ in SIDES:
            eq.dumbbell(hands[s], axes[s])
    return p, equipment


# =====================================================================
# Abdomen
# =====================================================================

@spec('crunch', az=80, el=18, lens=70, margin=0.93)
def crunch(f):
    py = 0.30
    a = math.radians(0 if f == 0 else 28)
    up = V(0, -math.cos(a), math.sin(a))
    fw = V(0, math.sin(a), math.cos(a))
    pz = 0.122 if f == 0 else 0.125
    hd = nrm(up + fw * (0.25 if f == 0 else 0.55))
    p = Pose(V(0, py, pz), up=up, fwd=fw, head_dir=hd)
    head = p.j['head']
    for s, sg in SIDES:
        h = head - hd * 0.02 - fw * 0.075 + p.right * sg * 0.075
        p.arm(s, h, pole=p.right * sg + up * 0.2, hand_dir=nrm(-fw * 0.2 + p.right * -sg + hd * 0.3))
        p.leg(s, V(sg * 0.14, py + 0.66, 0.095), pole=V(0, 0.2, 1), foot_dir=(0, 1, 0))

    def equipment():
        dark_mat((0, py + 0.08), (0.75, 1.75))
    return p, equipment


# =====================================================================
# Pecho en polea
# =====================================================================

@spec('cruce-poleas', az=34, el=10, margin=0.96)
def cruce_poleas(f):
    up = nrm(0, 0.28, 1)                      # torso apenas inclinado hacia adelante
    p = Pose((0, 0, 0.95), up=up, fwd=(0, 1, 0), head_dir=nrm(up + V(0, 0.12, 0)))
    p.stand_legs(width=0.12, stagger=0.17)
    pz = 2.02
    pul, grips, bases = {}, {}, {}
    for s, sg in SIDES:
        bases[s] = V(sg * 1.0, -0.22, 0)
        pul[s] = pulley_pt(bases[s], pz, (-sg, 0.2, 0))
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + nrm(pul[s] - sh) * reach(160)
            p.arm(s, h, pole=V(sg * 0.1, -0.2, -1))
        else:
            h = sh + nrm(-sg * 0.25, 0.47, -0.75) * reach(150)
            p.arm(s, h, pole=V(sg, -0.35, 0.15))
        grips[s] = h

    def equipment():
        for s, sg in SIDES:
            eq.cable_column(bases[s], pz, (-sg, 0.2, 0), height=2.25)
            to = pul[s] - grips[s]
            apex = d_handle(grips[s], grip_axis(p, s, to), to)
            eq.cable(pul[s], apex)
    return p, equipment


# =====================================================================
# Espalda
# =====================================================================

@spec('dominadas-supinas', az=38, el=8, margin=1.03)
def dominadas_supinas(f):
    BZ = 2.22
    hx = 0.20                                   # agarre al ancho de hombros
    if f == 0:
        up = V(0, 0, 1)
        P = V(0, -0.02, BZ - math.sqrt(reach(177) ** 2 - (hx - 0.19) ** 2 - 0.02 ** 2) - 0.45)
        hd = up
    else:
        up = nrm(0, -0.12, 1)
        P = V(0, -0.13, BZ - 0.555)
        hd = nrm(0, 0.06, 1)
    p = Pose(P, up, (0, 1, 0), head_dir=hd)
    for s, sg in SIDES:
        h = V(sg * hx, 0, BZ)
        if f == 0:
            p.arm(s, h, pole=V(sg * 0.2, 0.5, -1), hand_dir=(0, 0, 1))
            p.leg(s, p.j['hip_' + s] + nrm(0, 0.04, -1) * 0.85, pole=V(0, 1, 0), foot_dir=(0, 1, 0), toe_down=35)
        else:
            p.arm(s, h, pole=V(sg * 0.2, 0.8, -1), hand_dir=(0, 0, 1))
            leg_fk(p, s, (0, 0.2, -1), (0, -0.25, -1), foot_dir=(0, 1, 0), toe_down=35)

    def equipment():
        eq.pullup_bar(BZ, (0, 0), 1.25)
    return p, equipment


def lat_machine(pad_c, seat_z, pul, fy=0.80, top=2.16):
    """Estructura de la polea alta (igual que jalón al pecho)."""
    eq.seat(V(0, 0.04, seat_z), size=(0.42, 0.40, 0.08))
    eq.rod((0, fy, 0), (0, fy, top), 0.055)
    eq.box((0, fy, 0.03), (0.55, 0.5, 0.06))
    eq.box((0, (fy + pul.y) / 2 - 0.02, top), (0.12, fy - pul.y + 0.2, 0.1), 'frame', (0, 0, 0), 0.02)
    eq.disc(pul, (1, 0, 0), 0.06, 0.035, 'gold')
    eq.disc(V(0, fy - 0.08, top - 0.07), (1, 0, 0), 0.05, 0.03, 'gold')
    eq.box((0, fy + 0.16, 0.75), (0.34, 0.16, 1.2), 'frame', (0, 0, 0), 0.02)
    eq.box((0, (0.04 + fy) / 2, 0.02), (0.07, fy - 0.04 + 0.07, 0.04))
    eq.rod(V(-0.28, pad_c.y, pad_c.z), V(0.28, pad_c.y, pad_c.z), 0.016, 'steel')
    for sg in (1, -1):
        eq.pad_roller(V(sg * 0.14, pad_c.y, pad_c.z), (1, 0, 0), length=0.2, r=0.055)
    eq.rod(V(0, pad_c.y, pad_c.z), V(0, fy, pad_c.z), 0.03)


@spec('jalon-cerrado', az=74, el=8, margin=1.04)
def jalon_cerrado(f):
    seat_z = 0.48
    pel = V(0, 0, seat_z + 0.10)
    up = nrm(0, -0.14, 1) if f == 0 else nrm(0, -0.32, 1)
    p = Pose(pel, up=up, fwd=(0, 1, 0), head_dir=nrm(up + V(0, 0.2, 0.25)) if f == 1 else nrm(0, -0.2, 1))
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.13, 0.50, 0.08), pole=V(0, 0.5, 1))
    for s, sg in SIDES:
        S = p.j['sh_' + s]
        if f == 0:
            dx, dy = S.x - sg * 0.065, 0.22
            h = V(sg * 0.065, S.y + dy, S.z + math.sqrt(reach(174) ** 2 - dx * dx - dy * dy))
            p.arm(s, h, pole=V(sg * 1, 0.1, 0.1))
        else:
            chest = pel + p.up * 0.40 + p.fwd * 0.17
            h = V(sg * 0.065, chest.y, chest.z)
            p.arm(s, h, pole=V(sg * 0.5, -0.1, -1))
    # Rodillos sobre los muslos (con la pose fija de las piernas).
    q = Pose(pel, up=nrm(0, -0.05, 1), fwd=(0, 1, 0))
    for s, sg in SIDES:
        q.leg(s, V(sg * 0.13, 0.50, 0.08), pole=V(0, 0.5, 1))
    th = q.j['hip_r'] + (q.j['kn_r'] - q.j['hip_r']) * 0.72
    pad_c = V(0, th.y, th.z + 0.07 + 0.055)
    pul = V(0, 0.02, 2.16 - 0.07)

    def equipment():
        lat_machine(pad_c, seat_z, pul)
        apex = v_handle(p, pul)
        eq.cable(apex, pul - V(0, 0, 0.06))
    return p, equipment


@spec('remo-polea', az=68, el=12, margin=1.05)
def remo_polea(f):
    seat_z = 0.42
    up = tilt(7 if f == 0 else -5)
    P = V(0, 0, seat_z + 0.10)
    p = Pose(P, up=up, fwd=(0, 1, 0), head_dir=nrm(up + V(0, 0.08, 0)))
    fy = 0.78                                     # tobillos sobre la plataforma
    foot_dir = nrm(0, 0.16, 1)
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.13, fy, 0.30), pole=V(0, 0.3, 1), foot_dir=foot_dir)
    for s, sg in SIDES:
        S = p.j['sh_' + s]
        if f == 0:
            h = S + nrm(-sg * 0.21, 1, -0.42) * reach(172)
            p.arm(s, h, pole=V(sg * 0.6, -0.2, -1))
        else:
            nav = P + p.up * 0.18 + p.fwd * 0.17
            h = V(sg * 0.06, nav.y, nav.z)
            p.arm(s, h, pole=V(sg * 0.45, -1, -0.15))
    base = V(0, 1.24, 0)
    pz = 0.52
    pul = pulley_pt(base, pz, (0, -1, 0))

    def equipment():
        # Banco largo y bajo con su riel hasta la columna.
        slab(V(0, -0.42, seat_z), V(0, 0.22, seat_z), (0, 0, 1), 0.34, 0.08)
        for y in (-0.3, 0.12):
            eq.rod((0, y, seat_z - 0.08), (0, y, 0.035), 0.035)
        y0, y1 = -0.40, base.y - 0.25
        eq.box((0, (y0 + y1) / 2, 0.018), (0.1, y1 - y0, 0.036))
        eq.box((0, -0.34, 0.025), (0.45, 0.07, 0.05))
        # Plataformas para los pies (dos, con el cable pasando por el medio).
        for s, sg in SIDES:
            a = V(sg * 0.14, fy + 0.065, 0.10)
            slab(a, a + foot_dir * 0.36, V(0, -1, 0.16), 0.17, 0.045, 'frame')
            eq.rod(V(sg * 0.14, fy + 0.12, 0.05), V(sg * 0.14, fy + 0.12, 0.30), 0.025)
        eq.box((0, fy + 0.12, 0.03), (0.5, 0.12, 0.06))
        eq.cable_column(base, pz, (0, -1, 0), height=1.25)
        apex = v_handle(p, pul)
        eq.cable(apex, pul)
    return p, equipment


@spec('remo-barra', az=38, el=20, margin=0.7)
def remo_barra(f):
    shin_a, thigh_a, torso_a = 13, 44, 52
    knee = V(0, L['shin'] * math.sin(math.radians(shin_a)), 0.08 + L['shin'] * math.cos(math.radians(shin_a)))
    hipc = knee + V(0, -L['thigh'] * math.sin(math.radians(thigh_a)), L['thigh'] * math.cos(math.radians(thigh_a)))
    up = tilt(torso_a)
    P = V(0, hipc.y, hipc.z) + up * 0.04
    fw = nrm(V(0, 1, 0) - up * up.y)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.45))
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.14, 0, 0.08), pole=V(sg * 0.1, 1, 0), foot_dir=(sg * 0.1, 1, 0))
    sh = p.j['sh_r']
    if f == 0:
        by = sh.y + 0.03
        bar = V(0, by, sh.z - math.sqrt(reach(177) ** 2 - 0.06 ** 2 - 0.03 ** 2))
    else:
        bar = P + up * 0.17 + fw * 0.15
    for s, sg in SIDES:
        p.arm(s, V(sg * 0.25, bar.y, bar.z), pole=V(sg * 0.3, -0.2, -1) if f == 0 else V(sg * 0.35, -0.7, 1))

    def equipment():
        eq.barbell(bar)
    return p, equipment


@spec('peso-muerto', az=38, el=12, margin=0.9)
def peso_muerto(f):
    if f == 0:
        bar = V(0, 0.11, 0.20)                       # discos apoyados en el piso, sobre el medio del pie
        sh = V(0, 0.14, 0)
        sh.z = bar.z + math.sqrt(reach(178) ** 2 - 0.05 ** 2 - 0.03 ** 2)
        phi = math.radians(58)
        up = V(0, math.sin(phi), math.cos(phi))
        P = sh - up * 0.45
        fw = nrm(V(0, 1, 0) - up * up.y)
        p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.35))
    else:
        up = nrm(0, -0.03, 1)
        p = Pose(V(0, 0.0, 0.965), up, (0, 1, 0))
        shr = p.j['sh_r']
        bar = V(0, 0.115, shr.z - math.sqrt(reach(177) ** 2 - 0.05 ** 2 - (0.115 - shr.y) ** 2))
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.13, 0, 0.08), pole=V(sg * 0.15, 1, 0), foot_dir=(sg * 0.08, 1, 0))
        p.arm(s, V(sg * 0.24, bar.y, bar.z), pole=V(sg * 0.3, -1, 0))

    def equipment():
        eq.barbell(bar)
    return p, equipment


# =====================================================================
# Piernas
# =====================================================================

def squat_bottom(ank_x=0.17, shin_deg=32, thigh_up_deg=5, torso_deg=40):
    """Pelvis para el fondo de una sentadilla con los tobillos en (±ank_x, 0, 0.08)."""
    b = math.radians(shin_deg)
    knee = V(ank_x + 0.04, 0.43 * math.sin(b), 0.08 + 0.43 * math.cos(b))
    dx = knee.x - L['hip']
    yz = math.sqrt(L['thigh'] ** 2 - dx * dx)
    t = math.radians(thigh_up_deg)
    hip = V(L['hip'], knee.y - yz * math.cos(t), knee.z + yz * math.sin(t))
    up = tilt(torso_deg)
    return V(0, hip.y, hip.z) + up * 0.04, up


@spec('sentadilla-goblet', az=28, el=12, lens=70, margin=0.95)
def sentadilla_goblet(f):
    if f == 0:
        P, up = V(0, 0, 0.965), V(0, 0, 1)
    else:
        P, up = squat_bottom(ank_x=0.19, shin_deg=36, thigh_up_deg=-10, torso_deg=24)
    fw = nrm(V(0, 1, 0) - up * up.y)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.08))
    # Manos ahuecadas bajo el disco de arriba; codos abajo (en el fondo, por dentro de las rodillas).
    H = P + up * 0.36 + fw * 0.245 if f == 0 else P + up * 0.45 + fw * 0.215
    C = H - V(0, 0, 0.075)                        # centro de la mancuerna, vertical contra el pecho
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.19, 0, 0.08), pole=V(sg * 0.45, 1, 0.1), foot_dir=(sg * 0.3, 1, 0))
        p.arm(s, H + p.right * sg * 0.05, pole=V(sg * 0.14, -0.05, -1), hand_dir=nrm(-sg * 0.6, 0.2, 0.6))

    def equipment():
        eq.dumbbell(C, (0, 0, 1))
    return p, equipment


def hang_dumbbells(p, sides=SIDES):
    """Mancuernas colgando a los costados (agarre neutro). Devuelve las manos."""
    hands = {}
    for s, sg in sides:
        sh = p.j['sh_' + s]
        h = sh + nrm(V(sg * 0.1, 0.02, 0) - p.up) * reach(174)
        p.arm(s, h, pole=V(sg * 0.2, -1, 0))
        hands[s] = h
    return hands


@spec('estocadas', az=74, el=9, margin=0.92)
def estocadas(f):
    if f == 0:
        p = Pose((0, 0, 0.965), (0, 0, 1), (0, 1, 0))
        p.stand_legs(width=0.11)
    else:
        hz = 0.53
        knee = V(0.12, 0.92, 0.08 + L['shin'])                  # tibia delantera vertical
        hy = knee.y - math.sqrt(L['thigh'] ** 2 - (knee.x - L['hip']) ** 2 - (knee.z - hz) ** 2)
        up = tilt(4)
        p = Pose(V(0, hy, hz) + up * 0.04, up, (0, 1, 0), head_dir=(0, 0.04, 1))
        leg_knee(p, 'r', knee, (0, 0, -1), foot_dir=(0, 1, 0))
        p.leg('l', V(-0.11, 0.0, 0.19), pole=V(0, 0.5, -1), foot_dir=nrm(0, 1, -0.9))
    hands = hang_dumbbells(p)

    def equipment():
        for h in hands.values():
            eq.dumbbell(h, (0, 1, 0))
    return p, equipment


@spec('bulgaras', az=68, el=10, margin=0.92)
def bulgaras(f):
    fa = V(0.12, 0.30, 0.08)                     # tobillo delantero
    ra = V(-0.11, -0.48, 0.515)                  # tobillo trasero: empeine apoyado en el banco
    ye = ra.y - 0.03                             # borde delantero del banco
    if f == 0:
        up = tilt(3)
        hy = 0.10
        hz = fa.z + math.sqrt(0.85 ** 2 - (fa.y - hy) ** 2 - (fa.x - L['hip']) ** 2)
        P = V(0, hy, hz) + up * 0.04
        p = Pose(P, up, (0, 1, 0))
        p.leg('r', fa, pole=V(0, 1, 0), foot_dir=(0, 1, 0))
    else:
        up = tilt(12)
        knee = fa + nrm(0, math.sin(math.radians(15)), math.cos(math.radians(15))) * L['shin']
        hz = knee.z + 0.02
        hy = knee.y - math.sqrt(L['thigh'] ** 2 - (knee.x - L['hip']) ** 2 - (knee.z - hz) ** 2)
        P = V(0, hy, hz) + up * 0.04
        p = Pose(P, up, (0, 1, 0), head_dir=nrm(up + V(0, 0.1, 0)))
        leg_knee(p, 'r', knee, fa - knee, foot_dir=(0, 1, 0))
    p.leg('l', ra, pole=V(0, 0.25, -1), foot_dir=nrm(0, -1, -0.15))
    hands = hang_dumbbells(p)

    def equipment():
        eq.bench((-0.05, ye - 0.145, 0.44), length=1.0)
        for h in hands.values():
            eq.dumbbell(h, (0, 1, 0))
    return p, equipment


@spec('hip-thrust', az=33, el=24, margin=0.85)
def hip_thrust(f):
    top = 0.41
    yb = -0.35
    ye = yb + 0.145                              # borde del banco donde apoya la espalda alta
    a = math.radians(55 if f == 0 else 0)
    up = V(0, -math.cos(a), math.sin(a))
    fw = V(0, math.sin(a), math.cos(a))
    P = V(0, ye, top + 0.01) - up * 0.40 + fw * 0.115
    p = Pose(P, up, fw, head_dir=nrm(up + fw * (0.25 if f == 0 else 0.45)))
    ay = ye + 0.40 + 0.04 + L['thigh']           # tobillos: tibias verticales arriba
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.15, ay, 0.08), pole=V(sg * 0.15, 0, 1), foot_dir=(sg * 0.1, 1, 0))
    bar = P - up * 0.02 + fw * 0.128
    for s, sg in SIDES:
        p.arm(s, V(sg * 0.30, bar.y, bar.z), pole=V(sg, 0, -0.5))

    def equipment():
        eq.bench((0, yb, top), length=1.1)
        eq.barbell(bar)
    return p, equipment


@spec('gemelos-pie', az=74, el=9, margin=1.02)
def gemelos_pie(f):
    yb = 0.06                                   # línea de la planta del antepié sobre el borde del escalón
    td = -24 if f == 0 else 42                  # 0: talón abajo; 1: en puntas
    fd = nrm(V(0, 1, -math.tan(math.radians(td))))
    an_y = yb - fd.y * 0.15
    an_z = 0.15 - fd.z * 0.15 + 0.04
    P = V(0, an_y + 0.01, an_z + 0.895)
    p = Pose(P, (0, 0, 1), head_dir=(0, 0.05, 1))
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.12, an_y, an_z), pole=V(0, 1, 0), foot_dir=(0, 1, 0), toe_down=td)
    post = V(-0.46, 0.34, 0)
    p.arm('l', V(post.x + 0.045, post.y - 0.02, 1.22), pole=V(-0.5, -0.6, -0.6))
    hands = hang_dumbbells(p, (('r', 1),))

    def equipment():
        eq.step_block((0, yb + 0.12, 0), size=(0.6, 0.32, 0.12))
        eq.rod(post, V(post.x, post.y, 1.45), 0.035)
        eq.box(V(post.x, post.y, 0.02), (0.38, 0.38, 0.04))
        eq.ball(V(post.x, post.y, 1.46), 0.042, 'gold')
        eq.dumbbell(hands['r'], (0, 1, 0))
    return p, equipment


@spec('abductores', az=18, el=22, margin=0.98)
def abductores(f):
    up = nrm(0, -0.22, 1)
    seat_z = 0.53
    P = V(0, -0.05, seat_z + 0.095)
    p = Pose(P, up, (0, 1, 0), head_dir=(0, 0.1, 1))
    fw = p.fwd
    spread = math.radians(3 if f == 0 else 34)
    pads = {}
    for s, sg in SIDES:
        hip = p.j['hip_' + s]
        td = V(sg * math.sin(spread), math.cos(spread), 0)
        k = hip + td * L['thigh']
        leg_knee(p, s, k, V(sg * 0.04, 0.12, -1), foot_dir=V(sg * 0.15, 1, 0))
        lat = V(sg * math.cos(spread), -math.sin(spread), 0)      # cara externa del muslo
        pads[s] = (k + lat * 0.078 - td * 0.03, td, lat)
        p.arm(s, P + V(sg * 0.33, 0.12, -0.08), pole=V(sg * 0.5, -0.5, 0))

    def equipment():
        slab(V(0, P.y - 0.16, seat_z), V(0, P.y + 0.24, seat_z), (0, 0, 1), 0.46, 0.08)
        slab(P - fw * 0.11 - up * 0.05, P - fw * 0.11 + up * 0.75, fw, 0.42, 0.08)
        eq.rod((0, P.y, seat_z - 0.08), (0, P.y, 0.04), 0.045)
        bk = P - fw * 0.2 + up * 0.45
        eq.rod(bk, V(0, bk.y, 0.04), 0.035)
        eq.box((0, 0.1, 0.02), (1.1, 1.0, 0.04))
        for s, sg in SIDES:
            h = p.j['hand_' + s]
            eq.rod(h - V(0, 0.07, 0), h + V(0, 0.07, 0), 0.016, 'steel')
            eq.rod(h - V(0, 0.07, 0), V(h.x, h.y - 0.07, seat_z - 0.04), 0.018)
            # Brazo móvil: pivote vertical bajo el asiento y almohadilla en la cara externa de la rodilla.
            c, td, lat = pads[s]
            obox(c - V(0, 0, 0.01), td, lat, (0.17, 0.045, 0.15), 'pad', 0.012)
            piv = V(sg * 0.07, P.y + 0.2, seat_z - 0.14)
            eq.disc(piv, (0, 0, 1), 0.05, 0.05, 'gold')
            under = V(c.x, c.y, seat_z - 0.14) + lat * 0.035
            eq.rod(piv, under, 0.025)
            eq.rod(under, c + lat * 0.035 - V(0, 0, 0.06), 0.022)
            an = p.j['an_' + s]
            peg = V(an.x, an.y + 0.02, 0.06)
            eq.rod(V(peg.x - sg * 0.03, P.y + 0.2, 0.06), peg + V(-sg * 0.04, 0, 0), 0.018)
            eq.rod(V(peg.x - sg * 0.03, P.y + 0.2, 0.06), V(sg * 0.07, P.y + 0.2, 0.06), 0.018)
            obox(peg + V(0, 0.02, -0.01), (1, 0, 0), (0, 1, 0), (0.16, 0.26, 0.025), 'frame', 0.006)
    return p, equipment


# =====================================================================
# Hombros
# =====================================================================

@spec('press-militar', az=40, el=8, margin=0.9)
def press_militar(f):
    up = nrm(0, -0.03, 1)
    p = Pose((0, 0, 0.965), up, (0, 1, 0), head_dir=nrm(0, 0.0, 1) if f == 1 else nrm(0, -0.06, 1))
    p.stand_legs(width=0.13)
    sh = p.j['sh_r']
    if f == 0:
        bar = V(0, sh.y + 0.175, sh.z + 0.02)          # apoyada adelante, a la altura de las clavículas
    else:
        bar = V(0, sh.y + 0.02, sh.z + math.sqrt(reach(177) ** 2 - 0.07 ** 2 - 0.02 ** 2))
    for s, sg in SIDES:
        p.arm(s, V(sg * 0.26, bar.y, bar.z), pole=V(sg * 0.35, 0.6, -1) if f == 0 else V(sg, 0.2, -0.3))

    def equipment():
        eq.barbell(bar)
    return p, equipment


def incline_y(hinge, angle, back_len=0.82, seat_len=0.40, width=0.30):
    """Banco inclinado mirando a +Y (de poses_b): asiento hacia +Y desde `hinge` y respaldo subiendo
    hacia -Y con `angle` grados."""
    a = math.radians(angle)
    u = V(0, -math.cos(a), math.sin(a))
    n = V(0, math.sin(a), math.cos(a))
    h = Vector(hinge)
    eq.box(h + V(0, seat_len / 2, -0.04), (width, seat_len, 0.08), 'pad', (0, 0, 0), 0.02)
    obox(h + u * (back_len / 2) - n * 0.04, u, V(1, 0, 0), (back_len, width, 0.08), 'pad', 0.02)
    sc = h + V(0, seat_len / 2, -0.08)
    eq.rod(sc, V(sc.x, sc.y, 0.03), 0.03)
    mid = h + u * (back_len * 0.5) - n * 0.08
    eq.rod(V(mid.x, mid.y, 0.03), mid, 0.025)
    y0, y1 = mid.y - 0.12, sc.y + 0.12
    eq.box(V(h.x, (y0 + y1) / 2, 0.02), (0.06, y1 - y0, 0.04))
    for yy in (y0 + 0.03, y1 - 0.03):
        eq.box(V(h.x, yy, 0.02), (0.42, 0.06, 0.04))


@spec('press-hombros-mancuernas', az=36, el=10, margin=0.97)
def press_hombros_mancuernas(f):
    ang = 84
    a = math.radians(ang)
    u = V(0, -math.cos(a), math.sin(a))
    n = V(0, math.sin(a), math.cos(a))
    hinge = V(0, -0.05, 0.46)
    pel = hinge + n * 0.115 + u * 0.06
    p = Pose(pel, up=u, fwd=n, head_dir=nrm(u + n * 0.12))
    hands = {}
    for s, sg in SIDES:
        S = p.j['sh_' + s]
        if f == 0:
            h = S + V(sg * 0.12, 0.06, 0.13)
            p.arm(s, h, pole=V(sg * 0.8, 0.1, -1))
        else:
            h = S + V(sg * 0.02, 0.05, math.sqrt(reach(176) ** 2 - 0.02 ** 2 - 0.05 ** 2))
            p.arm(s, h, pole=V(sg * 0.8, 0.1, -0.5))
        hands[s] = h
        p.leg(s, V(sg * 0.22, 0.52, 0.08), pole=V(sg * 0.2, 0.3, 1))

    def equipment():
        incline_y(hinge, ang, back_len=0.80, width=0.30)
        for h in hands.values():
            eq.dumbbell(h, (1, 0, 0))
    return p, equipment


# =====================================================================
# Tríceps
# =====================================================================

@spec('triceps-polea', az=60, el=10, margin=1.04)
def triceps_polea(f):
    up = nrm(0, 0.14, 1)
    p = Pose((0, 0, 0.97), up=up, fwd=(0, 1, 0), head_dir=nrm(up + V(0, 0.05, 0)))
    p.stand_legs(width=0.12)
    base = V(0, 0.64, 0)
    pz = 1.98
    pul = pulley_pt(base, pz, (0, -1, 0))
    hands = {}
    for s, sg in SIDES:
        upper = nrm(V(sg * 0.02, 0.06, 0) - up)          # codos pegados al costado
        if f == 0:
            fore = nrm(-sg * 0.16, 1, 0.02)              # antebrazos horizontales
        else:
            fore = nrm(-sg * 0.03, 0.22, -1)             # brazos extendidos: barra contra los muslos
        hands[s] = arm_fk(p, s, upper, fore)
    bar = (hands['r'] + hands['l']) / 2
    ax = nrm(hands['r'] - hands['l'])

    def equipment():
        eq.cable_column(base, pz, (0, -1, 0))
        eq.rod(bar - ax * 0.27, bar + ax * 0.27, 0.016, 'steel')    # barra recta corta
        for e in (-1, 1):
            eq.ball(bar + ax * e * 0.27, 0.02, 'steel')
            hc = hands['r'] if e > 0 else hands['l']
            eq.rod(hc - ax * 0.075, hc + ax * 0.075, 0.021, 'pad')   # puños de goma
        hook = bar + V(0, 0, 0.07)
        eq.rod(bar, hook, 0.009, 'steel')
        eq.ball(hook, 0.016, 'steel')
        eq.cable(hook, pul)
    return p, equipment


# =====================================================================
# Variantes directas de poses existentes
# =====================================================================

@spec('press-cerrado', az=38, el=26)
def press_cerrado(f):
    """Press de banca con agarre cerrado: manos al ancho de los hombros y codos pegados (hacia los pies)."""
    p = Pose(pelvis=(0, 0.28, 0.55), up=(0, -1, 0), fwd=(0, 0, 1), head_dir=(0, -1, 0.15))
    sh_z = p.j['sh_r'].z
    bar_z = sh_z + (0.555 if f == 0 else 0.1)
    bar_y = p.j['sh_r'].y + (0.02 if f == 0 else 0.13)
    for s, sg in SIDES:
        p.arm(s, V(sg * 0.17, bar_y, bar_z), pole=V(sg * 0.35, 0.9, -0.5))
        p.leg(s, V(sg * 0.24, 0.78, 0.09), pole=V(sg * 0.2, 0.3, 1))

    def equipment():
        eq.bench((0, -0.08, 0.44), length=1.2, yaw=math.pi / 2)
        eq.barbell((0, bar_y, bar_z))
    return p, equipment


@spec('elevaciones-frontales', az=62, el=6)
def elevaciones_frontales(f):
    """De pie: las mancuernas suben al frente con los brazos casi rectos hasta la altura de los hombros."""
    p = Pose(pelvis=(0, 0, 0.97), up=(0, 0.04, 1), fwd=(0, 1, 0))
    p.stand_legs()
    hands = {}
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + V(sg * 0.05, 0.12, -0.55)
            p.arm(s, h, pole=V(sg * 0.5, -0.6, 0))
        else:
            h = sh + V(sg * 0.03, 0.56, -0.03)
            p.arm(s, h, pole=V(sg * 0.6, 0, -1))
        hands[s] = h

    def equipment():
        for h in hands.values():
            eq.dumbbell(h, (1, 0, 0))
    return p, equipment


@spec('press-arnold', az=36, el=10, margin=0.97)
def press_arnold(f):
    """Como el press de hombros sentado, pero arranca con las mancuernas al frente y las palmas hacia vos."""
    ang = 84
    a = math.radians(ang)
    u = V(0, -math.cos(a), math.sin(a))
    n = V(0, math.sin(a), math.cos(a))
    hinge = V(0, -0.05, 0.46)
    pel = hinge + n * 0.115 + u * 0.06
    p = Pose(pel, up=u, fwd=n, head_dir=nrm(u + n * 0.12))
    hands = {}
    for s, sg in SIDES:
        S = p.j['sh_' + s]
        if f == 0:
            h = S + V(-sg * 0.06, 0.24, 0.10)         # frente a la cara, codos adelante y abajo
            p.arm(s, h, pole=V(sg * 0.1, 1, -1))
        else:
            h = S + V(sg * 0.02, 0.05, math.sqrt(reach(176) ** 2 - 0.02 ** 2 - 0.05 ** 2))
            p.arm(s, h, pole=V(sg * 0.8, 0.1, -0.5))
        hands[s] = h
        p.leg(s, V(sg * 0.22, 0.52, 0.08), pole=V(sg * 0.2, 0.3, 1))

    def equipment():
        incline_y(hinge, ang, back_len=0.80, width=0.30)
        for h in hands.values():
            eq.dumbbell(h, (0, 0, 1) if f == 0 else (1, 0, 0))
    return p, equipment


@spec('remo-al-menton', az=40, el=8, margin=0.9)
def remo_al_menton(f):
    """De pie: la barra sube pegada al cuerpo hasta el pecho con los codos altos."""
    up = nrm(0, -0.02, 1)
    p = Pose((0, 0, 0.965), up, (0, 1, 0))
    p.stand_legs(width=0.13)
    sh = p.j['sh_r']
    if f == 0:
        bar = V(0, sh.y + 0.12, sh.z - reach(177) + 0.03)
    else:
        bar = V(0, sh.y + 0.13, sh.z - 0.10)
    for s, sg in SIDES:
        p.arm(s, V(sg * 0.12, bar.y, bar.z), pole=V(sg * 0.4, 0.2, -1) if f == 0 else V(sg, -0.2, 0.6))

    def equipment():
        eq.barbell(bar)
    return p, equipment
