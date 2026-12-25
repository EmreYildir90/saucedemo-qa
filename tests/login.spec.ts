// Generated from cases/login.json by: npm run generate. Do not edit; change the case instead.
import { expect, open, test, users } from '../fixtures';
import { ErrorMessage } from '../pages/ErrorMessage';
import { Header } from '../pages/Header';
import { LoginPage } from '../pages/LoginPage';

test('SD-LOGIN-01 [AUTH-1] the login page shows the username field, the password field and the Login button', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await open(page, '/');
  await expect(loginPage.username).toBeVisible();
  await expect(loginPage.password).toBeVisible();
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.loginButton).toHaveValue('Login');
});

test('SD-LOGIN-02 [AUTH-2] a valid username and password open the products page', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const header = new Header(page);

  await open(page, '/');
  await loginPage.username.fill(users.standard.username);
  await loginPage.password.fill(users.standard.password);
  await loginPage.loginButton.click();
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

test('SD-LOGIN-04 [AUTH-3] a missing username is reported when only the password is filled in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.password.fill('any-password');
  await expect(loginPage.password).toHaveValue('any-password');
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Username is required');
});

test('SD-LOGIN-05 [AUTH-3] a missing password is reported when only the username is filled in', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.username.fill(users.standard.username);
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Password is required');
});

test('SD-LOGIN-06 [AUTH-4] a wrong password is refused and the visitor stays on the login page', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.username.fill(users.standard.username);
  await loginPage.password.fill('not-the-real-password');
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-07 [AUTH-4] an unknown username is refused with the same message as a wrong password', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.username.fill('no_such_user');
  await loginPage.password.fill(users.standard.password);
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-08 [AUTH-8] the close button removes a login error', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const errorMessage = new ErrorMessage(page);

  await open(page, '/');
  await loginPage.loginButton.click();
  await expect(errorMessage.error).toHaveText('Epic sadface: Username is required');
  await errorMessage.errorButton.click();
  await expect(errorMessage.error).toHaveCount(0);
  await expect(loginPage.loginButton).toBeVisible();
});
