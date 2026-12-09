"""Build the retaining gardens and the captured-water shelves near the causeway."""

import math
from collections import Counter, defaultdict

import exterior as art


# These pads are garden terraces. The traffic corridors are verified again at
# construction so the same geometry stays usable when the campus layout moves.
GARDENS = [
    (-22.1, 42.9, 5.94, 2.22, 0.22, 0.42),
    (-13.2, 42.4, 4.15, 1.74, -0.05, 0.31),
    (12.90, 42.97, 4.26, 1.96, -.12, .37),
    (18.47, 45.98, 3.5, 1.77, .38, .32),
    (-31.75, 29.76, 4.69, 1.82, -.62, .31),
    (40.1, 25.3, 4.25, 1.92, .23, .29),
    (-39.9, -10.1, 4.67, 2.05, .53, .38),
]


def garden_edge(x, z, a, b, angle, margin=0.0):
    ca, sa = math.cos(angle), math.sin(angle)
    positions = []
    for index in range(50):
        t = index * math.tau / 50
        outline = 1 + .105 * math.sin(t * 3 + .39) + .065 * math.cos(t * 4 - .92)
        u = math.cos(t) * (a - margin) * outline
        v = math.sin(t) * (b - margin) * outline
        positions.append((x + u * ca - v * sa, -z + u * sa + v * ca))
    return positions


def add_retained_gardens(terrain):
    planters = []
    for x, z, a, b, angle, curb in GARDENS:
        border = garden_edge(x, z, a, b, angle)
        if min(terrain.path_clearance(u, -v) for u, v in border) < .18:
            continue
        grade = terrain.height(x, z)
        if grade < -.41:
            continue
        surface = max(.30, grade + curb)
        outer_high = garden_edge(x, z, a, b, angle, .102)
        soil = garden_edge(x, z, a, b, angle, .262)
        count = len(border)
        base = [(px, py, min(surface - .21, terrain.height(px, -py) - .22)) for px, py in border]
        upper = [(px, py, surface - .06) for px, py in border]
        sides = [
            (i, (i + 1) % count, (i + 1) % count + count, i + count)
            for i in range(count)
        ]
        art.batch("fascia", "Campus paving").add(
            [*base, *upper], [*sides, tuple(range(count, count * 2))]
        )
        art.horizontal_prism(outer_high, surface - .07, surface,
                             "trim", "Campus paving")
        art.horizontal_prism(soil, surface - .045, surface + .022,
                             "earth", "Campus paving")
        for i in (30, 37):
            p, q = border[i], border[i + 1]
            art.tube((*p, surface - .13), (*q, surface - .13), .026,
                     "amber", sides=5, zone="Campus lighting")
        planters.append((x, z, surface + .022))
    return planters


def basin_polygon(corners, level):
    """Intersect a terrain face with the water level, then flatten its wet part."""
    result = []
    for a, b in zip(corners[-1:] + corners[:-1], corners):
        if (a.z < level) != (b.z < level):
            hit = a.lerp(b, (level - a.z) / (b.z - a.z))
            result.append((hit.x, hit.y, level))
        if b.z < level:
            result.append((b.x, b.y, level))
    return result


def add_runoff(ground):
    vertices = [vertex.co for vertex in ground.vertices]
    triangles = [tuple(face.vertices) for face in ground.polygons]
    edge_count = Counter(
        tuple(sorted((a, b)))
        for face in triangles
        for a, b in zip(face, face[1:] + face[:1])
    )
    coast = {i for edge, count in edge_count.items() if count == 1 for i in edge}
    neighbors = defaultdict(list)
    for a, b in edge_count:
        neighbors[a].append(b)
        neighbors[b].append(a)

    water = art.batch("runoff", "Watercourse")
    # Flood from each pool floor on the triangulated ground. A component that
    # reaches the cliff edge cannot hold standing water at this elevation.
    for x, z, level in [(-3.1, 48.1, -1.55), (8.0, 50.7, -3.42)]:
        wet = {i for i, point in enumerate(vertices) if point.z < level - .0001}
        seed = min(wet, key=lambda i: (vertices[i].x - x) ** 2 + (vertices[i].y + z) ** 2)
        basin, pending = {seed}, [seed]
        while pending:
            for neighbor in neighbors[pending.pop()]:
                if neighbor in wet and neighbor not in basin:
                    basin.add(neighbor)
                    pending.append(neighbor)
        if basin & coast:
            raise ValueError(f"Runoff pool near ({x}, {z}) spills through the cliff at {level} m")
        for face in triangles:
            if basin.isdisjoint(face):
                continue
            outline = basin_polygon([vertices[i] for i in face], level)
            water.add(outline, [tuple(range(len(outline)))])
