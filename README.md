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
| `npm run drafts` | Checks the drafts in `pipeline/`: known rules and elements, exact values, no duplicates |
| `npm run review -- login` | Shows a person each draft of an area to approve or reject. Agents cannot run it |
| `npm run story -- login` | For one area: generate, scan, test and prove, stopping at the first failure |
| `npm run prove -- login` | Breaks every test of an area on purpose and expects it to fail |
| `npm run lock` | Fails if an approved case, a test or a page class changed since a person approved it |
| `npm run lock -- save` | Records the current ones as approved. Agents cannot run it |
| `npm run closure -- login` | Writes the results and exit criteria of an area into `docs/closure/login.md` |
| `npm run closure:check -- login` | Fails if the facts in that report were changed by hand |
| `npm run scan` | Finds fixed waits, selectors outside the page classes, hidden tests, missing rule IDs and passwords in files |
| `npm run trace` | Matches rules, cases and tests, and writes `artifacts/traceability.md` |
| `npm run test:checks` | Plants violations in a temporary copy and proves the checkers catch them |
| `npm test` | Runs all browser tests against the live site |
| `npm test -- tests/login.spec.ts` | Runs one area |
| `npm run report` | Opens the HTML report of the last run |
| `npm run triage` | Sorts the red tests of the last run by kind of failure |

`npm run check` stays red until every rule in `PRD.md` has a case, and so does the `checks` workflow on GitHub. A copy without cases is therefore red on purpose.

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

## From a story to a finished report

| Step | Who | What |
|---|---|---|
| 1 | Person | Writes a Jira story that lists its rules. A new rule goes into `PRD.md` first |
| 2 | test-case-writer | Drafts cases in plain words in `pipeline/<area>.json` |
| 3 | automation-engineer | Makes the steps exact |
| 4 | case-evaluator | Reviews the drafts |
| 5 | Person | Approves or rejects each one: `npm run review -- <area>` |
| 6 | Scripts | Write the tests, run them and prove that they can fail: `npm run story -- <area>` |
| 7 | Person | Reads the tests, then runs `npm run lock -- save` |
| 8 | jira-publisher | Creates a Test Case in Jira for each approved case and links it to the story |
| 9 | closure-reporter | Completes the closure report in `docs/closure/<area>.md` |
| 10 | Person | Writes the decision in the report, moves the story and commits |

To start steps 2 to 4, ask Claude: "Read Jira story SDQA-<number>. Draft the <area> cases with test-case-writer, then automation-engineer, then case-evaluator."

What is tested, and when a story counts as finished, is in [docs/Test-Plan.md](docs/Test-Plan.md).

If you need an element the contract does not have, find its `data-test` attribute on the live site and add a row to `contract/contract.md`.

## When a test is red
Run `npm run report` and open the trace. If the test followed its case and the site showed something else, the site changed or has a defect: keep the test red and report it. If the test itself is wrong, change its case; the test is generated from it.

With agents, ask failure-investigator to judge the red test. If it is a product defect, jira-defect-reporter prepares the bug and a person confirms it.

## Working with agents

| Agent | Job | Model |
|---|---|---|
| test-case-writer | Drafts the cases | Sonnet |
| automation-engineer | Makes the steps exact; writes no test code | Sonnet |
| case-evaluator | Reviews the drafts; read-only | Opus |
| failure-investigator | Judges whether the product or the test is wrong; read-only | Opus |
| locator-healer | Proposes a new locator for a changed element; read-only | Sonnet |
| jira-publisher | Copies approved cases to Jira | Haiku |
| jira-defect-reporter | Files a bug for a product defect | Sonnet |
| closure-reporter | Adds the Jira part and the conclusion to the closure report | Sonnet |

The strongest model does the work where a mistake could slip through. Each agent also has a turn limit, so a stuck agent stops.

`AGENTS.md` holds the rules, and Claude Code loads it through `CLAUDE.md`. `.claude/settings.json` limits what agents may do. `hooks/guard.mjs` sees every tool call before it runs, allows only what is on its list, and records the decision in `artifacts/hooks.log`. It is not a sandbox: a container without your logins would be.

To change the framework itself with Claude's help, start Claude in maintenance mode, which blocks only known-bad commands: `$env:QA_MAINTAINER = "1"; claude`. Close that terminal afterwards.

### Jira
The agents work in the Jira project `SDQA`, which needs the issue types Story, Bug and Test Case. Connect it once per project folder, then sign in with `/mcp` inside Claude:

```bash
claude mcp add --transport http atlassian https://mcp.atlassian.com/v2/mcp
```

The guard lets agents create only Test Cases, Bugs, comments and links in that project. A Test Case that matches an approved case needs no confirmation, and neither does a link. A person confirms every bug and comment. Agents cannot edit, move or delete an issue.

### GitHub
The `referee` check stays red when a pull request changes anything other than drafts and documentation, until a person reads the change and adds the label `referee-approved`. After a later push, remove the label and add it again.

Every file is explained in [docs/FILES.md](docs/FILES.md).
