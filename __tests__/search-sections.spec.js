// tests/search-sections.spec.js

import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route("**/api/comments?*", route => route.fulfill({ json: [] }));
});

test('search groups matching sections and links to real article headings', async ({ page }) => {
  await page.goto('/search?q=conflict&topic=Story+and+structure');

  const articles = page.getByRole('main').locator('article');
  await expect(articles.first()).toBeVisible();

  const sections = page.getByRole('list', { name: 'Matching sections', exact: true });

  await expect(sections.first()).toBeVisible();

  const multiple = sections.filter({ has: page.locator('li:nth-child(2)') }).first();

  await expect(multiple).toBeVisible();

  const link = multiple.locator('a[href*="#"]').first();
  await expect(link).toBeVisible();

  const href = await link.getAttribute('href');

  expect(href).toMatch(/^\/(?!_next)/);
  expect(href).toContain('#');

  const url = new URL(href, page.url());
  const headingId = decodeURIComponent(url.hash.slice(1));

  await link.click();
  await expect(page).toHaveURL(url.href);

  const heading = page.getByRole('heading').and(page.locator(`[id=${JSON.stringify(headingId)}]`));

  await expect(heading).toBeVisible();
});