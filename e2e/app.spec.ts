import { expect, test } from '@playwright/test';

test('signed-out users land on the login page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('h1')).toHaveText("Where's That?");
});
