# The Engineering Museum
**Baran Çimen · Interactive portfolio redesign · Implementation design specification · v1.0 · 9 December 2026**

Local reference file `references/01-campus.jpg`
*Figure 1. Selected exterior concept B. Art direction reference, not an executable scene or a literal geometry specification.*

A personal portfolio experienced as an explorable, cinematic science-fiction museum. Six destinations reveal professional work, technical research and personal information through architectural exhibits and readable spatial interfaces. The website itself is a demonstration of real-time graphics and software engineering.

**Product principle:** immersion first, information always accessible. Visitors may explore freely, select destinations for cinematic travel, or search the same museum using its integrated command palette. No separate conventional portfolio experience is required.

---PAGE---
# 01 / Product direction and scope

## Decisions agreed with Baran
| Area | Selected direction |
|---|---|
| World | Interactive technology museum; selected exterior concept B |
| Art direction | Restrained cinematic sci-fi, realistic architectural materials, uncluttered composition |
| Opening | Ground-level close-up, then pull back and rise to reveal the campus |
| Districts | Six recognizable building silhouettes, unified material and lighting language |
| Interiors | Spacious galleries combined with laboratory/workstation areas |
| Exhibition UI | Names physically integrated into architecture; details in spatial interfaces |
| Navigation | Free exploration, cinematic transitions, and one Search button |
| Fast access | Compact searchable command palette over the live world |
| Future exhibits | Rooms can transform into interactive technical demonstrations |
| Lighting | Blue hour, warm architectural lighting; not a deep-night neon aesthetic |
| Mobile | Guided cinematic navigation, swipeable destinations and readable spatial information |
| Technology | Best fit for visual quality and UX; recommended stable web-native stack below |

## Release boundaries
**V1:** Complete exterior, six accessible interiors, clickable exhibits with case-study content, introductory sequence, camera navigation, spatial directory, command palette, resume/contact access, mobile adaptation and low-performance recovery.

**Later:** Live ML inference, playable games, Gaussian splat exploration, rendering experiments, systems simulation and BCI demonstrations. Keep exhibit interfaces extensible, but do not implement or advertise unfinished functionality in V1.

**Not in scope:** Multiplayer, accounts, avatar customization, large open-world traversal, mandatory audio, full-day lighting simulation, GPU cloud streaming or an AI chatbot. Avoid procedural filler and distracting game mechanics.

**Reference integrity:** Generated images are mood and composition references. Some earlier pairs repeated unrelated architectural scenes rather than depicting lighting, command palette or mobile UI; the written selections take precedence. Exact names, information architecture, layout, controls, timing and performance budgets below are proposed implementation decisions, not separately approved art references.

---PAGE---
# 02 / World and districts
Local reference file `references/03-districts.jpg`
*Figure 2. Selected distinct silhouettes. Preserve the sparse composition and visual hierarchy; actual campus must contain all six destinations.*

| Destination | Architectural identity and exhibits |
|---|---|
| 01 · Central / Personal Hub | Largest sculptural entrance hall; name, short bio, professional summary, CV, contact and central directory. |
| 02 · AI & ML Lab | Cylindrical or curved research pavilion; image deblurring, CT segmentation, ML and vision exhibits. |
| 03 · Graphics & Game Studio | Angular cantilevered gallery; Teknosa, CEO Tycoon, Unreal work, rendering and 3D reconstruction. |
| 04 · Software & Systems | Modular rectilinear pavilion; backend systems, distributed architecture, Trendyol, KocFinans and relevant technical work. |
| 05 · Innovation Hub | Low transparent pavilion; ClearFrame, DotSpot and customer-facing product engineering. |
| 06 · Research & Academia | Observatory-inspired building; UCL degree, thesis, Sabancı education and academic projects. |

Use a central plaza connected by broad walkways and a clear perimeter loop. Reserve generous gaps between buildings; don't fill empty areas with props. One principal installation per district is sufficient. Allow visitors to identify a building by silhouette without reading a label. Buildings share graphite concrete, glass, brushed metal and restrained amber lighting. Exterior paths should visibly lead to all entrances.

The chosen concept includes a rocky elevated/floating landform; use a single cohesive plateau with restrained mist and a simple distant horizon. Avoid multiple islands, enormous decorative holograms, dense vegetation and excessive sci-fi symbols. Camera and collision boundaries must preserve the illusion of a continuous museum.

---PAGE---
# 03 / Opening and camera choreography
Local reference file `references/02-ground-level.jpg`
*Figure 3. Close-up starting composition. A continuous camera move reveals the full environment.*

## Intro sequence (proposed 5–7 seconds total)
| Time | Camera and interface |
|---|---|
| 0–1 s | First usable frame: close to entrance at eye level, physically mounted museum title visible. Subtle name/title overlay, Skip and Directory available immediately. |
| 1–4 s | Dolly backward and crane upward along a collision-free spline; reveal plaza and neighboring pavilions. Fade initial copy. |
| 4–6 s | Continue into elevated three-quarter campus view. Ease to exploration camera; building targets become interactive. |
| End | Activate drag/orbit/pan/zoom, show understated location indicator, retain quick access. |

Use a continuous camera transform, not a series of disjoint video cuts. Animate camera position and look-at target together with eased interpolation; keep FOV changes subtle. Use a fixed set of authored approach, entry, gallery and exhibit viewpoints. Preload visible geometry and target interior before travel; if not ready, show a short in-world loading indicator and preserve control.

Desktop overview: drag to orbit, shift/right-drag to pan, wheel to zoom; click a building to approach and enter. Inside, offer click-to-move between authored waypoints and limited free look. No mandatory WASD or pointer lock. Esc / Back returns from the selected exhibit; repeated Back returns to gallery, then campus. Cancel transitions on explicit input. Returning visitors and deep links bypass intro; reduced-motion setting uses direct cuts or very short fades.

---PAGE---
# 04 / Interiors and exhibit design
Local reference file `references/05-gallery.jpg`
*Figure 4. Gallery direction: generous space, physical identity, controlled lighting, individual exhibits. Do not reproduce the oversized globe or excessive decorations literally.*

Each district has a compact, purpose-built interior with one principal visual anchor and 2–4 curated exhibit locations. Combine physical display plinths, mounted screens, framed models and quieter demonstration workstations. Keep paths navigable and the camera free of wall clipping. The interior may load as a separate scene through a seamless doorway transition; architectural orientation should remain consistent with the exterior.

**Exhibit states:** idle → hover/focus → selected → camera approach → information open → optional media playback → close/return. Selection should be discoverable through a subtle edge highlight or small indicator, not permanent floating UI clutter.

**Spatial information panel:** Selecting an exhibit places a high-contrast, camera-facing HTML panel next to the exhibit. Display title, one-sentence outcome, a hero image/video and concise project summary. Tabs or sections reveal engineering challenges, architecture, individual contribution, results and links. The first view must be understandable without reading the entire case study.

Use physical mounted lettering for exhibition and project names; descriptive text lives in the spatial interface. Never render long passages as texture-only text. Design HTML controls with real focus, scroll and links. Panels are anchored visually to the exhibit but clamp to viewport bounds; use a stable screen-aligned reading surface when necessary.

Future exhibit hooks may load a sandboxed demonstration scene into the gallery, temporarily control input/camera, then restore prior state on exit. V1 only renders completed content and media; no fake controls or broken placeholders.

---PAGE---
# 05 / Visual system and spatial UI
Local reference file `references/04-signage.jpg`
*Figure 5. Physical lettering and spatial overlays. Holograms are accents, not the dominant visual language.*

| Token | Proposed specification |
|---|---|
| Background / surface | Deep slate #111921; graphite #202A32; warm concrete #777570 |
| Text | Off-white #F4F3EE; muted #AEBAC5; test contrast against actual panel backgrounds |
| Accent | Amber #E7B078 for architecture; cool blue #82C4E8 for interactive focus |
| Typography | One modern sans-serif (e.g. Inter), consistent hierarchy, 16 px minimum reading size on mobile |
| Panels | Near-opaque dark fill, restrained border, modest rounding, no decorative sci-fi circuitry |
| Motion | 150–250 ms interface feedback, about 3.7 s between plaza and district, and about 5.2 s between districts |

## Integrated navigation
A single Search button opens Museum and About me tabs. Museum groups destinations and projects in a horizontal rail. About me provides Baran’s profile and links to LinkedIn, GitHub, and email. Physical signs and spatial markers remain available in the world. A curved Back icon returns from a district. Plaza and district views use the in-world targets for entry.

Open Search with Cmd/Ctrl+K or the button. Museum searches project titles, technologies, experience, and education. Keyboard arrows select results, Enter activates, and Escape closes Search and returns focus. Selecting a project updates the URL, moves the camera, and opens the exhibit. The About exhibit and static HTML carry CV access.

---PAGE---
# 06 / Mobile and accessible navigation
## Mobile (selected B: guided cinematic exploration)
Maintain the same world, visual identity, and content. A vertical-screen visitor enters a short cinematic reveal, then explores by tapping the 3D scene or swiping district groups inside Search. Selecting a district initiates the authored camera move. Touching an exhibit opens its readable detail interface. Optional orbit and pinch gestures are available in the overview.

**Portrait UI specification:** show the location, Search, and contextual Back icon above the scene. Use touch-accessible markers inside the viewport. Selected project information expands into a screen-aligned panel or bottom sheet. Full-height reading is available for lengthy case studies.

## Accessibility and content reliability
- Every destination and project is reachable through keyboard-accessible DOM controls, with meaningful names, focus indication, logical order and Escape support.
- Respect prefers-reduced-motion and allow manual toggle; skip intro and replace camera travel with a short fade/direct positioning.
- Use WCAG 2.2 AA contrast targets, readable type, at least 44 × 44 CSS px touch targets as a design target, captions for videos, descriptive alt text and no mandatory sound.
- Keep content in semantic HTML. If GPU initialization or context recovery fails, provide the same Search tabs and readable case studies over a static museum background.
- Preserve history, deep links and current exhibit on refresh. Do not hijack browser Back, page scrolling in panels, or normal text selection.

## Quick access journeys
Recruiters use Search to open project evidence or the About me contact links. Technical reviewers can select a district, inspect a case study, and follow links to related exhibits and code. Mobile visitors swipe district groups in Search and select their destination. All paths share one content model and route state.

---PAGE---
# 07 / Content and exhibit inventory
Each exhibit is a case study, not a CV bullet list. Populate only verifiable claims, approved media and working links. Avoid implying that a prototype launched or that estimated capacity was measured in production.

| Exhibit / destination | Initial evidence and story |
|---|---|
| Teknosa Virtual World / Graphics | Four dynamically switched Unity WebGL builds; device-specific graphics settings; architecture across frontend, backend and Unity. Use verified project footage and explain transitions. |
| CEO Tycoon / Graphics | Cross-platform gameplay, monetization, cloud saves and analytics; verified app/store links and footage. |
| Frostline / Graphics + Systems | Unreal C++, Gameplay Ability System, networking and matchmaking. Validate benchmark claims and test conditions before publishing. |
| Gaussian Splatting / Graphics | Scene reconstruction, representation and rendering; images or video from actual implementation. |
| Image Deblurring / AI | Before/after samples; model architecture, dataset and evaluation. Report verified PSNR/SSIM/MSE and model size with context. |
| CT Segmentation / AI | Segmentation results, Dice score and evaluation setup; use only appropriate non-identifying research examples. |
| Gaze + EEG / Research | UCL MSc project: gaze selection + EEG confirmation in VR; hardware, signal flow, study methodology and actual findings. |
| ClearFrame / Innovation | 3D virtual tour engineering, product architecture and verified client/project delivery; explain role and business constraints. |
| DotSpot / Innovation + Systems | Livestreaming marketplace, Flutter/Node.js, MUX and microservice architecture; explicitly label as unlaunched prototype. |
| Professional history / Systems | Trendyol, KocFinans and relevant roles: responsibilities and engineering contributions with verified dates and scope. |
| Education / Research | UCL MSc Computer Graphics, Vision and Imaging — Distinction; Sabancı BSc Computer Science & Engineering — 3.54/4.00. |
| About / Central | Name, concise professional introduction, location London, resume, LinkedIn, GitHub and contact links. |

Cross-link projects across districts rather than duplicating content. Display 2–4 curated exhibits per initial gallery; use directory and related-project links for secondary projects. Prioritize a small number of high-quality case studies over an exhaustive list. Suggested featured projects: Teknosa, Gaze + EEG, Deblurring, Gaussian Splatting, ClearFrame and DotSpot.

Case-study schema: slug, title, summary, district, tags, date, role, status, heroMedia, problem, approach, architecture, contribution, results, limitations, links, relatedIds, exhibitAnchor and optional demo manifest. No fabricated metrics, source code, research findings or media. Use American English consistently.

---PAGE---
# 08 / Technical architecture
## Recommended baseline
| Layer | Choice and rationale |
|---|---|
| Application | React 19 + TypeScript, Vite, static build. Reusable components and standard DOM accessibility. |
| Renderer | Three.js WebGLRenderer (WebGL 2) through stable React Three Fiber v9. Compatible Drei and postprocessing versions, pinned and tested. |
| State | Zustand for UI, route and interaction state; refs for per-frame motion; no React state updates at frame rate. |
| Camera | Drei/camera-controls for exploration; GSAP for authored transitions, with one camera owner at a time. |
| Art | Blender → glTF/GLB; baked lighting, PBR materials, mesh and texture compression. |
| UI | Semantic React HTML + CSS; spatial anchors projected from 3D. CSS transitions for interface details. |
| Future demos | Isolated modules, Web Workers/WASM/ONNX Runtime Web when needed; optional Rapier for physics. |
| Delivery | GitHub Actions and static hosting; existing GitHub Pages path supported. No backend required for V1. |

Three.js is already in the existing implementation. Retain compatible concepts and verified content, but rebuild the scene as React components and external art assets instead of thousands of manually constructed primitives. Babylon.js and PlayCanvas are credible WebGPU-capable alternatives; R3F is selected for integration with sophisticated React UI and the existing Three.js foundation. Evaluate WebGPURenderer/TSL in a separate spike; do not make V1 dependent on prerelease libraries or assume GLSL shaders and existing postprocessing transfer unchanged.

## Runtime structure
`AppShell → Route/State Store → MuseumCanvas → SceneManager → Campus / District / Exhibit`

`AppShell → Spatial UI / Directory / Search / Accessible Content → Typed Content Registry`

`SceneManager → Asset Cache / Quality Manager / Camera Director / Input Router`

One long-lived canvas. Load campus initially; stream one active district at a time, with lightweight exterior and preloaded next scene. UI is independent of GPU availability. Typed event flow: navigate request → validate target → preload → camera transition → route committed → exhibit active. Ignore stale requests using a request ID/AbortController. Use a state machine for intro, overview, travel, gallery, exhibit and demo states.

---PAGE---
# 09 / Implementation structure and asset pipeline
## Suggested repository structure
```
src/app/           shell, routing, accessibility, error boundaries
src/scene/         canvas, world, district scenes, lighting, shaders
src/navigation/    camera director, controls, waypoints, input router
src/exhibits/      anchors, panels, case-study renderer, demo adapter
src/content/       typed district/project manifests, Markdown case studies
src/ui/            directory, command palette, mobile controls, settings
src/runtime/       asset cache, quality manager, telemetry (optional)
public/assets/     models, textures, lightmaps, audio, media, posters
public/cv/         verified resume files
tests/             unit, interaction and browser tests
```

Use hash-based deep links on GitHub Pages, e.g. `#/district/graphics` and `#/project/teknosa`. Provide static project metadata and semantic HTML snapshots or pre-rendered routes for indexing where practical; do not rely on canvas text for SEO. Support `?focus=ai|graphics|software|product` as an optional entry intent that changes featured destination, not the interface or factual content. Explicit deep links take precedence over focus and intro.

## Art production workflow
Block out campus geometry and camera waypoints in Blender with final-scale units (1 unit = 1 meter). Establish silhouette and open space before detailing. Build modular architecture, terrain, paths and a small prop kit. Create clean UVs, repeatable PBR materials and dedicated lightmap UV channels. Export each district, campus exterior and exhibit separately. Use named anchors (e.g. `ENTRY_AI`, `CAM_AI_01`, `EXHIBIT_DEBLUR`) and collision proxies.

Bake diffuse lighting and ambient occlusion offline; use a shared environment map, restrained runtime directional light and selectively enabled shadows. Prefer baked reflections or probes over full real-time reflections. Water: simple shader, normal scrolling, reflection approximation and subtle foam. Atmosphere: fog, skybox and low-cost cloud layers. Avoid expensive screen-space effects on mobile. Use instancing for repeated fixtures and vegetation; combine static meshes where it helps draw-call count.

Export glTF with meshopt or Draco as appropriate, KTX2/Basis compressed textures, LODs and simplified collision meshes. Inspect exports in browser, not only in Blender. Maintain asset attribution/license manifest; use owned or appropriately licensed assets. Do not use the concept renders as texture atlases or final 3D geometry.

---PAGE---
# 10 / Performance and release quality
All budgets below are proposed targets, not measured results. Establish baselines on the actual vertical slice; adjust based on profiling rather than guessing. Visual quality should scale without changing navigation or content.

| Metric | Initial target |
|---|---|
| First interaction | Search usable as soon as the interface loads, with a target under 2 s on a representative fast connection |
| Initial 3D experience | Aim under 5 s on typical fast 4G/Wi-Fi; progressive load and skip available |
| Initial transfer | Aim ≤ 5 MB compressed for shell + low-detail campus; progressively load higher detail |
| Per district | Aim ≤ 5–10 MB compressed at standard tier, lazy loaded |
| Frame time | Desktop target 60 fps (16.7 ms); mobile target 30 fps (33.3 ms) on supported midrange devices |
| Draw calls | Aim < 150 visible desktop, < 80 mobile; measure with renderer.info |
| Resolution | Dynamic DPR cap around 1–1.5 mobile, up to 2 desktop; tune by frame time |

Quality tiers: high enables selective shadows, higher texture resolution and restrained bloom; standard reduces shadow quality and expensive effects; low uses baked lighting, low LODs, capped DPR and simplified atmosphere. Detect device capability and sustained frame time, not just device name. Pause rendering when hidden; reduce work behind static panels. Evict inactive district assets under memory pressure and dispose GPU resources correctly. Preload only likely next destinations. Avoid blocking UI during network requests or heavy decoding.

## Verification
Unit test typed manifests, routes, search ranking and camera state transitions. Browser tests cover skip, directory, project deep links, browser Back, keyboard navigation, reduced motion, mobile swipe, failed asset load, interrupted navigation and WebGL context loss. Test current Safari/iOS, Chrome/Android, Chrome, Edge and Firefox desktop on physical devices where possible; validate device orientation and touch gestures. Test with throttled network and weaker integrated GPUs. Use Lighthouse for HTML shell and accessibility; use browser GPU/CPU profiling for frame budgets. Confirm all resume, GitHub, LinkedIn, video and external links work.

## Privacy and reliability
No account or analytics required for V1. If optional telemetry is added, collect only aggregate navigation/performance events, avoid unnecessary identifiers and document consent/privacy requirements. Use a contact link rather than exposing an unnecessary personal phone number. Sanitize any Markdown/HTML content and avoid untrusted embedded scripts. Keep assets cacheable with content hashes; version the manifest alongside the deployment.

---PAGE---
# 11 / Future interactive exhibit platform
Local reference file `references/06-future-exhibit.jpg`
*Figure 6. Room-scale demonstration atmosphere. Future exhibit implementation should showcase actual technical work, not generic science-fiction visuals.*

| Future exhibit | Functional concept |
|---|---|
| AI deblurring | Compare actual blurred/restored images; optional client-side model inference if performant. |
| Gaussian splatting | View a reconstructed scene, orbit camera and switch representation/quality. |
| Rendering lab | Change lighting, shadow and shading options; inspect frame time and render modes. |
| Systems simulator | Visualize service requests, queues and failure/recovery in a clearly labeled simulation. |
| Gaze + EEG | Play back recorded or explicitly simulated signals and demonstrate selection/confirmation flow. |
| Games | Launch a compact playable prototype or interactive mechanic within an exhibit room. |

Demo adapter contract: id, version, capability requirements, preload, mount, pause, resume, unmount, restore state and error handler. Demos may use an isolated canvas, worker or sandboxed iframe as appropriate. Keep each demo behind explicit activation. Limit CPU/GPU work while inactive, release resources when leaving and provide a prominent Exit Demo action. Do not expose private research recordings, proprietary client assets or unverified results. Offer descriptive media when a demonstration cannot run on the visitor's device.

---PAGE---
# 12 / Delivery roadmap and acceptance
| Milestone | Deliverable / exit criterion |
|---|---|
| M0 · Technical vertical slice | One polished pavilion, close-to-wide camera reveal, one real project panel, mobile navigation and measured performance on desktop + phone. Approve the look and interaction before full campus production. |
| M1 · Core museum | Six destinations blocked out and navigable, scene manager, controls, route handling, directory and command palette functional. |
| M2 · Art and content | Final exterior and six interiors, optimized assets, real case studies, physical signage and spatial interfaces. |
| M3 · Production release | Mobile/accessible fallback, tested performance tiers, loading/error handling, resume/contact, metadata and automated deployment. |
| M4 · Later extensions | Add individual live demos behind capability checks without rewriting navigation or UI. |

## Definition of done (V1)
- Opening starts close and continuously pulls back into overview; skip and reduced-motion work.
- All six districts are visually distinct, enterable and contain curated project exhibits.
- All core content is reachable without manually traversing the scene, through directory and search. No separate default conventional site.
- Physical titles and readable spatial details match the selected design. Mobile guided navigation works in portrait and landscape.
- The app respects keyboard/focus/history, supports deep links, and remains useful if 3D fails.
- Actual device performance is profiled; the chosen quality tier provides a responsive experience. No fictitious benchmarks, links, demos or case-study claims.
- Source, licenses, asset pipeline and deployment instructions are documented. GitHub Pages build passes and the existing portfolio remains available until replacement is approved.

## Implementation notes and sources
Existing project: https://github.com/cimenbaran/portfolio (reviewed data.js, main.js, world.js and ui.js). Retain a branch/tag of the original. New implementation should use a feature branch and preview deployment. No repository changes were made as part of this design.

Technology references (checked 9 December 2026):
- R3F stable introduction: https://r3f.docs.pmnd.rs/getting-started/introduction
- R3F v10 prerelease migration: https://r3f.docs.pmnd.rs/next/migration/v10
- Three.js WebGPU renderer: https://threejs.org/manual/pages/webgpurenderer
- Babylon.js WebGPU: https://doc.babylonjs.com/setup/support/webGPU
- PlayCanvas graphics: https://developer.playcanvas.com/user-manual/graphics/

**Next implementation decision:** validate the vertical slice before committing to full custom environment production; choose final camera transforms, exact palette, lighting and asset budgets using the working browser scene. The reference images set the direction, not a promise of identical real-time photorealism.
