// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class Footer {
  readonly footer: Locator;
  readonly socialX: Locator;
  readonly socialFacebook: Locator;
  readonly socialLinkedin: Locator;
  readonly footerCopy: Locator;

  constructor(page: Page) {
    this.footer = page.getByTestId('footer');
    this.socialX = page.getByTestId('social-x');
    this.socialFacebook = page.getByTestId('social-facebook');
    this.socialLinkedin = page.getByTestId('social-linkedin');
    this.footerCopy = page.getByTestId('footer-copy');
  }
}
