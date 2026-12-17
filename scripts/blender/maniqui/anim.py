# Animación de los ejercicios: cuadros intermedios entre la pose de inicio (0) y la de fin (1),
# con fondo transparente y sombra de contacto, para que el maniquí flote sobre tarjetas de vidrio.
#
#   python anim.py -- <clave> [<clave> ...] [--out DIR] [--frames 10] [--samples 32] [--res 540x360]
#                     [--exposure 0.85] [--rim] [--dry] [--pack-only]
#
#   --dry        no renderiza: arma las poses intermedias y muestra los chequeos (largos de huesos,
#                equipo pegado a las manos, pies plantados). Sirve para revisar las 69 claves en segundos.
#   --pack-only  solo empaqueta los PNG ya renderizados en DIR/frames/<clave>/ a WebP.
#
# Salida en DIR (por defecto ./anim): frames/<clave>/<clave>_NN.png, <clave>.webp (animado, ida y
# vuelta), <clave>-0.webp y <clave>-1.webp (cuadros fijos con alfa).
#
# Cómo interpola
# - Maniquí: el torso es rígido (pelvis interpolada, giro del torso con slerp). Brazos y piernas por
#   cinemática directa en el espacio del torso: la dirección de cada hueso se interpola con slerp y el
#   largo es el del cuadro 0 (un lerp de articulaciones achica los miembros a mitad del gesto). Si una
#   mano o un tobillo no se mueve entre los dos cuadros (pies en el piso, manos en la barra), ese miembro
#   va por cinemática inversa hacia el punto fijo, así no patina.
# - Equipo: se arma el de los dos cuadros y se aparea por orden de creación. Cada pieza (barra,
#   mancuerna, manija: lo que crea una llamada de equip.py o de un helper de poses_*.py) se mueve
#   rígida, colgada del "portador" respecto del cual se mueve menos: una mano, las dos manos, un pie,
#   el torso o el mundo (en el mundo, con movimiento de tornillo: palancas que giran sobre su eje).
#   Los cilindros que cambian de largo (cables) se rearman entre sus dos extremos.
import functools, inspect, math, os, re, sys, time
import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import render as R  # noqa: E402  (también importa studio, rig, equip y poses)
import rig  # noqa: E402
import equip as eq  # noqa: E402
import poses  # noqa: E402

RES = (540, 360)
FRAMES = 10
SAMPLES = 32
EXPOSURE = 0.85       # render.py usa 0.85 (pensado para el ciclorama blanco)
PLANT = 0.02          # un extremo que se mueve menos que esto queda "plantado" (IK)
QI = Quaternion()
SIDES = ('r', 'l')
# Ajustes por clave. 'pierna'/'brazo': forzar el modo del miembro; 'pelvis_arriba': la pelvis sube
# (metros) a mitad del gesto. Caminata: dos zancadas; las piernas van como péndulos (FK), no
# arrastrando los pies por el piso, y la pelvis sube al pasar por el apoyo medio.
OVERRIDES = {'caminata': {'pierna': 'fk', 'pelvis_arriba': 0.045}}
FORCE = {}


# ---------------------------------------------------------------------------
# Registro del equipo: qué objetos crea cada llamada (grupo rígido) y en qué orden.
# ---------------------------------------------------------------------------

class _Rec:
    objs = []
    depth = 0
    gid = 0


def _install_hooks():
    if getattr(eq, '_anim_hooked', False):
        return
    orig_put = eq._put

    def _put(o, mat):
        r = orig_put(o, mat)
        _Rec.objs.append((o, _Rec.gid))
        return r
    eq._put = _put

    def wrap(mod, name, fn):
        @functools.wraps(fn)
        def w(*a, **k):
            if _Rec.depth == 0:
                _Rec.gid += 1
            _Rec.depth += 1
            try:
                return fn(*a, **k)
            finally:
                _Rec.depth -= 1
        setattr(mod, name, w)

    mods = [eq, poses] + [sys.modules[m] for m in ('poses_a', 'poses_b', 'poses_c') if m in sys.modules]
    for mod in mods:
        for name, fn in list(vars(mod).items()):
            if inspect.isfunction(fn) and fn.__module__ == mod.__name__ and name not in ('materials', 'collection', '_put', 'spec'):
                wrap(mod, name, fn)
    eq._anim_hooked = True


def capture(spec, f):
    _Rec.objs, _Rec.depth = [], 0
    spec['equip'](f)
    items = list(_Rec.objs)
    return spec['pose'](f), items


# ---------------------------------------------------------------------------
# Geometría
# ---------------------------------------------------------------------------

def basis(p):
    return Matrix((p.right, p.fwd, p.up)).transposed()


def arc(a, b):
    return Vector(a).rotation_difference(Vector(b))


def slerp_dir(a, b, t):
    return QI.slerp(arc(a, b), t) @ Vector(a)


def canon(d):
    """Base ortonormal (columnas x, y, z) con z = d."""
    d = Vector(d).normalized()
    h = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
    x = (h - d * h.dot(d)).normalized()
    return Matrix((x, d.cross(x), d)).transposed()


def canon_x(d):
    """Base ortonormal con x = d."""
    d = Vector(d).normalized()
    h = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))
    y = (h - d * h.dot(d)).normalized()
    return Matrix((d, y, d.cross(y))).transposed()


def smoothstep(u):
    return u * u * (3 - 2 * u)


def local_co(me):
    a = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def xform(M, pts):
    m = np.array(M)
    return pts @ m[:3, :3].T + m[:3, 3]


def base_name(o):
    return re.sub(r'\.\d+$', '', o.name)


# ---------------------------------------------------------------------------
# Pose intermedia
# ---------------------------------------------------------------------------

class Posed:
    """Lo mínimo que usa rig.build: j, up, fwd, right, head_dir."""

    def __init__(self, j, B, head_dir):
        self.j = j
        self.right, self.fwd, self.up = (B.col[i].copy() for i in range(3))
        self.head_dir = head_dir
        self.pelvis = j['pelvis']


TORSO = ('chest', 'neck', 'sh_r', 'sh_l', 'hip_r', 'hip_l')


def _fk(j, p0, p1, t, Bt, B0i, B1i, bones):
    for par, ch in bones:
        d0 = B0i @ (p0.j[ch] - p0.j[par])
        d1 = B1i @ (p1.j[ch] - p1.j[par])
        j[ch] = j[par] + Bt @ slerp_dir(d0.normalized(), d1.normalized(), t) * d0.length


def _bend(p, root, mid, end, Bi=None):
    """Hacia dónde se dobla el codo/rodilla (componente del hueso proximal perpendicular a raíz-extremo)."""
    ax = (p.j[end] - p.j[root]).normalized()
    v = p.j[mid] - p.j[root]
    v = v - ax * v.dot(ax)
    return Bi @ v if Bi is not None else v


def _pole(v0, v1, t, fallback):
    if v0.length < 0.02 and v1.length < 0.02:
        return fallback
    if v0.length < 0.02:
        v0 = v1
    if v1.length < 0.02:
        v1 = v0
    return slerp_dir(v0.normalized(), v1.normalized(), t)


def limb_mode(p0, p1, root, mid, end):
    """'fijo': el extremo no se mueve (pies en el piso, manos en la barra) -> IK al punto fijo.
    'ik': gesto compuesto (se mueven mucho las dos articulaciones: press, remo, jalón) -> IK con el
    extremo en línea recta en el espacio del torso (si no, las manos se abren a mitad del press).
    'fk': gesto aislado (domina una articulación: curl, vuelos, extensiones) -> arcos por FK."""
    if planted(p0, p1, end):
        return 'fijo'
    B0i, B1i = basis(p0).transposed(), basis(p1).transposed()
    u0, u1 = B0i @ (p0.j[mid] - p0.j[root]), B1i @ (p1.j[mid] - p1.j[root])
    a_root = u0.angle(u1, 0.0)

    def flex(p):
        return (p.j[mid] - p.j[root]).angle(p.j[end] - p.j[mid], 0.0)
    d_flex = abs(flex(p1) - flex(p0))
    big, small = max(a_root, d_flex), min(a_root, d_flex)
    return 'ik' if big > math.radians(15) and small > 0.4 * big else 'fk'


def _limb(j, p0, p1, t, Bt, B0i, B1i, root, mid, end, fallback_pole):
    mode = FORCE.get('pierna' if root.startswith('hip') else 'brazo') or limb_mode(p0, p1, root, mid, end)
    if mode == 'fk':
        _fk(j, p0, p1, t, Bt, B0i, B1i, [(root, mid), (mid, end)])
        return mode
    a = (p0.j[mid] - p0.j[root]).length
    b = (p0.j[end] - p0.j[mid]).length
    if mode == 'fijo':
        target = p0.j[end].lerp(p1.j[end], t)
        pole = _pole(_bend(p0, root, mid, end), _bend(p1, root, mid, end), t, fallback_pole)
    else:
        e0 = B0i @ (p0.j[end] - p0.j['pelvis'])
        e1 = B1i @ (p1.j[end] - p1.j['pelvis'])
        target = j['pelvis'] + Bt @ e0.lerp(e1, t)
        pole = Bt @ _pole(_bend(p0, root, mid, end, B0i), _bend(p1, root, mid, end, B1i), t, Bt.transposed() @ fallback_pole)
    j[mid], j[end] = rig.two_bone(j[root], target, a, b, pole)
    return mode


def grip(j, p0, p1, t, Bt, B0i, B1i, arms):
    """Agarre a dos manos (barra, una mancuerna tomada con las dos): si la separación entre las manos es
    la misma en los dos cuadros, se mantiene a mitad del gesto. Sin esto, la FK de cada brazo por su
    lado abre o cierra las manos y se deslizan sobre la barra. Se recoloca cada mano alrededor del punto
    medio y el brazo se resuelve con IK usando el codo de la FK como polo."""
    if len(arms) < 2 or 'fijo' in arms.values():
        return
    s0 = B0i @ (p0.j['hand_r'] - p0.j['hand_l'])
    s1 = B1i @ (p1.j['hand_r'] - p1.j['hand_l'])
    if (s1 - s0).length > 0.03:
        return
    mid = (j['hand_r'] + j['hand_l']) / 2
    sep = Bt @ s0.lerp(s1, t)
    for s, k in (('r', 0.5), ('l', -0.5)):
        sh, target = j['sh_' + s], mid + sep * k
        ax = (target - sh).normalized()
        pole = j['el_' + s] - sh
        pole = pole - ax * pole.dot(ax)
        if pole.length < 1e-4:
            continue
        a = (p0.j['el_' + s] - p0.j['sh_' + s]).length
        b = (p0.j['hand_' + s] - p0.j['el_' + s]).length
        j['el_' + s], j['hand_' + s] = rig.two_bone(sh, target, a, b, pole)


def planted(p0, p1, k):
    return (p0.j[k] - p1.j[k]).length < PLANT


def interp_pose(p0, p1, t):
    B0, B1 = basis(p0), basis(p1)
    B0i, B1i = B0.transposed(), B1.transposed()
    Bt = B0.to_quaternion().slerp(B1.to_quaternion(), t).to_matrix()
    pel = p0.j['pelvis'].lerp(p1.j['pelvis'], t) + Vector((0, 0, FORCE.get('pelvis_arriba', 0.0) * math.sin(math.pi * t)))
    j = {'pelvis': pel}
    for k in TORSO:
        l0 = B0i @ (p0.j[k] - p0.j['pelvis'])
        l1 = B1i @ (p1.j[k] - p1.j['pelvis'])
        j[k] = pel + Bt @ l0.lerp(l1, t)
    hd = Bt @ slerp_dir(B0i @ p0.head_dir, B1i @ p1.head_dir, t)
    j['head'] = j['neck'] + hd * (p0.j['head'] - p0.j['neck']).length

    def child_dir(k, par, world):
        d0, d1 = p0.j[k] - p0.j[par], p1.j[k] - p1.j[par]
        if world:
            return slerp_dir(d0.normalized(), d1.normalized(), t) * d0.length
        return Bt @ slerp_dir((B0i @ d0).normalized(), (B1i @ d1).normalized(), t) * d0.length
    arms = {s: _limb(j, p0, p1, t, Bt, B0i, B1i, 'sh_' + s, 'el_' + s, 'hand_' + s, -Bt.col[1])
            for s in SIDES if 'el_' + s in p0.j and 'el_' + s in p1.j}
    grip(j, p0, p1, t, Bt, B0i, B1i, arms)
    for s, mode in arms.items():
        fd = (j['hand_' + s] - j['el_' + s]).normalized()
        j['wr_' + s] = j['el_' + s] + fd * (p0.j['wr_' + s] - p0.j['el_' + s]).length
        h0, h1 = p0.j['hdir_' + s], p1.j['hdir_' + s]
        if mode == 'fijo':
            j['hdir_' + s] = slerp_dir(h0, h1, t)
        else:
            j['hdir_' + s] = Bt @ slerp_dir(B0i @ h0, B1i @ h1, t)
    for s in SIDES:
        if 'kn_' + s in p0.j and 'kn_' + s in p1.j:
            mode = _limb(j, p0, p1, t, Bt, B0i, B1i, 'hip_' + s, 'kn_' + s, 'an_' + s, Bt.col[1])
            for k in ('toe_' + s, 'heel_' + s):
                j[k] = j['an_' + s] + child_dir(k, 'an_' + s, mode == 'fijo')
    return Posed(j, Bt, hd)


BONES = [('pelvis', 'chest'), ('chest', 'neck'), ('neck', 'head')] + [
    b for s in SIDES for b in (('sh_' + s, 'el_' + s), ('el_' + s, 'wr_' + s), ('wr_' + s, 'hand_' + s),
                               ('hip_' + s, 'kn_' + s), ('kn_' + s, 'an_' + s), ('an_' + s, 'toe_' + s), ('an_' + s, 'heel_' + s))]


# ---------------------------------------------------------------------------
# Portadores: marcos 4x4 que pueden llevar equipo
# ---------------------------------------------------------------------------

def carriers(p, ref):
    """Marcos en la pose p. Los que giran (antebrazo, brazo, pierna, muslo, las dos manos) transportan
    su orientación desde la pose de referencia (cuadro 0) con el arco más corto, en el espacio del
    torso: sin giros espurios y coherentes con la FK. Los "_pt" siguen la posición de una articulación
    con la orientación del torso (carros, plataformas y postes que no giran)."""
    B, B0 = basis(p), basis(ref)
    Bi, B0i = B.transposed(), B0.transposed()
    J, Rj = p.j, ref.j

    def frame(origin, d, d_ref, canon_fn=canon):
        dl, dl0 = (Bi @ d).normalized(), (B0i @ d_ref).normalized()
        M = (B @ arc(dl0, dl).to_matrix() @ canon_fn(dl0)).to_4x4()
        M.translation = origin
        return M

    def point(origin):
        M = B.to_4x4()
        M.translation = origin
        return M
    C = {'world': Matrix.Identity(4), 'torso': point(J['pelvis'])}
    for s in SIDES:
        if 'el_' + s in J and 'el_' + s in Rj:
            C['hand_' + s] = frame(J['hand_' + s], J['hand_' + s] - J['el_' + s], Rj['hand_' + s] - Rj['el_' + s])
            C['hand_pt_' + s] = point(J['hand_' + s])
            C['uarm_' + s] = frame(J['el_' + s], J['el_' + s] - J['sh_' + s], Rj['el_' + s] - Rj['sh_' + s])
            C['elbow_pt_' + s] = point(J['el_' + s])
        if 'kn_' + s in J and 'kn_' + s in Rj:
            C['foot_' + s] = frame(J['an_' + s], J['an_' + s] - J['kn_' + s], Rj['an_' + s] - Rj['kn_' + s])
            C['foot_pt_' + s] = point(J['an_' + s])
            C['thigh_' + s] = frame(J['kn_' + s], J['kn_' + s] - J['hip_' + s], Rj['kn_' + s] - Rj['hip_' + s])
            C['knee_pt_' + s] = point(J['kn_' + s])
    if 'hand_r' in C and 'hand_l' in C:
        hr, hl = J['hand_r'], J['hand_l']
        C['hands'] = frame((hr + hl) / 2, hr - hl, Rj['hand_r'] - Rj['hand_l'], canon_x)
        C['hands_pt'] = point((hr + hl) / 2)
    return C


def anchors(p):
    """Puntos del cuerpo (sobre el eje de los huesos) que tocan lo que lleva cada portador."""
    J = p.j

    def seg(a, b, n=6, t0=0.0, t1=1.0):
        return np.array([tuple(J[a].lerp(J[b], t0 + (t1 - t0) * k / (n - 1))) for k in range(n)])
    A = {'torso': np.concatenate([seg('pelvis', 'neck', 6), seg('sh_r', 'sh_l', 5), seg('hip_r', 'hip_l', 3),
                                  np.array([tuple(J['head'])])])}
    for s in SIDES:
        if 'el_' + s in J:
            A['hand_' + s] = A['hand_pt_' + s] = seg('el_' + s, 'hand_' + s, 6, 0.3, 1.0)
            A['uarm_' + s] = seg('sh_' + s, 'el_' + s, 5, 0.3, 1.0)
            A['elbow_pt_' + s] = np.concatenate([seg('sh_' + s, 'el_' + s, 3, 0.6, 1.0), seg('el_' + s, 'hand_' + s, 3, 0.0, 0.4)])
        if 'kn_' + s in J:
            A['foot_' + s] = A['foot_pt_' + s] = np.concatenate([seg('kn_' + s, 'an_' + s, 5, 0.4, 1.0), seg('heel_' + s, 'toe_' + s, 4)])
            A['thigh_' + s] = seg('hip_' + s, 'kn_' + s, 5, 0.3, 1.0)
            A['knee_pt_' + s] = np.concatenate([seg('hip_' + s, 'kn_' + s, 3, 0.6, 1.0), seg('kn_' + s, 'an_' + s, 3, 0.0, 0.4)])
    if 'hand_r' in A and 'hand_l' in A:
        A['hands'] = A['hands_pt'] = np.concatenate([seg('hand_l', 'hand_r', 9), A['hand_r'], A['hand_l']])
    return A


def _gate(name):
    return 0.25 if name == 'torso' else 0.11


def _penalty(name):
    """Desempate (metros sumados al error): primero lo que se agarra; los "_pt" solo ganan si el
    movimiento es claramente una traslación (si no, una mancuerna dejaría de girar con el antebrazo)."""
    if '_pt' in name:
        return 0.008
    return {'hands': 0.0, 'hand_r': 0.0005, 'hand_l': 0.0005, 'torso': 0.001}.get(name, 0.0015)


def _rel_err(C0, C1, pts0, pts1):
    a = xform(C0.inverted(), pts0)
    b = xform(C1.inverted(), pts1)
    return float(np.mean(np.linalg.norm(b - a, axis=1)))


def _turn(m, F0, F1):
    """Cuánto gira la pieza (radianes) vista desde los marcos F0/F1. Cilindros: solo el eje."""
    r0 = (F0.inverted() @ m['M0']).decompose()[1]
    r1 = (F1.inverted() @ m['M1']).decompose()[1]
    kind = base_name(m['o'])
    if kind.startswith('Sphere'):
        return 0.0
    if kind.startswith('Cylinder'):
        return (r0 @ Vector((0, 0, 1))).angle(r1 @ Vector((0, 0, 1)), 0.0)
    return r0.rotation_difference(r1).angle


def choose_carrier(C0, C1, A0, A1, pts0, pts1, dist, werr, turns=True):
    """turns=False: la pieza no gira respecto del torso, así que valen los portadores "_pt"."""
    """Portador respecto del cual la pieza se mueve menos, entre los que la tocan en los dos cuadros
    (dist(f, puntos) = distancia de la pieza a esos puntos). Si ninguno cercano la explica, vale uno
    lejano que la explique exacta (p. ej. la esquina de una palanca del pec-deck sobre la mano)."""
    best, berr = 'world', werr
    errs = {}

    def near(name):
        if name in ('hands', 'hands_pt'):     # lo que se agarra con las dos manos
            return all(dist(f, A[k]) <= _gate(name) for f, A in ((0, A0), (1, A1)) for k in ('hand_r', 'hand_l'))
        return name in A0 and dist(0, A0[name]) <= _gate(name) and dist(1, A1[name]) <= _gate(name)
    for name in C0:
        if name == 'world' or (turns and '_pt' in name):
            continue
        errs[name] = _rel_err(C0[name], C1[name], pts0, pts1)
        if not near(name):
            continue
        e = errs[name] + _penalty(name)
        if e < berr - 1e-4:
            best, berr = name, e
    if berr > 0.015:
        for name, e in errs.items():
            if e < 0.008 and e < berr:
                best, berr = name, e
    return best, berr


def _sample(co, n=80):
    step = max(1, len(co) // n)
    return co[::step]


def proxy(o, co, n=None):
    """Puntos que representan la pieza (coordenadas locales) y su radio: el eje de los cilindros (así el
    giro de una barra sobre sí misma no cuenta como movimiento) y el centro de las esferas."""
    kind = base_name(o)
    if kind.startswith('Cylinder'):
        z0, z1 = co[:, 2].min(), co[:, 2].max()
        n = n or max(2, int(math.ceil((z1 - z0) / 0.04)) + 1)
        pts = np.zeros((n, 3))
        pts[:, 2] = np.linspace(z0, z1, n)
        return pts, np.full(n, max(np.ptp(co[:, 0]), np.ptp(co[:, 1])) / 2)
    if kind.startswith('Sphere'):
        return co.mean(axis=0)[None, :], np.array([np.ptp(co[:, 0]) / 2])
    pts = _sample(co)
    return pts, np.zeros(len(pts))


def group_points(members, f):
    pts, rad = [], []
    for m in members:
        n = len(proxy(m['o'], m['co0'])[0])     # misma cantidad de puntos en los dos cuadros
        q, r = proxy(m['o'], m['co%d' % f], n)
        pts.append(xform(m['M%d' % f], q))
        rad.append(r)
    return np.concatenate(pts), np.concatenate(rad)


def shape_dist(o, co, M, pts):
    """Distancia mínima entre la superficie de una pieza (malla co, matriz M) y los puntos pts."""
    pts = np.atleast_2d(np.asarray(pts, dtype=np.float64))
    kind = base_name(o)
    if kind.startswith('Cylinder') or kind.startswith('Sphere'):
        q, r = proxy(o, co)
        qw = xform(M, q)
        d = np.linalg.norm(pts[:, None, :] - qw[None, :, :], axis=2) - r[None, :]
        return float(d.min())
    lo, hi = co.min(axis=0), co.max(axis=0)      # caja (en el espacio local de la pieza)
    loc = xform(M.inverted(), pts)
    w = xform(M, np.clip(loc, lo, hi))
    return float(np.linalg.norm(pts - w, axis=1).min())


def member_dist(m, f, pts):
    return shape_dist(m['o'], m['co%d' % f], m['M%d' % f], pts)


def group_dist(members, f, pts):
    return min(member_dist(m, f, pts) for m in members)


# ---------------------------------------------------------------------------
# Plan de movimiento del equipo
# ---------------------------------------------------------------------------

def _screw_params(dR, b):
    if dR.w < 0:
        dR = -dR
    ang = dR.angle
    if ang < 1e-6:
        return None, 0.0, None, b
    u = dR.axis.normalized()
    bpar = u * b.dot(u)
    bperp = b - bpar
    c = 0.5 * (bperp + u.cross(bperp) / math.tan(ang / 2))
    return u, ang, c, bpar


def screw(params, t):
    """Movimiento de tornillo parcial (t de 0 a 1) entre la identidad y X = [dR | b]."""
    u, ang, c, bpar = params
    if u is None:
        return Matrix.Translation(bpar * t)
    Rt = Quaternion(u, ang * t).to_matrix()
    M = Rt.to_4x4()
    M.translation = c - Rt @ c + bpar * t
    return M


def _resid_t(resid, t):
    lr, rr, sr = resid
    return Matrix.LocRotScale(lr * t, QI.slerp(rr, t), Vector((1, 1, 1)).lerp(sr, t))


def _is_cyl(m):
    return base_name(m['o']).startswith('Cylinder')


def _is_stretch_rod(m):
    co0, co1 = m['co0'], m['co1']
    if not _is_cyl(m) or co0.shape != co1.shape:
        return False
    z0, z1 = np.ptp(co0[:, 2]), np.ptp(co1[:, 2])
    xy0, xy1 = np.ptp(co0[:, :2], axis=0), np.ptp(co1[:, :2], axis=0)
    return abs(z0 - z1) > 1e-4 and np.allclose(xy0, xy1, atol=1e-5)


def _moves(m):
    return not (m['mesh_same'] and m['M0'] == m['M1'])


def _rod_ends(m):
    h0 = np.ptp(m['co0'][:, 2]) / 2
    h1 = np.ptp(m['co1'][:, 2]) / 2
    return [(m['M0'] @ Vector((0, 0, sg * h0)), m['M1'] @ Vector((0, 0, sg * h1))) for sg in (-1, 1)]


def _snap(e0, e1, targets, tol=0.03):
    """Pieza que toca el extremo en los dos cuadros y lo lleva consigo (el extremo casi no se desplaza
    sobre ella). Devuelve (pieza, extremo en coordenadas locales de la pieza en 0 y en 1) o None."""
    best, berr = None, 1e9
    for tg in targets:
        if member_dist(tg, 0, [e0]) > tol or member_dist(tg, 1, [e1]) > tol:
            continue
        l0, l1 = tg['M0'].inverted() @ e0, tg['M1'].inverted() @ e1
        err = ((tg['M0'] @ l1) - e0).length
        if err < 0.02 and err < berr:
            best, berr = (tg, l0, l1), err
    return best


def plan_equipment(items0, items1, p0, p1):
    """Aparea el equipo de los dos cuadros y decide cómo se mueve cada pieza.
    Deja vivos los objetos del cuadro 0 (son los que se animan) y borra los del cuadro 1."""
    plan = dict(groups=[], rods=[], warnings=[], swap=None)
    names0 = [(base_name(o), len(o.data.vertices)) for o, _ in items0]
    names1 = [(base_name(o), len(o.data.vertices)) for o, _ in items1]
    if names0 != names1:
        plan['warnings'].append(f'equipo distinto entre cuadros ({len(items0)} vs {len(items1)} objetos): se cambia de golpe a la mitad')
        plan['swap'] = ([o for o, _ in items0], [o for o, _ in items1])
        return plan
    bpy.context.view_layer.update()
    C0, C1 = carriers(p0, p0), carriers(p1, p0)
    A0, A1 = anchors(p0), anchors(p1)
    groups, allm = {}, []
    for (o0, g), (o1, _) in zip(items0, items1):
        co0, co1 = local_co(o0.data), local_co(o1.data)
        m = dict(o=o0, M0=o0.matrix_basis.copy(), M1=o1.matrix_basis.copy(), co0=co0, co1=co1,
                 mesh_same=np.allclose(co0, co1, atol=1e-6))
        groups.setdefault(g, []).append(m)
        allm.append(m)

    # Varillas sueltas que se mueven (palancas, cables, postes de máquina): si sus dos extremos tocan
    # otras piezas, se dibujan entre esos extremos y no pueden despegarse. Los cables que cambian de
    # largo van siempre por extremos (el extremo que no toca nada sigue a un portador).
    lone = [mem[0] for mem in groups.values() if len(mem) == 1 and _is_cyl(mem[0]) and _moves(mem[0])]
    stretch = [m for m in allm if _is_stretch_rod(m)]
    cand = {id(m): m for m in lone + stretch}
    stretch_ids = {id(m) for m in stretch}
    driven = {}
    # 1.ª pasada: apoyos = piezas que no son varillas candidatas. 2.ª pasada (solo cables que cambian de
    # largo): también sirven de apoyo las varillas sueltas que quedaron como piezas rígidas.
    for pas in (0, 1):
        targets = [m for m in allm if id(m) not in cand or (pas == 1 and id(m) not in driven and id(m) not in stretch_ids)]
        for m in cand.values():
            if id(m) in driven or (pas == 1 and id(m) not in stretch_ids):
                continue
            ends = [_snap(e0, e1, [x for x in targets if x is not m]) for e0, e1 in _rod_ends(m)]
            if all(ends) or pas == 1:
                driven[id(m)] = (m, ends)
    for m, ends in driven.values():
        spec = []
        for (e0, e1), sn in zip(_rod_ends(m), ends):
            if sn:
                spec.append(('pieza', sn[0], sn[1], sn[2]))
            else:
                P0, P1 = np.array([tuple(e0)]), np.array([tuple(e1)])
                best, _e = choose_carrier(C0, C1, A0, A1, P0, P1,
                                          lambda f, pts, P=(P0, P1): float(np.min(np.linalg.norm(pts - P[f], axis=1))),
                                          (e1 - e0).length, turns=False)
                spec.append(('portador', best, C0[best].inverted() @ e0, C1[best].inverted() @ e1))
        plan['rods'].append(dict(o=m['o'], L0=float(np.ptp(m['co0'][:, 2])), ends=spec, m=m))

    for g, members in groups.items():
        rigid = [m for m in members if id(m) not in driven]
        if not rigid:
            continue
        pts0, rad = group_points(rigid, 0)
        pts1, _ = group_points(rigid, 1)
        werr = float(np.mean(np.linalg.norm(pts1 - pts0, axis=1)))
        if werr < 1e-5 and not any(_moves(m) for m in rigid):
            plan['groups'].append(dict(carrier='static', err=0.0, members=rigid))
            continue
        turns = _turn(rigid[0], C0['torso'], C1['torso']) > math.radians(8)
        best, berr = choose_carrier(C0, C1, A0, A1, pts0, pts1, lambda f, pts: group_dist(rigid, f, pts), werr, turns)
        plan['groups'].append(dict(carrier=best, err=berr, werr=werr, members=rigid, pts=(pts0, pts1, rad)))
    # Piezas chicas que tocan otra pieza que se mueve (topes de una barra, ganchos, bolas de una cuerda):
    # si van mejor colgadas de esa pieza que de un portador del cuerpo, se cuelgan de ella.
    movers = [g for g in plan['groups'] if g['carrier'] != 'static']
    for g in movers:
        if g['err'] <= 0.003:
            continue
        pts0, pts1, rad = g['pts']
        for par in movers:
            if par is g or par['carrier'] == 'pieza':
                continue
            if any(min(member_dist(pm, f, P) for pm in par['members']) - float(rad.max()) > 0.02 for f, P in ((0, pts0), (1, pts1))):
                continue
            pm = par['members'][0]
            e = _rel_err(pm['M0'], pm['M1'], pts0, pts1)
            if e < g['err'] - 1e-4:
                g.update(carrier='pieza', parent=pm, parent_g=par, err=e)
    for g in movers:
        rigid, best = g['members'], g['carrier']
        if best == 'pieza':
            I0, I1 = g['parent']['M0'].inverted(), g['parent']['M1'].inverted()
        else:
            I0, I1 = C0[best].inverted(), C1[best].inverted()
        prim = rigid[0]
        l0, r0, _ = (I0 @ prim['M0']).decompose()
        l1, r1, _ = (I1 @ prim['M1']).decompose()
        kind = base_name(prim['o'])
        if kind.startswith('Sphere'):
            dR = Quaternion()
        elif kind.startswith('Cylinder'):  # simétrico alrededor de su eje: solo importa el eje
            dR = arc(r0 @ Vector((0, 0, 1)), r1 @ Vector((0, 0, 1)))
        else:
            dR = r1 @ r0.inverted()
        b = l1 - dR @ l0
        X1 = Matrix.Translation(b) @ dR.to_matrix().to_4x4()
        for m in rigid:
            m['rel0'] = I0 @ m['M0']
            resid = (X1 @ m['rel0']).inverted() @ (I1 @ m['M1'])
            m['resid'] = resid.decompose()
        g['screw'] = _screw_params(dR, b)
    for o, _ in items1:
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me.users == 0:
            bpy.data.meshes.remove(me)
    return plan


def apply_equipment(plan, pt, p0, t):
    if plan['swap']:
        a, b = plan['swap']
        for o in a:
            o.hide_render = t >= 0.5
        for o in b:
            o.hide_render = t < 0.5
        return
    Ct = carriers(pt, p0)
    def depth(g):       # una pieza colgada de otra que también cuelga: primero la de arriba
        n = 0
        while g['carrier'] == 'pieza':
            g, n = g['parent_g'], n + 1
        return n
    order = sorted([g for g in plan['groups'] if g['carrier'] != 'static'], key=depth)
    for g in order:
        C = g['parent']['o'].matrix_basis if g['carrier'] == 'pieza' else Ct[g['carrier']]
        X = C @ screw(g['screw'], t)
        for m in g['members']:
            m['o'].matrix_basis = X @ m['rel0'] @ _resid_t(m['resid'], t)
            if not m['mesh_same']:
                co = m['co0'] + (m['co1'] - m['co0']) * t
                m['o'].data.vertices.foreach_set('co', co.ravel())
                m['o'].data.update()
    for r in plan['rods']:
        pts = []
        for kind, ref, e0, e1 in r['ends']:
            M = ref['o'].matrix_basis if kind == 'pieza' else Ct[ref]
            pts.append(M @ e0.lerp(e1, t))
        a, b = pts
        d = b - a
        r['o'].matrix_basis = Matrix.LocRotScale((a + b) / 2, d.to_track_quat('Z', 'Y'), Vector((1, 1, max(d.length, 1e-4) / r['L0'])))


def describe(plan):
    out = []
    for g in plan['groups']:
        names = ','.join(sorted({base_name(m['o']) for m in g['members']}))
        if g['carrier'] == 'static':
            out.append(f'  estático   x{len(g["members"])} ({names})')
        else:
            c = g['carrier'] if g['carrier'] != 'pieza' else 'pieza ' + base_name(g['parent']['o'])
            out.append(f'  {c:<11}  x{len(g["members"])} ({names}) error rel {g["err"]*100:.1f} cm (mundo {g["werr"]*100:.1f} cm)')
    for r in plan['rods']:
        ends = [f'pieza {base_name(e[1]["o"])}' if e[0] == 'pieza' else e[1] for e in r['ends']]
        out.append(f'  varilla por extremos: {ends[0]} y {ends[1]}')
    return '\n'.join(out + ['  AVISO: ' + w for w in plan['warnings']])


# ---------------------------------------------------------------------------
# Escena
# ---------------------------------------------------------------------------

def remove_figure():
    for c in [c for c in bpy.data.collections if c.name.startswith('Maniqui')]:
        for o in list(c.objects):
            me = o.data
            bpy.data.objects.remove(o, do_unlink=True)
            if me is not None and me.users == 0:
                bpy.data.meshes.remove(me)
        bpy.data.collections.remove(c)


def scene_points(include_equipment=True, step=3):
    pts = []
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.name == 'Ciclorama' or o.hide_render:
            continue
        coll = o.users_collection[0].name if o.users_collection else ''
        if not include_equipment and coll == 'Equipo':
            continue
        pts.append(xform(o.matrix_world, local_co(o.data)[::step]))
    return np.concatenate(pts)


def shadow_points(pts, light_loc, zmax=0.35):
    """Proyección al piso desde la luz clave (solo lo cercano al piso: la sombra de contacto)."""
    L = np.array(light_loc)
    q = pts[pts[:, 2] < zmax]
    k = L[2] / (L[2] - q[:, 2])
    s = L + (q - L) * k[:, None]
    s[:, 2] = 0
    return s


def fit_camera(cam, sc, pts, pad=0.06, bottom_extra=0.02):
    """Ajusta lente y desplazamiento para encuadrar justo los puntos (cámara fija en posición y dirección)."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    W, H = RES
    P = cam.calc_matrix_camera(dg, x=W, y=H)
    PV = np.array(P @ cam.matrix_world.inverted())
    h = np.c_[pts, np.ones(len(pts))] @ PV.T
    ndc = h[:, :2] / h[:, 3:4]
    x0, y0 = ndc.min(axis=0)
    x1, y1 = ndc.max(axis=0)
    y0 -= bottom_extra * 2
    k = min(2 * (1 - 2 * pad) / (x1 - x0), 2 * (1 - 2 * pad) / (y1 - y0))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    cam.data.lens *= k
    cam.data.shift_x = k * cx / 2
    cam.data.shift_y = k * cy / 2 * H / W
    return k


def setup_scene(samples, rim=True):
    R.RES = RES
    sc, marble, gold = R.scene()
    sc.view_settings.exposure = EXPOSURE
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.use_persistent_data = True
    # El ciclorama sigue dando el rebote de luz y los reflejos, pero la cámara no lo ve: la sombra la
    # toma un disco "atrapasombras" debajo de la figura (add_catcher). Más barato que hacer atrapasombras
    # a todo el ciclorama (los píxeles fuera del disco no se calculan) y la sombra queda igual.
    cyc = bpy.data.objects['Ciclorama']
    cyc.visible_camera = False
    cyc.visible_shadow = False
    return sc, marble, gold


def add_catcher(lo, hi):
    c = (lo + hi) / 2
    r = max(2.0, 1.5 * math.hypot(hi.x - lo.x, hi.y - lo.y) / 2 + 0.8)
    bpy.ops.mesh.primitive_circle_add(vertices=96, radius=r, fill_type='NGON', location=(c.x, c.y, 0.0005))
    d = bpy.context.active_object
    d.name = 'Sombra'
    d.is_shadow_catcher = True
    d.visible_diffuse = d.visible_glossy = d.visible_transmission = False
    return d


def add_rim(cam, center, energy=700):
    """Contraluz suave detrás de la figura (respecto de la cámara): despega el mármol del fondo oscuro.
    No proyecta sombra, para no sumar una segunda sombra en el piso."""
    d = cam.location - center
    dh = Vector((d.x, d.y, 0)).normalized()
    loc = center - dh * 3.0 + Vector((0, 0, 2.4))
    ld = bpy.data.lights.new('Rim', 'AREA')
    ld.size, ld.energy, ld.color = 2.5, energy, (1.0, 0.96, 0.9)
    ld.use_shadow = False
    o = bpy.data.objects.new('Rim', ld)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (center - loc).to_track_quat('-Z', 'Y').to_euler()
    return o


# ---------------------------------------------------------------------------
# Chequeos numéricos
# ---------------------------------------------------------------------------

def _contacts(plan, pt):
    """Para cada pieza que se mueve: distancia de su superficie al cuerpo o a otra pieza (lo que esté
    más cerca). Si a mitad del gesto crece respecto de los extremos, la pieza "flota"."""
    body = np.concatenate(list(anchors(pt).values()))
    every = [m for g in plan['groups'] for m in g['members']] + [r['m'] for r in plan['rods']]
    out = {}
    for g in plan['groups']:
        if g['carrier'] == 'static':
            continue
        for m in g['members']:
            M = m['o'].matrix_basis
            q, r = proxy(m['o'], m['co0'])
            qw = xform(M, q)
            d = shape_dist(m['o'], m['co0'], M, body) - 0.07
            for x in every:
                if x is not m:
                    d = min(d, shape_dist(x['o'], x['co0'], x['o'].matrix_basis, qw) - float(r.max()))
            out[id(m)] = (base_name(m['o']), g['carrier'], max(d, 0.0))
    return out


def check(p0, p1, plan, ts):
    worst_bone = 0.0
    foot_drift = 0.0
    hands = {}
    contact = {}
    for t in ts:
        pt = interp_pose(p0, p1, t)
        for a, b in BONES:
            if a in p0.j and b in p0.j and b in pt.j:
                worst_bone = max(worst_bone, abs((pt.j[b] - pt.j[a]).length - (p0.j[b] - p0.j[a]).length))
        for s in SIDES:
            if 'an_' + s in p0.j and planted(p0, p1, 'an_' + s):
                foot_drift = max(foot_drift, (pt.j['an_' + s] - p0.j['an_' + s]).length)
        apply_equipment(plan, pt, p0, t)
        if plan['swap']:
            continue
        for g in plan['groups']:            # mano contra lo que agarra
            c = g['carrier']
            if not c.startswith('hand'):
                continue
            sides = SIDES if c.startswith('hands') else (c[-1],)
            for s in sides:
                d = min(shape_dist(m['o'], m['co0'], m['o'].matrix_basis, [pt.j['hand_' + s]]) for m in g['members'])
                hands.setdefault((id(g), s), []).append(d)
        for k, v in _contacts(plan, pt).items():
            contact.setdefault(k, []).append(v)
    hand_gap = max([max(v) - max(v[0], v[-1]) for v in hands.values()] or [0.0])   # solo lo que se abre a mitad
    floats = []
    for v in contact.values():
        ds = [x[2] for x in v]
        extra = max(ds) - max(ds[0], ds[-1])
        if extra > 0.02:
            floats.append(f'{v[0][0]}({v[0][1]}) +{extra * 100:.0f} cm')
    return dict(bone=worst_bone, hand_gap=hand_gap, foot=foot_drift, floats=floats)


# ---------------------------------------------------------------------------
# Render y empaquetado
# ---------------------------------------------------------------------------

def frame_ts(n):
    return [smoothstep(i / (n - 1)) for i in range(n)]


def animate(key, out, n=FRAMES, samples=SAMPLES, dry=False, rim=False):
    spec = poses.SPECS[key]
    FORCE.clear()
    FORCE.update(OVERRIDES.get(key, {}))
    t_start = time.time()
    sc, marble, gold = setup_scene(samples, rim)
    p0, items0 = capture(spec, 0)
    p1, items1 = capture(spec, 1)
    plan = plan_equipment(items0, items1, p0, p1)
    ts = frame_ts(n)
    modes = {f'{lbl}_{sd}': limb_mode(p0, p1, *(k + sd for k in ks)) for sd in SIDES
             for lbl, ks in (('brazo', ('sh_', 'el_', 'hand_')), ('pierna', ('hip_', 'kn_', 'an_')))
             if ks[1] + sd in p0.j and ks[1] + sd in p1.j}
    print(f'[{key}] miembros: ' + ' '.join(f'{k}={v}' for k, v in modes.items()), flush=True)
    print(f'[{key}] equipo:\n{describe(plan)}', flush=True)
    chk = check(p0, p1, plan, [i / 8 for i in range(9)])
    print(f'[{key}] chequeo: hueso {chk["bone"]*1000:.2f} mm · mano-equipo {chk["hand_gap"]*1000:.1f} mm · '
          f'pie plantado {chk["foot"]*1000:.1f} mm · flotan: {", ".join(chk["floats"]) or "nada"}', flush=True)
    if dry:
        return dict(key=key, plan=describe(plan), check=chk, warnings=plan['warnings'])

    # Encuadre: igual que render.py (caja común de los cuadros 0 y 1), después se ajusta lente y
    # desplazamiento a lo que ocupan todos los cuadros más la sombra de contacto.
    los, his, pts = [], [], []
    key_light = bpy.data.objects['Clave'].location.copy()
    for i, t in enumerate(ts):
        pt = interp_pose(p0, p1, t)
        remove_figure()
        rig.build(pt, marble, gold)
        apply_equipment(plan, pt, p0, t)
        bpy.context.view_layer.update()
        fig = [o for o in bpy.data.objects if o.users_collection and o.users_collection[0].name.startswith('Maniqui')]
        eqp = [o for o in bpy.data.objects if o.users_collection and o.users_collection[0].name == 'Equipo'
               and spec.get('frame_equipment', True) and not o.hide_render]
        if i in (0, n - 1):
            lo, hi = R.bbox(fig + eqp)
            los.append(lo); his.append(hi)
        p = scene_points(spec.get('frame_equipment', True))
        pts += [p, shadow_points(p, key_light)]
    lo = Vector(map(min, *los)); hi = Vector(map(max, *his))
    lo.z = min(lo.z, 0.0)
    cam = R.place_camera(lo, hi, spec.get('az', 60), spec.get('el', 10), spec.get('lens', 50), spec.get('margin', 1.06))
    zoom = fit_camera(cam, sc, np.concatenate(pts))
    add_catcher(lo, hi)
    if rim:
        add_rim(cam, (lo + hi) / 2)
    setup_s = time.time() - t_start
    fdir = os.path.join(out, 'frames', key)
    os.makedirs(fdir, exist_ok=True)
    times = []
    for i, t in enumerate(ts):
        pt = interp_pose(p0, p1, t)
        remove_figure()
        rig.build(pt, marble, gold)
        apply_equipment(plan, pt, p0, t)
        sc.render.filepath = os.path.join(fdir, f'{key}_{i:02d}.png')
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        times.append(time.time() - t0)
        print(f'[{key}] cuadro {i} t={t:.3f} {times[-1]:.1f} s', flush=True)
    return dict(key=key, check=chk, zoom=zoom, setup=setup_s, times=times, total=time.time() - t_start)


def finish_alpha(im, haze=(6, 18), frac=0.04):
    """Retoque del alfa antes de empaquetar.
    - Sombra (píxeles negros semitransparentes del atrapasombras): se borra el velo muy tenue que deja
      la luz del cielo lejos de la figura (alfa < ~4%) y queda la sombra de contacto.
    - Bordes del cuadro: el alfa se atenúa en una franja fina, así una sombra que llega al borde no
      termina en un corte duro sobre la tarjeta."""
    from PIL import Image
    a = np.asarray(im, dtype=np.float32).copy()
    al = a[..., 3]
    shadow = (a[..., :3].max(axis=2) < 12) & (al < 250)
    lo, hi = haze
    x = np.clip((al - lo) / (hi - lo), 0, 1)
    al[shadow] *= (x * x * (3 - 2 * x))[shadow]
    w, h = im.size
    n = max(2, int(min(w, h) * frac))
    ramp = np.minimum(1, np.arange(max(w, h)) / n)
    fx = np.minimum(ramp[:w], ramp[:w][::-1])
    fy = np.minimum(ramp[:h], ramp[:h][::-1])
    al *= np.outer(fy, fx)
    a[..., 3] = al
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')


def pack(key, out, fps=9, hold=450, quality=80, method=5):
    """WebP animado ida y vuelta + cuadros fijos. El alfa va sin pérdida (alpha_quality=100): con menos
    de ~80 libwebp lo cuantiza a ~12 niveles y la sombra se ve en escalones. method=5: el 6 ahorra ~10%
    pero tarda ~70 s por clave con alfa sin pérdida."""
    from PIL import Image
    fdir = os.path.join(out, 'frames', key)
    files = sorted(f for f in os.listdir(fdir) if f.startswith(key + '_') and f.endswith('.png'))
    ims = [finish_alpha(Image.open(os.path.join(fdir, f)).convert('RGBA')) for f in files]
    seq = ims + ims[-2:0:-1]                     # ida y vuelta sin repetir los extremos
    dur = [round(1000 / fps)] * len(seq)
    dur[0] = dur[len(ims) - 1] = hold
    path = os.path.join(out, f'{key}.webp')
    seq[0].save(path, save_all=True, append_images=seq[1:], duration=dur, loop=0,
                quality=quality, method=method, lossless=False, alpha_quality=100)
    ims[0].save(os.path.join(out, f'{key}-0.webp'), quality=82, method=6, alpha_quality=100)
    ims[-1].save(os.path.join(out, f'{key}-1.webp'), quality=82, method=6, alpha_quality=100)
    return {f: os.path.getsize(os.path.join(out, f)) for f in (f'{key}.webp', f'{key}-0.webp', f'{key}-1.webp')}


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

    def opt(name, default, cast=str):
        if name in argv:
            i = argv.index(name)
            v = argv[i + 1]
            del argv[i:i + 2]
            return cast(v)
        return default
    out = opt('--out', os.path.join(os.getcwd(), 'anim'))
    n = opt('--frames', FRAMES, int)
    samples = opt('--samples', SAMPLES, int)
    EXPOSURE = opt('--exposure', EXPOSURE, float)
    w, h = opt('--res', f'{RES[0]}x{RES[1]}').split('x')
    RES = (int(w), int(h))
    flags = {a for a in argv if a.startswith('--')}
    keys = [a for a in argv if not a.startswith('--')] or list(poses.SPECS)
    unknown = [k for k in keys if k not in poses.SPECS]
    if unknown:
        sys.exit(f'claves desconocidas: {unknown}')
    _install_hooks()
    os.makedirs(out, exist_ok=True)
    for k in keys:
        if '--pack-only' not in flags:
            r = animate(k, out, n, samples, dry='--dry' in flags, rim='--rim' in flags)
            if 'times' in r:
                print(f'[{k}] render {sum(r["times"]):.0f} s ({sum(r["times"]) / len(r["times"]):.1f} s/cuadro), '
                      f'total {r["total"]:.0f} s, zoom {r["zoom"]:.2f}x', flush=True)
        if '--dry' not in flags:
            sizes = pack(k, out)
            print(f'[{k}] ' + ' · '.join(f'{f} {s / 1024:.0f} KB' for f, s in sizes.items()), flush=True)
        print('LISTO', k, flush=True)
