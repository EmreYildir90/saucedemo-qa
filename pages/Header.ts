// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class Header {
  readonly headerContainer: Locator;
  readonly primaryHeader: Locator;
  readonly openMenu: Locator;
  readonly shoppingCartLink: Locator;
  readonly secondaryHeader: Locator;
  readonly shoppingCartBadge: Locator;
  readonly title: Locator;

  constructor(page: Page) {
    this.headerContainer = page.getByTestId('header-container');
    this.primaryHeader = page.getByTestId('primary-header');
    this.openMenu = page.getByTestId('open-menu');
    this.shoppingCartLink = page.getByTestId('shopping-cart-link');
    this.secondaryHeader = page.getByTestId('secondary-header');
    this.shoppingCartBadge = page.getByTestId('shopping-cart-badge');
    this.title = page.getByTestId('title');
  }
}
