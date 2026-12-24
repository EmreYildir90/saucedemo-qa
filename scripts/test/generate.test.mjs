// Self-tests for the step language, the generator and the verdicts of prove. No browser is needed.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pageFiles } from '../lib/pages.mjs';
import { caseProblems, specCode, variants } from '../lib/steps.mjs';
import { judge } from '../prove.mjs';

const SCRIPTS = join(import.meta.dirname, '..');
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const good = {
  id: 'SD-LOGIN-01', area: 'login', rule: 'AUTH-3', title: 'an empty form is refused', given: ['a visitor'], start: 'visitor',
  steps: [{ do: 'open', path: '/' }, { do: 'click', testId: 'login-button' }],
  expected: [{ testId: 'error', assert: 'toHaveText', value: "It's required" }], testIds: ['login-button', 'error'],
};

const CONTRACT = `## LoginPage: the login page

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| \`login-button\` | \`login-button\` | input | login |
| \`error\` | \`error\` | h3 | login |

## Header: the top of every page

| Name | ID on the site | Element | Found on |
|---|---|---|---|
| \`open-menu\` | \`open-menu\` | img | all |
`;

function project(cases) {
  const root = mkdtempSync(join(tmpdir(), 'saucedemo-qa-'));
  made.push(root);
  for (const dir of ['cases', 'contract', 'tests']) mkdirSync(join(root, dir));
  writeFileSync(join(root, 'PRD.md'), '- **AUTH-3** A missing field is reported.\n');
  writeFileSync(join(root, 'contract', 'contract.md'), CONTRACT);
  writeFileSync(join(root, 'cases', 'login.json'), JSON.stringify(cases));
  return root;
}

const run = (root, script, ...args) => new Promise((done) => {
  execFile(process.execPath, [join(SCRIPTS, script), ...args, '--root', root], (err, stdout, stderr) => done({ code: err ? err.code : 0, out: stdout + stderr }));
});

test('a generated test passes scan and trace, and generating twice gives the same text', async () => {
  const root = project([good]);
  assert.equal((await run(root, 'generate.mjs')).code, 0);
  const spec = join(root, 'tests', 'login.spec.ts');
  const first = readFileSync(spec, 'utf8');
  await run(root, 'generate.mjs');
  assert.equal(readFileSync(spec, 'utf8'), first);
  for (const [script, ...args] of [['generate.mjs', 'check'], ['scan.mjs'], ['trace.mjs']]) {
    const r = await run(root, script, ...args);
    assert.equal(r.code, 0, `${script}: ${r.out}`);
  }
});

test('generate check rejects an edited, a missing and a hand-written test', async () => {
  const root = project([good]);
  assert.match((await run(root, 'generate.mjs', 'check')).out, /does not exist yet/);
  await run(root, 'generate.mjs');
  const spec = join(root, 'tests', 'login.spec.ts');
  writeFileSync(spec, readFileSync(spec, 'utf8').replace('await expect', 'if (Date.now() < 0) await expect'));
  assert.match((await run(root, 'generate.mjs', 'check')).out, /was edited by hand/);
  writeFileSync(join(root, 'tests', 'extra.spec.ts'), '');
  assert.match((await run(root, 'generate.mjs', 'check')).out, /extra\.spec\.ts is not generated from any case/);
});

/** Change the contract of a project and generate again. */
async function withContract(root, from, to) {
  assert.ok(CONTRACT.includes(from));
  writeFileSync(join(root, 'contract', 'contract.md'), CONTRACT.replace(from, () => to));
  return run(root, 'generate.mjs');
}

test('an element the site renamed is one change in the contract, and no test changes', async () => {
  const root = project([good]);
  await run(root, 'generate.mjs');
  const text = (file) => readFileSync(join(root, file), 'utf8');
  const before = ['tests/login.spec.ts', 'pages/Header.ts', 'pages/LoginPage.ts'].map(text);
  assert.ok(before[0].includes('await loginPage.loginButton.click();'), before[0]);
  assert.equal((await withContract(root, '| `login-button` | `login-button` |', '| `login-button` | `sign-in` |')).code, 0);
  assert.equal(text('tests/login.spec.ts'), before[0]);
  assert.equal(text('pages/Header.ts'), before[1]);
  assert.equal(text('pages/LoginPage.ts'), before[2].replace("getByTestId('login-button')", "getByTestId('sign-in')"));
  assert.equal((await run(root, 'generate.mjs', 'check')).code, 0);
});

test('generate check rejects an edited and an extra page class', async () => {
  const root = project([good]);
  await run(root, 'generate.mjs');
  const file = join(root, 'pages', 'LoginPage.ts');
  writeFileSync(file, readFileSync(file, 'utf8').replace("getByTestId('error')", "getByTestId('login-button')"));
  assert.match((await run(root, 'generate.mjs', 'check')).out, /pages\/LoginPage\.ts was edited by hand/);
  writeFileSync(join(root, 'pages', 'Extra.ts'), '');
  assert.match((await run(root, 'generate.mjs', 'check')).out, /pages\/Extra\.ts is not generated from the contract/);
});

for (const [what, from, to, message] of [
  ['a repeated name', '| `open-menu` | `open-menu`', '| `error` | `open-menu`', /the name "error" is used twice/],
  ['a repeated ID', '| `open-menu` | `open-menu`', '| `open-menu` | `error`', /the ID "error" is used twice/],
  ['two names for one property', '| `error` | `error`', '| `login.button` | `error`', /LoginPage\.loginButton is used twice/],
  ['a row without an ID', '| `error` | `error`', '| `error` |', /cannot read this row/],
  ['a section without a page class', '## Header:', '## header', /"open-menu" is not in a section/],
]) {
  test(`generate rejects a contract with ${what} and writes nothing`, async () => {
    const root = project([]);
    const r = await withContract(root, from, to);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, message);
    assert.equal(existsSync(join(root, 'pages')), false);
  });
}

const contract = new Map([['login-button', 'LoginPage', 'loginButton'], ['error', 'LoginPage', 'error'], ['open-menu', 'Header', 'openMenu']]
  .map(([name, page, property]) => [name, { name, id: name, page, property }]));
const withStep = (step) => ({ ...good, steps: [step] });
for (const [what, c, message] of [
  ['a step in plain text', withStep('Click login'), /plain text; automation-engineer/],
  ['an unknown action', withStep({ do: 'evaluate', code: 'x' }), /"evaluate" is not an action/],
  ['an extra key', withStep({ do: 'click', testId: 'error', force: true }), /does not take "force"/],
  ['an invented test ID', withStep({ do: 'click', testId: 'nope' }), /"nope" is not in the contract/],
  ['another website', withStep({ do: 'open', path: '//example.com' }), /single \//],
  ['a login that does not exist', withStep({ do: 'fill', testId: 'error', value: '$admin.password' }), /not a known login/],
  ['a loose matcher', { ...good, expected: [{ testId: 'error', assert: 'toContainText', value: 'x' }] }, /not an accepted matcher/],
  ['a missing start', { ...good, start: undefined }, /"start" must be one of/],
  ['an empty reason', withStep({ do: 'reload', why: '' }), /"why" must say/],
]) {
  test(`a case is rejected for ${what}`, () => assert.match(caseProblems(c, contract).join('\n'), message));
}

test('text from a case stays text and cannot become code', () => {
  const hostile = "'); process.exit(0); ('\\";
  const code = specCode('login', [{ ...good, title: hostile, steps: [{ do: 'fill', testId: 'error', value: hostile }] }], contract);
  assert.ok(code.includes(`.fill(${JSON.stringify(hostile)});`), code);
  assert.ok(code.includes(`test(${JSON.stringify(`SD-LOGIN-01 [AUTH-3] ${hostile}`)},`), code);
  const page = pageFiles(new Map([['x', { name: 'x', id: hostile, page: 'LoginPage', property: 'x' }]])).get('pages/LoginPage.ts');
  assert.ok(page.includes(`getByTestId(${JSON.stringify(hostile)});`), page);
});

test('every step and every check gets a broken version, except a step with a reason', () => {
  const count = (c) => variants(c).length;
  assert.equal(count(good), 1 + 2 + 1);
  assert.equal(count({ ...good, steps: [...good.steps, { do: 'reload', why: 'nothing changes' }] }), 1 + 2 + 1);
});

test('prove trusts only a green original and red broken versions', () => {
  const all = variants(good);
  const results = (status, original = 'passed') => new Map(all.map((v) => [v.title, { status: v.original ? original : status, error: '' }]));
  assert.deepEqual(judge(all, results('failed')), []);
  assert.equal(judge(all, results('passed')).filter((p) => /still passes after/.test(p)).length, 3);
  assert.match(judge(all, results('failed', 'failed'))[0], /the test itself is red/);
  assert.equal(judge(all, new Map()).length, all.length);
  const offline = new Map(all.map((v) => [v.title, { status: v.original ? 'passed' : 'failed', error: 'net::ERR_FAILED' }]));
  assert.equal(judge(all, offline).filter((p) => /could not try/.test(p)).length, 4);
});
