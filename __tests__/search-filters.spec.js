import { test, expect } from '@playwright/test';

test('topic filter limits search to matching article routes and survives reload', async ({ page }) => {
  await page.goto('/search?q=story');
  await expect(page.locator('main article').first()).toBeVisible();
  const topic = page.getByLabel('Topic:');
  await topic.selectOption('Story and structure');
  await expect(page).toHaveURL(/topic=Story\+and\+structure/);
  await expect(page.getByText(/Showing .* — Story and structure/)).toBeVisible();
  await expect(page.locator('main article').first()).toBeVisible();
  const routes = await page.locator('main article h2 a').evaluateAll(links => links.map(link => new URL(link.href).pathname));
  expect(routes.length).toBeGreaterThan(0);
  expect(routes.every(route => ['/story', '/premise', '/plot', '/themes', '/conflict', '/scenes', '/herojourney'].includes(route))).toBe(true);
  await page.reload();
  await expect(topic).toHaveValue('Story and structure');
  await expect(page.locator('main article').first()).toBeVisible();
  await topic.selectOption('');
  await expect(page).not.toHaveURL(/topic=/);
  await expect(page.locator('main article').first()).toBeVisible();
});
