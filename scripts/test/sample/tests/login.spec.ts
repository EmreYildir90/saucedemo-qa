import { expect, open, openMenu, submitLogin, test, users } from '../fixtures';
import { ErrorMessage } from '../pages/ErrorMessage';
import { Header } from '../pages/Header';
import { LoginPage } from '../pages/LoginPage';
import { SideMenu } from '../pages/SideMenu';

test('SD-LOGIN-01 [AUTH-1] the login page shows the form', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await open(page, '/');
  await expect(loginPage.username).toBeVisible();
  await expect(loginPage.password).toBeVisible();
  await expect(loginPage.loginButton).toHaveValue('Login');
});

test('SD-LOGIN-02 [AUTH-2] a valid login opens the products page', async ({ page }) => {
  const header = new Header(page);

  await submitLogin(page, users.standard);
  await expect(page).toHaveURL('/inventory.html');
  await expect(header.title).toHaveText('Products');
});

test('SD-LOGIN-03 [AUTH-3] an empty form reports the username first', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Username is required');
});

test('SD-LOGIN-04 [AUTH-3] a missing password is reported', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.username.fill(users.standard.username);
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Password is required');
});

test('SD-LOGIN-05 [AUTH-4] a wrong password is refused', async ({ page }) => {
  const errorMessage = new ErrorMessage(page);

  await submitLogin(page, { ...users.standard, password: 'not-the-password' });
  await expect(errorMessage.error).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-06 [AUTH-4] an unknown username gets the same message', async ({ page }) => {
  const errorMessage = new ErrorMessage(page);

  await submitLogin(page, { ...users.standard, username: 'no_such_user' });
  await expect(errorMessage.error).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-07 [AUTH-5] the locked-out user cannot sign in', async ({ page }) => {
  const errorMessage = new ErrorMessage(page);

  await submitLogin(page, users.lockedOut);
  await expect(errorMessage.error).toHaveText('Epic sadface: Sorry, this user has been locked out.');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-08 [AUTH-5] a refused locked-out user has no session', async ({ page }) => {
  const errorMessage = new ErrorMessage(page);

  await submitLogin(page, users.lockedOut);
  await expect(errorMessage.error).toHaveText('Epic sadface: Sorry, this user has been locked out.');
  await open(page, '/inventory.html');
  await expect(errorMessage.error).toHaveText("Epic sadface: You can only access '/inventory.html' when you are logged in.");
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-09 [AUTH-6] the cart is refused without a session', async ({ page }) => {
  const errorMessage = new ErrorMessage(page);

  await open(page, '/cart.html');
  await expect(errorMessage.error).toHaveText("Epic sadface: You can only access '/cart.html' when you are logged in.");
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-10 [AUTH-6] the checkout overview is refused without a session', async ({ page }) => {
  const errorMessage = new ErrorMessage(page);

  await open(page, '/checkout-step-two.html');
  await expect(errorMessage.error).toHaveText("Epic sadface: You can only access '/checkout-step-two.html' when you are logged in.");
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-11 [AUTH-7] logging out ends the session', async ({ shopper: page }) => {
  const sideMenu = new SideMenu(page);
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await openMenu(page);
  await sideMenu.logoutSidebarLink.click();
  await expect(page).toHaveURL('/');
  await expect(loginPage.loginButton).toBeVisible();
  await open(page, '/inventory.html');
  await expect(errorMessage.error).toHaveText("Epic sadface: You can only access '/inventory.html' when you are logged in.");
});

test('SD-LOGIN-12 [AUTH-8] a login error can be closed', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Username is required');
  await errorMessage.errorButton.click();
  await expect(errorMessage.error).toHaveCount(0);
});
