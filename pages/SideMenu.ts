// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class SideMenu {
  readonly inventorySidebarLink: Locator;
  readonly dynamicCatalogSidebarLink: Locator;
  readonly aboutSidebarLink: Locator;
  readonly logoutSidebarLink: Locator;
  readonly resetSidebarLink: Locator;
  readonly closeMenu: Locator;

  constructor(page: Page) {
    this.inventorySidebarLink = page.getByTestId('inventory-sidebar-link');
    this.dynamicCatalogSidebarLink = page.getByTestId('dynamic-catalog-sidebar-link');
    this.aboutSidebarLink = page.getByTestId('about-sidebar-link');
    this.logoutSidebarLink = page.getByTestId('logout-sidebar-link');
    this.resetSidebarLink = page.getByTestId('reset-sidebar-link');
    this.closeMenu = page.getByTestId('close-menu');
  }
}
