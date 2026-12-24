/** House-style example, and the quickest proof that the site is up. Read it before writing a spec. */
import { expect, open, test } from '../../fixtures';

test('SMOKE-01 [AUTH-1] the login page loads', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByTestId('login-button')).toBeVisible();
});

test('SMOKE-02 [AUTH-2] [INV-1] the standard user sees six products', async ({ shopper: page }) => {
  await expect(page.getByTestId('title')).toHaveText('Products');
  await expect(page.getByTestId('inventory-item')).toHaveCount(6);
});
