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


def dark_mat(center, size):
    """Colchoneta de ejercicio en grafito (mismo tapizado que los bancos), para que la figura resalte."""
    eq.box((center[0], center[1], 0.006), (size[0], size[1], 0.012), 'pad', (0, 0, 0), 0.004)


def leg_knee(p, s, knee, shin_dir, foot_dir=None, toe_down=0.0):
    """Pierna con la rodilla exactamente en `knee` (el muslo debe medir L['thigh'] hasta ahí)."""
    knee = Vector(knee)
    an = knee + nrm(shin_dir) * L['shin']
    hip = p.j['hip_' + s]
    ax = nrm(an - hip)
    pole = (knee - hip) - ax * (knee - hip).dot(ax)
    p.leg(s, an, pole=pole, foot_dir=foot_dir, toe_down=toe_down)
    return an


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

@spec('triceps-polea-cuerda', az=72, el=10, margin=0.98)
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


@spec('triceps-soga-nuca', az=80, el=8, margin=0.96)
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

@spec('dominadas', az=45, el=5, margin=1.03)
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


@spec('remo-maquina-pecho-apoyado', az=70, el=12, margin=0.95)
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
    # Palancas con pivote abajo y adelante: equidistante de las dos posiciones (enganche 9 cm bajo el agarre).
    oz = 0.14
    a0, a1 = H0 - V(0, 0, 0.09), H1 - V(0, 0, 0.09)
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
        # Asiento y base.
        slab((0, -0.2, 0.485), (0, 0.2, 0.485), (0, 0, 1), 0.4, 0.08)
        eq.rod((0, 0.0, 0.41), (0, 0.0, 0.04), 0.035)
        eq.box((0, 0.25, 0.02), (1.0, 1.1, 0.04))
        # Almohadilla de pecho sobre un poste central (las piernas a los lados).
        slab(P + up * 0.10 + fw * 0.118, P + up * 0.50 + fw * 0.118, -fw, 0.28, 0.08)
        back = P + up * 0.31 + fw * 0.2
        post = V(0, back.y + 0.1, 0.04)
        eq.rod(post, V(0, post.y, back.z), 0.035)
        eq.rod(back, V(0, post.y, back.z), 0.03)
        # Palancas con agarre neutro (vertical), pivote abajo.
        for s, sg in SIDES:
            h = grips[s]
            piv = V(sg * 0.42, oy, oz)
            eq.rod((sg * 0.42, oy, 0.04), piv, 0.04)
            eq.disc(piv, (1, 0, 0), 0.055, 0.06, 'gold')
            end = V(sg * 0.42, h.y, h.z - 0.09)
            eq.rod(piv, end, 0.024)
            eq.rod(end, V(sg * HX, h.y, h.z - 0.09), 0.018)
            eq.rod(V(sg * HX, h.y, h.z - 0.09), V(sg * HX, h.y, h.z + 0.08), 0.016, 'steel')
            eq.ball(V(sg * HX, h.y, h.z + 0.08), 0.02, 'gold')
    return p, equipment


@spec('pullover-mancuerna', az=70, el=16, margin=1.02)
def pullover(f):
    P = V(0, 0.3, 0.44 + 0.115)
    p = Pose(P, (0, -1, 0), (0, 0, 1), head_dir=(0, -1, 0))
    sh = p.j['sh_r']
    if f == 0:
        hm = V(0, sh.y + 0.06, P.z + math.sqrt(reach(165) ** 2 - 0.145 ** 2 - 0.06 ** 2))
    else:
        hm = V(0, sh.y - math.sqrt(reach(164) ** 2 - 0.145 ** 2 - 0.06 ** 2), P.z + 0.06)
    for s, sg in SIDES:
        p.arm(s, hm + V(sg * 0.045, 0, 0), pole=V(sg, 0, 0) if f == 0 else V(sg, 0, 0.6))
        hip = p.j['hip_' + s]
        p.leg(s, V(sg * 0.27, hip.y + 0.56, 0.08), pole=V(sg * 0.3, 0.3, 1), foot_dir=(0, 1, 0))

    def equipment():
        eq.bench((0, -0.055, 0.44), length=1.05, yaw=math.pi / 2)
        # Mancuerna colgando vertical: las palmas sostienen el disco de arriba.
        eq.dumbbell(hm - V(0, 0, 0.075), (0, 0, 1))
    return p, equipment


@spec('pajaros-banco-inclinado', az=42, el=13, margin=0.95)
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


@spec('face-pull-suelo', az=40, el=12, margin=1.1, frame_equipment=False)
def face_pull_suelo(f):
    P = V(0, 0, 0.145)
    up = nrm((0, -0.06, 1))
    p = Pose(P, up, (0, 1, 0), head_dir=(0, 0, 1))
    base = V(0, 1.22, 0)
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

@spec('curl-barra', az=38, el=8, margin=0.95)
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
        eq.barbell(bar, length=1.4, plate_r=0.13)
    return p, equipment


@spec('curl-martillo-cruzado', az=22, el=8, margin=0.95)
def curl_martillo_cruzado(f):
    p = Pose((0, 0, 0.97))
    p.stand_legs(width=0.12)
    hands, axes = {}, {}
    for s, sg in SIDES:
        sh = p.j['sh_' + s]
        if f == 1 and s == 'r':
            h = V(-0.07, 0.22, 1.32)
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



# ---------- Core ----------

@spec('woodchopper-polea', az=20, el=10, margin=0.97)
def woodchopper(f):
    # Columna a la izquierda de la figura (-X): arranca arriba a la izquierda y baja cruzando
    # hasta la cadera derecha.
    base = V(-1.05, 0.45, 0)
    pz = 2.05
    pul = pulley_pt(base, pz, (1, -0.4, 0))
    if f == 0:
        yaw, up, P = -66, nrm((-0.1, 0, 1)), V(-0.03, 0, 0.95)
    else:
        yaw, up, P = 50, nrm((0.1, 0.15, 1)), V(0.03, 0.03, 0.91)
    fw = V(math.sin(math.radians(yaw)), math.cos(math.radians(yaw)), 0)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.25))
    shm = (p.j['sh_r'] + p.j['sh_l']) / 2
    hm = shm + nrm(pul - shm) * 0.54 if f == 0 else V(0.26, 0.27, 0.86)
    cdir = nrm(pul - hm)
    ax = p.j['sh_r'] - p.j['sh_l']
    ax = nrm(ax - cdir * ax.dot(cdir))
    for s, sg in SIDES:
        p.arm(s, hm + ax * sg * 0.045, pole=V(sg * 0.3, -0.5, -1) if f == 0 else -fw * 0.3 + V(0, 0, -1) + p.right * sg * 0.4)
        # El pie de atrás pivota (talón arriba) hacia el lado del giro.
        piv = (f == 0 and s == 'r') or (f == 1 and s == 'l')
        an = V(sg * 0.22, 0.0, 0.15 if piv else 0.08)
        fd = V(-0.45 if f == 0 else 0.45, 1, 0) if piv else V(sg * 0.2, 1, 0)
        p.leg(s, an, pole=nrm(V(sg * 0.3, 1, 0) + fw), foot_dir=fd, toe_down=28 if piv else 0)

    def equipment():
        eq.cable_column(base, pz, (1, -0.4, 0))
        apex = d_handle(hm, ax, pul - hm)
        eq.cable(pul, apex)
    return p, equipment


@spec('toques-talones', az=8, el=50, margin=1.0, frame_equipment=False)
def toques_talones(f):
    sg = 1 if f == 0 else -1      # 0: hacia el talón derecho (+X); 1: hacia el izquierdo
    P = V(0, 0, 0.12 + 0.012)
    up = nrm((sg * 0.75, -1, 0.42))
    p = Pose(P, up, (0, 0.3, 1), head_dir=nrm(up + V(0, 0, 0.45) + V(sg * 0.2, 0, 0)))
    for s, ss in SIDES:
        an = V(ss * 0.2, 0.38, 0.095)
        p.leg(s, an, pole=V(ss * 0.15, 0.1, 1), foot_dir=(0, 1, 0))
    for s, ss in SIDES:
        sh = p.j['sh_' + s]
        if ss == sg:      # brazo que busca el talón
            heel = p.j['heel_' + s]
            tgt = heel + V(ss * 0.06, -0.04, 0.05)
            d = tgt - sh
            h = sh + d.normalized() * min(d.length, reach(176))
            p.arm(s, h, pole=V(ss * 0.3, 0, 1))
        else:              # el otro, al costado y despegado del piso
            h = sh + nrm((ss * 0.12, 1, 0.02)) * reach(172)
            p.arm(s, h, pole=V(ss * 0.3, 0, 1))

    def equipment():
        dark_mat((0, -0.1), (0.8, 1.75))
    return p, equipment


# ---------- Piernas ----------

def _squat_bottom(ank_x=0.17, shin_deg=32, thigh_up_deg=5, torso_deg=40):
    """Pelvis para el fondo de una sentadilla con los tobillos en (±ank_x, 0, 0.08)."""
    b = math.radians(shin_deg)
    knee = V(ank_x + 0.04, 0.43 * math.sin(b), 0.08 + 0.43 * math.cos(b))
    dx = knee.x - L['hip']
    yz = math.sqrt(L['thigh'] ** 2 - dx * dx)
    t = math.radians(thigh_up_deg)
    hip = V(L['hip'], knee.y - yz * math.cos(t), knee.z + yz * math.sin(t))
    up = tilt(torso_deg)
    return V(0, hip.y, hip.z) + up * 0.04, up


@spec('sentadilla', az=40, el=12, margin=0.95)
def sentadilla(f):
    if f == 0:
        P, up = V(0, -0.01, 0.97), V(0, 0, 1)
    else:
        P, up = _squat_bottom()
    fw = nrm(V(0, 1, 0) - up * up.y)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.15))
    bar = P + up * 0.47 - fw * 0.09
    for s, sg in SIDES:
        out = p.right * sg
        p.arm(s, V(sg * 0.42, bar.y, bar.z), pole=-up - fw * 0.5 + out * 0.3)
        p.leg(s, V(sg * 0.17, 0, 0.08), pole=V(sg * 0.3, 1, 0.1), foot_dir=(sg * 0.25, 1, 0))

    def equipment():
        eq.barbell(bar)
    return p, equipment


@spec('peso-muerto-rumano', az=36, el=8, margin=0.95)
def peso_muerto_rumano(f):
    if f == 0:
        P, up = V(0, 0, 0.965), V(0, 0, 1)
    else:
        th, flex, hy = 64, 32, 0.33
        D = (L['thigh'] + L['shin']) * math.cos(math.radians(flex / 2))
        hip = V(0, -hy, 0.08 + math.sqrt(D * D - hy * hy))
        up = tilt(th)
        P = hip + up * 0.04
    fw = nrm(V(0, 1, 0) - up * up.y)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.2))
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.13, 0, 0.08), pole=V(0, 1, 0), foot_dir=(sg * 0.1, 1, 0))
    sh = p.j['sh_r']
    # La barra baja pegada a las piernas (los brazos se inclinan apenas hacia atrás).
    by = 0.1 if f == 0 else p.j['kn_r'].y + 0.085
    bar = V(0, by, sh.z - math.sqrt(reach(172) ** 2 - 0.05 ** 2 - (sh.y - by) ** 2))
    for s, sg in SIDES:
        p.arm(s, V(sg * 0.24, bar.y, bar.z), pole=V(sg * 0.3, -1, 0))

    def equipment():
        eq.barbell(bar)
    return p, equipment


@spec('prensa', az=80, el=12, margin=0.95)
def prensa(f):
    b = math.radians(40)
    up, fw = V(0, -math.cos(b), math.sin(b)), V(0, math.sin(b), math.cos(b))
    P = V(0, 0, 0.55)
    p = Pose(P, up, fw, head_dir=nrm(up + fw * 0.25))
    d = V(0, math.cos(math.radians(45)), math.sin(math.radians(45)))   # rieles a 45°
    fdir = V(0, -d.z, d.y)                                              # "arriba" de la plataforma
    hipm = P - up * 0.04
    D = 0.84 if f == 0 else 0.608
    ankles = {}
    for s, sg in SIDES:
        an = hipm + d * D + V(sg * 0.15, 0, 0)
        p.leg(s, an, pole=V(sg * 0.15, -0.7, 0.7), foot_dir=fdir)
        ankles[s] = an
        p.arm(s, P + V(sg * 0.3, 0.06, -0.05), pole=V(sg * 0.6, -0.4, -0.3))
    C = (ankles['r'] + ankles['l']) / 2 + d * 0.03
    C.x = 0
    dn = V(0, d.z, -d.y)        # perpendicular a los rieles, hacia abajo

    def equipment():
        # Respaldo reclinado y asiento.
        slab(P - fw * 0.11 - up * 0.1, P - fw * 0.11 + up * 0.88, fw, 0.42, 0.08)
        sdir = V(0, math.cos(math.radians(18)), math.sin(math.radians(18)))
        sn = V(0, -sdir.z, sdir.y)
        s0 = P - sn * 0.1 - sdir * 0.12
        slab(s0, s0 + sdir * 0.36, sn, 0.42, 0.08)
        top = P - fw * 0.2 + up * 0.5
        eq.rod(top, V(0, top.y, 0.04), 0.035)
        eq.rod(P - fw * 0.2 - V(0, 0, 0.1), V(0, P.y - 0.05, 0.04), 0.04)
        # Manijas a los costados del asiento.
        for s, sg in SIDES:
            h = p.j['hand_' + s]
            eq.rod(h - V(0.05 * sg, 0, 0), h + V(0.06 * sg, 0, 0), 0.016, 'steel')
            eq.rod(h + V(0.06 * sg, 0, 0), V(h.x + 0.06 * sg, h.y, 0.04), 0.02)
        # Rieles a 45° debajo del carro (desplazados hacia adelante-abajo de la línea de los pies).
        rl = hipm + dn * 0.34
        r0, r1 = rl + d * 0.32, rl + d * 1.55
        for sg in (1, -1):
            o = V(sg * 0.22, 0, 0)
            eq.rod(r0 + o, r1 + o, 0.028, 'steel')
            eq.rod(V(o.x, r0.y, 0.04), r0 + o, 0.035)
            eq.rod(V(o.x, r1.y, 0.04), r1 + o + V(0, 0, 0.06), 0.04)
        eq.rod(r1 + V(-0.3, 0, 0.06), r1 + V(0.3, 0, 0.06), 0.035)
        eq.box((0, (P.y - 0.35 + r1.y + 0.15) / 2, 0.02), (0.72, r1.y + 0.5 - P.y, 0.04))
        # Plataforma (perpendicular a los rieles) y carro que corre sobre ellos.
        obox(C + fdir * 0.06 + d * 0.025, (1, 0, 0), d, (0.7, 0.05, 0.62), 'frame', 0.01)
        sled = C + dn * 0.27 + d * 0.22
        obox(sled, (1, 0, 0), d, (0.5, 0.42, 0.07), 'frame', 0.01)
        for sg in (1, -1):
            eq.rod(C + d * 0.05 + fdir * 0.1 + V(sg * 0.2, 0, 0), sled + d * 0.1 + V(sg * 0.2, 0, 0), 0.025)
            horn = sled + d * 0.1 + V(sg * 0.25, 0, 0)
            eq.rod(horn, horn + V(sg * 0.2, 0, 0), 0.022, 'steel')
            for k in range(2):
                eq.disc(horn + V(sg * (0.06 + 0.05 * k), 0, 0), (1, 0, 0), 0.17, 0.045)
    return p, equipment


@spec('sillon-cuadriceps', az=72, el=10, margin=0.95)
def sillon_cuadriceps(f):
    up = nrm((0, -0.18, 1))
    seat_z = 0.56
    P = V(0, -0.2, seat_z + 0.095)
    p = Pose(P, up, (0, 1, 0), head_dir=(0, 0.08, 1))
    fw = p.fwd
    th = 0 if f == 0 else 1                     # 0: tibia vertical, 1: pierna recta
    shin = V(0, 0, -1) if th == 0 else V(0, 1, 0.02)
    front = V(0, 1, 0) if th == 0 else V(0, -0.02, 1)
    knees = {}
    for s, sg in SIDES:
        hip = p.j['hip_' + s]
        k = hip + nrm(V(sg * 0.01, 1, 0)) * L['thigh']
        knees[s] = k
        leg_knee(p, s, k, shin, foot_dir=V(0, 1, 0) if th == 0 else V(0, 0.15, 1))
        p.arm(s, P + V(sg * 0.29, 0.1, -0.1), pole=V(sg * 0.5, -0.5, 0))
    km = (knees['r'] + knees['l']) / 2
    km.x = 0
    roller = km + shin * 0.36 + front * 0.102

    def equipment():
        # Asiento y respaldo.
        slab(V(0, P.y - 0.14, seat_z), V(0, km.y - 0.06, seat_z), (0, 0, 1), 0.44, 0.08)
        slab(P - fw * 0.11 - up * 0.05, P - fw * 0.11 + up * 0.72, fw, 0.4, 0.08)
        eq.rod((0, P.y + 0.1, seat_z - 0.08), (0, P.y + 0.1, 0.04), 0.04)
        bk = P - fw * 0.2 + up * 0.4
        eq.rod(bk, V(0, bk.y, 0.04), 0.035)
        eq.box((0, (bk.y + km.y + 0.25) / 2, 0.02), (0.75, km.y + 0.35 - bk.y, 0.04))
        # Manijas al costado del asiento.
        for s, sg in SIDES:
            h = p.j['hand_' + s]
            eq.rod(h - V(0, 0.07, 0), h + V(0, 0.07, 0), 0.016, 'steel')
            eq.rod(h + V(0, 0.07, 0), V(h.x, h.y + 0.07, seat_z - 0.04), 0.018)
        # Brazo de palanca con pivote en el eje de la rodilla (lado izquierdo, lejos de la cámara).
        piv = V(-0.3, km.y, km.z)
        eq.rod((-0.3, km.y + 0.05, 0.04), piv, 0.04)
        eq.disc(piv, (1, 0, 0), 0.07, 0.05, 'gold')
        end = V(-0.3, roller.y, roller.z)
        eq.rod(piv, end, 0.026)
        eq.rod(end, roller + V(-0.2, 0, 0), 0.02, 'steel')
        eq.pad_roller(roller, (1, 0, 0), 0.38, 0.05)
    return p, equipment


@spec('camilla-isquios', az=80, el=12, margin=0.95)
def camilla_isquios(f):
    PZ = 0.72
    P = V(0, 0.0, PZ + 0.11)
    p = Pose(P, (0, -1, 0), (0, 0, -1), head_dir=nrm((0, -1, 0.12)))
    flex = 0 if f == 0 else 110
    t = math.radians(flex)
    shin = V(0, math.cos(t), math.sin(t))
    back = V(0, -math.sin(t), math.cos(t))           # cara posterior de la pierna
    knees = {}
    for s, sg in SIDES:
        hip = p.j['hip_' + s]
        k = hip + nrm(V(0, 1, -0.06)) * L['thigh']
        knees[s] = k
        fd = V(0, 0.25, -1) if f == 0 else -back
        leg_knee(p, s, k, shin, foot_dir=fd)
        out = p.right * sg
        p.arm(s, P + V(0, -0.6, -0.2) + out * 0.24, pole=out + V(0, 0.4, 0.5))
    km = (knees['r'] + knees['l']) / 2
    km.x = 0
    roller = km + shin * 0.37 + back * 0.102

    def equipment():
        y0, y1 = km.y - 0.06, P.y - 0.62
        slab(V(0, y1, PZ), V(0, y0, PZ), (0, 0, 1), 0.36, 0.08)
        for y in (y1 + 0.15, y0 - 0.12):
            eq.rod((0, y, PZ - 0.08), (0, y, 0.04), 0.04)
        eq.box((0, (y1 + km.y + 0.4) / 2, 0.02), (0.7, km.y + 0.5 - y1, 0.04))
        # Manijas adelante, debajo de la colchoneta.
        for s, sg in SIDES:
            h = p.j['hand_' + s]
            eq.rod(h - V(0.06, 0, 0) * (1 if h.x > 0 else -1), h + V(0.06, 0, 0) * (1 if h.x > 0 else -1), 0.016, 'steel')
            o = V(h.x + (0.06 if h.x > 0 else -0.06), h.y, h.z)
            eq.rod(o, V(o.x, y1 + 0.1, PZ - 0.08), 0.018)
        # Palanca con pivote en el eje de la rodilla (lado lejos de la cámara: -X).
        piv = V(-0.3, km.y, km.z)
        eq.rod((-0.3, km.y, 0.04), piv, 0.04)
        eq.disc(piv, (1, 0, 0), 0.07, 0.05, 'gold')
        end = V(-0.3, roller.y, roller.z)
        eq.rod(piv, end, 0.026)
        eq.rod(end, roller + V(-0.2, 0, 0), 0.02, 'steel')
        eq.pad_roller(roller, (1, 0, 0), 0.38, 0.05)
    return p, equipment


@spec('aductores', az=15, el=26, margin=0.95)
def aductores(f):
    up = nrm((0, -0.22, 1))
    seat_z = 0.53
    P = V(0, -0.05, seat_z + 0.095)
    p = Pose(P, up, (0, 1, 0), head_dir=(0, 0.1, 1))
    fw = p.fwd
    spread = math.radians(38 if f == 0 else 4)
    pads = {}
    for s, sg in SIDES:
        hip = p.j['hip_' + s]
        td = V(sg * math.sin(spread), math.cos(spread), 0)
        k = hip + td * L['thigh']
        leg_knee(p, s, k, V(sg * 0.03, 0.12, -1), foot_dir=V(sg * 0.15, 1, 0))
        med = V(-sg * math.cos(spread), math.sin(spread), 0)
        pads[s] = (k + med * 0.078 - td * 0.03, td, med)
        p.arm(s, P + V(sg * 0.3, 0.12, -0.08), pole=V(sg * 0.5, -0.5, 0))

    def equipment():
        slab(V(0, P.y - 0.16, seat_z), V(0, P.y + 0.24, seat_z), (0, 0, 1), 0.46, 0.08)
        slab(P - fw * 0.11 - up * 0.05, P - fw * 0.11 + up * 0.75, fw, 0.42, 0.08)
        eq.rod((0, P.y, seat_z - 0.08), (0, P.y, 0.04), 0.045)
        bk = P - fw * 0.2 + up * 0.45
        eq.rod(bk, V(0, bk.y, 0.04), 0.035)
        eq.box((0, 0.1, 0.02), (1.0, 1.0, 0.04))
        for s, sg in SIDES:
            h = p.j['hand_' + s]
            eq.rod(h - V(0, 0.07, 0), h + V(0, 0.07, 0), 0.016, 'steel')
            eq.rod(h - V(0, 0.07, 0), V(h.x, h.y - 0.07, seat_z - 0.04), 0.018)
            # Brazo móvil: pivote vertical bajo el asiento, almohadilla en la cara interna de la rodilla
            # y apoyo para el pie.
            c, td, med = pads[s]
            obox(c - V(0, 0, 0.01), td, med, (0.17, 0.045, 0.15), 'pad', 0.012)
            piv = V(sg * 0.07, P.y + 0.2, seat_z - 0.14)
            eq.disc(piv, (0, 0, 1), 0.05, 0.05, 'gold')
            under = V(c.x, c.y, seat_z - 0.14) + med * 0.03
            eq.rod(piv, under, 0.025)
            eq.rod(under, c + med * 0.03 - V(0, 0, 0.09), 0.022)
            an = p.j['an_' + s]
            peg = V(an.x, an.y + 0.02, 0.06)
            eq.rod(under, V(c.x, c.y, 0.06) + med * 0.03, 0.02)
            eq.rod(V(c.x, c.y, 0.06) + med * 0.03, peg + V(-sg * 0.04, 0, 0), 0.018)
            obox(peg + V(0, 0.02, -0.01), (1, 0, 0), (0, 1, 0), (0.16, 0.26, 0.025), 'frame', 0.006)
    return p, equipment


@spec('gemelos-smith-escalon', az=74, el=4, margin=0.99)
def gemelos_smith(f):
    yb = 0.06                                   # línea de la planta del antepié sobre el borde del escalón
    td = -24 if f == 0 else 42                  # 0: talón abajo; 1: en puntas
    fd = nrm(V(0, 1, -math.tan(math.radians(td))))
    an_y = yb - fd.y * 0.15
    an_z = 0.15 - fd.z * 0.15 + 0.04
    P = V(0, an_y + 0.01, an_z + 0.895)
    p = Pose(P, (0, 0, 1), head_dir=(0, 0.05, 1))
    bar = P + V(0, 0, 0.47) - V(0, 0.09, 0)
    for s, sg in SIDES:
        p.leg(s, V(sg * 0.12, an_y, an_z), pole=V(0, 1, 0), foot_dir=(0, 1, 0), toe_down=td)
        p.arm(s, V(sg * 0.42, bar.y, bar.z), pole=V(sg * 0.3, -0.5, -1))

    def equipment():
        eq.smith((0, bar.y, 0), bar_z=bar.z)
        eq.step_block((0, yb + 0.12, 0), size=(0.6, 0.32, 0.12))
    return p, equipment
