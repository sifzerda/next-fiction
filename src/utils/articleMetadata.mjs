// src/utils/articleMetadata.mjs

import { getArticle } from "./articles.mjs";
import { SITE } from "./site.mjs";

export function articleMetadata(route) {
  const article = getArticle(route);

  if (!article) throw new Error(`Unknown article route: ${route}`);

  const title = article.title;
  const description = article.description || `Explore ${title.toLowerCase()} in fiction writing with ${SITE.name}.`;
  const url = new URL(route, SITE.url).href;

  return {
    title,
    description,
    alternates: {
      canonical: url
    },
    openGraph: {
      title: `${title} | ${SITE.name}`,
      description,
      url,
      siteName: SITE.name,
      type: "article"
    }
  };
}