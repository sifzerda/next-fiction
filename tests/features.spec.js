import { test, expect } from '@playwright/test';

const comment = { id: 'mock-1', content: 'A useful writing tip.', page: 'story', createdAt: '2026-01-01T00:00:00Z', user: { username: 'TestWriter' } };
const token = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: 'mock-user', email: 'writer@example.test', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.mock`;

test.beforeEach(async ({ page }) => {
  await page.route('**/api/comments?*', route => route.fulfill({ json: [] }));
});

test('search from header returns real index results', async ({ page }) => {
  await page.goto('/');
  const field = page.locator('input[placeholder="Search by keyword..."]:visible');
  await field.fill('story');
  await field.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=story/);
  await expect(page.locator('main article').first()).toBeVisible();
});

test('short query shows guidance', async ({ page }) => {
  await page.goto('/search?q=x');
  await expect(page.getByText('Please enter a longer search query.')).toBeVisible();
});

test('search result links resolve to real article routes', async ({ page }) => {
  await page.goto('/search?q=story');
  const link = page.locator('main article h2 a').first();
  await expect(link).toBeVisible();
  const href = await link.getAttribute('href');
  expect(href).toMatch(/^\/(?!_next)/);
  expect(href).not.toMatch(/\.html(?:#|$)/);
  expect((await page.goto(href)).status()).toBe(200);
});

test('search pagination follows URL when multiple pages exist', async ({ page }) => {
  await page.goto('/search?q=story');
  await expect(page.locator('main article').first()).toBeVisible();
  const next = page.getByRole('button', { name: 'Next page' });
  if (await next.count()) {
    await next.click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/Showing .*Page 2 of/)).toBeVisible();
  } else {
    await expect(page.getByText(/Page 1 of 1/)).toBeVisible();
  }
});

test('unmatched query shows no results', async ({ page }) => {
  await page.goto('/search?q=zzqvxxnonsense');
  await expect(page.getByText(/No results found/)).toBeVisible();
});

test('Pagefind assets are served', async ({ request }) => {
  expect((await request.get('/_next/static/pagefind/pagefind.js')).ok()).toBe(true);
});

test('guest sees existing comments but cannot submit', async ({ page }) => {
  await page.route('**/api/comments?*', route => route.fulfill({ json: [comment] }));
  await page.goto('/story');
  await expect(page.getByText('Please log in to leave a comment.')).toBeVisible();
  await expect(page.getByText(comment.content, { exact: true })).toBeVisible();
  await expect(page.getByPlaceholder('Write your comment...')).toHaveCount(0);
});

test('comment fetch failure is displayed', async ({ page }) => {
  await page.route('**/api/comments?*', route => route.fulfill({ status: 500, json: { error: 'Test failure' } }));
  await page.goto('/story');
  await expect(page.getByText('Unable to load comments.')).toBeVisible();
});

test('login error is displayed', async ({ page }) => {
  await page.route('**/api/login', route => route.fulfill({ status: 401, json: { error: 'Invalid credentials' } }));
  await page.goto('/login');
  await page.getByPlaceholder('Email', { exact: true }).fill('writer@example.test');
  await page.getByPlaceholder('Password', { exact: true }).fill('Incorrect123');
  await page.locator('main').getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByText('Invalid credentials')).toBeVisible();
});

test('mock login, submit comment without reload, and logout', async ({ page }) => {
  await page.route('**/api/login', route => route.fulfill({ json: { token } }));
  await page.route('**/api/comments', async route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ content: comment.content, page: 'story' });
    expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
    await route.fulfill({ status: 201, json: comment });
  });
  await page.goto('/login');
  await page.getByPlaceholder('Email', { exact: true }).fill('writer@example.test');
  await page.getByPlaceholder('Password', { exact: true }).fill('TestPassword123');
  await page.locator('main').getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();
  await page.locator('aside').getByRole('link', { name: 'Story', exact: true }).click();
  await expect(page.getByText('No comments yet.')).toBeVisible();
  await page.evaluate(() => { window.__commentTest = true; });
  await page.getByPlaceholder('Write your comment...').fill(comment.content);
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByText(comment.content, { exact: true })).toBeVisible();
  await expect(page.getByPlaceholder('Write your comment...')).toHaveValue('');
  expect(await page.evaluate(() => window.__commentTest)).toBe(true);
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page.getByRole('link', { name: 'Login', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
});
