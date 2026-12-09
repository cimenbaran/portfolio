"""Batched primitives and fabrication profiles for the central gallery."""

import math
from collections import defaultdict

import bpy
from mathutils import Vector

TAU = math.tau


class GalleryMesh:
    """Accumulate geometry into one renderable batch per display finish."""

    def __init__(self, palette, texture_scales=None):
        self.palette = palette
        self.texture_scales = {"basalt": 3.6, "concrete": 3.6, **(texture_scales or {})}
        self.batches = defaultdict(lambda: ([], [], []))

    def add(self, finish, vertices, faces, smooth=False):
        destination_vertices, destination_faces, smooth_faces = self.batches[finish]
        offset = len(destination_vertices)
        destination_vertices.extend(vertices)
        destination_faces.extend(tuple(index + offset for index in face) for face in faces)
        if smooth:
            smooth_faces.extend(range(len(destination_faces) - len(faces), len(destination_faces)))

    def slab(self, finish, outline, bottom, top):
        self.rings(finish, [(outline, bottom), (outline, top)])

    def rings(self, finish, levels):
        """Join successive closed horizontal outlines with matching vertex counts."""
        vertices = [(x, y, height) for outline, height in levels for x, y in outline]
        count = len(levels[0][0])
        faces = [tuple(reversed(range(count))), tuple(range(len(vertices) - count, len(vertices)))]
        for level in range(len(levels) - 1):
            start = level * count
            for index in range(count):
                neighbor = (index + 1) % count
                faces.append((start + index, start + neighbor, start + count + neighbor, start + count + index))
        self.add(finish, vertices, faces)

    def box(self, finish, center, dimensions):
        x, y, z = center
        w, d, h = (item * 0.5 for item in dimensions)
        self.slab(finish, [(x - w, y - d), (x + w, y - d), (x + w, y + d), (x - w, y + d)], z - h, z + h)

    def profile(self, finish, section, near, far):
        """Extrude a counterclockwise elevation (X, Z) along hall depth (Y)."""
        vertices = [(x, depth, z) for depth in (near, far) for x, z in section]
        count = len(section)
        faces = [tuple(range(count)), tuple(reversed(range(count, count * 2)))]
        for index in range(count):
            neighbor = (index + 1) % count
            faces.append((neighbor, index, count + index, count + neighbor))
        self.add(finish, vertices, faces)

    def tube(self, finish, points, radius, sides=8, closed=False):
        """Swept round tubing, with independent radial rings for profile control."""
        vertices = []
        for index, coordinate in enumerate(points):
            if closed:
                previous = points[index - 1]
                following = points[(index + 1) % len(points)]
            else:
                previous = points[max(index - 1, 0)]
                following = points[min(index + 1, len(points) - 1)]
            tangent = (Vector(following) - Vector(previous)).normalized()
            reference = Vector((0, 0, 1)) if abs(tangent.z) < 0.9 else Vector((1, 0, 0))
            u = tangent.cross(reference).normalized()
            v = tangent.cross(u).normalized()
            origin = Vector(coordinate)
            for side in range(sides):
                angle = side * TAU / sides
                vertices.append(tuple(origin + radius * (math.cos(angle) * u + math.sin(angle) * v)))
        faces = []
        count = len(points) if closed else len(points) - 1
        for ring in range(count):
            next_ring = (ring + 1) % len(points)
            for side in range(sides):
                next_side = (side + 1) % sides
                faces.append((ring * sides + side, ring * sides + next_side,
                              next_ring * sides + next_side, next_ring * sides + side))
        self.add(finish, vertices, faces, smooth=True)
        if not closed:
            self.add(finish, vertices[:sides], [tuple(reversed(range(sides)))])
            self.add(finish, vertices[-sides:], [tuple(range(sides))])

    def ellipse(self, finish, center, radii, radius, segments=96, sides=8):
        points = [(center[0] + radii[0] * math.cos(index * TAU / segments),
                   center[1] + radii[1] * math.sin(index * TAU / segments), center[2])
                  for index in range(segments)]
        self.tube(finish, points, radius, sides=sides, closed=True)

    def lettering(self, finish, body, position, size, spacing=1.06, depth=0.008,
                  align="LEFT", rotation=(math.pi / 2, 0, 0)):
        text = bpy.data.curves.new(body.replace("\n", " "), "FONT")
        text.body = body
        text.size = size
        text.space_character = spacing
        text.align_x = align
        text.space_line = 0.94
        text.extrude = depth
        text.resolution_u = 6
        obj = bpy.data.objects.new("Signage mesh source", text)
        bpy.context.collection.objects.link(obj)
        obj.location = position
        obj.rotation_euler = rotation
        bpy.context.view_layer.update()
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = evaluated.to_mesh()
        self.add(finish, [tuple(obj.matrix_world @ vertex.co) for vertex in mesh.vertices],
                 [tuple(face.vertices) for face in mesh.polygons])
        evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(text)

    def build(self):
        for finish, (vertices, faces, smooth) in self.batches.items():
            material = self.palette[finish]
            mesh = bpy.data.meshes.new(material.name)
            mesh.from_pydata(vertices, [], faces)
            mesh.update()
            for index in smooth:
                mesh.polygons[index].use_smooth = True
            if finish in self.texture_scales:
                uv = mesh.uv_layers.new(name="Meter-scale finish")
                scale = self.texture_scales[finish]
                for face in mesh.polygons:
                    if abs(face.normal.z) > 0.64:
                        axes = (0, 1)
                    elif abs(face.normal.y) > abs(face.normal.x):
                        axes = (0, 2)
                    else:
                        axes = (1, 2)
                    for loop_index in face.loop_indices:
                        coordinate = mesh.vertices[mesh.loops[loop_index].vertex_index].co
                        uv.data[loop_index].uv = tuple(coordinate[axis] / scale for axis in axes)
            obj = bpy.data.objects.new(material.name, mesh)
            bpy.context.collection.objects.link(obj)
            obj.data.materials.append(material)


def octagon(center, width, depth, corner):
    x, y = center
    a, b = width * 0.5, depth * 0.5
    return [(x - a + corner, y - b), (x + a - corner, y - b),
            (x + a, y - b + corner), (x + a, y + b - corner),
            (x + a - corner, y + b), (x - a + corner, y + b),
            (x - a, y + b - corner), (x - a, y - b + corner)]
