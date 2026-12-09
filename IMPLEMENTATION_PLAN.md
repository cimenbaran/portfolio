# Implementation and release status

## Completed scope

| Phase                            | Delivery                                                                                                                                                                                                                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 · Vertical slice               | Central pavilion, entrance plaza, animated basin, continuous introduction, camera controls, and the gallery’s fabrication maquette.                                                                                                                                                                 |
| 2 · Full museum                  | One connected landform and six visually distinct, enterable pavilions. Each district has an authored interior and signed exhibits. Lightweight exteriors load first, with detail prioritized for selected destinations.                                                                             |
| 3 · Content                      | Twenty exhibits and seven professional roles use the supplied inventory, December 2026 CV, and public sources. The Software district contains three text-only career exhibits. The directory, case studies, and search share one typed registry. See [Portfolio evidence](src/content/EVIDENCE.md). |
| 4 · Interaction and optimization | Deep links and history, keyboard command palette, touch navigation, landscape safe areas, reduced motion, static recovery, request cancellation, adaptive quality, and progressive GLBs with Meshopt and KTX2.                                                                                      |
| 5 · Extensibility                | Versioned, capability-gated demo manifests and lifecycle support for preload, mount, pause, resume, abort, and cleanup. Completed technical demonstrations can be added independently under individual exhibits.                                                                                    |

## Verification

- Rebuilt the art pipeline with Blender 5.2.1 LTS and inspected the combined campus and separate gallery renders. Decoded optimized GLBs and checked the physical clearance of all six doors and named exhibit anchors.
- Exercised all gallery and project routes, search, browser Back, interruption of doorway travel, mobile swipe, reduced motion, failed asset loading, and loss of the WebGL context.
- Verified live rendering in desktop Chrome, desktop Firefox, WebKit, and simulated phone viewports. Physical Android and iOS performance is still open.
- Checked that the score and fountain loop, the browser restores the sound preference after a new gesture, and the mute control pauses playback in Chrome, Firefox, and WebKit. Browser coverage also exercises the search, travel, and arrival cues.
- Packaged the static build with a GitHub Pages workflow that can publish following explicit release approval. [Owner-only V1 preview](https://baran-engineering-museum-v1-review.cimenbaran.chatgpt.site).

## Content and art limits

- The December 2026 CV supplies the role chronology and new academic and independent case studies. A separately approved PDF at `public/cv/baran-cimen.pdf` activates **Download CV** in the About exhibit and static HTML. [Portfolio evidence](src/content/EVIDENCE.md).
- The campus includes a single Search panel, slower trips, wheel entry into all six pavilions, resident interiors, and seven animated installations. The basin crossfades captures during orbit. The visible sky and clouds are generated in world space, and cliff materials and tree crowns received an art pass. [Navigation views](art/review/navigator) · [Campus and installations](art/review/experience).
- Streambed geometry bounds the runoff under the southern bridge. Four warm ivory searchlights are visible from the plaza and the campus overview. The original score, fountain ambience, and navigation cues load after visitors enable sound in **Search → Museum**. [Runoff and searchlights](art/review/lights-and-sound).

## Measured browser baseline

The production build ran from `/portfolio/` on an Apple M3 Max with reduced motion enabled for startup sampling. The `npm run profile` command reproduces the static-server and browser setup locally.

| Scenario                                            | Observed                                                                                                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desktop Chrome, 1536 × 960                          | 16.7 ms median frame interval and 192 main-view draw calls in the sampled overview.                                                                           |
| Pixel 7 touch emulation, 412 × 839                  | 16.7 ms median frame interval, 109 campus draw calls, and a 1.25 rendering pixel ratio.                                                                       |
| Unthrottled cold local desktop start                | Search visible at 0.07 s. First 3D available at 0.97 s.                                                                                                       |
| Cold desktop at 10 Mbps and 60 ms latency with gzip | Search visible at 0.27 s. First 3D at 5.90 s with the six interiors resident and 6.91 MB transferred. Progressive desktop detail brings the total to 8.46 MB. |
| Emulated phone at 10 Mbps and 60 ms latency         | Search visible at 0.28 s. First 3D at 5.77 s. The initial campus and interiors transferred 6.91 MB.                                                           |
| Lighthouse, previous production plaza               | 100 for accessibility, best practices, and SEO.                                                                                                               |

Loading every interior before the reveal adds about 2 MB and 1.7 seconds to the throttled desktop run compared with the previous preview. Frame intervals are measured on the test Mac. Physical-phone performance is still open.
