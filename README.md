# SauceDemo QA

Automated tests for [saucedemo.com](https://www.saucedemo.com), built so that AI agents can help write them without being able to cheat. Playwright runs the tests. Plain Node scripts, with no AI in them, check that every requirement is covered, that every test still matches its approved case, and that nobody took a shortcut.

## Set up
You need Node.js 22.13 or newer.

```bash
npm install
npx playwright install chromium
cp .env.example .env
npm run doctor
```

In PowerShell, use `Copy-Item .env.example .env` for the third step. The example file contains only the public demo logins that SauceDemo prints on its own login page. `.env` is ignored by git.

## Commands
Every check exits with a non-zero code when it fails.

| Command | What it does |
|---|---|
| `npm run check` | Everything below, in order; stops at the first failure |
| `npm run doctor` | Checks Node, packages, `.env`, the guard hook, and that the browser reaches the site |
| `npm run gate` | ESLint and the TypeScript type check |
| `npm run scan` | Finds fixed waits, selectors outside the contract, hidden tests, missing rule IDs and passwords in files |
| `npm run trace` | Matches rules, cases and tests, and writes `artifacts/traceability.md` |
| `npm run test:checks` | Plants violations in a temporary copy and proves the checkers catch them |
| `npm test` | Runs all browser tests against the live site |
| `npm run test:smoke` | Runs the two quickest browser tests |
| `npm test -- tests/cart.spec.ts` | Runs one area |
| `npm run report` | Opens the HTML report of the last run |

## How it fits together

```text
PRD.md                 what the site must do, by rule ID
  └─ cases/*.json      approved test cases, each citing one rule
       └─ tests/*.ts   one test per case, using only
            ├─ contract/contract.md   the selectors that exist
            └─ fixtures.ts            sign-in, navigation, credentials
```

`npm run trace` compares each assertion with its case. Changing an expected value in a test, or loosening its matcher, therefore fails the check even when the test itself is green.

## Add a test
1. Add the rule to `PRD.md` if it is new.
2. Add the case to `cases/<area>.json`. If an agent drafted it in `pipeline/`, review it first.
3. Write the test in `tests/<area>.spec.ts`, titled `SD-CART-08 [CART-2] what it proves`.
4. Run `npm run check`.

If you need a selector the contract does not have, find its `data-test` attribute on the live site and add it to `contract/contract.md`.

## When a test is red
Run `npm run report` and open the trace. If the test followed its case and the site showed something else, the site changed or has a defect: keep the test red and report it. Change a test only when the test itself is wrong.

## Working with agents
`AGENTS.md` holds the rules, and Claude Code loads it through `CLAUDE.md`. `.claude/settings.json` limits what agents may do. `hooks/guard.mjs` sees every tool call before it runs, allows only what is on its list, and records the decision in `artifacts/hooks.log`. It is not a sandbox: a container without your logins would be.

To change the framework itself with Claude's help, start Claude in maintenance mode, which blocks only known-bad commands: `$env:QA_MAINTAINER = "1"; claude`. Close that terminal afterwards.

On GitHub, the `referee` check stays red when a pull request changes anything other than drafts and documentation, until a person reads the change and adds the label `referee-approved`. After a later push, remove the label and add it again.

Every file is explained in [docs/FILES.md](docs/FILES.md).
