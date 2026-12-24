# SauceDemo QA: workflow

AI agents write the tests. Plain scripts and a person decide whether the work counts.

## Steps

```text
PRD.md (28 rules)                        a person owns this
   │  test-case-writer agent
   ▼
pipeline/<area>.json (drafts)
   │  case-evaluator agent reviews, then a person approves
   ▼
cases/<area>.json (42 cases)             agents can't edit this
   │  automation-engineer agent
   ▼
tests/<area>.spec.ts                     one test per case
   │  gate → scan → trace → npm test
   ▼
green: done
red:   failure-investigator agent
          ├─ PRODUCT → stays red, report the defect
          ├─ TEST    → fix the test (locator-healer, for selectors only)
          └─ UNCLEAR → gather more evidence
```

Each agent is started by hand. Nothing chains them automatically.

| Step | Who | Input | Output |
|---|---|---|---|
| Draft | [test-case-writer](.claude/agents/test-case-writer.md) | PRD, contract, existing cases | `pipeline/<area>.json` |
| Review | [case-evaluator](.claude/agents/case-evaluator.md) | Drafts | ACCEPT or REJECT per case |
| Approve | A person | Reviewed drafts | `cases/<area>.json` |
| Automate | [automation-engineer](.claude/agents/automation-engineer.md) | Approved cases | `tests/<area>.spec.ts` |
| Judge failures | [failure-investigator](.claude/agents/failure-investigator.md) | Results and traces | PRODUCT, TEST or UNCLEAR |
| Repair selectors | [locator-healer](.claude/agents/locator-healer.md) | TEST failures caused by a selector | Corrected selector |

## Safeguards

| Layer | What it does |
|---|---|
| [AGENTS.md](AGENTS.md) | 12 rules the agents are told to follow |
| [.claude/settings.json](.claude/settings.json) | Blocks edits to the PRD, cases, contract, checkers and config |
| [hooks/guard.mjs](hooks/guard.mjs) | Checks shell commands and file access, and logs each decision |
| [scripts/scan.mjs](scripts/scan.mjs) | Rejects fixed waits, unlisted selectors, skipped tests and passwords in files |
| [scripts/trace.mjs](scripts/trace.mjs) | Checks that each rule has a case and each test asserts what its case expects |
| [scripts/test/checks.test.mjs](scripts/test/checks.test.mjs) | Plants violations to prove the checks catch them |

## Commands

`npm run check` runs everything in order and stops at the first failure. See [README.md](README.md) for setup and the individual commands.

## Status on 2026-12-24

| Check | Result |
|---|---|
| `npm run gate` | Passed |
| `npm run scan` | Passed |
| `npm run trace` | Passed: 28 rules, 42 cases, 42 tests |
| `npm run test:checks` | 52 of 52 passed |
| `npm test` | 44 of 44 passed (42 case tests and 2 smoke tests) |
| `npm run doctor` | Not run |

## Known gaps

Found by reading the code. No violations were planted to confirm them.

1. **Steps and input data are not checked.** `trace` compares matchers, expected values and test IDs. A test could add a different product or type different input and still pass, if those three still match. Rule 6 in `AGENTS.md` forbids changing input data, but no script enforces it.
2. **Some weakened assertions would pass.** `trace` reads only the matcher's first argument, so adding `{ ignoreCase: true }` goes unnoticed. Narrowing a locator with `.first()` also passes if the value still matches. Assertion order is not checked.
3. **The guard can be bypassed.** It matches command text, so a script run with `node` could change protected files. It is a safety net, not a sandbox.
4. **The folder is not a git repository.** The [CI workflow](.github/workflows/checks.yml) cannot run from here, and there is no diff to show whether a case or checker changed.

## Suggested next steps

1. Put the project under version control.
2. Tighten `trace` to cover matcher options and narrowed locators. A person has to make this change, because agents may not edit `scripts/`.
