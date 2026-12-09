"""Fabricated exhibits and engraved interpretation for the Central Gallery."""

import math

from gallery_geometry import TAU, octagon


ROOF_FOLD = ((-2.32, 3.86), (-1.53, 4.45), (-.80, 4.64), (1.37, 4.77),
             (1.72, 4.64), (2.18, 3.88))


def plinth(mesh, center, floor):
    x, y = center
    mesh.slab("dark", octagon(center, 6.72, 3.48, .48), floor, 1.45)
    mesh.rings("graphite", [(octagon(center, 6.86, 3.65, .48), 1.41),
                            (octagon(center, 6.98, 3.77, .49), 1.47),
                            (octagon(center, 6.98, 3.77, .49), 2.15),
                            (octagon(center, 6.94, 3.73, .48), 2.17)])
    mesh.slab("brass_dark", octagon(center, 6.94, 3.73, .48), 2.17, 2.19)
    mesh.rings("track", [(octagon(center, 6.94, 3.73, .48), 2.19),
                         (octagon(center, 6.89, 3.68, .46), 2.233)])
    mesh.slab("dark", octagon(center, 6.59, 3.39, .40), 2.23, 2.242)
    mesh.box("warm", (x, y - 1.746, 1.435), (5.88, .028, .022))
    mesh.box("track", (x + .30, y - 1.886, 1.82), (3.86, .032, .51))
    mesh.box("brass", (x - 1.36, y - 1.906, 1.82), (.021, .012, .24))
    mesh.lettering("sign", "THE MAKING OF THE MUSEUM", (x - 1.20, y - 1.906, 1.865), .174,
                   spacing=1.11, depth=.002)
    mesh.lettering("ink", "EXPLODED ARCHITECTURAL MODEL", (x - 1.19, y - 1.906, 1.708), .086,
                   spacing=1.18, depth=.001)
    for rail_y in (-1.54, 1.54):
        for index in range(25):
            mark = .075 if index % 4 == 0 else .033
            tick_x = x - 2.89 + index * .24
            mesh.box("brass_dark", (tick_x, y + rail_y, 2.245), (.009, mark, .007))


def contour(angle, x, y, level):
    radius = 1 + .078 * math.sin(3 * angle + .49) + .041 * math.cos(5 * angle - .18)
    radius += .019 * math.sin(9 * angle + .7)
    length = (2.52 - .13 * level) * radius
    depth = (1.24 - .05 * level) * radius
    return x + .032 * level + length * math.cos(angle), y + depth * math.sin(angle)


def topography(mesh, x, y):
    for level in range(6):
        rim = [contour(index * TAU / 80, x, y, level) for index in range(80)]
        inner = [((px - x) * .988 + x, (py - y) * .975 + y) for px, py in rim]
        base = 2.244 + level * .052
        mesh.rings("terrain", [(rim, base), (rim, base + .042), (inner, base + .052)])
        edge = [(px, py, base + .045) for px, py in rim]
        if level in (0, 3, 5):
            mesh.tube("brass_dark", edge, .0055, sides=4, closed=True)

    # Engraved contours and a recessed miniature entry apron cut through the strata.
    mesh.box("track", (x + .11, y - .058, 2.556), (3.31, 1.38, .023))
    mesh.box("terrain", (x + .13, y - .437, 2.571), (3.08, .56, .022))
    for index in range(5):
        sy = y - .178 + (index - 2) * .079
        mesh.box("brass_dark", (x - .12, sy, 2.584), (2.61, .006, .004))
    for index in range(7):
        step_y = y - .703 - index * .065
        z = 2.848 - index * .039
        mesh.box("ivory", (x + .38, step_y, z), (.87, .088, .044))
        mesh.box("brass_dark", (x + .38, step_y - .042, z + .023), (.81, .006, .004))
    for side in (-1, 1):
        sx = x + .38 + side * .44
        mesh.tube("brass", [(sx, y - 1.12, 2.711), (sx, y - .714, 2.977)], .009, sides=6)
        for depth, height in ((-1.085, 2.62), (-.84, 2.774)):
            mesh.tube("brass_dark", [(sx, y + depth, height), (sx, y + depth, height + .106)],
                      .006, sides=6)


def pavilion_cutaway(mesh, x, y):
    deck, bottom, top = 2.887, 2.926, 3.54
    front, back = y - .64, y + .73
    mesh.slab("brass_dark", octagon((x, y), 3.95, 1.60, .065), deck - .071, deck - .025)
    mesh.slab("enamel", octagon((x, y), 3.88, 1.54, .062), deck - .027, deck)
    mesh.box("track", (x, y, deck - .093), (3.77, 1.42, .044))
    for index in range(7):
        sx = x - 1.71 + index * .570
        mesh.box("track", (sx, y + .03, deck - .085), (.060, 1.63, .064))
        for side in (-1, 1):
            foot = (sx, y + side * .68, 2.577)
            head = (sx, y + side * .57, deck - .097)
            mesh.tube("brass_dark", [foot, head], .0185, sides=6)
            mesh.box("brass", (sx, y + side * .68, 2.572), (.096, .073, .016))
    # Omit the middle two glazing leaves to reveal the details of the actual hall.
    for index in range(11):
        start = x - 1.817 + index * .33
        finish = start + .319
        if index not in (5, 6):
            mesh.box("glass", ((start + finish) / 2, front, (bottom + top) / 2),
                     (finish - start, .013, top - bottom))
        mesh.box("track", (start, front, (bottom + top) / 2), (.026, .054, top - bottom + .055))
        mesh.box("brass", (start, front - .027, (bottom + top) / 2), (.012, .008, top - bottom))
        mesh.box("track", (start, back, (bottom + top) / 2), (.027, .040, top - bottom))
    for side in (-1, 1):
        sx = x + side * 1.817
        mesh.box("glass", (sx, y + .04, (bottom + top) / 2), (.016, 1.34, top - bottom))
        mesh.box("track", (sx, y + .04, top), (.056, 1.40, .039))
        mesh.box("track", (sx, y + .04, bottom), (.056, 1.40, .040))
    for depth in (front, back):
        mesh.box("track", (x, depth, top + .008), (3.68, .072, .051))
        mesh.box("brass_dark", (x, depth, bottom - .015), (3.67, .062, .042))
    mesh.box("track", (x - .51, front - .029, top - .103), (.694, .098, .055))
    mesh.box("warm", (x - .51, front - .057, top - .134), (.593, .028, .016))
    for side in (-1, 1):
        sx = x - .51 + side * .34
        mesh.box("track", (sx, front - .054, 3.194), (.037, .083, .49))
    mesh.ellipse("warm", (x - .69, y + .29, 3.394), (.68, .31), .009, segments=40, sides=5)
    mesh.slab("ivory", octagon((x - .70, y + .31), .87, .46, .09), 2.890, 3.014)
    mesh.slab("track", octagon((x + .63, y + .42), .83, .29, .049), 2.889, 3.057)
    mesh.box("sign", (x + .63, y + .27, 3.019), (.57, .016, .036))


def exposed_roof(mesh, x, y):
    # The dark machined structure continues beyond the mineral face sheets.
    for index in range(7):
        rib_y = y - 1.045 + index * .345
        line = [(x + px, rib_y, height - .082) for px, height in ROOF_FOLD]
        section = [(px, height + .016) for px, _, height in line]
        section += [(px, height - .076) for px, _, height in reversed(line)]
        mesh.profile("track", section, rib_y - .026, rib_y + .026)
        mesh.tube("brass_dark", [(px, depth - .029, height - .055) for px, depth, height in line],
                  .015, sides=6)
        for node in (1, 2, 3, 4):
            px, _, height = line[node]
            mesh.tube("brass", [(px, rib_y - .028, height - .020), (px, rib_y - .042, height - .020)],
                      .014, sides=8)
    for column in (1, 2, 3, 4):
        px, height = ROOF_FOLD[column]
        mesh.box("track", (x + px, y, height - .092), (.032, 2.16, .038))
    # The leading folded fascia gives the face sheets a machined edge along the cut.
    for index, ((u, h), (v, k)) in enumerate(zip(ROOF_FOLD, ROOF_FOLD[1:])):
        if index == 3:
            continue
        start, end = u + .012, v - .012
        rise = (k - h) / (v - u)
        h += .012 * rise
        k -= .012 * rise
        fascia = [(x + start, h - .146), (x + end, k - .146), (x + end, k), (x + start, h)]
        mesh.profile("ivory", fascia, y - 1.055, y - .905)
        mesh.tube("brass_dark", [(x + start, y - 1.066, h - .119),
                                 (x + end, y - 1.066, k - .119)], .009, sides=6)
    # The near bay and a half-width end bay expose the actual fasteners and folded beams.
    for bay, (near, far) in enumerate(((-.756, -.379), (-.368, .019), (.030, .419),
                                       (.430, .816), (.827, 1.065))):
        for edge, ((u, h), (v, k)) in enumerate(zip(ROOF_FOLD, ROOF_FOLD[1:])):
            if edge >= 3 and bay in (0, 1):
                continue
            a, b = u + .008, v - .008
            near_z = h + (k - h) * ((a - u) / (v - u))
            far_z = h + (k - h) * ((b - u) / (v - u))
            section = [(x + a, near_z - .062), (x + b, far_z - .062),
                       (x + b, far_z), (x + a, near_z)]
            mesh.profile("ivory", section, y + near, y + far)
            for px, height in ((a + .033, near_z), (b - .033, far_z)):
                surface = height + (k - h) * ((px - (a if px < (a + b) / 2 else b)) / (v - u))
                mesh.tube("brass_dark", [(x + px, y + near + .036, surface - .003),
                                        (x + px, y + near + .036, surface + .006)], .011, sides=6)
    for sx, sy, z in ((-1.64, -.62, 4.31), (1.59, -.59, 4.56), (-1.64, .64, 4.31), (1.59, .64, 4.56)):
        mesh.tube("brass", [(x + sx, y + sy, 2.594), (x + sx, y + sy, z)], .014, sides=8)
        mesh.tube("track", [(x + sx, y + sy, 2.575), (x + sx, y + sy, 2.674)], .039, sides=10)
        mesh.tube("brass_dark", [(x + sx, y + sy, z - .14), (x + sx, y + sy, z - .065)], .032, sides=8)


def specimen_tray(mesh, x, y):
    # Three labeled fragments expose the same construction materials as the model.
    sx = x + 2.80
    mesh.slab("track", octagon((sx, y - .10), .57, 2.52, .072), 2.24, 2.297)
    for sy, finish, material in ((y - .87, "ivory", "MINERAL SKIN"),
                                  (y - .12, "brass_dark", "SILL EXTRUSION"),
                                  (y + .63, "terrain", "SUBSTRATE")):
        mesh.box("dark", (sx, sy, 2.298), (.438, .65, .016))
        mesh.box("track", (sx, sy + .067, 2.32), (.34, .258, .036))
        if finish == "brass_dark":
            section = [(sx - .168, 2.332), (sx + .168, 2.332), (sx + .168, 2.445),
                       (sx + .136, 2.445), (sx + .136, 2.368), (sx - .125, 2.368),
                       (sx - .125, 2.445), (sx - .168, 2.445)]
            mesh.profile(finish, section, sy - .065, sy + .198)
            mesh.box("glass", (sx, sy + .07, 2.41), (.013, .261, .108))
        else:
            for level in range(3):
                mesh.slab(finish, octagon((sx + .025 * level, sy + .067), .34 - .061 * level,
                                         .235 - .021 * level, .029),
                          2.338 + level * .039, 2.377 + level * .039)
        mesh.lettering("sign", material, (sx, sy - .205, 2.309), .047,
                       spacing=1.13, depth=.001, align="CENTER", rotation=(0, 0, 0))


def installation(mesh, center, floor):
    x, y = center
    plinth(mesh, center, floor)
    topography(mesh, x, y + .14)
    pavilion_cutaway(mesh, x, y + .14)
    exposed_roof(mesh, x, y + .14)
    specimen_tray(mesh, x, y)


def drawing(mesh, x, y, height):
    """The interpretive drawing uses the actual roof fold of the physical cutaway."""
    mesh.box("track", (x + 1.74, y + .031, height + .535), (3.48, .073, 1.07))
    for index in range(8):
        px = x + .15 + index * .45
        mesh.box("graphite", (px, y - .009, height + .52), (.007, .008, .86))
    for index in range(4):
        z = height + .13 + index * .251
        mesh.box("graphite", (x + 1.74, y - .009, z), (3.20, .008, .006))
    xs = [x + 1.75 + u * .64 for u, _ in ROOF_FOLD]
    zs = [height + .22 + (h - 3.85) * .68 for _, h in ROOF_FOLD]
    mesh.tube("sign", [(px, y - .02, h) for px, h in zip(xs, zs)], .012, sides=6)
    for px, h in zip(xs[1:-1], zs[1:-1]):
        mesh.box("ink", (px, y - .013, height + .153), (.011, .008, .055))
        mesh.box("ink", (px, y - .013, (h + height + .185) / 2),
                 (.006, .008, h - height - .185))
    mesh.box("brass", (x + 1.74, y - .014, height + .20), (2.88, .010, .012))


def interpretation(mesh):
    # Slab, stepped frame and dark reveal anchor the signage directly into a wall bay.
    x, y = -.83, 13.05
    mesh.box("dark", (x, y + .145, 4.53), (5.47, .34, 4.46))
    mesh.box("brass_dark", (x, y + .075, 4.53), (5.24, .22, 4.22))
    mesh.box("dark", (x, y + .011, 4.53), (5.18, .229, 4.14))
    face = y - .106
    label = x - 1.78
    mesh.box("warm", (x - 2.63, y - .055, 4.53), (.019, .028, 3.99))
    mesh.box("brass_dark", (label + .023, face, 4.86), (.038, .013, 2.71))
    mesh.lettering("sign", "CENTRAL GALLERY", (label + .18, face, 6.16), .18, spacing=1.19)
    mesh.lettering("sign", "The Making of\nthe Museum", (label + .18, face, 5.54), .493, spacing=1.025)
    drawing(mesh, label + .13, face - .004, 3.46)
    mesh.lettering("ink", "SECTION THROUGH THE GALLERY", (label + .17, face, 3.173), .101, spacing=1.18)
    mesh.lettering("ink", "ARCHITECTURE & REAL-TIME GRAPHICS", (label + .17, face, 2.977),
                   .083, spacing=1.15)
