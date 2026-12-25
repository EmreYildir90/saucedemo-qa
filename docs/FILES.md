# What each file does, and why

## Ground truth
People edit these. Agents may only read them.

**`PRD.md`** lists what the site must do, one numbered rule per line. Sauce Labs publishes no specification, so the rules record how the live site behaved on 2026-12-24. The IDs let a case, a test and a defect report all point at the same sentence.

**`contract/contract.md`** lists every element found on the site, with the name that cases use and its `data-test` ID on the site. Tests may use nothing else. This keeps them independent of styling and wording, and stops an agent from inventing a selector that looks plausible. It is also the only place that knows an ID: when the site renames an element, one cell changes, and no case or test does.

**`cases/<area>.json`** holds the approved cases of one area. Each cites one rule and lists exact steps and expected values. `npm run review` moves approved drafts here.

## Tests

**`pages/<Page>.ts`** is the page object model: one class per section of the contract, with one property per element. `npm run generate` writes these files, so nobody edits them. Parts that appear on several pages, such as the header, the error message and the product list, have a class of their own, so no element is listed twice.

**`fixtures.ts`** signs in, navigates, opens the side menu and reads the logins from the environment. A spec may import only this file and the page classes. Keeping sign-in in one place means that no spec ever contains a password.

**`tests/<area>.spec.ts`** is generated from `cases/<area>.json`, one test per case. Nobody edits it by hand; `npm run generate:check` fails if somebody does.

**`tests/smoke/`** is the one place for hand-written tests: a few fast ones that show whether the site is up. They have `SMOKE-` IDs and need no case.

## Checks
These are plain Node scripts. They use no AI, and only Playwright touches the network.

**`scripts/doctor.mjs`** answers "is this machine ready?". It checks Node, the packages, `.env`, and that the browser reaches the site. It also tries the guard hook, because a hook that is registered but broken protects nothing. It prints a fix for each failure and never prints a value from `.env`.

**`scripts/scan.mjs`** reads the specs without running them. It rejects fixed waits, any selector that does not come from a page class, skipped or focused tests, tests that cite no rule, foreign imports, and passwords written into any file.

**`scripts/trace.mjs`** connects rules, cases and tests. It fails if a link is missing, or if a test no longer uses the selectors, matchers and values its case demands. That comparison is what stops a red test from being quietly weakened. It also writes the coverage table.

**`scripts/generate.mjs`** (`npm run generate`) writes the page classes from the contract and the tests from the approved cases. The same input always gives the same code, so an agent has no test code to weaken. `npm run generate:check` compares the files with what the contract and cases would give.

**`scripts/story.mjs`** (`npm run story -- <area>`) runs generate, scan, the tests of one area and prove, and stops at the first failure.

**`scripts/prove.mjs`** (`npm run prove -- <area>`) shows that each test can fail. It runs every test again without each step and with each expected value wrong, and expects red every time. **`scripts/prove.config.ts`** is its Playwright configuration.

**`scripts/lib/steps.mjs`** defines the few steps a case may use and the code each one becomes. **`scripts/lib/pages.mjs`** does the same for a page class.

**`scripts/drafts.mjs`** (`npm run drafts`) checks the drafts in `pipeline/` before a person reviews them: the rule and test IDs exist, the expected values are exact, and nothing repeats an ID, a title or another case's content. It cannot tell whether a case really tests its rule.

**`scripts/review.mjs`** (`npm run review -- <area>`) is run by a person in a terminal, and refuses to run without one. It shows each draft, moves the approved ones into `cases/`, and records approvals and rejections in `pipeline/decisions.log`.

**`scripts/heal.mjs`** checks a repaired locator. `node scripts/heal.mjs snapshot` remembers the contract, cases and tests, and `npm run heal:check` fails if anything other than an ID on the site has changed since. `npm run drill -- <area>` takes a snapshot and then breaks one ID in the contract on purpose, to practise the repair.

**`scripts/triage.mjs`** (`npm run triage`) sorts the red tests of the last run by kind, such as wrong value or element not found, and writes `artifacts/triage.md`. Whether the product or the test is wrong is still a judgement.

**`scripts/lib/sources.mjs`** reads the PRD, contract, cases and spec files for the scripts here, so they all agree on the format.

**`scripts/lock.mjs`** (`npm run lock`) fails if an approved case, a test or a page class has changed, appeared or disappeared since a person approved it, including its steps and input data. After reviewing a change, run `npm run lock -- save` in a terminal and commit `cases/approved.lock`.

`drafts` and `lock` are part of `npm run check`. `review`, `heal` and `triage` are run on demand. `scripts/test/tools.test.mjs` tests these five scripts, except the interactive approval in `review`, which needs a person.

**`scripts/lib/spec-ast.mjs`** turns a spec into facts (titles, selectors, calls, assertions) with the TypeScript parser. Searching the text instead would be fooled by comments and formatting.

**`scripts/test/checks.test.mjs`** tests the checkers. It plants one violation at a time in a temporary project built from the frozen files in `scripts/test/sample/`, and expects the right check to fail. Without it, a checker that had stopped working would look like a clean project.

**`scripts/test/generate.test.mjs`** and **`scripts/test/guard.test.mjs`** do the same for the generator, the guard and the referee.

## Agents

**`AGENTS.md`** is the rulebook for every agent: twelve iron rules, the commands that prove work is done, and where drafts go.

**`CLAUDE.md`** contains one line that makes Claude Code load `AGENTS.md`, so the rules exist only once.

**`.claude/settings.json`** lists the commands agents may run without asking and the files they may not edit, and registers the guard hook.

**`hooks/guard.mjs`** sees every tool call before it happens and allows only what is on its list: the npm checks, read-only git, reading the project except `.env`, writing drafts and documentation, and limited Jira use. A Test Case that matches an approved case, and a link between two SDQA issues, need no confirmation; a Bug or a comment does. Each decision becomes an ALLOW, ASK or BLOCK line in `artifacts/hooks.log`. If the guard itself fails, the call is blocked. Setting `QA_MAINTAINER=1` before starting Claude switches to maintenance mode, which blocks only known-bad commands. It is written in Node so that it behaves the same on Windows, macOS and Linux.

Each agent file names its `model` and its `maxTurns`. The strongest model does the work where a mistake could slip through: reviewing cases and judging failures. Cheaper models do the work that a script or a person checks. `maxTurns` stops an agent that is stuck.

**`.claude/agents/test-case-writer.md`** drafts new cases into `pipeline/`. It cannot run commands.

**`.claude/agents/case-evaluator.md`** reviews those drafts critically. It has read-only tools, so it cannot fix what it is judging.

**`.claude/agents/automation-engineer.md`** turns the plain steps of a draft into exact ones. It writes no test code.

**`.claude/agents/failure-investigator.md`** decides whether a red test is a product defect or a test bug. It is read-only, so it cannot alter the evidence.

**`.claude/agents/locator-healer.md`** proposes the right ID when the site has renamed an element. It is read-only.

**`.claude/agents/jira-publisher.md`** creates a Jira Test Case for each approved case of a story and links it to the story. It looks for an existing one first, so nothing is published twice, and it cannot edit files or run commands.

**`.claude/agents/jira-defect-reporter.md`** files a Jira Bug for a red test that failure-investigator judged to be a product defect. It checks the saved evidence first and copies the values from it. A person confirms every bug.

**`pipeline/.gitkeep`** keeps the drafts folder in git while it is empty. Drafts wait there until a person moves them into `cases/`.

## Configuration

**`package.json`** defines the commands and development dependencies. **`package-lock.json`** pins their exact versions so that every machine installs the same ones.

**`playwright.config.ts`** loads `.env`, maps `getByTestId` to SauceDemo's `data-test` attribute, turns retries off so that flakiness stays visible, and keeps a trace and screenshot of every failure.

**`eslint.config.js`** holds the lint rules. The Playwright rules overlap with `scan` on purpose: they show the mistake in the editor as it is typed.

**`tsconfig.json`** sets strict type checking for the fixtures, page classes, specs and configuration.

**`.env.example`** is the template for `.env` and the only committed file with credentials. They are the public demo logins.

**`.gitignore`** keeps `.env`, installed packages and test output out of git.

**`.github/workflows/checks.yml`** runs `npm run check` on every pull request and on every push to `main`, and uploads the evidence if it fails.

**`.github/workflows/referee.yml`** runs `scripts/referee.mjs` from `main` on every pull request, so the pull request cannot change its own judge. **`scripts/referee.mjs`** fails when anything other than drafts and documentation changed, until a person adds the label `referee-approved`.

**`README.md`** covers setup and commands. **`docs/Test-Plan.md`** says what is tested and what is not, when a story is finished, who does what, and the risks. **`docs/FILES.md`** is this file.

**`docs/closure/<area>.md`** is the test closure report of an area. **`scripts/closure.mjs`** (`npm run closure -- <area>`, or `-- project`) writes its results and exit criteria from the last test run, the last prove run and the approval lock. **`.claude/agents/closure-reporter.md`** adds the Jira part and the conclusion, and a person writes the decision. `npm run closure:check -- <area>` fails if the facts were changed, or if the conclusion says Yes while a criterion is not met. **`scripts/test/closure.test.mjs`** tests all this.

## Created on your machine, not committed

**`.env`** is your copy of the example file. **`node_modules/`** holds the installed packages. **`artifacts/`** holds the traceability table, the hook log, and the results and traces of the last run. **`playwright-report/`** is the HTML report.
