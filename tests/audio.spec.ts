import { expect, test } from '@playwright/test';

type PlaybackTest = {
  starts: { duration: number; loop: boolean }[];
  suspensions: number;
};

test('plays the score and scene cues only after sound is enabled', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'chrome');
  const requests = new Set<string>();
  page.on('request', (request) => {
    const file = new URL(request.url()).pathname;
    if (file.includes('/assets/audio/')) requests.add(file);
  });
  await page.addInitScript(() => {
    const log: PlaybackTest = { starts: [], suspensions: 0 };
    Reflect.set(window, 'museumPlaybackTest', log);
    const originalStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...options) {
      originalStart.call(this, ...options);
      if (this.buffer)
        log.starts.push({ duration: this.buffer.duration, loop: this.loop });
    };
    const originalSuspend = AudioContext.prototype.suspend;
    AudioContext.prototype.suspend = function () {
      log.suspensions += 1;
      return originalSuspend.call(this);
    };
  });
  const audio = () =>
    page.evaluate(
      () => Reflect.get(window, 'museumPlaybackTest') as PlaybackTest,
    );
  const started = async (min: number, max: number, loop: boolean) => {
    const { starts } = await audio();
    return starts.some(
      (track) =>
        track.loop === loop && track.duration > min && track.duration < max,
    );
  };

  await page.goto('/#/plaza');
  const search = page.getByRole('button', { name: 'Search', exact: true });
  await search.click();
  const toggle = page.getByRole('checkbox', {
    name: 'Music and sound effects',
  });
  await expect(toggle).not.toBeChecked();
  expect(requests.size).toBe(0);
  expect((await audio()).starts).toHaveLength(0);
  await toggle.check();
  await expect.poll(() => started(59.9, 60.1, true)).toBe(true);
  await expect.poll(() => started(7.9, 8.1, true)).toBe(true);

  await page.keyboard.press('Escape');
  const ready = page.locator('[data-phase="ready"]');
  await expect(ready).toHaveAttribute('data-location', 'plaza');
  await search.click();
  await expect.poll(() => started(0.2, 0.33, false)).toBe(true);
  const field = page.getByRole('combobox');
  await field.fill('machine learning lab');
  await expect(
    page.getByRole('option', {
      name: 'AI & Machine Learning Lab',
      exact: true,
    }),
  ).toBeVisible();
  await field.press('Enter');
  await expect.poll(() => started(1.38, 1.6, false)).toBe(true);
  await expect(ready).toHaveAttribute('data-location', 'ai', {
    timeout: 15_000,
  });
  await expect.poll(() => started(1.68, 1.88, false)).toBe(true);

  await search.click();
  await toggle.uncheck();
  await expect.poll(async () => (await audio()).suspensions).toBeGreaterThan(0);
  expect(requests.size).toBe(5);
});
