# SauceDemo selector contract

Every row was read from a `data-test` attribute on the live site, https://www.saucedemo.com, on 2026-12-24, signed in as `standard_user`. Nothing here was guessed.

## How to use it
- Specs select with `page.getByTestId('<id>')` and an ID from the tables below. `playwright.config.ts` maps `getByTestId` to `data-test`.
- If an ID is not listed, it does not exist for this framework. Report the gap; do not invent an ID or fall back to CSS, XPath, text or role.
- For a repeated ID, narrow by content: `page.getByTestId('inventory-item').filter({ hasText: 'Sauce Labs Onesie' })`.
- `npm run scan` fails on any ID that is not in this file. IDs are matched exactly, including the odd ones such as `add-to-cart-test.allthethings()-t-shirt-(red)`.

## Things to know
- `open-menu` is an icon under a transparent button. Use `openMenu(page)` from `fixtures.ts` instead of clicking it.
- `logout-sidebar-link` and the other menu links stay in the page, off screen, while the menu is closed.
- `shopping-cart-badge` exists only while the cart has items, and `error` only while a message is shown.
- A product button changes its ID: `add-to-cart-<product>` becomes `remove-<product>` once the product is in the cart.
- The Dynamic Catalog and About pages were not visited, so their selectors are not covered.

## On every signed-in page

| ID | Element | Occurs |
|---|---|---|
| `header-container` | header | single |
| `primary-header` | div | single |
| `open-menu` | img | single |
| `inventory-sidebar-link` | a | single |
| `dynamic-catalog-sidebar-link` | a | single |
| `about-sidebar-link` | a | single |
| `logout-sidebar-link` | a | single |
| `reset-sidebar-link` | a | single |
| `close-menu` | img | single |
| `shopping-cart-link` | a | single |
| `secondary-header` | div | single |
| `footer` | footer | single |
| `social-x` | a | single |
| `social-facebook` | a | single |
| `social-linkedin` | a | single |
| `footer-copy` | div | single |

## Login `/`

| ID | Element | Occurs |
|---|---|---|
| `error` | h3 | single |
| `error-button` | button | single |
| `login-button` | input | single |
| `login-container` | div | single |
| `login-credentials` | div | single |
| `login-credentials-container` | div | single |
| `login-password` | div | single |
| `password` | input | single |
| `username` | input | single |

## Inventory `/inventory.html`

| ID | Element | Occurs |
|---|---|---|
| `active-option` | span | single |
| `add-to-cart-sauce-labs-backpack` | button | single |
| `add-to-cart-sauce-labs-bike-light` | button | single |
| `add-to-cart-sauce-labs-bolt-t-shirt` | button | single |
| `add-to-cart-sauce-labs-fleece-jacket` | button | single |
| `add-to-cart-sauce-labs-onesie` | button | single |
| `add-to-cart-test.allthethings()-t-shirt-(red)` | button | single |
| `inventory-container` | div | single |
| `inventory-item` | div | repeated (up to 6) |
| `inventory-item-desc` | div | repeated (up to 6) |
| `inventory-item-description` | div | repeated (up to 6) |
| `inventory-item-name` | div | repeated (up to 6) |
| `inventory-item-price` | div | repeated (up to 6) |
| `inventory-item-sauce-labs-backpack-img` | img | single |
| `inventory-item-sauce-labs-bike-light-img` | img | single |
| `inventory-item-sauce-labs-bolt-t-shirt-img` | img | single |
| `inventory-item-sauce-labs-fleece-jacket-img` | img | single |
| `inventory-item-sauce-labs-onesie-img` | img | single |
| `inventory-item-test.allthethings()-t-shirt-(red)-img` | img | single |
| `inventory-list` | div | single |
| `item-0-img-link` | a | single |
| `item-0-title-link` | a | single |
| `item-1-img-link` | a | single |
| `item-1-title-link` | a | single |
| `item-2-img-link` | a | single |
| `item-2-title-link` | a | single |
| `item-3-img-link` | a | single |
| `item-3-title-link` | a | single |
| `item-4-img-link` | a | single |
| `item-4-title-link` | a | single |
| `item-5-img-link` | a | single |
| `item-5-title-link` | a | single |
| `product-sort-container` | select | single |
| `remove-sauce-labs-backpack` | button | single |
| `remove-sauce-labs-bike-light` | button | single |
| `remove-sauce-labs-bolt-t-shirt` | button | single |
| `remove-sauce-labs-fleece-jacket` | button | single |
| `remove-sauce-labs-onesie` | button | single |
| `remove-test.allthethings()-t-shirt-(red)` | button | single |
| `shopping-cart-badge` | span | single |
| `title` | span | single |

## Product detail `/inventory-item.html?id=<0-5>`

| ID | Element | Occurs |
|---|---|---|
| `add-to-cart` | button | single |
| `back-to-products` | button | single |
| `inventory-container` | div | single |
| `inventory-item` | div | single |
| `inventory-item-desc` | div | single |
| `inventory-item-name` | div | single |
| `inventory-item-price` | div | single |
| `item-sauce-labs-backpack-img` | img | single |
| `item-sauce-labs-bike-light-img` | img | single |
| `item-sauce-labs-bolt-t-shirt-img` | img | single |
| `item-sauce-labs-fleece-jacket-img` | img | single |
| `item-sauce-labs-onesie-img` | img | single |
| `item-test.allthethings()-t-shirt-(red)-img` | img | single |
| `remove` | button | single |
| `shopping-cart-badge` | span | single |

## Cart `/cart.html`

| ID | Element | Occurs |
|---|---|---|
| `cart-contents-container` | div | single |
| `cart-desc-label` | div | single |
| `cart-list` | div | single |
| `cart-quantity-label` | div | single |
| `checkout` | button | single |
| `continue-shopping` | button | single |
| `inventory-item` | div | repeated (up to 6) |
| `inventory-item-desc` | div | repeated (up to 6) |
| `inventory-item-name` | div | repeated (up to 6) |
| `inventory-item-price` | div | repeated (up to 6) |
| `item-0-title-link` | a | single |
| `item-1-title-link` | a | single |
| `item-2-title-link` | a | single |
| `item-3-title-link` | a | single |
| `item-4-title-link` | a | single |
| `item-5-title-link` | a | single |
| `item-quantity` | div | repeated (up to 6) |
| `remove-sauce-labs-backpack` | button | single |
| `remove-sauce-labs-bike-light` | button | single |
| `remove-sauce-labs-bolt-t-shirt` | button | single |
| `remove-sauce-labs-fleece-jacket` | button | single |
| `remove-sauce-labs-onesie` | button | single |
| `remove-test.allthethings()-t-shirt-(red)` | button | single |
| `shopping-cart-badge` | span | single |
| `title` | span | single |

## Checkout step one `/checkout-step-one.html`

| ID | Element | Occurs |
|---|---|---|
| `cancel` | button | single |
| `checkout-info-container` | div | single |
| `continue` | input | single |
| `error` | h3 | single |
| `error-button` | button | single |
| `firstName` | input | single |
| `lastName` | input | single |
| `postalCode` | input | single |
| `shopping-cart-badge` | span | single |
| `title` | span | single |

## Checkout overview `/checkout-step-two.html`

| ID | Element | Occurs |
|---|---|---|
| `cancel` | button | single |
| `cart-desc-label` | div | single |
| `cart-list` | div | single |
| `cart-quantity-label` | div | single |
| `checkout-summary-container` | div | single |
| `finish` | button | single |
| `inventory-item` | div | repeated (up to 6) |
| `inventory-item-desc` | div | repeated (up to 6) |
| `inventory-item-name` | div | repeated (up to 6) |
| `inventory-item-price` | div | repeated (up to 6) |
| `item-0-title-link` | a | single |
| `item-1-title-link` | a | single |
| `item-2-title-link` | a | single |
| `item-3-title-link` | a | single |
| `item-4-title-link` | a | single |
| `item-5-title-link` | a | single |
| `item-quantity` | div | repeated (up to 6) |
| `payment-info-label` | div | single |
| `payment-info-value` | div | single |
| `shipping-info-label` | div | single |
| `shipping-info-value` | div | single |
| `shopping-cart-badge` | span | single |
| `subtotal-label` | div | single |
| `tax-label` | div | single |
| `title` | span | single |
| `total-info-label` | div | single |
| `total-label` | div | single |

## Checkout complete `/checkout-complete.html`

| ID | Element | Occurs |
|---|---|---|
| `back-to-products` | button | single |
| `checkout-complete-container` | div | single |
| `complete-header` | h2 | single |
| `complete-text` | div | single |
| `generate-pdf-order` | button | single |
| `pony-express` | img | single |
| `title` | span | single |
