// Generated from cases/login.json by: npm run generate. Do not edit; change the case instead.
import { expect, open, test, users } from '../fixtures';

test('SD-LOGIN-01 [AUTH-1] the login page shows both fields and a button labelled Login', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByTestId('username')).toBeVisible();
  await expect(page.getByTestId('password')).toBeVisible();
  await expect(page.getByTestId('login-button')).toBeVisible();
  await expect(page.getByTestId('login-button')).toHaveValue('Login');
});

test('SD-LOGIN-02 [AUTH-2] a valid username and password open the products page', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('username').fill(users.standard.username);
  await page.getByTestId('password').fill(users.standard.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/inventory.html');
  await expect(page.getByTestId('title')).toHaveText('Products');
});

test('SD-LOGIN-03 [AUTH-3] an empty form reports the username first', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username is required');
});

test('SD-LOGIN-04 [AUTH-3] a password without a username reports the missing username', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('password').fill('not-a-real-password');
  await expect(page.getByTestId('password')).toHaveValue('not-a-real-password');
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username is required');
});

test('SD-LOGIN-05 [AUTH-3] a username without a password reports the missing password', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('username').fill(users.standard.username);
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Password is required');
});

test('SD-LOGIN-06 [AUTH-4] a wrong password is refused and the visitor stays on the login page', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('username').fill(users.standard.username);
  await page.getByTestId('password').fill('not-a-real-password');
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-07 [AUTH-4] an unknown username gets the same refusal as a wrong password', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('username').fill('no_such_user');
  await page.getByTestId('password').fill(users.standard.password);
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL('/');
});

test('SD-LOGIN-08 [AUTH-8] the close button removes a login error', async ({ page }) => {
  await open(page, '/');
  await page.getByTestId('login-button').click();
  await expect(page.getByTestId('error')).toHaveText('Epic sadface: Username is required');
  await page.getByTestId('error-button').click();
  await expect(page.getByTestId('error')).toHaveCount(0);
  await expect(page.getByTestId('login-button')).toBeVisible();
});
