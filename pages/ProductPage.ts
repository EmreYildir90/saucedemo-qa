// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly addToCart: Locator;
  readonly itemSauceLabsBackpackImg: Locator;
  readonly itemSauceLabsBikeLightImg: Locator;
  readonly itemSauceLabsBoltTShirtImg: Locator;
  readonly itemSauceLabsFleeceJacketImg: Locator;
  readonly itemSauceLabsOnesieImg: Locator;
  readonly itemTestAllthethingsTShirtRedImg: Locator;
  readonly remove: Locator;

  constructor(page: Page) {
    this.addToCart = page.getByTestId('add-to-cart');
    this.itemSauceLabsBackpackImg = page.getByTestId('item-sauce-labs-backpack-img');
    this.itemSauceLabsBikeLightImg = page.getByTestId('item-sauce-labs-bike-light-img');
    this.itemSauceLabsBoltTShirtImg = page.getByTestId('item-sauce-labs-bolt-t-shirt-img');
    this.itemSauceLabsFleeceJacketImg = page.getByTestId('item-sauce-labs-fleece-jacket-img');
    this.itemSauceLabsOnesieImg = page.getByTestId('item-sauce-labs-onesie-img');
    this.itemTestAllthethingsTShirtRedImg = page.getByTestId('item-test.allthethings()-t-shirt-(red)-img');
    this.remove = page.getByTestId('remove');
  }
}
