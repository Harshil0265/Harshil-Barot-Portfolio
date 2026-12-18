"""Harshil's signature as vector pieces the hero can write out live.

Writes a JS module (argv[2]) exporting:
  SIGN_PIECES - in writing order, each { d, pens }: the exact outline, and the
                pen strokes that write it, as flat [x, y, radius, ...] lists
Also writes signature_preview.svg next to this script (outlines, pen strokes
and their order) to check by eye.

The signature is set in Herr Von Muellerhoff (Alejandro Paul, SIL Open Font
License): https://fonts.google.com/specimen/Herr+Von+Muellerhoff. argv[1] is
its .ttf. Letter positions and the underline are measured from the original
signature image. Units are font units (1000 per em), y down, baseline at 0.
"""
import json
import sys
from pathlib import Path

import numpy as np
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter1d
from skimage.graph import route_through_array
from skimage.morphology import skeletonize

font_file, dest = sys.argv[1], Path(sys.argv[2])
font = TTFont(font_file)
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()

STEP = 14  # distance between pen samples

# Letter, x of its origin, then its pen strokes: points the pen passes through,
# in the letter's own font units (y up), snapped to the centre of the ink.
# "i." is the dot of the i, written last, as a hand would.
LETTERS = [
    ("H", 0, [
        # Entry stroke up to the tip of the left stem, down it, and the hook.
        [(36, 432), (407, 546), (666, 788), (407, 546), (120, 170), (37, 16), (75, 16)],
        # Right stem, under into the lower loop, up over the upper one, and out.
        [(1005, 846), (396, 213), (358, 128), (262, -7), (234, -97), (328, 9), (373, 119), (405, 325), (370, 413), (337, 325), (349, 217), (373, 119), (570, 154)],
    ]),
    ("a", 495, [[(324, 264), (167, 227), (41, 134), (18, 15), (163, 87), (301, 255), (163, 87), (140, 9), (328, 119)]]),
    ("r", 790, [[(0, 90), (118, 147), (197, 246), (118, 147), (-27, -2)], [(118, 147), (254, 218), (328, 264), (254, 218), (220, 93), (344, 140)]]),
    ("s", 1051, [[(24, 104), (226, 213), (304, 290), (226, 213), (156, 49), (63, -2), (11, 46), (54, 74)], [(156, 49), (291, 112)]]),
    ("h", 1312, [[(167, 252), (408, 459), (588, 694), (349, 490), (160, 256), (0, 62), (-68, 3)], [(0, 62), (331, 256), (240, 134), (142, 16), (133, 10)], [(142, 16), (356, 119)]]),
    ("i", 1637, [[(204, 272), (-14, 8), (180, 119)]]),
    ("l", 1786, [[(60, 134), (344, 375), (587, 662), (260, 417), (52, 138), (-2, 9), (214, 119)]]),
    ("i.", 1637, [[(278, 376), (248, 348)]]),
]

# Underline, left to right: x, y, half thickness (already y down).
UNDERLINE = [(-312, 187, 1), (-190, 175, 4), (-60, 163, 7), (240, 143, 11), (660, 121, 15), (1100, 108, 16), (1600, 102, 15.5), (1950, 100, 12.5), (2200, 98, 8.5), (2390, 98, 2)]


def outline(letter, dx):
    name = cmap[ord(letter[0])]
    svg = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    glyphs[name].draw(TransformPen(svg, Transform(1, 0, 0, -1, dx, 0)))
    subs = ["M" + s for s in svg.getCommands().split("M") if s]
    if letter[0] == "i":  # the dot is the contour that sits highest
        top = lambda s: float(s[1:].replace(",", " ").split()[1].split("C")[0].split("L")[0].split("Q")[0].split("H")[0].split("V")[0])
        subs.sort(key=top)
        subs = subs[:1] if letter == "i." else subs[1:]
    return "".join(subs)


def ink(letter, k=2, pad=40):
    """The glyph as a mask at k px per unit, and its origin in that mask."""
    b = BoundsPen(glyphs)
    glyphs[cmap[ord(letter[0])]].draw(b)
    x0, y0, x1, y1 = b.bounds
    size = (int((x1 - x0 + 2 * pad) * k), int((y1 - y0 + 2 * pad) * k))
    origin = ((pad - x0) * k, (y1 + pad) * k)
    img = Image.new("L", size, 0)
    ImageDraw.Draw(img).text(origin, letter[0], font=ImageFont.truetype(font_file, 1000 * k), fill=255, anchor="ls")
    return np.asarray(img) > 128, origin, k


def resample(pts, step):
    seg = np.hypot(*np.diff(pts[:, :2], axis=0).T)
    at = np.r_[0, np.cumsum(seg)]
    n = max(2, int(round(at[-1] / step)) + 1)
    t = np.linspace(0, at[-1], n)
    return np.column_stack([np.interp(t, at, pts[:, i]) for i in range(pts.shape[1])])


def pen_path(mask, origin, k, points):
    """Follow the centre of the ink through the given points."""
    dist = distance_transform_edt(mask)
    skel = skeletonize(mask)
    sy, sx = np.where(skel)
    cost = np.where(skel, 1.0, np.where(mask, 60.0, 4000.0))
    px = [(origin[0] + x * k, origin[1] - y * k) for x, y in points]
    snap = [(lambda i: (sy[i], sx[i]))(np.argmin((sx - x) ** 2 + (sy - y) ** 2)) for x, y in px]
    path = [snap[0]]
    for a, b in zip(snap, snap[1:]):
        path += route_through_array(cost, a, b, fully_connected=True, geometric=True)[0][1:]
    p = np.array(path, float)
    r = dist[p[:, 0].astype(int), p[:, 1].astype(int)] / k
    pts = np.column_stack([(p[:, 1] - origin[0]) / k, (p[:, 0] - origin[1]) / k, r])
    pts = resample(pts, 2)
    # Round off the little kinks a skeleton has at joins.
    soft = gaussian_filter1d(pts, 6, axis=0, mode="nearest")
    # Run both ends out past the ink, so the rounded tips are covered too.
    ends = lambda a, b, rad: a + (a - b) / (np.hypot(*(a - b)) or 1) * rad
    head = np.r_[ends(soft[0, :2], soft[6, :2], soft[0, 2] * 0.6), soft[0, 2]]
    tail = np.r_[ends(soft[-1, :2], soft[-7, :2], soft[-1, 2] * 0.6), soft[-1, 2]]
    return resample(np.vstack([head, soft, tail]), STEP)


pieces, worst = [], 1
for letter, dx, strokes in LETTERS:
    mask, origin, k = ink(letter)
    if letter[0] == "i":
        split = int(origin[1] - 310 * k)
        mask = mask.copy()
        if letter == "i.":
            mask[split:] = False
        else:
            mask[:split] = False
    pens = []
    cover = Image.new("L", mask.shape[::-1], 0)
    draw = ImageDraw.Draw(cover)
    for points in strokes:
        pts = pen_path(mask, origin, k, points)
        # A little wider than the ink: the outline trims it to the exact edge.
        pts[:, 2] = pts[:, 2] * 1.12 + 4
        for x, y, r in resample(pts, 1):
            cx, cy, cr = origin[0] + x * k, origin[1] + y * k, r * k
            draw.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=255)
        pts[:, 0] += dx
        pens.append([round(float(v), 1) for v in pts.ravel()])
    share = (np.asarray(cover).astype(bool) & mask).sum() / mask.sum()
    worst = min(worst, share)
    print(f"{letter:2} strokes {len(pens)}  ink covered by the pen {share:.4f}")
    pieces.append({"d": outline(letter, dx), "pens": pens})

# The underline: one tapered stroke, its outline built from its own pen path.
u = np.array(UNDERLINE, float)
t = np.linspace(u[0, 0], u[-1, 0], 90)
uy, ur = PchipInterpolator(u[:, 0], u[:, 1])(t), PchipInterpolator(u[:, 0], u[:, 2])(t)
edge = [(x, y - r) for x, y, r in zip(t, uy, ur)] + [(x, y + r) for x, y, r in zip(t[::-1], uy[::-1], ur[::-1])]
pieces.append({
    "d": "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in edge) + "Z",
    "pens": [[round(float(v), 1) for row in zip(t, uy, ur + 5) for v in row]],
})

# Bounds of everything.
xs, ys = [t[0], t[-1]], [uy.max() + 16]
for letter, dx, _ in LETTERS:
    b = BoundsPen(glyphs)
    glyphs[cmap[ord(letter[0])]].draw(b)
    xs += [b.bounds[0] + dx, b.bounds[2] + dx]
    ys += [-b.bounds[1], -b.bounds[3]]
box = [round(min(xs)), round(min(ys)), round(max(xs) - min(xs)), round(max(ys) - min(ys))]

num = lambda v: int(v) if v == int(v) else v
body = ",\n".join(
    "  {\n    d: " + json.dumps(p["d"]) + ",\n    pens: [" + ", ".join(json.dumps([num(v) for v in pen], separators=(",", ":")) for pen in p["pens"]) + "],\n  }"
    for p in pieces
)
dest.write_text(
    "// Generated by scripts/brand/signature.py: Harshil's signature as exact outlines\n"
    "// (d) plus the pen strokes that write them, [x, y, radius, ...], in writing order.\n"
    "// Letterforms: Herr Von Muellerhoff by Alejandro Paul, SIL Open Font License.\n"
    f"export const SIGN_PIECES = [\n{body},\n]\n",
    encoding="utf-8",
)

colors = ["#ff6b6b", "#4dabf7", "#51cf66", "#ffd43b", "#cc5de8", "#ff922b", "#22b8cf"]
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box[0]-40} {box[1]-40} {box[2]+80} {box[3]+80}" width="{(box[2]+80)//2}"><rect x="{box[0]-40}" y="{box[1]-40}" width="100%" height="100%" fill="#0a0a0a"/>']
n = 0
for p in pieces:
    svg.append(f'<path d="{p["d"]}" fill="#f2f0ec" opacity=".45"/>')
    for pen in p["pens"]:
        pts = [(pen[i], pen[i + 1]) for i in range(0, len(pen), 3)]
        c = colors[n % len(colors)]
        n += 1
        svg.append(f'<polyline points="{" ".join(f"{x},{y}" for x, y in pts)}" fill="none" stroke="{c}" stroke-width="5"/><circle cx="{pts[0][0]}" cy="{pts[0][1]}" r="12" fill="{c}"/><text x="{pts[0][0]+14}" y="{pts[0][1]-14}" font-size="44" fill="{c}" font-family="sans-serif">{n}</text>')
svg.append("</svg>")
Path(__file__).with_name("signature_preview.svg").write_text("".join(svg), encoding="utf-8")
print("box", box, "| least covered", round(worst, 4), "| bytes", dest.stat().st_size)
