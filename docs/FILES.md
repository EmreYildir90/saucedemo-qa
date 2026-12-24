# What each file does, and why

## Ground truth
People edit these. Agents may only read them.

**`PRD.md`** lists what the site must do, one numbered rule per line. Sauce Labs publishes no specification, so the rules record how the live site behaved on 2026-12-24. The IDs let a case, a test and a defect report all point at the same sentence.

**`contract/contract.md`** lists every `data-test` attribute found on the site, page by page. Specs may select nothing else. This keeps tests independent of styling and wording, and stops an agent from inventing a selector that looks plausible.

**`cases/login.json`** holds 12 cases for AUTH-1 to AUTH-8: valid login, missing fields, wrong credentials, the locked-out user, access without a session, logout, and closing an error.

**`cases/inventory.json`** holds 6 cases for INV-1 to INV-3: the product list with prices, the detail page, and the add and remove buttons.

**`cases/sorting.json`** holds 6 cases for SORT-1 to SORT-5: the default order, the four sort options, and the label showing the current one.

**`cases/cart.json`** holds 7 cases for CART-1 to CART-5: the badge, the cart contents, removing products, going back to shopping, and reloading.

**`cases/checkout.json`** holds 11 cases for CHK-1 to CHK-7: required fields, item total, tax, total, finishing an order, and cancelling.

## Tests

**`fixtures.ts`** is the only module a spec may import. It signs in, navigates, opens the side menu and reads the logins from the environment. Keeping this in one place means that a change to the login page needs one fix, and that no spec ever contains a password.

**`tests/smoke/smoke.spec.ts`** has two fast tests that show whether the site is up. It is also the example to copy for house style. Its tests have `SMOKE-` IDs and need no case.

**`tests/login.spec.ts`** automates `cases/login.json`, one test per case.

**`tests/inventory.spec.ts`** automates `cases/inventory.json`, one test per case.

**`tests/sorting.spec.ts`** automates `cases/sorting.json`, one test per case.

**`tests/cart.spec.ts`** automates `cases/cart.json`, one test per case.

**`tests/checkout.spec.ts`** automates `cases/checkout.json`, one test per case. Two small helpers walk through the checkout pages so that each test shows only what it is about.

## Checks
These are plain Node scripts. They use no AI, and only Playwright touches the network.

**`scripts/doctor.mjs`** answers "is this machine ready?". It checks Node, the packages, `.env`, and that the browser reaches the site. It also tries the guard hook, because a hook that is registered but broken protects nothing. It prints a fix for each failure and never prints a value from `.env`.

**`scripts/scan.mjs`** reads the specs without running them. It rejects fixed waits, selectors outside the contract, skipped or focused tests, tests that cite no rule, foreign imports, and passwords written into any file.

**`scripts/trace.mjs`** connects rules, cases and tests. It fails if a link is missing, or if a test no longer uses the selectors, matchers and values its case demands. That comparison is what stops a red test from being quietly weakened. It also writes the coverage table.

**`scripts/drafts.mjs`** (`npm run drafts`) checks the drafts in `pipeline/` before a person reviews them: the rule and test IDs exist, the expected values are exact, and nothing repeats an ID, a title or another case's content. It cannot tell whether a case really tests its rule.

**`scripts/review.mjs`** (`npm run review -- <area>`) is run by a person in a terminal, and refuses to run without one. It shows each draft, moves the approved ones into `cases/`, and records approvals and rejections in `pipeline/decisions.log`.

**`scripts/heal.mjs`** checks a repaired selector. `node scripts/heal.mjs snapshot` remembers the specs, and `npm run heal:check` fails if anything other than a test ID has changed since. `npm run drill -- <area>` takes a snapshot and then breaks one test ID on purpose, to practise the repair.

**`scripts/triage.mjs`** (`npm run triage`) sorts the red tests of the last run by kind, such as wrong value or element not found, and writes `artifacts/triage.md`. Whether the product or the test is wrong is still a judgement.

**`scripts/lib/sources.mjs`** reads the PRD, contract, cases and spec files for the scripts here, so they all agree on the format.

**`scripts/lock.mjs`** (`npm run lock`) fails if an approved case or a test has changed, appeared or disappeared since a person approved it, including its steps and input data. After reviewing a change, run `npm run lock -- save` in a terminal and commit `cases/approved.lock`.

`drafts` and `lock` are part of `npm run check`. `review`, `heal` and `triage` are run on demand. `scripts/test/tools.test.mjs` tests these five scripts, except the interactive approval in `review`, which needs a person.

**`scripts/lib/spec-ast.mjs`** turns a spec into facts (titles, selectors, calls, assertions) with the TypeScript parser. Searching the text instead would be fooled by comments and formatting.

**`scripts/test/checks.test.mjs`** tests the checkers. It plants one violation at a time in a temporary project built from the frozen files in `scripts/test/sample/`, and expects the right check to fail. Without it, a checker that had stopped working would look like a clean project.

## Agents

**`AGENTS.md`** is the rulebook for every agent: twelve iron rules, the commands that prove work is done, and where drafts go.

**`CLAUDE.md`** contains one line that makes Claude Code load `AGENTS.md`, so the rules exist only once.

**`.claude/settings.json`** lists the commands agents may run without asking and the files they may not edit, and registers the guard hook.

**`hooks/guard.mjs`** sees every shell command and file access before it happens. It blocks deletions, pushes, network tools, printing the environment, reading `.env`, and edits to ground truth or checkers. Each decision becomes an ALLOW or BLOCK line in `artifacts/hooks.log`. It is written in Node so that it behaves the same on Windows, macOS and Linux.

**`.claude/agents/test-case-writer.md`** drafts new cases into `pipeline/`. It cannot run commands.

**`.claude/agents/case-evaluator.md`** reviews those drafts critically. It has read-only tools, so it cannot fix what it is judging.

**`.claude/agents/automation-engineer.md`** turns approved cases into specs and proves them with the checks.

**`.claude/agents/failure-investigator.md`** decides whether a red test is a product defect or a test bug. It is read-only, so it cannot alter the evidence.

**`.claude/agents/locator-healer.md`** repairs outdated selectors and nothing else.

**`pipeline/.gitkeep`** keeps the drafts folder in git while it is empty. Drafts wait there until a person moves them into `cases/`.

## Configuration

**`package.json`** defines the commands and development dependencies. **`package-lock.json`** pins their exact versions so that every machine installs the same ones.

**`playwright.config.ts`** loads `.env`, maps `getByTestId` to SauceDemo's `data-test` attribute, turns retries off so that flakiness stays visible, and keeps a trace and screenshot of every failure.

**`eslint.config.js`** holds the lint rules. The Playwright rules overlap with `scan` on purpose: they show the mistake in the editor as it is typed.

**`tsconfig.json`** sets strict type checking for the fixtures, specs and configuration.

**`.env.example`** is the template for `.env` and the only committed file with credentials. They are the public demo logins.

**`.gitignore`** keeps `.env`, installed packages and test output out of git.

**`.github/workflows/checks.yml`** runs `npm run check` on every pull request and on every push to `main`, and uploads the evidence if it fails.

**`README.md`** covers setup and commands. **`docs/FILES.md`** is this file.

## Created on your machine, not committed

**`.env`** is your copy of the example file. **`node_modules/`** holds the installed packages. **`artifacts/`** holds the traceability table, the hook log, and the results and traces of the last run. **`playwright-report/`** is the HTML report.
