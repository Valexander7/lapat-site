import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { unpack } from '../scripts/mesh.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));

test('every Pitik part unpacks to the exact original geometry', () => {
  const parts = read('../src/samples/pitik/mesh-2.json').map(unpack);
  const hashes = parts.map(({ group, id, pos, norm, index }) => {
    const hash = createHash('sha256').update(pos).update(norm).update(index);
    return `${group}/${id} ${hash.digest('hex')}`;
  });
  // Made from the first published mesh.json with the decoder that shipped beside it.
  expect(hashes).toEqual(read('pitik-mesh.sha256.json'));
});

test('rotating Pitik swaps the still for the 3D model', async ({ page }) => {
  await page.goto('samples/pitik/');
  const canvas = page.locator('canvas'),
    rotate = page.locator('#rot');
  await expect(canvas, 'this test needs WebGL 2').toBeVisible();
  await expect(page.locator('.fallback')).toBeVisible();
  await rotate.click();
  await expect(page.locator('.fallback')).toBeHidden({ timeout: 20000 });
  await expect(canvas).toBeVisible();
  await expect(page.locator('#model-status')).toBeEmpty();
  // A blank canvas would look the same after another turn.
  const before = await canvas.screenshot();
  await rotate.click();
  expect((await canvas.screenshot()).equals(before)).toBe(false);
});
