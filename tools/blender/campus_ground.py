"""Terrain sampling, color baking, and eroded bedrock for the shared campus."""

import math
import random
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

import exterior as art


GROUND_LEVEL = -.098
ROCK_RIMS = (
    (-15, 50, 7.4, 1.48), (-24, 42, 5.5, 1.2), (16, 51, 7.8, 1.72),
    (25, 50, 6.4, 1.25), (53, 35, 6.8, 1.75), (56, 16, 5.7, 1.4),
    (54, -20, 5.8, 1.66), (18, -42, 6.2, 1.30), (-14, -38, 6.4, 1.25),
    (-46, -37, 5.0, 1.66), (-54, -17, 6.8, 1.85), (-55, 22, 5.6, 1.25),
)
RUNOFF = (
    (-11.5, 46.60, 1.45, .78),
    (-6.3, 47.54, 2.80, 2.01),
    (.6, 48.69, 3.35, 3.08),
    (6.40, 50.17, 3.82, 4.26),
    (13.56, 51.91, 4.40, 4.94),
    (20.90, 53.25, 4.80, 6.48),
    (26.79, 55.02, 5.16, 7.80),
    (34.10, 58.36, 5.55, 9.10),
)


def blend(a, b, factor):
    return a + (b - a) * factor


def smooth(value):
    t = max(0, min(1, value))
    return t * t * (3 - 2 * t)


def field(x, z):
    """Continuous drainage and exposed-ridge pattern, in world meters."""
    warp = 1.3 * math.sin(z * .184 + x * .087) + .83 * math.cos(x * .223)
    return (
        .44 * math.sin(x * .215 + z * .128 + warp)
        + .28 * math.cos(z * .255 - x * .103 - warp * .27)
        + .15 * math.sin(x * .441 + z * .618)
        + .073 * math.cos(z * .81 + x * .39)
        + .041 * math.sin(x * 1.68 - z * .73)
    )


def runoff_excavation(x, z):
    depth = 0.0
    for start, end in zip(RUNOFF, RUNOFF[1:]):
        px, pz, width, height = start
        dx, dz = end[0] - px, end[1] - pz
        t = max(0, min(1, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz)))
        radius = blend(width, end[2], t)
        distance = math.hypot(x - px - dx * t, z - pz - dz * t)
        if distance >= radius:
            continue
        incline = blend(height, end[3], t)
        edge = smooth((1.0 - distance / radius) * 1.57)
        rock = 1 + field(x * 1.47 - 4, z * .71 + 2.7) * .23
        depth = max(depth, incline * edge * rock)
    # A raised rock sill retains the upstream pool before water enters the cut.
    sill = (x - .62 + .10 * (z - 48.8)) / 1.62
    return depth * (1 - .63 * math.exp(-sill * sill))


class Terrain:
    def __init__(self, paths, layout):
        self.segments = []
        for name, points in paths.items():
            half_width = 4.1 if name == "arrival" else (2.45 if name == "loop" else 2.20)
            for a, b in zip(points, points[1:]):
                delta = b - a
                length_squared = delta.length_squared
                if length_squared > .000001:
                    self.segments.append((a.x, a.y, delta.x, delta.y, 1 / length_squared, half_width))
        self.pads = []
        for name, district in layout["districts"].items():
            cx, _, cz = district["origin"]
            if name != "gallery":
                self.pads.append((cx, cz, district["width"] * .5 + 3.95, 11.40))

    def path_clearance(self, x, z):
        nearest = 140
        for ax, az, dx, dz, reciprocal, width in self.segments:
            t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) * reciprocal))
            side = math.hypot(x - ax - dx * t, z - az - dz * t) - width
            nearest = min(nearest, side)
        return nearest

    def developed_clearance(self, x, z):
        # The central exterior already owns its paving, planters and reflection basin.
        central = math.sqrt((x / 29.0) ** 2 + ((z - 5.7) / 37.4) ** 2)
        clear = (central - 1.05) * 27
        for cx, cz, rx, rz in self.pads:
            radius = math.hypot((x - cx) / rx, (z - cz) / rz)
            clear = min(clear, (radius - 1) * min(rx, rz))
        return min(clear, self.path_clearance(x, z))

    def land_height(self, x, z, clearance):
        undulations = field(x, z) * .55 - .115
        for cx, cz, radius, height in ROCK_RIMS:
            distance = ((x - cx) ** 2 + (z - cz) ** 2) / radius ** 2
            if distance < 4:
                undulations += height * math.exp(-distance) * (1 + field(x * .79, z * .77) * .30)
        coast = (
            1.15 * math.exp(-((x + 29.0) ** 2 / 159 + (z - 42.0) ** 2 / 71))
            + 1.34 * math.exp(-((x - 16.4) ** 2 / 98 + (z - 46.8) ** 2 / 43))
            + 1.81 * math.exp(-((x + 17.7) ** 2 / 103 + (z - 51.73) ** 2 / 56))
        )
        return (
            GROUND_LEVEL
            + smooth((clearance - 1.8) / 3.55) * (undulations + coast)
            - runoff_excavation(x, z)
        )

    def height(self, x, z):
        return self.land_height(x, z, self.developed_clearance(x, z))

    def color(self, x, z, clearance):
        vegetation = smooth(.48 + field(x * .62 + 4, z * .72 - 3) * .86)
        rocky = smooth((field(x + 4.66, z - 2.4) - .41) * 1.82)
        erosion = smooth((1.85 - clearance) / 2.35) * .39
        grass, sedge, granite = art.linear("3c4b3d"), art.linear("697154"), art.linear("696156")
        darker = art.linear("4d5146")
        colors = [blend(blend(a, b, vegetation), c, rocky * .78) for a, b, c in zip(grass, sedge, granite)]
        cut = smooth(runoff_excavation(x, z) / .81)
        wet_bed = art.linear("505b65")
        edge_gravel = art.linear("70695b")
        pigment = [blend(a, b, smooth(.53 + field(x * .75, z * .79) * .73))
                   for a, b in zip(wet_bed, edge_gravel)]
        colors = [blend(a, b, cut) for a, b in zip(colors, pigment)]
        return (*[blend(a, b, erosion) for a, b in zip(colors, darker)], 1.0)


def colored_material(name, roughness, maps=None, normal_strength=.50):
    material = art.material(name, "ffffff", roughness, maps=maps, normal_strength=normal_strength)
    tree = material.node_tree
    base = tree.nodes.get("Principled BSDF").inputs["Base Color"]
    color = tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Ground pigment"
    if base.is_linked:
        linked = base.links[0]
        surface = linked.from_node.inputs[7].links[0].from_socket
        tree.links.remove(linked)
        mix = tree.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        tree.links.new(surface, mix.inputs[6])
        tree.links.new(color.outputs["Color"], mix.inputs[7])
        tree.links.new(mix.outputs[2], base)
    else:
        tree.links.new(color.outputs["Color"], base)
    return material


def color_object(batch, name, surface, colors):
    obj = batch.to_object(name, surface)
    color = obj.data.color_attributes.new(name="Ground pigment", type="BYTE_COLOR", domain="POINT")
    color.data.foreach_set("color", [channel for rgba in colors for channel in rgba])
    obj.data.color_attributes.active_color = color
    return obj


def meadow(edge, terrain, surface):
    rng = random.Random(514)
    outline = [Vector((p.x, -p.y)) for p in reversed(edge)]
    points = list(outline)
    for i in range(44):
        for j in range(36):
            x = -67 + i * 3.12 + rng.uniform(-.63, .63)
            y = -58 + j * 3.12 + rng.uniform(-.63, .63)
            points.append(Vector((x, y)))
    # Tighter sampling around the cut preserves the shoulders, stone shelves,
    # and bridge clearance while leaving the main site mesh inexpensive.
    for a, b in zip(RUNOFF, RUNOFF[1:]):
        direction = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        normal = Vector((-direction.y, direction.x))
        for row in range(7):
            t = row / 7
            center = Vector((blend(a[0], b[0], t), blend(a[1], b[1], t)))
            radius = blend(a[2], b[2], t)
            for i in (-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5):
                position = center + normal * (radius * i * .226 + rng.uniform(-.125, .125))
                points.append(Vector((position.x, -position.y)))
    points, _, faces, *_ = delaunay_2d_cdt(points, [], [list(range(len(outline)))], 1, 0.0005, False)
    vertices, colors = [], []
    for x, y in points:
        clearance = terrain.developed_clearance(x, -y)
        vertices.append((x, y, terrain.land_height(x, -y, clearance)))
        colors.append(terrain.color(x, -y, clearance))
    top = art.MeshBatch()
    top.add(vertices, faces, smooth=True)
    return color_object(top, "Terrain · Weathered sedge and mineral soil", surface, colors)


def stratum_maps(folder):
    """Grade the sampled rock against the campus's vertex-colored geology.

    The CC0 color, tangent normal, and roughness maps come from Dark Rock,
    photographed by Amal Kumar for Poly Haven.
    """
    sources = Path(__file__).resolve().parents[2] / "art/source/campus-stone"
    photograph = bpy.data.images.load(str(sources / "diffuse.jpg"))
    photograph.scale(256, 256)
    width, height = photograph.size
    pixels = np.empty(width * height * 4, dtype=np.float32)
    photograph.pixels.foreach_get(pixels)
    photo = pixels.reshape((height, width, 4))[:, :, :3]
    intensity = np.sum(photo * [.2126, .7152, .0722], axis=2)
    low, high = np.percentile(intensity, [3.0, 98.3])
    contrast = np.clip((intensity - low) / (high - low), 0, 1)
    mineral = .55 + contrast ** .53 * .42
    variation = photo - intensity[:, :, None]
    graded = np.clip(mineral[:, :, None] + .34 * variation, 0, 1)
    albedo = folder / "coastal-rock-mineral.jpg.png"
    art.write_png(albedo, np.flipud((graded * 255).astype(np.uint8)))
    bpy.data.images.remove(photograph)
    maps = {
        "Mineral aggregate": (albedo, "sRGB", 256),
        "Mineral relief": (sources / "normal.png", "Non-Color", 256),
        "Mineral porosity": (sources / "roughness.jpg", "Non-Color", 96),
    }
    for key, (path, space, resolution) in maps.items():
        image = bpy.data.images.load(str(path))
        image.colorspace_settings.name = space
        if image.size[0] > resolution:
            image.scale(resolution, resolution)
        image.pack()
        maps[key] = image
    return maps


def bedrock(edge, terrain, surface):
    vertices, colors, uvs = [], [], []
    reference = Vector((0, 3.7))
    distance = [0.0]
    for previous, following in zip(edge, edge[1:] + edge[:1]):
        distance.append(distance[-1] + (following - previous).length * .216)
    ledges = [
        (0, 1), (-.61, 1.002), (-1.52, 1.005), (-2.80, 1.002), (-4.15, .997),
        (-5.48, .996), (-7.37, .988), (-9.61, .979), (-12.46, .968), (-15.55, .942),
        (-18.97, .901), (-22.85, .847), (-26.2, .763), (-29.7, .690), (-33.8, .584),
        (-37.8, .489), (-41.30, .320),
    ]
    slate, shadow, oxidized, moss = map(art.linear, ("767d7c", "394350", "827467", "4c6248"))
    for band, (depth, scale) in enumerate(ledges):
        for i, point in enumerate(edge):
            t = i * math.tau / len(edge)
            x, z = point
            initial = terrain.height(x, z)
            if not band:
                vertices.append((x, -z, initial))
                colors.append((*moss, 1))
                uvs.append((distance[i], initial * .204))
                continue
            ribs = (.67 * math.sin(t * 27 + .92 * math.sin(t * 6) - band * .105)
                    + .29 * math.sin(t * 51 - .13 * band + .34)
                    + .19 * math.cos(t * 83 + .27 * band))
            ridge = (1 - abs(math.sin(t * 19 + math.sin(t * 4) * .95 - band * .13))) ** 7
            seam = .51 + .49 * math.sin(t * 13 + band * .19) ** 2
            erosion = max(0, 1 - abs(math.sin(t * 5 + .23 + .11 * band)) * 3.4)
            skirt = math.sin(t * 3.7 + .76) * .026 * smooth(band / 9)
            radial = scale + skirt + smooth(band / 2.4) * (
                ribs * (.024 + .00074 * band) - ridge * seam * .041 - erosion * .018
            )
            side = reference.lerp(point, radial)
            shear = (-depth * (.098 + .038 * math.cos(t * 5))) * math.sin(t * 2 + .38)
            x = side.x + shear
            z = side.y + shear * .43
            dip = (point.x * .030 - point.y * .060 + 1.15 * math.sin(t * 7 + .8) + ribs * .42)
            height = initial * max(.37, 1 - band / 12) + depth + dip * min(1, band / 7)
            vertices.append((x, -z, height))
            uvs.append((distance[i] + shear * .18, height * .204 + .15 * math.cos(t * 7) + .10 * math.sin(t * 23 - band * .13)))
            band_tone = smooth(.56 + ribs * .38 + math.sin(band * 1.22 + t * 17.0) * .16)
            rust = smooth((math.sin(t * 11) + math.cos(t * 22 + band * .41) - .65) * .49)
            tint = [blend(blend(a, b, band_tone), c, rust * .40) for a, b, c in zip(shadow, slate, oxidized)]
            amount = smooth((3 - band) / 3) * (.48 + .25 * math.sin(t * 18))
            colors.append((*[blend(a, b, amount) for a, b in zip(tint, moss)], 1))
    count = len(edge)
    faces = []
    for band in range(len(ledges) - 1):
        first, second = band * count, (band + 1) * count
        for i in range(count):
            j = (i + 1) % count
            a, b, c, d = first + i, first + j, second + j, second + i
            if (i * 5 + band * 3) % 7 < 4:
                faces.extend(((a, b, d), (b, c, d)))
            else:
                faces.extend(((a, b, c), (a, c, d)))
    faces.append(tuple(range(len(vertices) - count, len(vertices))))
    rng = random.Random(3219)
    for sx, sz, width, extension in [
        (-63, 8, 6.8, 2.97), (-58, -23, 5.9, 2.45), (-46, -39, 6.1, 1.9),
        (42, -48, 6.9, 2.23), (60, -20, 6.4, 2.95), (65, 14, 6.1, 3.28),
        (59, 34, 5.8, 3.39), (50, 49.5, 6.5, 2.90), (36, 54, 5.6, 2.87),
        (20, 52, 5.1, 2.95), (14, 56.5, 5.2, 3.21), (6, 59.6, 5.6, 2.8),
        (-12.4, 55, 5.2, 3.4), (-26, 51, 6.4, 4.25), (-40, 44.5, 5.9, 3.81),
        (-55, 31, 6.9, 3.19),
    ]:
        i = min(range(count), key=lambda pos: (edge[pos].x - sx) ** 2 + (edge[pos].y - sz) ** 2)
        point = edge[i]
        tangent = (edge[(i + 1) % count] - edge[i - 1]).normalized()
        outward = Vector((tangent.y, -tangent.x))
        height = terrain.height(point.x, point.y)
        drift = rng.uniform(-.21, .27)
        start = len(vertices)
        stretch = rng.uniform(1.15, 1.65)
        courses = [
            (.14, -.93, .55), (-.47, .10, .81), (-1.82, .73, .98), (-3.27, .69, .87),
            (-5.56, 1.00, .71), (-7.76, .92, .74), (-10.46, .68, .64), (-13.4, .1, .55),
            (-16.6, -1.92, .45),
        ]
        proportions = [-1, -.62, -.25, .18, .59, .89]
        for row, (drop, offset, span) in enumerate(courses):
            drop *= stretch
            for j, ratio in enumerate(proportions):
                fault = .31 * math.sin(j * 3.8 + i) + .14 * math.sin(j * 2.67 + row * .91)
                ledge = math.sin(j * math.pi / (len(proportions) - 1)) ** 1.45
                ledge *= smooth(row / 2) * smooth((len(courses) - 1 - row) / 2)
                slide = ratio * width * span + row * drift
                interior = -2.94 + drop * .72
                crest = (offset + fault) * extension - .71
                side = point + tangent * slide + outward * blend(interior, crest, ledge)
                datum = height + drop + .48 * math.sin(j * 1.87 + row * .34) * min(1, row * .62)
                if not row:
                    datum = terrain.height(side.x, side.y) - .18
                vertices.append((side.x, -side.y, datum))
                uvs.append((distance[i] + slide * .22, datum * .204 - .07 + .23 * math.sin(i * .82)))
                shade = smooth(.46 + fault * .90 + (row % 3 - 1) * .29)
                colors.append((*[blend(a, b, shade) for a, b in zip(shadow, slate)], 1))
        w = len(proportions)
        for row in range(len(courses) - 1):
            for j in range(w - 1):
                a = start + row * w + j
                faces.extend([(a, a + 1, a + w), (a + 1, a + w + 1, a + w)])
    rock = art.MeshBatch()
    rock.add(vertices, faces, smooth=True)
    obj = color_object(rock, "Terrain · Striated and faulted bedrock", surface, colors)
    mesh = obj.data
    for polygon in mesh.polygons:
        coords = [uvs[mesh.loops[i].vertex_index] for i in polygon.loop_indices]
        seam = len(coords) < 5 and max(u for u, _ in coords) - min(u for u, _ in coords) > distance[-1] * .5
        for index, (u, v) in zip(polygon.loop_indices, coords):
            if seam and u < distance[-1] * .5:
                u += distance[-1]
            mesh.uv_layers.active.data[index].uv = (u, v)
    mesh.set_sharp_from_angle(angle=.64)
    return obj
