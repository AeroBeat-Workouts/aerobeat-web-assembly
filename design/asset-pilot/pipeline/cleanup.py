# Clean a TRELLIS.2 terrarium GLB for the web.
# TRELLIS reconstructs the glass globe as an opaque dark sphere around the interior. This script
#   1. joins/applies transforms and removes tiny junk islands,
#   2. fits a sphere to the globe and deletes the generated shell (outer surface everywhere, inner surface
#      above the moss line); the inner wall below the moss line carries the soil texture, so it is kept and
#      flipped to face outward (it reads as soil seen through the glass),
#   3. decimates the interior to the web budget,
#   4. adds a clean UV sphere with a glass material ("Glass"),
#   5. caps textures at 2K, scales so the globe is DIAM metres wide, base at y=0, exports GLB (glTF Y-up).
# Renders 5 views after each major step.
import bpy, bmesh, sys, os, json, math, mathutils
import numpy as np
sys.path.insert(0, "/w/blender_scripts"); import views
A = dict(a.split("=", 1) for a in sys.argv[sys.argv.index("--") + 1:])
SRC = A["src"]; OUT = A["out"]; RD = A["renders"]; TAG = A.get("tag", "")
BUDGET = int(A.get("budget", "48000")); DIAM = float(A.get("diam", "0.30"))
SHELL_TOL = float(A.get("shell_tol", "0.08"))     # +- fraction of R treated as the globe wall
SOIL_LINE = float(A.get("soil_line", "-0.15"))    # moss line height, in units of R relative to the centre
BASE_CUT = float(A.get("base_cut", "0.80"))       # do not touch faces lower than centre - BASE_CUT*R (ring/base)
JUNK = int(A.get("junk", "20"))                   # islands with fewer faces are removed
GLASS_SCALE = float(A.get("glass_scale", "1.0"))
STEP = A.get("step", "all")
def st(m): print("STAGE cleanup", m, flush=True)

def islands_of(bm):
    seen = set(); out = []
    for f in bm.faces:
        if f.index in seen: continue
        stack = [f]; isl = []; seen.add(f.index)
        while stack:
            g = stack.pop(); isl.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen: seen.add(h.index); stack.append(h)
        out.append(isl)
    return out

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
ms = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active; obj.name = "Terrarium"
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type != "MESH": bpy.data.objects.remove(o)
me = obj.data
views.stats("imported")

# ---- 1. junk islands
bm = bmesh.new(); bm.from_mesh(me)
isl = islands_of(bm); isl.sort(key=len, reverse=True)
junk = [f for i in isl if len(i) < JUNK for f in i]
st(f"islands={len(isl)} largest={[len(i) for i in isl[:6]]} removing {len(junk)} faces in islands < {JUNK}")
bmesh.ops.delete(bm, geom=junk, context="FACES"); bm.to_mesh(me); bm.free()

# ---- 2. sphere fit (convex hull of the upper part = globe)
V = np.array([v.co for v in me.vertices]); mn, mx = V.min(0), V.max(0); H = mx[2] - mn[2]
bm = bmesh.new(); bm.from_mesh(me)
hull = bmesh.ops.convex_hull(bm, input=bm.verts, use_existing_faces=False)
P = np.array([v.co for v in hull["geom"] if isinstance(v, bmesh.types.BMVert)]); bm.free()
def fit(Q):
    sol = np.linalg.lstsq(np.c_[2 * Q, np.ones(len(Q))], (Q ** 2).sum(1), rcond=None)[0]
    c = sol[:3]; return c, math.sqrt(sol[3] + c @ c)
C, R = fit(P[P[:, 2] > mn[2] + H * 0.35])
for _ in range(5):   # refit on the upper cap only (the base ring bulges out below the equator)
    Q = P[P[:, 2] > C[2] + 0.1 * R]
    Q = Q[np.abs(np.linalg.norm(Q - C, axis=1) - R) < 0.05 * R] if _ > 0 else Q
    C, R = fit(Q)
res = np.abs(np.linalg.norm(Q - C, axis=1) - R) / R
st(f"cap fit residual mean={res.mean():.4f} max={res.max():.4f} n={len(Q)}")
st(f"sphere fit centre={C.round(4)} R={R:.4f} ({len(P)} hull pts); bbox H={H:.3f}")
json.dump({"center": C.tolist(), "R": R}, open(OUT + "_sphere.json", "w"))
views.render_views(RD, f"step1{TAG}_imported")
if STEP == "fit": sys.exit(0)

# ---- 3. remove generated shell
bm = bmesh.new(); bm.from_mesh(me)
Cv = mathutils.Vector(C); soil_z = C[2] + SOIL_LINE * R
shell_f = []; flip_f = []
for f in bm.faces:
    fc = f.calc_center_median(); dv = fc - Cv; rr = dv.length / R
    if rr < 1 - SHELL_TOL or rr > 1 + SHELL_TOL: continue
    if fc.z < C[2] - BASE_CUT * R: continue
    inward = f.normal.dot(dv) < 0
    if inward and fc.z < soil_z: flip_f.append(f)
    else: shell_f.append(f)
st(f"shell faces removed={len(shell_f)}, soil-cup faces kept+flipped={len(flip_f)} of {len(bm.faces)} (soil z={soil_z:.3f})")
bmesh.ops.reverse_faces(bm, faces=flip_f)
# The kept soil cup baked almost black (TRELLIS saw dark soil behind milky glass). Give it its own small
# layered-substrate texture (moss / soil / charcoal / pebbles, like a real terrarium seen through glass),
# UV-mapped by angle and height.
SW, SH = 512, 512
rng = np.random.default_rng(7)
yy = np.linspace(1, 0, SH)[:, None] * np.ones((1, SW))         # 1 = top of the cup (moss line), 0 = bottom
wav = 0.025 * np.sin(np.linspace(0, 12 * np.pi, SW))[None, :] + 0.015 * np.sin(np.linspace(0, 31 * np.pi, SW))[None, :]
t = yy + wav
def band(c, n=0.08): return np.array(c)[None, None, :] * (1 + n * rng.standard_normal((SH, SW, 1)))
moss = band((0.20, 0.42, 0.08), 0.25); soil = band((0.20, 0.13, 0.07), 0.30)
coal = band((0.06, 0.06, 0.06), 0.30); peb = band((0.62, 0.58, 0.50), 0.22)
img = np.where((t > 0.82)[..., None], moss, np.where((t > 0.38)[..., None], soil, np.where((t > 0.28)[..., None], coal, peb)))
# pebble speckles
spk = rng.random((SH, SW)) > 0.985
img[spk & (t < 0.28)] *= 0.55; img[spk & (t > 0.38) & (t < 0.82)] = (0.45, 0.38, 0.28)
img = np.clip(img, 0, 1)
sub = bpy.data.images.new("Substrate", SW, SH, alpha=False)
sub.pixels[:] = np.concatenate([img[::-1], np.ones((SH, SW, 1))], axis=2).ravel().tolist()
sub.pack()
soil = bpy.data.materials.new("SoilCup"); soil.use_nodes = True
sp = soil.node_tree.nodes["Principled BSDF"]; tx = soil.node_tree.nodes.new("ShaderNodeTexImage"); tx.image = sub
soil.node_tree.links.new(tx.outputs["Color"], sp.inputs["Base Color"])
sp.inputs["Roughness"].default_value = 0.9; sp.inputs["Metallic"].default_value = 0.0
me.materials.append(soil); si = len(me.materials) - 1
uvl = bm.loops.layers.uv.active
zs = [l.vert.co.z for f in flip_f for l in f.loops]; z0 = min(zs); z1 = soil_z
for f in flip_f:
    f.material_index = si
    us = [(math.atan2(l.vert.co.y - C[1], l.vert.co.x - C[0]) / (2 * math.pi)) % 1.0 for l in f.loops]
    if max(us) - min(us) > 0.5: us = [u + 1 if u < 0.5 else u for u in us]
    for l, u in zip(f.loops, us):
        l[uvl].uv = (u * 3.0, min(1.0, max(0.0, (l.vert.co.z - z0) / (z1 - z0))))
bmesh.ops.delete(bm, geom=shell_f, context="FACES")
bm.to_mesh(me); bm.free()
bm = bmesh.new(); bm.from_mesh(me)
isl = islands_of(bm)
junk = [f for i in isl if len(i) < JUNK for f in i]
bmesh.ops.delete(bm, geom=junk, context="FACES"); bm.to_mesh(me); bm.free()
for m in me.materials: m.use_backface_culling = False
views.stats("shell_removed")
views.render_views(RD, f"step2{TAG}_shell_removed")
if STEP == "shell": sys.exit(0)

# ---- 4. decimate interior so interior + glass fits the budget
SEG, RING = 64, 32; sph_tris = SEG * (RING - 2) * 2 + SEG * 2
me.calc_loop_triangles(); cur = len(me.loop_triangles); target = BUDGET - sph_tris
if cur > target:
    md = obj.modifiers.new("dec", "DECIMATE"); md.ratio = target / cur; md.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=md.name)
views.stats("decimated")
views.render_views(RD, f"step3{TAG}_decimated")
if STEP == "decimate": sys.exit(0)

# ---- 5. clean glass globe
bpy.ops.mesh.primitive_uv_sphere_add(segments=SEG, ring_count=RING, radius=R * GLASS_SCALE, location=tuple(C))
g = bpy.context.active_object; g.name = "GlassGlobe"; bpy.ops.object.shade_smooth()
gm = bpy.data.materials.new("Glass"); gm.use_nodes = True
p = gm.node_tree.nodes["Principled BSDF"]
p.inputs["Base Color"].default_value = (0.95, 0.98, 1.0, 1)
p.inputs["Roughness"].default_value = 0.02; p.inputs["IOR"].default_value = 1.45
p.inputs["Transmission Weight" if "Transmission Weight" in p.inputs else "Transmission"].default_value = 1.0
p.inputs["Alpha"].default_value = 0.25
gm.blend_method = "BLEND"; gm.shadow_method = "NONE"; gm.use_backface_culling = False
g.data.materials.append(gm)

# ---- 6. textures <= 2K
for im in bpy.data.images:
    if im.size[0] > 2048 or im.size[1] > 2048:
        im.scale(min(2048, im.size[0]), min(2048, im.size[1]))

# ---- 7. metres, base on the floor, centred on the globe axis
objs = [obj, g]
mn2, mx2 = views.scene_bbox(objs)
s = DIAM / (2 * R * GLASS_SCALE)
for o in objs:
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    o.location = (o.location - mathutils.Vector((C[0], C[1], mn2.z))) * s; o.scale = (s, s, s)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
tris = views.stats("final")
views.render_views(RD, f"step4{TAG}_final")
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_apply=True,
                          export_image_format="JPEG")
st(f"exported {OUT} tris={tris} bytes={os.path.getsize(OUT)}")
