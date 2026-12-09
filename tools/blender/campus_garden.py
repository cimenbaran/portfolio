"""Draw-call-batched scree, dune grasses, and two coastal tree forms."""

import math
import random

import bpy
from mathutils import Vector

import exterior as art

from campus_ground import color_object, field, runoff_excavation


TAU = math.tau
PLANT_ZONES = (
    (-36, 26, 4.9), (-50, 18, 6.0), (-56, 4, 5.4), (-56, -12, 6.3), (-48, -23, 6.0),
    (-48, -36, 5.9), (-23, -40, 6.8), (-10, -38, 6.2), (3, -41, 5.7), (16, -39, 6.7),
    (25, -43, 5.3), (49, -32, 6.8), (55, -22, 5.2), (56, -4, 5.6), (56, 15, 6.2),
    (52, 24, 5.5), (57, 35, 5.4), (50, 45, 5.2), (35, 51, 6.0), (22, 48, 5.2),
    (16, 49, 5.5), (-4, 48, 4.3), (-16, 47, 6.8), (-26, 42, 5.1),
)


def pick(rng, hues):
    return (*art.linear(rng.choice(hues)), 1)


def strand(mesh, positions, color, colors):
    mesh.add(positions, [(0, 1, 2), (1, 3, 2), (2, 3, 4)])
    colors.extend([color] * 5)


def tuft(mesh, colors, rng, origin, size, hues):
    origin = Vector(origin)
    for _ in range(7):
        a = rng.uniform(0, TAU)
        drift = Vector((math.cos(a), math.sin(a), 0))
        normal = Vector((-drift.y, drift.x, 0))
        root = origin + drift * rng.uniform(.018, .20) * size
        height = rng.uniform(.21, .49) * size
        span = height * rng.uniform(.033, .066)
        mid = root + drift * height * .31 + Vector((0, 0, height * .70))
        top = mid + drift * height * .53 + Vector((0, 0, height * .28))
        strand(mesh, [root - normal * span, root + normal * span, mid - normal * span * .64,
                      mid + normal * span * .64, top], pick(rng, hues), colors)


def sprays(mesh, colors, rng, center, radius, hues, count=43):
    center = Vector(center)
    for _ in range(count):
        a = rng.uniform(0, TAU)
        radial = rng.random() ** .60
        height = (1 - radial * radial) ** .5 * rng.uniform(-.54, .54)
        anchor = center + Vector((math.cos(a), math.sin(a) * .78, height)) * (radial * radius)
        direction = Vector((math.cos(a), math.sin(a), rng.uniform(-.13, .43)))
        stalk = radius * rng.uniform(.16, .45)
        spread = direction.cross(Vector((0, 0, 1))).normalized() * stalk * rng.uniform(.22, .33)
        mid = anchor + direction * (stalk * .43)
        vertex = anchor + direction * stalk
        mesh.add([anchor, mid + spread, vertex, mid - spread], [(0, 1, 2), (0, 2, 3)])
        colors.extend([pick(rng, hues)] * 4)


def canopy_pad(mesh, colors, rng, center, radius, hues, compactness):
    """Build a porous crown from overlapping boughs and individually bent leaves."""
    center = Vector(center)
    boughs = [(-.30, -.13, -.04), (.28, -.27, .03), (.31, .28, .14), (-.09, .26, .16)]
    for branch, (x, y, z) in enumerate(boughs):
        bough = center + Vector((x, y * .84, z * compactness)) * radius
        reach = radius * rng.uniform(.43, .55)
        for index in range(15 if radius < .74 else 21):
            t = index * 2.399963 + rng.uniform(-.38, .38)
            arc = math.sqrt(rng.random())
            xz = Vector((math.cos(t), math.sin(t), 0))
            up = math.sqrt(1 - arc * arc) * rng.uniform(-.25, .44) * compactness
            anchor = bough + reach * (xz * arc + Vector((0, 0, up)))
            azimuth = t + rng.uniform(-.58, .58)
            stalk = Vector((math.cos(azimuth), math.sin(azimuth), rng.uniform(-.68, .68))).normalized()
            cross = stalk.cross(Vector((0, 0, 1))).normalized()
            length = radius * rng.uniform(.13, .34)
            spread = length * rng.uniform(.29, .52)
            mid = anchor + stalk * length * .46 + Vector((0, 0, length * .15))
            point = anchor + stalk * length
            hue = pick(rng, hues if branch > 0 else hues[:3])
            dark = tuple(channel * .69 for channel in hue[:3]) + (1,)
            bright = tuple(channel * 1.14 for channel in hue[:3]) + (1,)
            mesh.add([anchor, mid + cross * spread, point, mid - cross * spread],
                     [(0, 1, 2), (0, 2, 3)])
            colors.extend((dark, hue, bright, hue))


def lens(batch, colors, rng, center, radius, direction):
    count = rng.randint(12, 17) if radius > 1.27 else rng.randint(9, 13)
    x, y, z = center
    c, s = math.cos(direction), math.sin(direction)
    length = radius * rng.uniform(1.22, 1.85)
    aspect = radius * rng.uniform(.49, .91)
    thickness = radius * rng.uniform(.38, .92)
    radial = [rng.uniform(.78, 1.21) for _ in range(count)]
    spots = []
    palette = [art.linear(value) for value in ("5a605e", "484e51", "695f50", "535947")]
    tint = rng.choice(palette)
    tint_stack = []
    bands = [(.63, -.46), (1.0, -.075), (.85, .13), (.67, .42), (.38, .65)]
    if radius > 1.27:
        bands.insert(3, (.82, .224))
    if radius < .53:
        bands.pop(2)
    for band, (width, height) in enumerate(bands):
        for i in range(count):
            a = i * TAU / count + rng.uniform(-.105, .105)
            u = math.cos(a) * length * width * radial[i]
            v = math.sin(a) * aspect * width * radial[i]
            shear = band * radius * .053
            spots.append((x + u * c - v * s + shear * c, y + u * s + v * c + shear * s,
                          z + thickness * (height + rng.uniform(-.084, .083)) + u * .13))
            color_scale = [0.72, 0.83, 1.03, .89, 1.05, 1.12][band] * rng.uniform(.88, 1.12)
            tint_stack.append((*[channel * color_scale for channel in tint], 1))
    faces = []
    for band in range(len(bands) - 1):
        for i in range(count):
            index = band * count + i
            neighbor = band * count + (i + 1) % count
            faces.extend([(index, neighbor, neighbor + count), (index, neighbor + count, index + count)])
    faces.append(tuple(range((len(bands) - 1) * count, len(bands) * count)))
    batch.add(spots, faces, smooth=radius < 1.25)
    colors.extend(tint_stack)


def plant_meadow(edge, terrain, foliage, stone, retained=()):
    rng = random.Random(7423)
    plants, stones = art.MeshBatch(), art.MeshBatch()
    plant_colors, stone_colors = [], []
    grasses = []
    grass = ("4d5a42", "606b4e", "7d7e55", "8a8159")
    scrub = ("3e573e", "4d613e", "64734b", "737948")
    autumn = ("67503b", "786139", "8d6842", "937b48")
    offsets = PLANT_ZONES + ((8.85, 52.3, 3.2), (-1.1, 53.4, 2.9), (-9.6, 48.1, 4.3))
    for site, (x, z, reach) in enumerate(offsets):
        for i in range(26):
            a = TAU * i * .381966 + rng.uniform(-.28, .28)
            radius = reach * (i / 26) ** .52 * rng.uniform(.63, 1.08)
            tx, tz = x + math.cos(a) * radius, z + math.sin(a) * radius * .74
            clearance = terrain.developed_clearance(tx, tz)
            if clearance < .61 or runoff_excavation(tx, tz) > .8:
                continue
            root = terrain.land_height(tx, tz, clearance) - .035
            if i % 8 == 0:
                size = rng.uniform(.44, .96)
                lens(stones, stone_colors, rng, (tx, -tz, root), size, a - .14)
            for j in range(2):
                direction = a + j * TAU / 3
                drift = rng.uniform(.075, .61)
                sx, sy = tx + math.cos(direction) * drift, tz + math.sin(direction) * drift
                if terrain.developed_clearance(sx, sy) > .40:
                    grasses.append(((sx, -sy, terrain.height(sx, sy) - .025), rng.uniform(.66, 1.62)))
            if i % 4 == 0 and rng.random() > .12:
                size = rng.uniform(.42, 1.23)
                sprays(plants, plant_colors, rng, (tx, -tz, root + size * .33),
                       size, autumn if site > 19 and i % 3 else scrub, count=29)

    # Fallen stones gather irregularly below outcrops and along joint lines.
    for i, point in enumerate(edge):
        x, z = point
        tone = field(x * .81, z * .69)
        if i % 3 or terrain.developed_clearance(x, z) < 1.42 or rng.random() > .41 + tone * .31:
            continue
        inward = (Vector((0, 4.0)) - point).normalized()
        size = rng.uniform(.61, 2.27)
        for j in range(3):
            base = point + inward * (size * .83 + .61 * j + rng.uniform(-.21, .41))
            loc = (base.x, -base.y, terrain.height(base.x, base.y) - size * .10)
            a = math.atan2(inward.x, inward.y) + rng.uniform(-.43, .49)
            lens(stones, stone_colors, rng, loc, size * (.79 - j * .16), a)
            grasses.append((loc, .62 + size * .50))
    for x, z, size, tilt in [
        (-18.3, 50.4, 2.33, -.36), (-15.7, 52.0, 1.87, -.21), (-12.9, 52.8, 1.60, -.17),
        (13.5, 54.05, 1.61, .03), (16.41, 52.9, 2.16, -.24), (19.3, 52.1, 1.72, -.32),
        (-37.4, 40.3, 1.92, .69), (47.7, 47.5, 1.96, -.22), (52.9, 37.3, 1.85, -.42),
        (-60.35, 17.15, 2.44, 1.32), (-59.35, -11.15, 1.98, 1.21),
    ]:
        h = terrain.height(x, z)
        lens(stones, stone_colors, rng, (x, -z, h - .15), size, tilt)
        for j in range(6):
            phase = j * TAU / 6
            a = x + math.sin(phase) * size * 1.34
            b = z + math.cos(phase) * size * .86
            if terrain.developed_clearance(a, b) > .5:
                grasses.append(((a, -b, terrain.height(a, b) - .038), .91))
    for x, z, height in retained:
        lens(stones, stone_colors, rng, (x + 1.19, -z - .17, height - .065), .56, .91)
        lens(stones, stone_colors, rng, (x - 1.38, -z + .30, height - .067), .45, -.23)
        for j in range(13):
            theta = j * 2.39996
            tx, tz = x + 1.67 * math.cos(theta), z + 1.02 * math.sin(theta)
            grasses.append(((tx, -tz, height - .035), rng.uniform(.70, 1.49)))
            if j % 3 == 0:
                sprays(plants, plant_colors, rng, (tx, -tz, height + .13), .42, scrub, count=32)
    sedges, sedge_colors = art.MeshBatch(), []
    tuft(sedges, sedge_colors, random.Random(392), (0, 0, 0), 1.0, grass)
    prototype = color_object(sedges, "Foliage · Sedge tufts", foliage, sedge_colors)
    for position, scale in grasses:
        instance = prototype.copy()
        bpy.context.collection.objects.link(instance)
        instance.location = position
        instance.scale = (scale * rng.uniform(.8, 1.21), scale, scale * rng.uniform(.7, 1.38))
        instance.rotation_euler.z = rng.uniform(0, TAU)
    bpy.data.objects.remove(prototype, do_unlink=True)
    color_object(stones, "Terrain · Outcrop scree", stone, stone_colors)
    color_object(plants, "Foliage · Low coastal scrub", foliage, plant_colors)


def combine(zone, palettes, extra=None):
    combined = art.MeshBatch()
    colors = []
    for (label, key), source in list(art.MESHES.items()):
        if key != zone:
            continue
        del art.MESHES[(label, key)]
        start = len(combined.vertices)
        combined.vertices.extend(source.vertices)
        combined.faces.extend(tuple(start + index for index in face) for face in source.faces)
        combined.smooth.extend(source.smooth)
        colors.extend([tuple(palettes[label].diffuse_color)] * len(source.vertices))
    if extra:
        additions, pigments = extra
        start = len(combined.vertices)
        combined.vertices.extend(additions.vertices)
        combined.faces.extend(tuple(start + index for index in face) for face in additions.faces)
        combined.smooth.extend(additions.smooth)
        colors.extend(pigments)
    return combined, colors


def replicate(proto, positions, terrain, rng, sizes):
    for x, z, scale in positions:
        if terrain.developed_clearance(x, z) < 1.00 or runoff_excavation(x, z) > .37:
            continue
        root = proto.copy()
        bpy.context.collection.objects.link(root)
        stretch = rng.uniform(*sizes)
        root.location = (x, -z, terrain.height(x, z) - .079)
        root.scale = (scale * stretch, scale * rng.uniform(.87, 1.17), scale * rng.uniform(.86, 1.16))
        root.rotation_euler.z = rng.uniform(0, TAU)
    bpy.data.objects.remove(proto, do_unlink=True)


def tree_canopy(terrain, materials, foliage, retained=()):
    rng = random.Random(8161)
    palm = [Vector((.12, .03, .015)), Vector((-.31, .17, 1.21)),
            Vector((-.25, .29, 2.65)), Vector((.17, .48, 4.00)), Vector((.89, .54, 5.54))]
    zone = "Pine prototype"
    canopy, hues = art.MeshBatch(), []
    needles = ("273d34", "43553b", "576346", "636f46", "768058", "3c4b34")
    for i, (start, end) in enumerate(zip(palm, palm[1:])):
        art.tube(start, end, .239 - i * .043, "bark", sides=9, end_radius=.20 - i * .050, zone=zone)
    for j in range(6):
        a = j * TAU / 6 + rng.uniform(-.20, .20)
        far = Vector((math.cos(a) * .77, math.sin(a) * .71, -.03))
        art.tube(palm[0] + Vector((0, 0, .32)), far, .105, "bark", sides=6, end_radius=.012, zone=zone)
    for band, start in enumerate(palm[1:]):
        for i in range(4 if band < 3 else 2):
            angle = i * TAU / 4 + band * 1.65 + rng.uniform(-.31, .31)
            r = (1 - band * .153) * rng.uniform(1.7, 2.61)
            axis = Vector((math.cos(angle), math.sin(angle), 0))
            hand = start + axis * r * .73 + Vector((.09, 0, .46 + band * .018))
            end = start + axis * r + Vector((.4, .07, .68))
            art.tube(start, hand, .104 - band * .020, "bark", sides=7, end_radius=.044, zone=zone)
            art.tube(hand, end, .045, "bark", sides=6, end_radius=.014, zone=zone)
            canopy_pad(canopy, hues, rng, end + Vector((.1, 0, .15)), r * .57, needles, .73)
            for side in (-1, 1):
                tip = hand + Vector((-.32 * axis.y * side, .40 * axis.x * side, .33)) * r
                art.tube(hand, tip, .029, "bark", sides=6, end_radius=.014, zone=zone)
                canopy_pad(canopy, hues, rng, tip, r * .33, needles, .68)
    canopy_pad(canopy, hues, rng, palm[-1] + Vector((.17, 0, .3)), .86, needles, .75)
    mesh, colors = combine(zone, materials, (canopy, hues))
    proto = color_object(mesh, "Foliage · Windswept pine", foliage, colors)
    for i, (x, z, height) in enumerate(retained):
        if i % 2 == 1:
            continue
        planted = proto.copy()
        bpy.context.collection.objects.link(planted)
        planted.location = (x, -z, height - .04)
        planted.rotation_euler.z = .72 + i * 1.68
        planted.scale = (.94, .84 + .14 * (i % 2), 1.12)
    foreground = [(-17.65, 51.34, 1.16), (13.60, 45.28, .94), (26.37, 48.86, 1.03),
                  (-38.45, 38.42, .98), (49.38, 41.66, .92)]
    pines = foreground + [(x, z, rng.uniform(.62, .92)) for j, (x, z, _) in enumerate(PLANT_ZONES)
                          if j not in {2, 4, 7, 9, 14, 16, 18, 19, 20, 21, 22, 23}]
    replicate(proto, pines, terrain, rng, (.85, 1.27))

    # A branchier broadleaf adds lower clustered canopies and russet color in the arrival gardens.
    leaves, colors = art.MeshBatch(), []
    trunk = [Vector((.04, 0, 0)), Vector((-.15, .083, .85)), Vector((-.11, .26, 1.84)),
             Vector((.27, .22, 2.98)), Vector((.43, .24, 3.29))]
    for j, (u, v) in enumerate(zip(trunk, trunk[1:])):
        art.tube(u, v, .122 - j * .022, "bark", sides=7, end_radius=.106 - j * .029, zone="Broadleaf prototype")
    colorset = ("694a39", "797051", "8c5f42", "9d6745", "8e7950", "83543c")
    for i in range(12):
        phase = i * 2.39996 + rng.uniform(-.19, .19)
        left = trunk[1] if i < 3 else (trunk[2] if i < 9 else trunk[3])
        along = Vector((math.cos(phase), math.sin(phase), .42))
        extent = rng.uniform(.76, 1.31) * (1.18 if i < 8 else .75)
        fork = left + along * extent * .64 + Vector((0, 0, .25))
        tip = fork + along * extent * .51 + Vector((0, 0, .22))
        art.tube(left, fork, .044, "bark", sides=7, end_radius=.026, zone="Broadleaf prototype")
        art.tube(fork, tip, .025, "bark", sides=6, end_radius=.005, zone="Broadleaf prototype")
        canopy_pad(leaves, colors, rng, tip, rng.uniform(.53, .86), colorset, 1.16)
        for side in [-1, 1]:
            secondary = fork + Vector((-along.y, along.x, .54)) * (.39 * side) + along * extent * .31
            art.tube(fork, secondary, .019, "bark", sides=5, end_radius=.006, zone="Broadleaf prototype")
            sprays(leaves, colors, rng, secondary, rng.uniform(.30, .59), colorset, count=38)
    mesh, pigment = combine("Broadleaf prototype", materials, (leaves, colors))
    sites = [(-8.40, 44.74, 1.34), (11.42, 46.77, 1.26), (17.38, 48.49, .94),
             (25.53, 50.59, 1.10), (-24.90, 45.89, 1.24), (-51, 27.2, 1.01),
             (50.48, 36.5, .88), (48.70, -24.0, .87), (-32.21, -42.55, 1.07)]
    proto = color_object(mesh, "Foliage · Copper broadleaf", foliage, pigment)
    for i, (x, z, height) in enumerate(retained):
        if i % 2 == 0:
            continue
        planted = proto.copy()
        bpy.context.collection.objects.link(planted)
        planted.location = (x - .72, -z + .41, height - .04)
        planted.rotation_euler.z = -.90 + i * 1.42
        planted.scale = (1.23, 1.14, 1.28)
    replicate(proto, sites, terrain, rng, (.88, 1.15))
