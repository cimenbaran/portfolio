# Architecture

The museum is a static React 19 and TypeScript application built with Vite. A long-lived React Three Fiber canvas covers the campus and its rooms. The DOM interface handles search, district browsing, exhibit reading, and contact independently of GPU availability.

## Registry and routing

`src/content/museum.ts` registers six districts and 20 exhibits with their contact actions and cross-links. It incorporates the CV case studies from `src/content/cv-projects.ts` and the three work exhibits from `src/content/career-exhibits.ts`. The seven roles in `src/content/experience.ts` also feed the About me chronology. The registry feeds the router, Search panel, and semantic index inserted into the initial HTML at build time. Exhibits with spatial anchors have their own markers and camera framing. Other case studies open over their district’s establishing view. Relative asset paths and hash routes let a static host serve the site from a project subpath. The optional `focus` query chooses the featured district when the URL has no explicit hash.

Zustand tracks the requested route, last arrival, and active request ID. GSAP moves the eye and target together along authored shots that descend to the relevant doorway and cross at the centerline. Plaza transitions take about 3.7 seconds and trips between districts take about 5.2 seconds. An older request cannot report a late arrival. Wheel input picks world geometry under the cursor and zooms around that point. An intentional approach within the pavilion envelope starts the entry sequence. Mouse look adds a damped offset of at most about two degrees when the camera is idle. Reduced motion and initial deep links use direct positioning. The Back icon follows the physical hierarchy. Browser Back and Forward follow visit history.

## Scene and asset lifecycle

`src/navigation/campus-layout.json` places all six pavilions on the same meter-scale plateau. Blender coordinates `(x, y, z)` become `(x, z, -y)` in Three. The six interiors and their kinetic fixtures are assembled at startup and remain mounted while visiting. The plaza reveal waits for the interior requests to settle. Lightweight exteriors stream in parallel and desktop upgrades them one at a time after the overview. A destination request prioritizes its detailed exterior. Nearby visible fixtures advance while distant fixtures retain their pose.

The asset build packs Y-up GLBs with Meshopt geometry, material batches, and instanced terrain planting. Outlying interiors carry KTX2 textures and fetch the bundled Basis transcoder during startup. The sky is generated with a world-space ray march through procedural cloud density. A separate HDR provides material illumination. The pavilion interiors use warm keys and local colored fill. Stone paving varies its roughness across damp patches. The animated basin reprojects two captured frames and blends between them. Its capture is framed around the water from the viewer’s position, so pure look rotation does not invalidate it. Supported compact renderers use smaller captures. Sustained frame-time pressure reduces pixel density and can disable expensive effects. The renderer pauses while the page is hidden.

On a first visit the cover matches the entrance camera in landscape or portrait. Desktop contact shading samples the composer’s existing depth buffer in the color pass to anchor nearby surfaces.

`?stats=1` records the latest browser frame median, draw calls, triangles, pixel ratio, quality tier, and viewport at `window.museumStats`. These readings describe the current session and hardware.

## Accessible interface and fallback

Search opens Museum and About me tabs. Museum presents a horizontal rail of district groups and a searchable index of exhibits, destinations, and work history. About me provides a profile, contact links, and a chronology with a shortcut to the three career exhibits in the Software district. Existing Professional History links open that district. Spatial markers and physical hit regions provide navigation in the scene. Exhibit information remains keyboard-scrollable in the side or portrait sheet. Failed asset loads, absent WebGL, and lost graphics contexts keep the same routes and content over a static rendering of the campus.

## Outdoor effects and audio

The runoff pools follow connected depressions in the triangulated streambed. Blender rejects a pool level if its connected wet component reaches the island’s boundary. Four warm ivory searchlights sweep at different speeds and angles. Each motorized head, lens, and atmospheric shaft shares its pivot transform. The fixed fittings and moving parts render in four batched draws, with a cheaper shaft shader on compact devices. Reduced motion holds the current pose.

The opt-in Web Audio mixer loads and decodes a local score, a fountain loop, and three navigation cues. It suspends playback when muted or hidden. A saved preference starts playback after visitor input. Camera position sets the fountain’s gain and stereo pan. `tools/build-audio.py` synthesizes the five clips.

## Demonstration adapters

A case study may reference a versioned demo manifest with capability requirements. `src/exhibits/demo/registry.ts` associates that manifest with a lazy module. An adapter can preload, mount in a supplied host element, pause, resume, and unmount. Its signal aborts pending work when the visitor exits, and the lifecycle disposes a partially mounted demo. The dialog preserves the exhibit route and restores focus and rendering on exit. V1 ships the adapter framework. The brief reserves individual live technical demonstrations for later exhibits.
