"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

let pagefindPromise;
const searchCache = new Map();
const resultCache = new WeakMap();
const CACHE_LIMIT = 20;
const INITIAL_SECTIONS = 3;
const resultsPerPage = 10;

function loadPagefind() {
  if (!pagefindPromise) {
    pagefindPromise = import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "/_next/static/pagefind/pagefind.js").then(async pagefind => {
      await pagefind.options({
        baseUrl: "/",
        basePath: "/_next/static/pagefind/",
        ranking: {
          metaWeights: {
            title: 7
          }
        }
      });
      return pagefind;
    }).catch(error => {
      pagefindPromise = undefined;
      throw error;
    });
  }
  return pagefindPromise;
}

function searchArticles(query) {
  const term = query.trim();
  const searchTerm = /^\p{L}+$/u.test(term) ? `"${term}"` : term;
  if (searchCache.has(searchTerm)) {
    const cached = searchCache.get(searchTerm);
    searchCache.delete(searchTerm);
    searchCache.set(searchTerm, cached);
    return cached;
  }
  const pending = loadPagefind().then(pagefind => pagefind.search(searchTerm)).then(({ results }) => results).catch(error => {
    if (searchCache.get(searchTerm) === pending) searchCache.delete(searchTerm);
    throw error;
  });
  searchCache.set(searchTerm, pending);
  if (searchCache.size > CACHE_LIMIT) searchCache.delete(searchCache.keys().next().value);
  return pending;
}

function loadResult(result) {
  if (!resultCache.has(result)) {
    resultCache.set(result, Promise.resolve().then(() => result.data()).catch(error => {
      resultCache.delete(result);
      throw error;
    }));
  }
  return resultCache.get(result);
}

function MatchingSections({ match }) {
  const [expanded, setExpanded] = useState(false);
  const sections = match.sub_results?.length ? match.sub_results : [{ url: match.url, excerpt: match.excerpt }];
  const hiddenCount = Math.max(0, sections.length - INITIAL_SECTIONS);
  const visible = expanded ? sections : sections.slice(0, INITIAL_SECTIONS);
  return (
    <>
      <ul aria-label="Matching sections" className="mt-2 space-y-3">
        {visible.map((section, index) => (
          <li key={`${section.url}-${index}`} className="border-l-2 border-gray-200 pl-3 text-sm text-gray-800">
            <Link href={section.url} prefetch={false} className="block hover:underline">
              <strong className="text-blue-600">{section.anchor ? section.title : "Article overview"}</strong>
              {section.excerpt && <span className="block [&_mark]:bg-hYellow [&_mark]:text-black" dangerouslySetInnerHTML={{ __html: section.excerpt }} />}
            </Link>
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)} className="mt-3 text-sm text-blue-600 hover:underline">
          {expanded ? "Show fewer sections" : `Show ${hiddenCount} more sections`}
        </button>
      )}
    </>
  );
}

export default function SearchResultsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const pageParam = parseInt(searchParams.get("page") || "1", 10);
  const [search, setSearch] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [details, setDetails] = useState(null);
  const validQuery = query.trim().length >= 2;
  const currentSearch = search?.query === query ? search : null;
  const allResults = currentSearch?.results ?? [];

  useEffect(() => {
    if (!validQuery) return;
    let active = true;
    async function runSearch() {
      const results = await searchArticles(query);
      if (active) setSearch({ query, results });
    }

    runSearch().catch(error => {
      console.error("Pagefind search failed:", error);
      if (active) setSearch({ query, error: true, results: [] });
    });
    return () => { active = false; };
  }, [query, validQuery, attempt]);

  const totalResults = allResults.length;
  const totalPages = Math.ceil(totalResults / resultsPerPage);
  const currentPage = Math.min(Math.max(pageParam || 1, 1), Math.max(totalPages, 1));
  const visibleDetails = details?.search === currentSearch && details?.page === currentPage ? details : null;
  const paginatedResults = visibleDetails?.results ?? [];

  useEffect(() => {
    if (!currentSearch || currentSearch.error || !totalResults) return;
    let active = true;
    const start = (currentPage - 1) * resultsPerPage;
    Promise.all(currentSearch.results.slice(start, start + resultsPerPage).map(loadResult)).then(results => {
      if (active) setDetails({ search: currentSearch, page: currentPage, results });
    }).catch(error => {
      console.error("Pagefind result loading failed:", error);
      if (active) setDetails({ search: currentSearch, page: currentPage, error: true });
    });
    return () => { active = false; };
  }, [currentSearch, currentPage, totalResults]);

  function retrySearch() {
    setSearch(null);
    setDetails(null);
    setAttempt(value => value + 1);
  }

  function goToPage(newPage) {
    const params = new URLSearchParams(searchParams);
    params.set("page", newPage.toString());
    router.push(`?${params.toString()}`, { scroll: false });
  }

  return (
    <>

      <div className="mt-4 bg-bootstrapDark border border-black text-white rounded-sm px-6 pt-4 pb-6 w-full max-w-screen-xl mx-auto">
        <h1 className="font-geistMono uppercase text-xl text-yellow font-semibold mb-2 text-center">
          Search
        </h1>
        {query.trim().length < 2 ? (
          <p className="text-sm italic text-center">Please enter a longer search query.</p>
        ) : !currentSearch || (totalResults > 0 && !visibleDetails) ? (
          <p role="status" className="text-sm italic text-center">Searching...</p>
        ) : currentSearch.error || visibleDetails?.error ? (
          <div className="text-sm text-center" role="alert">
            <p>Unable to load search results.</p>
            <button type="button" className="mt-2 underline" onClick={retrySearch}>Try again</button>
          </div>
        ) : totalResults === 0 ? (
          <p className="text-sm italic text-center">No results found for "{query}".</p>
        ) : (
          <p className="text-sm italic text-center">
            Showing {paginatedResults.length} of {totalResults} result
            {totalResults !== 1 && "s"} for "{query}" (Page {currentPage} of {totalPages})
          </p>
        )}

        {/* ------------------------- next / prev page btns ------------------------*/}
        {totalPages > 1 && (
          <div className="flex justify-center gap-4 mt-4">
            <button
              aria-label="Previous page"
              onClick={() => goToPage(Math.max(currentPage - 1, 1))}
              disabled={currentPage === 1}
              className="uppercase border border-llBlue px-2 py-1 rounded hover:text-yellow hover:border-yellow transition text-llBlue text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              🡠
            </button>
            <span className="text-white self-center text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <button
              aria-label="Next page"
              onClick={() => goToPage(Math.min(currentPage + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="uppercase border border-llBlue px-2 py-1 rounded hover:text-yellow hover:border-yellow transition text-llBlue text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              🡢
            </button>
          </div>
        )}
      </div>

      {/* -------------------------search results ------------------------*/}

      <section className="w-full max-w-screen-xl mx-auto px-6 text-black flex flex-col gap-2">
        {paginatedResults.map((match, i) => {
          return (
            <article key={match.url} className="relative bg-white border border-gray-300 rounded-xl shadow p-4">
              <div className="absolute top-2 right-2 bg-hYellow text-black text-xs font-semibold px-2 py-0.5 rounded-sm shadow">
                #{(currentPage - 1) * resultsPerPage + i + 1}
              </div>
              <h2 className="text-base font-semibold mb-1">
                Page:{" "}
                <Link href={match.url} prefetch={false} className="text-blue-600 hover:underline break-words">
                  {match.meta?.title || match.url}
                </Link>
              </h2>
              <MatchingSections key={JSON.stringify([query, match.url])} match={match} />
            </article>
          );
        })}
      </section>

    </>
  );
}
