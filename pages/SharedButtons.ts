// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class SharedButtons {
  readonly backToProducts: Locator;
  readonly cancel: Locator;

  constructor(page: Page) {
    this.backToProducts = page.getByTestId('back-to-products');
    this.cancel = page.getByTestId('cancel');
  }
}
