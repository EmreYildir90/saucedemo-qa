import { expect, test } from '../fixtures';
import { Header } from '../pages/Header';
import { InventoryPage } from '../pages/InventoryPage';
import { ProductList } from '../pages/ProductList';
import { ProductPage } from '../pages/ProductPage';
import { SharedButtons } from '../pages/SharedButtons';

test('SD-INV-01 [INV-1] the six products are listed with their prices', async ({ shopper: page }) => {
  const productList = new ProductList(page);

  await expect(productList.inventoryItem).toHaveCount(6);
  await expect(productList.inventoryItemName).toHaveText([
    'Sauce Labs Backpack',
    'Sauce Labs Bike Light',
    'Sauce Labs Bolt T-Shirt',
    'Sauce Labs Fleece Jacket',
    'Sauce Labs Onesie',
    'Test.allTheThings() T-Shirt (Red)',
  ]);
  await expect(productList.inventoryItemPrice).toHaveText(['$29.99', '$9.99', '$15.99', '$49.99', '$7.99', '$15.99']);
});

test('SD-INV-02 [INV-2] a product name opens its detail page', async ({ shopper: page }) => {
  const productList = new ProductList(page);

  await productList.item5TitleLink.click();
  await expect(page).toHaveURL('/inventory-item.html?id=5');
  await expect(productList.inventoryItemName).toHaveText('Sauce Labs Fleece Jacket');
  await expect(productList.inventoryItemPrice).toHaveText('$49.99');
});

test('SD-INV-03 [INV-2] back to products returns to the list', async ({ shopper: page }) => {
  const productList = new ProductList(page);
  const sharedButtons = new SharedButtons(page);

  await productList.item4TitleLink.click();
  await sharedButtons.backToProducts.click();
  await expect(page).toHaveURL('/inventory.html');
  await expect(productList.inventoryItem).toHaveCount(6);
});

test('SD-INV-04 [INV-3] add to cart turns into remove', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const productList = new ProductList(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await expect(productList.removeSauceLabsBackpack).toHaveText('Remove');
  await expect(inventoryPage.addToCartSauceLabsBackpack).toHaveCount(0);
});

test('SD-INV-05 [INV-3] remove turns back into add to cart', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const productList = new ProductList(page);
  const header = new Header(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await productList.removeSauceLabsBackpack.click();
  await expect(inventoryPage.addToCartSauceLabsBackpack).toHaveText('Add to cart');
  await expect(productList.removeSauceLabsBackpack).toHaveCount(0);
  await expect(header.shoppingCartBadge).toHaveCount(0);
});

test('SD-INV-06 [INV-3] a product can be added and removed on its detail page', async ({ shopper: page }) => {
  const productList = new ProductList(page);
  const productPage = new ProductPage(page);
  const header = new Header(page);

  await productList.item0TitleLink.click();
  await productPage.addToCart.click();
  await expect(productPage.remove).toHaveText('Remove');
  await expect(header.shoppingCartBadge).toHaveText('1');
  await productPage.remove.click();
  await expect(productPage.addToCart).toHaveText('Add to cart');
  await expect(header.shoppingCartBadge).toHaveCount(0);
});
