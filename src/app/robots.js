// src/app/robots.txt

import { SITE } from "../utils/site.mjs";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/login", "/signup", "/search"]
    },
    sitemap: `${SITE.url}/sitemap.xml`
  };
}