"""Generate the Phase 1 pavilion, its landscape, and three review renders.

Coordinates are Blender meters. The visitor approaches from negative Y.
Run with Blender in background mode; see --help after the argument separator.
"""

import argparse
import math
import random
import struct
import sys
import tempfile
import zlib
from pathlib import Path

import bpy
import numpy as np
from mathutils import Quaternion, Vector


TAU = math.tau
RNG = random.Random(821)
ROOT = Path(__file__).resolve().parents[2]
MESHES = {}


def contract_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "public/assets/exterior.glb")
    parser.add_argument("--previews", type=Path, help="Write three timed Blender previews to this folder")
    parser.add_argument("--preview-size", type=int, default=1400, help="Preview width in pixels")
    parser.add_argument("--campus", action="store_true", help="Use the shared campus landform in the exported GLB")
    parser.add_argument("--render-only", action="store_true", help="Skip GLB export")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])


def linear(hex_color):
    rgb = [int(hex_color[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in rgb)


def write_png(path, pixels):
    """Write an RGB texture with no system Python or external image dependencies."""
    h, w, _ = pixels.shape

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    scanlines = b"".join(b"\0" + row.tobytes() for row in pixels)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(scanlines, 7)) + chunk(b"IEND", b""))


def texture_maps(folder, size=512):
    """Tileable surface variation and relief authored from different frequency bands."""
    rng = np.random.default_rng(103)
    axis = np.arange(size)
    _, yy = np.meshgrid(axis, axis)

    def field(grid):
        values = rng.normal(0, 1, (grid, grid))
        t = axis * grid / size
        floor = np.floor(t).astype(int)
        smooth = t % 1
        smooth = smooth * smooth * (3 - 2 * smooth)
        mix0 = (1 - smooth)[None, :] * values[floor[:, None], floor] + smooth[None, :] * values[floor[:, None], (floor + 1) % grid]
        mix1 = (1 - smooth)[None, :] * values[((floor + 1) % grid)[:, None], floor] + smooth[None, :] * values[((floor + 1) % grid)[:, None], (floor + 1) % grid]
        return mix0 * (1 - smooth)[:, None] + mix1 * smooth[:, None]

    cloudy, details, grain = field(9), field(38), field(120)
    dense_noise = rng.normal(0, 1, (size, size))
    pores = np.maximum(grain - 1.46, 0)
    strata = np.sin((yy + cloudy * 12) * TAU * 7 / size) * 0.42
    value = np.clip(223 + cloudy * 6.2 + details * 4 + grain * 2.7 + dense_noise * 1.5 - pores * 7 + strata * 5, 0, 255)
    albedo = np.repeat(value.astype(np.uint8)[..., None], 3, axis=2)
    height = cloudy * 1.25 + details * .75 + grain * .30 + dense_noise * .11 - pores * .6 + strata * .59
    dx = (np.roll(height, 1, axis=1) - np.roll(height, -1, axis=1)) * .40
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * .40
    normal = np.stack((dx, dy, np.ones_like(height)), axis=2)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    roughness = np.clip(211 + cloudy * 8 + details * 3 + grain * 7, 0, 255).astype(np.uint8)
    payloads = {
        "Mineral aggregate": (albedo, "sRGB"),
        "Mineral relief": (((normal * .5 + .5) * 255).astype(np.uint8), "Non-Color"),
        "Mineral porosity": (np.repeat(roughness[..., None], 3, axis=2), "Non-Color"),
    }
    images = {}
    for name, (pixels, space) in payloads.items():
        path = folder / (name.replace(" ", "-").lower() + ".png")
        write_png(path, pixels)
        image = bpy.data.images.load(str(path))
        image.name = name
        image.colorspace_settings.name = space
        image.pack()
        images[name] = image
    return images


def material(name, tone, roughness=.5, metallic=0, alpha=1, emission=0, maps=None, normal_strength=.40):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*linear(tone), alpha)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = result.diffuse_color
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Alpha"].default_value = alpha
    if alpha < 1:
        result.surface_render_method = "BLENDED"
    if emission:
        shader.inputs["Emission Color"].default_value = (*linear(tone), 1)
        shader.inputs["Emission Strength"].default_value = emission
    if maps:
        nodes = result.node_tree.nodes
        links = result.node_tree.links
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = maps["Mineral aggregate"]
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        mix.inputs[6].default_value = result.diffuse_color
        links.new(tex.outputs["Color"], mix.inputs[7])
        links.new(mix.outputs[2], shader.inputs["Base Color"])
        nor = nodes.new("ShaderNodeTexImage")
        nor.image = maps["Mineral relief"]
        nmap = nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        links.new(nor.outputs["Color"], nmap.inputs["Color"])
        links.new(nmap.outputs["Normal"], shader.inputs["Normal"])
        rough = nodes.new("ShaderNodeTexImage")
        rough.image = maps["Mineral porosity"]
        separate = nodes.new("ShaderNodeSeparateColor")
        links.new(rough.outputs["Color"], separate.inputs[0])
        power = nodes.new("ShaderNodeMath")
        power.operation = "MULTIPLY"
        power.inputs[1].default_value = min(1.18, roughness / .83)
        links.new(separate.outputs["Green"], power.inputs[0])
        links.new(power.outputs[0], shader.inputs["Roughness"])
    return result


def palette(maps):
    return {
        "shell": material("Sandblasted graphite concrete", "696b68", .68, maps=maps, normal_strength=.48),
        "trim": material("Flame-cut gray concrete", "575b58", .69, maps=maps),
        "fascia": material("Honed charcoal basalt", "353938", .54, maps=maps, normal_strength=.51),
        "pave0": material("Silver basalt paving", "626460", .42, maps=maps, normal_strength=.24),
        "pave1": material("Silver basalt paving · cool", "5b5e5d", .40, maps=maps, normal_strength=.27),
        "pave2": material("Silver basalt paving · mottled", "686a64", .48, maps=maps, normal_strength=.30),
        "soffit": material("Warm titanium soffit", "574e43", .33, .62),
        "steel": material("Anodized gunmetal extrusion", "373b3b", .32, .71),
        "bronze": material("Satin champagne bronze", "927751", .23, .75),
        "letter": material("Pale brass lettering", "f5cca1", .29, .44, emission=.27),
        "glass": material("Blue-gray low-iron curtain wall", "9baeb3", .19, .26, alpha=.17),
        "amber": material("Recessed architectural light", "ffc183", .31, emission=3.65),
        "warm_inset": material("Recessed stair-light diffuser", "f8bb82", .42, emission=1.06),
        "warmwall": material("Lit travertine at glazing", "a9815c", .66, maps=maps),
        "earth": material("Moss over granite soil", "343d37", .91, maps=maps, normal_strength=.55),
        "rock0": material("Blue-gray fractured stone", "545d66", .86, maps=maps, normal_strength=.72),
        "rock1": material("Dark basalt fracture", "424a50", .87, maps=maps, normal_strength=.70),
        "rock2": material("Olivine-rich fractured stone", "61645c", .83, maps=maps, normal_strength=.76),
        "bark": material("Weathered pine bark", "50483b", .91),
        "leaf0": material("Pine needle · shade", "303e35", .90),
        "leaf1": material("Pine needle · midtone", "4f5d41", .88),
        "leaf2": material("Pine needle · light", "657256", .86),
    }


class MeshBatch:
    """Accumulate repeated components into one indexed mesh per material in a zone."""

    def __init__(self):
        self.vertices = []
        self.faces = []
        self.smooth = []

    def add(self, points, faces, smooth=False):
        start = len(self.vertices)
        self.vertices.extend(points)
        for face in faces:
            self.faces.append(tuple(start + index for index in face))
            self.smooth.append(smooth)

    def to_object(self, name, surface):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(surface)
        if any(node.type == "TEX_IMAGE" for node in surface.node_tree.nodes):
            layer = mesh.uv_layers.new(name="Surface projection")
            for face in mesh.polygons:
                normal = face.normal
                dominant = max(range(3), key=lambda axis: abs(normal[axis]))
                for loop in face.loop_indices:
                    vert = mesh.vertices[mesh.loops[loop].vertex_index].co
                    if dominant == 0:
                        u, v = vert.y, vert.z
                    elif dominant == 1:
                        u, v = vert.x, vert.z
                    else:
                        u, v = vert.x, vert.y
                    layer.data[loop].uv = (u * .25, v * .25)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        return obj


def batch(mat, zone="Architecture"):
    return MESHES.setdefault((mat, zone), MeshBatch())


def horizontal_prism(points, bottom, top, mat, zone="Architecture"):
    """The planar outline must be counterclockwise viewed from above."""
    n = len(points)
    verts = [(x, y, bottom) for x, y in points] + [(x, y, top) for x, y in points]
    faces = [tuple(reversed(range(n))), tuple(range(n, n * 2))]
    faces += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    batch(mat, zone).add(verts, faces)


def box(cx, cy, cz, width, depth, height, mat, bevel=0, angle=0, zone="Architecture"):
    x, y = width * .5, depth * .5
    if bevel:
        r = min(bevel, x * .4, y * .4)
        footprint = [(-x + r, -y), (x - r, -y), (x, -y + r), (x, y - r), (x - r, y), (-x + r, y), (-x, y - r), (-x, -y + r)]
    else:
        footprint = [(-x, -y), (x, -y), (x, y), (-x, y)]
    c, s = math.cos(angle), math.sin(angle)
    points = [(cx + px * c - py * s, cy + px * s + py * c) for px, py in footprint]
    horizontal_prism(points, cz - height / 2, cz + height / 2, mat, zone)


def tube(a, b, radius, mat, sides=8, end_radius=None, zone="Architecture"):
    start, end = Vector(a), Vector(b)
    tangent = (end - start).normalized()
    basis = tangent.cross(Vector((0, 0, 1)))
    if basis.length < .01:
        basis = tangent.cross(Vector((0, 1, 0)))
    u, v = basis.normalized(), tangent.cross(basis).normalized()
    if end_radius is None:
        end_radius = radius
    directions = [u * math.cos(TAU * i / sides) + v * math.sin(TAU * i / sides) for i in range(sides)]
    vertices = [start + radius * point for point in directions] + [end + end_radius * point for point in directions]
    faces = [(i, (i + 1) % sides, (i + 1) % sides + sides, i + sides) for i in range(sides)]
    faces.extend([tuple(reversed(range(sides))), tuple(range(sides, sides * 2))])
    batch(mat, zone).add(vertices, faces)


def ribbon(path, width, height, mat, zone="Architecture", thickness=.045):
    """Continuous extruded ribbon with offset joins; used for curb stones and luminous reveals."""
    directions = [(Vector(path[i + 1]) - Vector(path[i])).normalized() for i in range(len(path) - 1)]
    vertices = []
    for i, point in enumerate(path):
        tangent = directions[min(i, len(directions) - 1)] if i == 0 else (directions[i - 1] + directions[min(i, len(directions) - 1)]).normalized()
        perpendicular = Vector((-tangent.y, tangent.x))
        p = Vector(point)
        vertices.extend([
            (*p - perpendicular * (width * .5), height - thickness),
            (*p + perpendicular * (width * .5), height - thickness),
            (*p - perpendicular * (width * .5), height),
            (*p + perpendicular * (width * .5), height),
        ])
    faces = [(0, 1, 3, 2), (-1, -2, -4, -3)]
    faces[1] = tuple(len(vertices) + i for i in faces[1])
    for i in range(0, len(vertices) - 4, 4):
        faces.extend([(i, i + 4, i + 5, i + 1), (i + 2, i + 3, i + 7, i + 6), (i, i + 2, i + 6, i + 4), (i + 1, i + 5, i + 7, i + 3)])
    batch(mat, zone).add(vertices, faces)


def annulus(cx, cy, inner, outer, lower, upper, mat, zone="Architecture", segments=112):
    verts = []
    for i in range(segments):
        a = TAU * i / segments
        c, s = math.cos(a), math.sin(a)
        verts.extend([
            (cx + c * inner, cy + s * inner, lower),
            (cx + c * outer, cy + s * outer, lower),
            (cx + c * inner, cy + s * inner, upper),
            (cx + c * outer, cy + s * outer, upper),
        ])
    faces = []
    for i in range(0, len(verts), 4):
        j = (i + 4) % len(verts)
        faces.extend([(i, j, j + 1, i + 1), (i + 2, i + 3, j + 3, j + 2), (i, i + 2, j + 2, j), (i + 1, j + 1, j + 3, i + 3)])
    batch(mat, zone).add(verts, faces)


def disc(cx, cy, radius, bottom, top, mat, zone="Architecture", segments=96):
    points = [(cx + radius * math.cos(i * TAU / segments), cy + radius * math.sin(i * TAU / segments)) for i in range(segments)]
    horizontal_prism(points, bottom, top, mat, zone)


def torus(center, radius, thickness, mat, rotation, zone="Plaza", rings=72, sides=8):
    vertices = []
    q = Quaternion(rotation[0], rotation[1]) if rotation else Quaternion()
    c = Vector(center)
    for i in range(rings):
        a = i * TAU / rings
        for j in range(sides):
            b = j * TAU / sides
            r = radius + thickness * math.cos(b)
            vertices.append(c + q @ Vector((r * math.cos(a), r * math.sin(a), thickness * math.sin(b))))
    faces = []
    for i in range(rings):
        for j in range(sides):
            a, b = i * sides, ((i + 1) % rings) * sides
            k = (j + 1) % sides
            faces.append((a + j, b + j, b + k, a + k))
    batch(mat, zone).add(vertices, faces, smooth=True)


def text_mesh(value, position, size, surface, spacing=1.06):
    curve = bpy.data.curves.new(value, "FONT")
    curve.body = value
    curve.size = size
    curve.space_character = spacing
    curve.extrude = .016
    curve.bevel_depth = .003
    curve.bevel_resolution = 1
    font_candidates = (
        "/System/Library/Fonts/Avenir Next.ttc",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    )
    for candidate in font_candidates:
        if Path(candidate).is_file():
            try:
                curve.font = bpy.data.fonts.load(candidate, check_existing=True)
                break
            except RuntimeError:
                pass
    obj = bpy.data.objects.new(value, curve)
    bpy.context.collection.objects.link(obj)
    obj.rotation_euler = (math.pi / 2, 0, 0)
    obj.location = position
    curve.materials.append(surface)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj.select_set(False)


OUTER = [(-19.25, 1.20), (-18.42, 1.39), (-11.42, 9.93), (-10.49, 10.58),
         (13.56, 12.65), (14.82, 12.41), (15.61, 11.58), (18.85, 1.20)]
INNER = [(-15.91, 1.20), (-15.50, 1.37), (-9.96, 8.61), (-8.93, 9.10),
         (12.48, 10.67), (13.20, 10.40), (13.73, 9.68), (16.08, 1.20)]


def interpolate_height(profile, x):
    for (left, a), (right, b) in zip(profile, profile[1:]):
        if left <= x <= right:
            return a + (b - a) * (x - left) / (right - left)
    return 1.2


def loft_profile(profile, y):
    """Broaden and lower the canopy towards the mountain side of the site."""
    k = max(0, (y + 3.5) / 18.2)
    return [(x * (1 + .040 * k) + .60 * k, y, z - (z - 1.2) * k * .045) for x, z in profile]


def canopy():
    seams = [-5.85, -4.88, -1.73, 1.43, 4.59, 7.75, 10.91, 14.64]
    n = len(OUTER)
    for bay, (y0, y1) in enumerate(zip(seams, seams[1:])):
        vertices = loft_profile(OUTER, y0 + .011) + loft_profile(OUTER, y1 - .011)
        for i in range(n - 1):
            batch("shell" if (bay + i) % 11 else "trim").add(vertices, [(i, i + 1, i + n + 1, i + n)])
        vertices = loft_profile(INNER, y0) + loft_profile(INNER, y1)
        batch("soffit").add(vertices, [(i, i + n, i + n + 1, i + 1) for i in range(n - 1)])
    for y, reverse in [(-5.85, False), (-4.86, True), (14.64, True)]:
        vertices = loft_profile(OUTER, y) + loft_profile(INNER, y)
        faces = [(i, i + n, i + n + 1, i + 1) for i in range(n - 1)]
        batch("shell" if y != -4.86 else "trim").add(vertices, [tuple(reversed(f)) if reverse else f for f in faces])
    for y, r, mat in [(-5.79, .048, "steel"), (-5.68, .023, "amber"), (-5.51, .029, "steel")]:
        for a, b in zip(INNER, INNER[1:]):
            tube((a[0], y, a[1] + .025), (b[0], y, b[1] + .025), r, mat, sides=6)
    for y in seams[2:-1]:
        for a, b in zip(loft_profile(OUTER, y), loft_profile(OUTER, y)[1:]):
            tube(a, b, .022, "fascia", sides=5)
    for k, y in enumerate([-3.10, -.35, 2.40, 5.15, 7.90, 10.65, 13.40]):
        profile = loft_profile(INNER, y)
        for (ax, _, az), (bx, _, bz) in zip(profile, profile[1:]):
            tube((ax, y, az - .10), (bx, y, bz - .10), .105, "steel", sides=4)
            if k % 2 == 0 and az > 8 and bz > 8:
                tube((ax + .4, y - .03, az - .18), (bx - .4, y - .03, bz - .18), .025, "amber", sides=6)
    # Long return fins support the rear curtain wall and brace the ends of the canopy.
    for side in [-1, 1]:
        base = -15.0 if side < 0 else 15.25
        head = -8.4 if side < 0 else 12.72
        for y in [2.4, 5.7, 9.0, 12.3]:
            tube((base, y, 1.20), (head, y, 8.90), .16, "steel", sides=4)
            tube((base + side * .12, y - .105, 1.20), (head + side * .10, y - .105, 8.85), .037, "bronze", sides=6)
    roof_aperture()
    box(0, 14.28, 1.35, 34.3, .82, .30, "trim", bevel=.16)



def roof_aperture():
    """A long dark monitor light gives the roof a defined upper silhouette."""
    outline = [(-5.52, -.84), (7.21, -.84), (8.16, 1.05), (8.16, 10.68),
               (6.85, 12.18), (-4.71, 12.18), (-6.13, 10.85), (-6.13, .31)]

    def lifted(points, rise):
        positions = []
        for x, y in points:
            profile = [(px, pz) for px, _, pz in loft_profile(OUTER, y)]
            positions.append((x, y, interpolate_height(profile, x) + rise))
        return positions

    low = lifted(outline, .018)
    high = lifted([(x * .974, (y - 5.5) * .963 + 5.5) for x, y in outline], .38)
    sides = [(i, (i + 1) % len(outline), (i + 1) % len(outline) + len(outline), i + len(outline)) for i in range(len(outline))]
    batch("trim").add(low + high, sides)
    batch("steel").add(high, [tuple(range(len(high)))])
    for corner, next_corner in zip(high, high[1:] + high[:1]):
        tube(corner, next_corner, .050, "steel", sides=6)
    for x in [-4.87, -2.74, -.61, 1.52, 3.65, 5.78]:
        for y in [1.08, 4.52, 7.96]:
            pane = lifted([(x, y), (x + 1.94, y), (x + 1.94, y + 3.18), (x, y + 3.18)], .409)
            batch("fascia").add(pane, [(0, 1, 2, 3)])
            tube(pane[0], pane[1], .019, "bronze", sides=6)
    for x in [-5.02, 7.06]:
        a, b = lifted([(x, 1.04), (x, 11.10)], .405)
        tube(a, b, .022, "bronze", sides=6)


def glazing():
    bays = [-15.45, -13.82, -11.95, -10.08, -8.21, -6.34, -4.46, -2.5,
            0, 2.5, 4.46, 6.34, 8.21, 10.08, 11.95, 13.82, 15.85]
    for y, profile in [(-4, INNER), (14.04, [(x * 1.04 + .6, h - (h - 1.2) * .045) for x, h in INNER])]:
        for i, x in enumerate(bays):
            ceiling = interpolate_height(profile, x)
            y_front = y - .03 if y < 0 else y + .03
            open_entry = y < 0 and -2.5 < x < 2.5
            if ceiling > 1.45:
                s = 4.57 if open_entry else 1.32
                box(x, y_front, (s + ceiling) / 2, .075, .18, ceiling - s, "steel")
                if i % 4 == 0 and x < -2.5:
                    box(x - .16, y_front - .027, (s + ceiling) / 2, .022, .095, ceiling - s, "bronze")
            if i == len(bays) - 1:
                continue
            x1 = bays[i + 1]
            floor = 4.57 if y < 0 and x >= -2.5 and x1 <= 2.5 else 1.29
            h0, h1 = ceiling, interpolate_height(profile, x1)
            if h0 > floor and h1 > floor:
                pts = [(x + .020, y, floor), (x1 - .020, y, floor), (x1 - .020, y, h1), (x + .020, y, h0)]
                batch("glass", "Curtain glazing").add(pts, [(0, 1, 2, 3)] if y < 0 else [(3, 2, 1, 0)])
                if min(h0, h1) > 4.57:
                    box((x + x1) / 2, y_front, 4.54, x1 - x, .112, .102, "steel")
    # Deep entry portal, flush sill and hanging wayfinding plate.
    for x in [-2.55, 2.55]:
        box(x, -4.13, 2.98, .188, .62, 3.56, "steel", bevel=.026)
        box(x + (.108 if x < 0 else -.108), -4.34, 2.98, .022, .022, 3.48, "amber")
    box(0, -4.13, 4.76, 5.17, .62, .54, "steel", bevel=.055)
    box(0, -4.42, 4.72, 4.91, .08, .015, "amber")
    box(0, -4.18, 1.216, 5.06, .56, .019, "bronze", bevel=.058)


def terrace(pal):
    pad = [(-23.2, -2.96), (-22.8, -5.24), (-20.4, -6.45), (20.2, -6.45), (22.80, -4.30),
           (23.30, -1.1), (22.0, 15.62), (19.4, 17.5), (-19.8, 17.56), (-23.1, 14.7)]
    horizontal_prism(pad, -.15, 1.078, "fascia")
    paving = [
        [(-22.8, -5.24), (-20.4, -6.45), (20.2, -6.45), (22.80, -4.30), (22.95, -3.79), (-23.03, -3.79)],
        [(-23.03, -3.79), (-15.21, -3.79), (-15.21, 14.20), (-22.99, 14.20)],
        [(15.21, -3.79), (22.95, -3.79), (23.3, -1.1), (22.13, 14.20), (15.21, 14.20)],
        [(-22.99, 14.20), (22.13, 14.20), (22.0, 15.62), (19.4, 17.50), (-19.8, 17.56), (-23.10, 14.70)],
    ]
    for outline in paving:
        horizontal_prism(outline, 1.078, 1.198, "pave0")
    box(0, -3.889, 1.203, 4.97, .20, .019, "bronze", bevel=.024)
    for x in [-20.30, -17.13, -13.96, -10.79, -7.62, -4.45, -1.28, 1.89, 5.06, 8.23, 11.4, 14.57, 17.74, 20.91]:
        box(x, -5.18, 1.200, .018, 2.45, .005, "fascia")
    box(0, -5.91, 1.201, 40.5, .021, .005, "fascia")
    for i in range(8):
        height = .15 * (i + 1)
        cy = -10.92 + i * .57
        width = 20.0 - i * .14
        rear = -6.45 if i == 7 else cy + .293
        front = cy - .293
        step_top = 1.198 if i == 7 else height
        box(0, (front + rear) * .5, step_top / 2, width, rear - front, step_top, ("pave0", "pave1", "pave2")[i % 3], bevel=.11)
        box(0, cy - .294, height - .022, width - .58, .026, .035, "trim")
        # Glass diffusers are recessed beneath the nosing on either side of the clear approach.
        for side in [-1, 1]:
            x = side * (width / 2 - 2.42)
            box(x, cy - .307, height - .065, 2.95, .042, .043, "steel")
            box(x, cy - .337, height - .065, 2.81, .021, .028, "warm_inset")
    for side in [-1, 1]:
        points = [(side * 10.13, -11.01, .33), (side * 9.75, -6.72, 1.48), (side * 9.59, -5.50, 1.49)]
        for a, b in zip(points, points[1:]):
            tube(a, b, .038, "bronze")
        for i in range(5):
            f = i / 4
            x, y, z = Vector(points[0]).lerp(Vector(points[1]), f)
            tube((x, y, z - .39), (x, y, z), .032, "steel", sides=6)
    # Angled, carved basalt wayfinding monument, paired with understated brass capitals.
    sign = [(-13.75, -9.195, .16), (-6.0, -9.195, .16), (-6.25, -9.195, 1.81), (-12.51, -9.195, 2.35),
            (-13.75, -8.68, .16), (-6.0, -8.68, .16), (-6.25, -8.68, 1.81), (-12.51, -8.68, 2.35)]
    batch("fascia").add(sign, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (1, 5, 6, 2), (2, 6, 7, 3), (4, 0, 3, 7)])
    tube((-12.37, -9.232, 2.28), (-13.64, -9.232, .20), .026, "amber", 6)
    tube((-11.79, -9.228, .56), (-9.87, -9.228, .56), .022, "bronze", 6)
    text_mesh("THE ENGINEERING", (-11.87, -9.221, 1.38), .55, pal["letter"])
    text_mesh("MUSEUM", (-11.87, -9.221, .84), .65, pal["letter"], 1.12)


def perimeter(a):
    r = 1 + .043 * math.sin(a * 3 + .9) + .037 * math.cos(a * 7) + .015 * math.sin(a * 17)
    return 35 * math.cos(a) * r, -10.5 + 34 * math.sin(a) * r


def plateau():
    sides = 108
    angles = [i * TAU / sides for i in range(sides)]
    outline = [perimeter(a) for a in angles]
    ridge = [(.01 + RNG.uniform(-.06, .10)) for _ in angles]
    origin_y = -10.5
    top_rings = []
    for band, scale in enumerate([.02, .38, .69, .86, .95, 1]):
        for i, (x, y) in enumerate(outline):
            local_h = -.052
            if band == 4:
                local_h = .095 + .124 * math.sin(i * .67) + .078 * math.cos(i * .404 + 1.1)
            if band == 5:
                local_h = ridge[i]
            top_rings.append((x * scale, origin_y + (y - origin_y) * scale, local_h))
    for band in range(5):
        for i in range(sides):
            a = band * sides + i
            b = band * sides + (i + 1) % sides
            batch("earth", "Plateau").add([top_rings[k] for k in (a, a + sides, b + sides, b)],
                                                  [(0, 1, 2), (0, 2, 3)])
    batch("earth", "Plateau").add(top_rings[:sides], [tuple(range(sides))])
    # Contiguous tapered bedrock layers. Alternate wedge widths and deliberately
    # triangulate fractured faces to avoid an extruded or beveled-platform silhouette.
    layers = []
    for k, (depth, scale) in enumerate([(0, 1), (-1.7, 1.015), (-4.6, .97), (-8.9, .91), (-14, .82), (-17.4, .61), (-20.1, .38)]):
        layer = []
        for i, (x, y) in enumerate(outline):
            local_scale = scale + RNG.uniform(-.025, .02) * (k > 0)
            shift = (k * .20) * math.sin(i * .71 + k * .4)
            z = depth + ridge[i] if k == 0 else depth + RNG.uniform(-1.3, .8) * (1 + k / 12)
            layer.append((x * local_scale + shift, -10.5 + (y + 10.5) * local_scale + shift, z))
        layers.append(layer)
    for k, (upper, lower) in enumerate(zip(layers, layers[1:])):
        for i in range(sides):
            j = (i + 1) % sides
            mat = ("rock0", "rock1", "rock2")[RNG.choices([0, 1, 2], [7, 5, 2])[0]]
            verts = [upper[i], lower[i], lower[j], upper[j]]
            faces = [(0, 1, 2), (0, 2, 3)] if (k + i) % 3 else [(0, 1, 3), (1, 2, 3)]
            batch(mat, "Plateau").add(verts, faces)
    bottom = [*layers[-1], (1, -12, -23.5)]
    batch("rock1", "Plateau").add(bottom, [(i, sides, (i + 1) % sides) for i in range(sides)])
    for i in range(61):
        a = TAU * i / 61 + RNG.uniform(-.063, .061)
        x, y = perimeter(a)
        sz = RNG.uniform(.72, 2.6)
        local_scale = RNG.uniform(.907, 1.006)
        boulder((x * local_scale, -10.5 + (y + 10.5) * local_scale, -.10),
                (sz, sz * RNG.uniform(.44, 1.4), sz * RNG.uniform(.26, .9)), zone="Plateau")
        if i % 2 == 0:
            boulder((x * .99, -10.5 + (y + 10.5) * .994, -RNG.uniform(1.85, 4.60)),
                    (sz * .98, sz * .80, sz * 1.80), zone="Plateau")
    for i in range(190):
        a = i * 2.39996 + RNG.uniform(-.25, .25)
        x, y = perimeter(a)
        peak = RNG.uniform(.895, .992)
        px, py = x * peak, -10.5 + (y + 10.5) * peak
        radius = RNG.uniform(.35, 1.38)
        for j in range(9):
            direction = j * 2.39996
            reach = radius * math.sqrt(j / 9)
            grass(px + math.cos(direction) * reach, py + math.sin(direction) * reach, .18,
                  RNG.uniform(.75, 1.59), RNG.choice([0, 1, 1, 2]))
        if i % 4 == 0:
            s = RNG.uniform(.20, .71)
            boulder((px, py, .06), (s * 1.80, s, s * RNG.uniform(.63, 1.6)))


def clipped(points, line_point, normal):
    """Keep the polygon half plane on the normal side of an oriented line."""
    kept = []
    last = points[-1]
    pre = Vector(last)
    prev_dist = (pre - line_point).dot(normal)
    for current in points:
        pos = Vector(current)
        dist = (pos - line_point).dot(normal)
        if (dist >= 0) != (prev_dist >= 0):
            t = prev_dist / (prev_dist - dist)
            kept.append(tuple(pre.lerp(pos, t)))
        if dist >= 0:
            kept.append(current)
        pre, prev_dist = pos, dist
    return kept


def plaza():
    zone = "Plaza"
    edges = [Vector((x, y)) for x, y in [
        (-28.6, -8), (-26.2, -15.4), (-21.2, -24.7), (-14.6, -31.5), (-6.5, -36.2),
        (8.0, -35.7), (17.9, -32.3), (23.8, -26.2), (27.3, -17.5), (27.0, -7.8),
        (24.6, -3.0), (-25.0, -2.8)
    ]]
    boundaries = []
    for a, b in zip(edges, edges[1:] + edges[:1]):
        tangent = (b - a).normalized()
        boundaries.append((a, Vector((-tangent.y, tangent.x))))
    # Broad limestone bays; joints and alternating panels have a real geometric shadow.
    gap, tile_x, tile_y = .024, 2.11, 1.68
    for j in range(22):
        y0 = -37 + j * tile_y
        for i in range(29):
            x0 = -30 + i * tile_x + (j % 2) * tile_x * .35
            points = [(x0 + gap, y0 + gap), (x0 + tile_x - gap, y0 + gap),
                      (x0 + tile_x - gap, y0 + tile_y - gap), (x0 + gap, y0 + tile_y - gap)]
            for point, normal in boundaries:
                if not points:
                    break
                points = clipped(points, point, normal)
            if not points:
                continue
            center = Vector((x0 + tile_x / 2, y0 + tile_y / 2))
            water = Vector((7, -19))
            direction = center - water
            distance = direction.length
            if distance < 4.20:
                continue
            if distance < 7.35:
                n = direction.normalized()
                points = clipped(points, water + n * 5.60, n)
            if len(points) < 3:
                continue
            shade = RNG.choices(["pave0", "pave1", "pave2"], [10, 4, 4])[0]
            horizontal_prism(points, -.082, RNG.uniform(.009, .014), shade, zone)
    # Outer paving boundary and steps are anchored with a dark reveal.
    for a, b in zip(edges[1:10], edges[2:11]):
        tube((*a, .005), (*b, .005), .061, "fascia", sides=4, zone=zone)
    # Perimeter relief paths and drainage channels.
    for side in [-1, 1]:
        pts = [(side * x, y) for x, y in [(6.3, -35.8), (13.5, -32.6), (19.9, -27.4), (23.6, -20), (25.0, -13.3), (24.6, -7.0)]]
        ribbon(pts, .105, .023, "fascia", zone, .035)
        ribbon([(x - side * .23, y) for x, y in pts], .024, .026, "bronze", zone, .01)
    for x, y in [(-9.96, -27.2), (-14.8, -22.9), (-21.4, -15.8), (-22.3, -9.5), (-23.9, -3),
                 (10.6, -31.9), (17.9, -29.5), (21.2, -25.5), (23.7, -16.9), (22.9, -11.5),
                 (16.1, -9.1), (-5.8, -31.4), (1.0, -35.5), (-14.3, -8.25), (-5.9, -8.43),
                 (18.4, -4.1), (-23.8, 8.4), (24.1, 6.9)]:
        bollard(x, y)
    # Retaining rails are intentionally open at all approach paths.
    for start, end in [((-21, -24.7), (-15.5, -30.3)), ((17.7, -32.1), (23.7, -26.1)),
                       ((-28.4, -7.8), (-26.7, -14.2)), ((24.0, 6.1), (24.5, 11.1))]:
        a, b = Vector(start), Vector(end)
        for h, rad in [(.64, .027), (.32, .014)]:
            tube((*a, h), (*b, h), rad, "bronze", zone=zone)
        for i in range(7):
            x, y = a.lerp(b, i / 6)
            tube((x, y, .025), (x, y, .66), .037, "steel", sides=6, zone=zone)

    # Inset reflecting basin with visible double lip and axial bronze sculpture.
    cx, cy = 7, -19
    disc(cx, cy, 5.56, -.48, -.29, "fascia", zone)
    annulus(cx, cy, 5.50, 6.00, -.38, .16, "trim", zone)
    annulus(cx, cy, 5.49, 5.61, .12, .199, "fascia", zone)
    annulus(cx, cy, 5.60, 5.65, .16, .191, "bronze", zone)
    annulus(cx, cy, 5.93, 6.00, .10, .15, "pave2", zone)
    disc(cx, cy, 2.15, -.15, .25, "fascia", zone, 72)
    disc(cx, cy, 1.83, .24, .37, "trim", zone, 72)
    disc(cx, cy, .99, .363, .47, "steel", zone, 48)
    annulus(cx, cy, 1.82, 1.85, .301, .331, "bronze", zone, 72)
    annulus(cx, cy, 1.62, 1.63, .376, .391, "amber", zone, 72)
    tube((cx, cy, .43), (cx, cy, 2.45), .075, "bronze", sides=10, end_radius=.044, zone=zone)
    c = (cx, cy, 2.44)
    torus(c, 1.48, .065, "bronze", ((1, 0, 0), 1.20))
    torus(c, 1.21, .044, "bronze", ((.4, 1, 0), .89))
    torus(c, .95, .048, "bronze", ((1, -.5, 0), 1.90))
    torus(c, .34, .049, "letter", ((.3, 1, 0), 1.1), rings=40)
    axis = Vector((.28, .30, .93)).normalized()
    tube(Vector(c) - axis * 1.51, Vector(c) + axis * 1.51, .032, "steel", zone=zone)


def bollard(x, y):
    zone = "Plaza"
    box(x, y, .018, .44, .39, .052, "fascia", bevel=.065, zone=zone)
    box(x, y, .30, .24, .19, .604, "steel", bevel=.035, zone=zone)
    for dx in [-.094, .094]:
        box(x + dx, y - .097, .33, .024, .015, .39, "bronze", zone=zone)
    box(x, y - .096, .335, .135, .019, .39, "amber", bevel=.009, zone=zone)
    box(x, y + .098, .335, .133, .019, .39, "amber", bevel=.009, zone=zone)
    box(x, y, .59, .248, .206, .057, "steel", bevel=.035, zone=zone)


def boulder(center, scale, zone="Landscape"):
    n = RNG.randint(10, 14)
    x, y, z = center
    rx, ry, rz = scale
    initial_angle = RNG.uniform(0, 1.2)
    footprint_radius = [RNG.uniform(.77, 1.14) for _ in range(n)]
    drift_x, drift_y = RNG.uniform(-.47, .47), RNG.uniform(-.38, .38)
    vertices = []
    bands = [(.59, -.39), (.95, -.08), (1, .10), (.79, .38), (.61, .58), (.41, .73)]
    for row, (spread, height) in enumerate(bands):
        for i in range(n):
            angle = initial_angle + TAU * i / n + RNG.uniform(-.17, .17)
            factor = spread * footprint_radius[i] * RNG.uniform(.89, 1.10)
            vertices.append((
                x + rx * (math.cos(angle) * factor + drift_x * row / 5),
                y + ry * (math.sin(angle) * factor + drift_y * row / 5),
                z + rz * (height + RNG.uniform(-.105, .092)),
            ))
    faces = []
    corners = []
    for row in range(len(bands) - 1):
        for i in range(n):
            lower = row * n + i
            follow = row * n + (i + 1) % n
            upper, opposite = lower + n, follow + n
            destination = corners if row in (1, 3) and RNG.random() < .25 else faces
            destination.extend([(lower, follow, opposite), (lower, opposite, upper)])
    faces.append(tuple(range((len(bands) - 1) * n, len(bands) * n)))
    color = RNG.choices(["rock0", "rock1", "rock2"], [6, 4, 3])[0]
    batch(color, zone).add(vertices, faces, smooth=True)
    batch("rock2" if color == "rock0" else "rock0", zone).add(vertices, corners)


def tree(x, y, z, height, orientation, zone="Trees"):
    """Wind-shaped black pine with tapered trunk, distinct branch tiers and open crown."""
    lean = Vector((math.cos(orientation), math.sin(orientation), 0)) * height * .105
    base = Vector((x, y, z))
    radii = [.059, .046, .034, .022, .012, .003]
    trunk = [
        base,
        base + lean * .10 + Vector((0, 0, height * .23)),
        base + lean * .35 + Vector((0, 0, height * .43)),
        base + lean * .62 + Vector((0, 0, height * .61)),
        base + lean * .92 + Vector((0, 0, height * .80)),
        base + lean * 1.25 + Vector((0, 0, height * .97)),
    ]
    for i, (a, b) in enumerate(zip(trunk, trunk[1:])):
        tube(a, b, height * radii[i], "bark", sides=9, end_radius=height * radii[i + 1], zone=zone)
    for j in range(5):
        theta = j * TAU / 5 + orientation + RNG.uniform(-.23, .23)
        tip = base + Vector((math.cos(theta), math.sin(theta), -.035)) * height * RNG.uniform(.17, .29)
        tube(base + Vector((0, 0, height * .065)), tip, height * .042, "bark", sides=6, end_radius=.012, zone=zone)
    for i in range(1, 6):
        origin = trunk[min(i, 4)]
        for j in range(3 if i < 4 else 2):
            theta = orientation + i * 2.1 + j * TAU / 3 + RNG.uniform(-.38, .35)
            length = height * (1 - i / 8) * RNG.uniform(.31, .50)
            horizontal = Vector((math.cos(theta), math.sin(theta), 0))
            sideways = Vector((-horizontal.y, horizontal.x, 0))
            begin = origin + Vector((0, 0, RNG.uniform(-.10, .20)))
            mid = begin + horizontal * length * .63 + Vector((0, 0, height * .043)) + sideways * RNG.uniform(-.17, .17)
            finish = begin + horizontal * length + Vector((0, 0, height * RNG.uniform(.085, .15)))
            tube(begin, mid, height * (.022 - i * .0022), "bark", sides=7, end_radius=height * .008, zone=zone)
            tube(mid, finish, height * .009, "bark", sides=6, end_radius=.012, zone=zone)
            for side in [-1, 1]:
                fork = mid.lerp(finish, RNG.uniform(.45, .74)) + sideways * length * (.40 * side) + Vector((0, 0, height * .082))
                tube(mid, fork, height * .007, "bark", sides=5, end_radius=.008, zone=zone)
                needles(fork, height * RNG.uniform(.14, .22), theta, zone)
            needles(finish, height * RNG.uniform(.20, .276), theta, zone)
    needles(trunk[-1], height * .21, orientation, zone)


def needles(center, span, direction, zone):
    u = Vector((math.cos(direction), math.sin(direction), 0))
    v = Vector((-u.y, u.x, 0))
    for _ in range(67):
        theta, radial = RNG.uniform(0, TAU), RNG.random() ** .67
        dz = RNG.uniform(-.32, .34) * math.sqrt(max(0, 1 - radial * radial))
        origin = center + (u * math.cos(theta) + v * math.sin(theta) * .64) * radial * span + Vector((0, 0, dz * span))
        length = span * RNG.uniform(.16, .31)
        long = Vector((math.cos(theta) * length, math.sin(theta) * length, length * RNG.uniform(.14, .46)))
        cross = Vector((-long.y, long.x, length * RNG.uniform(-.31, .28))) * RNG.uniform(.16, .35)
        tip = origin + long
        p = origin + long * .49
        mat = ("leaf0", "leaf1", "leaf2")[0 if dz < -.06 else RNG.choices([0, 1, 2], [1, 4, 2])[0]]
        batch(mat, zone).add([origin, p + cross, tip, p - cross], [(0, 1, 2), (0, 2, 3)])


def grass(x, y, z, scale, variant):
    vertices, faces = [], []
    for i in range(7):
        theta = RNG.uniform(0, TAU)
        left = Vector((math.sin(theta), -math.cos(theta), 0))
        push = Vector((math.cos(theta), math.sin(theta), 0))
        origin = Vector((x, y, z)) + push * RNG.uniform(.006, .10)
        height = RNG.uniform(.19, .47) * scale
        mid = origin + push * height * .29 + Vector((0, 0, .57 * height))
        end = mid + push * height * RNG.uniform(.22, .44) + Vector((0, 0, .34 * height))
        n = len(vertices)
        vertices.extend([origin - left * height * .043, origin + left * height * .061, mid + left * height * .029,
                         mid - left * height * .035, end])
        faces.extend([(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)])
    batch("leaf" + str(variant), "Planting").add(vertices, faces)


def planted_bed(cx, cy, rx, ry, angle, height, trees, rocks):
    floor = .023
    c, s = math.cos(angle), math.sin(angle)
    n = 56
    outlines = []
    for inset in [0, .13, .28]:
        path = []
        for i in range(n):
            a = i * TAU / n
            r = 1 + math.sin(a * 3 + .4) * .10 + math.sin(a * 5) * .040
            x, y = (rx - inset) * r * math.cos(a), (ry - inset) * r * math.sin(a)
            path.append((cx + c * x - s * y, cy + s * x + c * y))
        outlines.append(path)
    horizontal_prism(outlines[0], floor - .068, height - .066, "fascia", "Landscape")
    horizontal_prism(outlines[1], height - .068, height, "trim", "Landscape")
    horizontal_prism(outlines[2], height - .070, height + .016, "earth", "Landscape")
    if height > .21:
        line = [outlines[0][0], *outlines[0][1:], outlines[0][0]]
        ribbon(line, .034, height - .116, "bronze", "Landscape", .019)
    for index in range(rocks):
        a = RNG.random() * TAU
        radial = RNG.uniform(.15, .82)
        px, py = rx * radial * math.cos(a), ry * radial * math.sin(a)
        size = RNG.uniform(.43, min(1.92, ry * .76))
        boulder((cx + c * px - s * py, cy + s * px + c * py, height),
                (size, size * RNG.uniform(.48, .88), size * RNG.uniform(.50, 1.03)))
    for _ in range(int(rx * ry * 3.0)):
        theta = RNG.random() * TAU
        radial = math.sqrt(RNG.random()) * .91
        px, py = (rx - .1) * radial * math.cos(theta), (ry - .14) * radial * math.sin(theta)
        grass(cx + c * px - s * py, cy + s * px + c * py, height + .016, RNG.uniform(.50, 1.25), RNG.choices([0, 1, 2], [1, 3, 1])[0])
    for ox, oy, h in trees:
        tree(cx + c * ox - s * oy, cy + s * ox + c * oy, height, h, angle + RNG.uniform(-.9, .5))


def landscape():
    beds = [
        (-16.2, -17.6, 6.1, 2.62, -.37, .29, [(-1.7, .29, 4.8), (2.0, .10, 3.1)], 5),
        (-18.8, -25.95, 4.0, 2.11, -.50, .18, [(-1.22, 0, 3.65)], 4),
        (-12.8, -32.0, 5.3, 2.23, -.72, .15, [(-1.5, -.1, 4.65), (1.7, -.4, 2.77)], 6),
        (12.2, -30.63, 5.2, 2.30, .32, .20, [(1.59, 0, 3.92)], 6),
        (23.10, -21.55, 5.4, 2.2, .96, .28, [(-1.8, 0, 4.5), (2.5, .3, 3.3)], 6),
        (16.1, -14.10, 4.1, 1.92, .43, .25, [(.57, .41, 3.65)], 4),
        (-13.25, -9.74, 3.8, 1.04, -.14, .187, [(-1.95, -.25, 3.4)], 3),
        (-25.2, -3.5, 4.95, 2.48, -.88, .21, [(1.41, .10, 4.86), (-2.1, .1, 3.55)], 5),
        (22.5, -4.7, 4.3, 2.08, .16, .23, [(1.36, .27, 4.7)], 4),
        (-24.2, 11.6, 4.9, 2.61, 1.18, .18, [(-1.8, .11, 4.1)], 5),
        (24.5, 7.8, 5.10, 2.48, .99, .17, [(-2.40, -.13, 3.4), (1.62, .16, 4.3)], 5),
        (14.5, 18.8, 5.9, 2.63, -.39, .13, [(-1.8, -.33, 3.34), (2.74, .35, 4.45)], 5),
    ]
    for values in beds:
        planted_bed(*values)


def aimed_object(data, label, location, target):
    obj = bpy.data.objects.new(label, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    return obj


def area_light(label, position, target, energy, color, radius):
    data = bpy.data.lights.new(label, "AREA")
    data.energy = energy
    data.color = linear(color)
    data.shape = "DISK"
    data.size = radius
    return aimed_object(data, label, position, target)


def preview_lighting():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Blue-hour atmosphere")
    scene.world = world
    world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    coord = nodes.new("ShaderNodeTexCoord")
    xyz = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coord.outputs["Normal"], xyz.inputs["Vector"])
    altitude = nodes.new("ShaderNodeMath")
    altitude.operation = "MULTIPLY_ADD"
    altitude.inputs[1].default_value = -1.7
    altitude.inputs[2].default_value = .05
    links.new(xyz.outputs["Z"], altitude.inputs[0])
    gradient = nodes.new("ShaderNodeValToRGB")
    fade = gradient.color_ramp
    fade.elements[0].position = 0
    fade.elements[0].color = (*linear("8194a6"), 1)
    fade.elements[1].position = .65
    fade.elements[1].color = (*linear("405166"), 1)
    mid = fade.elements.new(.105)
    mid.color = (*linear("718398"), 1)
    links.new(altitude.outputs[0], gradient.inputs[0])
    clouds = nodes.new("ShaderNodeTexNoise")
    clouds.inputs["Scale"].default_value = 4.25
    clouds.inputs["Detail"].default_value = 5.2
    clouds.inputs["Roughness"].default_value = .67
    cloud_scale = nodes.new("ShaderNodeVectorMath")
    cloud_scale.operation = "MULTIPLY"
    cloud_scale.inputs[1].default_value = (1.05, 1.05, 4.84)
    links.new(coord.outputs["Normal"], cloud_scale.inputs[0])
    links.new(cloud_scale.outputs["Vector"], clouds.inputs["Vector"])
    depth = nodes.new("ShaderNodeValToRGB")
    depth.color_ramp.elements[0].position = .30
    depth.color_ramp.elements[0].color = (.35, .41, .50, 1)
    depth.color_ramp.elements[1].position = .68
    depth.color_ramp.elements[1].color = (1, .95, .90, 1)
    links.new(clouds.outputs["Fac"], depth.inputs[0])
    mix = nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = .86
    links.new(gradient.outputs[0], mix.inputs[1])
    links.new(depth.outputs[0], mix.inputs[2])
    panorama = ROOT / "public/assets/glasshouse-sky.jpg"
    if panorama.is_file():
        photo = nodes.new("ShaderNodeTexEnvironment")
        photo.image = bpy.data.images.load(str(panorama), check_existing=True)
        turn = nodes.new("ShaderNodeVectorRotate")
        turn.rotation_type = "AXIS_ANGLE"
        turn.inputs["Axis"].default_value = (0, 0, 1)
        turn.inputs["Angle"].default_value = math.pi - .99
        links.new(coord.outputs["Normal"], turn.inputs["Vector"])
        camera_direction = nodes.new("ShaderNodeVectorMath")
        camera_direction.operation = "MULTIPLY"
        camera_direction.inputs[1].default_value = (1, 1, -1)
        links.new(turn.outputs["Vector"], camera_direction.inputs[0])
        links.new(camera_direction.outputs["Vector"], photo.inputs["Vector"])
        mist = nodes.new("ShaderNodeMapRange")
        mist.inputs["From Min"].default_value = .12
        mist.inputs["From Max"].default_value = .41
        mist.inputs["To Min"].default_value = .94
        mist.inputs["To Max"].default_value = 0
        links.new(xyz.outputs["Z"], mist.inputs["Value"])
        sky = nodes.new("ShaderNodeMixRGB")
        links.new(mist.outputs[0], sky.inputs[0])
        links.new(mix.outputs[0], sky.inputs[1])
        links.new(photo.outputs['Color'], sky.inputs[2])
        mix = sky
    background = nodes.get("Background")
    links.new(mix.outputs[0], background.inputs["Color"])
    background.inputs["Strength"].default_value = .64
    area_light("Dusk sky fill", (-35, -16, 56), (0, -10, 0), 48_000, "98beff", 85)
    area_light("Sunset break", (27, 36, 30), (0, -8, 3), 36_000, "ffd6af", 34)
    area_light("Blue-gray foreground", (6, -49, 15), (0, -6, 0), 9300, "bbd6f5", 42)
    area_light("Carved sign wash", (-13.7, -10.3, .38), (-9.8, -9.22, 1.64), 160, "ffbf81", 1.12)
    for x in [-15, 0, 15]:
        area_light("Warm reflected facade", (x, -8.2, .52), (x * .81, -3.60, 5.0), 550, "ffc685", 2.40)
    for x, y, en in [(-16, -18.8, 160), (-14, -30, 125), (24.1, -23.4, 125), (16, -15.5, 120), (7, -19, 180)]:
        area_light("Low landscape wash", (x, y, .32), (x - .58, y + 1.2, 1.24), en, "ffd6a4", .82)


def preview_geometry(pal):
    water = material("Preview-only reflecting water", "2f424b", .105, .51)
    shader = water.node_tree.nodes.get("Principled BSDF")
    noise = water.node_tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 10.1
    noise.inputs["Detail"].default_value = 2.4
    bump = water.node_tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .29
    bump.inputs["Distance"].default_value = .024
    water.node_tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    water.node_tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    MESHES.clear()
    disc(7, -19, 5.497, .04, .05, "water", "Preview water")
    box(0, 5.21, 1.126, 30.40, 18.0, .178, "pave0", zone="Preview gallery")
    for x in [-8, 0, 8]:
        box(x, 11.2, 3.7, 7.85, .28, 5.17, "warmwall", bevel=.12, zone="Preview gallery")
    for i in range(21):
        box((i - 10) * 1.10, 10.89, 3.57, .09, .25, 5.08, "bronze", zone="Preview gallery")
    torus((0, 4.25, 7.94), 5.78, .083, "bronze", None, zone="Preview gallery", rings=128)
    torus((0, 4.25, 7.862), 5.78, .034, "amber", None, zone="Preview gallery", rings=128)
    for x in [-8.9, 8.9]:
        box(x, 1.96, 1.61, 3.0, 2.5, .84, "fascia", bevel=.30, zone="Preview gallery")
        box(x, 1.96, 2.05, 3.01, 2.51, .067, "bronze", bevel=.30, zone="Preview gallery")
        tube((x, 1.96, 2.05), (x, 1.96, 3.45), .12, "bronze", end_radius=.035, zone="Preview gallery")
    for x in [-8.8, 0, 8.8]:
        area_light("Gallery wash", (x, 6.5, 7.8), (x, 2.1, 1.1), 1100, "ffd1a3", 3.7)
    area_light("Entrance", (0, -2.2, 5.9), (0, -1.0, 1.05), 575, "ffc98b", 3.2)
    create_batches({**pal, "water": water})



def create_batches(pal):
    for (mat, zone), geometry in MESHES.items():
        if geometry.faces:
            geometry.to_object(zone + " · " + pal[mat].name, pal[mat])


def preview_render(folder, size, pal):
    folder.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 18
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.cycles.transparent_max_bounces = 6
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -.18
    scene.render.resolution_x = size
    scene.render.resolution_y = round(size * 9 / 16)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 94
    preview_geometry(pal)
    preview_lighting()
    tree = bpy.data.node_groups.new("Exterior review compositor", "CompositorNodeTree")
    scene.compositing_node_group = tree
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    layers = tree.nodes.new("CompositorNodeRLayers")
    glow = tree.nodes.new("CompositorNodeGlare")
    glow.inputs["Type"].default_value = "Fog Glow"
    glow.inputs["Strength"].default_value = .17
    glow.inputs["Threshold"].default_value = 1.8
    tree.links.new(layers.outputs["Image"], glow.inputs["Image"])
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(glow.outputs["Image"], out.inputs["Image"])
    cameras = [
        ("overview", (-38, -63.5, 27.5), (-2.15, -10.5, -.95), 31),
        ("arrival", (-11.9, -21.9, 2.85), (-4.35, 0, 3.8), 27.3),
        ("pool", (21.4, -27.2, 4.75), (1.3, -3.1, 4.49), 31),
    ]
    for label, eye, point, lens in cameras:
        camera = bpy.data.cameras.new(label)
        camera.lens = lens
        camera.clip_end = 650
        scene.camera = aimed_object(camera, label, eye, point)
        scene.render.filepath = str(folder / ("exterior-" + label + ".jpg"))
        bpy.ops.render.render(write_still=True)


def main():
    args = contract_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory(prefix="engineering-museum-") as temp:
        pal = palette(texture_maps(Path(temp)))
        canopy()
        glazing()
        terrace(pal)
        if not args.campus:
            plateau()
        plaza()
        landscape()
        create_batches(pal)
        if not args.render_only:
            args.output.parent.mkdir(parents=True, exist_ok=True)
            bpy.ops.export_scene.gltf(
                filepath=str(args.output),
                export_format="GLB",
                export_yup=True,
                export_apply=True,
                export_lights=False,
                export_cameras=False,
            )
        if args.previews:
            preview_render(args.previews, args.preview_size, pal)


if __name__ == "__main__":
    main()
