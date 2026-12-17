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

@spec('press-inclinado-mancuernas', az=52, el=18)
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


@spec('press-frances', az=65, el=25)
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
        eq.bench((0, -0.10, 0.44), length=1.25, yaw=math.pi / 2)
        eq.ezbar(bar, plate_r=0.11)
    return p, equipment


# =====================================================================
# Abdomen / espalda en barra
# =====================================================================

@spec('elevacion-piernas', az=45, el=8)
def elevacion_piernas(f):
    bz = 2.15
    hz = bz - 0.005
    if f == 0:
        up = nv(0, -0.03, 1)
        smid = V(0, 0.0, hz - 0.562)
    else:
        up = nv(0, -0.16, 1)
        smid = V(0, 0.03, hz - 0.562)
    p = Pose(smid - up * 0.45, up=up, fwd=(0, 1, 0))
    for s, sg in sides():
        p.arm(s, V(sg * 0.25, 0, hz), pole=V(0, -1, 0))
        hip = p.j['hip_' + s]
        if f == 0:
            p.leg(s, hip + nv(sg * 0.005, 0.05, -1) * 0.855, pole=V(0, 1, 0), foot_dir=(0, 1, 0), toe_down=40)
        else:
            p.leg(s, hip + nv(sg * 0.005, 1, 0.12) * 0.855, pole=V(0, 0, 1), foot_dir=(0, 1, 0.35))

    def equipment():
        eq.pullup_bar(bz, center=(0, 0), width=1.25)
    return p, equipment


@spec('dominadas-neutras', az=45, el=28)
def dominadas_neutras(f):
    bz = 2.20
    cy = -0.20
    hz = bz - 0.06
    hy = cy + 0.10
    if f == 0:
        up = V(0, 0, 1)
        smid = V(0, hy, hz - 0.560)
        hd = None
    else:
        up = nv(0, -0.15, 1)
        smid = V(0, hy + 0.11, hz - 0.12)
        hd = nv(0, -0.25, 1)
    p = Pose(smid - up * 0.45, up=up, fwd=(0, 1, 0), head_dir=hd)
    for s, sg in sides():
        if f == 0:
            p.arm(s, V(sg * 0.13, hy, hz), pole=V(0, 0.4, -1))
            p.leg(s, p.j['hip_' + s] + nv(0, 0.04, -1) * 0.85, pole=V(0, 1, 0), foot_dir=(0, 1, 0), toe_down=35)
        else:
            p.arm(s, V(sg * 0.13, hy, hz), pole=V(sg * 0.35, 1, -0.8))
            leg_fk(p, s, (0, 0.18, -1), (0, -0.15, -1), foot_dir=(0, 1, 0), toe_down=35)

    def equipment():
        eq.pullup_bar(bz, center=(0, cy), width=1.25, neutral=True)
        for sg in (1, -1):   # puños oscuros en los agarres paralelos para que se lean
            eq.rod((sg * 0.13, cy - 0.12, hz), (sg * 0.13, cy + 0.125, hz), 0.024, 'pad')
    return p, equipment


@spec('remo-mancuerna', az=74, el=14)
def remo_mancuerna(f):
    bench_h = 0.42
    up = nv(0, 1, 0.15)
    pel = V(0, 0, 0.90)
    p = Pose(pel, up=up, fwd=(0, 0, -1), head_dir=nv(0, 1, -0.15))
    # Rodilla y mano izquierdas sobre el banco; pie derecho en el piso.
    leg_fk(p, 'l', (0, 0.0, -1), (0, -1, 0.06), foot_dir=(0, -1, -0.35))
    p.leg('r', V(0.30, -0.02, 0.08), pole=V(0.3, 1, 0), foot_dir=(0.15, 1, 0))
    Sl = p.j['sh_l']
    p.arm('l', V(-0.17, Sl.y + 0.05, bench_h - 0.02), pole=V(0, -1, 0), hand_dir=(0, 1, 0))
    S = p.j['sh_r']
    if f == 0:
        h = S + V(0.03, 0.02, -0.565)
        p.arm('r', h, pole=V(0.2, -1, 0))
    else:
        h = V(0.25, 0.20, 0.86)
        p.arm('r', h, pole=V(0.1, -1, 1.2))

    def equipment():
        eq.bench((-0.13, 0.0, bench_h), length=1.25, yaw=math.pi / 2)
        eq.dumbbell(h, (0, 1, 0))
    return p, equipment


# =====================================================================
# Espalda en máquina y polea
# =====================================================================

def lat_bar(c):
    c = Vector(c)
    eq.rod(c + V(-0.46, 0, 0), c + V(0.46, 0, 0), 0.014, 'steel')
    for sg in (1, -1):
        eq.rod(c + V(sg * 0.46, 0, 0), c + V(sg * 0.64, 0, -0.07), 0.014, 'steel')
        eq.rod(c + V(sg * 0.33, 0, 0), c + V(sg * 0.47, 0, 0), 0.02, 'pad')
    eq.ball(c + V(0, 0, 0.0), 0.022, 'steel')


@spec('jalon-pecho', az=45, el=10)
def jalon_pecho(f):
    seat_z = 0.48
    pel = V(0, 0, seat_z + 0.10)
    up = nv(0, -0.05, 1) if f == 0 else nv(0, -0.30, 1)
    p = Pose(pel, up=up, fwd=(0, 1, 0), head_dir=(up + V(0, 0.15, 0.2)) if f == 1 else None)
    for s, sg in sides():
        p.leg(s, V(sg * 0.13, 0.50, 0.08), pole=V(0, 0.5, 1))
    hands = {}
    for s, sg in sides():
        S = p.j['sh_' + s]
        if f == 0:
            h = S + V(sg * 0.21, 0.05, 0.53)
            p.arm(s, h, pole=V(sg * 1, 0, 0.2))
        else:
            h = S + p.fwd * 0.15 + V(sg * 0.21, 0, 0)
            p.arm(s, h, pole=V(sg * 0.6, -0.5, -1))
        hands[s] = h
    bar = (hands['r'] + hands['l']) / 2
    # Rodillos sobre los muslos (calculados con la pose fija de las piernas).
    q = Pose(pel, up=nv(0, -0.05, 1), fwd=(0, 1, 0))
    for s, sg in sides():
        q.leg(s, V(sg * 0.13, 0.50, 0.08), pole=V(0, 0.5, 1))
    th = q.j['hip_r'] + (q.j['kn_r'] - q.j['hip_r']) * 0.72
    pad_c = V(0, th.y, th.z + 0.07 + 0.055)

    def equipment():
        eq.seat(V(0, 0.04, seat_z), size=(0.42, 0.40, 0.08))
        fy = 0.80
        top = 2.16
        pul = V(0, 0.02, top - 0.07)
        eq.rod((0, fy, 0), (0, fy, top), 0.055)
        eq.box((0, fy, 0.03), (0.55, 0.5, 0.06))
        eq.box((0, (fy + pul.y) / 2 - 0.02, top), (0.12, fy - pul.y + 0.2, 0.1), 'frame', (0, 0, 0), 0.02)
        eq.disc(pul, (1, 0, 0), 0.06, 0.035, 'gold')
        eq.disc(V(0, fy - 0.08, top - 0.07), (1, 0, 0), 0.05, 0.03, 'gold')
        eq.box((0, fy + 0.16, 0.75), (0.34, 0.16, 1.2), 'frame', (0, 0, 0), 0.02)
        floor_rail((0, 0.04, 0), (0, fy, 0), 0.1)
        # Rodillos de muslos con su brazo hacia la columna.
        eq.rod(V(-0.28, pad_c.y, pad_c.z), V(0.28, pad_c.y, pad_c.z), 0.016, 'steel')
        for sg in (1, -1):
            eq.pad_roller(V(sg * 0.14, pad_c.y, pad_c.z), (1, 0, 0), length=0.2, r=0.055)
        eq.rod(V(0, pad_c.y, pad_c.z), V(0, fy, pad_c.z), 0.03)
        lat_bar(bar)
        eq.cable(bar + V(0, 0, 0.02), pul - V(0, 0, 0.06))
    return p, equipment


@spec('face-pull', az=40, el=10)
def face_pull(f):
    col = V(0, 1.02, 0)
    pz = 1.62
    pulley = V(col.x, col.y - 0.09, pz)
    up = nv(0, -0.06, 1)
    p = Pose((0, 0, 0.96), up=up, fwd=(0, 1, 0))
    p.stand_legs(width=0.13, stagger=0.12)
    hands = {}
    for s, sg in sides():
        S = p.j['sh_' + s]
        if f == 0:
            h = V(sg * 0.09, S.y + 0.52, S.z + 0.13)
            p.arm(s, h, pole=V(sg * 0.5, -0.3, -1))
        else:
            hc = p.j['head']
            h = V(sg * 0.17, hc.y + 0.06, hc.z)
            p.arm(s, h, pole=V(sg * 1, -0.3, 0.1))
        hands[s] = h
    mid = (hands['r'] + hands['l']) / 2
    apex = mid + nv(pulley - mid) * (0.17 if f == 0 else 0.22)

    def equipment():
        eq.cable_column(col, pz, (0, -1, 0), height=2.0)
        eq.rope_attachment([hands['r'], hands['l']], apex)
        eq.cable(apex, pulley)
    return p, equipment


# =====================================================================
# Bíceps
# =====================================================================

@spec('curl-inclinado-mancuernas', az=76, el=10)
def curl_inclinado_mancuernas(f):
    ang = 55
    a = math.radians(ang)
    u = V(0, -math.cos(a), math.sin(a))
    n = V(0, math.sin(a), math.cos(a))
    hinge = V(0, -0.05, 0.46)
    pel = hinge + n * 0.115 + u * 0.04
    p = Pose(pel, up=u, fwd=n, head_dir=u + n * 0.35)
    hands = {}
    for s, sg in sides():
        if f == 0:
            hands[s] = arm_fk(p, s, (sg * 0.1, 0, -1), (sg * 0.1, 0.02, -1))
        else:
            hands[s] = arm_fk(p, s, (sg * 0.14, 0, -1), (sg * 0.15, 0.72, 0.68))
        p.leg(s, V(sg * 0.22, 0.64, 0.08), pole=V(sg * 0.2, 0.3, 1))

    def equipment():
        incline_y(hinge, ang, back_len=0.92, width=0.28)
        for h in hands.values():
            eq.dumbbell(h, (1, 0, 0))
    return p, equipment


@spec('curl-predicador', az=100, el=14)
def curl_predicador(f):
    seat_z = 0.545
    pel = V(0, 0, 0.64)
    p = Pose(pel, up=nv(0, 0.35, 1), fwd=(0, 1, 0), head_dir=nv(0, 0.45, 1) if f == 0 else nv(0, 0.3, 1))
    b = math.radians(40)
    t = V(0, math.cos(b), -math.sin(b))     # a lo largo del atril, hacia abajo y adelante
    m = V(0, math.sin(b), math.cos(b))      # normal del atril (hacia la figura)
    smid = pel + p.up * 0.45
    hands = {}
    for s, sg in sides():
        p.leg(s, V(sg * 0.14, 0.42, 0.08), pole=V(0, 0.5, 1))
        ang = math.radians(15 if f == 0 else 125)
        fore = t * math.cos(ang) + m * math.sin(ang)
        hands[s] = arm_fk(p, s, t, fore)
    bar = (hands['r'] + hands['l']) / 2
    Q = smid - m * 0.055 + t * 0.14          # borde superior del atril
    plen = 0.34

    def equipment():
        eq.seat(V(0, -0.03, seat_z), size=(0.36, 0.34, 0.08))
        obox(Q + t * (plen / 2) - m * 0.035, (0.56, plen, 0.07), (1, 0, 0), m, 'pad', 0.02)
        low = Q + t * (plen * 0.8) - m * 0.07
        foot = V(0, low.y + 0.28, 0.03)
        eq.rod(low, foot, 0.035)
        eq.box(V(0, foot.y, 0.02), (0.5, 0.09, 0.04))
        floor_rail((0, -0.03, 0), (0, foot.y, 0), 0.09)
        eq.ezbar(bar, plate_r=0.11)
    return p, equipment


# =====================================================================
# Core y calistenia
# =====================================================================

@spec('plancha', az=90, el=16, lens=70)
def plancha(f):
    smid = V(0, 0.45, 0.35)
    up = nv(0, 1.35, 0.11) if f == 1 else nv(0, 0.968, 0.25)
    p = Pose(smid - up * 0.45, up=up, fwd=(0, 0, -1), head_dir=up + V(0, 0, -0.25))
    for s, sg in sides():
        arm_fk(p, s, (-sg * 0.05, 0, -1), (-sg * 0.25, 1, -0.03), hand_dir=(-sg * 0.25, 1, -0.1))
        hip = p.j['hip_' + s]
        if f == 1:
            p.leg(s, hip - p.up * 0.855, pole=V(0, 0, -1), foot_dir=(0, 0.15, -1))
        else:
            dz = hip.z - 0.065
            dy = -math.sqrt(max(TH ** 2 - dz ** 2, 0.0))
            leg_fk(p, s, (0, dy, -dz), (0, -0.75, 0.66), foot_dir=(0, -0.75, 0.66))

    def equipment():
        eq.mat_floor((0, -0.15), size=(0.7, 2.1))
    return p, equipment


@spec('vertical-practica', az=90, el=8, lens=90, frame_equipment=False)
def vertical_practica(f):
    hy, hz = 0.30, -0.015
    wall_face = hy + 0.15
    if f == 1:
        up = nv(0, -0.06, -1)
        smid = V(0, hy, hz + 0.565)
        p = Pose(smid - up * 0.45, up=up, fwd=(0, -1, 0), head_dir=nv(0, 0.35, -1))
        for s, sg in sides():
            p.arm(s, V(sg * 0.2, hy, hz), pole=V(0, 1, 0), hand_dir=(0, 1, 0))
            p.leg(s, p.j['hip_' + s] - p.up * 0.855, pole=V(0, -1, 0), foot_dir=nv(0, -0.25, 1))
    else:
        up = nv(0, 0.8, -1)
        smid = V(0, hy - 0.30, 0.47)
        p = Pose(smid - up * 0.45, up=up, fwd=(0, -1, -0.8), head_dir=nv(0, 0.2, -1))
        for s, sg in sides():
            p.arm(s, V(sg * 0.2, hy, hz), pole=V(0, -1, 0), hand_dir=(0, 1, 0))
        p.leg('l', V(-0.12, hy - 0.70, 0.08), pole=V(0, 1, 0.2))
        legdir = nv(0, -0.75, 0.55)
        p.leg('r', p.j['hip_r'] + legdir * 0.855, pole=V(0, 0, -1), foot_dir=legdir)

    def equipment():
        eq.wall(y=wall_face + 0.04, w=0.8, h=2.4)
    return p, equipment


@spec('l-sit', az=62, el=12)
def l_sit(f):
    hz = 0.215
    if f == 0:
        p = Pose(V(0, -0.02, 0.11), up=nv(0, -0.08, 1), fwd=(0, 1, 0))
        for s, sg in sides():
            p.arm(s, V(sg * 0.25, 0.0, hz), pole=V(sg * 0.3, -1, 0))
            hip = p.j['hip_' + s]
            p.leg(s, V(hip.x + sg * 0.01, hip.y + 0.85, 0.06), pole=V(0, 0, 1), foot_dir=(0, 0.3, 1))
    else:
        up = nv(0, 0.1, 1)
        smid = V(0, 0.04, hz + 0.565)
        p = Pose(smid - up * 0.45, up=up, fwd=(0, 1, 0))
        for s, sg in sides():
            p.arm(s, V(sg * 0.25, 0.0, hz), pole=V(0, -1, 0))
            hip = p.j['hip_' + s]
            p.leg(s, hip + V(sg * 0.01, 0.855, 0.0), pole=V(0, 0, 1), foot_dir=(0, 1, 0.15))

    def equipment():
        eq.parallettes(center=(0, 0), gap=0.5, height=0.2)
    return p, equipment


@spec('pistol-asistida', az=70, el=12)
def pistol_asistida(f):
    post = V(0.12, 0.50, 0)
    if f == 0:
        up, pel, hz = nv(0, 0.1, 1), V(0.05, 0.0, 0.965), 1.12
    else:
        up, pel, hz = nv(0, 0.55, 1), V(0.05, -0.20, 0.40), 0.72
    p = Pose(pel, up=up, fwd=(0, 1, 0), head_dir=nv(0, 0.3, 1) if f else None)
    p.leg('r', V(0.13, 0.03, 0.08), pole=V(0, 1, 0.25), foot_dir=(0.05, 1, 0))
    hip = p.j['hip_l']
    if f == 0:
        p.leg('l', hip + nv(-0.05, 0.6, -1) * 0.85, pole=V(0, 1, 0.2), foot_dir=(0, 1, 0), toe_down=15)
    else:
        p.leg('l', hip + nv(-0.08, 1, 0.12) * 0.855, pole=V(0, 0, 1), foot_dir=(0, 1, 0.35))
    p.arm('r', V(post.x + 0.045, post.y - 0.035, hz), pole=V(0.6, -0.5, -0.5))
    p.arm('l', V(post.x - 0.045, post.y - 0.035, hz), pole=V(-0.6, -0.5, -0.5))

    def equipment():
        eq.rod(post, V(post.x, post.y, 1.7), 0.035)
        eq.box(V(post.x, post.y, 0.02), (0.38, 0.38, 0.04))
        eq.ball(V(post.x, post.y, 1.71), 0.042, 'gold')
    return p, equipment


@spec('hollow-hold', az=90, el=18, lens=70)
def hollow_hold(f):
    py = 0.30
    if f == 0:
        p = Pose(V(0, py, 0.128), up=(0, -1, 0), fwd=(0, 0, 1), head_dir=nv(0, -1, 0.05))
    else:
        p = Pose(V(0, py, 0.12), up=nv(0, -1, 0.45), fwd=(0, 0, 1), head_dir=nv(0, -1, 0.6))
    for s, sg in sides():
        S = p.j['sh_' + s]
        hip = p.j['hip_' + s]
        if f == 0:
            p.arm(s, S + V(sg * 0.04, -0.56, -0.075), pole=V(sg, 0, 0))
            p.leg(s, V(hip.x + sg * 0.02, hip.y + 0.85, 0.075), pole=V(0, 0, 1), foot_dir=nv(0, 1, 0.6))
        else:
            p.arm(s, S + nv(sg * 0.06, -1, 0.22) * 0.565, pole=V(sg, 0, 0))
            p.leg(s, hip + nv(sg * 0.02, 1, 0.3) * 0.855, pole=V(0, 0, 1), foot_dir=nv(0, 1, 0.3))

    def equipment():
        eq.mat_floor((0, py + 0.1), size=(0.7, 2.4))
    return p, equipment


# =====================================================================
# Movilidad, cardio y recuperación
# =====================================================================

@spec('movilidad', az=72, el=14, lens=70)
def movilidad(f):
    if f == 0:
        p = Pose(V(0, 0, 0.494), up=nv(0, -0.06, 1), fwd=(0, 1, 0), head_dir=nv(0, 0.05, 1))
        leg_fk(p, 'l', (0, -0.423, -0.906), (0, -1, 0.0), foot_dir=(0, -1, -0.12))
        p.leg('r', V(0.13, 0.50, 0.08), pole=V(0, 0.5, 1))
        for s, sg in sides():
            S = p.j['sh_' + s]
            p.arm(s, S + nv(sg * 0.18, 0.08, 1) * 0.565, pole=V(sg, 0, 0))
    else:
        p = Pose(V(0, -0.35, 0.117), up=nv(0, 0.788, 0.616), fwd=(0, 1, 0), head_dir=nv(0, 1, 0.25))
        for s, sg in sides():
            hip = p.j['hip_' + s]
            a = V(hip.x + sg * 0.01, hip.y + 0.855, 0.062)
            p.leg(s, a, pole=V(0, 0, 1), foot_dir=(0, 0.15, 1))
            p.arm(s, V(sg * 0.11, a.y - 0.04, 0.13), pole=V(sg, 0, -0.5))

    def equipment():
        eq.mat_floor((0, 0.0), size=(0.7, 2.0))
    return p, equipment


@spec('caminata', az=68, el=10)
def caminata(f):
    p = Pose((0, 0, 0.915), up=(0, 0.04, 1), fwd=(0, 1, 0), head_dir=(0, 0.08, 1))
    sg = {'r': 1, 'l': -1}
    front, back = ('l', 'r') if f == 0 else ('r', 'l')
    p.leg(front, V(sg[front] * 0.11, 0.33, 0.09), pole=V(0, 1, 0), foot_dir=(0, 1, 0.35))
    p.leg(back, V(sg[back] * 0.11, -0.30, 0.15), pole=V(0, 1, 0), foot_dir=(0, 1, 0), toe_down=25)
    # Brazos en oposición a las piernas.
    a_f, a_b = back, front
    p.arm(a_f, p.j['sh_' + a_f] + V(sg[a_f] * 0.03, 0.27, -0.47), pole=V(sg[a_f] * 0.2, -1, -0.2))
    p.arm(a_b, p.j['sh_' + a_b] + V(sg[a_b] * 0.05, -0.24, -0.51), pole=V(sg[a_b] * 0.2, -1, -0.2))

    def equipment():
        pass
    return p, equipment


@spec('recuperacion', az=90, el=24, lens=85, margin=1.14)
def recuperacion(f):
    if f == 0:
        p = Pose(V(0, 0, 0.10), up=nv(0, -0.6, 1), fwd=(0, 1, 0), head_dir=nv(0, 0.1, 1))
        k = 0.21
        dvec = nv(0, 1, k)
        M = (p.pelvis - p.up * 0.04) + dvec * 0.65
        R = M - nv(0, -k, 1) * 0.127          # rodillo bajo los gemelos
        roller_y = R.y
        for s, sg in sides():
            p.leg(s, p.j['hip_' + s] + dvec * 0.855, pole=V(0, 0, 1), foot_dir=(0, 0.3, 1))
            p.arm(s, V(sg * 0.22, -0.42, 0.0), pole=V(0, -1, 0), hand_dir=(0, -1, 0))
    else:
        py = 0.15
        p = Pose(V(0, py, 0.235), up=nv(0, -1, 0.08), fwd=(0, 0, 1), head_dir=nv(0, -1, 0.3))
        roller_y = py - 0.40                   # rodillo bajo la espalda alta
        hc = p.j['head']
        for s, sg in sides():
            p.leg(s, V(sg * 0.14, py + 0.62, 0.08), pole=V(0, 0.2, 1))
            p.arm(s, V(sg * 0.065, hc.y + 0.02, hc.z - 0.095), pole=V(sg, 0.3, 0.5))

    def equipment():
        eq.rod(V(-0.30, roller_y, 0.075), V(0.30, roller_y, 0.075), 0.075, 'frame', 48)
    return p, equipment
