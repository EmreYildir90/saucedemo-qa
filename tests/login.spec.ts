import { expect, open, openMenu, submitLogin, test, users } from '../fixtures';

test('SD-LOGIN-01 [AUTH-1] the login page shows the form', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByTestId('username')).toBeVisible();
  await expect(page.getByTestId('password')).toBeVisible();
  await expect(page.getByTestId('login-button')).toHaveValue('Login');
});

test('SD-LOGIN-02 [AUTH-2] a valid login opens the products page', async ({ page }) => {
  await submitLogin(page, users.standard);
  await expect(page).toHaveURL('/inventory.html');
  await expect(page.getByTestId('title')).toHaveText('Products');
});

test('SD-LOGIN-03 [AUTH-3] an empty form reports the username first', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username is required');
});

test('SD-LOGIN-04 [AUTH-3] a missing password is reported', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('username').fill(users.standard.username);
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Password is required');
});

test('SD-LOGIN-05 [AUTH-4] a wrong password is refused', async ({ page }) => {
  await submitLogin(page, { ...users.standard, password: 'not-the-password' });
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-06 [AUTH-4] an unknown username gets the same message', async ({ page }) => {
  await submitLogin(page, { ...users.standard, username: 'no_such_user' });
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-07 [AUTH-5] the locked-out user cannot sign in', async ({ page }) => {
  await submitLogin(page, users.lockedOut);
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Sorry, this user has been locked out.');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-08 [AUTH-5] a refused locked-out user has no session', async ({ page }) => {
  await submitLogin(page, users.lockedOut);
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Sorry, this user has been locked out.');
  await open(page, '/inventory.html');
  await expect(page.getByTestId('error')).toHaveText("Epic sadface: You can only access '/inventory.html' when you are logged in.");
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-09 [AUTH-6] the cart is refused without a session', async ({ page }) => {
  await open(page, '/cart.html');
  await expect(page.getByTestId('error')).toHaveText("Epic sadface: You can only access '/cart.html' when you are logged in.");
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-10 [AUTH-6] the checkout overview is refused without a session', async ({ page }) => {
  await open(page, '/checkout-step-two.html');
  await expect(page.getByTestId('error')).toHaveText("Epic sadface: You can only access '/checkout-step-two.html' when you are logged in.");
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-11 [AUTH-7] logging out ends the session', async ({ shopper: page }) => {
  await openMenu(page);
  await page.getByTestId('logout-sidebar-link').click();
  await expect(page).toHaveURL('/');
  await expect(page.getByTestId('login-button')).toBeVisible();
  await open(page, '/inventory.html');
  await expect(page.getByTestId('error')).toHaveText("Epic sadface: You can only access '/inventory.html' when you are logged in.");
});

test('SD-LOGIN-12 [AUTH-8] a login error can be closed', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username is required');
  await page.getByTestId('error-button').click();
  await expect(page.getByTestId('error')).toHaveCount(0);
});
