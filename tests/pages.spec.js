import { test, expect } from '@playwright/test';

const routes = ['/', '/story', '/premise', '/plot', '/herojourney', '/themes', '/conflict', '/scenes', '/mainCharacters', '/secondaryCharacters', '/setting', '/subtext', '/description', '/dialogue', '/suspense', '/pov', '/voice', '/antagonists', '/theFirstWords', '/theNextWords', '/theLastWords', '/writingDevices', '/editing', '/marketing', '/references', '/login', '/signup', '/search', '/calendar'];

test.beforeEach(async ({ page }) => {
  await page.route('**/api/comments?*', route => route.fulfill({ json: [] }));
});

for (const path of routes) {
  test(`${path} loads without uncaught JavaScript errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    if (path === '/calendar') {
      await expect(page.getByText('Drag these:', { exact: true })).toBeVisible();
      await expect(page.locator('.rbc-calendar')).toBeVisible();
    } else {
      await expect(page.locator('main h1').first()).toBeVisible();
      await expect(page.getByRole('banner')).toBeVisible();
    }
    await page.waitForLoadState('load');
    expect(errors).toEqual([]);
  });
}

test('sidebar navigates between articles', async ({ page }) => {
  await page.goto('/');
  await page.locator('aside').getByRole('link', { name: 'Story', exact: true }).click();
  await expect(page).toHaveURL(/\/story$/);
  await expect(page.locator('main').getByRole('heading', { name: 'Story', exact: true }).first()).toBeVisible();
  await page.locator('aside').getByRole('link', { name: 'Plot', exact: true }).click();
  await expect(page).toHaveURL(/\/plot$/);
});
