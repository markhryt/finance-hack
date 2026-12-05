# Builds the RUN big-screen world in headless Blender and exports GLBs.
# Run: blender -b --factory-startup -P build_world.py -- <models_out_dir> <preview_out_dir>
import bpy, bmesh, sys, os, json, math, random
from math import pi, sin, cos, radians
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, PREV = argv[0], argv[1]
os.makedirs(OUT, exist_ok=True); os.makedirs(PREV, exist_ok=True)
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
G = {}          # group name -> list of objects
MATS = {}


def mat(name, color=(1, 1, 1), metal=0.0, rough=0.5, emit=None, estr=0.0, alpha=1.0, vcol=False):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = estr
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        for k, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
            try: setattr(m, k, v)
            except Exception: pass
    if vcol:
        vc = m.node_tree.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Col'
        m.node_tree.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    MATS[name] = m
    return m


def obj(name, bm, m, grp, smooth=False, loc=(0, 0, 0), rot=(0, 0, 0), vcol=None, sharp=42):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free()
    me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
        try: me.set_sharp_from_angle(angle=radians(sharp))
        except Exception: pass
    if vcol is not None:
        a = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        for d in a.data: d.color = (*vcol, 1)
    o = bpy.data.objects.new(name, me)
    SC.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    G.setdefault(grp, []).append(o)
    return o


def box(name, size, loc, m, grp, bevel=0.0, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect='EDGES')
    return obj(name, bm, m, grp, loc=loc, rot=rot)


def cyl(name, r, h, loc, m, grp, seg=16, r2=None, rot=(0, 0, 0), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return obj(name, bm, m, grp, smooth=smooth, loc=loc, rot=rot)


def ico(name, r, loc, m, grp, sub=2, scale=(1, 1, 1), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r, matrix=Matrix.Diagonal((*scale, 1)))
    return obj(name, bm, m, grp, smooth=smooth, loc=loc)


def torus(name, R, r, loc, m, grp, rot=(0, 0, 0), seg=32, rseg=8):
    bm = bmesh.new(); rings = []
    for i in range(seg):
        a = 2 * pi * i / seg
        rings.append([bm.verts.new(((R + r * cos(2 * pi * j / rseg)) * cos(a), (R + r * cos(2 * pi * j / rseg)) * sin(a), r * sin(2 * pi * j / rseg))) for j in range(rseg)])
    for i in range(seg):
        for j in range(rseg):
            bm.faces.new((rings[i][j], rings[(i + 1) % seg][j], rings[(i + 1) % seg][(j + 1) % rseg], rings[i][(j + 1) % rseg]))
    return obj(name, bm, m, grp, smooth=True, loc=loc, rot=rot)


def prism(name, pts, depth, loc, m, grp):
    # pts are (x, z); extruded along y
    bm = bmesh.new()
    f = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
    b = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
    bm.faces.new(f); bm.faces.new(b[::-1])
    n = len(pts)
    for i in range(n):
        bm.faces.new((f[i], b[i], b[(i + 1) % n], f[(i + 1) % n]))
    return obj(name, bm, m, grp, loc=loc)


def text(name, body, size, loc, m, grp, extrude=0.05):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body, cu.size, cu.extrude = body, size, extrude
    cu.align_x, cu.align_y, cu.space_character = 'CENTER', 'CENTER', 1.18
    t = bpy.data.objects.new(name + '_c', cu)
    SC.collection.objects.link(t)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(t.evaluated_get(dg))
    bpy.data.objects.remove(t)
    me.materials.clear(); me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    SC.collection.objects.link(o)
    o.location, o.rotation_euler = loc, (pi / 2, 0, 0)
    G.setdefault(grp, []).append(o)
    return o


def join(grp, name):
    objs = G[grp]
    if len(objs) > 1:
        with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs):
            bpy.ops.object.join()
    o = objs[0]; o.name = name; o.data.name = name
    o.data.transform(o.matrix_basis); o.matrix_basis = Matrix.Identity(4)   # bake so nodes export with clean rotation
    G[grp] = [o]
    return o


# ---------------------------------------------------------------- materials
STONE = mat('Stone', (0.33, 0.35, 0.40), 0, 0.62)
STONE_D = mat('StoneDark', (0.13, 0.14, 0.17), 0, 0.7)
STONE_L = mat('StoneLight', (0.52, 0.54, 0.58), 0, 0.5)
MARBLE = mat('MarbleFloor', (0.42, 0.44, 0.48), 0.1, 0.12)
BRONZE = mat('Bronze', (0.55, 0.36, 0.14), 1, 0.32)
STEEL = mat('Steel', (0.55, 0.58, 0.62), 1, 0.28)
STEEL_D = mat('SteelDark', (0.10, 0.11, 0.13), 1, 0.4)
GLASS = mat('Glass', (0.55, 0.85, 0.95), 0.2, 0.05, alpha=0.14)
VGLASS = mat('VaultGlass', (0.35, 0.95, 0.85), 0.2, 0.04, alpha=0.10)
SIGN = mat('SignGlow', (1.0, 0.78, 0.35), 0, 0.4, emit=(1.0, 0.72, 0.28), estr=5)
LED = mat('MarqueeScreen', (0.01, 0.015, 0.02), 0.3, 0.25, emit=(0.06, 0.72, 0.5), estr=0.12)
BWIN = mat('BankWindowGlow', (0.9, 0.75, 0.5), 0, 0.3, emit=(1.0, 0.78, 0.45), estr=3)
INT = mat('InteriorGlow', (1, 0.95, 0.85), 0, 0.3, emit=(1.0, 0.92, 0.78), estr=4)
VGLOW = mat('VaultGlow', (0.06, 0.72, 0.5), 0, 0.3, emit=(0.06, 0.95, 0.6), estr=6)
CYAN = mat('CyanGlow', (0.13, 0.83, 0.93), 0, 0.3, emit=(0.13, 0.83, 0.93), estr=5)
GATE = mat('BrakeGateGlow', (0.13, 0.83, 0.93), 0.6, 0.3, emit=(0.13, 0.83, 0.93), estr=3)
ASPH = mat('Asphalt', (0.035, 0.038, 0.045), 0, 0.82)
PAVE = mat('Pavement', (0.16, 0.17, 0.20), 0, 0.75)
CURB = mat('Curb', (0.26, 0.27, 0.30), 0, 0.7)
PAINT = mat('RoadPaint', (0.75, 0.75, 0.72), 0, 0.6)
LAMP = mat('LampGlow', (1, 0.85, 0.6), 0, 0.3, emit=(1.0, 0.80, 0.52), estr=9)
RED = mat('RedGlow', (1, 0.1, 0.1), 0, 0.3, emit=(0.94, 0.27, 0.27), estr=6)
HEAD = mat('HeadlightGlow', (1, 1, 1), 0, 0.3, emit=(0.95, 0.97, 1.0), estr=8)
LEAF = mat('Foliage', (0.04, 0.12, 0.08), 0, 0.85)
VELVET = mat('Velvet', (0.35, 0.02, 0.04), 0, 0.8)
HYD = mat('HydrantRed', (0.5, 0.05, 0.04), 0.2, 0.45)
WOOD = mat('Wood', (0.22, 0.13, 0.07), 0, 0.55)
BLDG = [mat('Tower%d' % i, c, 0.3, 0.55) for i, c in enumerate([(0.05, 0.06, 0.08), (0.07, 0.08, 0.11), (0.04, 0.05, 0.07)])]
WWARM = mat('CityWindowWarm', (1, 0.8, 0.5), 0, 0.4, emit=(1.0, 0.76, 0.42), estr=2.2)
WCOOL = mat('CityWindowCool', (0.5, 0.8, 1), 0, 0.4, emit=(0.45, 0.75, 1.0), estr=2.0)
CARP = [mat('CarPaint%d' % i, c, 0.7, 0.28) for i, c in enumerate([(0.03, 0.05, 0.12), (0.22, 0.02, 0.03), (0.10, 0.10, 0.11)])]
CARG = mat('CarGlass', (0.02, 0.03, 0.04), 0.6, 0.1)
RUBBER = mat('Rubber', (0.015, 0.015, 0.017), 0, 0.85)
CASH = mat('Cash', (0.10, 0.55, 0.30), 0, 0.55, emit=(0.06, 0.72, 0.42), estr=1.4)
BAND = mat('CashBand', (0.92, 0.9, 0.82), 0, 0.6, emit=(0.9, 0.85, 0.7), estr=0.4)
GOLD = mat('Gold', (1.0, 0.72, 0.22), 1, 0.22, emit=(1.0, 0.62, 0.12), estr=0.8)
PERSON = mat('Person', (1, 1, 1), 0.0, 0.5, vcol=True)

# ---------------------------------------------------------------- BANK
B = 'bank'
# podium, portico floor, steps
box('podium', (26, 15, 1.0), (0, 1.5, 0.5), STONE_D, B, 0.05)
box('portico', (17, 3, 1.0), (0, -7.5, 0.5), STONE, B, 0.04)
for k in range(1, 5):
    h = 1.0 - 0.2 * k
    box('step%d' % k, (17, 0.45, h), (0, -9 - 0.45 * k + 0.225, h / 2), STONE_L if k % 2 else STONE, B, 0.02)
for s in (-1, 1):
    box('cheek', (0.9, 2.3, 1.35), (s * 8.95, -9.9, 0.675), STONE_D, B, 0.05)
    cyl('cheekPost', 0.07, 0.9, (s * 8.95, -10.6, 1.8), BRONZE, B, 10)
    ico('cheekGlobe', 0.26, (s * 8.95, -10.6, 2.4), LAMP, B)
# columns (flat shaded 20-gon reads as fluting)
COLX = [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5]
for x in COLX:
    box('colBase', (1.25, 1.25, 0.3), (x, -8.2, 1.15), STONE_L, B, 0.04)
    cyl('colRingB', 0.52, 0.14, (x, -8.2, 1.37), STONE_L, B, 20)
    cyl('colShaft', 0.43, 6.1, (x, -8.2, 4.45), STONE_L, B, 20, r2=0.36, smooth=False)
    cyl('colRingT', 0.46, 0.14, (x, -8.2, 7.5), STONE_L, B, 20)
    box('colCap', (1.2, 1.2, 0.26), (x, -8.2, 7.67), STONE_L, B, 0.04)
    box('uplight', (0.5, 0.18, 0.06), (x, -8.95, 1.03), LAMP, B)
# entablature, cornice, pediment
box('entab', (16, 2.6, 1.1), (0, -7.7, 8.35), STONE, B, 0.03)
box('cornice', (16.7, 3.1, 0.25), (0, -7.7, 9.02), STONE_L, B, 0.04)
for i in range(31):
    box('dentil', (0.22, 0.2, 0.2), (-7.8 + i * 0.52, -9.05, 8.82), STONE_L, B)
prism('pediment', [(-8.35, 0), (8.35, 0), (0, 2.5)], 2.9, (0, -7.7, 9.14), STONE, B)
prism('tympanum', [(-6.9, 0), (6.9, 0), (0, 1.95)], 0.1, (0, -9.17, 9.3), STONE_D, B)
cyl('medallion', 0.62, 0.12, (0, -9.24, 10.05), BRONZE, B, 24, rot=(pi / 2, 0, 0))
torus('medRing', 0.7, 0.06, (0, -9.26, 10.05), BRONZE, B, rot=(pi / 2, 0, 0), seg=24, rseg=6)
prism('rakeL', [(-8.6, 0), (-8.35, -0.25), (0, 2.5), (0, 2.85)], 3.2, (0, -7.7, 9.14), STONE_L, B)
prism('rakeR', [(8.6, 0), (0, 2.85), (0, 2.5), (8.35, -0.25)], 3.2, (0, -7.7, 9.14), STONE_L, B)
# hall shell
box('wallBack', (24, 0.5, 8), (0, 7.75, 5), STONE, B)
for s in (-1, 1):
    box('wallSide', (0.5, 14, 8), (s * 11.75, 1, 5), STONE, B)
    box('wallFront', (5, 0.5, 8), (s * 9.5, -5.75, 5), STONE, B)
    for px in (7.3, 11.65):
        box('pilaster', (0.7, 0.3, 7.6), (s * px, -6.1, 4.9), STONE_L, B, 0.03)
    # tall front window on each wing
    box('winPane', (2.1, 0.1, 4.4), (s * 9.5, -6.02, 4.7), BWIN, B)
    box('winSill', (2.7, 0.5, 0.2), (s * 9.5, -6.15, 2.4), STONE_L, B, 0.03)
    box('winHead', (2.7, 0.5, 0.3), (s * 9.5, -6.15, 7.05), STONE_L, B, 0.03)
    for mx in (-0.7, 0, 0.7):
        box('winBar', (0.07, 0.14, 4.4), (s * 9.5 + mx, -6.1, 4.7), BRONZE, B)
    for mz in (3.6, 4.7, 5.8):
        box('winBarH', (2.1, 0.14, 0.07), (s * 9.5, -6.1, mz), BRONZE, B)
    # side wall windows
    for wy in (-3, 0.5, 4):
        box('sideWin', (0.1, 1.6, 4.2), (s * 12.02, wy, 4.8), BWIN, B)
        box('sideSill', (0.4, 2.1, 0.2), (s * 12.1, wy, 2.6), STONE_L, B, 0.03)
        box('sideBar', (0.14, 0.07, 4.2), (s * 12.08, wy, 4.8), BRONZE, B)
    ico('sconce', 0.2, (s * 7.3, -6.4, 3.4), LAMP, B)
box('lintel', (14, 0.5, 1.2), (0, -5.75, 8.4), STONE, B)
box('roof', (24.8, 14.8, 0.5), (0, 1, 9.25), STONE_D, B, 0.05)
box('roofCornice', (25.4, 15.4, 0.22), (0, 1, 9.02), STONE_L, B, 0.04)
for s in (-1, 1):
    box('parapetS', (0.4, 14.8, 0.7), (s * 12.2, 1, 9.85), STONE, B, 0.04)
box('parapetB', (24.8, 0.4, 0.7), (0, 8.2, 9.85), STONE, B, 0.04)
box('hvac1', (2.4, 1.8, 1.1), (7, 4, 10.05), STEEL_D, B, 0.05)
box('hvac2', (1.6, 1.6, 0.9), (-6, 5, 9.95), STEEL_D, B, 0.05)
cyl('antenna', 0.05, 5, (-9, 5.5, 12), STEEL, B, 8)
ico('antennaLight', 0.14, (-9, 5.5, 14.55), RED, B, 1)
for s in (-1, 1):
    cyl('flagPole', 0.05, 4.2, (s * 9.3, -8.6, 11.3), STEEL, B, 8, rot=(radians(-18), 0, 0))
# glass front + mullions + door
box('frontGlass', (14, 0.08, 6.8), (0, -5.75, 4.4), GLASS, B)
for x in (-7, -5, -3, 3, 5, 7):
    box('mullV', (0.12, 0.18, 6.8), (x, -5.75, 4.4), BRONZE, B)
for z in (4.35, 6.1):
    box('mullH', (14, 0.18, 0.12), (0, -5.75, z), BRONZE, B)
box('doorFrameT', (3.3, 0.35, 0.3), (0, -5.8, 4.2), BRONZE, B, 0.03)
for s in (-1, 1):
    box('doorFrameS', (0.3, 0.35, 3.3), (s * 1.5, -5.8, 2.6), BRONZE, B, 0.03)
    box('doorLeaf', (1.3, 0.1, 3.0), (s * 0.68, -5.85, 2.52), STEEL_D, B, 0.02)
    box('doorGlass', (0.9, 0.12, 2.0), (s * 0.68, -5.86, 2.8), GLASS, B)
    cyl('doorHandle', 0.035, 1.1, (s * 0.2, -5.98, 2.5), BRONZE, B, 8)
# interior
box('floor', (23, 13.4, 0.1), (0, 1, 1.05), MARBLE, B)
for i in range(-2, 3):
    box('ceilLight', (2.6, 0.5, 0.08), (i * 4.4, -3.6, 8.93), INT, B)
    box('ceilLightB', (2.6, 0.5, 0.08), (i * 4.4, 6.2, 8.93), INT, B)
for s in (-1, 1):
    box('teller', (4.6, 1.2, 1.1), (s * 8.6, 3.5, 1.65), WOOD, B, 0.04)
    box('tellerTop', (4.8, 1.4, 0.08), (s * 8.6, 3.5, 2.24), BRONZE, B)
    box('tellerGlass', (4.6, 0.06, 1.1), (s * 8.6, 2.95, 2.85), GLASS, B)
    box('wallStrip', (0.08, 12, 0.12), (s * 11.45, 1, 7.6), CYAN, B)
box('backStrip', (22, 0.08, 0.12), (0, 7.45, 7.6), CYAN, B)
# vault (glass strongroom in the middle of the hall)
VX, VY0, VY1, VZ0, VZ1 = 4.5, -0.8, 5.4, 1.35, 6.6
vyc, vzc = (VY0 + VY1) / 2, (VZ0 + VZ1) / 2
box('vaultPlinth', (2 * VX + 0.5, VY1 - VY0 + 0.5, 0.25), (0, vyc, 1.22), STEEL_D, B, 0.04)
box('vaultGlowStrip', (2 * VX + 0.56, VY1 - VY0 + 0.56, 0.07), (0, vyc, 1.13), VGLOW, B)
for sx in (-1, 1):
    for y in (VY0, VY1):
        box('vPost', (0.3, 0.3, VZ1 - VZ0), (sx * VX, y, vzc), STEEL, B, 0.03)
    for z in (VZ0 + 0.15, VZ1):
        box('vBeamY', (0.3, VY1 - VY0, 0.3), (sx * VX, vyc, z), STEEL, B, 0.03)
    box('vGlassSide', (0.06, VY1 - VY0, VZ1 - VZ0), (sx * VX, vyc, vzc), VGLASS, B)
for y in (VY0, VY1):
    for z in (VZ0 + 0.15, VZ1):
        box('vBeamX', (2 * VX, 0.3, 0.3), (0, y, z), STEEL, B, 0.03)
box('vGlassFront', (2 * VX, 0.06, VZ1 - VZ0), (0, VY0, vzc), VGLASS, B)
box('vGlassTop', (2 * VX, VY1 - VY0, 0.06), (0, vyc, VZ1), VGLASS, B)
box('vBack', (2 * VX, 0.25, VZ1 - VZ0), (0, VY1, vzc), STEEL_D, B)
for i in range(1, 6):
    box('vBackRib', (0.12, 0.1, VZ1 - VZ0 - 0.4), (-VX + i * 1.5, VY1 - 0.18, vzc), STEEL, B)
torus('vPortal', 2.05, 0.2, (0, VY0 - 0.05, 3.75), STEEL, B, rot=(pi / 2, 0, 0))
torus('vPortalGlow', 1.82, 0.045, (0, VY0 - 0.12, 3.75), VGLOW, B, rot=(pi / 2, 0, 0), rseg=6)
for i in range(4):
    for sx in (-1, 1):
        box('vShelf', (0.25, VY1 - VY0 - 0.6, 0.06), (sx * (VX - 0.35), vyc, 2.2 + i * 1.0), STEEL, B)
join(B, 'Bank')

# vault door, built at origin facing -Y, hinge on its +X edge
D = 'vdoor'
cyl('dOuter', 2.0, 0.42, (0, 0, 0), STEEL, D, 40, rot=(pi / 2, 0, 0))
cyl('dInner', 1.7, 0.62, (0, 0.02, 0), STEEL_D, D, 40, rot=(pi / 2, 0, 0))
cyl('dPlug', 1.45, 0.5, (0, 0.4, 0), STEEL, D, 40, rot=(pi / 2, 0, 0))
torus('dRing', 1.86, 0.06, (0, -0.22, 0), BRONZE, D, rot=(pi / 2, 0, 0), rseg=6)
cyl('dHub', 0.34, 0.5, (0, -0.4, 0), BRONZE, D, 20, rot=(pi / 2, 0, 0))
torus('dWheel', 0.82, 0.055, (0, -0.58, 0), STEEL, D, rot=(pi / 2, 0, 0), seg=28, rseg=6)
for i in range(5):
    a = 2 * pi * i / 5
    box('dSpoke', (0.07, 0.07, 0.82), (sin(a) * 0.41, -0.58, cos(a) * 0.41), STEEL, D, rot=(0, a, 0))
for i in range(16):
    a = 2 * pi * i / 16
    cyl('dBolt', 0.07, 0.1, (sin(a) * 1.55, -0.34, cos(a) * 1.55), BRONZE, D, 8, rot=(pi / 2, 0, 0))
for i in range(8):
    a = 2 * pi * i / 8 + pi / 8
    box('dBar', (0.1, 0.06, 0.7), (sin(a) * 1.15, -0.34, cos(a) * 1.15), STEEL_D, D, rot=(0, a, 0))
for z in (-1.1, 1.1):
    box('dHinge', (0.5, 0.3, 0.35), (2.1, 0.1, z), STEEL_D, D, 0.03)
vdoor = join(D, 'VaultDoor')
for v in vdoor.data.vertices: v.co.x -= 2.25           # origin on the hinge line
VDOOR_POS = (2.25 + 0.15, VY0 - 0.45, 3.75)
vdoor.location, vdoor.rotation_euler = VDOOR_POS, (0, 0, radians(112))   # swung open

# hooks that code animates
sign = text('SignLetters', 'FIRST CITY BANK', 0.74, (0, -9.02, 8.36), SIGN, 'sign')
MARQ_POS, MARQ_SIZE = (0, -6.9, 7.0), (9.6, 0.95)
box('mFrame', (MARQ_SIZE[0] + 0.3, 0.22, MARQ_SIZE[1] + 0.3), MARQ_POS, STEEL_D, 'marq', 0.04)
for s in (-1, 1):
    cyl('mRod', 0.04, 0.5, (s * 4.2, -6.9, 7.65), STEEL, 'marq', 8)
join('marq', 'MarqueeFrame')
box('Marquee', (MARQ_SIZE[0], 0.04, MARQ_SIZE[1]), (MARQ_POS[0], MARQ_POS[1] - 0.12, MARQ_POS[2]), LED, 'marqScreen')
GATE_POS = (0, -6.2, 2.72)
for i in range(13):
    cyl('gBar', 0.04, 3.3, (-1.5 + i * 0.25, 0, 0), GATE, 'gate', 8)
for z in (-1.55, -0.75, 0, 0.75, 1.55):
    box('gRail', (3.2, 0.07, 0.08), (0, 0, z), GATE, 'gate')
gate = join('gate', 'BrakeGate'); gate.location = GATE_POS
BANK_OBJS = G[B] + [vdoor, sign] + G['marq'] + G['marqScreen'] + [gate]

# ---------------------------------------------------------------- STREET
S = 'street'
box('ground', (220, 160, 0.1), (0, 10, -0.05), ASPH, S)
box('plaza', (84, 31, 0.2), (0, 4.7, 0.1), PAVE, S)
box('sidewalk', (84, 5.3, 0.2), (0, -13.45, 0.1), PAVE, S)
for i in range(-20, 21):
    box('joint', (0.04, 5.3, 0.01), (i * 2.1, -13.45, 0.205), STONE_D, S)
box('curb', (84, 0.28, 0.24), (0, -16.2, 0.12), CURB, S, 0.03)
box('road', (130, 10, 0.04), (0, -21.3, 0.02), ASPH, S)
box('curbFar', (84, 0.28, 0.24), (0, -26.4, 0.12), CURB, S, 0.03)
box('sidewalkFar', (84, 5, 0.2), (0, -29, 0.1), PAVE, S)
for i in range(-12, 13):
    if abs(i * 4.2) > 5:
        box('dash', (2.0, 0.16, 0.012), (i * 4.2, -21.3, 0.046), PAINT, S)
for i in range(-4, 5):
    box('zebra', (0.55, 8.6, 0.012), (i * 0.95, -21.3, 0.046), PAINT, S)
for y in (-16.9, -25.7):
    box('edgeLine', (84, 0.12, 0.012), (0, y, 0.046), PAINT, S)
for x, y in ((-9, -19.5), (14, -23.2), (-27, -22)):
    cyl('manhole', 0.45, 0.02, (x, y, 0.05), STEEL_D, S, 20)
LAMPS = []
for x in (-34, -22, -10, 10, 22, 34):
    cyl('lampBase', 0.2, 0.5, (x, -15.7, 0.45), STEEL_D, S, 10)
    cyl('lampPole', 0.085, 6.4, (x, -15.7, 3.4), STEEL_D, S, 10, r2=0.06)
    box('lampArm', (0.09, 1.6, 0.09), (x, -16.4, 6.55), STEEL_D, S)
    box('lampHead', (0.42, 0.9, 0.16), (x, -17.1, 6.5), STEEL_D, S, 0.04)
    box('lampLens', (0.32, 0.74, 0.04), (x, -17.1, 6.41), LAMP, S)
    LAMPS.append((x, -17.1, 6.3))
for x in (-8, -6, -4, 4, 6, 8):
    cyl('bollard', 0.13, 0.9, (x, -15.75, 0.65), STEEL_D, S, 12)
    cyl('bollardRing', 0.14, 0.06, (x, -15.75, 1.0), CYAN, S, 12)
# queue stanchions: brass posts + velvet rope from the steps to the kerb
for s in (-1, 1):
    for y in (-11.4, -13.0, -14.6):
        cyl('stanBase', 0.17, 0.04, (s * 1.7, y, 0.22), BRONZE, S, 14)
        cyl('stanPost', 0.035, 0.95, (s * 1.7, y, 0.7), BRONZE, S, 8)
        ico('stanTop', 0.06, (s * 1.7, y, 1.2), BRONZE, S, 1)
    for y in (-12.2, -13.8):
        box('rope', (0.035, 1.55, 0.035), (s * 1.7, y, 1.05), VELVET, S)
for s in (-1, 1):
    x = s * 14
    box('benchSeat', (2.2, 0.55, 0.08), (x, -12.0, 0.68), WOOD, S, 0.02)
    box('benchBack', (2.2, 0.08, 0.5), (x, -11.76, 1.0), WOOD, S, 0.02)
    for bx in (-0.9, 0.9):
        box('benchLeg', (0.08, 0.5, 0.48), (x + bx, -12.0, 0.44), STEEL_D, S)
for x in (-27, -18.5, 18.5, 27):
    box('planter', (1.5, 1.5, 0.7), (x, -12.3, 0.55), STONE_D, S, 0.05)
    cyl('trunk', 0.11, 2.4, (x, -12.3, 2.0), WOOD, S, 8)
    ico('crown1', 1.25, (x, -12.3, 3.9), LEAF, S, 1, scale=(1, 1, 1.15), smooth=False)
    ico('crown2', 0.85, (x + 0.4, -12.0, 4.9), LEAF, S, 1, smooth=False)
for s in (-1, 1):
    x = s * 39
    cyl('tlPole', 0.09, 5.2, (x, -15.8, 2.8), STEEL_D, S, 10)
    box('tlHead', (0.36, 0.3, 1.05), (x, -15.95, 4.6), STEEL_D, S, 0.03)
    for i, m_ in enumerate((RED, STEEL_D, STEEL_D)):
        cyl('tlLens', 0.11, 0.05, (x, -16.12, 4.92 - i * 0.32), m_, S, 12, rot=(pi / 2, 0, 0))
cyl('hydrant', 0.16, 0.6, (11.5, -15.4, 0.5), HYD, S, 10)
ico('hydrantTop', 0.17, (11.5, -15.4, 0.82), HYD, S, 1)
cyl('bin', 0.3, 0.9, (-11.5, -12.2, 0.65), STEEL_D, S, 12, r2=0.34)
# news kiosk with a screen code can light up
box('kiosk', (2.6, 1.7, 2.5), (-21, -13.6, 1.45), STEEL_D, S, 0.05)
box('kioskRoof', (3.1, 2.3, 0.14), (-21, -13.7, 2.78), STEEL, S, 0.03)
box('kioskStrip', (3.1, 0.06, 0.08), (-21, -14.86, 2.7), RED, S)
box('atm', (1.0, 0.55, 2.2), (21.5, -11.6, 1.3), STEEL_D, S, 0.05)
box('atmScreen', (0.62, 0.04, 0.5), (21.5, -11.89, 1.75), CYAN, S)
box('atmTop', (1.0, 0.06, 0.18), (21.5, -11.89, 2.25), VGLOW, S)
# bus shelter
for bx in (-1.9, 1.9):
    box('shelterPost', (0.08, 0.08, 2.5), (-31 + bx, -12.4, 1.45), STEEL_D, S)
box('shelterRoof', (4.2, 1.6, 0.08), (-31, -12.9, 2.72), STEEL_D, S, 0.02)
box('shelterBack', (3.8, 0.05, 1.9), (-31, -12.4, 1.5), GLASS, S)
box('shelterAd', (0.08, 1.3, 1.9), (-33.0, -12.95, 1.5), CYAN, S)
box('shelterBench', (3.2, 0.4, 0.07), (-31, -12.65, 0.7), STEEL, S)


def car(x, y, heading, paint):
    grp = 'car%d' % len([k for k in G if k.startswith('car')])
    box('body', (4.4, 1.8, 0.62), (0, 0, 0.62), paint, grp, 0.14)
    box('cabin', (2.3, 1.62, 0.56), (-0.2, 0, 1.18), CARG, grp, 0.16)
    box('roofP', (1.9, 1.5, 0.05), (-0.2, 0, 1.47), paint, grp)
    for wx in (-1.4, 1.4):
        for wy in (-0.86, 0.86):
            cyl('wheel', 0.34, 0.24, (wx, wy, 0.36), RUBBER, grp, 16, rot=(pi / 2, 0, 0))
            cyl('rim', 0.19, 0.26, (wx, wy, 0.36), STEEL, grp, 10, rot=(pi / 2, 0, 0))
    for wy in (-0.6, 0.6):
        box('headl', (0.06, 0.42, 0.14), (2.2, wy, 0.7), HEAD, grp)
        box('taill', (0.06, 0.42, 0.12), (-2.2, wy, 0.72), RED, grp)
    o = join(grp, 'Car'); o.location, o.rotation_euler = (x, y, 0.04), (0, 0, heading)
    G[S].append(o)


car(-24, -18.3, 0, CARP[0]); car(27, -18.3, 0, CARP[1]); car(33, -24.3, pi, CARP[2])

# skyline: dark towers with lit window grids
wb = {WWARM: bmesh.new(), WCOOL: bmesh.new()}


def quad(bm, c, ux, uz, n):
    # window quad centred c, half-extent vectors ux, uz, pushed out along n
    c = Vector(c) + Vector(n) * 0.04
    vs = [bm.verts.new(c + Vector(ux) * a + Vector(uz) * b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    bm.faces.new(vs)


def tower(x, y, w, d, h, i):
    box('tower', (w, d, h), (x, y, h / 2), BLDG[i % 3], S)
    if random.random() < 0.6:
        box('crown', (w * 0.6, d * 0.6, 2.5), (x, y, h + 1.25), BLDG[(i + 1) % 3], S)
    if random.random() < 0.45:
        cyl('mast', 0.08, 6, (x, y, h + 5), STEEL_D, S, 6)
        ico('mastLight', 0.22, (x, y, h + 8.1), RED, S, 1)
    lit, warm = random.uniform(0.18, 0.42), random.random() < 0.6
    fl = int(h // 2.1)
    for f in range(1, fl):
        z = f * 2.1 + 0.6
        for face, span, n, ax in (('f', w, (0, -1, 0), 0), ('l', d, (-1, 0, 0), 1), ('r', d, (1, 0, 0), 1)):
            cnt = int(span // 1.35)
            for k in range(cnt):
                if random.random() > lit: continue
                t = (k + 0.5) / cnt * span - span / 2
                m_ = (WWARM if warm else WCOOL) if random.random() < 0.8 else (WCOOL if warm else WWARM)
                if ax == 0: quad(wb[m_], (x + t, y - d / 2, z), (0.36, 0, 0), (0, 0, 0.52), n)
                else: quad(wb[m_], (x + n[0] * w / 2, y + t, z), (0, 0.36, 0), (0, 0, 0.52), n)


i = 0
for x in range(-78, 80, 13):
    for row, (yb, hmin, hmax) in enumerate(((24, 16, 30), (40, 26, 52), (58, 40, 78))):
        if row == 0 and abs(x) < 15: continue
        w, d = random.uniform(8, 11.5), random.uniform(8, 12)
        tower(x + random.uniform(-2, 2), yb + random.uniform(-3, 3), w, d, random.uniform(hmin, hmax), i); i += 1
for s in (-1, 1):
    for y in (-6, 8):
        tower(s * random.uniform(52, 60), y, 10, 11, random.uniform(18, 34), i); i += 1
for m_, bm in wb.items():
    obj('cityWindows', bm, m_, S)
street = join(S, 'Street')

# ---------------------------------------------------------------- CASH + GOLD
box('bills', (0.62, 0.3, 0.14), (0, 0, 0.07), CASH, 'cash', 0.012)
box('band', (0.14, 0.305, 0.145), (0, 0, 0.07), BAND, 'cash')
cash = join('cash', 'CashStack')
bm = bmesh.new()
for sx, sy, z in ((-.3, -.12, 0), (.3, -.12, 0), (.3, .12, 0), (-.3, .12, 0), (-.25, -.08, .13), (.25, -.08, .13), (.25, .08, .13), (-.25, .08, .13)):
    bm.verts.new((sx, sy, z))
bm.verts.ensure_lookup_table(); v = bm.verts
for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
    bm.faces.new([v[k] for k in f])
gold = obj('GoldBar', bm, GOLD, 'gold')


# ---------------------------------------------------------------- PEOPLE
def limb(bm, a, b, r1, r2, seg=8, sy=1.0):
    a, b = Vector(a), Vector(b); d = b - a
    M = Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4() @ Matrix.Diagonal((1, sy, 1, 1))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=d.length, matrix=M)


def ball(bm, c, r, sub=2, scale=(1, 1, 1)):
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*scale, 1)))


def person(name, pose):
    # faces -Y (which becomes +Z in three.js). pose: joint offsets
    g = 'p_' + name
    body, skin, trim = bmesh.new(), bmesh.new(), bmesh.new()
    P = pose
    hipz, shz = 0.95, 1.46
    limb(body, (0, 0, hipz - 0.04), (0, 0, 1.2), 0.165, 0.15, 12, 0.66)      # waist
    limb(body, (0, 0, 1.2), (0, 0, shz), 0.15, 0.215, 12, 0.6)               # chest
    ball(body, (0, 0, shz), 0.215, 2, (1, 0.6, 0.42))                        # shoulders cap
    ball(body, (0, 0, hipz - 0.02), 0.168, 2, (1, 0.68, 0.6))                # pelvis
    if P.get('coat'):
        limb(body, (0, 0, 0.5), (0, 0, hipz + 0.05), 0.25, 0.17, 12, 0.66)
    limb(skin, (0, 0, shz + 0.02), (0, 0.0, 1.56), 0.055, 0.05, 8)
    hc = Vector((0, P.get('head_y', 0), 1.665 + P.get('head_z', 0)))
    ball(skin, hc, 0.118, 2, (0.92, 1, 1.12))
    ball(trim, hc + Vector((0, 0.022, 0.035)), 0.124, 2, (0.95, 1.0, 1.05))  # hair cap
    if P.get('bun'):
        ball(trim, hc + Vector((0, 0.12, 0.08)), 0.06, 1)
    for s, side in ((-1, 'l'), (1, 'r')):
        hip = Vector((s * 0.09, 0, hipz))
        knee = hip + Vector(P.get('knee_' + side, (0, 0, -0.45)))
        foot = knee + Vector(P.get('foot_' + side, (0, 0, -0.42)))
        limb(body, hip, knee, 0.088, 0.068, 12)
        ball(body, knee, 0.068, 2)
        limb(body, knee, foot, 0.066, 0.05, 12)
        ball(trim, foot + Vector((0, -0.06, -0.035)), 0.07, 1, (0.85, 1.75, 0.62))   # shoe
        sh = Vector((s * 0.225, 0, shz - 0.02))
        el = sh + Vector(P.get('elbow_' + side, (s * 0.03, 0, -0.29)))
        wr = el + Vector(P.get('wrist_' + side, (0, -0.03, -0.26)))
        ball(body, sh, 0.07, 2)
        limb(body, sh, el, 0.062, 0.052, 12)
        ball(body, el, 0.052, 2)
        limb(body, el, wr, 0.05, 0.04, 12)
        ball(skin, wr + Vector((0, 0, -0.03)), 0.045, 1, (0.8, 1, 1.2))
        if P.get('case') == side:
            bmesh.ops.create_cube(trim, size=1, matrix=Matrix.Translation(wr + Vector((0, 0, -0.25))) @ Matrix.Diagonal((0.09, 0.42, 0.3, 1)))
        if P.get('phone') == side:
            bmesh.ops.create_cube(trim, size=1, matrix=Matrix.Translation(wr + Vector((0, -0.03, 0.05))) @ Matrix.Diagonal((0.075, 0.015, 0.15, 1)))
    obj('b', body, PERSON, g, smooth=True, vcol=(1, 1, 1), sharp=75)
    obj('s', skin, PERSON, g, smooth=True, vcol=(0.72, 0.72, 0.72), sharp=75)
    obj('t', trim, PERSON, g, smooth=True, vcol=(0.06, 0.065, 0.08), sharp=75)
    return join(g, 'Person_' + name)


people = [
    person('idle', dict(case='r')),
    person('walk', dict(knee_l=(0, -0.2, -0.41), foot_l=(0, 0.05, -0.44), knee_r=(0, 0.08, -0.45), foot_r=(0, 0.24, -0.34),
                        elbow_l=(-0.03, 0.12, -0.27), wrist_l=(0, 0.02, -0.26), elbow_r=(0.03, -0.12, -0.27), wrist_r=(0, -0.16, -0.2))),
    person('phone', dict(phone='r', elbow_r=(0.04, -0.03, -0.29), wrist_r=(-0.1, -0.2, 0.12), head_y=-0.035, head_z=-0.012)),
    person('coat', dict(coat=True, bun=True, elbow_l=(-0.04, -0.05, -0.28), wrist_l=(0.12, -0.17, 0.03), elbow_r=(0.04, -0.05, -0.28), wrist_r=(-0.12, -0.19, 0.06))),
]


# ---------------------------------------------------------------- EXPORT
def export(objs, fname):
    for o in SC.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    kw = dict(filepath=os.path.join(OUT, fname), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)
    tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    print('EXPORTED %s  %.0f KB  %d tris' % (fname, os.path.getsize(kw['filepath']) / 1024, tris))


export(BANK_OBJS, 'bank.glb')
export([street], 'street.glb')
export([cash], 'cash_stack.glb')
export([gold], 'gold_bar.glb')
for p in people:
    export([p], p.name.lower() + '.glb')


def three(v): return [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]


manifest = {
    'note': 'All positions are three.js coords (Y up), metres. bank.glb and street.glb share one origin; load both at 0,0,0.',
    'files': {'bank': 'bank.glb', 'street': 'street.glb', 'cash': 'cash_stack.glb', 'gold': 'gold_bar.glb',
              'people': [p.name.lower() + '.glb' for p in people]},
    'bankNodes': {'Bank': 'static building + vault frame', 'VaultDoor': 'round door, origin on hinge; rotation.y 0 = closed, about 1.95 rad = open (exported open)',
                  'SignLetters': 'FIRST CITY BANK letters, material SignGlow', 'Marquee': 'LED board for bank.message, put text/canvas texture here',
                  'BrakeGate': 'cyan gate, exported DOWN (closed). Open = position.y + 3.5 then visible = false'},
    'materialsToDrive': {'lightsOut': ['SignGlow', 'BankWindowGlow', 'InteriorGlow', 'VaultGlow', 'CyanGlow', 'MarqueeScreen', 'LampGlow'],
                         'hint': 'On bank_failed lerp emissiveIntensity of these to 0. Emissive values are tuned for Bloom threshold about 1.'},
    'vaultInner': {'min': three((-VX + 0.6, VY1 - 0.4, VZ0 + 0.1)), 'max': three((VX - 0.6, VY0 + 0.4, VZ1 - 0.3)),
                   'hint': 'Fill with instanced cash_stack.glb (0.62 x 0.14 x 0.30). Count scales with bank.cash / bank.startCash.'},
    'marquee': {'center': three((MARQ_POS[0], MARQ_POS[1] - 0.15, MARQ_POS[2])), 'size': list(MARQ_SIZE), 'facing': '+Z'},
    'gate': {'closed': three(GATE_POS), 'openOffsetY': 3.5},
    'door': three((0, -5.9, 1.1)),
    'queue': {'start': three((0, -9.2, 1.0)), 'path': [three(p) for p in ((0, -9.2, 1.0), (0, -10.8, 0.2), (0, -15.2, 0.2), (30, -14.6, 0.2))],
              'hint': 'Queue runs down the steps between the rope posts, then turns along the pavement. Spacing 0.8.'},
    'crowdAreas': [{'min': three((-36, -11.2, 0.2)), 'max': three((-3, -15.4, 0.2))}, {'min': three((3, -11.2, 0.2)), 'max': three((36, -15.4, 0.2))},
                   {'min': three((-36, -27, 0.2)), 'max': three((36, -31, 0.2))}],
    'lamps': [three(l) for l in LAMPS],
    'person': {'height': 1.78, 'faces': '+Z', 'tint': 'Meshes carry vertex colours (clothes white, skin grey, hair/shoes dark). Use material.vertexColors = true and InstancedMesh.setColorAt for the fear colour.'},
    'camera': {'idleOrbitCenter': three((0, -4, 4.5)), 'idleRadius': 34, 'idleHeight': 8, 'wide': three((16, -38, 10)), 'vaultCloseUp': three((5, -14, 3.6))},
}
json.dump(manifest, open(os.path.join(OUT, 'world.json'), 'w'), indent=1)

# ---------------------------------------------------------------- PREVIEW RENDER
for o in [cash, gold] + people: o.hide_render = True
gate.hide_render = True
random.seed(3)
TINTS = [(0.06, 0.72, 0.5)] * 5 + [(0.96, 0.62, 0.04)] * 3 + [(0.94, 0.27, 0.27)] * 4
spots = [(0, -9.4 - i * 0.85, 1.0 if i < 1 else (0.2 if i > 1 else 0.6)) for i in range(8)] + \
        [(random.uniform(-30, 30), random.uniform(-15, -11.5), 0.2) for _ in range(26)]
for i, sp in enumerate(spots):
    src = people[i % 4]
    me = src.data.copy(); t = TINTS[(i * 5) % len(TINTS)] if i > 7 else (0.94, 0.27, 0.27)
    for d in me.color_attributes['Col'].data:
        c = d.color; d.color = (c[0] * t[0], c[1] * t[1], c[2] * t[2], 1) if c[0] > 0.9 else c
    o = bpy.data.objects.new('pv', me); SC.collection.objects.link(o)
    o.location = sp; o.rotation_euler = (0, 0, pi if i < 8 else random.uniform(0, 6.28))
n = 0
for ix in range(11):
    for iy in range(6):
        for iz in range(int(4 + 5 * abs(sin(ix * 1.7 + iy)))):
            o = bpy.data.objects.new('pc', cash.data); SC.collection.objects.link(o)
            o.location = (-3.6 + ix * 0.72, 0.2 + iy * 0.75, VZ0 + 0.02 + iz * 0.145); n += 1


def light(kind, loc, energy, color, size=1.0, rot=None):
    l = bpy.data.lights.new('L', kind); l.energy, l.color = energy, color
    if kind == 'AREA': l.size = size
    if kind == 'SPOT': l.spot_size, l.spot_blend = radians(70), 0.6
    o = bpy.data.objects.new('L', l); SC.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = rot
    return o


for l in LAMPS: light('POINT', l, 500, (1, 0.78, 0.5))
for x in COLX: light('SPOT', (x, -9.3, 1.3), 320, (1, 0.85, 0.62), rot=(radians(18), 0, 0))
light('AREA', (0, -2.5, 8.6), 2600, (1, 0.93, 0.8), 12, rot=(0, 0, 0))
light('POINT', (0, 2.3, 5.6), 2500, (0.2, 1.0, 0.65))
light('AREA', (-30, -45, 40), 9000, (0.45, 0.6, 1.0), 30, rot=(radians(50), 0, radians(-32)))
w = bpy.data.worlds.new('W'); SC.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.004, 0.007, 0.016, 1)
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try: SC.render.engine = eng; break
    except Exception: pass
SC.render.resolution_x, SC.render.resolution_y = 1600, 900
try: SC.eevee.taa_render_samples = 32
except Exception: pass
SC.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in type(SC.view_settings).bl_rna.properties['view_transform'].enum_items] else 'Filmic'
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); SC.collection.objects.link(cam); SC.camera = cam
for name, loc, tgt, lens in (('wide', (17, -40, 9), (0, -3, 5), 30), ('front', (0, -27, 4.2), (0, -5, 5.2), 28), ('vault', (5.5, -15.5, 3.4), (0, 1, 3.9), 30), ('people', (6, -17.5, 1.9), (0, -11.5, 1.2), 40)):
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    SC.render.filepath = os.path.join(PREV, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)
print('DONE cash preview stacks', n)
