"""Generate the shared landform, perimeter promenade, and landscape for all six pavilions."""

import argparse
import json
import math
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import exterior as art
from campus_garden import plant_meadow, tree_canopy
from campus_ground import Terrain, bedrock, colored_material, meadow, smooth, stratum_maps
from campus_terraces import add_retained_gardens, add_runoff

ROOT = Path(__file__).resolve().parents[2]
LAYOUT = json.loads((ROOT / "src/navigation/campus-layout.json").read_text())


def args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--preview-dir", type=Path)
    parser.add_argument("--geometry-dir", type=Path, help="Read companion raw pavilion GLBs from this directory")
    parser.add_argument("--preview-width", type=int, default=1440)
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])


def sample_path(points, closed=False):
    """Centripetal-like low-tension joins with matching tangents at the loop seam."""
    points = [Vector(point) for point in points]
    sampled = []
    count = len(points)
    for i in range(count if closed else count - 1):
        a = points[(i - 1) % count] if closed or i else points[i]
        b = points[i]
        c = points[(i + 1) % count]
        d = points[(i + 2) % count] if closed or i + 2 < count else c
        for j in range(8):
            t = j / 8
            point = b + 0.5 * t * ((c - a) + t * (
                2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)
            ))
            sampled.append(point)
    sampled.append(sampled[0] if closed else points[-1])
    return sampled


def blender_path(points):
    return [(point.x, -point.y) for point in points]


def loops():
    return {
        "loop": sample_path(LAYOUT["loop"], closed=True),
        "arrival": sample_path([(0, 38), (4.25, 43.3), (5.45, 49.10), (5.10, 53.7), (4.55, 55.35)]),
        **{name: sample_path(path) for name, path in LAYOUT["walks"].items()},
    }


def perimeter():
    # Long promontories, then smaller fractures along the exposed headlands.
    edge = sample_path([
        (-65.0, 0), (-60.1, -21), (-53, -38), (-34, -49.4), (-17.4, -47.8),
        (-5.1, -45.7), (7.9, -50.8), (35.3, -49.2), (48.8, -43.1),
        (57.6, -30.2), (64.5, -13), (66.0, 8.6), (62.7, 29.2),
        (59.8, 39.8), (51.0, 49.5), (39.6, 53.7), (32.5, 55.1),
        (26.1, 54.65), (21.3, 52.20), (15.7, 52.86), (11.4, 57.6),
        (4.9, 60.4), (-2.3, 59.0), (-8.9, 56.23), (-16.0, 57.15),
        (-25.5, 54.6), (-30.3, 50.9), (-39.9, 46.2), (-49, 38.4),
        (-56.4, 34.6), (-61.0, 22.0),
    ], closed=True)[:-1]
    for i, point in enumerate(edge):
        angle = i * math.tau / len(edge)
        radial = (point - Vector((0, 4))).normalized()
        var = .51 * math.sin(angle * 18 + .64 * math.sin(angle * 6))
        var += .31 * math.sin(angle * 41 - .44) + .22 * math.cos(angle * 73 + .53)
        edge[i] = point + radial * var
    return edge


def edge_path(points, distance):
    points = [Vector(point) for point in points]
    offsets = []
    for i, point in enumerate(points):
        tangent = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        offsets.append(tuple(point + Vector((-tangent.y, tangent.x)) * distance))
    return offsets



def arrival_edges(stations, widths):
    points = [Vector(point) for point in stations]
    left, right = [], []
    for index, (point, width) in enumerate(zip(points, widths)):
        inward = points[max(0, index - 1)]
        forward = points[min(index + 1, len(points) - 1)]
        tangent = (forward - inward).normalized()
        cross = Vector((-tangent.y, tangent.x)) * width * .5
        left.append(tuple(point + cross))
        right.append(tuple(point - cross))
    return left, right


def deck_skin(left, right, top, bottoms, finish):
    vertices = []
    for a, b, high, low in zip(left, right, top, bottoms):
        vertices.extend([(*a, high), (*b, high), (*a, low), (*b, low)])
    faces = [(1, 0, 2, 3)]
    for i in range(0, len(vertices) - 4, 4):
        faces += [(i + 1, i + 5, i + 4, i), (i, i + 4, i + 6, i + 2),
                  (i + 1, i + 3, i + 7, i + 5), (i + 2, i + 6, i + 7, i + 3)]
    faces.append(tuple(len(vertices) + i for i in (-4, -3, -1, -2)))
    art.batch(finish, "Campus paving").add(vertices, faces)


def arrival_promenade(points):
    count = len(points)
    widths = [5.38 + 2.58 * smooth((i / (count - 1) - .70) / .29) for i in range(count)]
    levels = [0.014 + .43 * smooth((i / (count - 1) - .12) / .62) for i in range(count)]
    edges = arrival_edges(points, widths)
    cantilever = arrival_edges(points, [width + .42 for width in widths])
    opening = [math.sqrt(max(0, 1 - ((y + 50.02) / 3.41) ** 2)) for _, y in points]
    soffit = [h - .74 - 3.87 * (1 - a) * smooth((-y - 43.7) / 3.8) *
              smooth((54.5 + y) / 1.73) for (_, y), h, a in zip(points, levels, opening)]
    deck_skin(*cantilever, [height - .055 for height in levels], soffit, "fascia")
    deck_skin(*edges, levels, [height - .097 for height in levels], "pave0")
    shoulder = [h + .16 for h in levels]
    for side, rim in enumerate(cantilever):
        inner_edge = arrival_edges(points, [width - .32 for width in widths])[side]
        deck_skin(rim if side == 0 else inner_edge, inner_edge if side == 0 else rim,
                  shoulder, [h - .065 for h in levels], "trim")
        for i in range(1, count - 2):
            if abs(points[i][1] + 50.02) > 3.24:
                continue
            a, b = rim[i], rim[i + 1]
            art.tube((*a, soffit[i] + .14), (*b, soffit[i + 1] + .14),
                     .025, "amber", sides=6, zone="Campus lighting")
    for side, edge in enumerate(edges):
        for index in range(2, count - 1):
            a, b = edge[index], edge[index + 1]
            au, bu = (*a, levels[index]), (*b, levels[index + 1])
            if index % 4 != 0 or side:
                art.tube(au, bu, .042, "trim", sides=5, zone="Campus paving")
            if index % 4 == 0:
                x, y = a
                bottom = levels[index]
                art.box(x, y, bottom + .186, .19, .19, .37, "fascia", bevel=.031, zone="Campus paving")
                art.box(x, y, bottom + .348, .155, .149, .063, "amber", bevel=.019, zone="Campus lighting")
        # The last few meters overlook the cliff. Give the upper rail a low
        # structural shadow line and a restrained amber face under the cap.
        start = int(count * (.35 if side == 0 else .43))
        for i in range(start, count - 1):
            a, b = edge[i], edge[i + 1]
            art.tube((*a, levels[i] + .69), (*b, levels[i + 1] + .69), .037,
                     "trim", sides=6, zone="Campus paving")
            if i < start + 4 or i > count - 6:
                art.tube((*a, levels[i] + .648), (*b, levels[i + 1] + .648), .012,
                         "amber", sides=5, zone="Campus lighting")
            if i % 3 == 0:
                art.tube((*a, levels[i] + .025), (*a, levels[i] + .699), .041,
                         "fascia", sides=5, zone="Campus paving")
    # Saw cuts follow a running bond around the curve underfoot.
    left, right = edges
    for i in range(3, count - 2, 2):
        a, b = Vector(left[i]), Vector(right[i])
        height = levels[i] + .006
        for start, end in [(0.03, .31), (.32, .65), (.66, .97)]:
            art.ribbon([tuple(a.lerp(b, start)), tuple(a.lerp(b, end))], .020, height,
                       "fascia", "Campus paving", .012)
    # The terminal fascia connects the two low rail returns.
    a, b = left[-1], right[-1]
    art.tube((*a, levels[-1] + .68), (*b, levels[-1] + .68), .043,
             "trim", sides=6, zone="Campus paving")
    for index in range(7):
        x, y = Vector(a).lerp(Vector(b), index / 6)
        art.tube((x, y, levels[-1]), (x, y, levels[-1] + .68), .043,
                 "fascia", sides=6, zone="Campus paving")


def add_walkways(walkways):
    for name, path in walkways.items():
        if name == "arrival":
            arrival_promenade(blender_path(path))
            continue
        points = blender_path(path)
        if name == "gallery":
            # A widened and level transition joins the formal plaza to the
            # ring route while leaving the central plinth and signs untouched.
            widths = [5.5 + 4.1 * math.sin(i * math.pi / (len(points) - 1)) ** 1.17
                      for i in range(len(points))]
            left, right = arrival_edges(points, widths)
            levels = [.008 - .017 * smooth(i / (len(points) - 1)) for i in range(len(points))]
            deck_skin(left, right, levels, [h - .16 for h in levels], "pave1")
            continue
        width = 4.5 if name == "loop" else 4.1
        elevation = 0.007 if name == "loop" else 0.004
        art.ribbon(points, width + 0.28, elevation - 0.044, "fascia", "Campus paving", 0.20)
        art.ribbon(points, width, elevation, "pave1", "Campus paving", 0.09)
        for side in (-1, 1):
            curb = edge_path(points, side * (width / 2 + 0.025))
            art.ribbon(curb, 0.12, elevation + 0.041, "trim", "Campus paving", 0.093)
            # Intermittent marker lamps keep wayfinding visible without a continuous neon line.
            for i in range(3, len(curb) - 3, 6):
                if name == "loop" and i % 2 == 0 and side == 1:
                    continue
                x, y = curb[i]
                art.box(x, y, 0.045, 0.135, 0.18, 0.034, "amber", zone="Campus lighting")
        for first, next_point in zip(points[2::4], points[3::4]):
            tangent = (Vector(next_point) - Vector(first)).normalized()
            perpendicular = Vector((-tangent.y, tangent.x))
            origin = Vector(first)
            a = origin - perpendicular * (width * 0.48)
            b = origin + perpendicular * (width * 0.48)
            art.ribbon([tuple(a), tuple(b)], 0.024, elevation + 0.002, "fascia", "Campus paving", 0.008)


def add_pads():
    for name, item in LAYOUT["districts"].items():
        if name == "gallery":
            continue
        x, _, z = item["origin"]
        radius = item["width"] * 0.5 + 2.25
        steps = 48
        if name in {"ai", "research"}:
            edge = [
                (x + math.cos(math.tau * i / steps) * radius,
                 -z + math.sin(math.tau * i / steps) * (9.3 + 0.9 * math.cos(math.tau * i / steps) ** 2))
                for i in range(steps)
            ]
        else:
            edge = [(x + u, -z + v) for u, v in [
                (-radius + 2.16, -9.58), (radius - 2.70, -9.58), (radius, -7.65),
                (radius, 4.8), (radius - 2.18, 8.19), (-radius + 1.72, 8.19),
                (-radius, 5.7), (-radius, -6.45),
            ]]
        art.horizontal_prism(edge, -.49, .012, "fascia", "Campus paving")
        art.horizontal_prism(edge, .011, .029, "pave0", "Campus paving")
        art.ribbon([*edge, edge[0]], 0.12, 0.066, "trim", "Campus paving", 0.24)


def preview(directory, geometry, width):
    directory.mkdir(parents=True, exist_ok=True)
    for name, site in LAYOUT["districts"].items():
        files = ["exterior.glb", "gallery.glb"] if name == "gallery" else [
            f"districts/district-{name}-exterior.glb",
            f"districts/district-{name}-interior.glb",
        ]
        for filename in files:
            candidate = geometry / filename
            if not candidate.is_file():
                continue
            before = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=str(candidate))
            imported = set(bpy.data.objects) - before
            x, height, z = site["origin"]
            for obj in imported:
                if obj.parent not in imported:
                    obj.location += Vector((x, -z, height))
    basin = bpy.data.materials.new("Preview · Sealed water")
    basin.diffuse_color = (*art.linear("3d5a66"), 1.0)
    basin.use_nodes = True
    shader = basin.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = basin.diffuse_color
    shader.inputs["Roughness"].default_value = 0.17
    shader.inputs["Metallic"].default_value = 0.46
    before = dict(art.MESHES)
    art.MESHES.clear()
    art.disc(7, -19, 5.497, 0.04, 0.05, "water", "Preview water")
    art.create_batches({"water": basin})
    art.MESHES.clear()
    art.MESHES.update(before)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.cycles.transparent_max_bounces = 6
    scene.render.resolution_x = width
    scene.render.resolution_y = round(width * 9 / 16)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    scene.world = bpy.data.worlds.new("Campus dusk")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.24, 0.32, 0.49, 1)
    background.inputs["Strength"].default_value = 0.42
    sun = bpy.data.lights.new("Last sunlight", "SUN")
    sun.energy = 1.45
    sun.angle = math.radians(6)
    sun.color = (1.0, 0.73, 0.51)
    art.aimed_object(sun, sun.name, (-42, -17, 35), (0, 0, 0))
    for label, eye, target in [
        ("overview", (-46, -103, 57), (0, -4, 0)),
        ("east-walk", (25, -28, 11), (35, -4, 1)),
        ("arrival", (4.24, -56.8, 2.85), (.65, -24, 3.16)),
        ("south-face", (-33, -82, 15.7), (-3, -25.3, -1.6)),
        ("runoff", (24, -69, 9.1), (6.4, -47, -.15)),
    ]:
        camera = bpy.data.cameras.new(label)
        camera.lens = 31
        camera.clip_end = 500
        scene.camera = art.aimed_object(camera, label, eye, target)
        scene.render.filepath = str(directory / f"campus-{label}.jpg")
        bpy.ops.render.render(write_still=True)


def main():
    options = args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    art.RNG.seed(641)
    with tempfile.TemporaryDirectory(prefix="museum-campus-") as temporary:
        maps = art.texture_maps(Path(temporary), size=256)
        pal = art.palette(maps)
        soil = colored_material("Coastal meadow · varied mineral soil", .89, maps, .61)
        strata = colored_material("Eroded basalt · lithified sediment", .83, stratum_maps(Path(temporary)), .78)
        foliage = colored_material("Coastal planting · leaf and bark", .87)
        pal["runoff"] = art.material("Rainwater catchment", "314955", .165, .37)
        paths = loops()
        terrain = Terrain(paths, LAYOUT)
        edge = perimeter()
        ground = meadow(edge, terrain, soil)
        bedrock(edge, terrain, strata)
        add_walkways(paths)
        add_pads()
        add_runoff(ground.data)
        retained = add_retained_gardens(terrain)
        plant_meadow(edge, terrain, foliage, strata, retained)
        tree_canopy(terrain, pal, foliage, retained)
        art.create_batches(pal)
        options.output.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=str(options.output), export_format="GLB",
                                   export_yup=True, export_apply=False, export_gpu_instances=True)
        if options.preview_dir:
            preview(options.preview_dir, options.geometry_dir or options.output.parent, options.preview_width)


if __name__ == "__main__":
    main()
