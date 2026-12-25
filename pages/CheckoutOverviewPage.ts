// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class CheckoutOverviewPage {
  readonly checkoutSummaryContainer: Locator;
  readonly finish: Locator;
  readonly paymentInfoLabel: Locator;
  readonly paymentInfoValue: Locator;
  readonly shippingInfoLabel: Locator;
  readonly shippingInfoValue: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalInfoLabel: Locator;
  readonly totalLabel: Locator;

  constructor(page: Page) {
    this.checkoutSummaryContainer = page.getByTestId('checkout-summary-container');
    this.finish = page.getByTestId('finish');
    this.paymentInfoLabel = page.getByTestId('payment-info-label');
    this.paymentInfoValue = page.getByTestId('payment-info-value');
    this.shippingInfoLabel = page.getByTestId('shipping-info-label');
    this.shippingInfoValue = page.getByTestId('shipping-info-value');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalInfoLabel = page.getByTestId('total-info-label');
    this.totalLabel = page.getByTestId('total-label');
  }
}
