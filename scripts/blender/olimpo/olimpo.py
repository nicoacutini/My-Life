# Escena "Olimpo": columnata de mármol sobre las nubes, al atardecer. Fondo de la app en capas.
#
#   python olimpo.py -- --assets DIR --out DIR [--res 900x1950] [--samples 96] [--mood dia|noche] [--pass todo|cielo|templo]
#
# Recursos (CC0, Poly Haven) en --assets: hdri/<cielo>.hdr, tex/marble_01_{Diffuse,Rough,nor_gl}.jpg,
# bust/marble_bust_01_2k.gltf. Ver README.md en esta carpeta para bajarlos.
import bpy, bmesh, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

ASSETS = arg('--assets', '.')
OUT = arg('--out', '.')
W, H = map(int, arg('--res', '900x1950').split('x'))
SAMPLES = int(arg('--samples', '96'))
MOOD = arg('--mood', 'dia')
PASS = arg('--pass', 'todo')
NIGHT = MOOD == 'noche'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast' if not NIGHT else 'AgX - High Contrast'
sc.view_settings.exposure = 0.0 if not NIGHT else float(arg('--exp', '0.2'))


def node(nt, kind, loc=(0, 0), **props):
    n = nt.nodes.new(kind)
    n.location = loc
    for k, v in props.items():
        setattr(n, k, v)
    return n


# ---------- Cielo ----------
world = bpy.data.worlds.new('Cielo')
sc.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes['Background']
env = node(wn, 'ShaderNodeTexEnvironment', (-400, 0))
SKY = arg('--sky', 'kloppenheim_02_puresky' if NIGHT else 'kloppenheim_06_puresky')
env.image = bpy.data.images.load(os.path.join(ASSETS, 'hdri', SKY + '.hdr'))
mp = node(wn, 'ShaderNodeMapping', (-600, 0))
tc = node(wn, 'ShaderNodeTexCoord', (-800, 0))
wn.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
# El sol del HDRI (az 40,6°, elev 4,6°) queda al fondo de la columnata, apenas a la derecha.
mp.inputs['Rotation'].default_value = (0, 0, math.radians(float(arg('--sky-rot', '-129'))))
wn.links.new(mp.outputs['Vector'], env.inputs['Vector'])
wn.links.new(env.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 1.0 if not NIGHT else float(arg('--sky-str', '0.28'))


# ---------- Materiales ----------
def tex(name, colorspace='sRGB'):
    img = bpy.data.images.load(os.path.join(ASSETS, 'tex', name))
    img.colorspace_settings.name = colorspace
    return img


def marble(name, scale=1.0, gloss=0.55, tint=(1, 1, 1, 1), uv=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    co = node(nt, 'ShaderNodeTexCoord', (-1000, 0))
    mpp = node(nt, 'ShaderNodeMapping', (-800, 0))
    mpp.inputs['Scale'].default_value = (scale, scale, scale)
    nt.links.new(co.outputs['UV' if uv else 'Object'], mpp.inputs['Vector'])
    diff = node(nt, 'ShaderNodeTexImage', (-500, 200), image=tex('marble_01_Diffuse.jpg'))
    rough = node(nt, 'ShaderNodeTexImage', (-500, -100), image=tex('marble_01_Rough.jpg', 'Non-Color'))
    nor = node(nt, 'ShaderNodeTexImage', (-500, -400), image=tex('marble_01_nor_gl.jpg', 'Non-Color'))
    if not uv:
        for t in (diff, rough, nor):
            t.projection = 'BOX'
            t.projection_blend = 0.3
    for t in (diff, rough, nor):
        nt.links.new(mpp.outputs['Vector'], t.inputs['Vector'])
    mul = node(nt, 'ShaderNodeMix', (-200, 200))
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0
    mul.inputs['B'].default_value = tint
    nt.links.new(diff.outputs['Color'], mul.inputs['A'])
    nt.links.new(mul.outputs['Result'], p.inputs['Base Color'])
    rm = node(nt, 'ShaderNodeMath', (-200, -100), operation='MULTIPLY')
    rm.inputs[1].default_value = gloss
    nt.links.new(rough.outputs['Color'], rm.inputs[0])
    nt.links.new(rm.outputs['Value'], p.inputs['Roughness'])
    nm = node(nt, 'ShaderNodeNormalMap', (-200, -400))
    nm.inputs['Strength'].default_value = 0.6
    nt.links.new(nor.outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Subsurface Weight'].default_value = 0.15
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.85, 0.7)
    p.inputs['Subsurface Scale'].default_value = 0.05
    return m


def gold(name='Oro', rough=0.22):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (1.0, 0.66, 0.26, 1)
    p.inputs['Metallic'].default_value = 1.0
    p.inputs['Roughness'].default_value = rough
    return m


M_FLOOR = marble('Piso', scale=0.22, gloss=0.16, tint=(0.96, 0.95, 0.93, 1))
M_STONE = marble('Columna', scale=0.55, gloss=0.8, tint=(0.97, 0.95, 0.92, 1))
M_GOLD = gold()


def obj_from_bm(name, bm, mat, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def box(name, center, size, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + Vector(center)
    return obj_from_bm(name, bm, mat)


def column(x, y, h=7.6, r0=0.44, r1=0.37, flutes=20, mat=None):
    """Columna dórica: basa, fuste estriado con éntasis, equino y ábaco."""
    mat = mat or M_STONE
    bm = bmesh.new()
    n = flutes * 4
    rings = 28
    zb, zt = 0.42, h - 0.62
    prev = None
    for i in range(rings + 1):
        t = i / rings
        z = zb + (zt - zb) * t
        r = r0 + (r1 - r0) * t + 0.03 * math.sin(math.pi * t)       # éntasis
        ring = []
        for k in range(n):
            a = 2 * math.pi * k / n
            fl = 1 - 0.055 * max(0.0, math.cos(a * flutes)) ** 0.6   # estrías
            ring.append(bm.verts.new((x + r * fl * math.cos(a), y + r * fl * math.sin(a), z)))
        if prev:
            for k in range(n):
                bm.faces.new((prev[k], prev[(k + 1) % n], ring[(k + 1) % n], ring[k]))
        prev = ring
    o = obj_from_bm('Fuste', bm, mat, smooth=True)
    # Basa: plinto y toro
    box('Plinto', (x, y, 0.1), (1.25, 1.25, 0.2), mat)
    bpy.ops.mesh.primitive_torus_add(major_radius=r0 + 0.06, minor_radius=0.1, location=(x, y, 0.3))
    t = bpy.context.active_object
    t.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    # Capitel: equino (tronco de cono) y ábaco
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r1 + 0.02, radius2=r1 + 0.26, depth=0.32, location=(x, y, h - 0.46))
    e = bpy.context.active_object
    e.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    box('Abaco', (x, y, h - 0.19), (1.3, 1.3, 0.22), mat)
    # Anillo de oro bajo el capitel (el detalle de la marca)
    bpy.ops.mesh.primitive_torus_add(major_radius=r1 + 0.01, minor_radius=0.025, location=(x, y, h - 0.66))
    g = bpy.context.active_object
    g.data.materials.append(M_GOLD)
    bpy.ops.object.shade_smooth()
    return o


# ---------- Arquitectura ----------
temple = []
before = set(bpy.data.objects)
floor = box('Piso', (0, 18, -0.15), (16, 60, 0.3), M_FLOOR)
# Escalinata que baja hacia las nubes al final
for i in range(5):
    box(f'Escalon{i}', (0, 47.5 + i * 0.6, -0.45 - i * 0.3), (16, 0.6, 0.3), M_FLOOR)
XS = (-3.3, 3.3)
YS = [2.0 + 4.2 * i for i in range(11)]
for x in XS:
    for y in YS:
        column(x, y)
    # Entablamento: arquitrabe, friso con línea de oro y cornisa
    box('Arquitrabe', (x, (YS[0] + YS[-1]) / 2, 7.95), (1.35, YS[-1] - YS[0] + 1.4, 0.7), M_STONE)
    box('Friso', (x, (YS[0] + YS[-1]) / 2, 8.62), (1.3, YS[-1] - YS[0] + 1.4, 0.64), M_STONE)
    box('Filete', (x * 0.885 if x < 0 else x * 0.885, (YS[0] + YS[-1]) / 2, 8.3), (0.04, YS[-1] - YS[0] + 1.4, 0.05), M_GOLD)
    box('Cornisa', (x, (YS[0] + YS[-1]) / 2, 9.1), (1.7, YS[-1] - YS[0] + 1.8, 0.32), M_STONE)
# Vigas transversales (techo abierto): se ve el cielo entre ellas
for y in YS[::2]:
    box('Viga', (0, y, 9.0), (7.4, 0.5, 0.45), M_STONE)
if NIGHT:
    # Braseros de oro encendidos entre las columnas: trípode, cuenco y fuego.
    fire = bpy.data.materials.new('Fuego')
    fire.use_nodes = True
    fp = fire.node_tree.nodes['Principled BSDF']
    fp.inputs['Emission Color'].default_value = (1.0, 0.55, 0.18, 1)
    fp.inputs['Emission Strength'].default_value = 40
    fp.inputs['Base Color'].default_value = (0, 0, 0, 1)
    for x in XS:
        for y in YS[1::3]:
            bx, by = x * 0.7, y + 2.1
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.05, depth=1.9, location=(bx, by, 0.95))
            bpy.context.active_object.data.materials.append(M_GOLD)
            bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.12, radius2=0.42, depth=0.32, location=(bx, by, 2.02))
            bpy.context.active_object.data.materials.append(M_GOLD)
            bpy.ops.object.shade_smooth()
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, location=(bx, by, 2.22), segments=24, ring_count=12)
            fl = bpy.context.active_object
            fl.scale = (1, 1, 0.55)
            fl.data.materials.append(fire)
            ld = bpy.data.lights.new('Brasero', 'POINT')
            ld.energy = float(arg('--brasero', '140'))
            ld.color = (1.0, 0.58, 0.24)
            ld.shadow_soft_size = 0.35
            lo = bpy.data.objects.new('Brasero', ld)
            sc.collection.objects.link(lo)
            lo.location = (bx, by, 2.6)
temple = [o for o in bpy.data.objects if o not in before]

# ---------- Sol ----------
sun_d = bpy.data.lights.new('Sol', 'SUN')
sun_d.energy = float(arg('--sun', '3.0')) if not NIGHT else 0.4
sun_d.color = (1.0, 0.72, 0.45) if not NIGHT else (0.6, 0.7, 1.0)
sun_d.angle = math.radians(1.2)
sun = bpy.data.objects.new('Sol', sun_d)
sc.collection.objects.link(sun)
sun_dir = Vector((-0.03, -0.99, -0.08 if not NIGHT else -0.29)).normalized()  # contraluz: sol (o luna) al fondo
sun.rotation_euler = sun_dir.to_track_quat('-Z', 'Y').to_euler()

# ---------- Cámara ----------
cd = bpy.data.cameras.new('Cam')
cd.lens = float(arg('--lens', '17'))
cd.clip_end = 3000
cam = bpy.data.objects.new('Cam', cd)
sc.collection.objects.link(cam)
# El horizonte (con el sol o la luna) queda alto, detrás del saludo; el piso espejado, detrás de las tarjetas.
cam.location = Vector((0, -3.4, float(arg('--cam-z', '2.3'))))
pitch = math.radians(float(arg('--pitch', '-13')))
target = cam.location + Vector((0, math.cos(pitch), math.sin(pitch))) * 30
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = cam

# ---------- Disco del sol (de día): visible al fondo de la columnata ----------
if not NIGHT and PASS != 'templo':
    sun_mat = bpy.data.materials.new('DiscoSol')
    sun_mat.use_nodes = True
    sp = sun_mat.node_tree.nodes['Principled BSDF']
    sp.inputs['Base Color'].default_value = (0, 0, 0, 1)
    sp.inputs['Emission Color'].default_value = (1.0, 0.78, 0.5, 1)
    sp.inputs['Emission Strength'].default_value = float(arg('--sun-disc', '16'))
    d = -sun_dir
    bpy.ops.mesh.primitive_uv_sphere_add(radius=float(arg('--sun-r', '14')), location=cam.location + d * 700, segments=32, ring_count=16)
    disc = bpy.context.active_object
    disc.data.materials.append(sun_mat)
    disc.visible_shadow = False

# ---------- Bruma (mist) ----------
vl = sc.view_layers[0]
vl.use_pass_mist = True
world.mist_settings.start = 6
world.mist_settings.depth = 60
world.mist_settings.falloff = 'QUADRATIC'

# ---------- Pasadas ----------
if PASS == 'cielo':
    for o in temple:
        o.hide_render = True
elif PASS == 'templo':
    sc.render.film_transparent = True

sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
os.makedirs(OUT, exist_ok=True)
sc.render.filepath = os.path.join(OUT, f'olimpo-{MOOD}-{PASS}.png')
bpy.ops.render.render(write_still=True)
print('LISTO', sc.render.filepath)
