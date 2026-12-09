# The Engineering Museum

Use [DESIGN.md](DESIGN.md) for product and art direction. [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) tracks release verification. [ARCHITECTURE.md](ARCHITECTURE.md) describes the working build.

- Maintain destination and exhibit content in `src/content/museum.ts`. Ground case-study claims, public links, and media in supplied or verified material, with provenance in `src/content/EVIDENCE.md`.
- Share district positions between Blender and the browser through `src/navigation/campus-layout.json`. Manage camera choreography in `src/navigation` and scene assets in `src/scene`.
- Edit authored art in `tools/blender`. Regenerate optimized GLBs with `npm run assets:build`. Add `-- --previews` for new offline renders and verify art changes in the running browser too.
- Use `npm run format:check`, `npm run lint`, `npm test`, `npm run test:browser`, and `npm run build` before release.
- Keep live demonstrations capability-gated and lazy. Register a module only when its content, lifecycle, and fallback have been verified.
