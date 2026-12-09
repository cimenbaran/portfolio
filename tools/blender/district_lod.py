"""Build texture-free district overview layers from the full-detail local GLBs."""

import argparse
import json
import struct
import sys
from dataclasses import dataclass, field
from pathlib import Path

import bpy


DISTRICTS = ("ai", "graphics", "software", "product", "research")

# The gallery generator packs these two patterned finishes as sRGB textures.
# Decode their mean before writing glTF linear vertex colors.
TEXTURED_SRGB_COLORS = {
    "Board-formed concrete": (.23, .22, .215),
    "Honed basalt paving": (.105, .125, .146),
}


@dataclass
class Batch:
    vertices: list = field(default_factory=list)
    faces: list = field(default_factory=list)
    normals: list = field(default_factory=list)
    colors: list = field(default_factory=list)
    surface: dict | None = None

    def append_faces(self, obj, polygons, color):
        mesh = obj.data
        normal_matrix = obj.matrix_world.inverted_safe().transposed().to_3x3()
        winding_flip = obj.matrix_world.determinant() < 0
        vertex_lookup = {}
        for polygon in polygons:
            loop = list(polygon.loop_indices)
            if winding_flip:
                loop.reverse()
            face = []
            for loop_index in loop:
                index = mesh.loops[loop_index].vertex_index
                if index not in vertex_lookup:
                    vertex_lookup[index] = len(self.vertices)
                    self.vertices.append(tuple(obj.matrix_world @ mesh.vertices[index].co))
                face.append(vertex_lookup[index])
                self.normals.append(tuple((normal_matrix @ mesh.corner_normals[loop_index].vector).normalized()))
                self.colors.append(color)
            self.faces.append(tuple(face))


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path)
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])


def materials_in(path):
    with path.open("rb") as handle:
        magic, version, _ = struct.unpack("<4sII", handle.read(12))
        length, chunk = struct.unpack("<I4s", handle.read(8))
        if (magic, version, chunk) != (b"glTF", 2, b"JSON"):
            raise ValueError(f"Invalid glTF 2.0 binary: {path}")
        document = json.loads(handle.read(length))
    return {item["name"]: item for item in document["materials"]}


def bucket_of(material):
    if material.get("alphaMode") == "BLEND":
        return "Glazing"
    if "lettering" in material["name"].lower():
        return "Lettering"
    if "emissiveFactor" in material:
        return "Architectural lighting"
    return "Opaque envelope"


def pigment(material):
    pbr = material.get("pbrMetallicRoughness", {})
    factor = pbr.get("baseColorFactor", [1, 1, 1, 1])
    if "baseColorTexture" not in pbr:
        return tuple(factor)
    matte_color = TEXTURED_SRGB_COLORS[material["name"].split(" | ")[-1]]
    linear_color = [channel / 12.92 if channel <= .04045 else ((channel + .055) / 1.055) ** 2.4
                    for channel in matte_color]
    return (*(channel * factor[index] for index, channel in enumerate(linear_color)), factor[3])


def batch_material(label, source):
    name = "Overview | " + label
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    tree = material.node_tree
    shader = tree.nodes.get("Principled BSDF")
    pbr = source.get("pbrMetallicRoughness", {})
    if label == "Opaque envelope":
        shader.inputs["Roughness"].default_value = .54
        shader.inputs["Metallic"].default_value = .25
    else:
        shader.inputs["Roughness"].default_value = pbr.get("roughnessFactor", 1)
        shader.inputs["Metallic"].default_value = pbr.get("metallicFactor", 1)

    attribute = tree.nodes.new("ShaderNodeVertexColor")
    attribute.layer_name = "Finish colors"
    tree.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
    if label == "Glazing":
        material.use_backface_culling = not source.get("doubleSided", False)
        material.surface_render_method = "BLENDED"
        shader.inputs["Alpha"].default_value = pigment(source)[3]
    else:
        material.use_backface_culling = label == "Opaque envelope"
    if "emissiveFactor" in source:
        glow = source.get("extensions", {}).get("KHR_materials_emissive_strength", {})
        shader.inputs["Emission Color"].default_value = (*source["emissiveFactor"], 1)
        shader.inputs["Emission Strength"].default_value = glow.get("emissiveStrength", 1)
    return material


def build_mesh(label, batch):
    name = "Overview | " + label
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(batch.vertices, [], batch.faces)
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", [True] * len(batch.faces))
    mesh.normals_split_custom_set(batch.normals)
    colors = mesh.color_attributes.new(name="Finish colors", type="BYTE_COLOR", domain="CORNER")
    colors.data.foreach_set("color", [component for entry in batch.colors for component in (*entry[:3], 1)])
    mesh.color_attributes.active_color = colors
    material = batch_material(label, batch.surface)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)


def assemble(source, output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    originals = materials_in(source)
    bpy.ops.import_scene.gltf(filepath=str(source))
    bpy.context.view_layer.update()
    all_objects = list(bpy.context.scene.objects)
    entries = [(obj.name, obj.matrix_world.copy()) for obj in all_objects if obj.type == "EMPTY" and obj.name.startswith("ENTRY_")]
    batches = {}
    for obj in all_objects:
        if obj.type != "MESH":
            continue
        surfaces = {}
        for face in obj.data.polygons:
            surfaces.setdefault(face.material_index, []).append(face)
        for material_index, polygons in surfaces.items():
            slots = obj.material_slots
            specification = originals[slots[material_index].material.name]
            label = bucket_of(specification)
            batch = batches.setdefault(label, Batch(surface=specification))
            batch.append_faces(obj, polygons, pigment(specification))

    for obj in all_objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    for name, matrix in entries:
        anchor = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(anchor)
        anchor.matrix_world = matrix
    for label, batch in batches.items():
        build_mesh(label, batch)
    bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", export_yup=True,
                              export_texcoords=False, export_lights=False, export_cameras=False)
    print(f"{output.name}: {len(batches)} material batches / {sum(len(batch.faces) for batch in batches.values()):,} polygons")


def main():
    options = parse_args()
    target = options.output_dir or options.input_dir
    target.mkdir(parents=True, exist_ok=True)
    for identifier in DISTRICTS:
        source = options.input_dir / f"district-{identifier}-exterior.glb"
        output = target / f"district-{identifier}-lod.glb"
        assemble(source, output)


if __name__ == "__main__":
    main()
