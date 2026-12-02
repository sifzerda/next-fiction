import { readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import * as pagefind from 'pagefind';

const app = 'src/app/(site)';
const output = '.next/static/pagefind';
const excluded = new Set(['login', 'signup', 'search']);
const routes = ['/', ...(await readdir(app, { withFileTypes: true }))
  .filter(entry => entry.isDirectory() && !excluded.has(entry.name))
  .map(entry => `/${entry.name}`)];

function check(errors) {
  if (errors?.length) throw new Error(errors.join('\n'));
}

const { index, errors } = await pagefind.createIndex({
  rootSelector: 'main',
  forceLanguage: 'en',
  excludeSelectors: ['#index-box', '#also-see-box', 'h1.text-base', 'form', 'button', '[data-pagefind-ignore]'],
});

try {
  check(errors);
  if (!index) throw new Error('Unable to initialise Pagefind');
  for (const url of routes) {
    const name = url === '/' ? 'index' : url.slice(1);
    const file = path.join('.next/server/app', `${name}.html`);
    const html = await readFile(file, 'utf8');
    if (!/<main\b/i.test(html)) throw new Error(`Missing article content: ${url}`);
    // Use the article heading rather than the shared site metadata title.
    const content = html
      .replace(/(<main\b[^>]*>[\s\S]*?<h1)(?=[\s>])/i, '$1 data-pagefind-meta="title"')
      // Keep quotations searchable, but prefer the author's explanations.
      .replace(/<div class="quote-box"/g, '<div data-pagefind-weight="0.7" class="quote-box"');
    const result = await index.addHTMLFile({ url, content });
    check(result.errors);
    console.log(`Indexed ${url}`);
  }
  await rm(output, { recursive: true, force: true });
  check((await index.writeFiles({ outputPath: output })).errors);
  console.log(`Pagefind indexed ${routes.length} pages.`);
} finally {
  await pagefind.close();
}
