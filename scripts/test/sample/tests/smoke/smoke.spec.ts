/** House-style example, and the quickest proof that the site is up. Read it before writing a spec. */
import { expect, open, test } from '../../fixtures';
import { Header } from '../../pages/Header';
import { LoginPage } from '../../pages/LoginPage';
import { ProductList } from '../../pages/ProductList';

test('SMOKE-01 [AUTH-1] the login page loads', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await open(page, '/');
  await expect(loginPage.loginButton).toBeVisible();
});

test('SMOKE-02 [AUTH-2] [INV-1] the standard user sees six products', async ({ shopper: page }) => {
  const header = new Header(page);
  const productList = new ProductList(page);

  await expect(header.title).toHaveText('Products');
  await expect(productList.inventoryItem).toHaveCount(6);
});
