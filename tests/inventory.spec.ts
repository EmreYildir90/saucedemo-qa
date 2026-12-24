import { expect, test } from '../fixtures';

test('SD-INV-01 [INV-1] the six products are listed with their prices', async ({ shopper: page }) => {
  await expect(page.getByTestId('inventory-item')).toHaveCount(6);
  await expect(page.getByTestId('inventory-item-name')).toHaveText([
    'Sauce Labs Backpack',
    'Sauce Labs Bike Light',
    'Sauce Labs Bolt T-Shirt',
    'Sauce Labs Fleece Jacket',
    'Sauce Labs Onesie',
    'Test.allTheThings() T-Shirt (Red)',
  ]);
  await expect(page.getByTestId('inventory-item-price')).toHaveText(['$29.99', '$9.99', '$15.99', '$49.99', '$7.99', '$15.99']);
});

test('SD-INV-02 [INV-2] a product name opens its detail page', async ({ shopper: page }) => {
  await page.getByTestId('item-5-title-link').click();
  await expect(page).toHaveURL('/inventory-item.html?id=5');
  await expect(page.getByTestId('inventory-item-name')).toHaveText('Sauce Labs Fleece Jacket');
  await expect(page.getByTestId('inventory-item-price')).toHaveText('$49.99');
});

test('SD-INV-03 [INV-2] back to products returns to the list', async ({ shopper: page }) => {
  await page.getByTestId('item-4-title-link').click();
  await page.getByTestId('back-to-products').click();
  await expect(page).toHaveURL('/inventory.html');
  await expect(page.getByTestId('inventory-item')).toHaveCount(6);
});

test('SD-INV-04 [INV-3] add to cart turns into remove', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await expect(page.getByTestId('remove-sauce-labs-backpack')).toHaveText('Remove');
  await expect(page.getByTestId('add-to-cart-sauce-labs-backpack')).toHaveCount(0);
});

test('SD-INV-05 [INV-3] remove turns back into add to cart', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('remove-sauce-labs-backpack').click();
  await expect(page.getByTestId('add-to-cart-sauce-labs-backpack')).toHaveText('Add to cart');
  await expect(page.getByTestId('remove-sauce-labs-backpack')).toHaveCount(0);
  await expect(page.getByTestId('shopping-cart-badge')).toHaveCount(0);
});

test('SD-INV-06 [INV-3] a product can be added and removed on its detail page', async ({ shopper: page }) => {
  await page.getByTestId('item-0-title-link').click();
  await page.getByTestId('add-to-cart').click();
  await expect(page.getByTestId('remove')).toHaveText('Remove');
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
  await page.getByTestId('remove').click();
  await expect(page.getByTestId('add-to-cart')).toHaveText('Add to cart');
  await expect(page.getByTestId('shopping-cart-badge')).toHaveCount(0);
});
