import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const username = `e2e_${randomUUID().replaceAll('-', '')}`;
const email = `${username}@example.test`;
const password = 'TestPassword123!';
const content = `Test comment ${username}`;

// Delete only records belonging to this run's newly generated account.
test.afterAll(async () => {
  const client = new pg.Client({ connectionString: process.env.E2E_DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM "Comment" WHERE "userId" IN (SELECT id FROM "User" WHERE email = $1 AND username = $2)', [email, username]);
    await client.query('DELETE FROM "User" WHERE email = $1 AND username = $2', [email, username]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { await client.end(); }
});

test('real registration, login, comment persistence, isolation and security', async ({ page, request }) => {
  const signup = await request.post('/api/signup', { data: { username, email, password } });
  expect(signup.status()).toBe(201);
  const duplicate = await request.post('/api/signup', { data: { username, email, password } });
  expect(duplicate.status()).toBe(400);
  const invalid = await request.post('/api/login', { data: { email, password: 'wrong-password' } });
  expect(invalid.status()).toBe(401);
  const anonymous = await request.post('/api/comments', { data: { content, page: 'story' } });
  expect(anonymous.status()).toBe(401);

  await page.goto('/login');
  await page.getByPlaceholder('Email', { exact: true }).fill(email);
  await page.getByPlaceholder('Password', { exact: true }).fill(password);
  await page.locator('main').getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();
  const token = await page.evaluate(() => localStorage.getItem('token'));
  expect(token).toBeTruthy();
  const blank = await request.post('/api/comments', { headers: { Authorization: `Bearer ${token}` }, data: { content: '   ', page: 'story' } });
  expect(blank.status()).toBe(400);

  await page.goto('/story');
  await expect(page.getByRole('heading', { name: 'Comments', exact: true })).toBeVisible();
  await page.getByPlaceholder('Write your comment...').fill(content);
  const saved = page.waitForResponse(r => r.url().endsWith('/api/comments') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  const response = await saved;
  expect(response.status()).toBe(201);
  const record = await response.json();
  expect(record.user).toEqual({ username });
  await expect(page.getByText(content, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(content, { exact: true })).toBeVisible();
  const list = await request.get('/api/comments?page=story');
  expect(list.status()).toBe(200);
  expect(await list.json()).toContainEqual(record);
  const other = await request.get('/api/comments?page=plot');
  expect(other.status()).toBe(200);
  expect((await other.json()).some(item => item.id === record.id)).toBe(false);
  await page.goto('/plot');
  await expect(page.getByRole('heading', { name: 'Comments', exact: true })).toBeVisible();
  await expect(page.getByText(content, { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page.getByRole('link', { name: 'Login', exact: true })).toBeVisible();
});
