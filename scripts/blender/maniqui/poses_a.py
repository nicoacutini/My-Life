# Poses de ejercicios (ver poses.py para la convención y los ejemplos).
import math
from mathutils import Vector, Matrix
import equip as eq
from rig import Pose, L
from poses import spec, lerp

V = lambda *a: Vector(a)
SIDES = (('r', 1), ('l', -1))


# ---------- Ayudas ----------

def nrm(v):
    return Vector(v).normalized()


def tilt(deg):
    """Dirección 'arriba' del torso inclinada `deg` grados hacia adelante (+Y)."""
    a = math.radians(deg)
    return V(0, math.sin(a), math.cos(a))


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


def reach(elbow_deg):
    """Distancia hombro-centro de la mano con el codo a `elbow_deg` grados (180 = recto)."""
    a, b = L['upper'], L['fore'] + L['hand'] * 0.5
    return math.sqrt(a * a + b * b - 2 * a * b * math.cos(math.radians(elbow_deg)))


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


def incline_bench_y(hinge, angle, back_len=0.9, seat_len=0.42, width=0.28):
    """Banco inclinado a lo largo de Y: el respaldo sube hacia -Y desde `hinge` (punto de la
    superficie donde se juntan asiento y respaldo); el asiento va hacia +Y."""
    a = math.radians(angle)
    h = Vector(hinge)
    up = V(0, -math.cos(a), math.sin(a))
    n = V(0, math.sin(a), math.cos(a))
    slab(h - up * 0.03, h + up * back_len, n, width, 0.08)
    slab(h + V(0, -0.03, 0), h + V(0, seat_len, 0), V(0, 0, 1), width, 0.08)
    # Estructura: poste del asiento, puntal del respaldo y riel en el piso.
    sy = h.y + seat_len * 0.55
    eq.rod((h.x, sy, h.z - 0.08), (h.x, sy, 0.03), 0.03)
    top = h + up * back_len * 0.6 - n * 0.08
    eq.rod(top, (h.x, top.y, 0.03), 0.026)
    y0, y1 = top.y - 0.06, h.y + seat_len + 0.04
    eq.box((h.x, (y0 + y1) / 2, 0.02), (0.06, y1 - y0, 0.04))
    for y in (y0, y1):
        eq.box((h.x, y, 0.02), (0.42, 0.06, 0.04))


# ---------- Pecho ----------

@spec('press-inclinado-barra', az=30, el=20, margin=0.85)
def press_inclinado(f):
    ang = 38
    a = math.radians(ang)
    up, fw = V(0, -math.cos(a), math.sin(a)), V(0, math.sin(a), math.cos(a))
    hinge = V(0, 0.05, 0.47)
    P = hinge + fw * 0.11 + up * 0.03
    p = Pose(P, up, fw, head_dir=up)
    chest = P + up * 0.40
    sh = p.j['sh_r']
    bar = V(0, chest.y, sh.z + math.sqrt(reach(168) ** 2 - 0.12 ** 2 - 0.04 ** 2)) if f == 0 else chest + fw * 0.13
    for s, sg in SIDES:
        pole = V(sg, 0.1, -0.3) if f == 0 else V(sg * 0.7, 0.3, -0.75)
        p.arm(s, V(sg * 0.31, bar.y, bar.z), pole=pole)
        hip = p.j['hip_' + s]
        p.leg(s, V(sg * 0.2, hip.y + 0.58, 0.08), pole=V(sg * 0.15, 0.4, 1), foot_dir=(0, 1, 0))

    def equipment():
        incline_bench_y(hinge, ang, back_len=0.92)
        eq.barbell(bar)
    return p, equipment


@spec('cruce-poleas-ascendente', az=28, el=8, margin=0.92)
def cruce_ascendente(f):
    p = Pose((0, 0, 0.96), up=nrm((0, 0.08, 1)))
    p.stand_legs(width=0.12, stagger=0.13)
    pul, grips, bases = {}, {}, {}
    for s, sg in SIDES:
        bases[s] = V(sg * 1.0, -0.15, 0)
        pul[s] = pulley_pt(bases[s], 0.14, (-sg, 0.15, 0))
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + nrm((sg * 0.5, 0.2, -0.85)) * reach(158)
            p.arm(s, h, pole=V(sg * 0.6, -0.8, -0.2))
        else:
            dx = sh.x - sg * 0.06
            h = V(sg * 0.06, sh.y + math.sqrt(reach(152) ** 2 - dx * dx - 0.05 ** 2), sh.z - 0.05)
            p.arm(s, h, pole=V(sg, -0.3, -0.6))
        grips[s] = h

    def equipment():
        for s, sg in SIDES:
            eq.cable_column(bases[s], 0.14, (-sg, 0.15, 0))
            to = pul[s] - grips[s]
            apex = d_handle(grips[s], grip_axis(p, s, to), to)
            eq.cable(pul[s], apex)
    return p, equipment


# ---------- Tríceps ----------

@spec('triceps-polea-cuerda', az=72, el=10, margin=0.9)
def triceps_cuerda(f):
    p = Pose((0, 0, 0.97), up=nrm((0, 0.15, 1)))
    p.stand_legs(width=0.12)
    base = V(0, 0.62, 0)
    pul = pulley_pt(base, 1.98, (0, -1, 0))
    hands = []
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        h = sh + V(-sg * 0.08, 0.30, -0.29) if f == 0 else sh + nrm((-sg * 0.02, 0.15, -1)) * reach(172)
        p.arm(s, h, pole=V(sg * 0.15, -1, 0))
        hands.append(h)
    mid = (hands[0] + hands[1]) / 2
    apex = mid + (V(0, 0.03, 0.26) if f == 0 else V(0, 0.05, 0.24))

    def equipment():
        eq.cable_column(base, 1.98, (0, -1, 0))
        eq.rope_attachment(hands, apex)
        eq.cable(pul, apex)
    return p, equipment


@spec('triceps-soga-nuca', az=80, el=8, margin=0.9)
def triceps_nuca(f):
    a = math.radians(35)
    up, fw = V(0, math.sin(a), math.cos(a)), V(0, math.cos(a), -math.sin(a))
    P = V(0, 0, 0.9)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.1))
    p.stand_legs(width=0.12, stagger=0.24)
    base = V(0, -0.9, 0)
    pul = pulley_pt(base, 1.35, (0, 1, 0))
    hands = []
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 0:
            h = P + up * 0.56 - fw * 0.17 + p.right * sg * 0.1
            p.arm(s, h, pole=up + fw * 0.45 + p.right * sg * 0.15)
        else:
            h = sh + nrm(nrm(up + fw * 0.15) * reach(170) - p.right * sg * 0.09) * reach(170)
            p.arm(s, h, pole=fw + up * 0.2)
        hands.append(h)
    mid = (hands[0] + hands[1]) / 2
    apex = mid + (pul - mid).normalized() * (0.25 if f == 0 else 0.28)

    def equipment():
        eq.cable_column(base, 1.35, (0, 1, 0))
        eq.rope_attachment(hands, apex)
        eq.cable(pul, apex)
    return p, equipment


# ---------- Abdomen ----------

@spec('crunch-maquina', az=72, el=10, margin=0.92)
def crunch_maquina(f):
    a = math.radians(0 if f == 0 else 35)
    up, fw = V(0, math.sin(a), math.cos(a)), V(0, math.cos(a), -math.sin(a))
    P = V(0, 0, 0.60)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * (0.1 if f == 0 else 0.35)))
    hands = {}
    for s, sg in SIDES:
        out = p.right * sg
        h = P + up * 0.47 + fw * 0.2 + out * 0.21
        p.arm(s, h, pole=-up + fw * 0.3 + out * 0.3)
        hands[s] = h
        p.leg(s, V(sg * 0.12, 0.47, 0.09), pole=V(0, 1, 1), foot_dir=(0, 1, 0))

    def equipment():
        # Asiento, respaldo lumbar y base.
        slab((0, -0.16, 0.505), (0, 0.28, 0.505), (0, 0, 1), 0.42, 0.08)
        eq.rod((0, 0.06, 0.42), (0, 0.06, 0.04), 0.035)
        slab((0, -0.115, 0.64), (0, -0.115, 1.0), (0, 1, 0), 0.32, 0.07)
        eq.rod((0, -0.19, 0.04), (0, -0.19, 0.95), 0.035)
        eq.box((0, 0.12, 0.02), (0.86, 1.0, 0.04))
        # Brazo móvil de un solo lado (el izquierdo, lejos de la cámara), con pivote a la altura
        # de la cintura: gira junto con el torso.
        hub = V(-0.4, P.y, P.z)
        eq.rod((hub.x, hub.y, 0.04), hub, 0.04)
        eq.disc(hub, (1, 0, 0), 0.065, 0.05, 'gold')
        top = hub + up * 0.47
        eq.rod(hub, top, 0.025)
        cross_l = top + fw * 0.3
        eq.rod(top, cross_l, 0.025)
        cross_r = cross_l + p.right * 0.68
        eq.rod(cross_l, cross_r, 0.022)
        for s, sg in SIDES:
            h, out = hands[s], p.right * sg
            eq.rod(h - out * 0.065, h + out * 0.065, 0.016, 'steel')      # agarre
            eq.rod(h + out * 0.065, h + out * 0.065 + fw * 0.1, 0.018)
        pad = P + up * 0.36 + fw * 0.175
        eq.pad_roller(pad, (1, 0, 0), 0.26, 0.055)
        eq.rod(pad + fw * 0.05, P + up * 0.47 + fw * 0.3, 0.016)
        # Rodillo para los pies.
        eq.pad_roller((0, 0.6, 0.17), (1, 0, 0), 0.42, 0.05)
        for sg in (1, -1):
            eq.rod((sg * 0.23, 0.6, 0.17), (sg * 0.23, 0.6, 0.04), 0.02)
    return p, equipment


# ---------- Espalda ----------

@spec('dominadas', az=45, el=5, margin=0.95)
def dominadas(f):
    BZ = 2.22
    if f == 0:
        up = V(0, 0, 1)
        P = V(0, -0.03, BZ - math.sqrt(reach(170) ** 2 - 0.18 ** 2 - 0.03 ** 2) - 0.45)
        hd = up
    else:
        up = nrm((0, -0.2, 1))
        P = V(0, -0.03, 1.66)
        hd = V(0, 0, 1)
    p = Pose(P, up, (0, 1, 0), head_dir=hd)
    for s, sg in SIDES:
        h = V(sg * 0.37, 0, BZ)
        p.arm(s, h, pole=V(sg, -0.2, 0) if f == 0 else V(sg * 0.6, -0.6, -1))
        hip = p.j['hip_' + s]
        p.leg(s, V(sg * 0.07, hip.y - 0.13, hip.z - 0.82), pole=V(0, 1, 0), foot_dir=(0, 0.5, -1))

    def equipment():
        eq.pullup_bar(BZ, (0, 0), 1.25)
    return p, equipment


@spec('remo-maquina-pecho-apoyado', az=65, el=12, margin=0.92)
def remo_pecho_apoyado(f):
    up, fw = tilt(15), V(0, math.cos(math.radians(15)), -math.sin(math.radians(15)))
    P = V(0, 0, 0.58)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.15))
    HX = 0.26     # las manijas se mueven en un plano x = ±HX

    def hand(frame, sg):
        sh = p.j['sh_r' if sg > 0 else 'sh_l']
        if frame == 0:
            yz = nrm((0, 1, -0.15)) * math.sqrt(reach(170) ** 2 - (HX - L['shoulder']) ** 2)
            return V(sg * HX, sh.y + yz.y, sh.z + yz.z)
        e = P + up * 0.30 + fw * 0.10
        return V(sg * HX, e.y, e.z)

    H0, H1 = hand(0, 1), hand(1, 1)
    # Pivote de las palancas arriba: equidistante de las dos posiciones del agarre (+0.09 en z).
    oz = 1.78
    a0, a1 = H0 + V(0, 0, 0.09), H1 + V(0, 0, 0.09)
    oy = ((a1.y ** 2 - a0.y ** 2) + (oz - a1.z) ** 2 - (oz - a0.z) ** 2) / (2 * (a1.y - a0.y))
    grips = {}
    for s, sg in SIDES:
        h = hand(f, sg)
        out = p.right * sg
        pole = out * 0.4 - fw * 0.2 if f == 0 else -fw + out * 0.35 - up * 0.1
        p.arm(s, h, pole=pole)
        grips[s] = h
        p.leg(s, V(sg * 0.15, 0.5, 0.08), pole=V(0, 1, 1), foot_dir=(0, 1, 0))

    def equipment():
        # Asiento.
        slab((0, -0.2, 0.485), (0, 0.2, 0.485), (0, 0, 1), 0.4, 0.08)
        eq.rod((0, 0.0, 0.41), (0, 0.0, 0.04), 0.035)
        eq.box((0, 0.2, 0.02), (1.1, 1.0, 0.04))
        # Almohadilla de pecho.
        slab(P + up * 0.10 + fw * 0.118, P + up * 0.50 + fw * 0.118, -fw, 0.28, 0.08)
        back = P + up * 0.31 + fw * 0.2
        # Estructura: dos postes laterales con travesaño arriba y otro detrás de la almohadilla.
        for sg in (1, -1):
            eq.rod((sg * 0.52, oy + 0.06, 0.04), (sg * 0.52, oy + 0.06, oz + 0.06), 0.04)
        eq.rod((-0.52, oy + 0.06, oz + 0.06), (0.52, oy + 0.06, oz + 0.06), 0.04)
        eq.rod((-0.52, oy + 0.06, back.z), (0.52, oy + 0.06, back.z), 0.03)
        eq.rod(back, V(0, oy + 0.06, back.z), 0.025)
        # Palancas con agarre neutro (vertical).
        for s, sg in SIDES:
            h = grips[s]
            piv = V(sg * 0.42, oy, oz)
            eq.disc(piv, (1, 0, 0), 0.05, 0.05, 'gold')
            end = V(sg * 0.42, h.y, h.z + 0.09)
            eq.rod(piv, end, 0.024)
            eq.rod(end, V(sg * HX, h.y, h.z + 0.09), 0.018)
            eq.rod(V(sg * HX, h.y, h.z + 0.09), V(sg * HX, h.y, h.z - 0.08), 0.016, 'steel')
    return p, equipment


@spec('pullover-mancuerna', az=70, el=16, margin=0.9)
def pullover(f):
    P = V(0, 0.3, 0.44 + 0.115)
    p = Pose(P, (0, -1, 0), (0, 0, 1), head_dir=(0, -1, 0))
    sh = p.j['sh_r']
    if f == 0:
        hm = V(0, sh.y + 0.06, P.z + math.sqrt(reach(165) ** 2 - 0.145 ** 2 - 0.06 ** 2))
    else:
        hm = V(0, sh.y - math.sqrt(reach(160) ** 2 - 0.145 ** 2 - 0.08 ** 2), P.z + 0.08)
    for s, sg in SIDES:
        p.arm(s, hm + V(sg * 0.045, 0, 0), pole=V(sg, 0, 0) if f == 0 else V(sg, 0, 0.6))
        hip = p.j['hip_' + s]
        p.leg(s, V(sg * 0.27, hip.y + 0.56, 0.08), pole=V(sg * 0.3, 0.3, 1), foot_dir=(0, 1, 0))

    def equipment():
        eq.bench((0, -0.08, 0.44), length=1.1, yaw=math.pi / 2)
        # Mancuerna colgando vertical: las palmas sostienen el disco de arriba.
        eq.dumbbell(hm - V(0, 0, 0.075), (0, 0, 1))
    return p, equipment


@spec('pajaros-banco-inclinado', az=30, el=28, margin=0.92)
def pajaros_inclinado(f):
    ang = 35
    a = math.radians(ang)
    up, fw = V(0, math.cos(a), math.sin(a)), V(0, math.sin(a), -math.cos(a))
    P = V(0, 0, 0.86)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.35))
    hands = {}
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + nrm((sg * 0.06, 0.05, -1)) * reach(165)
            p.arm(s, h, pole=V(sg * 0.5, -0.3, 0.3))
        else:
            h = sh + nrm((sg, 0.03, -0.1)) * reach(158)
            p.arm(s, h, pole=V(0, -0.3, 1))
        hands[s] = h
        p.leg(s, V(sg * 0.25, -0.38, 0.08), pole=V(sg * 0.2, 1, 0), foot_dir=(sg * 0.15, 1, 0))
    face = P + fw * 0.118

    def equipment():
        # Banco inclinado (35°) usado boca abajo: el respaldo es el apoyo del pecho.
        bot, top = face - up * 0.27, face + up * 0.46
        slab(bot, top, -fw, 0.26, 0.08)
        seat_y = bot.y + fw.y * 0.08
        slab(V(0, seat_y + 0.02, 0.48), V(0, seat_y - 0.36, 0.48), (0, 0, 1), 0.26, 0.08)
        eq.rod((0, seat_y - 0.15, 0.4), (0, seat_y - 0.15, 0.03), 0.03)
        mid = face + up * 0.2 + fw * 0.08
        eq.rod(mid, V(0, mid.y, 0.03), 0.028)
        eq.rod(bot + fw * 0.08, V(0, seat_y, 0.44), 0.028)
        y0, y1 = seat_y - 0.4, mid.y + 0.06
        eq.box((0, (y0 + y1) / 2, 0.02), (0.06, y1 - y0, 0.04))
        for y in (y0, y1):
            eq.box((0, y, 0.02), (0.42, 0.06, 0.04))
        for h in hands.values():
            eq.dumbbell(h, (0, 1, 0))
    return p, equipment


@spec('face-pull-suelo', az=50, el=12, margin=0.92)
def face_pull_suelo(f):
    P = V(0, 0, 0.145)
    up = nrm((0, -0.06, 1))
    p = Pose(P, up, (0, 1, 0), head_dir=(0, 0, 1))
    base = V(0, 1.4, 0)
    pz = 0.95
    pul = pulley_pt(base, pz, (0, -1, 0))
    hands = []
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + nrm(pul + V(sg * 0.08, 0, 0) - sh) * reach(170)
            p.arm(s, h, pole=V(sg * 0.6, -0.3, -0.5))
        else:
            head = p.j['head']
            h = V(sg * 0.21, head.y + 0.13, head.z + 0.02)
            p.arm(s, h, pole=V(sg, -0.4, 0.35))
        hands.append(h)
        hip = p.j['hip_' + s]
        p.leg(s, V(sg * 0.12, hip.y + 0.84, 0.1), pole=V(0, 0.3, 1), foot_dir=(0, 0.35, 1))
    mid = (hands[0] + hands[1]) / 2
    apex = mid + (pul - mid).normalized() * (0.2 if f == 0 else 0.12)
    if f == 1:
        apex = V(0, hands[0].y + 0.13, hands[0].z)

    def equipment():
        eq.mat_floor((0, 0.35), size=(0.75, 1.5))
        eq.cable_column(base, pz, (0, -1, 0))
        eq.rope_attachment(hands, apex)
        eq.cable(pul, apex)
    return p, equipment


# ---------- Brazos ----------

@spec('curl-barra', az=62, el=8, margin=0.95)
def curl_barra(f):
    p = Pose((0, 0, 0.97))
    p.stand_legs(width=0.12)
    sh = p.j['sh_r']
    if f == 0:
        bar = V(0, 0.1, sh.z - math.sqrt(reach(172) ** 2 - 0.1 ** 2 - 0.01 ** 2))
    else:
        bar = V(0, 0.2, 1.33)
    for s, sg in SIDES:
        p.arm(s, V(sg * 0.2, bar.y, bar.z), pole=V(sg * 0.1, -1, -0.6))

    def equipment():
        eq.barbell(bar)
    return p, equipment


@spec('curl-martillo-cruzado', az=22, el=8, margin=0.95)
def curl_martillo_cruzado(f):
    p = Pose((0, 0, 0.97))
    p.stand_legs(width=0.12)
    hands, axes = {}, {}
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 1 and s == 'r':
            h = V(-0.06, 0.2, 1.3)
            p.arm(s, h, pole=V(0.4, -0.3, -1))
            e = (p.j['hand_r'] - p.j['el_r']).normalized()
            n = V(0, 0, -1).cross(e).normalized()
            axes[s] = n.cross(e)
        else:
            h = sh + nrm((sg * 0.1, 0.1, -1)) * reach(170)
            p.arm(s, h, pole=V(sg * 0.2, -1, 0))
            axes[s] = V(0, 1, 0)
        hands[s] = h

    def equipment():
        for s, _ in SIDES:
            eq.dumbbell(hands[s], axes[s])
    return p, equipment
