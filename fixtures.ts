/**
 * Navigation, sign-in and credentials, so specs contain nothing but steps and assertions. Besides this
 * module a spec may import only the page classes in pages/.
 *
 * Isolation: Playwright gives each test a new browser context, and SauceDemo keeps the session and
 * the cart inside that context. Tests therefore never see each other's cart.
 */
import { test as base, expect, type Page } from '@playwright/test';
import { Header } from './pages/Header';
import { InventoryPage } from './pages/InventoryPage';
import { LoginPage } from './pages/LoginPage';
import { SideMenu } from './pages/SideMenu';

export { expect };
export type { Page };

export interface User {
  username: string;
  password: string;
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env, then run: npm run doctor`);
  return value;
}

/** Logins from .env. They are read when used, so a missing value fails the test that needs it. */
export const users = {
  get standard(): User {
    return { username: env('STANDARD_USER'), password: env('SAUCE_PASSWORD') };
  },
  get lockedOut(): User {
    return { username: env('LOCKED_OUT_USER'), password: env('SAUCE_PASSWORD') };
  },
};

/**
 * Go to a path and wait until the app has rendered. Deep links are answered with a 404 status and
 * a script that starts the app, so page.goto() alone can return before anything is on the page.
 */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(new LoginPage(page).loginContainer.or(new Header(page).headerContainer)).toBeVisible();
}

/** Open the login page, fill in the form and submit it. Makes no claim about the outcome. */
export async function submitLogin(page: Page, user: User): Promise<void> {
  const loginPage = new LoginPage(page);
  await open(page, '/');
  await loginPage.username.fill(user.username);
  await loginPage.password.fill(user.password);
  await loginPage.loginButton.click();
}

/**
 * Open the side menu. The icon carrying the data-test attribute sits under a transparent button,
 * so an ordinary click is refused; force sends the click to that position and the button gets it.
 */
export async function openMenu(page: Page): Promise<void> {
  await new Header(page).openMenu.click({ force: true });
  await expect(new SideMenu(page).logoutSidebarLink).toBeInViewport();
}

interface Fixtures {
  /** A page already signed in as the standard user, on the inventory page, with an empty cart. */
  shopper: Page;
}

export const test = base.extend<Fixtures>({
  shopper: async ({ page }, use) => {
    await submitLogin(page, users.standard);
    await expect(new InventoryPage(page).inventoryList).toBeVisible();
    await use(page);
  },
});
