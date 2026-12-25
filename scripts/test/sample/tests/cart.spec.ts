import { expect, test } from '../fixtures';
import { CartList } from '../pages/CartList';
import { CartPage } from '../pages/CartPage';
import { Header } from '../pages/Header';
import { InventoryPage } from '../pages/InventoryPage';
import { ProductList } from '../pages/ProductList';

test('SD-CART-01 [CART-1] an empty cart has no badge', async ({ shopper: page }) => {
  const header = new Header(page);

  await expect(header.shoppingCartLink).toBeVisible();
  await expect(header.shoppingCartBadge).toHaveCount(0);
});

test('SD-CART-02 [CART-1] the badge counts the products', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const header = new Header(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await expect(header.shoppingCartBadge).toHaveText('1');
  await inventoryPage.addToCartSauceLabsBikeLight.click();
  await expect(header.shoppingCartBadge).toHaveText('2');
});

test('SD-CART-03 [CART-2] the cart lists every added product', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const header = new Header(page);
  const productList = new ProductList(page);
  const cartList = new CartList(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await inventoryPage.addToCartSauceLabsBikeLight.click();
  await header.shoppingCartLink.click();
  await expect(header.title).toHaveText('Your Cart');
  await expect(productList.inventoryItemName).toHaveText(['Sauce Labs Backpack', 'Sauce Labs Bike Light']);
  await expect(productList.inventoryItemPrice).toHaveText(['$29.99', '$9.99']);
  await expect(cartList.itemQuantity).toHaveText(['1', '1']);
});

test('SD-CART-04 [CART-3] removing one product keeps the other', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const header = new Header(page);
  const productList = new ProductList(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await inventoryPage.addToCartSauceLabsBikeLight.click();
  await header.shoppingCartLink.click();
  await productList.removeSauceLabsBackpack.click();
  await expect(productList.inventoryItemName).toHaveText(['Sauce Labs Bike Light']);
  await expect(header.shoppingCartBadge).toHaveText('1');
});

test('SD-CART-05 [CART-3] removing the last product empties the cart', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const header = new Header(page);
  const productList = new ProductList(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await header.shoppingCartLink.click();
  await expect(productList.inventoryItem).toHaveCount(1);
  await productList.removeSauceLabsBackpack.click();
  await expect(productList.inventoryItem).toHaveCount(0);
  await expect(header.shoppingCartBadge).toHaveCount(0);
});

test('SD-CART-06 [CART-4] continue shopping keeps the cart', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const header = new Header(page);
  const cartPage = new CartPage(page);
  const productList = new ProductList(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await header.shoppingCartLink.click();
  await cartPage.continueShopping.click();
  await expect(page).toHaveURL('/inventory.html');
  await expect(header.shoppingCartBadge).toHaveText('1');
  await expect(productList.removeSauceLabsBackpack).toHaveText('Remove');
});

test('SD-CART-07 [CART-5] the cart survives a reload', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const header = new Header(page);
  const productList = new ProductList(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await header.shoppingCartLink.click();
  await page.reload();
  await expect(header.shoppingCartBadge).toHaveText('1');
  await expect(productList.inventoryItemName).toHaveText(['Sauce Labs Backpack']);
});
