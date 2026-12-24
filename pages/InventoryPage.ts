// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class InventoryPage {
  readonly activeOption: Locator;
  readonly addToCartSauceLabsBackpack: Locator;
  readonly addToCartSauceLabsBikeLight: Locator;
  readonly addToCartSauceLabsBoltTShirt: Locator;
  readonly addToCartSauceLabsFleeceJacket: Locator;
  readonly addToCartSauceLabsOnesie: Locator;
  readonly addToCartTestAllthethingsTShirtRed: Locator;
  readonly inventoryItemDescription: Locator;
  readonly inventoryItemSauceLabsBackpackImg: Locator;
  readonly inventoryItemSauceLabsBikeLightImg: Locator;
  readonly inventoryItemSauceLabsBoltTShirtImg: Locator;
  readonly inventoryItemSauceLabsFleeceJacketImg: Locator;
  readonly inventoryItemSauceLabsOnesieImg: Locator;
  readonly inventoryItemTestAllthethingsTShirtRedImg: Locator;
  readonly inventoryList: Locator;
  readonly item0ImgLink: Locator;
  readonly item1ImgLink: Locator;
  readonly item2ImgLink: Locator;
  readonly item3ImgLink: Locator;
  readonly item4ImgLink: Locator;
  readonly item5ImgLink: Locator;
  readonly productSortContainer: Locator;

  constructor(page: Page) {
    this.activeOption = page.getByTestId('active-option');
    this.addToCartSauceLabsBackpack = page.getByTestId('add-to-cart-sauce-labs-backpack');
    this.addToCartSauceLabsBikeLight = page.getByTestId('add-to-cart-sauce-labs-bike-light');
    this.addToCartSauceLabsBoltTShirt = page.getByTestId('add-to-cart-sauce-labs-bolt-t-shirt');
    this.addToCartSauceLabsFleeceJacket = page.getByTestId('add-to-cart-sauce-labs-fleece-jacket');
    this.addToCartSauceLabsOnesie = page.getByTestId('add-to-cart-sauce-labs-onesie');
    this.addToCartTestAllthethingsTShirtRed = page.getByTestId('add-to-cart-test.allthethings()-t-shirt-(red)');
    this.inventoryItemDescription = page.getByTestId('inventory-item-description');
    this.inventoryItemSauceLabsBackpackImg = page.getByTestId('inventory-item-sauce-labs-backpack-img');
    this.inventoryItemSauceLabsBikeLightImg = page.getByTestId('inventory-item-sauce-labs-bike-light-img');
    this.inventoryItemSauceLabsBoltTShirtImg = page.getByTestId('inventory-item-sauce-labs-bolt-t-shirt-img');
    this.inventoryItemSauceLabsFleeceJacketImg = page.getByTestId('inventory-item-sauce-labs-fleece-jacket-img');
    this.inventoryItemSauceLabsOnesieImg = page.getByTestId('inventory-item-sauce-labs-onesie-img');
    this.inventoryItemTestAllthethingsTShirtRedImg = page.getByTestId('inventory-item-test.allthethings()-t-shirt-(red)-img');
    this.inventoryList = page.getByTestId('inventory-list');
    this.item0ImgLink = page.getByTestId('item-0-img-link');
    this.item1ImgLink = page.getByTestId('item-1-img-link');
    this.item2ImgLink = page.getByTestId('item-2-img-link');
    this.item3ImgLink = page.getByTestId('item-3-img-link');
    this.item4ImgLink = page.getByTestId('item-4-img-link');
    this.item5ImgLink = page.getByTestId('item-5-img-link');
    this.productSortContainer = page.getByTestId('product-sort-container');
  }
}
