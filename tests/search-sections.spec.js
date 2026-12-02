import { test, expect } from '@playwright/test';

test('search groups matching sections and links to real article headings', async ({ page }) => {
  await page.goto('/search?q=story');
  const groups = page.getByRole('list', { name: 'Matching sections' });
  await expect(groups.first()).toBeVisible();
  const multiple = page.locator('ul[aria-label="Matching sections"]:has(li:nth-child(2))').first();
  await expect(multiple).toBeVisible();
  const link = multiple.locator('a[href*="#"]').first();
  await expect(link).toBeVisible();
  const href = await link.getAttribute('href');
  const target = new URL(href, page.url());
  await link.click();
  await expect(page).toHaveURL(target.href);
  await expect.poll(() => page.evaluate(id => !!document.getElementById(id), decodeURIComponent(target.hash.slice(1)))).toBe(true);
});
