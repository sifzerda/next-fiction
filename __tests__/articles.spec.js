// tests/articles.spec.js

import { test, expect } from "@playwright/test";
import { ARTICLES, ARTICLE_ROUTES, SIDEBAR_LINKS, TOPICS, CATEGORY, getArticle } from "../src/utils/articles.mjs";

test("article routes are unique", () => {
  expect(new Set(ARTICLE_ROUTES).size).toBe(ARTICLE_ROUTES.length);
});

test("every article has valid metadata", () => {
  for (const article of ARTICLES) {
    expect(article.route).toMatch(/^\//);
    expect(article.title.trim().length).toBeGreaterThan(0);
    expect(Object.values(CATEGORY)).toContain(article.category);
  }
});

test("every article belongs to exactly one topic", () => {
  for (const { route } of ARTICLES) {
    const topics = Object.values(TOPICS).filter(routes => routes.includes(route));

    expect(topics).toHaveLength(1);
  }
});

test("sidebar links correspond to registered articles", () => {
  for (const { href, label } of SIDEBAR_LINKS) {
    expect(getArticle(href)?.title).toBe(label);
  }
});

test("Antagonists has correct metadata", () => {
  expect(getArticle("/antagonists")).toMatchObject({
    title: "Antagonists",
    category: CATEGORY.CHARACTERS
  });
});

test("sidebar displays registered navigation links", async ({ page }) => {
  await page.route("**/api/comments?*", route => route.fulfill({ json: [] }));
  await page.goto("/");

  const sidebar = page.locator("aside nav");

  for (const { href, label } of SIDEBAR_LINKS) {
    await expect(sidebar.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
  }
});