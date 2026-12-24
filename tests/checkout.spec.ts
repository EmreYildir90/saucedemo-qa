import { expect, test, type Page } from '../fixtures';

/** From any shop page with products in the cart to the buyer information form. */
async function startCheckout(page: Page): Promise<void> {
  await page.getByTestId('shopping-cart-link').click();
  await page.getByTestId('checkout').click();
}

/** From any shop page with products in the cart to the order overview. */
async function goToOverview(page: Page): Promise<void> {
  await startCheckout(page);
  await page.getByTestId('firstName').fill('Ann');
  await page.getByTestId('lastName').fill('Lee');
  await page.getByTestId('postalCode').fill('20191');
  await page.getByTestId('continue').click();
}

test('SD-CHK-01 [CHK-1] checkout asks for the buyer first', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await startCheckout(page);
  await expect(page).toHaveURL('/checkout-step-one.html');
  await expect(page.getByTestId('title')).toHaveText('Checkout: Your Information');
});

test('SD-CHK-02 [CHK-2] a missing first name is reported first', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await startCheckout(page);
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('error')).toHaveText('Error: First Name is required');
});

test('SD-CHK-03 [CHK-2] a missing last name is reported second', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await startCheckout(page);
  await page.getByTestId('firstName').fill('Ann');
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('error')).toHaveText('Error: Last Name is required');
});

test('SD-CHK-04 [CHK-2] a missing postal code is reported last', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await startCheckout(page);
  await page.getByTestId('firstName').fill('Ann');
  await page.getByTestId('lastName').fill('Lee');
  await page.getByTestId('continue').click();
  await expect(page.getByTestId('error')).toHaveText('Error: Postal Code is required');
});

test('SD-CHK-05 [CHK-3] the overview lists the products and adds up their prices', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('add-to-cart-sauce-labs-bike-light').click();
  await goToOverview(page);
  await expect(page.getByTestId('title')).toHaveText('Checkout: Overview');
  await expect(page.getByTestId('inventory-item-name')).toHaveText(['Sauce Labs Backpack', 'Sauce Labs Bike Light']);
  await expect(page.getByTestId('inventory-item-price')).toHaveText(['$29.99', '$9.99']);
  await expect(page.getByTestId('subtotal-label')).toHaveText('Item total: $39.98');
});

test('SD-CHK-06 [CHK-4] tax is 8% rounded to the cent', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-onesie').click();
  await goToOverview(page);
  await expect(page.getByTestId('subtotal-label')).toHaveText('Item total: $7.99');
  await expect(page.getByTestId('tax-label')).toHaveText('Tax: $0.64');
});

test('SD-CHK-07 [CHK-5] the total is the item total plus tax', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('add-to-cart-sauce-labs-bike-light').click();
  await goToOverview(page);
  await expect(page.getByTestId('subtotal-label')).toHaveText('Item total: $39.98');
  await expect(page.getByTestId('tax-label')).toHaveText('Tax: $3.20');
  await expect(page.getByTestId('total-label')).toHaveText('Total: $43.18');
});

test('SD-CHK-08 [CHK-5] the totals are right for all six products', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await page.getByTestId('add-to-cart-sauce-labs-bike-light').click();
  await page.getByTestId('add-to-cart-sauce-labs-bolt-t-shirt').click();
  await page.getByTestId('add-to-cart-sauce-labs-fleece-jacket').click();
  await page.getByTestId('add-to-cart-sauce-labs-onesie').click();
  await page.getByTestId('add-to-cart-test.allthethings()-t-shirt-(red)').click();
  await goToOverview(page);
  await expect(page.getByTestId('subtotal-label')).toHaveText('Item total: $129.94');
  await expect(page.getByTestId('tax-label')).toHaveText('Tax: $10.40');
  await expect(page.getByTestId('total-label')).toHaveText('Total: $140.34');
});

test('SD-CHK-09 [CHK-6] finishing confirms the order and empties the cart', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await goToOverview(page);
  await page.getByTestId('finish').click();
  await expect(page).toHaveURL('/checkout-complete.html');
  await expect(page.getByTestId('title')).toHaveText('Checkout: Complete!');
  await expect(page.getByTestId('complete-header')).toHaveText('Thank you for your order!');
  await expect(page.getByTestId('shopping-cart-badge')).toHaveCount(0);
});

test('SD-CHK-10 [CHK-7] cancelling the information page returns to the cart', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await startCheckout(page);
  await page.getByTestId('cancel').click();
  await expect(page).toHaveURL('/cart.html');
  await expect(page.getByTestId('inventory-item-name')).toHaveText(['Sauce Labs Backpack']);
});

test('SD-CHK-11 [CHK-7] cancelling the overview returns to the products', async ({ shopper: page }) => {
  await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
  await goToOverview(page);
  await page.getByTestId('finish').waitFor();
  await page.getByTestId('cancel').click();
  await expect(page).toHaveURL('/inventory.html');
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
});
