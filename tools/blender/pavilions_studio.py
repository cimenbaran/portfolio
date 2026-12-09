"""Generate the Graphics & Game Studio and Software & Systems pavilions.

Blender local coordinates are X, depth, elevation. glTF conversion maps the
positive-Z museum entrance to Blender depth -5.6. Geometry, finishes, letters,
and scale interpretations are original. The sculptures are exhibit design,
not screenshots, research measurements, or reconstructions of user projects.
"""

import argparse
import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

from gallery import area
from gallery_geometry import GalleryMesh, octagon
from gallery_materials import build_palette, finish

FLOOR = 0.35
FRONT = -5.6
GRAPHICS_ANCHORS = {
    "teknosa": (-5.8, 1.5, 2.35),
    "frostline": (-1.8, 4.15, 2.43),
    "gaussian-splatting": (1.92, 4.15, 2.60),
    "ceo-tycoon": (5.73, 1.4, 2.26),
}
SOFTWARE_ANCHORS = {
    "full-stack-development": (-5.10, 2.86, 2.75),
    "gaming": (0, 3.30, 2.62),
    "startup": (5.10, 2.86, 2.67),
}


def beam(mesh, material, a, b, radius=0.024):
    mesh.tube(material, [a, b], radius, sides=6)


def loft(mesh, material, sections):
    """Close a consistent family of mitered fabrication sections."""
    count = len(sections[0])
    vertices = [point for section in sections for point in section]
    faces = [tuple(range(count)), tuple(reversed(range(len(vertices) - count, len(vertices))))]
    for level in range(len(sections) - 1):
        offset = level * count
        for edge in range(count):
            next_edge = (edge + 1) % count
            faces.append((offset + next_edge, offset + edge,
                          offset + count + edge, offset + count + next_edge))
    mesh.add(material, vertices, faces)


def tile_floor(mesh, width, rear):
    depth = rear - FRONT
    mesh.box("dark", (0, FRONT + depth * 0.5, FLOOR - 0.041), (width, depth, 0.067))
    rows = 7
    pitch_y = depth / rows
    for row in range(rows):
        joints = [-width * 0.5]
        joints += [-width * 0.5 + 1.9 + grid * 2.3 + (row % 2) * 1.15
                   for grid in range(9)
                   if -width * 0.5 + 1.9 + grid * 2.3 + (row % 2) * 1.15 < width * 0.5 - 0.16]
        joints.append(width * 0.5)
        for left, right in zip(joints, joints[1:]):
            mesh.box("basalt", ((left + right) * 0.5, FRONT + pitch_y * (row + 0.5), FLOOR - 0.024),
                     (right - left - 0.011, pitch_y - 0.011, 0.048))


def curtain(mesh, x_positions, heights):
    for index, (left, right) in enumerate(zip(x_positions, x_positions[1:])):
        bottom = 3.60 if left >= -1.76 and right <= 1.76 else FLOOR + 0.015
        corners = [(left, FRONT, bottom), (right, FRONT, bottom),
                   (right, FRONT, heights[index + 1]), (left, FRONT, heights[index])]
        mesh.add("glass", corners, [(0, 1, 2, 3)])
    for x, top in zip(x_positions, heights):
        bottom = 3.60 if -1.71 < x < 1.71 else FLOOR
        mesh.box("track", (x, FRONT - 0.015, (top + bottom) / 2), (0.054, 0.118, top - bottom))
    for x in (-1.76, 1.76):
        mesh.box("track", (x, FRONT - 0.025, 1.97), (0.165, 0.22, 3.22))
        mesh.box("warm", (x, FRONT - 0.142, 1.97), (0.017, 0.012, 3.13))
    mesh.box("track", (0, FRONT, 3.58), (3.68, 0.20, 0.17))
    mesh.box("warm", (0, FRONT - 0.105, 3.555), (3.35, 0.012, 0.018))
    mesh.box("brass", (0, FRONT - 0.10, FLOOR - 0.005), (3.6, 0.44, 0.032))


def facade_title(mesh, title, subtitle, center_x, height, width):
    depth = FRONT - 0.106
    mesh.box("track", (center_x, depth, height), (width, 0.15, 0.94))
    mesh.box("brass", (center_x, depth - 0.079, height - 0.37), (width - 0.27, 0.009, 0.015))
    mesh.lettering("sign", title, (center_x, depth - 0.082, height + 0.007), 0.31,
                   spacing=1.10, depth=0.009, align="CENTER")
    mesh.lettering("sign", subtitle, (center_x, depth - 0.082, height - 0.201), 0.101,
                   spacing=1.24, depth=0.002, align="CENTER")


def base_envelope(mesh, width, rear):
    platform = octagon((0, (rear - 6.20) / 2), width, rear + 6.2, 0.39)
    mesh.slab("concrete", platform, -0.045, FLOOR - 0.014)
    mesh.box("track", (0, -6.09, 0.12), (min(width - 1, 13.2), 0.062, 0.054))
    mesh.box("warm", (0, -6.129, 0.12), (min(width - 1, 12.9), 0.022, 0.019))


def fold_position(x, depth, z):
    fraction = (depth + 6.23) / 12.77
    return (x + fraction * (0.28 - x * 0.052),
            depth + fraction * (x / 9) * 0.36,
            z - fraction * (z - 0.34) * 0.17 + fraction * (max(0, -x) / 9) * 0.24)


def graphics_exterior(mesh):
    base_envelope(mesh, 19.12, 6.75)
    # A single bent structural plate thins as it projects from its angled concrete root.
    # The offset rear crest creates a folded, three-dimensional silhouette when viewed overhead.
    cross = [(-10.63, 0.34), (-9.05, 0.34), (-6.85, 4.85), (-5.45, 5.88),
             (6.83, 6.53), (10.41, 5.95), (10.91, 6.58), (7.52, 7.72),
             (-5.72, 7.07), (-7.93, 5.43)]
    bays = (-6.23, -5.29, -2.95, -0.60, 1.78, 4.14, 6.54)
    for index, (near, far) in enumerate(zip(bays, bays[1:])):
        sections = []
        for depth in (near, far if index == len(bays) - 2 else far - 0.021):
            sections.append([fold_position(x, depth, z) for x, z in cross])
        loft(mesh, "concrete", sections)
    for index in range(1, 6):
        a, b = cross[index], cross[index + 1]
        beam(mesh, "track", (a[0], -6.246, a[1] + 0.045), (b[0], -6.246, b[1] + 0.045), 0.048)
        beam(mesh, "warm", (a[0], -6.265, a[1] + 0.037), (b[0], -6.265, b[1] + 0.037), 0.015)
    # Standing-seam technical cover follows the roof fold and tapers toward the rain lip.
    ridge = [(-4.54, -3.82), (-2.93, -4.05), (1.63, -1.66), (5.23, 3.86),
             (3.16, 4.41), (-0.29, -0.20)]
    def cover_point(x, depth, rise):
        return fold_position(x, depth, 7.07 + (x + 5.72) / 13.24 * 0.65 + rise)

    cover = [cover_point(x, depth, 0.10) for x, depth in ridge]
    mesh.add("track", cover, [tuple(range(len(cover)))])
    mesh.tube("track", cover, 0.064, sides=6, closed=True)
    mesh.tube("dark", [cover_point(x, depth, 0.072) for x, depth in ridge],
              0.064, sides=6, closed=True)
    for index in range(5):
        start = (-4.17 + index * 0.36, -3.54 - index * 0.07)
        finish = (3.03 + index * 0.39, 4.03 - index * 0.09)
        beam(mesh, "brass_dark", cover_point(*start, 0.117), cover_point(*finish, 0.117), 0.013)
    # The setback glazing runs under the asymmetrical folded plate.
    xs = (-8.65, -7.12, -5.22, -3.50, -1.76, 0, 1.76, 3.5, 5.23, 7.02, 8.69)
    heights = (1.41, 4.28, 5.80, 5.87, 5.96, 6.05, 6.15, 6.24, 6.32, 6.39, 6.15)
    curtain(mesh, xs, heights)
    facade_title(mesh, "GRAPHICS & GAME STUDIO", "REAL-TIME RENDERING AND INTERACTIVE WORLDS", -0.64, 4.33, 7.46)
    # Deep side bays and a tiled rain-screen close the rear of the volume.
    for index in range(10):
        x = -8.71 + 1.88 * index
        height = 2.52 if index == 0 else 4.78 if index < 2 else 5.38
        mesh.box("dark", (x, 6.24, (height + 0.34) * 0.5), (1.862, 0.38, height - 0.34))
    side_bays = (FRONT, -3.76, -1.92, -0.08, 1.76, 3.60, 5.44, 6.22)
    for near, far in zip(side_bays, side_bays[1:]):
        mesh.box("track", (8.63, far, 2.79), (0.13, 0.068, 4.89))
        mesh.add("glass", [(8.64, near, 0.36), (8.64, far, 0.36),
                            (8.64, far, 5.1), (8.64, near, 5.1)], [(0, 1, 2, 3)])
    mesh.box("track", (8.58, 0.36, 5.285), (0.25, 12.04, 0.31))
    mesh.box("warm", (8.73, 0.25, 5.19), (0.018, 11.7, 0.022))
    for depth in (-3.9, -0.75, 2.4, 5.47):
        beam(mesh, "track", (8.48, depth, 0.37), (8.05, depth + 0.35, 5.18), 0.085)
    # Cove geometry is legible through glazing even when the gallery interior is unloaded.
    for y, z in ((-3.05, 5.33), (0.38, 5.47), (3.94, 5.51)):
        mesh.box("track", (0.28, y, z + 0.07), (12.9, 0.19, 0.22))
        mesh.box("warm", (0.28, y, z - 0.053), (12.58, 0.043, 0.021))


def software_exterior(mesh):
    base_envelope(mesh, 20.67, 7.08)
    # Two tall stair and equipment cores anchor the staggered spans.
    core_profiles = [(-10.20, -7.48, -2.02, 6.66, 6.29), (6.78, 9.82, -0.44, 6.69, 8.32)]
    for left, right, near, far, top in core_profiles:
        center_x = (left + right) * 0.5
        center_y = (near + far) * 0.5
        mesh.slab("concrete", octagon((center_x, center_y), right - left, far - near, 0.20), 0.36, top - 0.09)
        mesh.slab("track", octagon((center_x, center_y), right - left + 0.08, far - near + 0.08, 0.22),
                  top - 0.09, top + 0.010)
        mesh.slab("dark", octagon((center_x, center_y), right - left - 0.40, far - near - 0.40, 0.20),
                  top + 0.006, top + 0.16)
        for index in range(4):
            x = left + 0.44 + index * ((right - left - 0.64) / 4)
            mesh.box("track", (x, near - 0.045, (top + 0.61) * 0.5),
                     (0.115, 0.141, top - 0.61))
            mesh.box("warm", (x + 0.031, near - 0.119, (top + 0.70) * 0.5),
                     (0.021, 0.015, top - 0.89))
        for height in (top - 0.37, 3.17):
            mesh.box("track", (center_x, far - 0.005, height), (right - left - 0.38, 0.035, 0.032))
    # A generous central window wall is split by a pair of offset horizontal beams.
    xs = (-8.56, -6.75, -4.95, -3.25, -1.76, 0, 1.76, 3.52, 5.27, 6.92, 8.43)
    curtain(mesh, xs, [4.84] * len(xs))
    facade_title(mesh, "SOFTWARE & SYSTEMS", "ARCHITECTURE AND PROFESSIONAL PRACTICE", 0.0, 4.27, 7.36)
    main = octagon((-0.14, -0.76), 18.1, 10.92, 0.49)
    recess = octagon((-0.27, -0.56), 17.53, 10.49, 0.40)
    mesh.slab("track", main, 4.80, 4.97)
    mesh.slab("concrete", main, 4.99, 5.56)
    mesh.slab("track", recess, 5.56, 5.68)
    mesh.slab("dark", recess, 5.68, 5.73)
    mesh.box("warm", (0, -6.173, 4.985), (16.92, 0.015, 0.023))
    truss = octagon((0.78, 3.27), 13.59, 6.35, 0.56)
    mesh.slab("dark", truss, 5.70, 6.39)
    mesh.slab("concrete", truss, 6.39, 6.96)
    mesh.slab("track", octagon((0.78, 3.27), 13.30, 6.05, 0.51), 6.96, 7.04)
    for x in (-4.81, -3.29, -1.76, -0.24, 1.29, 2.81, 4.33):
        mesh.box("track", (x, -0.024, 6.118), (0.078, 0.092, 0.61))
    for x in (-5.6, 5.72):
        mesh.box("concrete", (x, 6.47, 2.71), (2.85, 0.42, 4.71))
    # A stacked service deck has a shadow reveal, ventilator fins, and a panelized walking surface.
    for row in range(5):
        for col in range(10):
            x = -7.81 + col * 1.67
            y = -5.38 + row * 1.08
            mesh.box("graphite", (x, y, 5.75), (1.63, 1.033, 0.035))
    mesh.slab("track", octagon((0.28, -2.30), 7.6, 1.57, 0.21), 5.76, 5.87)
    mesh.slab("dark", octagon((0.28, -2.30), 7.22, 1.31, 0.18), 5.87, 5.89)
    for index in range(19):
        mesh.box("track", (-3.11 + index * 0.375, -2.30, 5.93), (0.084, 1.21, 0.13))
    mesh.box("dark", (0, 6.63, 2.77), (17.61, 0.25, 4.84))
    side_bays = (FRONT, -4.1, -2.85, -1.6, -0.35, 0.90, 2.15, 3.4, 4.65, 6.26)
    for near, far in zip(side_bays, side_bays[1:]):
        for side in (-1, 1):
            x = side * 8.44
            mesh.box("track", (x, far, 2.62), (0.105, 0.060, 4.64))
            mesh.add("glass", [(x, near, 0.36), (x, far, 0.36),
                               (x, far, 4.77), (x, near, 4.77)],
                     [(0, 1, 2, 3)] if side > 0 else [(3, 2, 1, 0)])
    for y in (-3.55, -0.05, 3.50):
        mesh.box("track", (0, y, 4.56), (14.4, 0.13, 0.15))
        mesh.box("warm", (0, y, 4.48), (13.98, 0.023, 0.022))


def plinth(mesh, center, width, depth, title):
    x, y = center
    footprint = octagon(center, width, depth, 0.24)
    mesh.slab("dark", octagon(center, width - 0.12, depth - 0.12, 0.20), FLOOR, 0.44)
    mesh.slab("warm", octagon(center, width - 0.11, depth - 0.11, 0.20), 0.44, 0.454)
    mesh.slab("track", footprint, 0.454, 1.03)
    mesh.slab("brass", octagon(center, width + 0.025, depth + 0.025, 0.242), 1.03, 1.057)
    mesh.slab("graphite", octagon(center, width - 0.06, depth - 0.06, 0.23), 1.057, 1.091)
    mesh.lettering("sign", title, (x, y - depth / 2 - 0.006, 0.68), 0.157,
                   spacing=1.14, depth=0.0035, align="CENTER")
    for side in (-1, 1):
        beam(mesh, "brass_dark", (x + side * (width / 2 - 0.19), y - depth / 2 + 0.23, 1.094),
             (x + side * (width / 2 - 0.19), y + depth / 2 - 0.23, 1.094), 0.008)


def terrain_relief(mesh, center, dimensions, rows, cols, height, seed, finish_a, finish_b):
    x, y, z = center
    width, depth = dimensions
    rng = random.Random(seed)
    vertices = []
    for row in range(rows + 1):
        j = row / rows
        for col in range(cols + 1):
            i = col / cols
            ridge = math.exp(-((i - 0.50 - j * 0.13) / 0.28) ** 2)
            edge = (math.sin(j * math.pi) * math.sin(i * math.pi)) ** 0.50
            elevation = z + height * edge * (0.08 + 0.73 * ridge + rng.uniform(-0.09, 0.19))
            vertices.append((x + width * (i - 0.5), y + depth * (j - 0.5), elevation))
    chips = ([], [])
    for row in range(rows):
        for col in range(cols):
            start = row * (cols + 1) + col
            up = start + cols + 1
            chips[rng.random() < 0.29].append((start, start + 1, up + 1))
            chips[rng.random() < 0.29].append((start, up + 1, up))
    for key, polygons in zip((finish_a, finish_b), chips):
        mesh.add(key, vertices, polygons)


def teknosa_display(mesh):
    x, y, _ = GRAPHICS_ANCHORS["teknosa"]
    plinth(mesh, (x, y), 3.75, 2.48, "TEKNOSA VIRTUAL WORLD")
    # Four partitioned frames refer to four connected worlds. Their etched patterns
    # are a physical interpretation of the architecture of the project.
    for index in range(4):
        px = x - 1.20 + 0.8 * index
        py = y + 0.10 - (0.16 if index in (1, 2) else 0)
        mesh.box("track", (px, py + 0.05, 1.38), (0.12, 0.18, 0.59))
        mesh.box("brass", (px, py, 1.81), (0.66, 0.076, 0.79))
        mesh.box("track", (px, py - 0.039, 1.81), (0.611, 0.026, 0.742))
        mesh.box("enamel", (px, py - 0.053, 1.81), (0.579, 0.009, 0.712))
        for line in range(3):
            base = 1.61 + line * 0.125
            points = [(px - 0.24 + i * 0.061, py - 0.063,
                       base + 0.038 * math.sin(i * 0.78 + line * 0.53 + index * 1.2))
                      for i in range(9)]
            mesh.tube("mint" if line == 1 else "ink", points, 0.008, sides=5)
        for dot in range(4):
            mesh.box("ink", (px - 0.23 + dot * 0.15, py - 0.062, 1.52), (0.016, 0.004, 0.026))
    mesh.box("brass_dark", (x, y + 0.38, 1.13), (2.90, 0.23, 0.07))


def frostline_display(mesh):
    x, y, _ = GRAPHICS_ANCHORS["frostline"]
    plinth(mesh, (x, y), 3.22, 2.13, "FROSTLINE")
    for index in range(4):
        mesh.slab("graphite" if index % 2 == 0 else "brass_dark",
                  octagon((x, y), 2.75 - index * 0.12, 1.62 - index * 0.093, 0.21),
                  1.095 + 0.041 * index, 1.133 + 0.041 * index)
    terrain_relief(mesh, (x, y, 1.25), (2.43, 1.38), 8, 13, 0.89, 241, "ivory", "enamel")
    for offset in (-0.56, 0.55):
        beam(mesh, "track", (x + offset, y + 0.48, 1.26), (x + offset, y + 0.48, 2.22), 0.016)
    mesh.box("track", (x, y + 0.49, 2.22), (1.26, 0.055, 0.057))
    mesh.box("white", (x, y + 0.44, 2.213), (1.12, 0.017, 0.026))


def pebble(mesh, material, center, size):
    x, y, z = center
    a, b, c = size
    vertices = [(x + a, y, z), (x, y + b, z), (x - a, y, z), (x, y - b, z),
                (x, y, z + c), (x, y, z - c)]
    faces = [(index, (index + 1) % 4, 4) for index in range(4)]
    faces += [((index + 1) % 4, index, 5) for index in range(4)]
    mesh.add(material, vertices, faces)


def gaussian_display(mesh):
    x, y, _ = GRAPHICS_ANCHORS["gaussian-splatting"]
    plinth(mesh, (x, y), 3.31, 2.15, "GAUSSIAN SPLATTING")
    # An arch resolves from dense physical point samples on a thin instrument frame.
    # It is deliberately an abstract gallery object, so it cannot be mistaken for project media.
    ring = [
        (x + 0.77 * math.cos(i * math.pi / 30), y + 0.24,
         1.71 + 0.69 * math.sin(i * math.pi / 30))
        for i in range(31)
    ]
    contour = [(x + 0.77, y + 0.24, 1.10), *ring, (x - 0.77, y + 0.24, 1.10)]
    mesh.tube("brass_dark", contour, 0.026, sides=8)
    rng = random.Random(3340)
    for index in range(480):
        theta = rng.uniform(0, math.pi)
        spread = rng.uniform(0.015, 0.14) if index < 365 else rng.uniform(0.12, 0.43)
        radial = 0.76 + spread * (1 if index % 2 else -1)
        px = x + radial * math.cos(theta) + rng.uniform(-0.041, 0.041)
        py = y + rng.uniform(-0.39, 0.46)
        pz = 1.42 + (0.55 + spread) * math.sin(theta) + rng.uniform(-0.063, 0.063)
        size = rng.uniform(0.012, 0.031) * (0.65 if index > 400 else 1)
        pebble(mesh, ("mint", "ivory", "brass", "enamel")[index % 4],
               (px, py, pz), (size * 1.12, size * 0.67, size * 0.89))
    for side in (-1, 1):
        mesh.box("track", (x + side * 1.05, y + 0.25, 1.72), (0.066, 0.066, 1.26))
    mesh.box("white", (x, y + 0.25, 2.32), (2.12, 0.038, 0.021))


def ceo_display(mesh):
    x, y, _ = GRAPHICS_ANCHORS["ceo-tycoon"]
    plinth(mesh, (x, y), 3.78, 2.52, "CEO TYCOON")
    # A brass-and-porcelain city block sets an architectural scale for this game exhibit.
    mesh.slab("brass_dark", octagon((x, y), 2.98, 1.74, 0.22), 1.092, 1.168)
    mesh.slab("track", octagon((x, y), 2.91, 1.67, 0.21), 1.168, 1.195)
    blocks = [(-0.93, -0.31, 0.45, 0.46, 0.51), (-0.14, -0.34, 0.68, 0.47, 0.83),
              (0.84, -0.31, 0.52, 0.51, 0.54), (-0.95, 0.41, 0.60, 0.51, 0.72),
              (-0.09, 0.39, 0.54, 0.62, 1.04), (0.85, 0.37, 0.72, 0.50, 0.69)]
    for index, (dx, dy, width, depth, height) in enumerate(blocks):
        cx, cy = x + dx, y + dy
        mesh.box("ivory" if index == 4 else "enamel", (cx, cy, 1.195 + height / 2),
                 (width, depth, height))
        mesh.box("brass", (cx, cy, 1.2 + height), (width + 0.022, depth + 0.022, 0.034))
        for level in range(1, round(height / 0.126)):
            top = 1.20 + level * 0.126
            mesh.box("graphite", (cx, cy - depth * 0.5 - 0.002, top), (width, 0.012, 0.016))
            for pos in (-width * 0.32, 0, width * 0.32):
                mesh.box("mint" if (level + index) % 4 == 0 else "ink",
                         (cx + pos, cy - depth * 0.5 - 0.008, top + 0.05),
                         (width * 0.16, 0.012, 0.045))
        mesh.box("track", (cx, cy, 1.235 + height), (width * 0.56, depth * 0.62, 0.04))
    mesh.box("brass", (x, y + 0.03, 1.197), (2.72, 0.037, 0.011))


def graphics_interior(mesh):
    tile_floor(mesh, 17.39, 6.24)
    # A suspended faceted reflector runs underneath the long fold for wayfinding and wash.
    points = [(-6.85, -0.70, 4.14), (-3.70, 0.11, 4.42), (0, 1.75, 4.63),
              (4.60, 2.15, 4.30), (7.22, 4.20, 3.91)]
    mesh.tube("track", points, 0.099, sides=8)
    mesh.tube("white", [(x, y, z - 0.095) for x, y, z in points], 0.031, sides=8)
    for x, y, z in (points[0], points[1], points[3], points[4]):
        beam(mesh, "track", (x, y, z + 0.03), (x, y, 5.27 + 0.07 * x), 0.014)
    # Split charcoal baffles leave a visible structural rhythm instead of a plain blank wall.
    mesh.box("dark", (0, 6.08, 2.72), (16.0, 0.27, 4.74))
    for index in range(17):
        x = -7.62 + index * 0.95
        lean = 0.28
        section = [(x - 0.42, 0.46), (x + 0.42, 0.46),
                   (x + 0.42 + lean, 4.98), (x - 0.42 + lean, 4.98)]
        mesh.profile("graphite", section, 5.67 + (index % 3) * 0.10, 6.04)
        if index in (2, 7, 10, 15):
            beam(mesh, "warm", (x - 0.37, 5.626, 0.52), (x - 0.09, 5.626, 4.94), 0.016)
    mesh.box("track", (0, 5.63, 3.26), (9.10, 0.14, 1.17))
    mesh.lettering("sign", "GRAPHICS & GAME STUDIO", (0, 5.548, 3.32), 0.36,
                   spacing=1.13, depth=0.008, align="CENTER")
    mesh.lettering("ink", "REAL-TIME GRAPHICS  /  GAME SYSTEMS  /  SCENE RECONSTRUCTION", (0, 5.544, 3.00), 0.117,
                   spacing=1.18, depth=0.002, align="CENTER")
    for px in (-7.32, 7.32):
        mesh.box("brass_dark", (px, -1.3, FLOOR + 0.006), (0.019, 5.32, 0.014))
    teknosa_display(mesh)
    frostline_display(mesh)
    gaussian_display(mesh)
    ceo_display(mesh)


def full_stack_display(mesh):
    x, y, _ = SOFTWARE_ANCHORS["full-stack-development"]
    plinth(mesh, (x, y), 4.48, 2.75, "FULL-STACK DEVELOPMENT")
    # Layered machined chassis expose what reads as internal bus and routing hardware.
    for index in range(3):
        px = x - 1.43 + index * 1.43
        near = y - 0.31 + index * 0.19
        height = (0.84, 1.36, 1.03)[index]
        mesh.slab("brass_dark", octagon((px, near), 1.23, 1.50, 0.18), 1.093, 1.17)
        mesh.slab("track", octagon((px, near), 1.17, 1.41, 0.16), 1.17, 1.18 + height)
        mesh.box("enamel", (px, near - 0.717, 1.26 + height / 2), (0.84, 0.047, height - 0.22))
        for slot in range(5):
            z = 1.33 + slot * (height - 0.27) / 5
            mesh.box("brass", (px, near - 0.744, z), (0.79, 0.022, 0.026))
            mesh.box("mint" if slot % 3 == 0 else "ink", (px + 0.34, near - 0.758, z + 0.05),
                     (0.038, 0.018, 0.028))
        for slot in range(8):
            mesh.box("brass_dark", (px, near - 0.44 + slot * 0.117, 1.180 + height),
                     (0.75, 0.031, 0.028))
        for side in (-1, 1):
            for port in range(3):
                px_shifted = px + side * (0.60 + 0.09 * port)
                height_routed = 1.18 + 0.12 * port
                points = [(px + side * 0.44, near + 0.09 + 0.12 * port, 1.37 + 0.074 * port),
                          (px_shifted, near + 0.09 + 0.12 * port, height_routed),
                          (px_shifted, y + 0.79, height_routed),
                          (px, y + 0.97, 1.14)]
                mesh.tube("brass" if port % 2 == 0 else "graphite", points, 0.021, sides=8)
    mesh.box("track", (x, y + 0.97, 1.137), (3.92, 0.16, 0.087))
    mesh.box("warm", (x, y + 0.891, 1.147), (3.77, 0.015, 0.015))


def gaming_display(mesh):
    x, y, _ = SOFTWARE_ANCHORS["gaming"]
    plinth(mesh, (x, y), 4.42, 2.75, "GAMING")
    # Two test benches frame a small blockout with stepped platforms and a route ribbon.
    for side in (-1, 1):
        px = x + side * 1.26
        mesh.slab("dark", octagon((px, y + 0.54), 1.70, 0.77, 0.11), 1.092, 1.17)
        mesh.box("track", (px, y + 0.62, 1.40), (0.20, 0.19, 0.47))
        mesh.box("brass_dark", (px, y + 0.57, 1.97), (1.78, 0.16, 0.99))
        mesh.box("enamel", (px, y + 0.483, 1.97), (1.66, 0.025, 0.87))
        for index in range(4):
            tick_x = px - 0.57 + index * 0.34
            mesh.box("track", (tick_x, y + 0.466, 1.97), (0.016, 0.012, 0.55))
        for index in range(3):
            tick_z = 1.73 + index * 0.22
            mesh.box("track", (px, y + 0.466, tick_z), (1.36, 0.012, 0.016))
        trace = [
            (px - 0.68, y + 0.45, 1.80),
            (px - 0.36, y + 0.45, 2.05),
            (px - 0.06, y + 0.45, 1.92 + 0.08 * side),
            (px + 0.26, y + 0.45, 2.13 - 0.04 * side),
            (px + 0.65, y + 0.45, 2.01 + 0.09 * side),
        ]
        mesh.tube("mint" if side == -1 else "warm", trace, 0.017, sides=6)
    mesh.slab("brass_dark", octagon((x, y - 0.47), 3.90, 1.37, 0.18), 1.094, 1.14)
    mesh.slab("track", octagon((x, y - 0.47), 3.81, 1.27, 0.17), 1.14, 1.182)
    for dx, dy, width, depth, height in (
        (-1.34, -0.53, 0.78, 0.72, 1.40),
        (-0.46, -0.23, 0.92, 0.52, 1.58),
        (0.38, -0.52, 0.77, 0.69, 1.40),
        (1.26, -0.29, 0.75, 0.61, 1.69),
    ):
        outline = octagon((x + dx, y + dy), width, depth, 0.09)
        mesh.slab("enamel", outline, 1.18, height - 0.028)
        mesh.slab("ivory", outline, height - 0.028, height)
    ribbon = [(x - 1.53, y - 0.77, 1.434), (x - 0.50, y - 0.38, 1.594),
              (x + 0.40, y - 0.63, 1.424), (x + 1.28, y - 0.47, 1.711)]
    mesh.tube("warm", ribbon, 0.019, sides=6)


def startup_display(mesh):
    x, y, _ = SOFTWARE_ANCHORS["startup"]
    plinth(mesh, (x, y), 4.44, 2.75, "STARTUP")
    # Open rooms and a raised tracking path suggest an architectural tour.
    mesh.slab("brass_dark", octagon((x, y), 3.93, 1.92, 0.17), 1.092, 1.165)
    mesh.slab("concrete", octagon((x, y), 3.79, 1.78, 0.16), 1.166, 1.233)
    for left, right in ((-1.70, -0.61), (-0.57, 0.56), (0.60, 1.70)):
        mid = (left + right) * 0.5
        mesh.box("graphite", (x + mid, y + 0.707, 1.47), (right - left, 0.073, 0.47))
        mesh.box("enamel", (x + mid, y + 0.665, 1.687), (right - left - 0.08, 0.035, 0.052))
        mesh.box("track", (x + left, y + 0.32, 1.45), (0.068, 0.77, 0.43))
        mesh.box("ivory", (x + mid - 0.06, y + 0.32, 1.342), (0.54, 0.30, 0.21))
    mesh.box("track", (x + 1.70, y + 0.32, 1.45), (0.068, 0.77, 0.43))
    route = [(x - 1.56, y - 0.57, 1.36), (x - 1.16, y - 0.26, 1.40),
             (x - 0.21, y - 0.33, 1.54), (x + 0.42, y - 0.15, 1.70),
             (x + 1.15, y - 0.24, 1.85), (x + 1.51, y + 0.38, 1.91)]
    mesh.tube("brass", route, 0.025, sides=8)
    for px, py, pz in route[1::2]:
        beam(mesh, "track", (px, py, 1.24), (px, py, pz), 0.019)
        pebble(mesh, "mint", (px, py, pz), (0.077, 0.077, 0.077))


def software_interior(mesh):
    tile_floor(mesh, 16.92, 6.47)
    # Laminated service ribs create a quieter, ordered room compared with the folded studio.
    for index in range(11):
        x = -7.61 + 1.52 * index
        mesh.box("graphite", (x, 0.18, 4.461), (0.18, 11.33, 0.34))
        if index % 3 == 1:
            mesh.box("white", (x - 0.053, 0.21, 4.276), (0.027, 11.06, 0.022))
    mesh.box("dark", (0, 6.24, 2.48), (16.94, 0.37, 4.25))
    for index in range(15):
        x = (index - 7) * 1.085
        mesh.box("concrete", (x, 5.986, 2.45), (1.065, 0.29, 4.13))
    for project, label, subtitle, size in (
        ("full-stack-development", "FULL-STACK DEVELOPMENT", "KOÇFINANS  /  TRENDYOL", 0.28),
        ("gaming", "GAMING", "MAGNOLIA GAMES  /  FROSTLINE GAMES  /  DIGIVEGA", 0.34),
        ("startup", "STARTUP", "CLEARFRAME", 0.34),
    ):
        center = SOFTWARE_ANCHORS[project][0]
        mesh.box("dark", (center, 5.765, 3.17), (4.70, 0.18, 1.25))
        mesh.lettering("sign", label, (center, 5.671, 3.24), size,
                       spacing=1.17, depth=0.007, align="CENTER")
        mesh.lettering("ink", subtitle, (center, 5.670, 2.913), 0.115,
                       spacing=1.15, depth=0.003, align="CENTER")
        mesh.box("brass", (center, 5.665, 2.708), (4.37, 0.026, 0.020))
    for x in (-7.78, -2.55, 2.55, 7.78):
        mesh.box("track", (x, 5.72, 2.45), (0.18, 0.60, 4.10))
        mesh.box("warm", (x + 0.058, 5.408, 2.44), (0.014, 0.018, 4.03))
    for x in (-7.5, 7.5):
        mesh.box("dark", (x, -1.17, 0.59), (0.74, 3.3, 0.47))
        mesh.box("track", (x, -1.17, 0.88), (0.77, 3.41, 0.16))
        mesh.box("brass_dark", (x, -1.17, 0.796), (0.748, 3.38, 0.026))
    full_stack_display(mesh)
    gaming_display(mesh)
    startup_display(mesh)


def marker(name, position):
    obj = bpy.data.objects.new(name, None)
    obj.location = position
    bpy.context.collection.objects.link(obj)


def write_model(path, objects):
    for obj in bpy.context.scene.objects:
        obj.select_set(obj in objects)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_yup=True,
                             use_selection=True, export_lights=False, export_cameras=False,
                             export_animations=False)


def preview_world():
    world = bpy.data.worlds.new("Pavilion blue-hour studio")
    bpy.context.scene.world = world
    if not world.node_tree:
        world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    background = nodes.get("Background")
    background.inputs["Color"].default_value = (0.145, 0.225, 0.385, 1.0)
    background.inputs["Strength"].default_value = 0.20
    panorama = SCRIPT_DIR.parents[1] / "public/assets/glasshouse-sunset.hdr"
    if panorama.exists():
        environment = nodes.new("ShaderNodeTexEnvironment")
        environment.image = bpy.data.images.load(str(panorama), check_existing=True)
        links.new(environment.outputs["Color"], background.inputs["Color"])
    camera_background = nodes.new("ShaderNodeBackground")
    camera_background.inputs["Color"].default_value = (0.048, 0.073, 0.12, 1)
    camera_ray = nodes.new("ShaderNodeLightPath").outputs["Is Camera Ray"]
    mix = nodes.new("ShaderNodeMixShader")
    links.new(camera_ray, mix.inputs[0])
    links.new(background.outputs["Background"], mix.inputs[1])
    links.new(camera_background.outputs["Background"], mix.inputs[2])
    links.new(mix.outputs["Shader"], nodes.get("World Output").inputs["Surface"])


def render_previews(slug, palette, directory, fast):
    directory.mkdir(parents=True, exist_ok=True)
    preview_world()
    backdrop = GalleryMesh({"dark": palette["dark"]})
    backdrop.box("dark", (0, 0.1, -0.30), (400, 400, 0.48))
    backdrop.build()
    # Preview-only lighting is physical and independent of the site's lighting tiers.
    area("Blue-hour front fill", (-13, -15, 13), (0, 0, 2.2), 7600, 11,
         (0.59, 0.74, 1), width=14.5)
    area("Late warm rim", (15, 4, 13), (0, 0, 4.55), 4100, 7.9, (1.0, 0.73, 0.48))
    area("Entrance bounce", (0, -7.4, 1.39), (0, -5.7, 3.2), 150, 2.8, (1, 0.67, 0.38))
    area("Interior warm gallery wash", (0, 0.72, 4.27), (0, 3.1, 1.0), 730, 4.8,
         (1, 0.68, 0.44), width=10.0)
    for x in (-5.25, 5.25):
        area("Warm left/right edge", (x, -0.24, 4.12), (x * 0.81, 1.7, 1.22), 470, 2.7,
             (1, 0.77, 0.52))
    area("Soft backdrop wash", (0, 4.2, 4.26), (0, 6, 2.3), 315, 1.4,
         (1, 0.68, 0.43), width=8.7)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 10 if fast else 36
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transparent_max_bounces = 8
    scene.render.resolution_x = 1024 if fast else 1480
    scene.render.resolution_y = 640 if fast else 925
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    camera = bpy.data.objects.new("Pavilion art-review camera", bpy.data.cameras.new("Pavilion lens"))
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    views = [
        ("exterior", (17.4, -24.8, 11.3), (0, 0, 3.2), 41),
        ("interior", (0.0, -5.20, 2.42), (0, 2.58, 2.18), 15.8 if slug == "graphics" else 20),
        ("exhibit", (0.0, 0.08, 2.23), (1.92, 4.15, 1.74), 36) if slug == "graphics"
        else ("exhibit", (-1.35, -0.74, 2.28), (-5.10, 2.86, 1.84), 32),
    ]
    for view, origin, target, focal_length in views:
        camera.location = origin
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = focal_length
        scene.render.filepath = str(directory / f"district-{slug}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


PAVILIONS = {
    "graphics": (graphics_exterior, graphics_interior, GRAPHICS_ANCHORS),
    "software": (software_exterior, software_interior, SOFTWARE_ANCHORS),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--preview-dir", type=Path)
    parser.add_argument("--only", choices=PAVILIONS)
    parser.add_argument("--fast", action="store_true", help="Render shorter initial study previews.")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    args.output_dir.mkdir(parents=True, exist_ok=True)
    palette = build_palette()
    palette["glass"].use_backface_culling = False
    palette["mint"] = finish("Mineral-blue enamel", (0.30, 0.61, 0.70), 0.44, 0.10, glow=0.75)
    for slug, (exterior_builder, interior_builder, anchors) in PAVILIONS.items():
        if args.only and slug != args.only:
            continue
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete(use_global=False)
        for material in palette.values():
            material.name = slug.capitalize() + " | " + material.name.split(" | ")[-1]
        exterior = GalleryMesh(palette)
        exterior_builder(exterior)
        exterior.build()
        marker("ENTRY_" + slug, (0, FRONT, FLOOR))
        exterior_objects = set(bpy.context.scene.objects)
        write_model(args.output_dir / f"district-{slug}-exterior.glb", exterior_objects)
        interior = GalleryMesh(palette)
        interior_builder(interior)
        interior.build()
        for project, coordinates in anchors.items():
            marker("EXHIBIT_" + project, coordinates)
        interior_objects = set(bpy.context.scene.objects) - exterior_objects
        write_model(args.output_dir / f"district-{slug}-interior.glb", interior_objects)
        if args.preview_dir:
            render_previews(slug, palette, args.preview_dir, args.fast)


if __name__ == "__main__":
    main()
