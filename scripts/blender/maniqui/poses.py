# Poses de cada ejercicio: inicio (0) y fin (1), con su equipamiento.
# Convención: la figura mira hacia +Y y +Z es arriba. Cámara: az (grados) alrededor de Z;
# az=0 la ve de frente, az=90 desde su derecha (perfil).
import math
from mathutils import Vector
import equip as eq
from rig import Pose, L

V = lambda *a: Vector(a)
SPECS = {}


def spec(key, az=60, el=10, **kw):
    def deco(fn):
        SPECS[key] = dict(az=az, el=el, pose=lambda f: fn(f)[0], equip=lambda f: fn(f)[1](), **kw)
        return fn
    return deco


def lerp(a, b, t):
    return a + (b - a) * t


# ---------- Pecho ----------

@spec('press-banca', az=38, el=26)
def press_banca(f):
    p = Pose(pelvis=(0, 0.28, 0.55), up=(0, -1, 0), fwd=(0, 0, 1), head_dir=(0, -1, 0.15))
    sh_z = p.j['sh_r'].z
    bar_z = sh_z + (0.555 if f == 0 else 0.1)
    bar_y = p.j['sh_r'].y + (0.02 if f == 0 else 0.1)
    for s, sg in (('r', 1), ('l', -1)):
        p.arm(s, V(sg * 0.29, bar_y, bar_z), pole=V(sg * 1, 0.1, -0.6))
        p.leg(s, V(sg * 0.24, 0.78, 0.09), pole=V(sg * 0.2, 0.3, 1))

    def equipment():
        eq.bench((0, -0.08, 0.44), length=1.2, yaw=math.pi / 2)  # a lo largo de la figura
        eq.barbell((0, bar_y, bar_z))
    return p, equipment


# ---------- Hombros ----------

@spec('elevaciones-laterales', az=18, el=6)
def vuelos_laterales(f):
    p = Pose(pelvis=(0, 0, 0.97), up=(0, 0.06, 1), fwd=(0, 1, 0))
    p.stand_legs()
    hands = {}
    for s, sg in (('r', 1), ('l', -1)):
        sh = p.j['sh_' + s]
        if f == 0:
            h = sh + V(sg * 0.1, 0.07, -0.56)
            p.arm(s, h, pole=V(sg * 0.6, -0.4, 0))
        else:
            h = sh + V(sg * 0.55, 0.06, -0.04)
            p.arm(s, h, pole=V(0, -0.3, 1))
        hands[s] = h

    def equipment():
        for h in hands.values():
            eq.dumbbell(h, (0, 1, 0))
    return p, equipment


# Los demás ejercicios viven en dos archivos (se trabajan en paralelo sin pisarse).
import traceback  # noqa: E402
for _mod in ('poses_a', 'poses_b', 'poses_c'):
    try:
        __import__(_mod)
    except ModuleNotFoundError:
        pass
    except Exception:  # un error en un archivo no frena al otro
        traceback.print_exc()
