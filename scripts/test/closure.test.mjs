// Self-tests for the closure report: it must never look better than the results. No browser is needed.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { readContract } from '../lib/sources.mjs';
import { variants, variantsCode } from '../lib/steps.mjs';
import { fingerprints } from '../lock.mjs';

const SCRIPT = join(import.meta.dirname, '..', 'closure.mjs');
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const good = {
  id: 'SD-LOGIN-01', area: 'login', rule: 'AUTH-3', title: 'an empty form is refused', given: ['a visitor'], start: 'visitor',
  steps: [{ do: 'open', path: '/' }, { do: 'click', testId: 'login-button' }],
  expected: [{ testId: 'error', assert: 'toHaveText', value: 'Required' }], testIds: ['login-button', 'error'],
};
const TITLE = 'SD-LOGIN-01 [AUTH-3] an empty form is refused';
const STARTED = '2026-12-24T12:00:00.000Z';
const REPORT = 'docs/closure/login.md';

const playwright = (results) => JSON.stringify({ stats: { startTime: STARTED }, suites: [{ specs: results.map(([title, status]) => ({ title, tests: [{ results: [{ status, errors: [] }] }] })) }] });

/** A project whose one case was run, proved and approved. */
function project() {
  const root = mkdtempSync(join(tmpdir(), 'saucedemo-qa-'));
  made.push(root);
  const put = (file, text) => {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  put('PRD.md', '- **AUTH-3** A missing field is reported.\n- **AUTH-4** A wrong password is refused.\n');
  put('contract/contract.md', '## LoginPage: the login page\n\n| `login-button` | `login-button` | input | login |\n| `error` | `error` | h3 | login |\n');
  put('cases/login.json', JSON.stringify([good]));
  put('tests/login.spec.ts', '// the generated test\n');
  utimesSync(join(root, 'tests', 'login.spec.ts'), new Date('2026-12-24T11:00:00Z'), new Date('2026-12-24T11:00:00Z'));
  put('artifacts/results.json', playwright([[TITLE, 'passed']]));
  put('artifacts/prove-1/login.spec.ts', variantsCode([good], readContract(root)));
  put('artifacts/prove-1/results.json', playwright(variants(good).map((v) => [v.title, v.original ? 'passed' : 'failed'])));
  put('cases/approved.lock', JSON.stringify(fingerprints(root)));
  const text = (file) => readFileSync(join(root, file), 'utf8');
  const run = (...args) => new Promise((done) => {
    execFile(process.execPath, [SCRIPT, ...args, '--root', root], (err, stdout, stderr) => done({ code: err ? err.code : 0, out: stdout + stderr }));
  });
  /** What closure-reporter does: fill in the open parts. */
  const fill = (answer) => put(REPORT, text(REPORT).replace(/(met:\*\*) _To be.*_/, `$1 ${answer}`).replace(/_To be.*_/, 'No open bugs for these cases.'));
  return { put, text, run, fill };
}

test('a good run meets every criterion, and a finished report passes the check', async () => {
  const p = project();
  const r = await p.run('login');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /4 of 4 exit criteria met/);
  assert.match(p.text(REPORT), /\| AUTH-3 \| SD-LOGIN-01 \| an empty form is refused \| passed \|/);
  assert.match((await p.run('check', 'login')).out, /still has a part to fill in/);
  p.fill('Yes');
  const checked = await p.run('check', 'login');
  assert.equal(checked.code, 0, checked.out);
});

for (const [what, change, message] of [
  ['a failed test', (p) => p.put('artifacts/results.json', playwright([[TITLE, 'failed']])), /\| Every test passed \| \*\*No\*\* \| 0 of 1 passed; failed: SD-LOGIN-01/],
  ['a skipped test', (p) => p.put('artifacts/results.json', playwright([[TITLE, 'skipped']])), /\| Every case was run \| \*\*No\*\*/],
  ['no test run', (p) => p.put('artifacts/results.json', ''), /Test run: none[\s\S]*\| Every case was run \| \*\*No\*\*/],
  ['a test written after the run', (p) => p.put('tests/login.spec.ts', '// the generated test\n'), /\| Every case was run \| \*\*No\*\*/],
  ['a broken version that passed', (p) => p.put('artifacts/prove-1/results.json', playwright(variants(good).map((v) => [v.title, 'passed']))), /\| Every test can fail \| \*\*No\*\* \|.*still passes/],
  ['cases that changed after prove', (p) => p.put('artifacts/prove-1/login.spec.ts', '// older cases'), /\| Every test can fail \| \*\*No\*\* \| not proved since/],
  ['missing approval', (p) => p.put('cases/approved.lock', '{}'), /\| A person approved .* \| \*\*No\*\*/],
]) {
  test(`${what} shows as No, and a conclusion of Yes is rejected`, async () => {
    const p = project();
    change(p);
    assert.equal((await p.run('login')).code, 0);
    assert.match(p.text(REPORT), message);
    p.fill('Yes');
    const r = await p.run('check', 'login');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /the conclusion says Yes, but/);
    p.put(REPORT, p.text(REPORT).replace('met:** Yes', 'met:** No'));
    assert.equal((await p.run('check', 'login')).code, 0);
  });
}

test('changed facts are rejected, and a new run refreshes only the facts', async () => {
  const p = project();
  p.put('artifacts/results.json', playwright([[TITLE, 'failed']]));
  await p.run('login');
  p.fill('No');
  p.put(REPORT, p.text(REPORT).replace('| FAILED |', '| passed |'));
  assert.match((await p.run('check', 'login')).out, /differ from the latest results/);
  p.put('artifacts/results.json', playwright([[TITLE, 'passed']]));
  await p.run('login');
  assert.match(p.text(REPORT), /an empty form is refused \| passed \|/);
  assert.match(p.text(REPORT), /No open bugs for these cases\./);
  assert.equal((await p.run('check', 'login')).code, 0);
});

test('the project report names the rules without a case', async () => {
  const p = project();
  assert.equal((await p.run('project')).code, 0);
  assert.match(p.text('docs/closure/project.md'), /\| Every rule has a case \| \*\*No\*\* \| no case: AUTH-4 \|/);
});

test('an unknown area is refused', async () => {
  const p = project();
  for (const area of ['cart', '../x', undefined]) {
    const r = await p.run(...[area].filter(Boolean));
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /name an area/);
  }
});
