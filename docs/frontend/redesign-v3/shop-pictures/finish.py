"""Puts each picture's blurred shop and sharp foreground together and writes it to apps/web/public/stage: python finish.py [name ...]"""
import sys, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get("SHOP_WORK") or os.path.join(HERE, "work")
d = os.path.join(WORK, "sets")
def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def flat(im, color, k):
    """Blends towards one exact colour, so the picture ends in the page's own ground."""
    a = np.asarray(im).astype(float); c = np.array([int(color[i:i + 2], 16) for i in (1, 3, 5)], float)
    k = k[..., None]; return Image.fromarray(np.uint8(np.round(a * (1 - k) + c * k)))

import json, math
from PIL import ImageDraw
WEB = os.path.join(HERE, "..", "..", "..", "..", "apps", "web", "public", "stage")
L = json.load(open(os.path.join(WORK, "blend", "layout.json")))
QUALITY = {"haul": 80, "haul-narrow": 78, "belt": 74, "finale": 76, "finale-narrow": 78}
def save(im, name):
    im.save(os.path.join(d, name + ".png"))
    im.save(os.path.join(WEB, name + ".webp"), quality=QUALITY.get(name.replace("-set", ""), 82), method=6)
def hatched(im, period, duty=0.5):
    """Diagonal gaps, as the live scene cuts them (surfaces.ts): what is left is half see-through."""
    a = np.asarray(im.convert("RGBA")).copy(); h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]; s = np.mod((x + y) / period, 1.0)
    edge = np.clip((np.abs(s - 0.5) * 2 - (1 - duty)) * period / 2, 0, 1)
    a[..., 3] = np.uint8(a[..., 3] * edge); return Image.fromarray(a)
def drawing(w, h):
    """The two steps and the table of the simulated side, as a plan: dashed outlines, hatched fronts, nothing solid."""
    lay = L["stands"]; H = lay["slot"]["h"]; R = lay["slot"]["w"] / H; k = 3
    x0, x1, D, rx = 0.02 * R * H, 0.5 * R * H, lay["eye"] * H, lay["tilt"][0]
    W, HH = w * k, h * k
    def at(x, y, z):
        y, z = y * math.cos(rx) - z * math.sin(rx), y * math.sin(rx) + z * math.cos(rx)
        f = D / (D - z); return ((x * f - x0) / (x1 - x0) * W, (0.5 - y * f / H) * HH)
    im = Image.new("RGB", (W, HH), "#fdeefa"); dr = ImageDraw.Draw(im)
    plum = (125, 34, 115)
    def dashed(a, b, wide, on=22, off=13):
        n = math.dist(a, b); t = 0
        while t < n:
            e = min(n, t + on * k); p = [(a[i] + (b[i] - a[i]) * q / n) for q in (t, e) for i in (0, 1)]
            dr.line(p, fill=plum, width=wide); t = e + off * k
    def face(ps, fill, lines):
        layer = Image.new("L", (W, HH), 0); ImageDraw.Draw(layer).polygon(ps, fill=255)
        im.paste(fill, (0, 0), layer)
        if lines:
            hatch = Image.new("L", (W, HH), 0); hd = ImageDraw.Draw(hatch)
            for c in range(-HH, W + HH, 15 * k): hd.line((c, HH, c + HH, 0), fill=70, width=3 * k)
            im.paste(plum, (0, 0), Image.fromarray(np.uint8(np.asarray(layer) / 255.0 * np.asarray(hatch))))
    # the table's edge, then the back step, then the front step
    front, back, table = lay["boxes"][3:6]
    t = table["y"] + table["h"] / 2
    for b in (dict(table, w=60), back, front):
        X0, X1 = b["x"] - b["w"] / 2, b["x"] + b["w"] / 2; T, B = b["y"] + b["h"] / 2, max(t, b["y"] - b["h"] / 2) if b["w"] < 50 else b["y"] - b["h"] / 2
        Z0, Z1 = b["z"] - b["d"] / 2, b["z"] + b["d"] / 2
        top = [at(X0, T, Z0), at(X1, T, Z0), at(X1, T, Z1), at(X0, T, Z1)]; fr = [at(X0, T, Z1), at(X1, T, Z1), at(X1, B, Z1), at(X0, B, Z1)]
        side = [at(X0, T, Z0), at(X0, T, Z1), at(X0, B, Z1), at(X0, B, Z0)]
        big = b["w"] > 50
        face(top, "#f9dcf3" if big else "#fff8fe", False); face(fr, "#f3c9ea" if big else "#fbe3f6", not big)
        if not big: face(side, "#f3cdeb", False)
        for q in ([top, fr] if big else [top, fr, side]):
            for i in range(4): dashed(q[i], q[(i + 1) % 4], (3 if big else 4) * k)
    return im.resize((w, h), Image.LANCZOS)
TRIOS = [k + ("-ghosts" if k == "trio-cereal-juice-ice-cream" else "") for k in L if k.startswith("trio-")]
ALL = ["haul", "haul-narrow", "bars", "queue", "layers", "stands", "stands-simulated", "belt", "finale", "finale-narrow", "trio-set", *TRIOS]
for name in sys.argv[1:] or ALL:
    if name == "stands-simulated":
        near = Image.open(os.path.join(d, "stands-ghosts-near.png")).convert("RGBA")
        plan = drawing(*near.size); save(plan, name + "-set")
        full = plan.convert("RGBA"); full.alpha_composite(hatched(near, 11 * near.width / 1100)); save(full.convert("RGB"), name); continue
    if name.startswith("trio"):
        im = Image.open(os.path.join(d, name + ".png")).convert("RGBA")
        if name.endswith("-ghosts"):
            base = Image.open(os.path.join(d, "trio-set.png")).convert("RGBA"); base.alpha_composite(hatched(im, 8 * im.width / 640)); im = base
        im.save(os.path.join(WEB, name + ".webp"), quality=84, method=6); continue
    for part in ("", "-set"):
        near = Image.open(os.path.join(d, f"{name}{part}-near.png")).convert("RGBA")
        far = os.path.join(d, f"{name}-far.png")
        im = near
        if os.path.exists(far):
            im = Image.open(far).convert("RGBA"); im.alpha_composite(near)
        im = im.convert("RGB")
        w, h = im.size
        y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / h
        if name == "haul":
            wall = 1 - smooth(u, 0.40, 0.42)  # only where the painted wall is
            im = flat(im, "#00694a", np.clip(np.maximum.reduce([1 - smooth(u, 0.0, 0.16), (1 - smooth(v, 0.0, 0.12)), smooth(v, 0.78, 1.0)]) * wall, 0, 1))
        save(im, name + part)
