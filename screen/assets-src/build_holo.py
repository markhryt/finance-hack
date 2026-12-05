# Concept 06: hologram city on a war-room table, solid gold bank in the centre.
# Reuses the bank from build_world.py (everything above its STREET section), recoloured.
# Run: blender -b --factory-startup -P build_holo.py -- <models_out_dir> <preview_out_dir> <this_dir>
import sys, os
_dir = sys.argv[sys.argv.index('--') + 3]
_src = open(os.path.join(_dir, 'build_world.py'), encoding='utf-8').read()
_head = _src.split('# ---------------------------------------------------------------- STREET')[0]
_head = _head.replace("box('roof', (24.8, 14.8, 0.5), (0, 1, 9.25), STONE_D, B, 0.05)", "box('roof', (24.8, 14.8, 0.1), (0, 1, 9.45), mat('RoofGlass', (1, 0.8, 0.4), 0.2, 0.05, alpha=0.05), B)")
_head = _head.replace("box('hvac1'", "0 and box('hvac1'").replace("box('hvac2'", "0 and box('hvac2'")
_head = _head.replace("box('roofCornice'", "0 and box('roofCornice'").replace("box('ceilLight'", "0 and box('ceilLight'").replace("box('ceilLightB'", "0 and box('ceilLightB'")
assert 'RoofGlass' in _head
exec(compile(_head, 'build_world_head', 'exec'), globals())


def retint(name, color=None, emit=None, estr=None, metal=None, rough=None, alpha=None):
    b = next(n for n in MATS[name].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    if color: b.inputs['Base Color'].default_value = (*color, 1)
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1)
    if estr is not None: b.inputs['Emission Strength'].default_value = estr
    if metal is not None: b.inputs['Metallic'].default_value = metal
    if rough is not None: b.inputs['Roughness'].default_value = rough
    if alpha is not None: b.inputs['Alpha'].default_value = alpha


GOLD_E = (1.0, 0.58, 0.10)
retint('Stone', (0.55, 0.30, 0.03), GOLD_E, 0.2, 0.3, 0.35)
retint('StoneDark', (0.26, 0.13, 0.012), GOLD_E, 0.1, 0.3, 0.4)
retint('StoneLight', (0.85, 0.52, 0.07), GOLD_E, 0.38, 0.3, 0.3)
retint('MarbleFloor', (0.25, 0.14, 0.02), GOLD_E, 0.12, 0.5, 0.2)
retint('Bronze', (1.0, 0.7, 0.2), (1.0, 0.6, 0.12), 1.0, 0.9, 0.25)
retint('Steel', (0.9, 0.75, 0.4), (1.0, 0.7, 0.25), 0.3, 0.95, 0.22)
retint('SteelDark', (0.12, 0.08, 0.02), GOLD_E, 0.2, 0.8, 0.35)
retint('Wood', (0.2, 0.12, 0.03), GOLD_E, 0.3)
retint('Glass', (1.0, 0.8, 0.4), alpha=0.05)
retint('VaultGlass', alpha=0.07)
retint('SignGlow', (1, 0.95, 0.75), (1.0, 0.9, 0.6), 2.5)
retint('BankWindowGlow', (1, 0.8, 0.35), (1.0, 0.66, 0.16), 1.8)
retint('InteriorGlow', (1, 0.8, 0.4), (1.0, 0.72, 0.3), 1.6)
retint('LampGlow', (1, 0.85, 0.5), (1.0, 0.8, 0.4), 6)

CY = (0.13, 0.83, 0.93)
HL = mat('HoloLine', CY, 0, 0.4, emit=(0.0, 0.62, 1.0), estr=1.5)
HD = mat('HoloLineDim', CY, 0, 0.4, emit=(0.0, 0.45, 0.8), estr=0.45)
HF = mat('HoloFill', (0.003, 0.016, 0.03), 0.4, 0.3, emit=(0.0, 0.07, 0.13), estr=0.5)
HG = mat('HoloGrid', CY, 0, 0.4, emit=(0.0, 0.4, 0.75), estr=0.3)
HT = mat('HoloTree', (0.05, 0.7, 0.6), 0, 0.4, emit=(0.05, 0.8, 0.65), estr=1.2, alpha=0.28)
TABLE = mat('Table', (0.006, 0.01, 0.018), 0.8, 0.22)
RIM = mat('TableRim', CY, 0, 0.3, emit=(0.0, 0.62, 1.0), estr=2.5)
GL = mat('GoldLine', (1, 0.75, 0.3), 0, 0.3, emit=(1.0, 0.62, 0.10), estr=1.6)
ROPE = mat('QueueRope', (0.94, 0.27, 0.27), 0, 0.4, emit=(0.94, 0.27, 0.27), estr=2.5)
CARD = mat('NewsCardScreen', (0.01, 0.02, 0.03), 0.3, 0.3, emit=(0.05, 0.25, 0.35), estr=0.5)
PAWN = mat('Pawn', (1, 1, 1), 0, 0.4, emit=(1, 1, 1), estr=1.0)


def addbox(bm, size, loc):
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(loc) @ Matrix.Diagonal((*size, 1)))


def edge(bm, a, b, t=0.07):
    a, b = Vector(a), Vector(b); d = b - a
    addbox(bm, (abs(d.x) + t, abs(d.y) + t, abs(d.z) + t), (a + b) / 2)


def edgeo(bm, a, b, t=0.07):
    a, b = Vector(a), Vector(b); d = b - a
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4() @ Matrix.Diagonal((t, t, d.length, 1)))


def wirebox(lines, fills, x, y, w, d, h, z0=0.2, rings=0, t=0.06):
    x0, x1, y0, y1, z1 = x - w / 2, x + w / 2, y - d / 2, y + d / 2, z0 + h
    for z in [z0, z1] + [z0 + h * (i + 1) / (rings + 1) for i in range(rings)]:
        tt = t if z in (z0, z1) else t * 0.55
        edge(lines, (x0, y0, z), (x1, y0, z), tt); edge(lines, (x0, y1, z), (x1, y1, z), tt)
        edge(lines, (x0, y0, z), (x0, y1, z), tt); edge(lines, (x1, y0, z), (x1, y1, z), tt)
    for cx in (x0, x1):
        for cy in (y0, y1):
            edge(lines, (cx, cy, z0), (cx, cy, z1), t)
    if fills is not None:
        addbox(fills, (w, d, h), (x, y, z0 + h / 2))


# ---------------------------------------------------------------- bank outline in bright gold
bl = bmesh.new()
for cx in (-12, 12):
    for cy in (-6, 8):
        edge(bl, (cx, cy, 1), (cx, cy, 9.5), 0.09)
for z in (1.0, 9.5):
    edge(bl, (-12, -6, z), (12, -6, z), 0.09); edge(bl, (-12, 8, z), (12, 8, z), 0.09)
    edge(bl, (-12, -6, z), (-12, 8, z), 0.09); edge(bl, (12, -6, z), (12, 8, z), 0.09)
edge(bl, (-13, -6, 0.22), (13, -6, 0.22)); edge(bl, (-13, 9, 0.22), (13, 9, 0.22))
edge(bl, (-13, -6, 0.22), (-13, 9, 0.22)); edge(bl, (13, -6, 0.22), (13, 9, 0.22))
for z in (7.8, 8.9):
    edge(bl, (-8, -9.02, z), (8, -9.02, z), 0.08)
for k in range(0, 5):
    edge(bl, (-8.5, -9 - 0.45 * k, 1.0 - 0.2 * k + 0.02), (8.5, -9 - 0.45 * k, 1.0 - 0.2 * k + 0.02), 0.05)
edgeo(bl, (-8.35, -9.16, 9.14), (0, -9.16, 11.64), 0.09); edgeo(bl, (8.35, -9.16, 9.14), (0, -9.16, 11.64), 0.09)
edge(bl, (-8.35, -9.16, 9.14), (8.35, -9.16, 9.14), 0.09)
for gx in range(-9, 10, 3): edge(bl, (gx, -6, 9.52), (gx, 8, 9.52), 0.045)
for gy in (-2.5, 1, 4.5): edge(bl, (-12, gy, 9.52), (12, gy, 9.52), 0.045)
for z in (3.0, 5.0, 7.0):
    for sx in (-12.03, 12.03): edge(bl, (sx, -6, z), (sx, 8, z), 0.04)
    edge(bl, (-12, 8.03, z), (12, 8.03, z), 0.04)
for cxx in COLX:
    for z in (1.32, 7.8): edge(bl, (cxx - 0.62, -8.84, z), (cxx + 0.62, -8.84, z), 0.045)
bank_lines = obj('BankLines', bl, GL, 'banklines')
BANK_OBJS.append(bank_lines)

# ---------------------------------------------------------------- table + hologram city
S = 'city'
TX, TY0, TY1 = 50, -36, 46
tyc, tyd = (TY0 + TY1) / 2, TY1 - TY0
box('table', (2 * TX, tyd, 3.0), (0, tyc, -1.3), TABLE, S, 0.12)
rim = bmesh.new()
for z in (0.2, -2.8):
    edge(rim, (-TX, TY0, z), (TX, TY0, z), 0.16); edge(rim, (-TX, TY1, z), (TX, TY1, z), 0.16)
    edge(rim, (-TX, TY0, z), (-TX, TY1, z), 0.16); edge(rim, (TX, TY0, z), (TX, TY1, z), 0.16)
obj('tableRim', rim, RIM, S)
grid = bmesh.new()
for i in range(-12, 13):
    addbox(grid, (0.05, tyd, 0.02), (i * 4, tyc, 0.21))
for j in range(int(TY0 // 4) + 1, int(TY1 // 4) + 1):
    addbox(grid, (2 * TX, 0.05, 0.02), (0, j * 4, 0.21))
obj('grid', grid, HG, S)

lines, fills, dim = bmesh.new(), bmesh.new(), bmesh.new()


def tower(x, y, w, d, h, z0=0.2):
    wirebox(lines, fills, x, y, w, d, h, z0=z0)
    x0, x1, y0 = x - w / 2, x + w / 2, y - d / 2
    sx = x1 + 0.02 if x < 0 else x0 - 0.02
    nf = max(2, int(h // 3.0))
    for i in range(1, nf):
        z = z0 + h * i / nf
        addbox(dim, (w, 0.03, 0.035), (x, y0 - 0.02, z)); addbox(dim, (0.03, d, 0.035), (sx, y, z))
    nv = max(2, int(w // 2.2))
    for i in range(1, nv): addbox(dim, (0.035, 0.03, h), (x0 + w * i / nv, y0 - 0.02, z0 + h / 2))
    nv = max(2, int(d // 2.2))
    for i in range(1, nv): addbox(dim, (0.03, 0.035, h), (sx, y0 + d * i / nv, z0 + h / 2))
random.seed(21)
# road: two kerb lines, centre dashes, crosswalk
for y in (-16.2, -26.4):
    edge(lines, (-TX, y, 0.22), (TX, y, 0.22), 0.09)
for i in range(-15, 16):
    if abs(i * 4.2) > 5: addbox(lines, (2.0, 0.1, 0.03), (i * 4.2, -21.3, 0.22))
for i in range(-4, 5):
    addbox(lines, (0.4, 8.6, 0.03), (i * 0.95, -21.3, 0.22))
# towers behind and beside the bank
TOWERS = []
for x in range(-42, 44, 12):
    for row, (yb, hmin, hmax) in enumerate(((22, 7, 12), (35, 12, 20))):
        if row == 0 and abs(x) < 16: continue
        TOWERS.append((x + random.uniform(-1, 1), yb + random.uniform(-1.2, 1.2), random.uniform(7.5, 9.5), random.uniform(7.5, 9.5), random.uniform(hmin, hmax)))
for s_ in (-1, 1):
    TOWERS.append((s_ * 27, -5, 8, 8, random.uniform(5, 7))); TOWERS.append((s_ * 28, 7, 8.5, 8.5, random.uniform(8, 11)))
    TOWERS.append((s_ * 41, -4, 8.5, 8.5, random.uniform(7, 10))); TOWERS.append((s_ * 41, 9, 9, 9, random.uniform(11, 15)))
for x, y, w, d, h in TOWERS:
    tower(x, y, w, d, h)
    if random.random() < 0.5:
        ch = random.uniform(2, 5); tower(x, y, w * 0.55, d * 0.55, ch, z0=0.2 + h)
    elif random.random() < 0.5:
        edge(lines, (x, y, 0.2 + h), (x, y, 0.2 + h + random.uniform(3, 7)), 0.05)
# across the road: flat building footprints only (outlines on the table), so the street stays open
for x in range(-40, 44, 13):
    w = random.uniform(8, 10.5)
    for (a, b) in (((x - w / 2, -29, 0.22), (x + w / 2, -29, 0.22)), ((x - w / 2, -34.5, 0.22), (x + w / 2, -34.5, 0.22)), ((x - w / 2, -29, 0.22), (x - w / 2, -34.5, 0.22)), ((x + w / 2, -29, 0.22), (x + w / 2, -34.5, 0.22))):
        edge(dim, a, b, 0.06)
# lamp posts: thin pole + bright dot
LAMPS = []
for x in (-34, -22, -10, 10, 22, 34):
    edge(lines, (x, -15.7, 0.2), (x, -15.7, 5.2), 0.06)
    LAMPS.append((x, -15.7, 5.4))
obj('cityLines', lines, HL, S); obj('cityFills', fills, HF, S); obj('cityDim', dim, HD, S)
for l in LAMPS: ico('lampDot', 0.22, l, MATS['LampGlow'], S, 1)
# wire trees, fountain
for x in (-27, -18.5, 18.5, 27):
    cyl('trunk', 0.05, 2.2, (x, -12.3, 1.3), HL, S, 6)
    ico('crown', 1.2, (x, -12.3, 3.3), HT, S, 1, scale=(1, 1, 1.15), smooth=False)
for r in (2.4, 1.5, 0.7):
    torus('fountain', r, 0.05, (-30, -31.5, 0.25 + (2.4 - r) * 0.35), HL, S, seg=28, rseg=6)
edge_b = bmesh.new(); edge(edge_b, (-30, -31.5, 0.2), (-30, -31.5, 2.0), 0.06); obj('fountainJet', edge_b, HL, S)
# queue stanchions: gold posts, red rope
for s in (-1, 1):
    for y in (-11.4, -13.0, -14.6):
        cyl('stanPost', 0.04, 0.95, (s * 1.7, y, 0.7), GL, S, 8)
        ico('stanTop', 0.07, (s * 1.7, y, 1.2), GL, S, 1)
    for y in (-12.2, -13.8):
        box('rope', (0.04, 1.55, 0.04), (s * 1.7, y, 1.05), ROPE, S)
city = join(S, 'City')
# floating news card (code puts the headline on it and draws the red beams from it)
CARD_POS, CARD_SIZE = (22, 2, 17), (10, 5.6)
box('NewsCard', (CARD_SIZE[0], 0.08, CARD_SIZE[1]), CARD_POS, CARD, 'card')
cf = bmesh.new(); cx, cy, cz = CARD_POS; hw, hh = CARD_SIZE[0] / 2, CARD_SIZE[1] / 2
for z in (cz - hh, cz + hh): edge(cf, (cx - hw, cy - 0.06, z), (cx + hw, cy - 0.06, z), 0.12)
for x in (cx - hw, cx + hw): edge(cf, (x, cy - 0.06, cz - hh), (x, cy - 0.06, cz + hh), 0.12)
card_frame = obj('NewsCardFrame', cf, HL, 'cardf')
card = G['card'][0]

# ---------------------------------------------------------------- cash + pawn person
box('bills', (0.62, 0.3, 0.14), (0, 0, 0.07), mat('Cash', (0.10, 0.55, 0.30), 0, 0.55, emit=(0.06, 0.85, 0.45), estr=2.2), 'cash', 0.012)
box('band', (0.14, 0.305, 0.145), (0, 0, 0.07), mat('CashBand', (0.92, 0.9, 0.82), 0, 0.6, emit=(1.0, 0.85, 0.5), estr=0.8), 'cash')
cash = join('cash', 'CashStack')
HUMAN_FILES = ['human_suit', 'human_phone', 'human_coat', 'human_puffer', 'human_walk', 'human_walk2']


def load_human(n):
    before = set(SC.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, n + '.glb'))
    o = [x for x in SC.objects if x not in before and x.type == 'MESH'][0]
    o.hide_render = True
    return o


humans = [load_human(n) for n in HUMAN_FILES]


# ---------------------------------------------------------------- export
def export(objs, fname):
    for o in SC.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(OUT, fname)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print('EXPORTED %s  %.0f KB  %d tris' % (fname, os.path.getsize(path) / 1024, sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)))


export(BANK_OBJS, 'bank.glb')
export([city, card, card_frame], 'city.glb')
export([cash], 'cash_stack.glb')


def three(v): return [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]


manifest = {
    'look': 'Concept 06: hologram city on a war-room table. Cyan light-line city, solid gold bank, glowing pawn people. See assets-src/concept-06.jpg.',
    'note': 'All positions are three.js coords (Y up), metres. bank.glb and city.glb share one origin; load both at 0,0,0.',
    'files': {'bank': 'bank.glb', 'city': 'city.glb', 'cash': 'cash_stack.glb', 'people': [n + '.glb' for n in HUMAN_FILES]},
    'bankNodes': {'Bank': 'gold building + vault frame', 'BankLines': 'bright gold outline', 'VaultDoor': 'round door, origin on hinge; rotation.y 0 = closed, about 1.95 rad = open (exported open)',
                  'SignLetters': 'FIRST CITY BANK letters', 'Marquee': 'LED board for bank.message', 'BrakeGate': 'cyan gate, exported DOWN (closed). Open = position.y + 3.5 then visible = false'},
    'cityNodes': {'City': 'table, grid, wire towers, road, lamps, trees, queue ropes (one mesh)', 'NewsCard': 'floating screen for the fake headline', 'NewsCardFrame': 'its cyan frame'},
    'materialsToDrive': {'lightsOut': ['SignGlow', 'BankWindowGlow', 'InteriorGlow', 'VaultGlow', 'CyanGlow', 'MarqueeScreen', 'LampGlow', 'GoldLine', 'Stone', 'StoneLight', 'StoneDark', 'Bronze', 'Steel'],
                         'hint': 'On bank_failed lerp emissiveIntensity of these to 0 so the gold bank goes dark while the cyan city stays lit. On panic you can pulse HoloLine toward red.'},
    'vaultInner': {'min': three((-VX + 0.6, VY1 - 0.4, VZ0 + 0.1)), 'max': three((VX - 0.6, VY0 + 0.4, VZ1 - 0.3)),
                   'hint': 'Fill with instanced cash_stack.glb (0.62 x 0.14 x 0.30). Count scales with bank.cash / bank.startCash.'},
    'marquee': {'center': three((MARQ_POS[0], MARQ_POS[1] - 0.15, MARQ_POS[2])), 'size': list(MARQ_SIZE), 'facing': '+Z'},
    'newsCard': {'center': three((CARD_POS[0], CARD_POS[1] - 0.1, CARD_POS[2])), 'size': list(CARD_SIZE), 'facing': '+Z',
                 'hint': 'Show the headline here. On the trace event draw thin red lines from this card down to every queued pawn.'},
    'gate': {'closed': three(GATE_POS), 'openOffsetY': 3.5},
    'door': three((0, -5.9, 1.1)),
    'queue': {'path': [three(p) for p in ((0, -9.2, 1.0), (0, -10.8, 0.2), (0, -15.2, 0.2), (30, -14.6, 0.2))], 'spacing': 1.1,
              'hint': 'Queue runs down the steps between the rope posts, then turns along the pavement.'},
    'crowdAreas': [{'min': three((-36, -11.2, 0.2)), 'max': three((-3, -15.4, 0.2))}, {'min': three((3, -11.2, 0.2)), 'max': three((36, -15.4, 0.2))},
                   {'min': three((-40, -27.2, 0.2)), 'max': three((40, -28.6, 0.2))}],
    'lamps': [three(l) for l in LAMPS],
    'person': {'height': 1.76, 'scale': 1.5, 'faces': '+Z', 'standing': HUMAN_FILES[:4], 'walking': HUMAN_FILES[4:],
               'tint': 'One InstancedMesh per file. White MeshStandardMaterial + setColorAt(i, fearColor), and make the colour glow: material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\\n totalEmissiveRadiance += vColor.rgb * 0.75;") }. Keep one soft light so the body shape still reads. Pass holders: thin cyan ring at the feet.'},
    'table': {'min': three((-TX, TY1, 0.2)), 'max': three((TX, TY0, 0.2)), 'hint': 'Everything sits on a dark table floating in a black room. Keep fog and background near #05080f.'},
    'camera': {'idleOrbitCenter': three((0, -6, 5)), 'idleRadius': 44, 'idleHeight': 20, 'wide': three((30, -50, 34)), 'far': three((10, -95, 38)), 'vaultCloseUp': three((5, -14, 3.6))},
}
json.dump(manifest, open(os.path.join(OUT, 'world.json'), 'w'), indent=1)

# ---------------------------------------------------------------- preview render
cash.hide_render = True; gate.hide_render = True
random.seed(5)
TINT = {'g': (0.0, 0.85, 0.38), 'a': (1.0, 0.52, 0.0), 'r': (1.0, 0.07, 0.10)}
TM = {k: mat('pv_' + k, v, 0, 0.4, emit=v, estr=0.75) for k, v in TINT.items()}


def pv(src, loc, m=None, sc=1.0, rz=0.0):
    me = src.data.copy() if m else src.data
    if m: me.materials.clear(); me.materials.append(m)
    o = bpy.data.objects.new('pv', me); SC.collection.objects.link(o); o.location = loc; o.scale = (sc, sc, sc); o.rotation_euler = (0, 0, rz)


for i in range(11):
    loc = (0, -9.3 - i * 1.15, 1.0 if i < 1 else (0.6 if i == 1 else 0.2)) if i < 6 else (1.2 * (i - 5), -15.0, 0.2)
    pv(humans[i % 4], loc, TM['r'], 1.5, pi if i < 6 else pi / 2)
for i in range(34):
    x = random.uniform(-36, 36)
    if abs(x) < 3.5: x += 7
    y = random.uniform(-15.2, -11.4) if i % 3 else random.uniform(-28.6, -27.2)
    k = random.randrange(6)
    pv(humans[k], (x, y, 0.2), TM['g' if i % 5 < 3 else ('a' if i % 5 == 3 else 'r')], 1.5, random.choice((pi / 2, -pi / 2)) if k > 3 else random.uniform(0, 6.28))
for ix in range(11):
    for iy in range(6):
        for iz in range(int(4 + 5 * abs(sin(ix * 1.7 + iy)))):
            pv(cash, (-3.6 + ix * 0.72, 0.2 + iy * 0.75, VZ0 + 0.02 + iz * 0.145))
# red beams from the news card to the queue, as in the concept
bb = bmesh.new()
for i in range(11):
    p = Vector((0, -9.3 - i * 1.15, 2.4)) if i < 6 else Vector((1.2 * (i - 5), -15.0, 2.4))
    a = Vector((CARD_POS[0], CARD_POS[1], CARD_POS[2] - CARD_SIZE[1] / 2)); d = p - a
    bmesh.ops.create_cone(bb, cap_ends=False, segments=5, radius1=0.035, radius2=0.035, depth=d.length,
                          matrix=Matrix.Translation((a + p) / 2) @ Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4())
obj('beams', bb, TM['r'], 'pvbeams')


def light(kind, loc, e, col, size=1.0, rot=None):
    l = bpy.data.lights.new('L', kind); l.energy, l.color = e, col
    if kind == 'AREA': l.size = size
    o = bpy.data.objects.new('L', l); SC.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = rot


light('AREA', (0, -20, 14), 650, (1.0, 0.7, 0.3), 10, rot=(radians(50), 0, 0))
light('AREA', (0, -2.5, 8.6), 500, (1, 0.85, 0.55), 12)
light('POINT', (0, 2.3, 5.6), 2500, (0.2, 1.0, 0.65))
light('AREA', (-30, -45, 50), 2500, (0.3, 0.6, 1.0), 40, rot=(radians(45), 0, radians(-32)))
w = bpy.data.worlds.new('W'); SC.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.002, 0.004, 0.009, 1)
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try: SC.render.engine = eng; break
    except Exception: pass
SC.render.resolution_x, SC.render.resolution_y = 1600, 900
SC.view_settings.view_transform = 'Standard'
try: SC.eevee.taa_render_samples = 32
except Exception: pass
try:   # bloom, so the picture matches what three.js Bloom will show
    ng = bpy.data.node_groups.new('Comp', 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl, glr, out = ng.nodes.new('CompositorNodeRLayers'), ng.nodes.new('CompositorNodeGlare'), ng.nodes.new('NodeGroupOutput')
    for k, v in (('Type', 'Bloom'), ('Threshold', 1.0), ('Strength', 0.5), ('Size', 0.35)):
        try: glr.inputs[k].default_value = v
        except Exception as e: print('glare input', k, e)
    ng.links.new(rl.outputs['Image'], glr.inputs['Image']); ng.links.new(glr.outputs['Image'], out.inputs['Image'])
    SC.compositing_node_group = ng
    print('BLOOM on')
except Exception as e:
    print('BLOOM off:', e)
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); SC.collection.objects.link(cam); SC.camera = cam
for name, loc, tgt, lens in (('holo_wide', (30, -50, 34), (2, -4, 5), 30), ('holo_front', (0, -34, 7), (0, -5, 5.5), 28), ('holo_close', (9, -21, 4.5), (0, -6, 3.6), 32), ('holo_far', (10, -95, 38), (0, 2, 4), 35)):
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    SC.render.filepath = os.path.join(PREV, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PREV, 'RUN-holo.blend'))
print('DONE')
