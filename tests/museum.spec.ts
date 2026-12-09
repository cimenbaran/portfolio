import { expect, test } from '@playwright/test';

test('keeps the entrance cover visible while the gallery streams', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  let releaseGallery!: () => void;
  const pending = new Promise<void>((resolve) => {
    releaseGallery = resolve;
  });
  await page.route('**/assets/gallery.glb*', async (route) => {
    await pending;
    await route.continue();
  });
  const galleryRequest = page.waitForRequest('**/assets/gallery.glb*');
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await galleryRequest;
    await expect(page.locator('.museum-app')).toHaveAttribute(
      'data-renderer',
      'loading',
    );
    const cover = page.locator('.museum-background__poster');
    await expect(cover).toHaveAttribute('src', /museum-arrival\.jpg/);
    await expect
      .poll(() =>
        cover.evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
  } finally {
    releaseGallery();
  }
  await expect(page.locator('[data-phase="intro"]')).toBeVisible();
});

test('skips the intro and visits the central exhibition', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'ready',
    { timeout: 20_000 },
  );
  await page
    .getByRole('button', { name: 'Central Gallery', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Central Gallery' }),
  ).toBeVisible();
  await expect(page).toHaveURL(/#\/district\/central$/);
  await expect(page.getByRole('button', { name: 'Back to plaza' })).toHaveText(
    '',
  );
  await page
    .getByRole('button', { name: 'Inspect exhibit', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'The Making of the Museum' }),
  ).toBeVisible();
  await expect(page).toHaveURL(/#\/project\/making-of-the-museum$/);
  await page.goBack();
  await expect(
    page.getByRole('heading', { name: 'Central Gallery' }),
  ).toBeVisible();
});

test('opens a deep link with reduced motion and preserves the gallery on Back', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/project/making-of-the-museum');
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'ready',
    { timeout: 20_000 },
  );
  await expect(
    page.getByRole('heading', { name: 'The Making of the Museum' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('heading', { name: 'Central Gallery' }),
  ).toBeVisible();
});

test('keeps Search and project content available if the exterior fails to load', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.route(/\/assets\/exterior\.glb(?:\?.*)?$/, (route) =>
    route.abort(),
  );
  await page.goto('/');
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'fallback',
    { timeout: 20_000 },
  );
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('combobox').fill('Blender');
  await page.getByRole('option', { name: /Making of the Museum/i }).click();
  await expect(
    page.getByRole('heading', { name: 'The Making of the Museum' }),
  ).toBeVisible();
});

test('keeps exhibit content reachable after losing the WebGL context', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.goto('/#/district/central');
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'ready',
    { timeout: 20_000 },
  );
  await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    canvas
      .getContext('webgl2')
      ?.getExtension('WEBGL_lose_context')
      ?.loseContext();
  });
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'fallback',
  );
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('combobox').fill('Making of the Museum');
  await page.getByRole('option', { name: 'The Making of the Museum' }).click();
  await expect(
    page.getByRole('heading', { name: 'The Making of the Museum' }),
  ).toBeVisible();
});

test('offers a usable guided gallery on a narrow touch viewport', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chrome');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'ready',
    { timeout: 20_000 },
  );
  await expect(
    page.getByRole('button', { name: 'Search', exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(412);
});

test('cancels a doorway trip and restores the plaza URL', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'ready',
    { timeout: 20_000 },
  );
  await page
    .getByRole('button', { name: 'Central Gallery', exact: true })
    .click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-location',
    'plaza',
  );
  await expect(page.locator('.museum-interface')).toHaveAttribute(
    'data-phase',
    'ready',
  );
  await expect(page).not.toHaveURL(/#\//);
});
