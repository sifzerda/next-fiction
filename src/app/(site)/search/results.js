"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

let pagefindPromise;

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

export default function SearchResultsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const pageParam = parseInt(searchParams.get("page") || "1", 10);
  const [search, setSearch] = useState(null);
  const resultsPerPage = 10;
  const [details, setDetails] = useState(null);
  const validQuery = query.trim().length >= 2;
  const currentSearch = search?.query === query ? search : null;
  const allResults = currentSearch?.results ?? [];

  useEffect(() => {
    if (!validQuery) return;
    let active = true;
    async function runSearch() {
      const pagefind = await loadPagefind();
      const term = query.trim();
      const searchTerm = /^\p{L}+$/u.test(term) ? `"${term}"` : term;
      const { results } = await pagefind.search(searchTerm);
      if (active) setSearch({ query, results });
    }

    runSearch().catch(() => {
      if (active) setSearch({ query, error: true, results: [] });
    });
    return () => { active = false; };
  }, [query, validQuery]);

  const totalResults = allResults.length;
  const totalPages = Math.ceil(totalResults / resultsPerPage);
  const currentPage = Math.min(Math.max(pageParam || 1, 1), Math.max(totalPages, 1));
  const visibleDetails = details?.search === currentSearch && details?.page === currentPage ? details : null;
  const paginatedResults = visibleDetails?.results ?? [];

  useEffect(() => {
    if (!currentSearch || currentSearch.error || !totalResults) return;
    let active = true;
    const start = (currentPage - 1) * resultsPerPage;
    Promise.all(currentSearch.results.slice(start, start + resultsPerPage).map(result => result.data())).then(results => {
      if (active) setDetails({ search: currentSearch, page: currentPage, results });
    }).catch(() => {
      if (active) setDetails({ search: currentSearch, page: currentPage, error: true });
    });
    return () => { active = false; };
  }, [currentSearch, currentPage, totalResults, resultsPerPage]);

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
          <p className="text-sm italic text-center">Searching...</p>
        ) : currentSearch.error || visibleDetails?.error ? (
          <p className="text-sm italic text-center">Unable to load search results. Please refresh and try again.</p>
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
          const sections = match.sub_results?.length ? match.sub_results : [{ url: match.url, excerpt: match.excerpt }];

          return (
            <article key={match.url} className="relative bg-white border border-gray-300 rounded-xl shadow p-4">
              <div className="absolute top-2 right-2 bg-hYellow text-black text-xs font-semibold px-2 py-0.5 rounded-sm shadow">
                #{(currentPage - 1) * resultsPerPage + i + 1}
              </div>
              <h2 className="text-base font-semibold mb-1">
                Page:{" "}
                <Link href={match.url} className="text-blue-600 hover:underline break-words">
                  {match.meta?.title || match.url}
                </Link>
              </h2>
              <ul aria-label="Matching sections" className="mt-2 space-y-3">
                {sections.map(section => (
                  <li key={section.url} className="border-l-2 border-gray-200 pl-3 text-sm text-gray-800">
                    <Link href={section.url} className="block hover:underline">
                      <strong className="text-blue-600">{section.anchor ? section.title : "Article overview"}</strong>
                      {section.excerpt && (
                        <span className="block [&_mark]:bg-hYellow [&_mark]:text-black" dangerouslySetInnerHTML={{ __html: section.excerpt }} />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </section>

    </>
  );
}
