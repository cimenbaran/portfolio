# The Engineering Museum

Baran Çimen’s interactive engineering portfolio. A ground-level arrival opens into an explorable campus with six pavilions and 20 exhibits spanning graphics, software systems, AI, product engineering, and research.

## Run locally

Use Node.js 22.13+ on the 22 line, or Node.js 24 and later. The optimized assets are included. Blender is needed only to regenerate the artwork.

```sh
npm ci
npm run dev
```

Drag to orbit the campus, Shift-drag or right-drag to pan, and scroll toward any part of the map. Zooming close to a pavilion starts its entry sequence. Open Search or press Cmd/Ctrl+K to find projects and experience, swipe through the Museum tab’s district groups, or open About me for work history and contact links. Each exhibit has a shareable URL, such as `#/project/gaze-eeg` or `#/project/teknosa`.

Enable **Music and sound effects** in **Search → Museum** to hear the score, navigation cues, and the fountain as you approach it. The same toggle mutes them.

## Verify and package

```sh
npm run format:check
npm run lint
npm test
npx playwright install chrome firefox webkit
npm run test:browser
npm run build
npm run profile
npm run preview
```

The profile command serves the built site locally with gzip, records desktop and touch-emulated render statistics, and samples a throttled cold start. Serve `dist/` from the root or a project subpath. The GitHub Actions workflow builds a Pages artifact on feature-branch pushes and pull requests, and publishes on an explicit workflow dispatch with `publish` selected and GitHub Pages configured to use Actions. [Vite static deployment guide](https://vite.dev/guide/static-deploy.html#github-pages)

Place the approved CV at `public/cv/baran-cimen.pdf` before starting the server or building. The About exhibit and static HTML will then offer the download. When the file is absent, they offer an email request.

[Architecture](ARCHITECTURE.md) · [Implementation and release verification](IMPLEMENTATION_PLAN.md) · [Asset manifest](art/ASSETS.md) · [Portfolio evidence](src/content/EVIDENCE.md)
