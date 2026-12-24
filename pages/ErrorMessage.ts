// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class ErrorMessage {
  readonly error: Locator;
  readonly errorButton: Locator;

  constructor(page: Page) {
    this.error = page.getByTestId('error');
    this.errorButton = page.getByTestId('error-button');
  }
}
