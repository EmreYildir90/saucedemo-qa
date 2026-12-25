// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly loginButton: Locator;
  readonly loginContainer: Locator;
  readonly loginCredentials: Locator;
  readonly loginCredentialsContainer: Locator;
  readonly loginPassword: Locator;
  readonly password: Locator;
  readonly username: Locator;

  constructor(page: Page) {
    this.loginButton = page.getByTestId('login-button');
    this.loginContainer = page.getByTestId('login-container');
    this.loginCredentials = page.getByTestId('login-credentials');
    this.loginCredentialsContainer = page.getByTestId('login-credentials-container');
    this.loginPassword = page.getByTestId('login-password');
    this.password = page.getByTestId('password');
    this.username = page.getByTestId('username');
  }
}
