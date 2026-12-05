# Real-looking night city: stone bank + vault (from build_world.py), real textured buildings,
# people, cars and trees (Tripo models shrunk by shrink2.py into <assets_dir>).
# Run: blender -b --factory-startup -P build_real.py -- <models_out_dir> <preview_out_dir> <this_dir> <assets_dir>
import sys, os, shutil
_a = sys.argv[sys.argv.index('--') + 1:]
_dir, ASSETS = _a[2], _a[3]
_src = open(os.path.join(_dir, 'build_world.py'), encoding='utf-8').read()
_head = _src.split('# skyline: dark towers with lit window grids')[0]
_head = _head.replace("car(-24, -18.3, 0, CARP[0]); car(27, -18.3, 0, CARP[1]); car(33, -24.3, pi, CARP[2])", "pass")
for _k in ("cyl('trunk'", "ico('crown1'", "ico('crown2'", "box('planter'"):
    _head = _head.replace(_k, "0 and " + _k)
exec(compile(_head, 'build_world_head', 'exec'), globals())
street = join(S, 'Street')


def retint(name, color=None, emit=None, estr=None, metal=None, rough=None):
    b = next(n for n in MATS[name].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    if color: b.inputs['Base Color'].default_value = (*color, 1)
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1)
    if estr is not None: b.inputs['Emission Strength'].default_value = estr
    if metal is not None: b.inputs['Metallic'].default_value = metal
    if rough is not None: b.inputs['Roughness'].default_value = rough


# warm limestone bank with gold light, instead of the cold grey
retint('Stone', (0.60, 0.54, 0.44)); retint('StoneLight', (0.82, 0.76, 0.64)); retint('StoneDark', (0.30, 0.27, 0.23))
retint('MarbleFloor', (0.55, 0.5, 0.42)); retint('Bronze', (0.75, 0.5, 0.16))
retint('BankWindowGlow', emit=(1.0, 0.72, 0.32), estr=4); retint('SignGlow', emit=(1.0, 0.75, 0.3), estr=6)
retint('Asphalt', (0.045, 0.047, 0.055)); retint('Pavement', (0.24, 0.23, 0.22)); retint('Curb', (0.36, 0.35, 0.33))


def load(n):
    before = set(SC.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, n + '.glb'))
    o = [x for x in SC.objects if x not in before and x.type == 'MESH'][0]
    o.hide_render = True; o.hide_viewport = True
    return o


def put(src, loc, rz=0.0, sc=1.0):
    o = bpy.data.objects.new(src.name + '_i', src.data); SC.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = loc, (0, 0, rz), (sc, sc, sc)
    return o


# extra turn (degrees) so every model's front faces -Y in Blender (= +Z in three.js)
FIX = {'person_suit': 0, 'person_phone': 0, 'person_coat': 0, 'person_puffer': 0, 'person_phone2': 0, 'person_walk': 0, 'person_walk2': 0,
       'car_taxi': 0, 'car_sedan': 0, 'bld_brick': 0, 'bld_glass': 0, 'bld_deco': 0, 'bld_diner': 0, 'bld_hotel': 0, 'bld_shops': 0, 'tree': 0}
FIX.update(json.load(open(os.path.join(ASSETS, 'fix.json'))) if os.path.exists(os.path.join(ASSETS, 'fix.json')) else {})
names = [n for n in FIX if os.path.exists(os.path.join(ASSETS, n + '.glb'))]
P = {n: load(n) for n in names}
for n, o in P.items():
    if FIX[n]:
        o.data.transform(Matrix.Rotation(radians(FIX[n]), 4, 'Z')); o.data.update()

placed = {'buildings': [], 'cars': [], 'trees': []}


def place(kind, n, x, y, deg=0.0, sc=1.0, z=0.2):
    if n not in P: return
    put(P[n], (x, y, z), radians(deg), sc)
    placed[kind].append({'file': n + '.glb', 'pos': [round(x, 2), round(z, 2), round(-y, 2)], 'rotY': round(radians(deg), 4), 'scale': sc})


# buildings: front row beside the bank, a taller row behind, and blocks at the ends of the street
for n, x, y, deg, sc in (
        ('bld_diner', -25, -1, 0, 1.0), ('bld_brick', -40, 0, 0, 1.0), ('bld_shops', 26, -1, 0, 1.0), ('bld_hotel', 43, 1, 0, 1.0),
        ('bld_brick', -14, 22, 0, 1.15), ('bld_hotel', 1, 23, 0, 1.2), ('bld_shops', 17, 22, 0, 1.1), ('bld_deco', -31, 23, 0, 1.25),
        ('bld_glass', 33, 24, 0, 1.3), ('bld_glass', -47, 21, 0, 1.2), ('bld_deco', 48, 22, 0, 1.2),
        ('bld_glass', -22, 40, 0, 1.7), ('bld_deco', -4, 42, 0, 1.8), ('bld_glass', 12, 41, 0, 1.9), ('bld_hotel', 28, 41, 0, 1.6),
        ('bld_brick', -40, 40, 0, 1.6), ('bld_deco', 44, 41, 0, 1.7), ('bld_brick', -57, 2, 90, 1.1), ('bld_shops', 59, 2, -90, 1.1)):
    place('buildings', n, x, y, deg, sc)
for x in (-27, -18.5, 18.5, 27, -36, 36):
    place('trees', 'tree', x, -12.3, random.uniform(0, 360), random.uniform(0.9, 1.1))
place('cars', 'car_taxi', -24, -18.6, 0, 1.0, 0.04); place('cars', 'car_sedan', 27, -18.6, 0, 1.0, 0.04)
place('cars', 'car_taxi', 8, -24.2, 180, 1.0, 0.04); place('cars', 'car_sedan', -38, -24.2, 180, 1.0, 0.04)


# ---------------------------------------------------------------- cash
box('bills', (0.62, 0.3, 0.14), (0, 0, 0.07), CASH, 'cash', 0.012)
box('band', (0.14, 0.305, 0.145), (0, 0, 0.07), BAND, 'cash')
cash = join('cash', 'CashStack')


# ---------------------------------------------------------------- export
def export(objs, fname):
    for o in SC.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(OUT, fname)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print('EXPORTED %s  %.0f KB' % (fname, os.path.getsize(path) / 1024))


export(BANK_OBJS, 'bank.glb')
export([street], 'street.glb')
export([cash], 'cash_stack.glb')
for n, o in P.items():       # re-export the real models with their facing fix baked in
    o.hide_viewport = False
    for x in SC.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    path = os.path.join(OUT, n + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=80, export_yup=True)
    print('EXPORTED %s  %.0f KB' % (n + '.glb', os.path.getsize(path) / 1024))


def three(v): return [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]


PEOPLE = [n for n in names if n.startswith('person_')]
manifest = {
    'look': 'Real night city: warm stone bank with a glass vault, real textured buildings, people, cars and trees. See assets-src/preview/real_*.jpg.',
    'note': 'All positions are three.js coords (Y up), metres. bank.glb and street.glb share one origin; load both at 0,0,0.',
    'files': {'bank': 'bank.glb', 'street': 'street.glb', 'cash': 'cash_stack.glb', 'people': [n + '.glb' for n in PEOPLE]},
    'buildings': placed['buildings'], 'cars': placed['cars'], 'trees': placed['trees'],
    'placeHint': 'For each entry: clone the glb scene, position = pos, rotation.y = rotY, scale = scale. Buildings, cars and trees have an emissive map already, so they glow at night without lights.',
    'bankNodes': {'Bank': 'building + vault frame', 'VaultDoor': 'round door, origin on hinge; rotation.y 0 = closed, about 1.95 rad = open (exported open)',
                  'SignLetters': 'FIRST CITY BANK letters', 'Marquee': 'LED board for bank.message', 'BrakeGate': 'cyan gate, exported DOWN (closed). Open = position.y + 3.5 then visible = false'},
    'materialsToDrive': {'lightsOut': ['SignGlow', 'BankWindowGlow', 'InteriorGlow', 'VaultGlow', 'CyanGlow', 'MarqueeScreen', 'LampGlow'],
                         'hint': 'On bank_failed lerp emissiveIntensity of these to 0.'},
    'vaultInner': {'min': three((-VX + 0.6, VY1 - 0.4, VZ0 + 0.1)), 'max': three((VX - 0.6, VY0 + 0.4, VZ1 - 0.3)),
                   'hint': 'Fill with instanced cash_stack.glb (0.62 x 0.14 x 0.30). Count scales with bank.cash / bank.startCash.'},
    'marquee': {'center': three((MARQ_POS[0], MARQ_POS[1] - 0.15, MARQ_POS[2])), 'size': list(MARQ_SIZE), 'facing': '+Z'},
    'gate': {'closed': three(GATE_POS), 'openOffsetY': 3.5},
    'door': three((0, -5.9, 1.1)),
    'queue': {'path': [three(p) for p in ((0, -9.2, 1.0), (0, -10.8, 0.2), (0, -15.2, 0.2), (30, -14.6, 0.2))], 'spacing': 0.85},
    'crowdAreas': [{'min': three((-36, -11.2, 0.2)), 'max': three((-3, -15.4, 0.2))}, {'min': three((3, -11.2, 0.2)), 'max': three((36, -15.4, 0.2))},
                   {'min': three((-40, -27, 0.2)), 'max': three((40, -31, 0.2))}],
    'lamps': [three(l) for l in LAMPS],
    'person': {'height': 1.76, 'scale': 1.0, 'faces': '+Z', 'standing': [n for n in PEOPLE if 'walk' not in n], 'walking': [n for n in PEOPLE if 'walk' in n],
               'fear': 'Keep the people in their real colours. Show fear with a glowing ring on the ground under each person (ring radius 0.42, emerald calm, amber worried, crimson queued) plus a soft point of the same colour above the head. Do NOT tint the whole body. Pass holders: second thin cyan ring. Judges: floating name tag.'},
    'camera': {'idleOrbitCenter': three((0, -6, 4)), 'idleRadius': 36, 'idleHeight': 11, 'wide': three((26, -44, 20)), 'vaultCloseUp': three((5, -14, 3.6))},
}
json.dump(manifest, open(os.path.join(OUT, 'world.json'), 'w'), indent=1)

# ---------------------------------------------------------------- preview render
cash.hide_render = True; gate.hide_render = True
for o in P.values(): o.hide_render = True
random.seed(9)
TINT = {'g': (0.0, 0.85, 0.38), 'a': (1.0, 0.52, 0.0), 'r': (1.0, 0.07, 0.10)}
TM = {k: mat('pv_' + k, v, 0, 0.4, emit=v, estr=3.0) for k, v in TINT.items()}
ring_bm = bmesh.new()
bmesh.ops.create_circle(ring_bm, cap_ends=False, segments=24, radius=0.46)
ring_proto = None


def ring(loc, k):
    bm = bmesh.new(); outer = []; inner = []
    for i in range(24):
        a = 2 * pi * i / 24
        outer.append(bm.verts.new((0.46 * cos(a), 0.46 * sin(a), 0))); inner.append(bm.verts.new((0.34 * cos(a), 0.34 * sin(a), 0)))
    for i in range(24):
        bm.faces.new((outer[i], outer[(i + 1) % 24], inner[(i + 1) % 24], inner[i]))
    o = obj('ring', bm, TM[k], 'pvring'); o.location = (loc[0], loc[1], loc[2] + 0.03)


stand = [P[n] for n in PEOPLE if 'walk' not in n]; walk = [P[n] for n in PEOPLE if 'walk' in n]
for i in range(11):
    loc = (random.uniform(-0.15, 0.15), -9.3 - i * 0.85, 1.0 if i < 1 else (0.6 if i == 1 else 0.2)) if i < 7 else (1.0 * (i - 6), -15.0, 0.2)
    put(stand[i % len(stand)], loc, pi if i < 7 else pi / 2).hide_render = False; ring(loc, 'r')
for i in range(34):
    x = random.uniform(-36, 36)
    if abs(x) < 3.5: x += 7
    loc = (x, random.uniform(-15.2, -11.4) if i % 3 else random.uniform(-30.5, -27.6), 0.2)
    w = walk and i % 3 == 0
    put((walk[i % len(walk)] if w else stand[i % len(stand)]), loc, (random.choice((pi / 2, -pi / 2)) if w else random.uniform(0, 6.28)))
    ring(loc, 'g' if i % 5 < 3 else ('a' if i % 5 == 3 else 'r'))
for ix in range(11):
    for iy in range(6):
        for iz in range(int(4 + 5 * abs(sin(ix * 1.7 + iy)))):
            put(cash, (-3.6 + ix * 0.72, 0.2 + iy * 0.75, VZ0 + 0.02 + iz * 0.145))


def light(kind, loc, e, col, size=1.0, rot=None):
    l = bpy.data.lights.new('L', kind); l.energy, l.color = e, col
    if kind == 'AREA': l.size = size
    if kind == 'SPOT': l.spot_size, l.spot_blend = radians(75), 0.6
    o = bpy.data.objects.new('L', l); SC.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = rot


for l in LAMPS: light('POINT', l, 900, (1, 0.8, 0.55))
for x in COLX: light('SPOT', (x, -9.3, 1.3), 450, (1, 0.8, 0.5), rot=(radians(18), 0, 0))
light('AREA', (0, -2.5, 8.6), 2600, (1, 0.9, 0.7), 12)
light('AREA', (0, -14, 9), 1800, (1, 0.85, 0.65), 12)
light('POINT', (0, 2.3, 5.6), 2500, (0.2, 1.0, 0.65))
light('AREA', (-30, -45, 45), 14000, (0.4, 0.55, 1.0), 40, rot=(radians(48), 0, radians(-32)))
w = bpy.data.worlds.new('W'); SC.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.006, 0.01, 0.03, 1)
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try: SC.render.engine = eng; break
    except Exception: pass
SC.render.resolution_x, SC.render.resolution_y = 1600, 900
try: SC.eevee.taa_render_samples = 32
except Exception: pass
try:
    ng = bpy.data.node_groups.new('Comp', 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl, glr, out = ng.nodes.new('CompositorNodeRLayers'), ng.nodes.new('CompositorNodeGlare'), ng.nodes.new('NodeGroupOutput')
    for k, v in (('Type', 'Bloom'), ('Threshold', 1.2), ('Strength', 0.35), ('Size', 0.35)):
        try: glr.inputs[k].default_value = v
        except Exception: pass
    ng.links.new(rl.outputs['Image'], glr.inputs['Image']); ng.links.new(glr.outputs['Image'], out.inputs['Image'])
    SC.compositing_node_group = ng
except Exception as e:
    print('BLOOM off:', e)
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); SC.collection.objects.link(cam); SC.camera = cam
VIEWS = (('real_wide', (26, -44, 20), (1, -2, 5), 30), ('real_front', (0, -30, 5.5), (0, -5, 5), 28), ('real_people', (5.5, -18.5, 2.3), (0, -11.5, 1.2), 38), ('real_far', (8, -85, 34), (0, 6, 6), 35))
only = _a[4].split(',') if len(_a) > 4 else None
for name, loc, tgt, lens in VIEWS:
    if only and name not in only: continue
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    SC.render.filepath = os.path.join(PREV, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)
cam.location = (26, -44, 20); cam.rotation_euler = (Vector((1, -2, 5)) - Vector((26, -44, 20))).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PREV, 'RUN-real.blend'))
print('DONE')
