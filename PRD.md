# SauceDemo product requirements

SauceDemo ("Swag Labs", https://www.saucedemo.com) is a demo web shop: sign in, browse six products, sort them, fill a cart and check out.

**Where these rules come from.** Sauce Labs publishes no specification for this site. Each rule was written from the behaviour of the live site for `standard_user` on 2026-12-24. They form a regression baseline: a red test means the site no longer does what it did then.

Every test case and every test cites the rule it checks by ID.

## Authentication
- **AUTH-1** The login page at `/` shows a username field, a password field and a button labelled `Login`.
- **AUTH-2** Signing in with a valid username and password opens `/inventory.html`, titled `Products`.
- **AUTH-3** A missing field is reported, username first: `Epic sadface: Username is required`, then `Epic sadface: Password is required`.
- **AUTH-4** A wrong password and an unknown username give the same message, `Epic sadface: Username and password do not match any user in this service`, and the visitor stays on `/`.
- **AUTH-5** `locked_out_user` cannot sign in even with the right password. The message is `Epic sadface: Sorry, this user has been locked out.` and no session is created.
- **AUTH-6** Opening a shop page without a session returns the visitor to `/` with `Epic sadface: You can only access '<path>' when you are logged in.`
- **AUTH-7** Logging out from the side menu returns to `/` and ends the session, so shop pages are refused again.
- **AUTH-8** The close button on a login error removes the message.

## Inventory
- **INV-1** The inventory page lists exactly these six products at these prices: Sauce Labs Backpack $29.99, Sauce Labs Bike Light $9.99, Sauce Labs Bolt T-Shirt $15.99, Sauce Labs Fleece Jacket $49.99, Sauce Labs Onesie $7.99, Test.allTheThings() T-Shirt (Red) $15.99.
- **INV-2** Clicking a product name opens its detail page with the same name and price. `Back to products` returns to the inventory page.
- **INV-3** `Add to cart` puts the product in the cart and the button becomes `Remove`. `Remove` takes it out and the button becomes `Add to cart` again. This works on the inventory page and on the detail page.

## Sorting
- **SORT-1** Products are sorted by `Name (A to Z)` by default, and that order can be selected again.
- **SORT-2** `Name (Z to A)` lists the names in reverse alphabetical order.
- **SORT-3** `Price (low to high)` lists the prices in ascending order.
- **SORT-4** `Price (high to low)` lists the prices in descending order.
- **SORT-5** The sort control always shows the name of the order in use.

## Cart
- **CART-1** The cart badge shows how many products are in the cart. With an empty cart there is no badge.
- **CART-2** The cart page lists every added product with quantity `1`, its name and its price.
- **CART-3** Removing a product on the cart page removes its row and updates the badge at once.
- **CART-4** `Continue Shopping` returns to the inventory page and keeps the cart.
- **CART-5** The cart survives a page reload.

## Checkout
- **CHK-1** `Checkout` on the cart page opens `/checkout-step-one.html`, titled `Checkout: Your Information`.
- **CHK-2** First name, last name and postal code are required and are checked in that order: `Error: First Name is required`, `Error: Last Name is required`, `Error: Postal Code is required`.
- **CHK-3** The overview page lists every product in the cart, and `Item total` is the sum of their prices.
- **CHK-4** `Tax` is 8% of the item total, rounded to the nearest cent.
- **CHK-5** `Total` is the item total plus the tax.
- **CHK-6** `Finish` opens `/checkout-complete.html` with `Thank you for your order!` and empties the cart.
- **CHK-7** `Cancel` on the information page returns to the cart. `Cancel` on the overview page returns to the inventory page. Both keep the cart.

## Open questions
- Checkout can be started with an empty cart. Is that intended? No rule covers it.
- With these six prices, 8% tax always has to be rounded up. No test can tell "round to nearest" from "always round up".
- The order of the two $15.99 products under price sorting is not specified, so the cases compare prices, not names.

## Out of scope
`problem_user`, `performance_glitch_user`, `error_user` and `visual_user` (they misbehave on purpose), the Dynamic Catalog page, `Generate PDF order`, `Reset App State`, and the footer links.
