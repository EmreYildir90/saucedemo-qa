// Writes the page classes in pages/, one per section of contract/contract.md. They are the only code that
// knows an ID on the site, so a renamed element is one change in the contract.
import { quote } from './steps.mjs';

/** The file of each page class, as a map of path to code. The same contract always gives the same text. */
export function pageFiles(contract) {
  const pages = new Map();
  for (const locator of contract.values()) pages.set(locator.page, [...(pages.get(locator.page) ?? []), locator]);
  return new Map([...pages].map(([page, locators]) => [`pages/${page}.ts`, pageCode(page, locators)]));
}

function pageCode(page, locators) {
  return `// Generated from contract/contract.md by: npm run generate. Do not edit; change the contract instead.
import type { Locator, Page } from '@playwright/test';

export class ${page} {
${locators.map((l) => `  readonly ${l.property}: Locator;`).join('\n')}

  constructor(page: Page) {
${locators.map((l) => `    this.${l.property} = page.getByTestId(${quote(l.id)});`).join('\n')}
  }
}
`;
}
