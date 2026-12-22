"""The shop behind the live groceries, path traced in Blender (Cycles) from our own models and label sheet.

Everything is written in the coordinates of the live scene (three.js: x right, y up, z towards the viewer; 1 unit = 100
CSS pixels at the size each picture is made for) and hangs on one root that turns it into Blender's axes.
"""
import base64, json, math, os, random, sys, time
import bpy
import numpy as np
from mathutils import Matrix, Vector

# what the site exports goes in, and what is rendered comes out here (not in git)
WORK = os.environ.get("SHOP_WORK") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work")
BLEND = os.path.join(WORK, "blend")
D = json.load(open(os.path.join(BLEND, "models.json")))
IDS = [p["id"] for p in D["products"]]
SKINS = D["skins"]


def arr(s, t):
    return np.frombuffer(base64.b64decode(s), dtype=t)


def lin(h):
    """#rrggbb to linear rgba."""
    h = h.lstrip("#")
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v) + (1.0,)


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


class Shop:
    def __init__(self, width, height, samples=128, exposure=0.0):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = self.scene = bpy.context.scene
        s.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "OPTIX"
        c = s.cycles
        c.device = "GPU"
        c.samples = samples
        c.use_adaptive_sampling = True
        c.adaptive_threshold = 0.012
        c.use_denoising = True
        c.denoiser = "OPTIX"
        c.max_bounces = 7
        c.diffuse_bounces = 4
        c.glossy_bounces = 4
        c.transmission_bounces = 4
        c.sample_clamp_indirect = 6
        c.caustics_reflective = c.caustics_refractive = False
        s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = width, height, 100
        s.view_settings.view_transform = "Khronos PBR Neutral"
        s.view_settings.exposure = exposure
        s.render.image_settings.file_format = "PNG"
        s.render.image_settings.color_mode = "RGB"
        s.render.use_persistent_data = True
        self.root = bpy.data.objects.new("root", None)
        self.root.rotation_euler = (math.pi / 2, 0, 0)
        s.collection.objects.link(self.root)
        w = bpy.data.worlds.new("w")
        s.world = w
        w.use_nodes = True
        self.world = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
        self.labels = bpy.data.images.load(os.path.join(BLEND, "labels.png"))
        self.relief = bpy.data.images.load(os.path.join(BLEND, "relief.png"))
        self.relief.colorspace_settings.name = "Non-Color"
        self.mats = {}
        self.meshes = {}
        self.group = self.root
        self.far = []  # what belongs to the shop behind, and is photographed apart, out of focus
        self.marking = False
        random.seed(7)

    # ------------------------------------------------------------ materials
    def mat(self, name, color="#ffffff", rough=0.5, metal=0.0, coat=0.0, coat_rough=0.1, emit=0.0, image=None, noise=0.0, noise_scale=6.0, bump=0.0, bump_scale=20.0, stretch=(1, 1, 1),
            sss=0.0, relief=0.0, spec=0.5):
        if name in self.mats:
            return self.mats[name]
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        N, L = nt.nodes, nt.links
        b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
        base = lin(color) if isinstance(color, str) else color
        b.inputs["Base Color"].default_value = base
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = coat_rough
        b.inputs["Specular IOR Level"].default_value = spec
        if sss:
            b.inputs["Subsurface Weight"].default_value = sss
            b.inputs["Subsurface Radius"].default_value = (0.5, 0.3, 0.15)
            b.inputs["Subsurface Scale"].default_value = 0.12
        if emit:
            b.inputs["Emission Color"].default_value = base
            b.inputs["Emission Strength"].default_value = emit
        out = None
        coord = N.new("ShaderNodeTexCoord")
        mapping = N.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = stretch
        L.new(coord.outputs["Object"], mapping.inputs["Vector"])
        if image:
            t = N.new("ShaderNodeTexImage")
            t.image = image
            t.interpolation = "Cubic"
            out = t.outputs["Color"]
        if noise:
            n = N.new("ShaderNodeTexNoise")
            n.inputs["Scale"].default_value = noise_scale
            n.inputs["Detail"].default_value = 6
            n.inputs["Roughness"].default_value = 0.6
            L.new(mapping.outputs["Vector"], n.inputs["Vector"])
            ramp = N.new("ShaderNodeMapRange")
            ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
            ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 1 - noise, 1 + noise * 0.5
            L.new(n.outputs["Fac"], ramp.inputs["Value"])
            mul = N.new("ShaderNodeMix")
            mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
            mul.inputs["Factor"].default_value = 1
            mul.inputs["A"].default_value = base
            a = next(i for i in mul.inputs if i.name == "A" and i.type == "RGBA")
            bb = next(i for i in mul.inputs if i.name == "B" and i.type == "RGBA")
            if out:
                L.new(out, a)
            else:
                a.default_value = base
            L.new(ramp.outputs["Result"], bb)
            out = next(o for o in mul.outputs if o.type == "RGBA")
        if out:
            L.new(out, b.inputs["Base Color"])
        normal = None
        if relief:
            t = N.new("ShaderNodeTexImage")
            t.image = self.relief
            bp = N.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = 0.9
            bp.inputs["Distance"].default_value = relief
            L.new(t.outputs["Color"], bp.inputs["Height"])
            normal = bp.outputs["Normal"]
        if bump:
            n = N.new("ShaderNodeTexNoise")
            n.inputs["Scale"].default_value = bump_scale
            n.inputs["Detail"].default_value = 5
            L.new(mapping.outputs["Vector"], n.inputs["Vector"])
            bp = N.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = 1.0
            bp.inputs["Distance"].default_value = bump
            L.new(n.outputs["Fac"], bp.inputs["Height"])
            if normal:
                L.new(normal, bp.inputs["Normal"])
            normal = bp.outputs["Normal"]
        if normal:
            L.new(normal, b.inputs["Normal"])
        self.mats[name] = m
        return m

    def skin(self, k):
        name = SKINS[k]
        i = self.labels
        make = {
            "plastic": dict(rough=0.35, coat=0.6, coat_rough=0.2), "card": dict(rough=0.46, coat=0.25, coat_rough=0.3, bump=0.004, bump_scale=9),
            "metal": dict(rough=0.26, metal=1.0), "can": dict(rough=0.28, metal=0.35, coat=1.0, coat_rough=0.05), "bottle": dict(rough=0.12, coat=1.0, coat_rough=0.03, sss=0.2),
            "crust": dict(rough=0.8, noise=0.4, noise_scale=3.2, bump=0.06, bump_scale=7), "shell": dict(rough=0.5, noise=0.08, bump=0.004, bump_scale=60, sss=0.15),
            "tuber": dict(rough=0.75, noise=0.35, noise_scale=7, bump=0.02, bump_scale=14), "cheese": dict(rough=0.42, sss=0.3, noise=0.06, relief=0.08, coat=0.15),
            "pulp": dict(rough=0.95, noise=0.18, noise_scale=20, bump=0.02, bump_scale=30), "kraft": dict(rough=0.85, noise=0.15, noise_scale=5, bump=0.05, bump_scale=4),
            "film": dict(rough=0.3, coat=1.0, coat_rough=0.08, bump=0.03, bump_scale=5, relief=0.05), "foil": dict(rough=0.3, metal=1.0, bump=0.02, bump_scale=6),
            "wood": dict(rough=0.5), "oak": dict(rough=0.5), "brass": dict(rough=0.2, metal=1.0),
        }[name]
        return self.mat("skin-" + name, image=i, **make)

    def oak(self, name="oak", pale="#b98a57", dark="#6f4522", rough=0.46, scale=1.0, axis=0):
        """Boards cut along the grain: growth rings stretched along the board, pores, an oiled face."""
        if name in self.mats:
            return self.mats[name]
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        N, L = m.node_tree.nodes, m.node_tree.links
        b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
        coord = N.new("ShaderNodeTexCoord")
        rnd = N.new("ShaderNodeObjectInfo")
        shift = N.new("ShaderNodeVectorMath")
        shift.operation = "ADD"
        scl = N.new("ShaderNodeVectorMath")
        scl.operation = "SCALE"
        scl.inputs["Scale"].default_value = 37
        comb = N.new("ShaderNodeCombineXYZ")
        L.new(rnd.outputs["Random"], comb.inputs[0]); L.new(rnd.outputs["Random"], comb.inputs[1])
        L.new(comb.outputs[0], scl.inputs[0])
        L.new(coord.outputs["Object"], shift.inputs[0]); L.new(scl.outputs[0], shift.inputs[1])

        def grain(sx, s, detail, rough_):
            mp = N.new("ShaderNodeMapping")
            sc = [s, s, s]
            sc[axis] = sx
            mp.inputs["Scale"].default_value = sc
            L.new(shift.outputs[0], mp.inputs["Vector"])
            n = N.new("ShaderNodeTexNoise")
            n.inputs["Scale"].default_value = 1
            n.inputs["Detail"].default_value = detail
            n.inputs["Roughness"].default_value = rough_
            n.inputs["Distortion"].default_value = 0.4
            L.new(mp.outputs[0], n.inputs["Vector"])
            return n.outputs["Fac"]

        broad, fine, pore = grain(0.07 * scale, 1.5 * scale, 3, 0.55), grain(0.12 * scale, 9 * scale, 4, 0.6), grain(0.35 * scale, 42 * scale, 2, 0.5)
        # rings: a sine of the broad field gives cathedral figures
        mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 58
        sin = N.new("ShaderNodeMath"); sin.operation = "SINE"
        L.new(broad, mul.inputs[0]); L.new(mul.outputs[0], sin.inputs[0])
        f1 = N.new("ShaderNodeMapRange"); f1.inputs["From Min"].default_value, f1.inputs["From Max"].default_value = -1, 1
        f1.inputs["To Min"].default_value, f1.inputs["To Max"].default_value = 0.0, 0.42
        L.new(sin.outputs[0], f1.inputs["Value"])
        f2 = N.new("ShaderNodeMapRange"); f2.inputs["From Min"].default_value, f2.inputs["From Max"].default_value = 0.35, 0.7
        f2.inputs["To Min"].default_value, f2.inputs["To Max"].default_value = 0.0, 0.42
        L.new(fine, f2.inputs["Value"])
        f3 = N.new("ShaderNodeMapRange"); f3.inputs["From Min"].default_value, f3.inputs["From Max"].default_value = 0.6, 0.72
        f3.inputs["To Min"].default_value, f3.inputs["To Max"].default_value = 0.0, 0.3
        L.new(pore, f3.inputs["Value"])
        add = N.new("ShaderNodeMath"); L.new(f1.outputs[0], add.inputs[0]); L.new(f2.outputs[0], add.inputs[1])
        add2 = N.new("ShaderNodeMath"); L.new(add.outputs[0], add2.inputs[0]); L.new(f3.outputs[0], add2.inputs[1])
        ramp = N.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = lin(pale), lin(dark)
        ramp.color_ramp.elements[1].position = 1.0
        L.new(add2.outputs[0], ramp.inputs["Fac"])
        L.new(ramp.outputs["Color"], b.inputs["Base Color"])
        r = N.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = rough - 0.06, rough + 0.22
        L.new(add2.outputs[0], r.inputs["Value"]); L.new(r.outputs[0], b.inputs["Roughness"])
        b.inputs["Coat Weight"].default_value = 0.18
        b.inputs["Coat Roughness"].default_value = 0.35
        bp = N.new("ShaderNodeBump"); bp.invert = True
        bp.inputs["Distance"].default_value = 0.012
        L.new(add2.outputs[0], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
        self.mats[name] = m
        return m

    # ------------------------------------------------------------ things
    def link(self, o, at=(0, 0, 0), turn=(0, 0, 0), scale=1.0, parent=None):
        self.scene.collection.objects.link(o)
        o.parent = parent or self.group
        o.location = at
        o.rotation_mode = "XYZ"
        o.rotation_euler = turn
        o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
        if self.marking and o.type != "LIGHT":
            self.far.append(o)
        if o.type == "LIGHT":
            o.visible_camera = False
        return o

    def product(self, name, at, scale=1.0, turn=(0, 0, 0)):
        if name not in self.meshes:
            p = D["products"][IDS.index(name)]
            pos, uv, made = arr(p["position"], "<f4").reshape(-1, 3), arr(p["uv"], "<f4").reshape(-1, 2), arr(p["made"], "<f4").reshape(-1, 2)
            tri = arr(p["index"], "<u4").reshape(-1, 3)
            me = bpy.data.meshes.new(name)
            me.vertices.add(len(pos)); me.vertices.foreach_set("co", pos.ravel())
            me.loops.add(tri.size); me.loops.foreach_set("vertex_index", tri.ravel())
            me.polygons.add(len(tri)); me.polygons.foreach_set("loop_start", np.arange(0, tri.size, 3)); me.polygons.foreach_set("loop_total", np.full(len(tri), 3))
            layer = me.uv_layers.new(name="uv")
            layer.data.foreach_set("uv", uv[tri.ravel()].ravel())
            skin = np.rint(made[tri[:, 0], 0]).astype(int)
            used = sorted(set(skin.tolist()))
            for k in used:
                me.materials.append(self.skin(k))
            me.polygons.foreach_set("material_index", np.array([used.index(k) for k in skin]))
            me.polygons.foreach_set("use_smooth", np.ones(len(tri), dtype=bool))
            me.update(calc_edges=True)
            me.validate()
            nor = arr(p["normal"], "<f4").reshape(-1, 3)
            me.normals_split_custom_set_from_vertices(nor.tolist())
            self.meshes[name] = me
        o = bpy.data.objects.new(name, self.meshes[name])
        return self.link(o, at, turn, scale)

    def box(self, size, at, mat, bevel=0.02, turn=(0, 0, 0)):
        w, h, d = (x / 2 for x in size)
        v = [(sx * w, sy * h, sz * d) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        me = bpy.data.meshes.new("box")
        me.from_pydata(v, [], f)
        me.materials.append(mat)
        o = bpy.data.objects.new("box", me)
        if bevel:
            b = o.modifiers.new("b", "BEVEL")
            b.width, b.segments = bevel, 3
            for p in me.polygons:
                p.use_smooth = True
            o.modifiers.new("n", "WEIGHTED_NORMAL")
        return self.link(o, at, turn)

    def quad(self, w, h, at, turn, mat):
        me = bpy.data.meshes.new("quad")
        me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)])
        me.uv_layers.new(name="uv").data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
        me.materials.append(mat)
        return self.link(bpy.data.objects.new("quad", me), at, turn)

    def lamp(self, w, h, at, to, power, color=(1, 0.96, 0.9), spread=math.pi, parent=None):
        l = bpy.data.lights.new("lamp", "AREA")
        l.shape = "RECTANGLE"
        l.size, l.size_y, l.energy, l.color, l.spread = w, h, power, color, spread
        o = bpy.data.objects.new("lamp", l)
        self.link(o, at, parent=parent)
        d = Vector(at) - Vector(to)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = d.to_track_quat("Z", "Y")
        return o

    def spot(self, at, to, power, angle=0.6, blend=0.6, size=0.4, color=(1, 0.94, 0.84)):
        l = bpy.data.lights.new("spot", "SPOT")
        l.energy, l.spot_size, l.spot_blend, l.shadow_soft_size, l.color = power, angle, blend, size, color
        o = bpy.data.objects.new("spot", l)
        self.link(o, at)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = (Vector(at) - Vector(to)).to_track_quat("Z", "Y")
        return o

    def eye(self, distance, x0, x1, y0, y1, focus=None, fstop=None, far=400):
        """A camera `distance` in front of z = 0, straight ahead of (0, 0), whose picture shows x0..x1, y0..y1 of that plane."""
        c = bpy.data.cameras.new("eye")
        w, h = x1 - x0, y1 - y0
        c.sensor_fit = "HORIZONTAL"
        c.sensor_width = 36
        c.lens = 36 * distance / w
        c.shift_x = (x0 + x1) / 2 / w
        c.shift_y = (y0 + y1) / 2 / w
        c.clip_end = far
        o = bpy.data.objects.new("eye", c)
        self.link(o, (0, 0, distance), parent=self.root)
        if fstop:
            c.dof.use_dof = True
            c.dof.focus_distance = distance if focus is None else focus
            c.dof.aperture_fstop = fstop
            c.dof.aperture_blades = 0
        self.scene.camera = o
        assert abs(self.scene.render.resolution_x / self.scene.render.resolution_y - w / h) < 0.01, (w / h)
        return o

    def sky(self, color, strength):
        self.world.inputs[0].default_value = lin(color)
        self.world.inputs[1].default_value = strength

    def render(self, path):
        self.scene.render.filepath = path
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"{os.path.basename(path)} {time.time() - t:.0f} s", flush=True)

    # ------------------------------------------------------------ a stocked aisle
    def gondola(self, x, z0, z1, facing, floor, tiers=6, high=26.0, deep=4.6, scale=1.55, back="#e9ece8"):
        """A run of shelves along z, its face towards `facing` (+1: right, -1: left), packed with our own products."""
        metal = self.mat("enamel", "#eef0ee", rough=0.35, coat=0.3)
        rail = self.mat("rail", "#f7f7f2", rough=0.3, coat=0.4)
        board = self.oak("oak-aisle", axis=2)
        length = abs(z1 - z0)
        mid = (z0 + z1) / 2
        u = high / 27  # everything on the shelf is measured by how high it is
        deep, scale = deep * u, scale * u * 5 / tiers * 1.16
        inner = x - facing * deep
        self.box((0.2 * u, high, length), (inner, floor + high / 2, mid), self.mat("back" + back, back, rough=0.6), 0)
        self.box((deep, 1.6 * u, length), (x - facing * deep / 2, floor + 0.8 * u, mid), metal, 0.03 * u)
        gap = (high - 1.6 * u) / tiers
        for t in range(tiers):
            y = floor + 1.6 * u + t * gap
            self.box((deep, 0.22 * u, length), (x - facing * deep / 2, y, mid), board, 0.04 * u)
            self.box((0.1 * u, 0.42 * u, length), (x + facing * 0.03 * u, y - 0.04 * u, mid), rail, 0.02 * u)
            z = min(z0, z1) + 0.6 * u
            name = random.choice(IDS)
            left = random.randint(3, 6)
            while z < max(z0, z1) - 1.0 * u:
                if left == 0:
                    name = random.choice(IDS)
                    left = random.randint(3, 7)
                left -= 1
                w, h, d = SIZE[name]
                s = scale * {"eggs": 0.9, "wrap": 1.0, "bread": 1.05, "cheese": 1.1, "potatoes": 1.1, "cream": 1.1}.get(name, 1.0)
                s = min(s, (gap - 0.55 * u) / h)
                # flat things stand in stacks
                high_ = max(1, int((gap - 0.6 * u) / (h * s))) if name in ("cheese", "cream", "wrap", "bread", "ice-cream") else 1
                z += w * s / 2
                for row in range(2):
                    for up in range(high_ if row == 0 else 1):
                        self.product(name, (x - facing * (d * s / 2 + 0.2 * u + row * d * s * 1.04), y + 0.11 * u + h * s * (0.5 + up), z + random.uniform(-0.03, 0.03) * u), s, (0, facing * math.pi / 2 + random.uniform(-0.07, 0.07), 0))
                z += w * s / 2 + 0.08 * u


SIZE = {"milk": (1.15, 2.3, 1.15), "cheese": (2.05, 1.02, 1.73), "bread": (2.05, 1.32, 1.31), "eggs": (2.12, 1.92, 1.55), "cream": (1.86, 1.23, 2.0), "juice": (1.36, 2.41, 1.36),
        "potatoes": (1.66, 1.88, 1.16), "ice-cream": (1.68, 1.48, 1.69), "soda": (1.28, 2.09, 1.28), "peas": (1.59, 2.0, 0.84), "wrap": (2.36, 0.6, 0.62), "cereal": (1.45, 2.06, 0.58)}
