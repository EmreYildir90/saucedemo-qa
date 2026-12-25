# Test closure report: login

<!-- facts: written by npm run closure, do not edit -->
## Results

Test run: 2026-12-25T08:00:27.937Z

| Rule | Case | Checks that | Result |
|---|---|---|---|
| AUTH-1 | SD-LOGIN-01 | the login page shows the username field, the password field and the Login button | passed |
| AUTH-2 | SD-LOGIN-02 | a valid username and password open the products page | passed |
| AUTH-3 | SD-LOGIN-03 | an empty form reports the username first | passed |
| AUTH-3 | SD-LOGIN-04 | a missing username is reported when only the password is filled in | passed |
| AUTH-3 | SD-LOGIN-05 | a missing password is reported when only the username is filled in | passed |
| AUTH-4 | SD-LOGIN-06 | a wrong password is refused and the visitor stays on the login page | passed |
| AUTH-4 | SD-LOGIN-07 | an unknown username is refused with the same message as a wrong password | passed |
| AUTH-8 | SD-LOGIN-08 | the close button removes a login error | passed |

## Exit criteria checked by script

| Criterion | Met | Detail |
|---|---|---|
| Every case was run | Yes | 8 cases |
| Every test passed | Yes | 8 of 8 passed |
| Every test can fail | Yes | 41 broken versions all failed |
| A person approved the cases, tests and page classes | Yes | everything matches its approval |
<!-- end of facts -->

## Jira

| Criterion | Met | Detail |
|---|---|---|
| Every rule in the story has a case | Yes | every rule in SDQA-5 has a case |
| Every case is in Jira and linked to the story | Yes | SD-LOGIN-01 to SD-LOGIN-08 are SDQA-14 to SDQA-21, each linked to SDQA-5 |
| Every failed test has an open bug | "no failed tests" | no failed tests |

No open bugs for these cases.

## Conclusion

**Exit criteria met:** Yes

The tests covered the sign-in rules of SDQA-5 (AUTH-1, AUTH-2, AUTH-3, AUTH-4 and AUTH-8), and no criterion in either table is unmet. The locked-out user, pages opened without a session and logging out (AUTH-5, AUTH-6 and AUTH-7) are not part of this story and were not tested by these cases, although the test plan names the first two under Login. According to the test plan, the live site can change without notice, the rules describe how it behaved rather than an official specification, and problems in other browsers would be missed. Next, a person should read this report, write down the decision and make sure those other AUTH rules are covered before the project is called ready.

## Decision

A person decides whether testing is finished.

- Decision: Accepted. All 8 login tests passed and no defects were found. SDQA-5 is done.
- Name and date: Emre Y, 2026-12-25
