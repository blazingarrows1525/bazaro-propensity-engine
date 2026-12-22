"""Renders the sets: python sets.py <scale> <samples> [name ...]. For each scene an empty set and the same with its groceries."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shop import *

Q, SPP, WANT = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
L = json.load(open(os.path.join(BLEND, "layout.json")))
OUT = os.path.join(WORK, "sets")
os.makedirs(OUT, exist_ok=True)
C = {"leaf": "#00694a", "sky": "#9ccdff", "mint": "#86e0b3", "salmon": "#ffa68c", "lilac": "#c0afff", "rose": "#f5b5ea",
     "blue": "#1a5fd0", "gold": "#f3a81c", "tomato": "#d93325", "white": "#ffffff", "ink": "#161d4f", "green": "#2fae66", "plum": "#7d2273"}


class Set(Shop):
    def __init__(self, name, w, h, x0, x1, exposure=0.0, spp=SPP):
        self.lay = L[name]
        self.h = H = self.lay["slot"]["h"]
        super().__init__(round(w * Q), round(h * Q), spp, exposure)
        self.name = name
        self.x0, self.x1 = x0 * H, x1 * H
        rx, ry = self.lay["tilt"]
        self.stage = bpy.data.objects.new("stage", None)
        self.scene.collection.objects.link(self.stage)
        self.stage.parent = self.root
        self.stage.matrix_local = Matrix.Rotation(rx, 4, "X") @ Matrix.Rotation(ry, 4, "Y")
        self.D = self.lay["eye"] * H
        self.done = False

    def look(self, far=1.0, near=0.07, focus=0.3):
        """`far` and `near`: how wide the lens opens for the shop behind and for the set itself, in units."""
        self.cam = self.eye(self.D, self.x0, self.x1, -self.h / 2, self.h / 2, focus=self.D - focus, fstop=1.0)
        self.open = (far, near)

    def shoot(self, suffix=""):
        r = self.scene.render
        r.film_transparent = True
        r.image_settings.color_mode = "RGBA"
        lens = self.cam.data.lens / 1000
        near = [o for o in self.scene.objects if o.type in ("MESH", "CURVE") and o not in self.far_set]
        if self.far and not suffix == "" and not self.done:
            for o in near: o.visible_camera = False
            for o in self.far: o.visible_camera = True
            self.cam.data.dof.aperture_fstop = lens / self.open[0]
            self.render(os.path.join(OUT, f"{self.name}-far.png"))
            self.done = True
        for o in near: o.visible_camera = True
        for o in self.far: o.visible_camera = False
        self.cam.data.dof.aperture_fstop = lens / self.open[1]
        self.render(os.path.join(OUT, f"{self.name}{suffix}-near.png"))

    @property
    def far_set(self):
        if len(getattr(self, "_far", ())) != len(self.far) or not self.far:
            self._far = set(self.far)
        return self._far

    def crew(self, only=None, ghosts=False):
        self.group = self.stage
        for i, p in enumerate(self.lay["homes"]):
            if p["scale"] > 0.01 and (only is None or i in only):
                o = self.product(IDS[i], (p["x"], p["y"], p["z"]), p["scale"], (0, p["ry"], 0))
                if ghosts:  # one plain colour and no shadow; the hatching is cut out afterwards
                    plum = self.mat("plum", "#98298a", rough=0.5)
                    for slot in o.material_slots:
                        slot.link = "OBJECT"
                        slot.material = plum
                    o.visible_shadow = False

    def tag(self, i, x, top, z, w):
        """A small paper tag that hangs from a board's front edge."""
        u0, v0, u1, v1 = D["tags"][i]
        m = self.mat("tag", image=self.labels, rough=0.6)
        h = w * 0.75
        me = bpy.data.meshes.new("tag")
        me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)])
        me.uv_layers.new(name="uv").data.foreach_set("uv", [u0, v0, u1, v0, u1, v1, u0, v1])
        me.materials.append(m)
        o = self.link(bpy.data.objects.new("tag", me), (x, top - h / 2, z), (-0.05, 0, 0))
        so = o.modifiers.new("s", "SOLIDIFY")
        so.thickness = 0.012
        so.offset = -1
        return o

    def boards(self, oak, tags=True, posts=(), start=None):
        """The shelf: oak boards with a real front edge, a slim steel frame, paper tags under the groceries."""
        self.group = self.stage
        steel = self.mat("steel", "#f1f2ee", rough=0.34, coat=0.4)
        H = self.h
        for b in self.lay["boxes"]:
            if b["h"] > 0.3 * H or b["w"] < 2 * H:
                continue
            thick = max(b["h"], 0.026 * H)
            top = b["y"] + b["h"] / 2
            front = b["z"] + b["d"] / 2
            back = b["z"] - b["d"] / 2
            x0 = b["x"] - b["w"] / 2 if start is None else start
            wide, mid = b["x"] + b["w"] / 2 - x0, (b["x"] + b["w"] / 2 + x0) / 2
            self.box((wide, thick, b["d"]), (mid, top - thick / 2, b["z"]), oak, 0.022)
            self.box((wide, thick * 0.5, 0.05), (mid, top - thick * 1.25, back + 0.2), steel, 0.01)
            for x in posts:
                self.box((0.07, thick * 0.55, b["d"] - 0.1), (x, top - thick * 1.27, b["z"]), steel, 0.01)
            if tags:
                for i, p in enumerate(self.lay["homes"]):
                    foot = p["y"] - SIZE[IDS[i]][1] * p["scale"] / 2
                    if p["scale"] > 0.01 and abs(foot - top) < 0.1 and p["z"] > -0.5 * p["scale"] - 0.01:
                        self.tag(i, p["x"], top - 0.012 * H, front + 0.015, 0.064 * H)
        for x in posts:
            for z in (0.13 * H, -0.155 * H):
                self.box((0.024 * H, 8 * H, 0.024 * H), (x, 0, z), steel, 0.03)
        self.group = self.root

    def aisle(self, floor, ceil, left, right, z0=-10, z1=-92, end="#0b7a58", tiers=6, high=27.0, strips=(1.0, -16, 18), glow=5.5, group=None, tone="#a9a69b", lamps=1.0):
        """The shop behind: two runs of stocked shelves, a painted end wall, warm strip lights, a polished floor."""
        self.group = group or self.root
        self.marking = True
        f = self.mat("floor", tone, rough=0.2, noise=0.1, noise_scale=0.35, coat=0.5, coat_rough=0.08)
        self.quad(260, 240, (0, floor, -100), (-math.pi / 2, 0, 0), f)
        self.quad(260, 240, (0, ceil, -100), (math.pi / 2, 0, 0), self.mat("ceiling", "#8f9a93", rough=0.95))
        self.quad(260, 70, (0, 2, z1 - 6), (0, 0, 0), self.mat("end", end, rough=0.6))
        if left is not None:
            self.gondola(left, z0, z1, 1, floor, tiers=tiers, high=high)
        if right is not None:
            self.gondola(right, z0 + 4, z1, -1, floor, tiers=tiers, high=high)
        strip = self.mat("strip", "#ffe9c4", emit=glow)
        f = (ceil - floor) / 38
        z = z0
        while z > z1:
            for x in strips:
                self.box((0.8 * f, 0.25 * f, 7.4 * f), (x, ceil - 1.4 * f, z), strip, 0.1 * f)
                self.lamp(1.4 * f, 7 * f, (x, ceil - 1.8 * f, z), (x, floor, z), 1350 * f * f * lamps, (1, 0.9, 0.76))
            z -= 11 * f
        self.marking = False


# ---------------------------------------------------------------- the scenes
def haul():
    H = 8.36
    s = Set("haul", 2400, 1026, -1.5, 0.84)
    s.aisle(-17, 21, -11.5, 13.0)
    paint = s.mat("paint", C["leaf"], rough=0.6, bump=0.012, bump_scale=2.2, noise=0.04, noise_scale=0.5)
    s.box((60, 60, 1.4), (-34.75, 0, -3.4), paint, 0.08)
    s.boards(s.oak("oak", pale="#c79b68", dark="#7a4d28", axis=0), posts=(-3.86, 9.2), start=-3.95)
    s.sky("#dfe9e6", 0.22)
    s.lamp(8, 6, (-9, 13, 15), (1, 0, 0), 4700, (1, 0.94, 0.85))
    s.lamp(5, 9, (13, 4, 10), (2, 0, 0), 700, (0.84, 0.92, 1))
    s.spot((-9, 16, 9), (-9.5, 2, -3), 3000, 0.8, 1.0, 1.4)
    s.look(0.62, 0.16)
    s.shoot("-set")
    s.crew()
    s.shoot()


def haul_phone(name="haul-phone", w=1680, h=800, half=1.05, key="haul-phone"):
    s = Set(key, w, h, -half, half)
    s.name = name
    H = s.h
    s.aisle(-7.6, 9.4, -7.2, 7.6, z0=-6, z1=-46, tiers=6, high=12.4, strips=(0.4, -8, 8.6))
    s.boards(s.oak("oak", pale="#c79b68", dark="#7a4d28", axis=0, scale=1.8), posts=())
    s.sky("#dfe9e6", 0.24)
    s.lamp(4.4, 3.4, (-4.6, 6.4, 7.4), (0.4, -0.3, 0), 1150, (1, 0.94, 0.85))
    s.lamp(3, 5, (7, 2, 6), (1, 0, 0), 190, (0.84, 0.92, 1))
    s.look(0.42, 0.06)
    s.shoot("-set")
    s.crew()
    s.shoot()


def corner(name, w, h, wall, oak=("#c79b68", "#7a4d28"), power=1.0, build=None, ledge=0.04, end=None, spp=SPP):
    """A counter with a painted back panel; over it, out of focus, the shop."""
    a = L[name]["slot"]
    half = a["w"] / a["h"] / 2
    s = Set(name, w, h, -half, half, spp=spp)
    H = s.h
    k = H / 6.65
    s.aisle(-10 * k, 15 * k, -12 * k, 13 * k, z0=-9 * k, z1=-62 * k, tiers=6, high=17 * k, strips=(0, -12 * k, 12 * k, 26 * k, -26 * k), group=s.stage, end=end or wall, tone="#c9c6bd")
    for x in (-27 * k, 30 * k):
        s.marking = True; s.gondola(x, -9 * k, -62 * k, 1 if x < 0 else -1, -10 * k, tiers=6, high=17 * k); s.marking = False
    s.group = s.stage
    c, wa = s.lay["boxes"][:2]
    top = c["y"] + c["h"] / 2
    s.box((c["w"], c["h"], c["d"]), (0, c["y"], c["z"]), s.oak("oak", pale=oak[0], dark=oak[1], axis=0, scale=1.25 / k), 0.05 * k)
    face = wa["z"] + wa["d"] / 2
    high = ledge * H - top + 0.4
    white = s.mat("skirt", "#fbfaf4", rough=0.4, coat=0.3)
    s.box((wa["w"], high, 0.05 * H), (0, top - 0.4 + high / 2, face - 0.025 * H), s.mat("wall", wall, rough=0.5, coat=0.12, bump=0.006 * k, bump_scale=3.4 / k), 0.008 * H)
    s.box((wa["w"], 0.022 * H, 0.085 * H), (0, ledge * H + 0.011 * H, face - 0.025 * H), white, 0.008 * H)
    s.box((wa["w"], 0.03 * H, 0.018 * H), (0, top + 0.015 * H, face + 0.009 * H), white, 0.008 * H)
    s.group = s.root
    s.sky("#eef3fb", 0.42)
    s.lamp(3.6 * k, 3.0 * k, (-7.5 * k, 9.5 * k, 11 * k), (0.4 * k, -1 * k, 0), 2550 * k * k * power, (1, 0.945, 0.86))
    s.lamp(4 * k, 6 * k, (11 * k, 3 * k, 8 * k), (0, 0, 0), 420 * k * k * power, (0.85, 0.93, 1))
    s.look(0.85 * k, 0.1 * k)
    s.shoot("-set")
    if build:
        s.group = s.stage
        build(s)
    s.crew()
    s.shoot()
    return s


def tube(s, points, r, mat, scale=(1, 1, 1), at=(0, 0, 0)):
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = r, 6, 16
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (q[0] * scale[0], q[1] * scale[1], q[2] * scale[2], 1)
    sp.use_endpoint_u = True
    sp.order_u = 3
    cu.materials.append(mat)
    return s.link(bpy.data.objects.new("tube", cu), at)


def blocks(color):
    def build(s):
        m = s.mat("paintwood", color, rough=0.42, coat=0.35, coat_rough=0.25, bump=0.003, bump_scale=30)
        for b in s.lay["bars"]:
            s.box((b["width"], b["height"], b["width"]), (b["x"], b["foot"] + b["height"] / 2, b["z"]), m, 0.05 * b["width"])
    return build


def gate(s):
    blocks(C["white"])(s)
    bars = s.lay["bars"]
    gold = s.mat("goldwood", C["gold"], rough=0.42, coat=0.35, coat_rough=0.25)
    b = bars[0]
    # the first tenth is in front of the gate: the first block is gold
    s.box((b["width"] * 1.004, b["height"] * 1.002, b["width"] * 1.004), (b["x"], b["foot"] + b["height"] / 2, b["z"]), gold, 0.05 * b["width"])
    pitch = bars[1]["x"] - bars[0]["x"]
    tall, deep = s.h * 0.66, min(s.h * 0.33, pitch * 2.6)
    brass = s.mat("brass", "#e6b04a", rough=0.18, metal=1.0)
    pts = [(0, 0, .5), (0, .5, .5), (0, .94, .47), (0, 1, .36), (0, 1, 0), (0, 1, -.36), (0, .94, -.47), (0, .5, -.5), (0, 0, -.5)]
    x = bars[0]["x"] + 0.5 * pitch
    tube(s, pts, tall * 0.02, brass, (1, tall, deep), (x, b["foot"], 0))


def carton(s):
    lay = s.lay["layers"]
    cols = [C["blue"], C["leaf"], C["gold"], C["tomato"], "#f6f6f2"]
    for i, l in enumerate(lay):
        w = l["width"]
        m = s.mat("card%d" % i, cols[i], rough=0.44, coat=0.3, coat_rough=0.25, bump=0.002, bump_scale=12)
        if i < 4:
            s.box((w, w * 0.32, w), (0, l["y"], 0), m, 0.035 * w, (0, 0.62, 0))
        else:
            h, y0 = 0.31, -0.16
            me = bpy.data.meshes.new("roof")
            v = [(-.5, -h, -.5), (.5, -h, -.5), (.5, -h, .5), (-.5, -h, .5), (-.5, y0, -.5), (.5, y0, -.5), (.5, y0, .5), (-.5, y0, .5), (-.5, .2, -.05), (.5, .2, -.05), (.5, .2, .05), (-.5, .2, .05), (-.5, h, -.035), (.5, h, -.035), (.5, h, .035), (-.5, h, .035)]
            f = [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (4, 8, 9, 5), (5, 9, 10, 6), (6, 10, 11, 7), (7, 11, 8, 4), (8, 12, 13, 9), (9, 13, 14, 10), (10, 14, 15, 11), (11, 15, 12, 8), (12, 15, 14, 13)]
            me.from_pydata([(a * w, b * w, c * w) for a, b, c in v], [], f)
            me.materials.append(m)
            o = s.link(bpy.data.objects.new("roof", me), (0, l["y"] + l["height"] * 0.42, 0), (0, 0.62, 0))
            bv = o.modifiers.new("b", "BEVEL")
            bv.width, bv.segments = 0.02 * w, 3
            bpy.context.view_layer.objects.active = o
            me.update(calc_edges=True)


def stands():
    lay = L["stands"]
    H = lay["slot"]["h"]
    ratio = lay["slot"]["w"] / H
    s = Set("stands", 1100, round(1100 / (0.48 * ratio)), -0.5 * ratio, -0.02 * ratio)
    s.group = s.root
    s.aisle(-8, 9, -13.5, 6.5, z0=-7, z1=-46, tiers=6, high=13, strips=(-3.5, -12, 5), end="#3f8fe8", group=s.stage, tone="#cfd3d6")
    s.group = s.stage
    oak = s.oak("oak", pale="#c79b68", dark="#7a4d28", axis=0, scale=1.8)
    for b in lay["boxes"][:2]:
        s.box((b["w"], b["h"], b["d"]), (b["x"], b["y"], b["z"]), oak, 0.03)
    low = lay["boxes"][0]
    s.box((40, 6, 7), (b["x"], low["y"] - low["h"] / 2 - 3, 0.2), s.mat("table", "#4f97ee", rough=0.45, coat=0.25), 0.05)
    s.group = s.root
    s.sky("#e6eefb", 0.3)
    s.lamp(4, 3.2, (-9.5, 7, 8), (-3.4, -0.6, 0), 1050, (1, 0.94, 0.86))
    s.lamp(3, 5, (4, 2, 7), (-3.4, 0, 0), 170, (0.84, 0.92, 1))
    s.look(0.55, 0.06)
    s.shoot("-set")
    s.crew(range(6))
    s.shoot()


def stands_simulated():
    ratio = L["stands"]["slot"]["w"] / L["stands"]["slot"]["h"]
    s = Set("stands", 1100, round(1100 / (0.48 * ratio)), 0.02 * ratio, 0.5 * ratio)
    s.name = "stands-ghosts"
    s.sky("#f3e6f8", 0.6)
    s.lamp(4, 3.2, (-2, 7, 8), (3.4, -0.6, 0), 1000, (1, 0.97, 0.95))
    s.look(0.5, 0.06)
    s.crew(range(6, 12), ghosts=True)
    s.shoot()


def belt():
    lay = L["belt"]
    H, b = lay["slot"]["h"], lay["belt"]
    s = Set("belt", 3360, 480, -3.5, 3.5)
    s.group = s.root
    s.aisle(-9, 9.6, -19, 21, z0=-9, z1=-60, tiers=6, high=13.5, strips=(-9, 0, 9, -22, 22), end="#0b7a58")
    for x in (-36, 38):
        s.marking = True; s.gondola(x, -9, -60, 1 if x < 0 else -1, -9, tiers=6, high=13.5); s.marking = False
    s.group = s.stage
    d = b["depth"]
    steel = s.mat("desk", "#f4f5f1", rough=0.38, coat=0.35)
    s.box((60, 6, d * 1.0), (0, b["top"] - 0.35 * d - 3, 0), steel, 0.05)
    s.box((60, 0.09 * d, d * 1.16), (0, b["top"] - 0.36 * d, 0), s.oak("oak", pale="#c79b68", dark="#7a4d28", axis=0, scale=2.2), 0.02)
    s.group = s.root
    s.sky("#e9f3ee", 0.34)
    s.lamp(6, 3.2, (-6, 7.5, 9), (0, -0.6, 0), 1500, (1, 0.94, 0.86))
    s.lamp(3, 5, (9, 2, 8), (0, 0, 0), 260, (0.84, 0.92, 1))
    s.look(0.5, 0.06)
    s.shoot("-set")
    s.group = s.stage
    ink = s.mat("bed", C["ink"], rough=0.34, coat=0.4)
    n = 90
    s.box((60, 0.34 * d, 1.04 * d), (0, b["top"] - 0.17 * d - 0.012, 0), ink, 0.1 * d)
    for i in range(n):
        x = (i - n / 2) * b["length"] / 16 / 2 * 2
        s.box((b["length"] / 16 * 0.44, 0.012, 0.84 * d), (x, b["top"] - 0.003, 0), s.mat("stripe", "#39438f", rough=0.7), 0)
    s.box((60, 0.01, 0.84 * d), (0, b["top"] - 0.005, 0), s.mat("rubber", "#2b3478", rough=0.7), 0)
    pts = [(0, 0, .62), (0, .55, .62), (0, 1.1, .6), (0, 1.32, .42), (0, 1.36, 0), (0, 1.32, -.42), (0, 1.1, -.6), (0, .55, -.62), (0, 0, -.62)]
    tube(s, pts, 0.115 * d, s.mat("arch", "#e9edf2", rough=0.25, coat=0.6), (d, d, d), (0, b["top"] - 0.02, 0))
    s.box((0.05, 0.012, 0.84 * d), (0, b["top"] + 0.008, 0), s.mat("beam", "#ff2d1a", emit=9), 0)
    s.crew()
    s.shoot()


def finale(name="finale", w=3360, h=480, half=3.5):
    s = Set("finale-phone" if name == "finale-narrow" else name, w, h, -half, half)
    s.name = name
    H = s.h
    k = H / 3.2
    s.aisle(-8 * k, 8.4 * k, -15 * k, 15 * k, z0=-7, z1=-52, tiers=6, high=12 * k, strips=(-8 * k, 0, 8 * k, -20 * k, 20 * k))
    if name == "finale":
        for x in (-31, 31):
            s.marking = True; s.gondola(x, -7, -52, 1 if x < 0 else -1, -8, tiers=6, high=12); s.marking = False
    s.boards(s.oak("oak", pale="#c79b68", dark="#7a4d28", axis=0, scale=2.4 / k), tags=True)
    s.sky("#dfe9e6", 0.24)
    s.lamp(5 * k, 3 * k, (-5.4 * k, 6.4 * k, 8 * k), (0, -0.3, 0), 1050 * k * k, (1, 0.94, 0.85))
    s.lamp(3 * k, 5 * k, (9 * k, 2 * k, 7 * k), (1, 0, 0), 190 * k * k, (0.84, 0.92, 1))
    s.look(0.45 * k, 0.06 * k)
    s.shoot("-set")
    s.crew()
    s.shoot()


def trio(name, empty=False):
    s = Set(name, 640, 400, -0.8, 0.8, spp=SPP)
    H = s.h
    b = s.lay["boxes"][0]
    s.scene.render.film_transparent = True
    s.scene.render.image_settings.color_mode = "RGBA"
    top = b["y"] + b["h"] / 2
    x0 = -0.735 * H
    wide = 1.7 * H
    wall_z = b["z"] - b["d"] / 2 - 0.02
    w = s.quad(30, 30, (0, 0, wall_z), (0, 0, 0), s.mat("catch", "#ffffff"))
    w.is_shadow_catcher = True
    s.box((wide, 0.034 * H, b["d"]), (x0 + wide / 2, top - 0.017 * H, b["z"]), s.oak("oak", pale="#c79b68", dark="#7a4d28", axis=0, scale=2.4), 0.022)
    s.sky("#eef3fb", 0.5)
    s.lamp(2.4, 2, (-3.6, 4.8, 5.6), (0.2, -0.3, 0), 560, (1, 0.95, 0.88))
    s.lamp(2, 3, (5.5, 1, 5), (0, 0, 0), 70, (0.85, 0.93, 1))
    s.eye(s.D, s.x0, s.x1, -H / 2, H / 2)
    if empty:
        s.render(os.path.join(OUT, "trio-set.png"))
    s.crew(ghosts=name in GHOSTS)
    if name in GHOSTS:
        for o in s.scene.objects:
            if o.type == "MESH" and not o.material_slots[0].link == "OBJECT":
                o.visible_camera = False
        name += "-ghosts"
    s.render(os.path.join(OUT, name + ".png"))


GHOSTS = {"trio-cereal-juice-ice-cream"}
trios = [k for k in L if k.startswith("trio-")]
JOBS = {
    "haul": haul, "haul-narrow": lambda: haul_phone("haul-narrow", 2040, 600, 1.7),
    "bars": lambda: corner("bars", 1200, 1000, "#74b8fa", build=blocks(C["blue"])),
    "queue": lambda: corner("queue", 1125, 900, "#b5a3fc", oak=("#e3cda6", "#b08a58"), build=gate),
    "layers": lambda: corner("layers", 960, 1120, "#ffa288", build=carton),
    "stands": stands, "belt": belt, "finale": finale, "finale-narrow": lambda: finale("finale-narrow", 1584, 480, 1.65), "stands-simulated": stands_simulated,
    **{k: (lambda k=k, first=(n == 0): trio(k, first)) for n, k in enumerate(trios)},
}
for name in WANT or JOBS:
    for job in ([k for k in JOBS if k.startswith("trio-")] if name == "trios" else [name]):
        JOBS[job]()
