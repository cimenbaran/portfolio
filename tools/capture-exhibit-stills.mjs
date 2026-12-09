import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const frames = {
  about: [38, 128, 960, 652],
  'image-deblurring': [124, 171, 790, 578],
  'ct-segmentation': [128, 147, 920, 632],
  teknosa: [0, 252, 967, 648],
  frostline: [105, 250, 830, 600],
  'gaussian-splatting': [56, 258, 867, 642],
  'professional-history': [0, 155, 1005, 727],
  clearframe: [78, 128, 897, 650],
  dotspot: [132, 135, 889, 670],
  'gaze-eeg': [126, 178, 888, 606],
  education: [169, 164, 869, 619],
};

const requested = process.argv.slice(2);
const projects = requested.length ? requested : Object.keys(frames);
for (const project of projects) {
  if (!Object.hasOwn(frames, project)) {
    throw new Error(`No installation frame for "${project}".`);
  }
}

const base = new URL(
  process.env.MUSEUM_CAPTURE_URL ?? 'http://127.0.0.1:5173/',
);
const output = new URL('../public/assets/exhibits/', import.meta.url);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.25,
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(25_000);
  await page.addInitScript(() => {
    globalThis.document.addEventListener('DOMContentLoaded', () => {
      const style = globalThis.document.createElement('style');
      style.textContent =
        '.museum-interface { visibility: hidden !important; }';
      globalThis.document.head.append(style);
    });
  });

  for (const project of projects) {
    const url = new URL(base);
    url.hash = `/project/${project}`;
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page
      .locator(
        `.museum-interface[data-location="${project}"][data-phase="ready"]`,
      )
      .waitFor({ state: 'attached' });
    await page.locator('main[data-renderer="available"] canvas').waitFor();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          globalThis.requestAnimationFrame(() =>
            globalThis.requestAnimationFrame(resolve),
          ),
        ),
    );

    const [x, y, width, height] = frames[project];
    const options = {
      animations: 'disabled',
      clip: { x, y, width, height },
      type: 'jpeg',
      quality: 85,
    };
    let photo = await page.screenshot(options);
    if (photo.byteLength < 70 * 1024) {
      photo = await page.screenshot({ ...options, quality: 93 });
    } else if (photo.byteLength > 120 * 1024) {
      photo = await page.screenshot({ ...options, quality: 78 });
    }
    await writeFile(new URL(`${project}-installation.jpg`, output), photo);
    console.log(
      `Captured ${project} (${Math.round(photo.byteLength / 1024)} KiB)`,
    );
  }
} finally {
  await browser.close();
}
