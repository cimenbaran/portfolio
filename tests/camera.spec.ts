import { expect, test } from '@playwright/test';

test('preloads the rooms and enters a district with cursor-directed zoom', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const interiors = new Set<string>();
  page.on('requestfinished', (request) => {
    const file = new URL(request.url()).pathname.split('/').at(-1) ?? '';
    if (file === 'gallery.glb' || /^district-.+-interior\.glb$/.test(file))
      interiors.add(file);
  });
  await page.goto('/#/plaza');
  const ready = page.locator('[data-phase="ready"]');
  await expect(ready).toHaveAttribute('data-location', 'plaza', {
    timeout: 25_000,
  });
  expect(interiors.size).toBe(6);

  const lab = page.getByRole('button', { name: 'AI & ML Lab', exact: true });
  await expect(lab).toBeVisible();
  const position = await lab.boundingBox();
  if (!position) throw new Error('AI pavilion waypoint was not projected.');
  await page.mouse.move(
    position.x + position.width / 2,
    position.y + position.height / 2,
  );
  await expect(async () => {
    if (!page.url().endsWith('#/district/ai')) await page.mouse.wheel(0, -480);
    await expect(page).toHaveURL(/#\/district\/ai$/, { timeout: 175 });
  }).toPass({ timeout: 8_000, intervals: [90, 110, 130] });
  await expect(ready).toHaveAttribute('data-location', 'ai');
  expect(interiors.size).toBe(6);
});

test('tilts gently in the direction a mouse moves over the plaza', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/plaza');
  const entrance = page.getByRole('button', {
    name: 'Central Gallery',
    exact: true,
  });
  await expect(entrance).toBeVisible({ timeout: 20_000 });
  const original = await entrance.boundingBox();
  if (!original) throw new Error('Central waypoint was not projected.');

  await page.mouse.move(100, 450);
  await expect
    .poll(async () => (await entrance.boundingBox())?.x)
    .toBeGreaterThan(original.x + 15);
  await page.mouse.move(1320, 450);
  await expect
    .poll(async () => (await entrance.boundingBox())?.x)
    .toBeLessThan(original.x - 15);
  await page.mouse.move(720, 190);
  await expect
    .poll(async () => (await entrance.boundingBox())?.y)
    .toBeGreaterThan(original.y + 8);
  await page.mouse.move(720, 770);
  await expect
    .poll(async () => (await entrance.boundingBox())?.y)
    .toBeLessThan(original.y - 8);
});
