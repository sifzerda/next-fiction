// src/app/sitemap.js

import { ARTICLES } from "../utils/articles.mjs";
import { SITE } from "../utils/site.mjs";

export default function sitemap() {
  return ARTICLES.map(({ route }) => ({
    url: new URL(route, SITE.url).href
  }));
}