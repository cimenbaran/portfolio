"""Interior envelope, display bays and fabrications for the Central Gallery."""

import math

from gallery_geometry import TAU, octagon


def floor_tiles(mesh, floor):
    mesh.box("dark", (0, 5.17, floor - .075), (30.4, 18.04, .10))
    for row in range(10):
        near = -3.78 + row * 1.80
        seams = [-15.18]
        seams.extend(-14.65 + column * 2.8 + (row % 2) * 1.40 for column in range(11))
        seams.append(15.18)
        for left, right in zip(seams, seams[1:]):
            width = right - left - .009
            center = ((left + right) * .5, near + .897)
            edge = octagon(center, width, 1.791, .009)
            face = octagon(center, width - .014, 1.777, .005)
            mesh.rings("basalt", [(edge, floor - .064), (edge, floor - .008), (face, floor)])
    mesh.box("track", (0, -3.66, floor + .002), (4.74, .12, .028))
    mesh.box("brass_dark", (0, -3.55, floor + .007), (4.65, .018, .008))
    path = octagon((-4.8, 6.9), 8.82, 8.82, .87)
    mesh.tube("brass_dark", [(x, y, floor + .002) for x, y in path], .012, sides=6, closed=True)


def wall_envelope(mesh, floor):
    left = [(-14.8, floor), (-13.3, floor), (-9.68, 8.45), (-11.18, 8.45)]
    right = [(-x, z) for x, z in reversed(left)]
    for depth in (-1.1, 3.8, 8.7, 12.65):
        for section in (left, right):
            mesh.profile("concrete", section, depth, depth + .46)
            face = [(x * .987, floor + (z - floor) * .95) for x, z in section]
            mesh.profile("track", face, depth - .043, depth + .008)
    for near, far in ((.8, 4.3), (4.37, 8.83), (8.9, 13.38)):
        for direction in (-1, 1):
            section = [(direction * 14.40, floor), (direction * 14.12, floor),
                       (direction * 10.36, 8.18), (direction * 10.62, 8.18)]
            if direction > 0:
                section.reverse()
            mesh.profile("graphite", section, near, far)
            for fraction in (.20, .40, .60, .80):
                depth = near + (far - near) * fraction
                mesh.tube("track", [(direction * 14.10, depth, floor + .15),
                                    (direction * 10.34, depth, 8.08)], .028, sides=6)
            mesh.box("track", (direction * 14.04, (near + far) * .5, floor + .094),
                     (.095, far - near, .176))
    # Board casts and the recessed continuous floor wash frame individually inset bays.
    mesh.box("dark", (0, 13.97, 4.75), (28.3, .32, 7.15))
    for index in range(14):
        x = -13.2 + index * 2.03
        for course in range(7):
            low = 1.37 + course * .96 + (index % 2) * .068
            mesh.box("concrete", (x, 13.73, low + .469), (2.012, .385, .941))
            for pair in (-.79, .79):
                px = x + pair
                mesh.tube("track", [(px, 13.542, low + .448), (px, 13.521, low + .448)], .018, sides=8)
    mesh.box("track", (0, 13.44, 1.37), (27.6, .19, .217))
    mesh.box("warm", (0, 13.34, 1.432), (27.52, .026, .028))
    mesh.box("dark", (0, 13.46, 8.09), (27.65, .30, .28))
    mesh.box("warm", (0, 13.30, 7.979), (24.1, .033, .033))


def annulus(mesh, finish, center, radii, section):
    segments = 112
    for first, second in zip(section, section[1:] + section[:1]):
        vertices = []
        for inset, height in (first, second):
            for index in range(segments):
                angle = index * TAU / segments
                vertices.append((center[0] + (radii[0] + inset) * math.cos(angle),
                                 center[1] + (radii[1] + inset) * math.sin(angle), height))
        faces = [(index, (index + 1) % segments,
                  (index + 1) % segments + segments, index + segments) for index in range(segments)]
        mesh.add(finish, vertices, faces, smooth=True)


def ceiling(mesh):
    # A deep folded perimeter leaves a dark central soffit above the floating annulus.
    outline = [(-9.75, -1.6), (9.75, -1.6), (10.7, 11.86), (9.6, 13.18),
               (-9.6, 13.18), (-10.7, 11.86)]
    mesh.slab("dark", outline, 8.33, 8.54)
    for side in (-1, 1):
        x = side * 8.64
        mesh.box("concrete", (x, 5.56, 8.13), (2.22, 14.17, .38))
        mesh.box("track", (x - side * .99, 5.56, 8.03), (.118, 14.11, .18))
        for y in (1.4, 5.45, 9.5):
            mesh.box("warm", (x - side * .96, y, 7.936), (.032, 1.35, .019))
    for y in (-.83, 11.95):
        mesh.box("concrete", (0, y, 8.18), (15.41, 1.30, .31))
        mesh.box("track", (0, y + .21, 8.01), (14.9, .074, .075))
    # Rolled sheet, anodized inner side, and two flush diffusers form the same physical fixture.
    center, radii = (-4.05, 7.88), (6.08, 4.07)
    annulus(mesh, "track", center, radii, ((.285, 7.36), (.285, 7.53), (.235, 7.60),
                                           (-.22, 7.60), (-.273, 7.54), (-.273, 7.36),
                                           (-.204, 7.295), (.214, 7.295)))
    annulus(mesh, "brass_dark", center, radii, ((.255, 7.338), (.263, 7.357), (.214, 7.30),
                                                (.182, 7.276), (-.186, 7.276), (-.223, 7.300),
                                                (-.249, 7.339), (-.218, 7.311), (.203, 7.31)))
    annulus(mesh, "white", center, radii, ((.091, 7.271), (.091, 7.293), (-.09, 7.293), (-.09, 7.271)))
    annulus(mesh, "warm", center, radii, ((-.207, 7.284), (-.207, 7.301), (-.239, 7.301), (-.239, 7.284)))
    for index in range(8):
        angle = index * TAU / 8 + .15
        x = center[0] + radii[0] * math.cos(angle)
        y = center[1] + radii[1] * math.sin(angle)
        mesh.tube("track", [(x, y, 7.59), (x, y, 8.34)], .018, sides=7)
        mesh.tube("brass_dark", [(x, y, 7.60), (x, y, 7.68)], .065, sides=10)
    # Small adjustable heads address the wall drawing and cutaway as separate objects.
    for x, y in ((-5.27, 5.18), (-2.24, 5.63), (-.95, 11.48), (-9.91, 11.33), (5.42, 5.62)):
        mesh.box("track", (x, y, 8.27), (.40, .19, .105))
        mesh.tube("track", [(x, y, 8.229), (x, y, 7.851)], .025, sides=7)
        mesh.tube("track", [(x, y - .12, 7.91), (x, y + .32, 7.66)], .114, sides=16)
        mesh.tube("white", [(x, y + .317, 7.665), (x, y + .335, 7.654)], .087, sides=16)


def secondary_bays(mesh, floor):
    # Structural section samples hang in a deep bay behind the model's west flank.
    x, y = -10.40, 12.94
    mesh.box("dark", (x, y + .40, 4.57), (4.08, .31, 4.22))
    mesh.box("concrete", (x, y + .20, 4.55), (3.82, .36, 3.91))
    for side in (-1, 1):
        mesh.box("track", (x + side * 1.96, y - .29, 4.57), (.10, .27, 4.20))
    for z in (2.53, 6.61):
        mesh.box("track", (x, y - .29, z), (3.92, .28, .125))
    mesh.box("warm", (x, y - .319, 6.536), (3.76, .034, .023))
    mesh.box("track", (x, y - .10, 3.01), (3.59, .371, .143))
    mesh.lettering("sign", "ROOF CONSTRUCTION", (x - 1.66, y - .294, 2.981), .127,
                   spacing=1.13, depth=.003)
    for index in range(4):
        sx = x - 1.40 + index * .84
        section = [(sx - .23, 3.28), (sx + .34, 3.28), (sx + .34, 4.11),
                   (sx + .18, 4.11), (sx + .18, 3.50), (sx - .09, 3.50),
                   (sx - .09, 4.65), (sx - .23, 4.65)]
        mesh.profile("brass_dark", section, y - .27, y + .035)
        mesh.box("track", (sx + .037, y + .062, 4.18), (.46, .067, 1.84))
        mesh.tube("brass", [(sx + .03, y - .224, 3.58), (sx + .03, y - .224, 4.58)],
                  .061, sides=10)
        for height in (3.73, 4.03, 4.31):
            mesh.tube("graphite", [(sx + .03, y - .224, height),
                                   (sx + .03, y - .224, height + .032)], .102, sides=12)
    # Vertical acoustic cassettes are split by dark reveals and held off the board concrete.
    x, y = 5.54, 13.16
    mesh.box("dark", (x, y + .12, 4.55), (5.84, .4, 6.42))
    for panel in range(5):
        center = x - 2.24 + panel * 1.12
        mesh.box("graphite", (center, y + .02, 4.52), (1.062, .16, 5.99))
        for index in range(6):
            sx = center + (index - 2.5) * .158
            mesh.box("track", (sx, y - .103, 4.52), (.074, .135, 5.81))
            if index % 2 == 0:
                mesh.box("brass_dark", (sx + .035, y - .174, 4.52), (.013, .017, 5.808))
    for z in (1.51, 7.51):
        mesh.box("track", (x, y - .13, z), (5.56, .26, .143))
    mesh.box("warm", (x, y - .145, 7.44), (5.46, .024, .023))
    for sx in (x - 2.87, x + 2.87):
        mesh.box("track", (sx, y - .102, 4.55), (.10, .146, 6.154))
    # A visually lightweight bench sits in the quiet acoustic bay, outside the visitor path.
    rest = (5.4, 11.82)
    mesh.slab("dark", octagon(rest, 4.58, .62, .14), floor, 1.56)
    mesh.rings("brass_dark", [(octagon(rest, 5.02, .89, .16), 1.53),
                             (octagon(rest, 5.09, .95, .19), 1.63),
                             (octagon(rest, 5.03, .90, .16), 1.67)])
    for index in range(3):
        center = (rest[0] + (index - 1) * 1.64, rest[1])
        mesh.rings("linen", [(octagon(center, 1.61, .84, .09), 1.664),
                             (octagon(center, 1.61, .84, .09), 1.766),
                             (octagon(center, 1.55, .78, .07), 1.80)])
