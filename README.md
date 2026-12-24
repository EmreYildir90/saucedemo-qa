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
| `npm run check` | Every check of the project, in order; stops at the first failure |
| `npm run doctor` | Checks Node, packages, `.env`, the guard hook, and that the browser reaches the site |
| `npm run gate` | ESLint and the TypeScript type check |
| `npm run generate` | Writes the page classes from the contract and the tests from the approved cases |
| `npm run story -- login` | For one area: generate, scan, test and prove, stopping at the first failure |
| `npm run prove -- login` | Breaks every test of an area on purpose and expects it to fail |
| `npm run closure -- login` | Writes the results and exit criteria of an area into `docs/closure/login.md` |
| `npm run scan` | Finds fixed waits, selectors outside the page classes, hidden tests, missing rule IDs and passwords in files |
| `npm run trace` | Matches rules, cases and tests, and writes `artifacts/traceability.md` |
| `npm run test:checks` | Plants violations in a temporary copy and proves the checkers catch them |
| `npm test` | Runs all browser tests against the live site |
| `npm test -- tests/login.spec.ts` | Runs one area |
| `npm run report` | Opens the HTML report of the last run |

## How it fits together

```text
PRD.md                 what the site must do, by rule ID
  └─ cases/*.json      approved test cases, each citing one rule
       └─ tests/*.ts   one generated test per case, using only
            ├─ pages/*.ts      page classes, generated from contract/contract.md
            └─ fixtures.ts     sign-in, navigation, credentials
```

`npm run trace` compares each assertion with its case. Changing an expected value in a test, or loosening its matcher, therefore fails the check even when the test itself is green.

## When the site renames an element
Every element has one row in `contract/contract.md`. Change its **ID on the site** there, run `npm run generate`, and every test follows. No case and no test is edited.

## Add a test
1. Add the rule to `PRD.md` if it is new.
2. Let the agents draft the case in `pipeline/<area>.json`, then approve it with `npm run review -- <area>`.
3. Run `npm run story -- <area>`. It writes the test, runs it and proves that it can fail.
4. Read the test, then run `npm run lock -- save`.

If you need an element the contract does not have, find its `data-test` attribute on the live site and add a row to `contract/contract.md`.

## When a test is red
Run `npm run report` and open the trace. If the test followed its case and the site showed something else, the site changed or has a defect: keep the test red and report it. If the test itself is wrong, change its case; the test is generated from it.

## Working with agents
`AGENTS.md` holds the rules, and Claude Code loads it through `CLAUDE.md`. `.claude/settings.json` limits what agents may do. `hooks/guard.mjs` sees every tool call before it runs, allows only what is on its list, and records the decision in `artifacts/hooks.log`. It is not a sandbox: a container without your logins would be.

To change the framework itself with Claude's help, start Claude in maintenance mode, which blocks only known-bad commands: `$env:QA_MAINTAINER = "1"; claude`. Close that terminal afterwards.

On GitHub, the `referee` check stays red when a pull request changes anything other than drafts and documentation, until a person reads the change and adds the label `referee-approved`. After a later push, remove the label and add it again.

Every file is explained in [docs/FILES.md](docs/FILES.md).
