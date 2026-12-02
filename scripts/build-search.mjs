// scripts/build-search.mjs

import { readFile, readdir, rm } from "node:fs/promises";
import path from "node:path";
import * as pagefind from "pagefind";
import { ARTICLES, ARTICLE_ROUTES } from "../src/utils/articles.mjs";

const app = "src/app/(site)";
const output = ".next/static/pagefind";
const excluded = new Set(["login", "signup", "search"]);

/* -------------------- HELPERS -------------------- */

function check(errors) {
  if (errors?.length) throw new Error(errors.join("\n"));
}

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/* -------------------- VALIDATE METADATA -------------------- */

async function validateArticles() {
  const entries = await readdir(app, { withFileTypes: true });

  const actualRoutes = [
    "/",
    ...entries.filter(entry => entry.isDirectory() && !excluded.has(entry.name)).map(entry => `/${entry.name}`)
  ];

  const registered = new Set(ARTICLE_ROUTES);
  const actual = new Set(actualRoutes);

  const missing = actualRoutes.filter(route => !registered.has(route));
  const obsolete = ARTICLE_ROUTES.filter(route => !actual.has(route));

  if (registered.size !== ARTICLE_ROUTES.length) {
    throw new Error("Duplicate routes in articles.mjs");
  }

  if (missing.length) {
    throw new Error(`Missing article metadata: ${missing.join(", ")}`);
  }

  if (obsolete.length) {
    throw new Error(`Invalid article routes: ${obsolete.join(", ")}`);
  }
}

/* -------------------- INDEX ARTICLES -------------------- */

async function indexArticles(index) {
  for (const { route, title, category } of ARTICLES) {
    const name = route === "/" ? "index" : route.slice(1);
    const file = path.join(".next/server/app", `${name}.html`);
    const html = await readFile(file, "utf8");

    if (!/<main\b/i.test(html)) {
      throw new Error(`Missing article content: ${route}`);
    }

    const content = html
      .replace(/<main\b/i, `<main data-pagefind-meta="title:${escapeAttribute(title)}" data-pagefind-filter="topic:${escapeAttribute(category)}"`)
      .replace(/<div class="quote-box"/g, '<div data-pagefind-weight="0.7" class="quote-box"');

    const result = await index.addHTMLFile({
      url: route,
      content
    });

    check(result.errors);

    console.log(`Indexed ${route} — ${title} [${category}]`);
  }
}

/* -------------------- BUILD SEARCH INDEX -------------------- */

async function buildSearchIndex() {
  await validateArticles();

  const { index, errors } = await pagefind.createIndex({
    rootSelector: "main",
    forceLanguage: "en",
    excludeSelectors: [
      "#index-box",
      "#also-see-box",
      "h1.text-base",
      "form",
      "button",
      "[data-pagefind-ignore]"
    ]
  });

  try {
    check(errors);

    if (!index) throw new Error("Unable to initialise Pagefind");

    await indexArticles(index);
    await rm(output, { recursive: true, force: true });

    check((await index.writeFiles({ outputPath: output })).errors);

    console.log(`Pagefind indexed ${ARTICLES.length} pages.`);
  } finally {
    await pagefind.close();
  }
}

await buildSearchIndex();