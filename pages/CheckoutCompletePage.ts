// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class CheckoutCompletePage {
  readonly checkoutCompleteContainer: Locator;
  readonly completeHeader: Locator;
  readonly completeText: Locator;
  readonly generatePdfOrder: Locator;
  readonly ponyExpress: Locator;

  constructor(page: Page) {
    this.checkoutCompleteContainer = page.getByTestId('checkout-complete-container');
    this.completeHeader = page.getByTestId('complete-header');
    this.completeText = page.getByTestId('complete-text');
    this.generatePdfOrder = page.getByTestId('generate-pdf-order');
    this.ponyExpress = page.getByTestId('pony-express');
  }
}
