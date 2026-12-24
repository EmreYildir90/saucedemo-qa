import { expect, test } from '../fixtures';

test('SD-CART-01 [CART-1] an empty cart has no badge', async ({ shopper: page }) => {
  await expect(page.getByTestId('shopping-cart-link')).toBeVisible();
  await expect(page.getByTestId('shopping-cart-badge')).toHaveCount(0);
});

test('SD-CART-02 [CART-1] the badge counts the products', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
  await page.getByTestId('add-to-cart-sauce-labs-bike-light').click();
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('2');
});

test('SD-CART-03 [CART-2] the cart lists every added product', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('add-to-cart-sauce-labs-bike-light').click();
  await page.getByTestId('shopping-cart-link').click();
  await expect(page.getByTestId('title')).toHaveText('Your Cart');
  await expect(page.getByTestId('inventory-item-name')).toHaveText(['Sauce Labs Backpack', 'Sauce Labs Bike Light']);
  await expect(page.getByTestId('inventory-item-price')).toHaveText(['$29.99', '$9.99']);
  await expect(page.getByTestId('item-quantity')).toHaveText(['1', '1']);
});

test('SD-CART-04 [CART-3] removing one product keeps the other', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('add-to-cart-sauce-labs-bike-light').click();
  await page.getByTestId('shopping-cart-link').click();
  await page.getByTestId('remove-sauce-labs-backpack').click();
  await expect(page.getByTestId('inventory-item-name')).toHaveText(['Sauce Labs Bike Light']);
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
});

test('SD-CART-05 [CART-3] removing the last product empties the cart', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('shopping-cart-link').click();
  await expect(page.getByTestId('inventory-item')).toHaveCount(1);
  await page.getByTestId('remove-sauce-labs-backpack').click();
  await expect(page.getByTestId('inventory-item')).toHaveCount(0);
  await expect(page.getByTestId('shopping-cart-badge')).toHaveCount(0);
});

test('SD-CART-06 [CART-4] continue shopping keeps the cart', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('shopping-cart-link').click();
  await page.getByTestId('continue-shopping').click();
  await expect(page).toHaveURL('/inventory.html');
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
  await expect(page.getByTestId('remove-sauce-labs-backpack')).toHaveText('Remove');
});

test('SD-CART-07 [CART-5] the cart survives a reload', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('shopping-cart-link').click();
  await page.reload();
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
  await expect(page.getByTestId('inventory-item-name')).toHaveText(['Sauce Labs Backpack']);
});
