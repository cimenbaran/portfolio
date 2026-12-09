"""Build the central gallery on Blender 5, with optional Cycles art-review renders.

blender --background --factory-startup --python tools/blender/gallery.py -- --preview
"""

import argparse
from pathlib import Path
import sys

import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

from gallery_architecture import ceiling, floor_tiles, secondary_bays, wall_envelope
from gallery_geometry import GalleryMesh, octagon
from gallery_installation import installation, interpretation
from gallery_materials import build_central_palette

ROOT = SCRIPT_DIR.parents[1]
FLOOR = 1.215
INSTALLATION = (-4.8, 7.7)


def profile_display(mesh):
    # The same materials frame the visitor profile on the other side of the central aisle.
    x, y = 6.75, 6.72
    mesh.rings("graphite", [(octagon((x, y + .09), 3.92, .81, .12), FLOOR),
                            (octagon((x, y + .09), 4.05, .94, .16), FLOOR + .09),
                            (octagon((x, y + .09), 4.05, .94, .16), 1.53)])
    mesh.slab("track", octagon((x, y + .09), 4.03, .93, .15), 1.53, 1.61)
    mesh.box("track", (x, y + .07, 2.67), (4.07, .25, 2.09))
    mesh.box("brass_dark", (x, y - .068, 2.68), (3.96, .093, 1.99))
    mesh.box("dark", (x, y - .103, 2.68), (3.83, .087, 1.88))
    mesh.box("warm", (x - 1.91, y - .132, 2.68), (.022, .015, 1.65))
    label_x = x - 1.58
    mesh.lettering("sign", "BARAN ÇİMEN", (label_x, y - .149, 3.17), .31, spacing=1.085)
    mesh.lettering("ink", "SOFTWARE ENGINEERING", (label_x, y - .149, 2.71), .142, spacing=1.10)
    mesh.lettering("ink", "GRAPHICS  /  INTERACTIVE SYSTEMS", (label_x, y - .149, 2.39), .115,
                   spacing=1.12)
    mesh.box("brass_dark", (x, y - .149, 1.991), (3.16, .016, .018))


def add_anchor(name, x, y, height):
    marker = bpy.data.objects.new(name, None)
    marker.location = (x, y, height)
    bpy.context.collection.objects.link(marker)


def build():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    mesh = GalleryMesh(build_central_palette(), {"basalt": 2.8, "concrete": 2.41,
                                                 "ivory": 1.25, "terrain": .92})
    floor_tiles(mesh, FLOOR)
    wall_envelope(mesh, FLOOR)
    ceiling(mesh)
    secondary_bays(mesh, FLOOR)
    installation(mesh, INSTALLATION, FLOOR)
    interpretation(mesh)
    profile_display(mesh)
    mesh.build()
    add_anchor("ENTRY_GALLERY", 0, -3.57, 1.22)
    add_anchor("EXHIBIT_exhibit", -4.8, 7.7, 4.96)
    add_anchor("EXHIBIT_about", 6.75, 6.50, 2.70)


def area(name, origin, target, power, size, color, width=None):
    data = bpy.data.lights.new(name, type="AREA")
    data.energy = power
    data.color = color
    if width:
        data.shape = "RECTANGLE"
        data.size = width
        data.size_y = size
    else:
        data.shape = "DISK"
        data.size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = origin
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def setup_lighting():
    area("Cool twilight through the entrance", (2.5, -5, 5.9), (-4, 7.5, 2.5), 1670, 5.8,
         (0.49, 0.67, 1), width=12.0)
    area("Warm elliptical ceiling fixture", (-4.2, 7.0, 7.17), (-4.8, 7.7, 2.1), 1450, 5.3,
         (1, 0.68, 0.42))
    area("Architectural rear wall wash", (-.91, 11.68, 7.68), (-.91, 13.44, 5.3), 315, 0.51,
         (1, 0.77, 0.56), width=4.8)
    area("Cutaway bay wash", (-9.91, 11.89, 6.62), (-10.40, 12.84, 3.72), 198, .35,
         (1, .76, .50), width=3.54)
    area("Soft east lounge cove", (6.5, 10.3, 7.65), (5.3, 12.35, 2.8), 770, 2.1,
         (1, 0.63, 0.38), width=5.3)
    area("Left pier graze", (-12.51, 4.65, 2.2), (-13, 8.5, 5.1), 250, 1.3,
         (1.0, 0.67, 0.41))
    area("Mineral sample key", (-5.8, 6.75, 6.95), (-4.8, 7.82, 3.65), 414, 1.48,
         (1, .87, .72))
    area("Twilight reflected in the model glazing", (-1.9, 6, 4.54), (-4.8, 7.82, 3.65), 58, .9,
         (.53, .75, 1))
    world = bpy.context.scene.world
    if world.node_tree is None:
        world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.19, 0.28, 0.47, 1)
    background.inputs["Strength"].default_value = 0.10


def render_views(destination, fast, study):
    setup_lighting()
    destination.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12 if fast else 36
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transparent_max_bounces = 6
    scene.render.resolution_x = 1000 if fast else 1440
    scene.render.resolution_y = 625 if fast else 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.1
    camera = bpy.data.objects.new("Gallery review camera", bpy.data.cameras.new("Gallery review lens"))
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    # Atmospheric glare comes from actual physical emitters.
    try:
        scene.compositing_node_group = bpy.data.node_groups.new("Gallery preview film", "CompositorNodeTree")
        tree = scene.compositing_node_group
        tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        source = tree.nodes.new("CompositorNodeRLayers")
        glare = tree.nodes.new("CompositorNodeGlare")
        glare.glare_type = "FOG_GLOW"
        glare.inputs["Threshold"].default_value = 1.25
        glare.inputs["Strength"].default_value = 0.22
        output = tree.nodes.new("NodeGroupOutput")
        tree.links.new(source.outputs["Image"], glare.inputs["Image"])
        tree.links.new(glare.outputs["Image"], output.inputs["Image"])
    except (AttributeError, KeyError, RuntimeError):
        # The scene still renders if the optional glare node is unavailable.
        scene.compositing_node_group = None
    views = (
        ("gallery-entry", (0.30, -1.22, 3.22), (-3.0, 8.0, 3.40), 23),
        ("gallery-exhibit", (0.20, 0.79, 3.24), (-2.39, 8.32, 3.62), 26),
    )
    for name, origin, target, focal_length in views:
        camera.location = origin
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = focal_length
        scene.render.filepath = str(destination / f"{name}.png")
        bpy.ops.render.render(write_still=True)
        if study and name == "gallery-exhibit":
            study.parent.mkdir(parents=True, exist_ok=True)
            scene.render.image_settings.file_format = "JPEG"
            scene.render.image_settings.quality = 83
            bpy.data.images["Render Result"].save_render(str(study), scene=scene)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "public/assets/gallery.glb")
    parser.add_argument("--preview-dir", type=Path, default=ROOT / "art/previews")
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--preview-only", action="store_true")
    parser.add_argument("--study", type=Path, help="Write a JPEG exhibit still during preview rendering.")
    parser.add_argument("--fast", action="store_true", help="Use quick samples for art review.")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build()
    if not args.preview_only:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=str(args.output), export_format="GLB", export_yup=True,
                                 export_lights=False, export_cameras=False, export_animations=False)
    if args.preview or args.preview_only:
        render_views(args.preview_dir, args.fast, args.study)


if __name__ == "__main__":
    main()
