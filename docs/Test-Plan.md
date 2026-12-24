# Test plan: SauceDemo

SauceDemo is a public demo shop owned by Sauce Labs. This plan covers the functional regression tests of its main shopping flow. The rules being tested are in [PRD.md](../PRD.md).

## Scope

| In scope | Out of scope |
|---|---|
| Sign in, sign out and access without a session | The demo users that misbehave on purpose, such as `problem_user` |
| Product list and product details | Dynamic Catalog, `Generate PDF order`, `Reset App State` and the footer links |
| Sorting | Performance, load and security testing: the site is not ours |
| Cart | Browsers other than Chromium, and phones |
| Checkout, tax and totals | Accessibility and visual design |

## Approach

| Area | Rules | What the tests concentrate on |
|---|---|---|
| Login | AUTH | Valid login, each missing field, wrong data, the locked-out user, pages opened without a session |
| Inventory | INV | Exact names and prices, the detail page, the add and remove buttons |
| Sorting | SORT | The full order of the list for every option |
| Cart | CART | The badge count, removing a product, an empty cart, a page reload |
| Checkout | CHK | Required fields in order, exact item total, tax and total, cancelling, a finished order |

- Every case checks one rule and expects an exact value. Money is compared to the cent.
- Tests are generated from approved cases, so a test cannot differ from what was approved.
- `npm run prove` leaves out steps and changes expected values, and each broken version must fail. This shows that a passing test means something.
- `npm run trace` shows which cases and tests cover each rule.
- Failed tests are not retried. A test that passes only sometimes is a finding.

## Environment
- **Site:** https://www.saucedemo.com, the live site. There is no separate test environment.
- **Browser:** Chromium, through Playwright.
- **Users:** `standard_user` and `locked_out_user`. The logins come from `.env`.
- **Data:** each test starts in a new browser session with an empty cart.

## Entry criteria
Work on a story starts when:
- the story lists the PRD rules it covers;
- every element it needs is in `contract/contract.md`;
- `npm run doctor` passes.

## Exit criteria
**A story is finished** when:
- every rule it lists has at least one approved case;
- `npm run story -- <area>` passes, or each red test has a bug in Jira;
- a person has read the tests and saved the approval with `npm run lock -- save`;
- its test cases are in Jira and linked to the story;
- its closure report, `docs/closure/<area>.md`, is complete and a person has written down the decision.

**The project is ready to merge** when `npm run check` passes. That includes a case and a test for every rule.

## Roles

| Who | Does | Cannot do |
|---|---|---|
| Agents | Draft and review cases, investigate failures, publish to Jira | Approve a case, change a test, change a Jira status |
| Scripts | Generate, check, run and prove the tests | Judge whether a case tests the right thing |
| A person | Approves cases and tests, confirms bugs, closes stories, merges | |

## Risks

| Risk | What we do about it |
|---|---|
| The site can change or go down without notice | A failure is investigated before anyone calls it a bug. A renamed element is fixed in one place, the contract |
| There is no official specification. The rules describe how the site behaved on 2026-12-24, so a defect that existed then would count as correct | The rules are a regression baseline, and doubtful ones are listed below |
| An agent writes a case that looks right but checks too little | A second agent reviews it, a person approves it, and `prove` must make it fail |
| Problems that appear only in other browsers are missed | Accepted for now |

## Assumptions and open questions
- Checkout can be started with an empty cart. Is that intended? No rule covers it.
- With these prices, the tax is always rounded up. The tests cannot tell "round to the nearest cent" from "always round up".
- The order of the two $15.99 products under price sorting is not specified, so the tests compare prices there, not names.
