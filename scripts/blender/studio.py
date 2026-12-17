# Estudio blanco infinito de My Life + materiales mármol Carrara con kintsugi de oro.
import bpy, math, bmesh
from mathutils import Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def node(nt, kind, loc=(0, 0), **props):
    n = nt.nodes.new(kind); n.location = loc
    for k, v in props.items(): setattr(n, k, v)
    return n

def marble_material(name='Marmol', gold_amount=0.5, scale=1.6, seed=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; L = nt.links
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = node(nt, 'ShaderNodeOutputMaterial', (1400, 0))
    tc = node(nt, 'ShaderNodeTexCoord', (-1400, 0))
    mp = node(nt, 'ShaderNodeMapping', (-1200, 0))
    mp.inputs['Location'].default_value = (seed, seed * 0.7, seed * 1.3)
    L.new(tc.outputs['Object'], mp.inputs['Vector'])
    # Vetas grises suaves del Carrara: noise distorsionando una wave.
    nz = node(nt, 'ShaderNodeTexNoise', (-1000, 200))
    nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 8; nz.inputs['Distortion'].default_value = 1.5
    L.new(mp.outputs['Vector'], nz.inputs['Vector'])
    wv = node(nt, 'ShaderNodeTexWave', (-800, 200))
    wv.inputs['Scale'].default_value = 1.4; wv.inputs['Distortion'].default_value = 9; wv.inputs['Detail'].default_value = 6
    L.new(nz.outputs['Color'], wv.inputs['Vector'])
    vr = node(nt, 'ShaderNodeValToRGB', (-600, 200))
    vr.color_ramp.elements[0].position = 0.0; vr.color_ramp.elements[0].color = (0.55, 0.56, 0.58, 1)
    vr.color_ramp.elements[1].position = 0.18; vr.color_ramp.elements[1].color = (0.93, 0.92, 0.90, 1)
    L.new(wv.outputs['Fac'], vr.inputs['Fac'])
    # Kintsugi: bordes de Voronoi distorsionados = grietas finas de oro.
    nz2 = node(nt, 'ShaderNodeTexNoise', (-1000, -300))
    nz2.inputs['Scale'].default_value = 3.0; nz2.inputs['Detail'].default_value = 4
    mix_v = node(nt, 'ShaderNodeMix', (-800, -300)); mix_v.data_type = 'VECTOR'
    mix_v.inputs['Factor'].default_value = 0.22
    L.new(mp.outputs['Vector'], mix_v.inputs['A']); L.new(nz2.outputs['Color'], mix_v.inputs['B'])
    L.new(mp.outputs['Vector'], nz2.inputs['Vector'])
    vo = node(nt, 'ShaderNodeTexVoronoi', (-600, -300)); vo.feature = 'DISTANCE_TO_EDGE'
    vo.inputs['Scale'].default_value = scale
    L.new(mix_v.outputs['Result'], vo.inputs['Vector'])
    # Ancho de la veta: más oro = vetas más gruesas.
    width = 0.02 + 0.05 * gold_amount
    gr = node(nt, 'ShaderNodeMapRange', (-400, -300))
    gr.inputs['From Min'].default_value = width; gr.inputs['From Max'].default_value = width * 0.55
    L.new(vo.outputs['Distance'], gr.inputs['Value'])
    # Mármol (con subsurface) y oro.
    marble = node(nt, 'ShaderNodeBsdfPrincipled', (200, 250))
    L.new(vr.outputs['Color'], marble.inputs['Base Color'])
    marble.inputs['Roughness'].default_value = 0.22
    marble.inputs['Subsurface Weight'].default_value = 0.35
    marble.inputs['Subsurface Radius'].default_value = (1.0, 0.85, 0.7)
    marble.inputs['Subsurface Scale'].default_value = 0.04
    marble.inputs['Coat Weight'].default_value = 0.3
    gold = node(nt, 'ShaderNodeBsdfPrincipled', (200, -250))
    gold.inputs['Base Color'].default_value = (1.0, 0.62, 0.20, 1)
    gold.inputs['Metallic'].default_value = 1.0; gold.inputs['Roughness'].default_value = 0.18
    mixs = node(nt, 'ShaderNodeMixShader', (900, 0))
    L.new(gr.outputs['Result'], mixs.inputs['Fac'])
    L.new(marble.outputs['BSDF'], mixs.inputs[1]); L.new(gold.outputs['BSDF'], mixs.inputs[2])
    L.new(mixs.outputs['Shader'], out.inputs['Surface'])
    # Relieve: el oro queda apenas en bajorrelieve (rellena la grieta).
    bump = node(nt, 'ShaderNodeBump', (700, -500)); bump.inputs['Strength'].default_value = 0.25; bump.inputs['Distance'].default_value = 0.01
    inv = node(nt, 'ShaderNodeMath', (500, -500), operation='SUBTRACT'); inv.inputs[0].default_value = 1.0
    L.new(gr.outputs['Result'], inv.inputs[1]); L.new(inv.outputs['Value'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], marble.inputs['Normal']); L.new(bump.outputs['Normal'], gold.inputs['Normal'])
    return m

def gold_material(name='Oro'):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (1.0, 0.62, 0.20, 1)
    p.inputs['Metallic'].default_value = 1.0; p.inputs['Roughness'].default_value = 0.2
    return m

def studio(res=(512, 512), samples=64, night=False):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Base Contrast' if not night else 'AgX - High Contrast'
    sc.view_settings.exposure = 0.05 if not night else -0.8
    # Mundo: cielo blanco (o noche gris azulada).
    w = bpy.data.worlds.new('Cielo'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (1, 1, 1, 1) if not night else (0.16, 0.18, 0.24, 1)
    bg.inputs['Strength'].default_value = 0.75 if not night else 0.3
    # Ciclorama: piso que se curva en pared, sin horizonte.
    bm = bmesh.new()
    prof = [(-30, 0)]
    R = 7.0
    for i in range(0, 17):
        a = math.radians(90 * i / 16)
        prof.append((6 + R * math.sin(a), R - R * math.cos(a)))
    prof.append((6 + R, 30))
    vs_l = [bm.verts.new((-40, y, z)) for y, z in prof]
    vs_r = [bm.verts.new((40, y, z)) for y, z in prof]
    for i in range(len(prof) - 1):
        bm.faces.new((vs_l[i], vs_r[i], vs_r[i + 1], vs_l[i + 1]))
    me = bpy.data.meshes.new('Ciclorama'); bm.to_mesh(me); bm.free()
    cyc = bpy.data.objects.new('Ciclorama', me); sc.collection.objects.link(cyc)
    for p in me.polygons: p.use_smooth = True
    fm = bpy.data.materials.new('Piso'); fm.use_nodes = True
    fp = fm.node_tree.nodes['Principled BSDF']
    fp.inputs['Base Color'].default_value = (0.80, 0.80, 0.81, 1) if not night else (0.10, 0.11, 0.14, 1)
    fp.inputs['Roughness'].default_value = 0.32
    fp.inputs['Specular IOR Level'].default_value = 0.6
    me.materials.append(fm)
    # Luces: clave grande arriba, relleno suave, contra para el borde.
    def area(name, loc, size, energy, color=(1, 1, 1)):
        ld = bpy.data.lights.new(name, 'AREA'); ld.size = size; ld.energy = energy; ld.color = color
        o = bpy.data.objects.new(name, ld); sc.collection.objects.link(o); o.location = loc
        d = Vector((0, 0, 1.6)) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        return o
    k = 1.0 if not night else 0.55
    area('Clave', (-1.2, -1.8, 8.0), 3.0, 2400 * k)
    area('Relleno', (5.0, -5.0, 3.0), 8.0, 900 * k, (1, 0.98, 0.95) if not night else (0.7, 0.8, 1.0))
    area('Contra', (2.0, 5.0, 6.0), 4.0, 1200 * k)
    return sc

def camera(loc=(0, -9.5, 2.2), target=(0, 0, 1.55), lens=62):
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('Cam'); cd.lens = lens
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    return cam

def float_loop(obj, frames=96, height=0.12, turns=1.0):
    """Gira y flota en loop perfecto (el último frame empalma con el primero)."""
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, frames
    base_z = obj.location.z
    for f in range(1, frames + 1):
        t = (f - 1) / frames
        obj.location.z = base_z + height * math.sin(2 * math.pi * t)
        obj.rotation_euler.z = 2 * math.pi * turns * t
        obj.keyframe_insert('location', index=2, frame=f)
        obj.keyframe_insert('rotation_euler', index=2, frame=f)
    for fc in obj.animation_data.action.fcurves if hasattr(obj.animation_data.action, 'fcurves') else []:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
