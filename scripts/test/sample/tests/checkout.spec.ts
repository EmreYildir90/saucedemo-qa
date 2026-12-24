import { expect, test, type Page } from '../fixtures';
import { CartPage } from '../pages/CartPage';
import { CheckoutCompletePage } from '../pages/CheckoutCompletePage';
import { CheckoutInfoPage } from '../pages/CheckoutInfoPage';
import { CheckoutOverviewPage } from '../pages/CheckoutOverviewPage';
import { ErrorMessage } from '../pages/ErrorMessage';
import { Header } from '../pages/Header';
import { InventoryPage } from '../pages/InventoryPage';
import { ProductList } from '../pages/ProductList';
import { SharedButtons } from '../pages/SharedButtons';

/** From any shop page with products in the cart to the buyer information form. */
async function startCheckout(page: Page): Promise<void> {
  await new Header(page).shoppingCartLink.click();
  await new CartPage(page).checkout.click();
}

/** From any shop page with products in the cart to the order overview. */
async function goToOverview(page: Page): Promise<void> {
  const checkoutInfoPage = new CheckoutInfoPage(page);
  await startCheckout(page);
  await checkoutInfoPage.firstName.fill('Ann');
  await checkoutInfoPage.lastName.fill('Lee');
  await checkoutInfoPage.postalCode.fill('20191');
  await checkoutInfoPage.continue.click();
}

test('SD-CHK-01 [CHK-1] checkout asks for the buyer first', async ({ shopper: page }) => {
  const header = new Header(page);
  const inventoryPage = new InventoryPage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await startCheckout(page);
  await expect(page).toHaveURL('/checkout-step-one.html');
  await expect(header.title).toHaveText('Checkout: Your Information');
});

test('SD-CHK-02 [CHK-2] a missing first name is reported first', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutInfoPage = new CheckoutInfoPage(page);
  const errorMessage = new ErrorMessage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await startCheckout(page);
  await checkoutInfoPage.continue.click();
  await expect(errorMessage.error).toHaveText('Error: First Name is required');
});

test('SD-CHK-03 [CHK-2] a missing last name is reported second', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutInfoPage = new CheckoutInfoPage(page);
  const errorMessage = new ErrorMessage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await startCheckout(page);
  await checkoutInfoPage.firstName.fill('Ann');
  await checkoutInfoPage.continue.click();
  await expect(errorMessage.error).toHaveText('Error: Last Name is required');
});

test('SD-CHK-04 [CHK-2] a missing postal code is reported last', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutInfoPage = new CheckoutInfoPage(page);
  const errorMessage = new ErrorMessage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await startCheckout(page);
  await checkoutInfoPage.firstName.fill('Ann');
  await checkoutInfoPage.lastName.fill('Lee');
  await checkoutInfoPage.continue.click();
  await expect(errorMessage.error).toHaveText('Error: Postal Code is required');
});

test('SD-CHK-05 [CHK-3] the overview lists the products and adds up their prices', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const header = new Header(page);
  const productList = new ProductList(page);
  const checkoutOverviewPage = new CheckoutOverviewPage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await inventoryPage.addToCartSauceLabsBikeLight.click();
  await goToOverview(page);
  await expect(header.title).toHaveText('Checkout: Overview');
  await expect(productList.inventoryItemName).toHaveText(['Sauce Labs Backpack', 'Sauce Labs Bike Light']);
  await expect(productList.inventoryItemPrice).toHaveText(['$29.99', '$9.99']);
  await expect(checkoutOverviewPage.subtotalLabel).toHaveText('Item total: $39.98');
});

test('SD-CHK-06 [CHK-4] tax is 8% rounded to the cent', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutOverviewPage = new CheckoutOverviewPage(page);

  await inventoryPage.addToCartSauceLabsOnesie.click();
  await goToOverview(page);
  await expect(checkoutOverviewPage.subtotalLabel).toHaveText('Item total: $7.99');
  await expect(checkoutOverviewPage.taxLabel).toHaveText('Tax: $0.64');
});

test('SD-CHK-07 [CHK-5] the total is the item total plus tax', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutOverviewPage = new CheckoutOverviewPage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await inventoryPage.addToCartSauceLabsBikeLight.click();
  await goToOverview(page);
  await expect(checkoutOverviewPage.subtotalLabel).toHaveText('Item total: $39.98');
  await expect(checkoutOverviewPage.taxLabel).toHaveText('Tax: $3.20');
  await expect(checkoutOverviewPage.totalLabel).toHaveText('Total: $43.18');
});

test('SD-CHK-08 [CHK-5] the totals are right for all six products', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutOverviewPage = new CheckoutOverviewPage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await inventoryPage.addToCartSauceLabsBikeLight.click();
  await inventoryPage.addToCartSauceLabsBoltTShirt.click();
  await inventoryPage.addToCartSauceLabsFleeceJacket.click();
  await inventoryPage.addToCartSauceLabsOnesie.click();
  await inventoryPage.addToCartTestAllthethingsTShirtRed.click();
  await goToOverview(page);
  await expect(checkoutOverviewPage.subtotalLabel).toHaveText('Item total: $129.94');
  await expect(checkoutOverviewPage.taxLabel).toHaveText('Tax: $10.40');
  await expect(checkoutOverviewPage.totalLabel).toHaveText('Total: $140.34');
});

test('SD-CHK-09 [CHK-6] finishing confirms the order and empties the cart', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutOverviewPage = new CheckoutOverviewPage(page);
  const header = new Header(page);
  const checkoutCompletePage = new CheckoutCompletePage(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await goToOverview(page);
  await checkoutOverviewPage.finish.click();
  await expect(page).toHaveURL('/checkout-complete.html');
  await expect(header.title).toHaveText('Checkout: Complete!');
  await expect(checkoutCompletePage.completeHeader).toHaveText('Thank you for your order!');
  await expect(header.shoppingCartBadge).toHaveCount(0);
});

test('SD-CHK-10 [CHK-7] cancelling the information page returns to the cart', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const sharedButtons = new SharedButtons(page);
  const productList = new ProductList(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await startCheckout(page);
  await sharedButtons.cancel.click();
  await expect(page).toHaveURL('/cart.html');
  await expect(productList.inventoryItemName).toHaveText(['Sauce Labs Backpack']);
});

test('SD-CHK-11 [CHK-7] cancelling the overview returns to the products', async ({ shopper: page }) => {
  const inventoryPage = new InventoryPage(page);
  const checkoutOverviewPage = new CheckoutOverviewPage(page);
  const sharedButtons = new SharedButtons(page);
  const header = new Header(page);

  await inventoryPage.addToCartSauceLabsBackpack.click();
  await goToOverview(page);
  await checkoutOverviewPage.finish.waitFor();
  await sharedButtons.cancel.click();
  await expect(page).toHaveURL('/inventory.html');
  await expect(header.shoppingCartBadge).toHaveText('1');
});
