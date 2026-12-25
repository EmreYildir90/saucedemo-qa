// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class CartList {
  readonly cartDescLabel: Locator;
  readonly cartList: Locator;
  readonly cartQuantityLabel: Locator;
  readonly itemQuantity: Locator;

  constructor(page: Page) {
    this.cartDescLabel = page.getByTestId('cart-desc-label');
    this.cartList = page.getByTestId('cart-list');
    this.cartQuantityLabel = page.getByTestId('cart-quantity-label');
    this.itemQuantity = page.getByTestId('item-quantity');
  }
}
