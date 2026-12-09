# Asset manifest

| Runtime asset                                            | Source and rights                                                                                                                                                            | Generation and export                                                                                                                                                 |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `exterior.glb` and `gallery.glb`                         | Original pavilion, forecourt, Central Gallery, fabrication maquette, and mounted lettering.                                                                                  | `tools/blender/exterior.py`, `gallery.py`, and `gallery_*.py`. Meter scale, UV-mapped PBR materials, named exhibit anchors, and architecture lights.                  |
| `campus-landform.glb`                                    | Original landform, paving, and trees. Cliff textures derive from Amal Kumar’s [Dark Rock](https://polyhaven.com/a/dark_rock) under [CC0 1.0](https://polyhaven.com/license). | `tools/blender/campus.py` and its helpers build the fractured cliff, layered leaf crowns, and instanced planting. Source rock maps are in `art/source/campus-stone/`. |
| `district-{ai,product,research}-{exterior,interior}.glb` | Original cylinder, transparent pavilion, observatory, exhibition structures, and interpretive artifacts.                                                                     | `tools/blender/pavilions_atelier.py`. Named entrance and exhibit anchors, local coordinates, PBR materials, glazing, and warm luminaires.                             |
| `district-{graphics,software}-{exterior,interior}.glb`   | Original folded Graphics Studio, modular Systems Center, and their signed interpretive displays.                                                                             | `tools/blender/pavilions_studio.py` and its helpers. Local coordinates with named entrance and exhibit anchors.                                                       |
| `district-*-lod.glb`                                     | Vertex-colored variants of the original exterior models.                                                                                                                     | `tools/blender/district_lod.py`. Four material batches, same silhouette and doorway, and exported color attributes.                                                   |
| `exhibit-poster.jpg`                                     | Original Blender still from the authored Central Gallery.                                                                                                                    | Rendered from the central maquette camera.                                                                                                                            |
| `museum-poster.jpg` and `museum-arrival*.jpg`            | Original browser stills of the campus overview and cinematic entrance.                                                                                                       | `node tools/capture-arrival-stills.mjs` captures the overview and both opening frames against the local development server.                                           |
| `glasshouse-sky.jpg` and `glasshouse-sunset.hdr`         | Greg Zaal, [Glasshouse Sunset](https://polyhaven.com/a/glasshouse_sunset), [CC0 1.0](https://polyhaven.com/license).                                                         | The photo feeds offline previews. The HDR provides material illumination. The browser generates the visible sky through `src/scene/dusk.frag` and `cloudVolume.ts`.   |
| `kiara-dusk-ridgeline.jpg`                               | Greg Zaal, [Kiara 9 Dusk](https://polyhaven.com/a/kiara_9_dusk), [CC0 1.0](https://polyhaven.com/license).                                                                   | Checksum-verified source retained from the earlier panorama.                                                                                                          |
| `assets/exhibits/*-installation.jpg`                     | Original runtime images of the museum’s interpretive installations. Each caption identifies the gallery image.                                                               | Capture reduced-motion authored views with `node tools/capture-exhibit-stills.mjs` while the development server is running.                                           |
| `assets/exhibits/ceo-tycoon-title.jpg`                   | Digivega Studio title-screen image from Baran’s original portfolio.                                                                                                          | Re-encoded as a JPEG with in-exhibit credit.                                                                                                                          |
| Inter Variable                                           | Rasmus Andersson and contributors, [SIL Open Font License 1.1](https://github.com/rsms/inter/blob/master/LICENSE.txt).                                                       | Pinned Fontsource dependency, served locally as WOFF2.                                                                                                                |

The case-study objects visualize project concepts. Project footage and professional evidence use verified source links. The local `references/` directory holds the user-supplied visual direction.

## Project media

- `teknosa-virtual-world.jpg` reproduces the supplied launch artwork as a local JPEG. [Perakende’s Teknosa launch coverage](https://perakende.org/teknosa-ile-digivegadan-sanal-evren-konsepti/)
- `frostline-hotda-logo.png` is the Heroes of the Dark Ages logo from Frostline Games. [Frostline Games press center](https://frostline.games/en/press-center/)
- `ucl-logo.jpg` uses UCL’s full-name logo on dark purple. [UCL logo guidelines](https://www.ucl.ac.uk/brand-and-experience/brand/visual-guidelines/logo/logo-guidelines)
- `gaze-eeg-demo.gif` is the original 70-frame animation supplied from LinkedIn. `gaze-eeg-demo-still.jpg` is a frame from that animation for reduced motion.
- `ct-segmentation-scan-mask.png` and `dotspot-logo.png` are the original PNGs supplied for the CT Segmentation and DotSpot exhibits.
- `clearframe-logo.png` is a still from the animated logo used on the company site. [ClearFrame logo source](https://github.com/cimenbaran/clearframe.co/blob/main/client/src/assets/logo128x128.gif)
- `image-deblurring-coursework.png` is the original PNG supplied for the Image Deblurring exhibit.

## Audio

The original score, fountain, and navigation cues are synthesized locally. Run `python3 tools/build-audio.py` with NumPy and FFmpeg, then use `npm run assets:build -- --versions-only` to refresh the audio fingerprints. The five MP3s total about 815 KB and load after visitors enable sound.

## Reproduction

Use Blender 5.2.1 LTS, FFmpeg, and KTX-Software 4.4.2 with `toktx` on PATH. Set `MUSEUM_BLENDER` when Blender is outside PATH and the default macOS Applications directory. [Khronos KTX-Software releases](https://github.com/KhronosGroup/KTX-Software/releases)

```sh
npm ci
npm run assets:environment
npm run assets:build -- --previews
```

Without `--previews`, the asset command re-exports the models and preserves existing offline stills. Meshopt uses 14-bit positions for the Central Gallery exterior and 16-bit positions elsewhere. The exterior test pack saved 227 KB gzip with less than 4 mm maximum position error. Outlying interiors use Basis ETC1S for color and zstd-supercompressed UASTC for surface data, packaged as KTX2. The remaining GLBs use WebP, with lossless normal, roughness, and occlusion maps. Vite bundles the Basis transcoder from Three.js. Run `npm run assets:build -- --versions-only` after replacing standalone stills. Raw and intermediate files go to ignored `artifacts/raw/`, browser assets to `public/assets/`, and art reviews to `art/previews/`.
