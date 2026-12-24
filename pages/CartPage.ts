// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class CartPage {
  readonly cartContentsContainer: Locator;
  readonly checkout: Locator;
  readonly continueShopping: Locator;

  constructor(page: Page) {
    this.cartContentsContainer = page.getByTestId('cart-contents-container');
    this.checkout = page.getByTestId('checkout');
    this.continueShopping = page.getByTestId('continue-shopping');
  }
}
