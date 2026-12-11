import { expect, type Page, test } from '@playwright/test';

const field = (page: Page, label: string) => page.getByRole('textbox', { name: label, exact: true });
const submit = (page: Page) => page.locator('ion-button[type="submit"]');
const fieldErrors = (page: Page) => page.locator('.field-error');

test('signed-out users land on the login page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('h1')).toHaveText('Daily Spot');
});

for (const path of ['/tabs/feed', '/tabs/post', '/tabs/profile', '/friends', '/settings', '/discover']) {
  test(`${path} needs a login`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  });
}

test('login checks the fields before sending anything', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await submit(page).click();
  await expect(fieldErrors(page)).toHaveText([
    'Enter a valid email address, e.g. name@example.com',
    'Your password needs at least 6 characters',
  ]);

  await field(page, 'Email').fill('lina@example');
  await field(page, 'Password').fill('12345');
  await submit(page).click();
  await expect(fieldErrors(page)).toHaveCount(2);

  await field(page, 'Email').fill('lina@example.com');
  await field(page, 'Password').fill('123456');
  await expect(fieldErrors(page)).toHaveCount(0);
});

test('registering also asks for a valid username', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect(field(page, 'Username')).toBeVisible();
  await expect(submit(page)).toHaveText('Create account');

  await field(page, 'Username').fill('A!');
  await field(page, 'Email').fill('a@b.ch');
  await field(page, 'Password').fill('123456');
  await submit(page).click();
  await expect(fieldErrors(page)).toHaveText(['Use 3–20 characters: a–z, 0–9, “_” or “.”']);

  await page.getByRole('button', { name: 'Log in' }).last().click();
  await expect(field(page, 'Username')).toHaveCount(0);
  await expect(submit(page)).toHaveText('Log in');
});

test('the password can be shown and hidden', async ({ page }) => {
  await page.goto('/login');
  const password = field(page, 'Password');
  await expect(password).toHaveAttribute('type', 'password');
  await page.locator('ion-input-password-toggle button').click();
  await expect(password).toHaveAttribute('type', 'text');
});

test('the app can be installed as a PWA', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const manifest = (await res.json()) as { name: string; short_name: string; display: string; icons: unknown[] };
  expect(manifest.name).toBe('Daily Spot');
  expect(manifest.short_name).toBe('Daily Spot');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.length).toBeGreaterThan(0);
});

test('the Pendown picture is served', async ({ request }) => {
  const res = await request.get('/artists/pendown.webp');
  expect(res.ok()).toBe(true);
  expect(res.headers()['content-type']).toContain('image/webp');
});
