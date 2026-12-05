# blender -b --factory-startup -P shrink2.py -- in.glb out.glb kind(person|car|building|tree) tris texpx rotz size
import bpy, sys, os, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; a_ = a
src, dst, kind, tris, px, rz, size = a[0], a[1], a[2], int(a[3]), int(a[4]), math.radians(float(a[5])), float(a[6])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = o.data
n0 = sum(len(p.vertices) - 2 for p in me.polygons)
if n0 > tris:
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n0
    bpy.ops.object.modifier_apply(modifier='d')
me.transform(Matrix.Rotation(rz, 4, 'Z')); me.update()
vs = [v.co for v in me.vertices]
mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))); mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
d = mx - mn
s = size / (d.z if kind in ('person', 'tree') else max(d.x, d.y))     # people/trees: height; cars/buildings: footprint
me.transform(Matrix.Scale(s, 4) @ Matrix.Translation(-Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))))
for p in me.polygons: p.use_smooth = (kind in ('person', 'car', 'tree'))
for mat in me.materials:
    nt = mat.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    def find_tex(sock, depth=0):
        if not sock.links or depth > 6: return None
        n = sock.links[0].from_node
        if n.type == 'TEX_IMAGE' and n.image: return n
        for i in n.inputs:
            r = find_tex(i, depth + 1)
            if r: return r
        return None
    base = find_tex(b.inputs['Base Color'])
    for inp in ('Metallic', 'Roughness', 'Normal', 'Emission Color', 'Base Color'):
        for l in list(b.inputs[inp].links): nt.links.remove(l)
    b.inputs['Metallic'].default_value = 0.3 if kind == 'car' else 0.0
    b.inputs['Roughness'].default_value = 0.35 if kind == 'car' else 0.75
    if base:
        import tempfile
        t1 = os.path.join(tempfile.gettempdir(), 'rt_' + os.path.basename(dst)[:-4] + '_full.png')
        t2 = os.path.join(tempfile.gettempdir(), 'rt_' + os.path.basename(dst)[:-4] + '_small.jpg')
        base.image.save_render(t1)                       # forces the packed texture to really load
        big = bpy.data.images.load(t1); big.scale(px, px)
        if len(a_) > 7 and a_[7] != 'none':        # recolour the grey clothes; skin and hair (saturated or dark) stay as they are
            import numpy as np
            tc = np.array([float(v) for v in a_[7].split(',')], dtype=np.float32)
            arr = np.empty(px * px * 4, dtype=np.float32); big.pixels.foreach_get(arr); arr = arr.reshape(-1, 4)
            rgb = arr[:, :3]; mx_, mn_ = rgb.max(1), rgb.min(1); lum = rgb.mean(1)
            m = np.clip((0.13 - (mx_ - mn_)) / 0.07, 0, 1) * np.clip((lum - 0.16) / 0.12, 0, 1)
            arr[:, :3] = rgb * (1 - m[:, None]) + np.clip(lum[:, None] * 1.35 * tc[None, :], 0, 1) * m[:, None]
            big.pixels.foreach_set(arr.ravel()); big.update()
        big.filepath_raw = t2; big.file_format = 'JPEG'; big.save()
        small = bpy.data.images.load(t2)
        px_ = list(small.pixels[:4000]); print('TEXAVG %.3f' % (sum(px_) / len(px_)))
        base.image = small
        nt.links.new(base.outputs['Color'], b.inputs['Base Color'])
        if kind in ('building', 'car'):      # night glow: the texture's own lit windows / lamps light up
            nt.links.new(base.outputs['Color'], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 0.55 if kind == 'building' else 0.25
    for n in list(nt.nodes):
        if n.type == 'TEX_IMAGE' and not (base and n.name == base.name): nt.nodes.remove(n)
    mat.name = 'Real_' + os.path.basename(dst)[:-4]
    print('TEX', bool(base))
o.name = me.name = os.path.basename(dst)[:-4]
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', use_selection=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=80, export_yup=True)
print('SHRUNK %s %d -> %d tris %.0f KB  %.2f x %.2f x %.2f' % (o.name, n0, sum(len(p.vertices) - 2 for p in me.polygons), os.path.getsize(dst) / 1024, d.x * s, d.y * s, d.z * s))
