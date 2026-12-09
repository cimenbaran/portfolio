import { chromium, devices } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';

const dist = resolve('dist');
const projectPath = '/portfolio/';
const mediaTypes = {
  '.css': 'text/css',
  '.gif': 'image/gif',
  '.glb': 'model/gltf-binary',
  '.html': 'text/html',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const compressible = new Set(['.html', '.css', '.js', '.glb', '.hdr', '.wasm']);

function staticServer() {
  const assets = new Map();
  const server = createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      const file =
        pathname === projectPath
          ? 'index.html'
          : decodeURIComponent(pathname.slice(projectPath.length));
      const path = resolve(dist, file);
      if (!pathname.startsWith(projectPath) || !path.startsWith(dist + sep)) {
        response.writeHead(404).end();
        return;
      }
      const extension = extname(path);
      const gzip =
        compressible.has(extension) &&
        request.headers['accept-encoding']?.includes('gzip') === true;
      const key = path + (gzip ? '.gz' : '');
      if (!assets.has(key)) {
        assets.set(
          key,
          readFile(path).then((bytes) => (gzip ? gzipSync(bytes) : bytes)),
        );
      }
      const bytes = await assets.get(key);
      response.setHeader(
        'Content-Type',
        mediaTypes[extension] ?? 'application/octet-stream',
      );
      response.setHeader('Content-Length', bytes.length);
      response.setHeader('Vary', 'Accept-Encoding');
      if (gzip) response.setHeader('Content-Encoding', 'gzip');
      response.end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  });
  return server;
}

function webMetrics(page) {
  return page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .reduce((total, entry) => total + entry.transferSize, 0),
  );
}

function completedOverview(page, part, count) {
  return page.waitForFunction(
    ([part, count]) => {
      const pattern = new RegExp(`^district-[^-]+-${part}\\.glb$`);
      const completed = new Set(
        performance
          .getEntriesByType('resource')
          .map((entry) => new URL(entry.name).pathname.split('/').pop()),
      );
      return (
        (part === 'exterior' && globalThis.museumStats?.tier === 'low') ||
        (completed.has('gallery.glb') &&
          [...completed].filter((name) => pattern.test(name)).length === count)
      );
    },
    [part, count],
  );
}

const server = staticServer();
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const url = `http://127.0.0.1:${server.address().port}${projectPath}?stats=1`;

try {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const observations = [];
    for (const [name, options, throttle] of [
      ['Chrome desktop', { viewport: { width: 1536, height: 960 } }, false],
      ['Chrome Pixel 7 touch emulation', devices['Pixel 7'], false],
      [
        'Chrome desktop, 10 Mbps and 60 ms latency',
        { viewport: { width: 1536, height: 960 } },
        true,
      ],
      [
        'Chrome Pixel 7 touch emulation, 10 Mbps and 60 ms latency',
        devices['Pixel 7'],
        true,
      ],
    ]) {
      const page = await browser.newPage({
        ...options,
        reducedMotion: 'reduce',
      });
      const issues = [];
      page.on('pageerror', (error) => issues.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') issues.push(message.text());
      });
      if (throttle) {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 60,
          downloadThroughput: 1_250_000,
          uploadThroughput: 625_000,
        });
      }
      const started = performance.now();
      await page.goto(url, { waitUntil: 'commit' });
      await page.getByRole('button', { name: 'Search', exact: true }).waitFor();
      const searchMs = Math.round(performance.now() - started);
      await page
        .locator('[data-renderer="available"]')
        .waitFor({ timeout: 25_000 });
      const first3dMs = Math.round(performance.now() - started);
      const transferredBytesBefore3d = await webMetrics(page);
      await completedOverview(page, 'lod', 5);
      const lightweightTransferMs = Math.round(performance.now() - started);
      const transferredBytesAtLightweightOverview = await webMetrics(page);
      let desktopOverviewVisibleMs;
      if (!options.isMobile) {
        await page.locator('.museum-spatial-marker').nth(5).waitFor({
          state: 'attached',
        });
        desktopOverviewVisibleMs = Math.round(performance.now() - started);
      }
      await page.waitForFunction(() => globalThis.museumStats?.drawCalls > 0);
      const scene = await page.evaluate(() => globalThis.museumStats);
      if (scene?.tier === 'high') await completedOverview(page, 'exterior', 5);
      const transferredBytesAfterRefinement = await webMetrics(page);
      observations.push({
        name,
        searchMs,
        first3dMs,
        transferredBytesBefore3d,
        lightweightTransferMs,
        desktopOverviewVisibleMs,
        transferredBytesAtLightweightOverview,
        transferredBytesAfterRefinement,
        scene,
        issues,
      });
      await page.close();
    }
    process.stdout.write(JSON.stringify(observations, null, 2) + '\n');
    process.exitCode = observations.some(({ issues }) => issues.length) ? 1 : 0;
  } finally {
    await browser.close();
  }
} finally {
  server.closeAllConnections();
  server.close();
}
