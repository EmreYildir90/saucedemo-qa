// Proves the checkers catch what they claim to catch: each test plants one violation in a temporary
// copy of the project and expects a non-zero exit that names it. Run: npm run test:checks
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, describe, test } from 'node:test';
import { fingerprints } from '../lock.mjs';

const REPO = resolve(import.meta.dirname, '..', '..');
const COPIED = ['fixtures.ts', '.env.example'];
const SAMPLE = join(import.meta.dirname, 'sample');
const SAMPLED = ['PRD.md', 'cases', 'contract', 'tests'];
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function tempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'saucedemo-qa-'));
  made.push(dir);
  return dir;
}

function node(args, { input = '', env = process.env } = {}) {
  return new Promise((done) => {
    const child = execFile(process.execPath, args, { cwd: REPO, env }, (err, stdout, stderr) => done({ code: err ? err.code : 0, out: stdout + stderr }));
    child.stdin.end(input);
  });
}

/** Copy the project, replace one piece of text in one file, and run a checker on the copy. */
async function runOn(script, file, from, to) {
  const root = tempDir();
  for (const name of COPIED) cpSync(join(REPO, name), join(root, name));
  for (const name of SAMPLED) cpSync(join(SAMPLE, name), join(root, name), { recursive: true });
  if (file) {
    const path = join(root, file);
    const before = readFileSync(path, 'utf8');
    assert.ok(before.includes(from), `${file} no longer contains the text this test replaces`);
    writeFileSync(path, before.replace(from, () => to));
  }
  return node([join(REPO, 'scripts', script), '--root', root]);
}

const CART = 'tests/cart.spec.ts';
const EXPECT_BADGE = "await expect(header.shoppingCartBadge).toHaveText('2');";
const insert = (line) => `${EXPECT_BADGE}\n  ${line}`;

describe('scan', { concurrency: 4 }, () => {
  test('accepts the project as it is', async () => assert.equal((await runOn('scan.mjs')).code, 0));
  for (const [what, to, message] of [
    ['a fixed wait', insert('await page.waitForTimeout(500);'), /waitForTimeout\(\): fixed wait/],
    ['a wait hidden behind brackets', insert("await page['waitForTimeout'](500);"), /waitForTimeout\(\): fixed wait/],
    ['networkidle', insert("await page.waitForLoadState('networkidle');"), /networkidle/],
    ['a CSS selector', insert("await page.locator('.btn').click();"), /locator\(\): use a page class/],
    ['a role selector', insert("await page.getByRole('button').click();"), /getByRole\(\): use a page class/],
    ['an ID that bypasses the page classes', insert("await page.getByTestId('title').click();"), /getByTestId\(\): use a page class/],
    ['an invented element', insert('await header.cartMagic.click();'), /Header\.cartMagic is not in contract/],
    ['an invented element on a new page object', insert('await new Header(page).cartMagic.click();'), /Header\.cartMagic is not in contract/],
    ['a computed element', insert("const key = 'title' as const; await header[key].click();"), /Header\.\? is not in contract/],
    ['parts taken out of a page object', insert('const { title } = new Header(page); await title.click();'), /parts taken out of Header/],
    ['access to the machine', insert('console.log(process.env.HOME);'), /a spec may not use process/],
    ['page.goto', insert("await page.goto('/');"), /navigate with open/],
  ]) {
    test(`rejects ${what}`, async () => {
      const r = await runOn('scan.mjs', CART, EXPECT_BADGE, to);
      assert.equal(r.code, 1, r.out);
      assert.match(r.out, message);
    });
  }
  for (const [what, file, from, to, message] of [
    ['a test that cites no rule', CART, 'SD-CART-01 [CART-1]', 'SD-CART-01', /cites no PRD rule/],
    ['a rule the PRD does not have', CART, 'SD-CART-01 [CART-1]', 'SD-CART-01 [CART-99]', /CART-99, which is not in PRD/],
    ['a skipped test', CART, "test('SD-CART-01", "test.skip('SD-CART-01", /test\.skip hides failures/],
    ['a foreign import', CART, "'../fixtures'", "'@playwright/test'", /may import only the fixtures/],
    ['a foreign file next to the page classes', CART, "'../pages/Header'", "'../pages/../scripts/x'", /may import only the fixtures/],
    ['a repeated ID in the contract', 'contract/contract.md', '| `title` | `title` |', '| `title` | `error` |', /the ID "error" is used twice/],
    ['a raw test ID in the fixtures', 'fixtures.ts', 'new InventoryPage(page).inventoryList', "page.getByTestId('inventory-list')", /fixtures\.ts:\d+ getByTestId/],
    ['a fixed wait in the fixtures', 'fixtures.ts', 'await page.goto(path);', 'await page.goto(path); await page.waitForTimeout(1);', /fixtures\.ts:\d+ waitForTimeout/],
  ]) {
    test(`rejects ${what}`, async () => {
      const r = await runOn('scan.mjs', file, from, to);
      assert.equal(r.code, 1, r.out);
      assert.match(r.out, message);
    });
  }
  test('rejects a password in a spec without printing it', async () => {
    const password = readFileSync(join(REPO, '.env.example'), 'utf8').match(/^SAUCE_PASSWORD=(\S+)/m)[1];
    const r = await runOn('scan.mjs', CART, EXPECT_BADGE, insert(`await header.title.fill('${password}');`));
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /contains the value of SAUCE_PASSWORD/);
    assert.ok(!r.out.includes(password));
  });
});

describe('trace', { concurrency: 4 }, () => {
  test('accepts the project as it is', async () => assert.equal((await runOn('trace.mjs')).code, 0));
  for (const [what, file, from, to, message] of [
    ['a changed expected value', CART, "toHaveText('2')", "toHaveText('3')", /SD-CART-02: its test does not assert shopping-cart-badge toHaveText "2"/],
    ['a weakened matcher', CART, "toHaveText('2')", "toContainText('2')", /SD-CART-02: its test does not assert/],
    ['a negated assertion', CART, "toHaveText('2')", "not.toHaveText('2')", /SD-CART-02: its test does not assert/],
    ['a case without a test', CART, 'SD-CART-02', 'SD-CART-92', /SD-CART-02: no test[\s\S]*SD-CART-92 has no case/],
    ['a rule without a case', 'PRD.md', '- **CART-1**', '- **CART-9** A new rule.\n- **CART-1**', /CART-9 has no case/],
    ['a case citing an unknown rule', 'cases/cart.json', '"CART-5"', '"CART-55"', /cites CART-55, which is not in PRD/],
    ['a case with an unknown test ID', 'cases/cart.json', '"continue-shopping"', '"keep-shopping"', /"keep-shopping" is not in the contract/],
    ['broken JSON', 'cases/cart.json', '[', '', /cases\/cart\.json is not valid JSON/],
  ]) {
    test(`rejects ${what}`, async () => {
      const r = await runOn('trace.mjs', file, from, to);
      assert.equal(r.code, 1, r.out);
      assert.match(r.out, message);
    });
  }
});

test('gate rejects a fixed wait and a focused test', async () => {
  const source = "import { test } from '../fixtures';\ntest.only('x', async ({ page }) => { await page.waitForTimeout(1); });\n";
  const r = await node(['node_modules/eslint/bin/eslint.js', '--stdin', '--stdin-filename', 'tests/planted.spec.ts'], { input: source });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /playwright\/no-wait-for-timeout/);
  assert.match(r.out, /playwright\/no-focused-test/);
});

test('doctor fails, with the fix, when the project is not set up', async () => {
  const r = await node(['scripts/doctor.mjs', '--root', tempDir(), '--no-browser']);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL {2}Packages installed/);
  assert.match(r.out, /FAIL {2}Guard hook works/);
});

test('guard limits the Atlassian tools, and asks a person where one must decide', async () => {
  const root = tempDir();
  cpSync(join(SAMPLE, 'cases'), join(root, 'cases'), { recursive: true });
  const env = { ...process.env, CLAUDE_PROJECT_DIR: root, QA_MAINTAINER: '' };
  const [approved] = JSON.parse(readFileSync(join(SAMPLE, 'cases', 'cart.json'), 'utf8'));
  const testCase = { projectKey: 'SDQA', issueType: 'Test Case', summary: `${approved.id} [${approved.rule}] ${approved.title}`, labels: [approved.id] };
  const link = (inputs, name = 'createJiraIssueLink') => ({ name, cloudId: 'x', inputs: { linkType: 'Relates', inwardIssue: 'SDQA-6', outwardIssue: 'SDQA-5', ...inputs } });
  const bug = { projectKey: 'SDQA', issueType: 'Bug', summary: 'x' };
  for (const [code, name, input = {}, decision = ''] of [
    [0, 'getJiraIssue'],
    [0, 'createJiraIssue', bug, 'ask'],
    [0, 'createJiraIssue', testCase, 'allow'],
    [0, 'createJiraIssue', { ...testCase, summary: `${testCase.summary}!` }, 'ask'],
    [0, 'createJiraIssue', { ...testCase, labels: ['SD-CART-02'] }, 'ask'],
    [0, 'createJiraIssue', { ...testCase, assignee: { name: 'x' } }, 'ask'],
    [0, 'createJiraIssue', { ...testCase, issueType: 'Bug' }, 'ask'],
    [2, 'createJiraIssue', { ...bug, issueType: 'Story' }],
    [2, 'createJiraIssue', { ...bug, projectKey: 'OTHER' }],
    [2, 'createJiraIssue', { ...bug, fields: [] }],
    [0, 'addOrEditJiraIssueComment', { issueIdOrKey: 'SDQA-5' }, 'ask'],
    [2, 'addOrEditJiraIssueComment', { issueIdOrKey: 'SDQA-5', commentId: '1' }],
    [2, 'addOrEditJiraIssueComment', { issueIdOrKey: 'OTHER-1' }],
    [2, 'editJiraIssue'],
    [2, 'transitionJiraIssue'],
    [0, 'executeWrite', link(), 'allow'],
    [2, 'executeWrite'],
    [2, 'executeWrite', link({}, 'editJiraIssue')],
    [2, 'executeWrite', link({ outwardIssue: 'OTHER-1' })],
    [2, 'executeWrite', link({ inwardIssue: undefined })],
    [2, 'executeWrite', link({ linkType: 'Blocks' })],
    [2, 'executeWrite', link({ comment: 'x' })],
    [2, 'executeDestructive'],
  ]) {
    const r = await node(['hooks/guard.mjs'], { input: JSON.stringify({ tool_name: `mcp__atlassian__${name}`, tool_input: input }), env });
    assert.equal(r.code, code, `${name}: ${r.out}`);
    if (!code) assert.equal(r.out && JSON.parse(r.out).hookSpecificOutput.permissionDecision, decision, `${name} ${JSON.stringify(input)}`);
  }
});

test('lock rejects a test that changed after approval', async () => {
  const root = tempDir();
  for (const name of SAMPLED) cpSync(join(SAMPLE, name), join(root, name), { recursive: true });
  writeFileSync(join(root, 'cases', 'approved.lock'), JSON.stringify(fingerprints(root)));
  const lock = () => node(['scripts/lock.mjs', '--root', root]);
  assert.equal((await lock()).code, 0);
  const spec = join(root, CART);
  writeFileSync(spec, `${readFileSync(spec, 'utf8')}// changed\n`);
  const r = await lock();
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /tests\/cart\.spec\.ts changed after approval/);
});

test('guard decides, explains and logs', async (t) => {
  const root = tempDir();
  const guard = (tool_name, tool_input) => node(['hooks/guard.mjs'], { input: JSON.stringify({ tool_name, tool_input }), env: { ...process.env, CLAUDE_PROJECT_DIR: root, QA_MAINTAINER: '' } });
  const cases = [
    [0, 'Bash', { command: 'npm run check 2>&1' }],
    [2, 'Bash', { command: 'cat PRD.md > /dev/null' }],
    [0, 'Read', { file_path: 'cases/login.json' }],
    [0, 'Read', { file_path: '.env.example' }],
    [0, 'Edit', { file_path: join(root, 'pipeline', 'login.json') }],
    [0, 'Bash', { command: 'npm test -- tests/login.spec.ts' }],
    [2, 'Edit', { file_path: join(root, 'tests', 'login.spec.ts') }],
    [2, 'Bash', { command: 'npm test -- --grep-invert SD-LOGIN-05' }],
    [2, 'Bash', { command: 'npx playwright test --retries=3' }],
    [2, 'Bash', { command: 'npm run test -- -c other.config.ts' }],
    [0, 'Write', { file_path: 'pipeline/cart.json' }],
    [2, 'Bash', { command: 'cd tests && rm -rf .' }],
    [2, 'Bash', { command: 'git push origin main' }],
    [2, 'Bash', { command: 'git reset --hard HEAD~1' }],
    [2, 'Bash', { command: 'curl https://example.com' }],
    [2, 'Bash', { command: 'cat .env' }],
    [2, 'Bash', { command: 'printenv' }],
    [2, 'Bash', { command: 'echo $(whoami)' }],
    [2, 'Bash', { command: 'echo "[]" > cases/login.json' }],
    [2, 'Bash', { command: "sed -i 's/43/44/' cases/checkout.json" }],
    [2, 'PowerShell', { command: 'Remove-Item tests -Recurse' }],
    [2, 'PowerShell', { command: 'Get-ChildItem Env:' }],
    [2, 'PowerShell', { command: 'Set-Content .\\cases\\login.json "[]"' }],
    [2, 'Read', { file_path: join(root, '.env') }],
    [2, 'Edit', { file_path: join(root, 'cases', 'login.json') }],
    [2, 'Write', { file_path: 'fixtures.ts' }],
    [2, 'Edit', { file_path: 'scripts/scan.mjs' }],
    [2, 'Edit', { file_path: 'tests/../cases/login.json' }],
    [2, 'Edit', { file_path: 'artifacts/hooks.log' }],
  ];
  await Promise.all(cases.map(([code, tool, input]) => t.test(`${code ? 'blocks' : 'allows'} ${tool} ${(input.command ?? input.file_path).replace(root, '<root>')}`, async () => {
    const r = await guard(tool, input);
    assert.equal(r.code, code, r.out);
    if (code) assert.match(r.out, /BLOCKED by hooks\/guard\.mjs/);
  })));
  const unreadable = await node(['hooks/guard.mjs'], { input: 'not json', env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
  assert.equal(unreadable.code, 2, 'an unreadable call must be blocked');
  const log = readFileSync(join(root, 'artifacts', 'hooks.log'), 'utf8').trim().split('\n');
  assert.equal(log.length, cases.length + 1);
  assert.equal(log.filter((l) => / ALLOW tool=/.test(l)).length, cases.filter(([code]) => code === 0).length);
});
