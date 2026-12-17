# Poses de ejercicios (ver poses.py para la convención y los ejemplos).
import math
from mathutils import Vector, Matrix
import equip as eq
from rig import Pose, L
from poses import spec, lerp

V = lambda *a: Vector(a)
UA = L['upper']                      # hombro -> codo
FA = L['fore'] + L['hand'] * 0.5     # codo -> centro de la mano
TH, SH = L['thigh'], L['shin']


def nv(*a):
    v = Vector(a[0]) if len(a) == 1 else Vector(a)
    return v.normalized()


# ---------- Ayudas de pose ----------

def arm_fk(p, s, upper_dir, fore_dir, hand_dir=None):
    """Brazo por direcciones: brazo (hombro->codo) y antebrazo (codo->mano). Devuelve la mano."""
    S = p.j['sh_' + s]
    E = S + nv(upper_dir) * UA
    H = E + nv(fore_dir) * FA
    p.arm(s, H, pole=E - (S + H) / 2, hand_dir=hand_dir)
    return H


def leg_fk(p, s, thigh_dir, shin_dir, foot_dir=None, toe_down=0.0):
    """Pierna por direcciones: muslo (cadera->rodilla) y pierna (rodilla->tobillo). Devuelve el tobillo."""
    Hp = p.j['hip_' + s]
    K = Hp + nv(thigh_dir) * TH
    A = K + nv(shin_dir) * SH
    p.leg(s, A, pole=K - (Hp + A) / 2, foot_dir=foot_dir, toe_down=toe_down)
    return A


def sides():
    return (('r', 1), ('l', -1))


# ---------- Ayudas de equipamiento ----------

def obox(center, size, xdir, zdir, mat='frame', bevel=0.01):
    """Caja orientada: size = (a lo largo de xdir, de z×x, de zdir)."""
    z = nv(zdir)
    x = Vector(xdir)
    x = (x - z * x.dot(z)).normalized()
    y = z.cross(x)
    o = eq.box(center, size, mat, (0, 0, 0), bevel)
    o.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    return o


def incline_y(hinge, angle, back_len=0.82, seat_len=0.40, width=0.30):
    """Banco inclinado mirando a +Y: asiento hacia +Y desde `hinge` (borde trasero del asiento, a la
    altura de su cara superior) y respaldo subiendo hacia -Y con `angle` grados."""
    a = math.radians(angle)
    u = V(0, -math.cos(a), math.sin(a))
    n = V(0, math.sin(a), math.cos(a))
    h = Vector(hinge)
    eq.box(h + V(0, seat_len / 2, -0.04), (width, seat_len, 0.08), 'pad', (0, 0, 0), 0.02)
    obox(h + u * (back_len / 2) - n * 0.04, (width, back_len, 0.08), (1, 0, 0), n, 'pad', 0.02)
    sc = h + V(0, seat_len / 2, -0.08)
    eq.rod(sc, V(sc.x, sc.y, 0.03), 0.03)
    mid = h + u * (back_len * 0.5) - n * 0.08
    eq.rod(V(mid.x, mid.y, 0.03), mid, 0.025)
    y0, y1 = mid.y - 0.12, sc.y + 0.12
    eq.box(V(h.x, (y0 + y1) / 2, 0.02), (0.06, y1 - y0, 0.04))
    for yy in (y0 + 0.03, y1 - 0.03):
        eq.box(V(h.x, yy, 0.02), (0.42, 0.06, 0.04))


def back_pad(p, lo=-0.06, hi=0.64, width=0.40, gap=0.0):
    """Respaldo apoyado en la espalda de la figura (entre lo y hi a lo largo del torso)."""
    c = p.pelvis - p.fwd * (0.115 + 0.04 + gap) + p.up * ((lo + hi) / 2)
    obox(c, (width, hi - lo, 0.08), p.right, p.fwd, 'pad', 0.02)
    return c - p.fwd * 0.04


def d_handle(hand, toward, axis=None):
    """Manija en D: agarre centrado en la mano, vértice hacia el cable. Devuelve el enganche."""
    hand = Vector(hand)
    c = nv(Vector(toward) - hand)
    g = Vector(axis) if axis is not None else c.cross(V(0, 0, 1))
    g = (g - c * g.dot(c))
    g = g.normalized() if g.length > 1e-4 else V(1, 0, 0)
    A = hand + c * 0.10
    a, b = hand + g * 0.065, hand - g * 0.065
    eq.rod(a, b, 0.013, 'steel')
    eq.rod(a, A, 0.007, 'steel')
    eq.rod(b, A, 0.007, 'steel')
    eq.ball(A, 0.014, 'steel')
    return A


def floor_rail(a, b, w=0.07):
    a, b = Vector(a), Vector(b)
    a.z = b.z = 0.02
    d = b - a
    obox((a + b) / 2, (d.length + w, w, 0.04), d, (0, 0, 1), 'frame', 0.01)


# =====================================================================
# Pecho
# =====================================================================

@spec('press-inclinado-mancuernas', az=70, el=14)
def press_inclinado_mancuernas(f):
    ang = 38
    a = math.radians(ang)
    u = V(0, -math.cos(a), math.sin(a))
    n = V(0, math.sin(a), math.cos(a))
    hinge = V(0, -0.05, 0.46)
    pel = hinge + n * 0.115 + u * 0.02
    p = Pose(pel, up=u, fwd=n, head_dir=u + n * 0.3)
    hands = {}
    for s, sg in sides():
        S = p.j['sh_' + s]
        if f == 0:
            h = S + V(sg * 0.22, 0.04, 0.11)
            p.arm(s, h, pole=V(sg * 0.6, 0, -1))
        else:
            h = S + V(sg * 0.02, 0.10, 0.54)
            p.arm(s, h, pole=V(sg * 0.6, 0, -0.6))
        hands[s] = h
        p.leg(s, V(sg * 0.24, 0.64, 0.08), pole=V(sg * 0.25, 0.3, 1))

    def equipment():
        incline_y(hinge, ang)
        for h in hands.values():
            eq.dumbbell(h, (1, 0, 0))
    return p, equipment


def seated_pose(seat_z=0.50, recline=0.06, y=0.0):
    pel = V(0, y, seat_z + 0.10)
    p = Pose(pel, up=(0, -recline, 1), fwd=(0, 1, 0))
    for s, sg in sides():
        p.leg(s, V(sg * 0.16, y + 0.50, 0.08), pole=V(0, 0.4, 1))
    return p


def machine_seat_back(p, seat_z):
    eq.seat(V(0, p.pelvis.y + 0.04, seat_z), size=(0.42, 0.40, 0.08))
    return back_pad(p, lo=-0.06, hi=0.66, width=0.40)


@spec('press-pecho-maquina', az=68, el=12)
def press_pecho_maquina(f):
    seat_z = 0.50
    p = seated_pose(seat_z)
    hands = {}
    for s, sg in sides():
        S = p.j['sh_' + s]
        if f == 0:
            h = S + V(sg * 0.20, 0.17, -0.10)
        else:
            h = S + V(-sg * 0.04, 0.54, -0.10)
        p.arm(s, h, pole=V(sg * 0.4, -1, -0.3))
        hands[s] = h

    def equipment():
        bc = machine_seat_back(p, seat_z)
        by = bc.y - 0.14
        hz = hands['r'].z
        # Torre trasera con el bloque de pesas y el travesaño de los pivotes.
        eq.box((0, by - 0.16, 0.8), (0.40, 0.18, 1.6), 'frame', (0, 0, 0), 0.02)
        eq.rod((0, bc.y - 0.03, 0.9), (0, by - 0.07, 0.9), 0.03)
        eq.rod((-0.56, by, hz), (0.56, by, hz), 0.035)
        eq.rod((0, by, hz), (0, by - 0.07, hz), 0.035)
        floor_rail((0, by - 0.16, 0), (0, bc.y + 0.5, 0), 0.09)
        for s, sg in sides():
            h = hands[s]
            piv = V(sg * 0.56, by, hz)
            eq.rod(piv - V(0, 0, 0.08), piv + V(0, 0, 0.08), 0.045)
            eq.ball(piv + V(0, 0, 0.09), 0.04, 'gold')
            J = V(h.x + sg * 0.08, h.y, hz)
            eq.rod(piv, J, 0.032)
            eq.rod(J, V(h.x, h.y, hz), 0.022)
            eq.rod(V(h.x, h.y, hz - 0.08), V(h.x, h.y, hz + 0.08), 0.019, 'pad')
    return p, equipment


@spec('pec-deck', az=32, el=14)
def pec_deck(f):
    seat_z = 0.50
    p = seated_pose(seat_z)
    hands = {}
    for s, sg in sides():
        S = p.j['sh_' + s]
        if f == 0:
            h = S + V(sg * 0.52, -0.05, -0.08)
            p.arm(s, h, pole=V(sg * 0.2, -0.8, -1))
        else:
            h = S + V(-sg * 0.15, 0.48, -0.08)
            p.arm(s, h, pole=V(sg * 1, 0, -0.5))
        hands[s] = h

    def equipment():
        bc = machine_seat_back(p, seat_z)
        by = bc.y - 0.12
        top_z = 1.72
        eq.rod((0, by, 0), (0, by, top_z + 0.06), 0.05)
        floor_rail((0, by - 0.1, 0), (0, p.pelvis.y + 0.1, 0), 0.12)
        eq.rod((0, bc.y - 0.03, 0.9), (0, by, 0.9), 0.03)
        S_y = p.j['sh_r'].y
        piv_y = S_y - 0.06
        eq.rod((0, by, top_z), (0, piv_y, top_z), 0.04)
        eq.rod((-0.2, piv_y, top_z), (0.2, piv_y, top_z), 0.035)
        for s, sg in sides():
            h = hands[s]
            piv = V(sg * 0.2, piv_y, top_z)
            corner = V(h.x, h.y, top_z)
            eq.ball(piv, 0.05, 'gold')
            eq.rod(piv, corner, 0.03)
            eq.ball(corner, 0.032, 'frame')
            eq.rod(corner, V(h.x, h.y, h.z + 0.1), 0.022)
            eq.rod(V(h.x, h.y, h.z - 0.1), V(h.x, h.y, h.z + 0.1), 0.02, 'pad')
    return p, equipment


# =====================================================================
# Hombros
# =====================================================================

@spec('lateral-polea-unilateral', az=10, el=6)
def lateral_polea_unilateral(f):
    p = Pose((0.0, 0, 0.97), up=(0.03, 0, 1), fwd=(0, 1, 0))
    p.stand_legs(width=0.12)
    col = V(-0.66, 0.15, 0)
    pulley = V(col.x + 0.09, col.y, 0.12)
    # Mano izquierda agarrada a la columna.
    p.arm('l', V(col.x + 0.055, col.y, 1.22), pole=V(-0.2, -0.6, -1))
    S = p.j['sh_r']
    if f == 0:
        h = V(-0.04, 0.25, 1.0)
        p.arm('r', h, pole=V(0.7, 0.2, 0))
    else:
        h = S + V(0.56, 0.05, -0.03)
        p.arm('r', h, pole=V(0, -0.3, 1))

    def equipment():
        eq.cable_column(col, 0.12, (1, 0, 0), height=2.05)
        A = d_handle(h, pulley, axis=(0, 1, 0))
        eq.cable(A, pulley)
    return p, equipment


# =====================================================================
# Tríceps / pecho bajo
# =====================================================================

@spec('fondos', az=62, el=12)
def fondos(f):
    hz = 1.27
    if f == 0:
        up = nv(0, 0.08, 1)
        smid = V(0, 0.03, hz + 0.555)
    else:
        up = nv(0, 0.3, 1)
        smid = V(0, 0.18, hz + 0.38)
    p = Pose(smid - up * 0.45, up=up, fwd=(0, 1, 0))
    for s, sg in sides():
        p.arm(s, V(sg * 0.28, 0.0, hz), pole=V(0, -1, 0.2))
        if f == 0:
            leg_fk(p, s, (0, 0.15, -1), (0, -0.35, -1), foot_dir=(0, 0.6, -1))
        else:
            leg_fk(p, s, (0, 0.12, -1), (0, -0.6, -1), foot_dir=(0, 0.6, -1))

    def equipment():
        eq.dip_bars(center=(0, 0.05), height=1.25, gap=0.56, length=0.9)
    return p, equipment


@spec('press-frances', az=104, el=28)
def press_frances(f):
    p = Pose(pelvis=(0, 0.28, 0.55), up=(0, -1, 0), fwd=(0, 0, 1), head_dir=(0, -1, 0.15))
    hands = {}
    for s, sg in sides():
        S = p.j['sh_' + s]
        if f == 0:
            h = V(sg * 0.13, S.y, S.z + 0.57)
        else:
            h = V(sg * 0.13, S.y - 0.27, S.z + 0.21)
        p.arm(s, h, pole=V(sg * 0.12, 0.2, 1))
        hands[s] = h
        p.leg(s, V(sg * 0.24, 0.78, 0.09), pole=V(sg * 0.2, 0.3, 1))
    bar = (hands['r'] + hands['l']) / 2

    def equipment():
        eq.bench((0, -0.08, 0.44), length=1.2)
        eq.ezbar(bar)
    return p, equipment
