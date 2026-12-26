import { test, expect } from '@playwright/test';

const projects = ['pitik/film.html', 'pitik/', 'salo/commercial.html', 'logo/'];
const samples = projects.map(path => 'samples/' + path);
const reel = 'samples/reel/';

test('home and reel lead to the four projects without loading movies', async ({ page }) => {
  const media = [];
  page.on('request', request => {
    if (request.url().endsWith('.mp4')) media.push(request.url());
  });
  await page.goto('');
  const targets = selector =>
    page.locator(selector).evaluateAll(links => links.map(a => new URL(a.href).pathname.slice(1)));
  expect(await targets('#work .showcase a')).toEqual(samples);
  await page.locator('.watch').click();
  await expect(page).toHaveURL(new RegExp(reel + '$'));
  expect(await targets('.projects a')).toEqual(samples);
  expect(
    await page.locator('button[data-time]').evaluateAll(list => list.map(b => +b.dataset.time))
  ).toEqual([0, 4.5, 8.5, 16.5]);
  expect(media).toEqual([]);
});

test('portrait phones start with the vertical cut and can switch to wide', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of [reel, 'samples/logo/']) {
    await page.goto(path);
    await expect(page.locator('video')).toHaveAttribute('src', 'vertical.mp4');
    await page.getByRole('button', { name: 'Wide' }).press('Enter');
    await expect(page.locator('video')).toHaveAttribute('src', 'wide.mp4');
    await expect(page.getByRole('button', { name: 'Wide' })).toHaveAttribute('aria-pressed', 'true');
  }
});

test('all ten cuts and their posters are available, including alternate formats', async ({
  page,
  request
}) => {
  const clips = new Set();
  for (const path of [reel, ...samples, 'samples/salo/breakdown.html']) {
    await page.goto(path);
    const video = page.locator('video');
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video).toHaveJSProperty('paused', true);
    const formats = await page.locator('.formats button').all();
    for (const option of formats.length ? formats : [null]) {
      if (option) await option.click();
      const [movie, poster] = await video.evaluate(v => [v.src, v.poster]);
      const file = await request.head(movie);
      expect(file.status(), movie).toBe(200);
      expect(file.headers()['content-type']).toBe('video/mp4');
      expect(Number(file.headers()['content-length'])).toBeGreaterThan(500000);
      expect((await request.head(poster)).status(), poster).toBe(200);
      clips.add(movie);
    }
    if (path !== 'samples/pitik/') {
      const captions = await video.locator('track[kind=captions]').evaluate(t => t.src);
      expect(await (await request.get(captions)).text()).toMatch(/^WEBVTT/);
    }
  }
  expect(clips.size).toBe(10);
});

test('Pitik remains usable without WebGL, including its three finishes and cutaway', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('samples/pitik/');
  await expect(page.locator('canvas')).toBeHidden();
  await expect(page.locator('#rot')).toBeHidden();
  for (const color of ['Lagoon', 'Guava', 'Mango']) {
    const swatch = page.getByRole('button', { name: color });
    await swatch.press('Enter');
    await expect(swatch).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tone')).toHaveText(color);
    for (const [name, frame] of [
      ['See inside', 51],
      ['Put together', 181]
    ]) {
      await page.getByRole('button', { name }).press('Space');
      const img = page.locator('.fallback');
      await expect(img).toHaveAttribute('src', color.toLowerCase() + frame + '.webp');
      await img.evaluate(el => el.decode());
    }
  }
  await page.getByRole('link', { name: /Watch film/ }).click();
  await expect(page).toHaveURL(/pitik\/film.html$/);
});

test('the Salo commercial and breakdown link back to each other', async ({ page }) => {
  await page.goto('samples/salo/commercial.html');
  await page.getByRole('link', { name: /editing breakdown/ }).click();
  await expect(page.locator('video')).toHaveAttribute('src', 'breakdown.mp4');
  await page.getByRole('link', { name: /24-second commercial/ }).click();
  await expect(page.locator('video')).toHaveAttribute('src', 'commercial.mp4');
});
