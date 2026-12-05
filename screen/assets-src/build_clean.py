# Clean scene: a BIG white-marble-and-gold bank loaded with cash, real people on glowing fear pads,
# and only three hand-modelled landmarks behind (Empire State, One World Trade, Madison Square Garden).
# Run: blender -b --factory-startup -P build_clean.py -- <models_out_dir> <preview_out_dir> <this_dir> <assets_dir> [views]
import sys, os
_a = sys.argv[sys.argv.index('--') + 1:]
_dir, ASSETS = _a[2], _a[3]
_src = open(os.path.join(_dir, 'build_world.py'), encoding='utf-8').read()
M_STREET = '# ---------------------------------------------------------------- STREET'
_bank = _src.split(M_STREET)[0]
_street = _src.split(M_STREET)[1].split('# skyline: dark towers with lit window grids')[0]
BS = 1.5            # bank scale
DY = -10.8 * BS + 10.8   # the street moves forward so it still meets the bottom step

# bank edits: glass roof with a gold grid, no roof clutter
_bank = _bank.replace("box('roof', (24.8, 14.8, 0.5), (0, 1, 9.25), STONE_D, B, 0.05)",
                      "0")
for _k in ("box('roofCornice'", "box('ceilLight'", "box('ceilLightB'", "box('vGlassTop'", "box('hvac1'", "box('hvac2'", "cyl('antenna'", "ico('antennaLight'"):
    _bank = _bank.replace(_k, "0 and " + _k)
_bank = _bank.replace("join(B, 'Bank')", "EXTRA_BANK(); join(B, 'Bank')")
assert "'FIRST CITY BANK', 0.74" in _bank
_bank = _bank.replace("'FIRST CITY BANK', 0.74", "'ARCHIL NO.1 BANK', 0.72")


def EXTRA_BANK():
    for i in range(-5, 6):
        box('roofRibX', (0.14, 14.6, 0.16), (i * 2.2, 1, 9.36), GOLD, B)
    for j in range(-3, 4):
        box('roofRibY', (24.6, 0.14, 0.16), (0, 1 + j * 2.2, 9.36), GOLD, B)
    box('goldBand', (16.76, 3.16, 0.1), (0, -7.7, 8.86), GOLD, B)
    box('goldBase', (26.1, 15.1, 0.08), (0, 1.5, 1.0), GOLD, B)
    for x in COLX:
        cyl('colGoldT', 0.47, 0.08, (x, -8.2, 7.4), GOLD, B, 20)
        cyl('colGoldB', 0.53, 0.08, (x, -8.2, 1.47), GOLD, B, 20)


exec(compile(_bank, 'bank', 'exec'), globals())
for o in BANK_OBJS:
    o.data.transform(Matrix.Scale(BS, 4)); o.location = o.location * BS

_street = _street.replace("car(-24, -18.3, 0, CARP[0]); car(27, -18.3, 0, CARP[1]); car(33, -24.3, pi, CARP[2])", "pass")
for _k in ("cyl('trunk'", "ico('crown1'", "ico('crown2'", "box('planter'", "box('kiosk'", "box('kioskRoof'", "box('kioskStrip'"):
    _street = _street.replace(_k, "0 and " + _k)
exec(compile(_street, 'street', 'exec'), globals())
for o in G[S]: o.location.y += DY
LAMPS = [(x, y + DY, z) for x, y, z in LAMPS]
street = join(S, 'Street')


def retint(name, color=None, emit=None, estr=None, metal=None, rough=None):
    b = next(n for n in MATS[name].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    if color: b.inputs['Base Color'].default_value = (*color, 1)
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1)
    if estr is not None: b.inputs['Emission Strength'].default_value = estr
    if metal is not None: b.inputs['Metallic'].default_value = metal
    if rough is not None: b.inputs['Roughness'].default_value = rough


# white marble and gold
retint('Stone', (0.80, 0.78, 0.74), rough=0.45); retint('StoneLight', (0.93, 0.92, 0.88), rough=0.35); retint('StoneDark', (0.36, 0.35, 0.34))
retint('MarbleFloor', (0.75, 0.72, 0.66)); retint('Bronze', (1.0, 0.70, 0.22), metal=1, rough=0.25)
retint('Gold', estr=0.5)
retint('BankWindowGlow', emit=(1.0, 0.74, 0.34), estr=4); retint('InteriorGlow', estr=1.5); retint('SignGlow', emit=(1.0, 0.76, 0.3), estr=7)
retint('Asphalt', (0.03, 0.032, 0.04)); retint('Pavement', (0.10, 0.105, 0.12)); retint('Curb', (0.34, 0.34, 0.34))
retint('Cash', (0.01, 0.22, 0.06), emit=(0.0, 0.45, 0.10), estr=0.4, rough=0.85); retint('CashBand', (0.95, 0.9, 0.75), emit=(1.0, 0.9, 0.6), estr=0.5)
retint('Glass', (0.7, 0.9, 1.0)); MATS['Glass'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.07
MATS['VaultGlass'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.06

# ---------------------------------------------------------------- three landmarks
LIME = mat('Limestone', (0.60, 0.56, 0.48), 0, 0.7, emit=(0.62, 0.50, 0.34), estr=0.30)
LIME_L = mat('LimestoneLight', (0.74, 0.70, 0.62), 0, 0.6, emit=(0.74, 0.62, 0.44), estr=0.38)
WDARK = mat('LandmarkWindowDark', (0.03, 0.04, 0.06), 0.6, 0.2)
WLIT = mat('LandmarkWindowLit', (1, 0.8, 0.5), 0, 0.4, emit=(1.0, 0.70, 0.30), estr=2.0)
CROWN = mat('EmpireCrownGlow', (1, 0.9, 0.7), 0, 0.4, emit=(1.0, 0.82, 0.5), estr=6)
TGLASS = mat('TowerGlass', (0.07, 0.17, 0.30), 0.9, 0.14, emit=(0.04, 0.14, 0.30), estr=0.5)
TLINE = mat('TowerFloorLine', (0.6, 0.85, 1), 0, 0.4, emit=(0.35, 0.7, 1.0), estr=1.3)
TLIT = mat('TowerFloorLit', (1, 0.9, 0.7), 0, 0.4, emit=(1.0, 0.82, 0.5), estr=1.8)
GCON = mat('GardenConcrete', (0.50, 0.44, 0.36), 0, 0.7, emit=(0.5, 0.36, 0.2), estr=0.22)
GCON_L = mat('GardenConcreteLight', (0.68, 0.62, 0.52), 0, 0.6, emit=(0.7, 0.52, 0.3), estr=0.4)
GGLOW = mat('GardenGlow', (1, 0.6, 0.2), 0, 0.4, emit=(1.0, 0.52, 0.12), estr=5)
GLED = mat('GardenLED', (0.2, 0.5, 1), 0, 0.4, emit=(0.12, 0.42, 1.0), estr=4)
GROOF = mat('GardenRoof', (0.10, 0.11, 0.13), 0.6, 0.4)
rnd = random.Random(5)


def wq(bm, c, u, hw, hh):
    c, u = Vector(c), Vector(u); z = Vector((0, 0, hh))
    bm.faces.new([bm.verts.new(c - u * hw - z), bm.verts.new(c + u * hw - z), bm.verts.new(c + u * hw + z), bm.verts.new(c - u * hw + z)])


def facade(bmD, bmL, cx, cy, w, d, z0, z1, pitch=1.15, fh=1.5, lit=0.3):
    for n, u, L, c in (((0, -1), (1, 0), w, (cx, cy - d / 2)), ((0, 1), (1, 0), w, (cx, cy + d / 2)),
                       ((-1, 0), (0, 1), d, (cx - w / 2, cy)), ((1, 0), (0, 1), d, (cx + w / 2, cy))):
        cnt = max(1, int((L - 0.8) / pitch))
        for i in range(cnt):
            t = (i - (cnt - 1) / 2) * pitch
            px, py = c[0] + u[0] * t, c[1] + u[1] * t
            wq(bmD, (px + n[0] * 0.04, py + n[1] * 0.04, (z0 + z1) / 2), (*u, 0), pitch * 0.22, (z1 - z0) / 2 - 0.5)
            for f in range(int((z1 - z0 - 1) / fh)):
                if rnd.random() < lit:
                    wq(bmL, (px + n[0] * 0.08, py + n[1] * 0.08, z0 + 0.5 + (f + 0.5) * fh), (*u, 0), pitch * 0.2, fh * 0.26)


def finish(grp, name, pos, k=1.0):
    o = join(grp, name)
    o.data.transform(Matrix.Translation(pos) @ Matrix.Scale(k, 4))
    return o


# Empire State Building: stepped limestone setbacks, vertical window lines, lit crown and spire
E = 'esb'
bmD, bmL = bmesh.new(), bmesh.new()
for w, d, z0, z1, m_ in ((30, 18, 0, 7, LIME), (23, 14.5, 7, 22, LIME), (18, 11.5, 22, 62, LIME_L), (15, 9.5, 62, 72, LIME),
                         (12, 8, 72, 79, LIME_L), (8.5, 6.5, 79, 84, LIME)):
    box('tier', (w, d, z1 - z0), (0, 0, (z0 + z1) / 2), m_, E, 0.08)
    facade(bmD, bmL, 0, 0, w, d, z0, z1, lit=0.22)
for sx in (-1, 1):                      # side shoulders
    box('shoulder', (4, 9, 26), (sx * 10.5, 0, 35), LIME, E, 0.08)
    facade(bmD, bmL, sx * 10.5, 0, 4, 9, 22, 48, lit=0.2)
box('crownBand', (8.7, 6.7, 0.5), (0, 0, 84.2), CROWN, E)
cyl('crownDrum', 2.9, 7, (0, 0, 88), CROWN, E, 16, smooth=False)
for i in range(8):
    a = 2 * pi * i / 8
    box('crownFin', (0.5, 1.3, 8), (cos(a) * 3.0, sin(a) * 3.0, 88), LIME_L, E, rot=(0, 0, a + pi / 2))
cyl('crownCap', 2.0, 4, (0, 0, 93.5), LIME_L, E, 16, r2=1.2)
cyl('mast', 0.55, 14, (0, 0, 102), STEEL, E, 10, r2=0.12)
ico('mastLight', 0.5, (0, 0, 109.3), RED, E, 1)
obj('esbDark', bmD, WDARK, E); obj('esbLit', bmL, WLIT, E)
empire = finish(E, 'Empire', (4, 46, 0), 0.47)

# One World Trade Center: glass tower whose square top is turned 45 degrees, eight triangle faces
W = 'wtc'
HB, ZB, ZT = 10.0, 9.0, 88.0
box('wtcBase', (2 * HB, 2 * HB, ZB), (0, 0, ZB / 2), TGLASS, W)
bmD, bmL = bmesh.new(), bmesh.new()
facade(bmD, bmL, 0, 0, 2 * HB, 2 * HB, 0, ZB, pitch=1.2, fh=8, lit=1.0)
obj('wtcBaseFins', bmD, STEEL, W); obj('wtcBaseLit', bmL, TLINE, W)
Bv = [Vector((HB * 2 ** 0.5 * cos(radians(45 + 90 * i)), HB * 2 ** 0.5 * sin(radians(45 + 90 * i)), ZB)) for i in range(4)]
Tv = [Vector((HB * cos(radians(90 + 90 * i)), HB * sin(radians(90 + 90 * i)), ZT)) for i in range(4)]
bm = bmesh.new()
vb = [bm.verts.new(v) for v in Bv]; vt = [bm.verts.new(v) for v in Tv]
for i in range(4):
    bm.faces.new((vb[i], vb[(i + 1) % 4], vt[i])); bm.faces.new((vt[i], vb[(i + 1) % 4], vt[(i + 1) % 4]))
bm.faces.new(vt); bm.faces.new(vb[::-1])
obj('wtcShaft', bm, TGLASS, W)


def octa(t, grow=1.006):
    r = []
    for i in range(4):
        for T in (Tv[(i - 1) % 4], Tv[i]):
            p = Bv[i].lerp(T, t); r.append(Vector((p.x * grow, p.y * grow, p.z)))
    return r


bmA, bmB = bmesh.new(), bmesh.new()
nf = 44
for f in range(1, nf):
    t = f / nf; lit_ = rnd.random() < 0.14
    lo, hi = octa(t), octa(t + (0.009 if lit_ else 0.002))
    tgt = bmB if lit_ else bmA
    for i in range(8):
        tgt.faces.new([tgt.verts.new(lo[i]), tgt.verts.new(lo[(i + 1) % 8]), tgt.verts.new(hi[(i + 1) % 8]), tgt.verts.new(hi[i])])
obj('wtcLines', bmA, TLINE, W); obj('wtcLit', bmB, TLIT, W)
box('wtcParapet', (HB * 1.43, HB * 1.43, 2.2), (0, 0, ZT + 1.1), TGLASS, W, rot=(0, 0, pi / 4))
box('wtcParapetGlow', (HB * 1.45, HB * 1.45, 0.3), (0, 0, ZT + 2.2), TLINE, W, rot=(0, 0, pi / 4))
cyl('wtcRing', 3.4, 1.6, (0, 0, ZT + 3.2), STEEL, W, 20)
cyl('wtcMast', 0.7, 26, (0, 0, ZT + 16), STEEL, W, 10, r2=0.15)
for z in (6, 11, 16):
    cyl('wtcMastRing', 0.9 - z * 0.03, 0.3, (0, 0, ZT + 3 + z), TLINE, W, 10)
ico('wtcBeacon', 0.55, (0, 0, ZT + 29.3), RED, W, 1)
trade = finish(W, 'WorldTrade', (42, 38, 0), 0.47)

# Madison Square Garden: the big round drum with concrete fins, a glowing roof line and an LED band
Gd = 'msg'
GR = 21.0
cyl('gPodium', GR + 1.6, 1.2, (0, 0, 0.6), GCON, Gd, 48, smooth=False)
cyl('gDrum', GR, 12.5, (0, 0, 7.45), GCON, Gd, 48, smooth=False)
for i in range(48):
    a = 2 * pi * (i + 0.5) / 48
    box('gFin', (0.5, 0.75, 12.3), (cos(a) * (GR + 0.15), sin(a) * (GR + 0.15), 7.45), GCON_L, Gd, 0.04, rot=(0, 0, a + pi / 2))
    if i % 2 == 0:
        a2 = 2 * pi * i / 48
        box('gPanelLit', (1.7, 0.12, 4.2), (cos(a2) * (GR - 0.02), sin(a2) * (GR - 0.02), 9.6), WLIT, Gd, rot=(0, 0, a2 + pi / 2))
cyl('gLED', GR + 0.5, 1.5, (0, 0, 4.4), GLED, Gd, 48)
cyl('gGlow', GR + 0.55, 0.45, (0, 0, 13.5), GGLOW, Gd, 48)
cyl('gEave', GR + 1.0, 0.7, (0, 0, 14.05), GROOF, Gd, 48)
cyl('gRoof', GR + 0.4, 2.6, (0, 0, 15.7), GROOF, Gd, 48, r2=5.0)
cyl('gRoofRing', 5.0, 0.5, (0, 0, 17.2), GGLOW, Gd, 24)
cyl('gRoofCap', 4.4, 0.9, (0, 0, 17.5), GROOF, Gd, 24)
for i in range(16):
    a = 2 * pi * i / 16
    box('gRoofRib', (0.3, 16, 0.25), (cos(a) * 13, sin(a) * 13, 15.85), STEEL_D, Gd, rot=(radians(-9.5), 0, a + pi / 2))
box('gMarquee', (20, 1.0, 3.4), (0, -GR - 1.2, 6.2), STEEL_D, Gd, 0.06)
box('gMarqueeGlow', (20.3, 0.9, 0.2), (0, -GR - 1.2, 4.4), GGLOW, Gd)
box('gDoors', (16, 0.3, 2.6), (0, -GR - 0.5, 2.5), WLIT, Gd)
G.setdefault(Gd, []).append(text('gText', 'MADISON SQUARE GARDEN', 1.15, (0, -GR - 1.75, 6.2), SIGN, 'gtmp', 0.06))
garden = finish(Gd, 'Garden', (-50, 22, 0), 0.85)
LANDMARKS = [empire, trade, garden]

# ---------------------------------------------------------------- real people and cars (Tripo, shrunk)
def load(n):
    before = set(SC.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, n + '.glb'))
    o = [x for x in SC.objects if x not in before and x.type == 'MESH'][0]
    o.hide_render = True; o.hide_viewport = True
    return o


def put(src, loc, rz=0.0, sc=1.0):
    o = bpy.data.objects.new(src.name + '_i', src.data); SC.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = loc, (0, 0, rz), (sc, sc, sc)
    return o


names = sorted(f[:-4] for f in os.listdir(ASSETS) if f.endswith('.glb') and f.split('_')[0] in ('person', 'car'))
P = {n: load(n) for n in names}
cars = []
for n, x, y, deg in (('car_taxi', -26, -18.6 + DY, 0), ('car_sedan', 29, -18.6 + DY, 0), ('car_taxi', 12, -24.2 + DY, 180), ('car_sedan', -40, -24.2 + DY, 180)):
    put(P[n], (x, y, 0.04), radians(deg))
    cars.append({'file': n + '.glb', 'pos': [x, 0.04, round(-y, 2)], 'rotY': round(radians(deg), 4), 'scale': 1.0})

box('bills', (0.62, 0.3, 0.14), (0, 0, 0.07), CASH, 'cash', 0.012)
box('band', (0.14, 0.305, 0.145), (0, 0, 0.07), BAND, 'cash')
cash = join('cash', 'CashStack')


# ---------------------------------------------------------------- export
def export(objs, fname, jpg=False):
    for o in SC.objects: o.select_set(False)
    for o in objs: o.hide_viewport = False; o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(OUT, fname)
    kw = dict(export_image_format='JPEG', export_jpeg_quality=86) if jpg else {}
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, **kw)
    print('EXPORTED %s  %.0f KB' % (fname, os.path.getsize(path) / 1024))


export(BANK_OBJS, 'bank.glb'); export([street], 'street.glb'); export(LANDMARKS, 'landmarks.glb'); export([cash], 'cash_stack.glb')
for n, o in P.items(): export([o], n + '.glb', True)


def three(v): return [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]


def zat(y):          # floor height in front of the bank: portico, four steps, pavement
    if y > -9 * BS: return 1.0 * BS
    k = int((-9 * BS - y) / (0.45 * BS)) + 1
    return (1.0 - 0.2 * k) * BS if k < 5 else 0.2


CS = 2.5             # cash stacks are drawn this much bigger so the pile reads from the street
VIN = ((-(VX - 0.9) * BS, (VY0 + 0.45) * BS, VZ0 * BS + 0.05), ((VX - 0.9) * BS, (VY1 - 0.45) * BS, VZ1 * BS - 0.4))
QY = -20.3
HALL = [((sx * 8.6, -6.3), (sx * 15.6, 2.6)) for sx in (-1, 1)]
PEOPLE = [n for n in names if n.startswith('person_')]
manifest = {
    'look': 'Clean night scene: one BIG white-marble-and-gold bank loaded with cash, real people on glowing fear pads, and only three landmarks behind. See assets-src/preview/clean_*.jpg.',
    'note': 'All positions are three.js coords (Y up), metres. bank.glb, street.glb and landmarks.glb share one origin; load all three at 0,0,0.',
    'files': {'bank': 'bank.glb', 'street': 'street.glb', 'landmarks': 'landmarks.glb', 'cash': 'cash_stack.glb', 'people': [n + '.glb' for n in PEOPLE]},
    'cars': cars,
    'landmarkNodes': {'Empire': 'Empire State Building', 'WorldTrade': 'One World Trade Center', 'Garden': 'Madison Square Garden'},
    'bankNodes': {'Bank': 'building + vault frame', 'VaultDoor': 'round door, origin on hinge; rotation.y 0 = closed, about 1.95 rad = open (exported open)',
                  'SignLetters': 'ARCHIL NO.1 BANK letters', 'Marquee': 'LED board for bank.message', 'BrakeGate': 'cyan gate, exported DOWN (closed). Open = position.y + gate.openOffsetY then visible = false'},
    'materialsToDrive': {'lightsOut': ['SignGlow', 'BankWindowGlow', 'InteriorGlow', 'VaultGlow', 'CyanGlow', 'MarqueeScreen', 'LampGlow'],
                         'hint': 'On bank_failed lerp emissiveIntensity of these to 0.',
                         'mood': 'EmpireCrownGlow is the lit top of the Empire State Building. Optional: set its emissive to the crowd mood colour (emerald, amber, crimson).'},
    'vaultInner': {'min': three(VIN[0]), 'max': three((VIN[1][0], VIN[1][1], VIN[1][2])), 'cashScale': CS,
                   'hint': 'Fill with instanced cash_stack.glb at scale cashScale (1.55 x 0.35 x 0.75 at that scale), stacked from the floor up as a pile. Full vault = about 1,400 stacks, filled nearly to the roof. Count follows bank.cash / bank.startCash, removing from the top.'},
    'hallCash': {'areas': [{'min': three((min(a[0], b[0]), a[1], 1.1 * BS + 0.05)), 'max': three((max(a[0], b[0]), b[1], 1.1 * BS + 3.5))} for a, b in HALL],
                 'hint': 'Extra cash pallets on the hall floor left and right of the vault, seen through the glass roof: 3 x 4 pallets per side, each 2 stacks wide and 5 to 10 high at cashScale. These drain first, then the vault pile.'},
    'marquee': {'center': three((MARQ_POS[0] * BS, (MARQ_POS[1] - 0.15) * BS, MARQ_POS[2] * BS)), 'size': [round(v * BS, 3) for v in MARQ_SIZE], 'facing': '+Z'},
    'gate': {'closed': three(tuple(v * BS for v in GATE_POS)), 'openOffsetY': round(3.5 * BS, 2)},
    'door': three((0, -5.9 * BS, 1.1 * BS)),
    'queue': {'path': [three(p) for p in ((0, -9.8, 1.5), (0, -13.3, 1.5), (0, -16.4, 0.2), (0, QY, 0.2), (32, QY, 0.2))], 'spacing': 0.9,
              'hint': 'Between the second and third points the queue walks down four steps; lerp the height.'},
    'crowdAreas': [{'min': three((-38, -16.8, 0.2)), 'max': three((-3.5, -21.2, 0.2))}, {'min': three((3.5, -16.8, 0.2)), 'max': three((38, -21.2, 0.2))},
                   {'min': three((-40, -27 + DY, 0.2)), 'max': three((40, -31 + DY, 0.2))}],
    'lamps': [three(l) for l in LAMPS],
    'person': {'height': 1.76, 'scale': 1.0, 'faces': '+Z', 'standing': [n for n in PEOPLE if 'walk' not in n], 'walking': [n for n in PEOPLE if 'walk' in n]},
    'fearPad': {'colors': {'calm': '#00d964', 'worried': '#ff8a00', 'queued': '#ff1a2e'},
                'ring': {'inner': 0.42, 'outer': 0.52}, 'outerRing': {'inner': 0.62, 'outer': 0.65}, 'disc': {'radius': 0.42, 'opacity': 0.3},
                'beam': {'radius': 0.47, 'height': 1.25, 'opacityBottom': 0.5, 'opacityAt0.4': 0.14, 'opacityTop': 0.0},
                'marker': {'shape': 'diamond (octahedron)', 'y': 2.15, 'halfWidth': 0.09, 'halfHeight': 0.15},
                'hint': 'Keep the people in their real colours; never tint the body. Under each person: a bright ring, a thin second ring, and a faint filled disc. Around them: an open cylinder that fades to nothing at the top (additive, depthWrite off). Above the head: a small diamond that bobs and spins slowly. All in the fear colour. The outer ring pulses faster as fear rises. Pass holders: outer ring turns cyan. Judges: floating name tag.'},
    'camera': {'idleOrbitCenter': three((0, -10, 6)), 'idleRadius': 52, 'idleHeight': 14, 'hero': three((24, -78, 25)), 'heroTarget': three((-3, 4, 13)),
               'wide': three((30, -56, 30)), 'vaultCloseUp': three((7, -22, 4.6))},
}
json.dump(manifest, open(os.path.join(OUT, 'world.json'), 'w'), indent=1)

# ---------------------------------------------------------------- preview render
cash.hide_render = True; gate.hide_render = True
for o in P.values(): o.hide_render = True
random.seed(9)
TINT = {'g': (0.0, 0.85, 0.38), 'a': (1.0, 0.50, 0.0), 'r': (1.0, 0.06, 0.12)}


def padmat(k, col):
    solid = mat('pad_' + k, col, 0, 0.4, emit=col, estr=3.2)
    m = bpy.data.materials.new('padfade_' + k); m.use_nodes = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = 2.2
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    nt.links.new(vc.outputs['Color'], b.inputs['Alpha'])
    for kk, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
        try: setattr(m, kk, v)
        except Exception: pass
    return solid, m


def annulus(bm, r0, r1, seg=28):
    o_ = [bm.verts.new((r1 * cos(2 * pi * i / seg), r1 * sin(2 * pi * i / seg), 0)) for i in range(seg)]
    i_ = [bm.verts.new((r0 * cos(2 * pi * i / seg), r0 * sin(2 * pi * i / seg), 0)) for i in range(seg)]
    for i in range(seg): bm.faces.new((o_[i], o_[(i + 1) % seg], i_[(i + 1) % seg], i_[i]))


PADS = {}
for k, col in TINT.items():
    solid, fade = padmat(k, col)
    bm = bmesh.new(); annulus(bm, 0.42, 0.52); annulus(bm, 0.62, 0.65)
    d = bmesh.new()
    top, bot = d.verts.new((0, 0, 2.30)), d.verts.new((0, 0, 2.00))
    mid = [d.verts.new((0.09 * cos(pi / 2 * i), 0.09 * sin(pi / 2 * i), 2.15)) for i in range(4)]
    for i in range(4):
        d.faces.new((top, mid[i], mid[(i + 1) % 4])); d.faces.new((bot, mid[(i + 1) % 4], mid[i]))
    rings = obj('padRing', bm, solid, 'pv'); dia = obj('padDia', d, solid, 'pv')
    bm = bmesh.new(); seg = 24; H = 1.25
    lo = [bm.verts.new((0.47 * cos(2 * pi * i / seg), 0.47 * sin(2 * pi * i / seg), 0.02)) for i in range(seg)]
    mi = [bm.verts.new((0.47 * cos(2 * pi * i / seg), 0.47 * sin(2 * pi * i / seg), 0.4)) for i in range(seg)]
    hi = [bm.verts.new((0.47 * cos(2 * pi * i / seg), 0.47 * sin(2 * pi * i / seg), H)) for i in range(seg)]
    for i in range(seg): bm.faces.new((lo[i], lo[(i + 1) % seg], mi[(i + 1) % seg], mi[i])); bm.faces.new((mi[i], mi[(i + 1) % seg], hi[(i + 1) % seg], hi[i]))
    cen = bm.verts.new((0, 0, 0.015))
    dv = [bm.verts.new((0.42 * cos(2 * pi * i / seg), 0.42 * sin(2 * pi * i / seg), 0.015)) for i in range(seg)]
    for i in range(seg): bm.faces.new((cen, dv[i], dv[(i + 1) % seg]))
    beam = obj('padBeam', bm, fade, 'pv', vcol=(1, 1, 1))
    ca = beam.data.color_attributes['Col']
    for lp in beam.data.loops:
        z = beam.data.vertices[lp.vertex_index].co.z
        a = 0.22 if z < 0.018 else (0.5 if z < 0.1 else (0.14 if z < 0.5 else 0.0))
        ca.data[lp.index].color = (a, a, a, 1)
    for o in (rings, dia, beam): o.hide_render = True
    PADS[k] = (rings, dia, beam)


def light(kind, loc, e, col, size=1.0, rot=None, spot=75):
    l = bpy.data.lights.new('L', kind); l.energy, l.color = e, col
    if kind == 'AREA': l.size = size
    if kind == 'SPOT': l.spot_size, l.spot_blend = radians(spot), 0.6
    o = bpy.data.objects.new('L', l); SC.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = rot


def person(src, loc, rz, k):
    put(src, loc, rz).hide_render = False
    for s in PADS[k]: put(s, (loc[0], loc[1], loc[2] + 0.03))
    light('POINT', (loc[0], loc[1], loc[2] + 0.25), 6, TINT[k])


stand = [P[n] for n in PEOPLE if 'walk' not in n]; walk = [P[n] for n in PEOPLE if 'walk' in n]
for i in range(18):
    y = -9.9 - 1.05 * i
    loc = (random.uniform(-0.12, 0.12), y, zat(y)) if y > QY else (1.1 * (i - 9), QY, 0.2)
    person(stand[i % len(stand)], loc, pi if y > QY else pi / 2, 'r')
for i in range(40):
    x = random.uniform(-38, 38)
    if abs(x) < 4: x += 9 if x > 0 else -9
    loc = (x, random.uniform(-20.9, -17.0) if i % 3 else random.uniform(-30.5, -27.6) + DY, 0.2)
    w = walk and i % 3 == 0
    person((walk[i % len(walk)] if w else stand[i % len(stand)]), loc, (random.choice((pi / 2, -pi / 2)) if w else random.uniform(0, 6.28)),
           'g' if i % 5 < 3 else ('a' if i % 5 == 3 else 'r'))
# the vault, loaded: a tall pile of cash, highest in the middle
nx, ny = 6, 10
for ix in range(nx):
    for iy in range(ny):
        x = VIN[0][0] + 0.8 + ix * (VIN[1][0] - VIN[0][0] - 1.6) / (nx - 1)
        y = VIN[0][1] + 0.45 + iy * (VIN[1][1] - VIN[0][1] - 0.9) / (ny - 1)
        hill = 1 - 0.30 * abs(ix - (nx - 1) / 2) / ((nx - 1) / 2) - 0.12 * iy / ny
        top = int((VIN[1][2] - VIN[0][2]) / (0.14 * CS) * min(1, hill + random.uniform(-0.05, 0.05)))
        for iz in range(top):
            put(cash, (x + random.uniform(-0.04, 0.04), y, VIN[0][2] + iz * 0.14 * CS), 0, CS)

for (x0, y0), (x1, y1) in HALL:
    for px_ in range(3):
        for py_ in range(4):
            cx_ = x0 + (x1 - x0) * (px_ + 0.5) / 3; cy_ = y0 + (y1 - y0) * (py_ + 0.5) / 4
            for iz in range(random.randint(5, 10)):
                for ky in (-0.4, 0.4):
                    put(cash, (cx_, cy_ + ky, 1.1 * BS + 0.05 + iz * 0.14 * CS), 0, CS)
for l in LAMPS: light('POINT', l, 900, (1, 0.8, 0.55))
for x in COLX: light('SPOT', (x * BS, -9.3 * BS, 1.3 * BS), 900, (1, 0.82, 0.55), rot=(radians(18), 0, 0))
light('AREA', (0, -12, 15), 5000, (1, 0.9, 0.72), 16)                       # portico
light('AREA', (0, -19, 12), 2200, (1, 0.9, 0.78), 30)                       # pavement and people
light('AREA', (0, -3.2, 7), 350, (1, 1, 0.9), 8, rot=(radians(-80), 0, 0))   # face of the cash pile
pass                      # cash from above
light('AREA', (0, 3, 13.4), 700, (1, 1, 0.92), 12)                          # down through the open roof onto the cash
light('AREA', (-30, -60, 60), 30000, (0.4, 0.55, 1.0), 50, rot=(radians(46), 0, radians(-28)))
0 and light('SPOT', (2, 24, 1), 60000, (1, 0.85, 0.6), rot=(radians(62), 0, 0), spot=50)       # Empire State uplight
0 and light('SPOT', (44, 18, 1), 50000, (0.5, 0.75, 1.0), rot=(radians(62), 0, 0), spot=50)      # One World Trade uplight
light('AREA', (-50, -8, 16), 14000, (1, 0.7, 0.4), 20, rot=(radians(-55), 0, 0))            # Garden front
w = bpy.data.worlds.new('W'); SC.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.004, 0.008, 0.026, 1)
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try: SC.render.engine = eng; break
    except Exception: pass
SC.render.resolution_x, SC.render.resolution_y = 1920, 1080
try: SC.eevee.taa_render_samples = 48
except Exception: pass
try:
    ng = bpy.data.node_groups.new('Comp', 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl, glr, out = ng.nodes.new('CompositorNodeRLayers'), ng.nodes.new('CompositorNodeGlare'), ng.nodes.new('NodeGroupOutput')
    for k, v in (('Type', 'Bloom'), ('Threshold', 1.3), ('Strength', 0.3), ('Size', 0.3)):
        try: glr.inputs[k].default_value = v
        except Exception: pass
    ng.links.new(rl.outputs['Image'], glr.inputs['Image']); ng.links.new(glr.outputs['Image'], out.inputs['Image'])
    SC.compositing_node_group = ng
except Exception as e:
    print('BLOOM off:', e)
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); SC.collection.objects.link(cam); SC.camera = cam
cam.data.clip_end = 600
VIEWS = (('clean_hero', (24, -78, 25), (-3, 4, 13), 30), ('clean_wide', (30, -56, 30), (0, -4, 5), 30),
         ('clean_people', (7.5, -27, 2.6), (0, -15, 2.6), 32), ('clean_front', (0, -44, 6), (0, -8, 7.5), 28))
only = _a[4].split(',') if len(_a) > 4 else None
for name, loc, tgt, lens in VIEWS:
    if only and name not in only: continue
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    SC.render.filepath = os.path.join(PREV, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)
loc, tgt = VIEWS[0][1], VIEWS[0][2]
cam.location = loc; cam.data.lens = 30; cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PREV, 'RUN-clean.blend'))
print('DONE')
