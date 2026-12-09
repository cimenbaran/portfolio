"""Deterministic, tileable gallery finishes with glTF-compatible texture inputs."""

import bpy
import numpy as np


def noise(side, frequency, generator):
    lattice = generator.random((frequency, frequency), dtype=np.float32)
    coordinates = np.arange(side) * frequency / side
    left = coordinates.astype(int)
    right = (left + 1) % frequency
    weight = coordinates % 1
    weight = weight * weight * (3 - 2 * weight)
    across = lattice[:, left] * (1 - weight) + lattice[:, right] * weight
    return across[left, :] * (1 - weight[:, None]) + across[right, :] * weight[:, None]


def image(name, pixels, data=False):
    side = pixels.shape[0]
    result = bpy.data.images.new(name, width=side, height=side, alpha=False, is_data=data)
    rgba = np.ones((side, side, 4), np.float32)
    rgba[:, :, :3] = np.clip(pixels, 0, 1)
    result.pixels.foreach_set(rgba.ravel())
    result.pack()
    return result


def textured(name, color, roughness, variation, seed, pores=0.05, lateral_grain=0,
             roughness_variation=0, normal_strength=1, metallic=0, side=512):
    generator = np.random.default_rng(seed)
    coarse = noise(side, 5, generator) - 0.5
    fine = noise(side, 39, generator) - 0.5
    flecks = generator.random((side, side)) - 0.5
    boards = generator.random((1, side)) - 0.5
    dark_pores = (flecks < -0.485) * pores
    height = 0.2 * coarse + fine * 0.22 + flecks * 0.075 + boards * lateral_grain * 0.32
    tint = 1 + coarse * variation + fine * 0.13 + flecks * 0.10 - dark_pores + boards * lateral_grain
    albedo = image(name + " | albedo", tint[:, :, None] * np.asarray(color)[None, None, :])
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.28
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.28
    normal = np.stack([-dx, -dy, np.ones(dx.shape)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1)[:, :, None]
    normal_image = image(name + " | normal", normal / 2 + 0.5, data=True)
    material = finish(name, (1, 1, 1), roughness, metallic)
    tree = material.node_tree
    shader = tree.nodes.get("Principled BSDF")
    tex_color = tree.nodes.new("ShaderNodeTexImage")
    tex_color.image = albedo
    tree.links.new(tex_color.outputs["Color"], shader.inputs["Base Color"])
    tex_normal = tree.nodes.new("ShaderNodeTexImage")
    tex_normal.image = normal_image
    normal_map = tree.nodes.new("ShaderNodeNormalMap")
    normal_map.inputs["Strength"].default_value = normal_strength
    tree.links.new(tex_normal.outputs["Color"], normal_map.inputs["Color"])
    tree.links.new(normal_map.outputs["Normal"], shader.inputs["Normal"])
    if roughness_variation:
        gloss = np.clip(roughness + (.56 * coarse + .44 * fine) * roughness_variation + dark_pores, 0, 1)
        step = side // 128
        tex_roughness = tree.nodes.new("ShaderNodeTexImage")
        tex_roughness.image = image(name + " | roughness", gloss[::step, ::step, None], data=True)
        separate = tree.nodes.new("ShaderNodeSeparateColor")
        tree.links.new(tex_roughness.outputs["Color"], separate.inputs["Color"])
        tree.links.new(separate.outputs["Green"], shader.inputs["Roughness"])
    return material


def finish(name, color, roughness=0.45, metallic=0, glow=0, opacity=1):
    material = bpy.data.materials.new("Gallery | " + name)
    material.use_nodes = True
    material.use_backface_culling = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Alpha"].default_value = opacity
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    material.diffuse_color = (*color, opacity)
    return material


def build_palette():
    return {
        "basalt": textured("Honed basalt paving", (0.105, 0.125, 0.146), 0.19, 0.34, 11),
        "concrete": textured("Board-formed concrete", (0.23, 0.22, 0.215), 0.62, 0.29, 17, 0.16, 0.095),
        "dark": finish("Recessed graphite", (0.045, 0.051, 0.060), 0.52),
        "track": finish("Dark anodized framing", (0.085, 0.081, 0.075), 0.38, 0.48),
        "brass": finish("Satin bronze", (0.52, 0.32, 0.15), 0.38, 0.66),
        "brass_dark": finish("Oxidized brass", (0.24, 0.13, 0.064), 0.52, 0.44),
        "ivory": finish("Porcelain maquette", (0.61, 0.56, 0.45), 0.34, 0.12),
        "enamel": finish("Glass ceramic", (0.22, 0.31, 0.32), 0.25, 0.2),
        "sign": finish("Ivory enamel lettering", (0.82, 0.73, 0.61), 0.51, glow=0.24),
        "ink": finish("Etched architectural line", (0.55, 0.59, 0.55), 0.61, glow=0.10),
        "warm": finish("Warm architectural diffuser", (1, 0.58, 0.27), 0.4, glow=2.4),
        "white": finish("Luminous porcelain", (1, 0.83, 0.56), 0.4, glow=1.8),
        "cool": finish("Pale instrument diode", (0.46, 0.71, 0.82), 0.45, glow=1.12),
        "glass": finish("Pale smoke glazing", (0.11, 0.26, 0.31), 0.17, 0.12, opacity=0.40),
        "graphite": finish("Instrument graphite", (0.115, 0.135, 0.14), 0.46, 0.15),
    }


def build_central_palette():
    return {
        "basalt": textured("Tourmaline honed stone", (.112, .095, .076), .226, .43, 61, .055,
                           roughness_variation=.22, normal_strength=.48),
        "concrete": textured("Oiled board-cast concrete", (.185, .167, .146), .62, .43, 29, .23, .15,
                             normal_strength=.85),
        "dark": finish("Shadow graphite", (.026, .025, .024), .68),
        "track": finish("Blackened steel", (.052, .046, .038), .34, .63),
        "brass": finish("Hand brushed bronze", (.47, .28, .13), .32, .72),
        "brass_dark": finish("Patinated bronze", (.17, .106, .055), .45, .57),
        "graphite": finish("Charcoal terrazzo", (.096, .082, .070), .45, .19),
        "ivory": textured("Porcelain maquette", (.55, .503, .415), .35, .34, 82, .094,
                          normal_strength=.48, metallic=.11, side=256),
        "enamel": finish("Oxide ceramic", (.26, .225, .18), .41, .14),
        "glass": finish("Low-iron scale glazing", (.19, .32, .325), .16, .06, opacity=.24),
        "warm": finish("Warm architectural diffuser", (1, .56, .26), .4, glow=2.1),
        "white": finish("Luminous porcelain", (1, .81, .56), .41, glow=1.75),
        "sign": finish("Champagne enamel lettering", (.66, .55, .41), .47, .14, .18),
        "ink": finish("Etched architectural line", (.41, .43, .39), .56, .2, .10),
        "linen": finish("Woven charcoal wool", (.143, .114, .082), .93),
        "terrain": textured("Cast topography", (.205, .184, .153), .67, .47, 3, .17,
                            normal_strength=.72, side=256),
    }
