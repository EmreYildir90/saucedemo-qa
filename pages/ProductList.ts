// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class ProductList {
  readonly inventoryContainer: Locator;
  readonly inventoryItem: Locator;
  readonly inventoryItemDesc: Locator;
  readonly inventoryItemName: Locator;
  readonly inventoryItemPrice: Locator;
  readonly item0TitleLink: Locator;
  readonly item1TitleLink: Locator;
  readonly item2TitleLink: Locator;
  readonly item3TitleLink: Locator;
  readonly item4TitleLink: Locator;
  readonly item5TitleLink: Locator;
  readonly removeSauceLabsBackpack: Locator;
  readonly removeSauceLabsBikeLight: Locator;
  readonly removeSauceLabsBoltTShirt: Locator;
  readonly removeSauceLabsFleeceJacket: Locator;
  readonly removeSauceLabsOnesie: Locator;
  readonly removeTestAllthethingsTShirtRed: Locator;

  constructor(page: Page) {
    this.inventoryContainer = page.getByTestId('inventory-container');
    this.inventoryItem = page.getByTestId('inventory-item');
    this.inventoryItemDesc = page.getByTestId('inventory-item-desc');
    this.inventoryItemName = page.getByTestId('inventory-item-name');
    this.inventoryItemPrice = page.getByTestId('inventory-item-price');
    this.item0TitleLink = page.getByTestId('item-0-title-link');
    this.item1TitleLink = page.getByTestId('item-1-title-link');
    this.item2TitleLink = page.getByTestId('item-2-title-link');
    this.item3TitleLink = page.getByTestId('item-3-title-link');
    this.item4TitleLink = page.getByTestId('item-4-title-link');
    this.item5TitleLink = page.getByTestId('item-5-title-link');
    this.removeSauceLabsBackpack = page.getByTestId('remove-sauce-labs-backpack');
    this.removeSauceLabsBikeLight = page.getByTestId('remove-sauce-labs-bike-light');
    this.removeSauceLabsBoltTShirt = page.getByTestId('remove-sauce-labs-bolt-t-shirt');
    this.removeSauceLabsFleeceJacket = page.getByTestId('remove-sauce-labs-fleece-jacket');
    this.removeSauceLabsOnesie = page.getByTestId('remove-sauce-labs-onesie');
    this.removeTestAllthethingsTShirtRed = page.getByTestId('remove-test.allthethings()-t-shirt-(red)');
  }
}
