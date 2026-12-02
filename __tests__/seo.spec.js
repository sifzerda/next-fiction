// tests/seo.spec.js

import { test, expect } from "@playwright/test";
import { ARTICLES } from "../src/utils/articles.mjs";
import { SITE } from "../src/utils/site.mjs";

test("sitemap contains every registered article", async ({ request }) => {
  const response = await request.get("/sitemap.xml");

  expect(response.ok()).toBe(true);

  const sitemap = await response.text();

  for (const { route } of ARTICLES) {
    expect(sitemap).toContain(`<loc>${new URL(route, SITE.url).href}</loc>`);
  }
});

test("sitemap excludes non-article pages", async ({ request }) => {
  const response = await request.get("/sitemap.xml");

  expect(response.ok()).toBe(true);

  const sitemap = await response.text();

  for (const route of ["/login", "/signup", "/search"]) {
    expect(sitemap).not.toContain(`<loc>${new URL(route, SITE.url).href}</loc>`);
  }
});

test("robots.txt references sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");

  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain(`Sitemap: ${SITE.url}/sitemap.xml`);
});

test("article has correct SEO metadata", async ({ page }) => {
  await page.route("**/api/comments?*", route => route.fulfill({ json: [] }));
  await page.goto("/story");

  await expect(page).toHaveTitle("Story | Fiction Map");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /story/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE.url}/story`);
});