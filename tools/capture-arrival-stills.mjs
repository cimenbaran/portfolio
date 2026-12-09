import { writeFile } from 'node:fs/promises';
import { chromium, devices } from '@playwright/test';

const origin = process.env.MUSEUM_CAPTURE_URL ?? 'http://127.0.0.1:5173/';
const output = new URL('../public/assets/', import.meta.url);
const browser = await chromium.launch({ channel: 'chrome' });

try {
  for (const [asset, viewport] of [
    ['museum-arrival.jpg', { viewport: { width: 1440, height: 900 } }],
    ['museum-arrival-portrait.jpg', devices['Pixel 7']],
    [
      'museum-poster.jpg',
      { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
    ],
  ]) {
    const page = await browser.newPage(viewport);
    try {
      await page.addInitScript(() => {
        globalThis.document.addEventListener('DOMContentLoaded', () => {
          const style = globalThis.document.createElement('style');
          style.textContent = `
            .museum-background__poster, .museum-interface, .museum-spatial-marker { visibility: hidden !important; }
            .museum-background__live { transition: none !important; }
          `;
          globalThis.document.head.append(style);
        });
      });
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      const overview = asset === 'museum-poster.jpg';
      await page
        .locator(overview ? '[data-phase="ready"]' : '[data-phase="intro"]')
        .waitFor({ state: 'attached' });
      await page.locator('[data-renderer="available"] canvas').waitFor();
      if (overview) {
        await page
          .locator('.museum-spatial-marker')
          .nth(5)
          .waitFor({ state: 'attached' });
        await page.waitForFunction(
          () =>
            globalThis.performance
              .getEntriesByType('resource')
              .filter((entry) =>
                /district-[^-]+-exterior\.glb/.test(entry.name),
              ).length >= 5,
        );
      }
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            globalThis.requestAnimationFrame(() =>
              globalThis.requestAnimationFrame(resolve),
            ),
          ),
      );
      const image = await page.screenshot({
        type: 'jpeg',
        quality: overview ? 75 : 79,
        scale: 'css',
      });
      await writeFile(new URL(asset, output), image);
      console.log(`Captured ${asset} (${Math.round(image.length / 1024)} KiB)`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
