// src/app/(site)/search/page.js
import { Suspense } from 'react';
import SearchResults from './results';

export default function Page() {
  return (
    <Suspense fallback="Loading...">
      <SearchResults />
    </Suspense>
  );
}