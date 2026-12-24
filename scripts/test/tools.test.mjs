// Self-tests for drafts, review, lock, heal and triage, and for the rules on what a test file may be.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';

const REPO = process.env.REPO ?? resolve(import.meta.dirname, '..', '..');
const SAMPLE = join(REPO, 'scripts', 'test', 'sample');
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** A temporary project made of the frozen samples. */
function project() {
  const root = mkdtempSync(join(tmpdir(), 'saucedemo-qa-'));
  made.push(root);
  for (const name of ['PRD.md', 'cases', 'contract', 'tests']) cpSync(join(SAMPLE, name), join(root, name), { recursive: true });
  for (const name of ['fixtures.ts', '.env.example']) cpSync(join(REPO, name), join(root, name));
  return root;
}

function run(script, root, ...args) {
  return new Promise((done) => {
    const child = execFile(process.execPath, [join(REPO, 'scripts', script), ...args, '--root', root], { cwd: REPO },
      (err, stdout, stderr) => done({ code: err ? err.code : 0, out: stdout + stderr }));
    child.stdin.end();
  });
}

function put(root, file, text) {
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), text);
}

const draft = (over) => JSON.stringify([{
  id: 'SD-CART-90', area: 'cart', rule: 'CART-1', title: 'A new draft', given: ['signed in'], start: 'shopper', steps: [{ do: 'click', testId: 'add-to-cart-sauce-labs-backpack' }],
  expected: [{ testId: 'shopping-cart-badge', assert: 'toHaveText', value: '1' }], testIds: ['add-to-cart-sauce-labs-backpack', 'shopping-cart-badge'], ...over,
}]);

test('drafts accepts a good draft and names what is wrong with a bad one', async () => {
  const root = project();
  put(root, 'pipeline/cart.json', draft());
  assert.equal((await run('drafts.mjs', root)).code, 0);
  put(root, 'pipeline/cart.json', draft({ rule: 'CART-99' }));
  const r = await run('drafts.mjs', root);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /CART-99, which is not in PRD/);
});

test('review and lock save refuse to run without a person', async () => {
  const root = project();
  put(root, 'pipeline/cart.json', draft());
  assert.equal((await run('review.mjs', root, 'cart')).code, 2);
  assert.equal((await run('lock.mjs', root, 'save')).code, 2);
});

test('heal check shows a changed ID and rejects any other change', async () => {
  const root = project();
  const contract = join(root, 'contract', 'contract.md');
  const original = readFileSync(contract, 'utf8');
  const check = () => run('heal.mjs', root, 'check');
  assert.equal((await run('heal.mjs', root, 'drill', 'cart')).code, 0);
  const drilled = await check();
  assert.equal(drilled.code, 0, drilled.out);
  assert.match(drilled.out, /changed shopping-cart-link: "shopping-cart-link" -> "shopping-cart-link-old"/);
  writeFileSync(contract, original);
  assert.match((await check()).out, /everything matches the snapshot/);
  writeFileSync(contract, original.replace('| `title` |', '| `heading` |'));
  assert.match((await check()).out, /contract\.md:\d+ changed something other than an ID/);
  writeFileSync(contract, original);
  const spec = join(root, 'tests', 'cart.spec.ts');
  writeFileSync(spec, readFileSync(spec, 'utf8').replace("toHaveText('2')", "toHaveText('3')"));
  const r = await check();
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /tests\/cart\.spec\.ts:\d+ changed something other than an ID/);
});

test('story stops before any test runs when the area or its cases are wrong', async () => {
  const root = project();
  assert.match((await run('story.mjs', root, 'nothere')).out, /name an area that has approved cases/);
  const r = await run('story.mjs', root, 'cart'); // the frozen sample cases hold plain steps
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /stopped at: write the tests/);
  assert.doesNotMatch(r.out, /story: check the tests/);
});

test('triage tells a wrong value from a missing element', async () => {
  const root = project();
  const failed = (title, message) => ({ title, tests: [{ results: [{ status: 'failed', errors: [{ message }] }] }] });
  put(root, 'artifacts/results.json', JSON.stringify({ suites: [{ specs: [
    failed('first', 'Expected: "1"\nReceived: "2"'),
    failed('second', 'Expected: "1"\nError: element(s) not found'),
  ] }] }));
  const r = await run('triage.mjs', root);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /wrong value +first/);
  assert.match(r.out, /element not found +second/);
});

test('scan rejects a JavaScript test file', async () => {
  const root = project();
  put(root, 'tests/sneaky.spec.js', 'process.exit(0);\n');
  const r = await run('scan.mjs', root);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /tests\/sneaky\.spec\.js: only TypeScript/);
});

for (const [what, line, message] of [
  ['fetch', "await fetch('https://example.com');", /may not use fetch/],
  ['the request client', "await page.request.get('/');", /may not use request/],
  ['the request client in brackets', "await page['request'].get('/');", /may not use request/],
  ['a constructor', "(() => 1).constructor('return 1');", /may not use constructor/],
]) {
  test(`scan rejects ${what} in a spec`, async () => {
    const root = project();
    const spec = join(root, 'tests', 'cart.spec.ts');
    const badge = "await expect(header.shoppingCartBadge).toHaveText('2');";
    const before = readFileSync(spec, 'utf8');
    assert.ok(before.includes(badge));
    writeFileSync(spec, before.replace(badge, () => `${badge}\n  ${line}`));
    const r = await run('scan.mjs', root);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, message);
  });
}
