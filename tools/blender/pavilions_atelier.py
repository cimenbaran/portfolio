"""Generate the AI, innovation, and research pavilions in local meters.

Blender -Y faces the plaza and maps to +Z in the exported glTF.
All exterior and interior artwork is generated from the same footprints.
"""

import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

SCRIPT = Path(__file__).resolve()
sys.path.insert(0, str(SCRIPT.parent))

from gallery_geometry import GalleryMesh, TAU, octagon
from gallery_materials import build_palette, finish


FLOOR = .35
FRONT = -5.60
ENTRY = 1.82
DISTRICTS = {
    "ai": ("AI & MACHINE LEARNING LAB", {
        "image-deblurring": (-3.75, 2.65, 1.72),
        "ct-segmentation": (3.75, 2.65, 1.72),
    }),
    "product": ("INNOVATION HUB", {
        "clearframe": (-3.85, 2.85, 1.65),
        "dotspot": (4.00, 2.85, 1.65),
    }),
    "research": ("RESEARCH & ACADEMIA", {
        "gaze-eeg": (-4.20, 1.40, 1.68),
        "education": (4.20, 1.40, 1.68),
    }),
}


def args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--preview-dir", type=Path)
    parser.add_argument("--preview-width", type=int, default=1200)
    parser.add_argument("--district", choices=DISTRICTS)
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])


def palette():
    materials = build_palette()
    materials["glass"].surface_render_method = "BLENDED"
    materials["glass"].use_backface_culling = False
    materials["glass"].node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = .19
    materials.update({
        "titanium": finish("Brushed titanium", (.23, .27, .31), .28, .78),
        "canopy": finish("Patinated zinc canopy", (.103, .115, .121), .65, .38),
        "dome": finish("Anodized observatory steel", (.115, .16, .21), .34, .73),
        "dome_alt": finish("Darker observatory steel", (.091, .129, .174), .37, .71),
        "screen": finish("Dark blue enamel display", (.026, .074, .095), .33, .2, .64),
        "diagram": finish("Technical drawing ink", (.31, .63, .72), .57, 0, .72),
        "wood": finish("Quarter-cut smoke oak", (.19, .10, .058), .61),
        "acoustic": finish("Acoustic graphite", (.06, .075, .083), .77),
        "screen_warm": finish("Oxide enamel display", (.105, .059, .027), .53, .17, .55),
    })
    return materials


def point_loop(rx, ry, center=0, n=80, front=None):
    points = []
    for index in range(n):
        theta = TAU * index / n
        x, y = rx * math.cos(theta), center + ry * math.sin(theta)
        if front is not None:
            y = max(front, y)
        points.append((x, y))
    return points


def fit_loop(outline, factor, offset=(0, 0)):
    return [(x * factor + offset[0], y * factor + offset[1]) for x, y in outline]


def skin(mesh, finish, *sections, caps=False):
    count = len(sections[0])
    vertices = [p for section in sections for p in section]
    faces = []
    for band in range(len(sections) - 1):
        for i in range(count):
            j = (i + 1) % count
            a, b = band * count, (band + 1) * count
            faces.append((a + i, a + j, b + j, b + i))
    if caps:
        faces.extend([tuple(reversed(range(count))), tuple(range(len(vertices) - count, len(vertices)))])
    mesh.add(finish, vertices, faces)


def levels(mesh, finish, variations, caps=False):
    skin(mesh, finish, *[[(x, y, height) for x, y in outline] for outline, height in variations], caps=caps)


def trim(mesh, finish, outline, height, thickness=.025):
    mesh.tube(finish, [(x, y, height) for x, y in outline], thickness, sides=7, closed=True)


def oval_ring(mesh, finish, outline, factor, bottom, top):
    inner = fit_loop(outline, factor)
    a = [(x, y, bottom) for x, y in outline]
    b = [(x, y, top) for x, y in outline]
    c = [(x, y, top) for x, y in inner]
    d = [(x, y, bottom) for x, y in inner]
    skin(mesh, finish, a, b, c, d, a)


def entry(mesh, top=3.2):
    bottom = FLOOR + .01
    for side in [-1, 1]:
        x = side * (ENTRY + .13)
        mesh.box("track", (x, FRONT, (top + bottom) / 2), (.19, .29, top - bottom))
        mesh.box("brass_dark", (x - side * .078, FRONT - .15, (top + bottom) / 2),
                 (.023, .037, top - bottom - .052))
    mesh.box("track", (0, FRONT, top + .031), (ENTRY * 2 + .45, .29, .18))
    mesh.box("warm", (0, FRONT - .153, top + .027), (ENTRY * 2 + .20, .022, .016))
    # Service threshold finishes are flush with adjoining floor surfaces.
    mesh.box("brass_dark", (0, FRONT - .015, FLOOR + .002), (ENTRY * 2 + .25, .26, .013))


def plinth(mesh, outline, step_width=5.4):
    mesh.slab("dark", fit_loop(outline, 1.049), -.10, .18)
    for size, high, name in [(1.041, .253, "concrete"), (1.027, .32, "basalt")]:
        mesh.slab(name, fit_loop(outline, size), high - .075, high)
    mesh.slab("basalt", octagon((0, FRONT - .12), step_width, .46, .058), .046, .245)
    mesh.box("brass", (0, FRONT - .326, .224), (step_width - .50, .015, .012))
    trim(mesh, "brass_dark", fit_loop(outline, 1.043), .257, .016)


def wall_bays(mesh, outlines, low, upper, back_steps, door=True):
    """Curved curtain glazing with separate fabricated mullions and closed service bays."""
    for i, ((ax, ay), (bx, by)) in enumerate(zip(outlines, outlines[1:] + outlines[:1])):
        x, y = (ax + bx) / 2, (ay + by) / 2
        if i in back_steps:
            finish_wall = "concrete"
        else:
            finish_wall = "glass"
        door_bay = door and y < FRONT + .025 and abs(x) <= ENTRY + .064
        floor = 3.27 if door_bay else low
        if floor + .02 < upper:
            mesh.add(finish_wall, [(ax, ay, floor), (bx, by, floor), (bx, by, upper), (ax, ay, upper)], [(0, 1, 2, 3)])
        if not (door and ay < FRONT + .025 and abs(ax) < ENTRY + .05):
            mesh.tube("track", [(ax, ay, low), (ax, ay, upper)], .046, sides=4)
        if not door_bay:
            mesh.tube("brass_dark", [(ax, ay, low + .13), (bx, by, low + .13)], .024, sides=5)
    trim(mesh, "track", outlines, upper - .047, .058)


def full_ring_points(rx, ry, n, offset=0, front=FRONT):
    points = point_loop(rx, ry, offset, n, front)
    # Insert exactly positioned central door jambs on the front chord. Every bay
    # left of, inside, and right of the clear opening then gets a consistent face.
    for x in [-ENTRY - .09, ENTRY + .09]:
        index = next(i for i, ((ax, ay), (bx, by)) in enumerate(zip(points, points[1:]))
                     if ay <= front + .024 and by <= front + .024 and ax < x < bx)
        points.insert(index + 1, (x, front))
    return points


def sign_facade(mesh, title, x, z, size=.34, width=6.18, y=FRONT - .11):
    mesh.box("track", (x, y, z + .106), (width, .12, .42))
    mesh.box("brass_dark", (x, y - .061, z - .096), (width - .21, .015, .021))
    mesh.lettering("sign", title, (x, y - .069, z), size, depth=.005, align="CENTER")


def floor(mesh, outline, ribs=True):
    mesh.slab("basalt", fit_loop(outline, .993), .298, FLOOR)
    if not ribs:
        return
    for index in range(3):
        x = 1.45 + index * .11
        for sign in [-1, 1]:
            mesh.box("brass_dark", (x * sign, .05, FLOOR + .004),
                     (.015, 9.90 - index * .18, .009))


def bench_and_plaque(mesh, x, y, width, finish="brass_dark"):
    center = (x, y)
    mesh.slab("dark", octagon(center, width - .13, 1.49, .24), FLOOR, .61)
    mesh.slab("graphite", octagon(center, width, 1.41, .25), .59, 1.07)
    mesh.slab(finish, octagon(center, width, 1.41, .25), 1.065, 1.10)
    mesh.slab("track", octagon(center, width - .21, 1.27, .20), 1.094, 1.15)
    mesh.box("warm", (x, y - .709, .66), (width * .81, .013, .017))
    mesh.box("screen", (x, y - .714, .885), (width * .80, .023, .23))


def nameplate(mesh, x, y, title, deck):
    mesh.lettering("sign", title, (x, y - .730, .867), .154, align="CENTER", depth=.003)
    mesh.lettering("ink", deck, (x, y - .731, .770), .065, align="CENTER", depth=.002)


def piers(mesh, positions, height, sides=8):
    for x, y in positions:
        mesh.tube("dark", [(x, y, FLOOR), (x, y, height)], .11, sides=sides)
        mesh.tube("brass_dark", [(x, y - .096, FLOOR), (x, y - .096, height - .031)], .019, sides=5)
        mesh.tube("warm", [(x - .012, y - .11, FLOOR + .11), (x - .012, y - .11, height - .16)], .009, sides=5)


def ring_hero(mesh, center, radius, angle=0, lean=0, finish="brass"):
    x, y, z = center
    points = []
    for i in range(64):
        t = i * TAU / 64
        b = math.sin(t) * radius
        a = math.cos(t) * radius
        points.append((x + a * math.cos(angle) - b * lean * math.sin(angle),
                       y + a * math.sin(angle) + b * lean * math.cos(angle),
                       z + b * math.sqrt(1 - lean * lean)))
    mesh.tube(finish, points, .022, sides=7, closed=True)


def dot(mesh, finish, center, radius):
    x, y, z = center
    vertices = [(x - radius, y, z), (x + radius, y, z), (x, y - radius, z),
                (x, y + radius, z), (x, y, z + radius), (x, y, z - radius)]
    faces = [(4, 1, 3), (4, 3, 0), (4, 0, 2), (4, 2, 1),
             (5, 3, 1), (5, 0, 3), (5, 2, 0), (5, 1, 2)]
    mesh.add(finish, vertices, faces)


def laboratory_exterior(mesh):
    footprint = full_ring_points(8.35, 6.46, 40, offset=.20)
    plinth(mesh, footprint)
    service = {index for index, (_, y) in enumerate(footprint) if y > 4.92}
    wall_bays(mesh, footprint, FLOOR, 5.22, service)
    shell = point_loop(9.12, 6.66, .13, 80)
    bands = [(fit_loop(shell, .944), 4.83), (shell, 5.22), (fit_loop(shell, .998), 5.96),
             (fit_loop(shell, .967), 6.26), (fit_loop(shell, .90), 6.36)]
    levels(mesh, "concrete", bands, True)
    trim(mesh, "track", fit_loop(shell, 1.000), 6.009, .035)
    trim(mesh, "brass_dark", fit_loop(shell, .973), 5.062, .032)
    trim(mesh, "warm", fit_loop(shell, .938), 4.861, .021)
    trim(mesh, "brass_dark", fit_loop(shell, .971), 6.230, .024)
    for i in range(46):
        theta = i * TAU / 46
        x0, y0 = math.cos(theta) * 9.021, math.sin(theta) * 6.59 + .13
        x1, y1 = math.cos(theta) * 8.84, math.sin(theta) * 6.44 + .13
        mesh.tube("graphite", [(x0, y0, 5.36), (x0, y0, 5.98), (x1, y1, 6.217)], .025, sides=5)
    monitor = point_loop(4.4, 2.65, .62, 64)
    levels(mesh, "track", [(monitor, 6.30), (fit_loop(monitor, .94), 6.72), (fit_loop(monitor, .86), 6.88)], True)
    oval_ring(mesh, "titanium", fit_loop(monitor, .91), .91, 6.76, 6.84)
    trim(mesh, "brass", fit_loop(monitor, .90), 6.845)
    entry(mesh)
    sign_facade(mesh, DISTRICTS["ai"][0], 0, 4.32, .35, 7.75)


def laboratory_interior(mesh):
    outline = full_ring_points(8.35, 6.46, 40, offset=.20)
    floor(mesh, outline)
    ring = point_loop(6.74, 4.72, .25, 80)
    oval_ring(mesh, "dark", ring, .89, 4.37, 4.59)
    trim(mesh, "warm", fit_loop(ring, .947), 4.365, .024)
    trim(mesh, "brass_dark", ring, 4.398, .028)
    for i in range(24):
        angle = i * TAU / 24
        x, y = 6.6 * math.cos(angle), .25 + 4.58 * math.sin(angle)
        mesh.tube("track", [(x, y, 4.56), (x * 1.04, y * 1.04, 5.15)], .036)
    piers(mesh, [(-6.4, .31), (6.4, .31), (-4.45, 4.2), (4.45, 4.2)], 4.56)
    for i in range(26):
        theta = .24 + i * (math.pi - .48) / 25
        x, y = math.cos(theta) * 6.89, .38 + math.sin(theta) * 5.35
        mesh.tube("acoustic", [(x, y, FLOOR), (x * .993, y * .992, 4.2)], .092, sides=5)
    # Communicate a conceptual network through fabricated nodes instead of
    # representing an actual model or publishing a claimed training result.
    y = 4.02
    pedestal = point_loop(2.06, 1.43, y, 64)
    mesh.slab("dark", pedestal, FLOOR, .81)
    mesh.slab("brass_dark", fit_loop(pedestal, .93, (0, y * .07)), .79, .85)
    ring_hero(mesh, (0, y, 2.34), 1.34, -.20, .25)
    for side in [-1, 1]:
        mesh.tube("graphite", [(side * .38, y - .37, .848), (side * .38, y - .34, 1.088)], .034, sides=7)
    ring_hero(mesh, (0, y, 2.34), 1.13, 1.10, -.35, "titanium")
    positions = [(-1.0, -.13, .1), (-.73, .51, .59), (-.66, -.49, -.51), (-.25, .03, -.92),
                 (0, .01, 0), (.24, -.12, .87), (.56, .52, -.55), (.63, -.36, .33), (1.02, .08, .16)]
    vertices = [(x, y + dy, 2.28 + dz) for x, dy, dz in positions]
    for left, right in [(0, 1), (0, 2), (1, 4), (1, 5), (2, 3), (2, 4), (3, 4), (3, 6),
                        (4, 5), (4, 7), (5, 8), (6, 8), (6, 7), (7, 8)]:
        mesh.tube("titanium", [vertices[left], vertices[right]], .018, sides=6)
    for index, position in enumerate(vertices):
        dot(mesh, "cool" if index % 3 else "warm", position, .067)
    mesh.lettering("ink", "MODEL STRUCTURE", (0, y - 1.442, .557), .131, align="CENTER", depth=.003)

    x, y = -3.75, 2.65
    bench_and_plaque(mesh, x, y, 2.94)
    nameplate(mesh, x, y, "IMAGE DEBLURRING", "IMAGE RESTORATION · OPTICAL CONCEPT")
    for panel, dx in enumerate([-.57, .58]):
        xx, pz = x + dx, 1.85
        mesh.box("dark", (xx, y + .06, pz), (.97, .094, 1.32))
        mesh.box("screen", (xx, y + .005, pz), (.87, .028, 1.16))
        for j in range(12):
            for i in range(8):
                tone = math.cos((i - 3.4) * 1.3) * math.sin((j - 4.8) * .66)
                if tone > (0.02 if panel else .34) and 2 < (j + i) % 7:
                    w = (.063 if panel else .081)
                    mesh.box("diagram" if tone > .52 else "ivory",
                             (xx - .34 + i * .093, y - .016, pz - .48 + j * .081), (w, .007, .054))
    x = 3.75
    bench_and_plaque(mesh, x, y, 2.94)
    nameplate(mesh, x, y, "CT SEGMENTATION", "VOLUME RECONSTRUCTION · CONCEPT MODEL")
    for row in range(12):
        z, factor = 1.25 + row * .093, math.sin(math.pi * (.14 + (row + 1) * .057)) * .865
        points = []
        for i in range(40):
            angle = i * TAU / 40
            edge = 1 + math.sin(3 * angle + row * .22) * .12 + math.cos(5 * angle) * .065
            points.append((x + math.cos(angle) * factor * edge, y + math.sin(angle) * factor * edge * .57, z))
        mesh.tube("cool" if row % 3 == 0 else "titanium", points, .011, sides=5, closed=True)
    for side in [-1, 1]:
        mesh.tube("graphite", [(x + side, y, 1.15), (x + side, y, 2.4)], .025)


PRODUCT = [(-9.35, -4.83), (-7.95, FRONT), (-5.90, FRONT), (-3.92, FRONT),
           (-1.92, FRONT), (0, FRONT), (1.92, FRONT), (3.92, FRONT), (5.90, FRONT),
           (7.95, FRONT), (9.31, -4.35), (9.31, .65), (8.68, 4.13),
           (7.18, 5.30), (-7.06, 5.38), (-8.52, 4.07), (-9.35, 1.90)]


def cantilever_panel(mesh, outline, levels_data, height_function):
    positions = []
    for scale, offset, margin in levels_data:
        points = fit_loop(outline, scale, offset)
        positions.append([(x, y, height_function(x, y) + margin) for x, y in points])
    return positions


def innovation_exterior(mesh):
    plinth(mesh, PRODUCT, 6.54)
    service = {13, 14, 15}
    wall_bays(mesh, PRODUCT, FLOOR, 4.39, service)
    for x in [-9.0, 9.0]:
        for y in [-2.8, .05, 3.1]:
            mesh.tube("track", [(x, y, FLOOR), (x + (.22 if x < 0 else -.22), y + .26, 4.39)], .087, sides=5)

    outline = [(-10.23, -4.83), (-8.85, -6.09), (7.80, -6.12), (9.78, -4.8),
               (10.14, -.91), (9.64, 4.71), (7.95, 5.87), (-7.98, 5.87), (-9.60, 4.52)]
    heights = lambda x, y: 4.75 + x * .032 + y * .024
    slab = cantilever_panel(mesh, outline, [(.98, (0, 0), -.38), (1, (0, 0), -.27),
                                            (1, (0, 0), .11), (.98, (0, 0), .23)], heights)
    skin(mesh, "concrete", *slab, caps=True)
    mesh.tube("brass_dark", [(x, y, heights(x, y) - .23) for x, y in outline], .018, sides=6, closed=True)
    mesh.tube("warm", [(x, y, heights(x, y) - .368) for x, y in fit_loop(outline, .953)], .017, sides=6, closed=True)
    high = [(-3.94, -4.50), (6.90, -5.28), (9.05, -4.18), (9.22, .01), (8.95, 4.17),
            (7.50, 5.19), (-3.23, 5.24), (-4.73, 3.28)]
    roof = cantilever_panel(mesh, high, [(1.0, (0, 0), .15), (1.0, (0, 0), .37), (.95, (.04, .12), .48)],
                            lambda x, y: heights(x, y) + y * .038)
    skin(mesh, "canopy", *roof, caps=True)
    mesh.tube("track", roof[-1], .027, sides=7, closed=True)
    for x in (-2.95, -.86, 1.23, 3.32, 5.41, 7.50):
        y0 = -4.15 - x * .06
        y1 = 4.68 - max(0, x - 5.95) * .43
        seam = [(x, y, heights(x, y) + y * .038 + .497) for y in (y0, y1)]
        mesh.tube("track", seam, .020, sides=5)
    for step in range(17):
        x = -8.7 + step * 1.01
        first = (x, -5.98, heights(x, -5.98) - .053)
        last = (x + .19, -5.98, heights(x + .19, -5.98) - .054)
        mesh.tube("titanium", [first, last], .025, sides=6)
    entry(mesh)
    sign_facade(mesh, DISTRICTS["product"][0], 0, 3.92, .37, 5.81)


def innovation_interior(mesh):
    floor(mesh, PRODUCT)
    mesh.slab("wood", octagon((0, 4.07), 12.05, 1.54, .42), FLOOR + .002, .374)
    for side in [-1, 1]:
        wall_side = side * 8.43
        mesh.slab("graphite", octagon((wall_side, .56), .66, 7.37, .18), FLOOR, .58)
        mesh.slab("wood", octagon((wall_side, .56), .73, 7.50, .18), .567, .649)
    piers(mesh, [(-7.25, -3.5), (7.25, -3.50), (-7.25, 2.96), (7.25, 2.96)], 4.37)
    for i in range(24):
        x = (i - 11.5) * .644
        mesh.box("wood", (x, .28, 4.12 + x * .028), (.142, 8.81, .075))
        if i % 3 == 1:
            mesh.box("warm", (x, .28, 4.075 + x * .028), (.039, 8.56, .029))
        xback = (i - 11.5) * .537
        mesh.box("wood", (xback, 4.79, 2.04), (.19, .22, 3.34))
    mesh.box("graphite", (0, 4.55, 2.53), (6.3, .20, 1.84))
    mesh.box("screen_warm", (0, 4.439, 2.50), (5.97, .026, 1.61))
    mesh.lettering("sign", "PROTOTYPE TO PRODUCT", (0, 4.416, 3.014), .165, align="CENTER", depth=.004)
    for i in range(5):
        pos = -2.12 + i * 1.06
        mesh.box("ink", (pos, 4.413, 2.14), (.047, .014, .042))
        if i < 4:
            mesh.box("brass", (pos + .53, 4.417, 2.14), (.83, .014, .018))
        mesh.lettering("ink", ("FRAME", "DESIGN", "BUILD", "REVIEW", "ITERATE")[i],
                       (pos, 4.411, 1.94), .08, align="CENTER", depth=.001)
    # Folded metal study bracketed by two low browse tables.
    mesh.slab("dark", octagon((0, 2.74), 2.70, 1.63, .26), FLOOR, .752)
    mesh.slab("brass_dark", octagon((0, 2.74), 2.74, 1.67, .26), .746, .794)
    p = [(-.84, 2.30, .81), (-.16, 2.32, 1.76), (.84, 2.30, .81),
         (-.80, 3.21, 1.26), (.48, 3.22, 2.08), (.96, 3.18, 1.25)]
    mesh.add("titanium", p, [(0, 1, 4, 3), (1, 2, 5, 4), (0, 3, 4), (0, 4, 1), (2, 1, 4, 5)])
    for i, j in [(0, 1), (1, 2), (1, 4), (3, 4), (4, 5), (0, 3), (2, 5)]:
        mesh.tube("brass", [p[i], p[j]], .015, sides=6)
    x, y = -3.85, 2.85
    bench_and_plaque(mesh, x, y, 3.13)
    nameplate(mesh, x, y, "CLEARFRAME", "VIRTUAL TOUR · ARCHITECTURAL STUDY")
    foundation = octagon((x, y), 2.16, 1.09, .11)
    mesh.slab("graphite", foundation, 1.15, 1.27)
    near, far = y - .38, y + .38
    elevation = [(x - .94, 1.27), (x - .78, 1.66), (x + .74, 1.96), (x + .88, 1.89),
                 (x + .94, 1.27), (x + .78, 1.28), (x + .69, 1.77), (x - .67, 1.52), (x - .80, 1.27)]
    mesh.profile("ivory", elevation, near, far)
    for j in range(7):
        xx = x - .62 + j * .21
        length = 1.5 + j * .042
        mesh.tube("titanium", [(xx, near + .032, 1.28), (xx, near + .032, length)], .015, sides=5)
    ring_hero(mesh, (x, y, 1.69), .59, .21, .15, "brass")
    x = 4.00
    bench_and_plaque(mesh, x, y, 3.13)
    nameplate(mesh, x, y, "DOTSPOT", "LIVESTREAM MARKETPLACE · PROTOTYPE")
    for side in [-1, 1]:
        xx = x + side * .47
        mesh.box("track", (xx, y + .03, 1.75), (.61, .11, 1.19))
        mesh.box("screen", (xx, y - .034, 1.744), (.54, .025, 1.074))
        for j in range(4):
            z = 1.375 + j * .245
            mesh.box("diagram" if j == 3 else "graphite", (xx, y - .051, z), (.442, .012, .148 if j == 3 else .176))
            mesh.box("ink", (xx - .08, y - .062, z - .035), (.185, .007, .014))
            if j < 3:
                mesh.box("warm", (xx + .158, y - .06, z + .031), (.028, .012, .024))


def observatory_outline():
    return full_ring_points(7.65, 6.27, 40, .17)


def dome_panel(mesh, first, last, finish, y0=.52):
    outer = []
    for band in range(15):
        latitude = .020 + (1.552 - .020) * band / 14
        z = 3.98 + 4.64 * math.sin(latitude)
        row = []
        for edge in range(8):
            azimuth = first + (last - first) * edge / 7
            row.append((6.53 * math.cos(azimuth) * math.cos(latitude),
                        y0 + 4.97 * math.sin(azimuth) * math.cos(latitude), z))
        outer.append(row)
    inner = [[(x * .985, y0 + (y - y0) * .981, z - .126) for x, y, z in row] for row in outer]
    vertices = [p for row in outer + inner for p in row]
    faces = []
    offset = 15 * 8
    for row in range(14):
        band = row * 8
        for col in range(7):
            a = band + col
            faces.append((a, a + 1, a + 9, a + 8))
            faces.append((a + offset, a + offset + 8, a + offset + 9, a + offset + 1))
        for col in [0, 7]:
            a = band + col
            faces.append((a, a + 8, a + 8 + offset, a + offset))
    mesh.add(finish, vertices, faces, smooth=True)
    return outer


def research_exterior(mesh):
    outline = observatory_outline()
    plinth(mesh, outline, 5.48)
    wall_bays(mesh, outline, FLOOR, 3.29, {index for index, (_, y) in enumerate(outline) if y > 4.39})
    shell = point_loop(8.13, 6.29, .11, 76)
    lower = fit_loop(shell, .978)
    aperture = fit_loop(shell, .703, (0, .31))
    levels(mesh, "concrete", [(lower, 3.205), (shell, 3.37), (shell, 3.64),
                               (fit_loop(shell, .972), 3.85), (aperture, 3.85),
                               (aperture, 3.205), (lower, 3.205)])
    trim(mesh, "track", shell, 3.54, .026)
    trim(mesh, "brass_dark", lower, 3.827, .022)
    trim(mesh, "warm", fit_loop(shell, .962), 3.208, .017)
    spring = point_loop(6.60, 5.11, .52, 76)
    oval_ring(mesh, "track", spring, .897, 3.797, 4.08)
    trim(mesh, "titanium", spring, 4.063, .039)
    shutter = math.radians(-94)
    gap = math.radians(22)
    count = 15
    width = (TAU - gap * 2) / count
    for i in range(count):
        first = shutter + gap + width * i + .006
        last = first + width - .012
        edge = dome_panel(mesh, first, last, "dome_alt" if i % 5 == 0 else "dome")
        if i in [0, count - 1]:
            side = 0 if i == 0 else -1
            mesh.tube("brass", [row[side] for row in edge], .057, sides=8)
            inner_line = [(row[side][0] * .981, row[side][1] * .982, row[side][2] - .073) for row in edge]
            mesh.tube("warm", inner_line, .014, sides=6)
        elif i % 2 == 0:
            mesh.tube("titanium", [row[-1] for row in edge], .019, sides=6)
    cap = point_loop(.32, .24, .53, 36)
    mesh.slab("track", cap, 8.568, 8.654)
    entry(mesh, 3.10)
    sign_facade(mesh, DISTRICTS["research"][0], 0, 3.497, .295, 6.13, y=FRONT - .646)
    for x in [-1.76, 1.76]:
        mesh.box("track", (x, FRONT - .495, 3.597), (.12, .29, .21))


def research_interior(mesh):
    floor(mesh, observatory_outline(), ribs=False)
    for radius in [2.5, 3.26]:
        mesh.ellipse("brass_dark", (0, 2.10, FLOOR + .005), (radius, radius * .74), .013, segments=88, sides=6)
    perimeter = point_loop(5.14, 4.17, .57, 76)
    # The front ceiling is cut back to expose the telescope from the arrival axis.
    for i in range(2, 40):
        a = perimeter[i]
        b = perimeter[i + 1]
        mesh.tube("brass_dark", [(*a, 3.17), (*b, 3.17)], .049, sides=6)
        mesh.tube("warm", [(*a, 3.137), (*b, 3.137)], .012, sides=5)
    piers(mesh, [(-5.55, .15), (5.55, .15), (-4.47, 3.52), (4.47, 3.52)], 3.45)
    deck = point_loop(1.92, 1.46, 2.06, 64)
    mesh.slab("basalt", deck, FLOOR, .71)
    trim(mesh, "brass_dark", deck, .671, .026)
    platform = point_loop(1.41, 1.03, 2.06, 64)
    mesh.slab("dark", platform, .708, .855)
    trim(mesh, "warm", platform, .83, .014)
    center = Vector((0, 2.06, 3.58))
    mast = Vector((0, 2.06, 1.01))
    mesh.tube("track", [mast, center], .33, sides=20)
    mesh.tube("brass", [mast, mast.lerp(center, .20)], .43, sides=20)
    for side in [-1, 1]:
        a = Vector((side * 1.17, 2.06, .845))
        b = Vector((side * .52, 2.06, 2.40))
        c = Vector((side * .59, 2.06, 3.67))
        mesh.tube("titanium", [a, b, c], .093, sides=8)
        mesh.tube("track", [c, center], .21, sides=14)
    axis = Vector((-.15, -.63, .76)).normalized()
    start = center - axis * 1.51
    end = center + axis * 2.68
    mesh.tube("titanium", [start, end], .464, sides=32)
    for r, length, margin, name in [(.501, .27, -1.18, "brass_dark"), (.490, .13, -.46, "track"),
                                     (.498, .14, .81, "brass_dark"), (.532, .54, 2.40, "dome"),
                                     (.539, .046, 2.674, "brass"), (.404, .028, 2.69, "screen")]:
        mesh.tube(name, [center + axis * (margin - length / 2), center + axis * (margin + length / 2)], r, sides=30)
    mesh.lettering("ink", "OPTICAL ASSEMBLY", (0, .575, .511), .12, align="CENTER", depth=.003)
    x, y = -4.20, 1.40
    bench_and_plaque(mesh, x, y, 2.70)
    nameplate(mesh, x, y, "GAZE + EEG", "MULTIMODAL INTERACTION · CONCEPT STUDY")
    mesh.slab("track", octagon((x, y), 1.34, .75, .22), 1.34, 1.65)
    for side in [-1, 1]:
        xx = x + side * .249
        mesh.box("enamel", (xx, y - .373, 1.496), (.431, .022, .174))
        points = []
        for i in range(22):
            xx = x + side * .05 + side * i * .030
            height = 1.95 + math.sin(i * 1.3) * .06 + math.sin(i * .31) * .092
            points.append((xx, y + .067, height))
        mesh.tube("cool", points, .012, sides=5)
    ring_hero(mesh, (x, y, 1.60), .539, .08, .69, "graphite")
    for side in [-1, 1]:
        mesh.tube("brass_dark", [(x + side * .45, y, 1.15), (x + side * .49, y, 1.34)], .042)
    x = 4.20
    bench_and_plaque(mesh, x, y, 2.70)
    nameplate(mesh, x, y, "EDUCATION", "GRADUATE AND UNDERGRADUATE STUDY")
    for index, side in enumerate([-1, 1]):
        xx = x + side * .55
        mesh.box("dark", (xx, y + .092, 1.57), (.97, .12, .82))
        mesh.box("ivory" if index == 0 else "enamel", (xx, y + .021, 1.57), (.87, .028, .72))
        mesh.lettering("dark" if index == 0 else "sign", ("UCL", "SABANCI")[index],
                       (xx, y + .004, 1.622), .118, align="CENTER", depth=.002)
        mesh.box("brass", (xx, y + .003, 1.543), (.53, .014, .014))
        for j in range(3):
            mesh.box("ink" if index == 0 else "diagram", (xx, y + .001, 1.480 - j * .034), (.41 - j * .071, .010, .010))


def anchor(name, location):
    obj = bpy.data.objects.new(name, None)
    obj.location = location
    obj.empty_display_size = .16
    bpy.context.collection.objects.link(obj)
    return obj


def export(path, objects):
    bpy.context.view_layer.update()
    for item in bpy.context.scene.objects:
        item.select_set(item in objects)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                              export_yup=True, export_lights=False, export_cameras=False)


def point_at(obj, location, target):
    obj.location = location
    obj.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)


def area(name, location, target, energy, color, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = "DISK"
    data.size = size
    point_at(bpy.data.objects.new(name, data), location, target)


def setup_preview(identifier, materials, width, output):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.cycles.transparent_max_bounces = 6
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -.18
    scene.render.resolution_x = width
    scene.render.resolution_y = round(width * 9 / 16)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92
    world = bpy.data.worlds.new("Dusk sky")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (.19, .27, .40, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = .36
    scene.world = world
    ground = GalleryMesh(materials)
    ground.slab("graphite", point_loop(100, 100, 0, 24), -.22, -.083)
    for row in range(-5, 9):
        for col in range(-7, 8):
            x, y = row * 2.31, col * 2.06
            ground.box("basalt", (x, y, -.093), (2.293, 2.041, .161))
    ground.build()
    area("Cool sky", (-10, -8, 18), (0, 0, 1), 5600, (.67, .80, 1), 15.5)
    area("Sunset", (12, 4, 14), (0, 0, 2), 2750, (1, .72, .51), 9.4)
    for side in [-1, 1]:
        area("Wall grazing", (side * 4.4, -6.52, .65), (side * 4.8, -5, 2.68),
             152, (1, .57, .29), 2.2)
        area("Gallery light", (side * 4.0, .3, 3.96), (side * 3.68, 2.58, 1.28),
             154, (1, .75, .50), 1.7)
    area("Gallery anchor light", (0, 4.25, 3.84 if identifier != "research" else 7.09),
         (0, 2.3, 1.5), 135, (1, .71, .46), 1.3)
    tree = bpy.data.node_groups.new("Dusk bloom", "CompositorNodeTree")
    scene.compositing_node_group = tree
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    layers = tree.nodes.new("CompositorNodeRLayers")
    glare = tree.nodes.new("CompositorNodeGlare")
    glare.inputs["Type"].default_value = "Fog Glow"
    glare.inputs["Strength"].default_value = .22
    glare.inputs["Threshold"].default_value = 1.4
    target = tree.nodes.new("NodeGroupOutput")
    tree.links.new(layers.outputs["Image"], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], target.inputs["Image"])
    shots = {
        "ai": ((-13.4, -16.6, 7.35), (0, -.01, 2.90), 30),
        "product": ((-13.1, -17.8, 6.50), (0, .05, 2.10), 29),
        "research": ((-5.75, -19.6, 7.05), (0, .04, 3.61), 29),
    }
    gallery = ((0.04, -4.52, 2.28), (0, 2.75, 2.18), 23)
    if identifier == "research":
        area("Instrument key", (2.2, -1.04, 4.10), (0, 1.57, 4.05), 220, (1, .77, .53), 2.1)
        gallery = ((0.04, -5.05, 2.31), (0, 2.21, 2.73), 17.8)
    cameras = {"exterior": shots[identifier], "interior": gallery}
    for view, (eye, point, lens) in cameras.items():
        camera_data = bpy.data.cameras.new(view)
        camera_data.lens = lens
        camera = bpy.data.objects.new(view, camera_data)
        point_at(camera, eye, point)
        scene.camera = camera
        scene.render.filepath = str(output / ("district-" + identifier + "-" + view + ".jpg"))
        bpy.ops.render.render(write_still=True)


def build(identifier, specification, output, previews, width):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    exterior_function, interior_function = specification
    materials = palette()
    exterior = GalleryMesh(materials)
    exterior_function(exterior)
    exterior.build()
    anchor("ENTRY_" + identifier, (0, FRONT, FLOOR))
    outside = set(bpy.context.scene.objects)
    export(output / ("district-" + identifier + "-exterior.glb"), outside)
    interior = GalleryMesh(materials)
    interior_function(interior)
    interior.build()
    for slug, location in DISTRICTS[identifier][1].items():
        anchor("EXHIBIT_" + slug, location)
    export(output / ("district-" + identifier + "-interior.glb"), set(bpy.context.scene.objects) - outside)
    if previews:
        setup_preview(identifier, materials, width, previews)


def main():
    options = args()
    options.output_dir.mkdir(parents=True, exist_ok=True)
    if options.preview_dir:
        options.preview_dir.mkdir(parents=True, exist_ok=True)
    specs = {
        "ai": (laboratory_exterior, laboratory_interior),
        "product": (innovation_exterior, innovation_interior),
        "research": (research_exterior, research_interior),
    }
    for identifier, specification in specs.items():
        if not options.district or options.district == identifier:
            build(identifier, specification, options.output_dir, options.preview_dir, options.preview_width)


if __name__ == "__main__":
    main()
