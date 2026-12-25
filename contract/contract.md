# SauceDemo selector contract

Every row was read from a `data-test` attribute on the live site, https://www.saucedemo.com, on 2026-12-24, signed in as `standard_user`. Nothing here was guessed.

## How to use it
- Each row is one element, and this is the only place that knows its ID on the site.
- **Name** is what cases use, as in `"testId": "login-button"`. It never changes.
- **ID on the site** is the value of the `data-test` attribute. When the site renames an element, a person changes this column in its one row and runs `npm run generate`. No case and no test changes.
- Each section below becomes a page class in `pages/`, written by `npm run generate`. Tests use the class: `loginPage.loginButton`.
- If an element is not listed, it does not exist for this framework. Report the gap; do not invent a name or fall back to CSS, XPath, text or role.
- For a repeated element, narrow by content: `productList.inventoryItem.filter({ hasText: 'Sauce Labs Onesie' })`.

## Things to know
- `open-menu` is an icon under a transparent button. Use `openMenu(page)` from `fixtures.ts` instead of clicking it.
- `logout-sidebar-link` and the other menu links stay in the page, off screen, while the menu is closed.
- `shopping-cart-badge` exists only while the cart has items, and `error` only while a message is shown.
- A product button changes its ID: `add-to-cart-<product>` becomes `remove-<product>` once the product is in the cart.
- The Dynamic Catalog and About pages were not visited, so their selectors are not covered.

## Header: the top of every signed-in page

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `header-container` | `header-container` | header | every signed-in page |
| `primary-header` | `primary-header` | div | every signed-in page |
| `open-menu` | `open-menu` | img | every signed-in page |
| `shopping-cart-link` | `shopping-cart-link` | a | every signed-in page |
| `secondary-header` | `secondary-header` | div | every signed-in page |
| `shopping-cart-badge` | `shopping-cart-badge` | span | inventory, product, cart, checkout info, checkout overview |
| `title` | `title` | span | inventory, cart, checkout info, checkout overview, checkout complete |

## SideMenu: the menu behind the menu icon

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `inventory-sidebar-link` | `inventory-sidebar-link` | a | every signed-in page |
| `dynamic-catalog-sidebar-link` | `dynamic-catalog-sidebar-link` | a | every signed-in page |
| `about-sidebar-link` | `about-sidebar-link` | a | every signed-in page |
| `logout-sidebar-link` | `logout-sidebar-link` | a | every signed-in page |
| `reset-sidebar-link` | `reset-sidebar-link` | a | every signed-in page |
| `close-menu` | `close-menu` | img | every signed-in page |

## Footer: the bottom of every signed-in page

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `footer` | `footer` | footer | every signed-in page |
| `social-x` | `social-x` | a | every signed-in page |
| `social-facebook` | `social-facebook` | a | every signed-in page |
| `social-linkedin` | `social-linkedin` | a | every signed-in page |
| `footer-copy` | `footer-copy` | div | every signed-in page |

## ErrorMessage: the message above a form that was refused

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `error` | `error` | h3 | login, checkout info |
| `error-button` | `error-button` | button | login, checkout info |

## ProductList: products, wherever they are shown

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `inventory-container` | `inventory-container` | div | inventory, product |
| `inventory-item` | `inventory-item` | div | inventory (up to 6), product, cart (up to 6), checkout overview (up to 6) |
| `inventory-item-desc` | `inventory-item-desc` | div | inventory (up to 6), product, cart (up to 6), checkout overview (up to 6) |
| `inventory-item-name` | `inventory-item-name` | div | inventory (up to 6), product, cart (up to 6), checkout overview (up to 6) |
| `inventory-item-price` | `inventory-item-price` | div | inventory (up to 6), product, cart (up to 6), checkout overview (up to 6) |
| `item-0-title-link` | `item-0-title-link` | a | inventory, cart, checkout overview |
| `item-1-title-link` | `item-1-title-link` | a | inventory, cart, checkout overview |
| `item-2-title-link` | `item-2-title-link` | a | inventory, cart, checkout overview |
| `item-3-title-link` | `item-3-title-link` | a | inventory, cart, checkout overview |
| `item-4-title-link` | `item-4-title-link` | a | inventory, cart, checkout overview |
| `item-5-title-link` | `item-5-title-link` | a | inventory, cart, checkout overview |
| `remove-sauce-labs-backpack` | `remove-sauce-labs-backpack` | button | inventory, cart |
| `remove-sauce-labs-bike-light` | `remove-sauce-labs-bike-light` | button | inventory, cart |
| `remove-sauce-labs-bolt-t-shirt` | `remove-sauce-labs-bolt-t-shirt` | button | inventory, cart |
| `remove-sauce-labs-fleece-jacket` | `remove-sauce-labs-fleece-jacket` | button | inventory, cart |
| `remove-sauce-labs-onesie` | `remove-sauce-labs-onesie` | button | inventory, cart |
| `remove-test.allthethings()-t-shirt-(red)` | `remove-test.allthethings()-t-shirt-(red)` | button | inventory, cart |

## CartList: the table of products in the cart and in the checkout overview

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `cart-desc-label` | `cart-desc-label` | div | cart, checkout overview |
| `cart-list` | `cart-list` | div | cart, checkout overview |
| `cart-quantity-label` | `cart-quantity-label` | div | cart, checkout overview |
| `item-quantity` | `item-quantity` | div | cart (up to 6), checkout overview (up to 6) |

## SharedButtons: buttons that appear on more than one page

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `back-to-products` | `back-to-products` | button | product, checkout complete |
| `cancel` | `cancel` | button | checkout info, checkout overview |

## LoginPage: `/`

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `login-button` | `login-button` | input | login |
| `login-container` | `login-container` | div | login |
| `login-credentials` | `login-credentials` | div | login |
| `login-credentials-container` | `login-credentials-container` | div | login |
| `login-password` | `login-password` | div | login |
| `password` | `password` | input | login |
| `username` | `username` | input | login |

## InventoryPage: `/inventory.html`

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `active-option` | `active-option` | span | inventory |
| `add-to-cart-sauce-labs-backpack` | `add-to-cart-sauce-labs-backpack` | button | inventory |
| `add-to-cart-sauce-labs-bike-light` | `add-to-cart-sauce-labs-bike-light` | button | inventory |
| `add-to-cart-sauce-labs-bolt-t-shirt` | `add-to-cart-sauce-labs-bolt-t-shirt` | button | inventory |
| `add-to-cart-sauce-labs-fleece-jacket` | `add-to-cart-sauce-labs-fleece-jacket` | button | inventory |
| `add-to-cart-sauce-labs-onesie` | `add-to-cart-sauce-labs-onesie` | button | inventory |
| `add-to-cart-test.allthethings()-t-shirt-(red)` | `add-to-cart-test.allthethings()-t-shirt-(red)` | button | inventory |
| `inventory-item-description` | `inventory-item-description` | div | inventory (up to 6) |
| `inventory-item-sauce-labs-backpack-img` | `inventory-item-sauce-labs-backpack-img` | img | inventory |
| `inventory-item-sauce-labs-bike-light-img` | `inventory-item-sauce-labs-bike-light-img` | img | inventory |
| `inventory-item-sauce-labs-bolt-t-shirt-img` | `inventory-item-sauce-labs-bolt-t-shirt-img` | img | inventory |
| `inventory-item-sauce-labs-fleece-jacket-img` | `inventory-item-sauce-labs-fleece-jacket-img` | img | inventory |
| `inventory-item-sauce-labs-onesie-img` | `inventory-item-sauce-labs-onesie-img` | img | inventory |
| `inventory-item-test.allthethings()-t-shirt-(red)-img` | `inventory-item-test.allthethings()-t-shirt-(red)-img` | img | inventory |
| `inventory-list` | `inventory-list` | div | inventory |
| `item-0-img-link` | `item-0-img-link` | a | inventory |
| `item-1-img-link` | `item-1-img-link` | a | inventory |
| `item-2-img-link` | `item-2-img-link` | a | inventory |
| `item-3-img-link` | `item-3-img-link` | a | inventory |
| `item-4-img-link` | `item-4-img-link` | a | inventory |
| `item-5-img-link` | `item-5-img-link` | a | inventory |
| `product-sort-container` | `product-sort-container` | select | inventory |

## ProductPage: `/inventory-item.html?id=<0-5>`

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `add-to-cart` | `add-to-cart` | button | product |
| `item-sauce-labs-backpack-img` | `item-sauce-labs-backpack-img` | img | product |
| `item-sauce-labs-bike-light-img` | `item-sauce-labs-bike-light-img` | img | product |
| `item-sauce-labs-bolt-t-shirt-img` | `item-sauce-labs-bolt-t-shirt-img` | img | product |
| `item-sauce-labs-fleece-jacket-img` | `item-sauce-labs-fleece-jacket-img` | img | product |
| `item-sauce-labs-onesie-img` | `item-sauce-labs-onesie-img` | img | product |
| `item-test.allthethings()-t-shirt-(red)-img` | `item-test.allthethings()-t-shirt-(red)-img` | img | product |
| `remove` | `remove` | button | product |

## CartPage: `/cart.html`

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `cart-contents-container` | `cart-contents-container` | div | cart |
| `checkout` | `checkout` | button | cart |
| `continue-shopping` | `continue-shopping` | button | cart |

## CheckoutInfoPage: `/checkout-step-one.html`

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `checkout-info-container` | `checkout-info-container` | div | checkout info |
| `continue` | `continue` | input | checkout info |
| `firstName` | `firstName` | input | checkout info |
| `lastName` | `lastName` | input | checkout info |
| `postalCode` | `postalCode` | input | checkout info |

## CheckoutOverviewPage: `/checkout-step-two.html`

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `checkout-summary-container` | `checkout-summary-container` | div | checkout overview |
| `finish` | `finish` | button | checkout overview |
| `payment-info-label` | `payment-info-label` | div | checkout overview |
| `payment-info-value` | `payment-info-value` | div | checkout overview |
| `shipping-info-label` | `shipping-info-label` | div | checkout overview |
| `shipping-info-value` | `shipping-info-value` | div | checkout overview |
| `subtotal-label` | `subtotal-label` | div | checkout overview |
| `tax-label` | `tax-label` | div | checkout overview |
| `total-info-label` | `total-info-label` | div | checkout overview |
| `total-label` | `total-label` | div | checkout overview |

## CheckoutCompletePage: `/checkout-complete.html`

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| `checkout-complete-container` | `checkout-complete-container` | div | checkout complete |
| `complete-header` | `complete-header` | h2 | checkout complete |
| `complete-text` | `complete-text` | div | checkout complete |
| `generate-pdf-order` | `generate-pdf-order` | button | checkout complete |
| `pony-express` | `pony-express` | img | checkout complete |
