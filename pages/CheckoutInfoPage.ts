// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class CheckoutInfoPage {
  readonly checkoutInfoContainer: Locator;
  readonly continue: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;

  constructor(page: Page) {
    this.checkoutInfoContainer = page.getByTestId('checkout-info-container');
    this.continue = page.getByTestId('continue');
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
  }
}
