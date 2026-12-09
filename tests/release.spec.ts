import { devices, expect, test } from '@playwright/test';
import {
  districtIds,
  districtProjects,
  museumLocations,
  projectIds,
  type DistrictId,
} from '../src/content/museum';

const ready = '[data-phase="ready"]';

test('loads all six physical galleries and their authored projects', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  test.setTimeout(75_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const location of [...districtIds, ...projectIds]) {
    const { path, name } = museumLocations[location];
    await page.evaluate((hash) => {
      window.location.hash = hash;
    }, path);
    await expect(page.locator(ready)).toHaveAttribute(
      'data-location',
      location,
    );
    await expect(
      page.getByRole('heading', { name, exact: true }),
    ).toBeVisible();
  }
});

test('shows the full campus after the intro without opening a gallery', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  const lightweight = new Set<string>();
  const upgrades = new Set<string>();
  let upgrading = 0;
  let concurrentUpgrades = 0;
  const detail = /\/district-[^/]+-exterior\.glb$/;
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (/\/district-[^/]+-lod\.glb$/.test(pathname)) lightweight.add(pathname);
    if (!detail.test(pathname)) return;
    upgrades.add(pathname);
    concurrentUpgrades = Math.max(concurrentUpgrades, ++upgrading);
  });
  page.on('requestfinished', (request) => {
    if (detail.test(new URL(request.url()).pathname)) upgrading -= 1;
  });
  await page.goto('/');
  await expect(page.locator('[data-phase="intro"]')).toBeVisible({
    timeout: 20_000,
  });
  await expect.poll(() => lightweight.size).toBe(5);
  expect(upgrades.size).toBe(0);
  await expect(page.locator(ready)).toHaveAttribute('data-location', 'plaza', {
    timeout: 15_000,
  });
  await expect(page.locator('.museum-spatial-marker')).toHaveCount(6);
  await expect.poll(() => upgrades.size, { timeout: 15_000 }).toBe(5);
  expect(concurrentUpgrades).toBe(1);
});

test('uses the same museum on supported desktop browsers', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'mobile-chrome');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/project/gaze-eeg');
  await expect(page.getByRole('heading', { name: /gaze.+eeg/i })).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.locator(ready)).toHaveAttribute(
    'data-location',
    'gaze-eeg',
  );
  const masthead = page.getByRole('navigation', { name: 'Museum tools' });
  await expect(masthead.getByRole('button')).toHaveCount(1);
  const search = masthead.getByRole('button', { name: 'Search', exact: true });
  await search.click();
  const dialog = page.getByRole('dialog', { name: 'Explore the museum' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('combobox')).toBeFocused();
  const rail = dialog.getByRole('list', { name: 'Swipeable museum sections' });
  await expect(rail.locator(':scope > li')).toHaveCount(6);
  const museum = dialog.getByRole('tab', { name: 'Museum', exact: true });
  await expect(museum).toHaveAttribute('aria-selected', 'true');
  await museum.focus();
  await museum.press('ArrowRight');
  const about = dialog.getByRole('tab', { name: 'About me' });
  await expect(about).toBeFocused();
  await expect(about).toHaveAttribute('aria-selected', 'true');
  const profile = dialog.getByRole('tabpanel', { name: 'About me' });
  await expect(
    profile.getByRole('heading', { name: 'Baran Çimen' }),
  ).toBeVisible();
  await expect(profile.getByRole('link')).toHaveCount(3);
  for (const name of ['LinkedIn', 'GitHub', 'Email']) {
    await expect(
      profile.getByRole('link', { name, exact: true }),
    ).toBeVisible();
  }
  const history = profile.getByRole('region', { name: 'Work experience' });
  await expect(history.getByRole('listitem')).toHaveCount(7);
  await expect(
    history.getByText('Magnolia Games', { exact: true }),
  ).toBeVisible();
  await history.getByRole('button', { name: 'Explore work exhibits' }).click();
  await expect(page.locator(ready)).toHaveAttribute(
    'data-location',
    'software',
  );
  await page.getByRole('button', { name: 'Gaming', exact: true }).click();
  await expect(page.locator(ready)).toHaveAttribute('data-location', 'gaming');
  await expect(
    page.getByRole('heading', {
      name: 'Magnolia Games · Junior Game Developer',
    }),
  ).toBeVisible();
  await search.click();
  await page.keyboard.press('Control+k');
  await expect(dialog.getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(search).toBeFocused();
});

test('opens a project via keyboard search and returns to the originating district', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.goto('/#/district/software');
  await expect(page.locator(ready)).toHaveAttribute(
    'data-location',
    'software',
  );
  const search = page.getByRole('button', { name: 'Search', exact: true });
  await search.focus();
  await page.keyboard.press('Control+k');
  const field = page.getByRole('combobox');
  await expect(field).toBeFocused();
  const rail = page.getByRole('list', { name: 'Swipeable museum sections' });
  const offset = () => rail.evaluate((element) => element.scrollLeft);
  const previous = page.getByRole('button', {
    name: 'Previous museum section',
  });
  await expect(previous).toBeEnabled();
  const origin = await offset();
  await previous.click();
  await expect.poll(offset).toBeLessThan(origin - 100);
  const previousSection = await offset();
  await rail.focus();
  await rail.press('ArrowRight');
  await expect.poll(offset).toBeGreaterThan(previousSection + 100);
  await field.fill('Prototype marketplace');
  await expect(page.getByRole('option', { name: 'DotSpot' })).toBeVisible();
  await field.press('Enter');
  await expect(page.locator(ready)).toHaveAttribute(
    'data-location',
    'dotspot',
    { timeout: 15_000 },
  );
  await page.goBack();
  await expect(page.locator(ready)).toHaveAttribute(
    'data-location',
    'software',
    { timeout: 15_000 },
  );
});

test('loads a featured district and its exhibit using touch navigation', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?focus=ai');
  await expect(page.locator(ready)).toHaveAttribute('data-location', 'plaza');
  await page.getByRole('button', { name: 'Search', exact: true }).tap();
  const route = page.getByRole('list', {
    name: 'Swipeable museum sections',
  });
  await expect(
    route.getByRole('button', { name: museumLocations.ai.name }),
  ).toBeInViewport({ ratio: 0.85 });
  const scrollOffset = await route.evaluate((element) => element.scrollLeft);
  const track = await route.boundingBox();
  if (!track) throw new Error('The touch destination rail is missing');
  const cdp = await page.context().newCDPSession(page);
  const x = track.x + track.width - 42;
  const y = track.y + track.height / 2;
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }],
  });
  for (let step = 1; step <= 12; step++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x - step * 22, y }],
    });
    await page.waitForTimeout(17);
  }
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await expect
    .poll(() => route.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(scrollOffset + 100);
  const graphics = route.getByRole('button', {
    name: museumLocations.graphics.name,
  });
  await expect(graphics).toBeInViewport({ ratio: 0.6 });
  await graphics.tap();
  await expect(page.locator(ready)).toHaveAttribute(
    'data-location',
    'graphics',
  );
  await page.getByRole('button', { name: 'Search', exact: true }).tap();
  await route.getByRole('button', { name: museumLocations.teknosa.name }).tap();
  await expect(
    page.getByRole('heading', {
      name: museumLocations.teknosa.name,
      exact: true,
    }),
  ).toBeVisible();
});

test('opens all six plaza districts by touch on a narrow iPhone', async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'webkit');
  const page = await browser.newPage({
    ...devices['iPhone SE'],
    baseURL,
    reducedMotion: 'reduce',
  });
  try {
    const labels = page.locator('[data-museum-district]').getByRole('button');
    async function expectLabelsToFit() {
      await expect(labels).toHaveCount(districtIds.length);
      for (const label of await labels.all()) {
        await expect(label).toBeInViewport({ ratio: 1 });
      }
      await expect
        .poll(() =>
          labels
            .locator('.museum-spatial-marker__label')
            .evaluateAll((elements) => {
              const bounds = elements.map((element) =>
                element.getBoundingClientRect(),
              );
              return bounds.some((first, index) =>
                bounds
                  .slice(index + 1)
                  .some(
                    (second) =>
                      first.left < second.right &&
                      second.left < first.right &&
                      first.top < second.bottom &&
                      second.top < first.bottom,
                  ),
              );
            }),
        )
        .toBe(false);
    }

    await page.goto('/#/plaza');
    await expect(page.locator(ready)).toHaveAttribute('data-location', 'plaza');
    await expectLabelsToFit();
    for (const district of districtIds) {
      await page
        .locator(`[data-museum-district="${district}"]`)
        .getByRole('button')
        .tap();
      await expect(page.locator(ready)).toHaveAttribute(
        'data-location',
        district,
      );
      await page.getByRole('button', { name: 'Back to plaza' }).tap();
      await expect(page.locator(ready)).toHaveAttribute(
        'data-location',
        'plaza',
      );
    }
    const { width, height } = devices['iPhone SE'].viewport;
    await page.setViewportSize({ width: height, height: width });
    await expectLabelsToFit();
  } finally {
    await page.close();
  }
});

test('opens every exhibit label by touch on a narrow iPhone', async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'webkit');
  test.setTimeout(75_000);
  const page = await browser.newPage({
    ...devices['iPhone SE'],
    baseURL,
    reducedMotion: 'reduce',
  });

  try {
    await page.goto('/#/plaza');
    const arrival = page.locator(ready);
    await expect(arrival).toHaveAttribute('data-location', 'plaza');

    for (const district of districtIds) {
      await page
        .locator(`[data-museum-district="${district}"]`)
        .getByRole('button')
        .tap();
      await expect(arrival).toHaveAttribute('data-location', district);

      const exhibits = page.getByRole('navigation', {
        name: `Exhibits in ${museumLocations[district].name}`,
        exact: true,
      });
      const projects = districtProjects[district];
      await expect(exhibits.getByRole('button')).toHaveCount(projects.length);

      for (const project of projects) {
        const { name } = museumLocations[project];
        const label = exhibits.getByRole('button', { name, exact: true });
        await expect(label).toBeInViewport({ ratio: 1 });
        await label.tap();
        await expect(arrival).toHaveAttribute('data-location', project);
        await expect(
          page.getByRole('heading', { name, exact: true }),
        ).toBeVisible();
        await expect(exhibits).toBeHidden();

        await page.getByRole('button', { name: 'Close exhibit' }).tap();
        await expect(arrival).toHaveAttribute('data-location', district);
      }

      if (district === 'graphics') {
        const { width, height } = devices['iPhone SE'].viewport;
        await page.setViewportSize({ width: height, height: width });
        for (const label of await exhibits.getByRole('button').all()) {
          await expect(label).toBeInViewport({ ratio: 1 });
        }
        await page.setViewportSize({ width, height });
      }

      await page.getByRole('button', { name: 'Back to plaza' }).tap();
      await expect(arrival).toHaveAttribute('data-location', 'plaza');
    }
  } finally {
    await page.close();
  }
});

test('frames the room and lets visitors look to either side in iPhone portrait', async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'webkit');
  const page = await browser.newPage({
    ...devices['iPhone SE'],
    baseURL,
    reducedMotion: 'reduce',
  });

  try {
    await page.goto(`/${museumLocations.gallery.path}`);
    const canvas = page.locator('.museum-world-canvas canvas');
    const arrival = page.locator(ready);
    await expect(arrival).toHaveAttribute('data-location', 'gallery');
    const modules = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource');
      const findModule = (suffix: string) =>
        resources.find(({ name }) => new URL(name).pathname.endsWith(suffix))
          ?.name;
      return {
        fiber: findModule('/@react-three_fiber.js'),
        waypoints: findModule('/src/navigation/waypoints.ts'),
      };
    });
    if (!modules.fiber || !modules.waypoints) {
      throw new Error('The scene renderer and its waypoints were not loaded');
    }
    const { fiber: fiberSource, waypoints: waypointsSource } = modules;

    const readCamera = (
      positions: ReadonlyArray<readonly [number, number, number]> = [],
    ) =>
      canvas.evaluate(
        async (element, { fiberSource, positions }) => {
          const { _roots } = (await import(
            fiberSource
          )) as typeof import('@react-three/fiber');
          const camera = _roots
            .get(element as HTMLCanvasElement)
            ?.store.getState().camera;
          if (!camera) throw new Error('The scene camera is unavailable');
          const direction = camera.getWorldDirection(camera.position.clone());
          const canvasBounds = element.getBoundingClientRect();
          const dock = document
            .querySelector('.museum-room-exhibits')
            ?.getBoundingClientRect();
          return {
            yaw: Math.atan2(direction.x, -direction.z),
            elevation: direction.y,
            eye: camera.position.toArray(),
            exhibitsFit: positions.every((position) => {
              const point = camera.position
                .clone()
                .fromArray(position)
                .project(camera);
              const y =
                canvasBounds.top + ((1 - point.y) * canvasBounds.height) / 2;
              return (
                Math.abs(point.x) < 1 &&
                Math.abs(point.y) < 1 &&
                Math.abs(point.z) < 1 &&
                (!dock || y < dock.top)
              );
            }),
          };
        },
        { fiberSource, positions },
      );

    async function expectRoomFramed(district: DistrictId) {
      await page.evaluate((path) => {
        window.location.hash = path;
      }, museumLocations[district].path);
      await expect(arrival).toHaveAttribute('data-location', district);
      const positions = await page.evaluate(
        async ({ district, projects, waypointsSource }) => {
          const { exhibitPosition, toWorld } = (await import(
            waypointsSource
          )) as typeof import('../src/navigation/waypoints');
          return projects.flatMap((project) => {
            const position = exhibitPosition(project, district);
            return position ? [toWorld(district, position)] : [];
          });
        },
        { district, projects: districtProjects[district], waypointsSource },
      );
      expect(positions.length).toBeGreaterThanOrEqual(2);
      await expect
        .poll(async () => (await readCamera(positions)).exhibitsFit, {
          message: `Every physical exhibit in ${museumLocations[district].name} fits in portrait`,
        })
        .toBe(true);
    }

    for (const district of districtIds) await expectRoomFramed(district);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectRoomFramed('graphics');
    await page.setViewportSize(devices['iPhone SE'].viewport);
    await expectRoomFramed('graphics');

    const center = await readCamera();
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('The room canvas is unavailable');
    const y = bounds.y + bounds.height * 0.46;
    const left = bounds.x + bounds.width * 0.07;
    const right = bounds.x + bounds.width * 0.93;
    async function drag(start: number, end: number) {
      await canvas.evaluate(
        (element, { start, end, y }) => {
          if (document.elementFromPoint(start, y) !== element) {
            throw new Error('The canvas is covered at the start of the drag');
          }
          const send = (type: string, x: number, buttons: number) =>
            element.dispatchEvent(
              new PointerEvent(type, {
                bubbles: true,
                isPrimary: true,
                pointerId: 1,
                pointerType: 'touch',
                button: type === 'pointermove' ? -1 : 0,
                buttons,
                clientX: x,
                clientY: y,
              }),
            );
          send('pointerdown', start, 1);
          for (let step = 1; step <= 10; step++) {
            send('pointermove', start + ((end - start) * step) / 10, 1);
          }
          send('pointerup', end, 0);
        },
        { start, end, y },
      );
    }
    const turnedFromCenter = async () => {
      const { yaw } = await readCamera();
      return Math.atan2(Math.sin(yaw - center.yaw), Math.cos(yaw - center.yaw));
    };

    await drag(right, left);
    await expect.poll(turnedFromCenter).toBeGreaterThan(0.7);
    await drag(left, right);
    await drag(left, right);
    await expect.poll(turnedFromCenter).toBeLessThan(-0.7);
    const final = await readCamera();
    expect(final.elevation).toBeCloseTo(center.elevation, 4);
    final.eye.forEach((coordinate, index) => {
      expect(coordinate).toBeCloseTo(center.eye[index], 5);
    });
    await expect(arrival).toHaveAttribute('data-location', 'graphics');
  } finally {
    await page.close();
  }
});

test('the static HTML includes every district, project, and professional role', async ({
  request,
}) => {
  const response = await request.get('/');
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(projectIds).toHaveLength(20);
  for (const location of [...districtIds, ...projectIds]) {
    expect(html).toContain(museumLocations[location].path);
  }
  for (const role of [
    'Co-Founder &amp; Software Engineer',
    'Unity &amp; Unreal Engine Developer',
    'Unreal Engine Developer',
    'Associate Software Developer',
    'Junior Game Developer',
    'Software Engineer · KocFinans',
    'Learning Assistant',
  ]) {
    expect(html).toContain(role);
  }
});

test('shows local project media and keeps the career exhibits text-only', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/district/software');
  const panel = page.getByRole('complementary');
  for (const career of [
    'full-stack-development',
    'gaming',
    'startup',
  ] as const) {
    await page
      .getByRole('button', { name: museumLocations[career].name, exact: true })
      .click();
    await expect(
      panel.getByRole('heading', {
        name: museumLocations[career].name,
        exact: true,
      }),
    ).toBeVisible();
    await expect(panel.locator('img')).toHaveCount(0);
    await page.getByRole('button', { name: 'Close exhibit' }).click();
    await expect(page.locator(ready)).toHaveAttribute(
      'data-location',
      'software',
    );
  }
  await expect(
    page.getByRole('button', { name: 'DotSpot', exact: true }),
  ).toHaveCount(0);

  const files = {
    'image-deblurring': 'image-deblurring-coursework.png',
    teknosa: 'teknosa-virtual-world.jpg',
    frostline: 'frostline-hotda-logo.png',
    education: 'ucl-logo.jpg',
    'ct-segmentation': 'ct-segmentation-scan-mask.png',
    dotspot: 'dotspot-logo.png',
    'gaze-eeg': 'gaze-eeg-demo-still.jpg',
  };
  const image = panel.locator('figure img');
  for (const [project, file] of Object.entries(files)) {
    await page.goto(`/#/project/${project}`);
    await expect(page.locator(ready)).toHaveAttribute('data-location', project);
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => ({
          path: new URL(element.src).pathname,
          loaded: element.complete && element.naturalWidth > 0,
        })),
      )
      .toEqual({ path: `/assets/exhibits/${file}`, loaded: true });
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect
    .poll(() =>
      image.evaluate((element: HTMLImageElement) => ({
        path: new URL(element.currentSrc || element.src).pathname,
        width: element.complete ? element.naturalWidth : 0,
      })),
    )
    .toEqual({ path: '/assets/exhibits/gaze-eeg-demo.gif', width: 800 });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/project/image-deblurring');
  const results = panel.locator('section').filter({
    has: page.getByRole('heading', { name: 'Evaluation results', exact: true }),
  });
  await expect(results.locator('p')).toHaveText(
    'The coursework evaluation recorded a PSNR of 24.0492, an SSIM of 0.5710, and an MSE of 0.0050.',
  );
  await expect(
    panel.getByRole('link', { name: 'GitHub repository (access required)' }),
  ).toHaveAttribute(
    'href',
    'https://github.com/UCL-COMP0263-2026/coursework-2-deblurring-challenge-cimenbaran/tree/main',
  );

  await page.goto('/#/project/frostline');
  await expect(
    panel.getByRole('link', { name: 'Frostline Games website' }),
  ).toHaveAttribute('href', 'https://frostline.games/en/');

  await page.goto('/#/project/clearframe');
  const logo = panel.getByRole('img', { name: 'ClearFrame logo', exact: true });
  await expect(logo).toHaveAttribute(
    'src',
    /\/assets\/exhibits\/clearframe-logo\.png/,
  );
  await expect
    .poll(() =>
      logo.evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBe(128);
  await expect(panel.locator('figure img')).toHaveAttribute(
    'src',
    /clearframe-installation\.jpg/,
  );
});

test('keeps the landscape masthead inside both display cutouts', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });
  const cdp = await page.context().newCDPSession(page);
  await page.goto('/#/plaza');
  const masthead = page.locator('.museum-masthead');
  const search = page.getByRole('button', {
    name: 'Search',
    exact: true,
  });
  const brand = masthead.locator('.museum-brand');

  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { left: 54, right: 48 },
  });
  await expect(masthead).toHaveCSS('padding-left', '54px');
  await expect(masthead).toHaveCSS('padding-right', '48px');
  const searchEdge = await search.evaluate(
    (element) => element.getBoundingClientRect().right,
  );
  const brandEdge = await brand.evaluate(
    (element) => element.getBoundingClientRect().left,
  );
  expect(searchEdge).toBeLessThanOrEqual(796);
  expect(brandEdge).toBeGreaterThanOrEqual(54);

  await search.tap();
  const dialog = page.getByRole('dialog', { name: 'Explore the museum' });
  const bounds = await dialog.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(54);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(796);

  await page.keyboard.press('Escape');
  await page.goto('/#/project/making-of-the-museum');
  const exhibit = page.getByRole('complementary', {
    name: museumLocations.exhibit.name,
  });
  await expect(exhibit).toBeVisible();
  const exhibitBounds = await exhibit.boundingBox();
  expect(exhibitBounds).not.toBeNull();
  expect(exhibitBounds!.x).toBeGreaterThanOrEqual(54);
  expect(exhibitBounds!.x + exhibitBounds!.width).toBeLessThanOrEqual(796);

  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { left: 0, right: 0 },
  });
  await expect(masthead).toHaveCSS('padding-left', '16px');
  await expect(masthead).toHaveCSS('padding-right', '16px');
});

test('uses the same CV entry in the HTML shell and About exhibit', async ({
  browser,
  page,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  const noScript = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  let expected: { label: string; href: string; downloads: boolean };
  let entryUrl: string;

  try {
    const shell = await noScript.newPage();
    await shell.goto('./');
    const link = shell.getByRole('link', { name: /^(Request|Download) CV$/ });
    await expect(link).toBeVisible();
    expected = await link.evaluate((element) => {
      const anchor = element as HTMLAnchorElement;
      return {
        label: anchor.textContent!.trim(),
        href: anchor.href,
        downloads: anchor.hasAttribute('download'),
      };
    });
    entryUrl = await shell
      .locator('script[type="module"][src]')
      .last()
      .evaluate((element) => (element as HTMLScriptElement).src);
  } finally {
    await noScript.close();
  }

  if (expected.downloads) {
    expect(expected.label).toEqual('Download CV');
    expect(expected.href).toEqual(new URL('cv/baran-cimen.pdf', baseURL).href);
  } else {
    expect(expected).toEqual({
      label: 'Request CV',
      href: 'mailto:cimenbaran@gmail.com?subject=CV%20request',
      downloads: false,
    });
  }

  const verifyLink = async (link: ReturnType<typeof page.getByRole>) => {
    await expect(link).toBeVisible();
    const attributes = await link.evaluate((element) => {
      const anchor = element as HTMLAnchorElement;
      return { href: anchor.href, downloads: anchor.hasAttribute('download') };
    });
    expect(attributes).toEqual({
      href: expected.href,
      downloads: expected.downloads,
    });
  };

  await page.route('**/assets/exterior.glb*', (route) => route.abort());
  const [entry] = await Promise.all([
    page.waitForResponse((response) => response.url() === entryUrl),
    page.goto('./#/project/about'),
  ]);
  expect(
    entry.ok(),
    'The museum entry script should load from the deployment base',
  ).toBe(true);
  expect(
    entry.headers()['content-type'],
    'The museum entry script should be served as JavaScript',
  ).toMatch(/(?:java|ecma)script/i);
  const about = page.getByRole('region', { name: 'Exhibit case study' });
  const link = about.getByRole('link', { name: expected.label });
  await verifyLink(link);
  if (expected.downloads) {
    await link.focus();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      link.press('Enter'),
    ]);
    expect(download.suggestedFilename()).toEqual('baran-cimen.pdf');
    expect(await download.failure()).toBeNull();
  }
});
