// src/utils/articles.mjs

export const CATEGORY = {
  STRUCTURE: "Story and structure",
  CHARACTERS: "Characters and setting",
  TECHNIQUES: "Writing techniques",
  PUBLISHING: "Editing and publishing",
  GENERAL: "General and references"
};

export const ARTICLES = [
  { route: "/", title: "About", category: CATEGORY.GENERAL, sidebar: false },

  { route: "/story", title: "Story", category: CATEGORY.STRUCTURE },
  { route: "/premise", title: "Premise", category: CATEGORY.STRUCTURE },
  { route: "/plot", title: "Plot", category: CATEGORY.STRUCTURE },
  { route: "/themes", title: "Themes", category: CATEGORY.STRUCTURE },
  { route: "/conflict", title: "Conflict", category: CATEGORY.STRUCTURE },
  { route: "/scenes", title: "Scenes", category: CATEGORY.STRUCTURE },

  { route: "/mainCharacters", title: "Main Characters", category: CATEGORY.CHARACTERS },
  { route: "/secondaryCharacters", title: "Secondary Characters", category: CATEGORY.CHARACTERS },
  { route: "/setting", title: "Setting", category: CATEGORY.CHARACTERS },

  { route: "/subtext", title: "Subtext", category: CATEGORY.TECHNIQUES },
  { route: "/description", title: "Description", category: CATEGORY.TECHNIQUES },
  { route: "/dialogue", title: "Dialogue", category: CATEGORY.TECHNIQUES },
  { route: "/suspense", title: "Suspense", category: CATEGORY.TECHNIQUES },
  { route: "/pov", title: "POV", category: CATEGORY.TECHNIQUES },
  { route: "/voice", title: "Voice", category: CATEGORY.TECHNIQUES },

  { route: "/antagonists", title: "Antagonists", category: CATEGORY.CHARACTERS },

  { route: "/theFirstWords", title: "The First Words", category: CATEGORY.TECHNIQUES },
  { route: "/theNextWords", title: "The Next Words", category: CATEGORY.TECHNIQUES },
  { route: "/theLastWords", title: "The Last Words", category: CATEGORY.TECHNIQUES },
  { route: "/writingDevices", title: "Writing Devices", category: CATEGORY.TECHNIQUES },

  { route: "/editing", title: "Editing", category: CATEGORY.PUBLISHING },
  { route: "/marketing", title: "Marketing", category: CATEGORY.PUBLISHING },

  { route: "/references", title: "References", category: CATEGORY.GENERAL },

  { route: "/herojourney", title: "The Hero's Journey", category: CATEGORY.STRUCTURE, sidebar: false }
];

/* -------------------- DERIVED METADATA -------------------- */

export const ARTICLE_BY_ROUTE = new Map(ARTICLES.map(article => [article.route, article]));

export const ARTICLE_ROUTES = ARTICLES.map(article => article.route);

export const SIDEBAR_LINKS = ARTICLES.filter(article => article.sidebar !== false).map(({ route, title }) => ({
  href: route,
  label: title
}));

export const TOPICS = Object.fromEntries(
  Object.values(CATEGORY).map(category => [
    category,
    ARTICLES.filter(article => article.category === category).map(article => article.route)
  ])
);

/* -------------------- LOOKUP FUNCTIONS -------------------- */

export function getArticle(route) {
  return ARTICLE_BY_ROUTE.get(route);
}

export function topicForRoute(route) {
  return getArticle(route)?.category || CATEGORY.GENERAL;
}