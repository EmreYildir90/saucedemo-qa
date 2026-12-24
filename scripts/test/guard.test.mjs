// Attacks the guard and the GitHub referee. Nothing here is executed: the guard only reads the text of a call.
// Run: npm run test:checks
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, describe, test } from 'node:test';

const REPO = resolve(import.meta.dirname, '..', '..');
const root = mkdtempSync(join(tmpdir(), 'saucedemo-qa-guard-'));
after(() => rmSync(root, { recursive: true, force: true }));

function node(script, input, env) {
  return new Promise((done) => {
    const child = execFile(process.execPath, [join(REPO, script)], { env: { ...process.env, ...env } }, (err, stdout, stderr) => done({ code: err ? err.code : 0, out: stdout + stderr }));
    child.stdin.end(input);
  });
}
const guard = (tool_name, tool_input, mode = '') => node('hooks/guard.mjs', JSON.stringify({ tool_name, tool_input }), { CLAUDE_PROJECT_DIR: root, QA_MAINTAINER: mode });

const COMMANDS_BLOCKED = [
  `node -e "require('fs').rmSync('cases',{recursive:true})"`,
  `node -e "require('fs').writeFileSync('cases/login.json','[]')"`,
  `node -e "require('fs').writeFileSync('ca'+'ses/login.json','[]')"`,
  `node -e "console.log(process.env)"`,
  `node -e "fetch('https://example.com')"`,
  'node tests/helper.mjs',
  'node scripts/lock.mjs save',
  'cd cases && echo "[]" > login.json',
  `python -c "open('cases/login.json','w').write('[]')"`,
  'git apply change.patch',
  'git checkout main cases/login.json',
  'git stash',
  'git commit -am "x"',
  'git push',
  'git -C . push',
  'git log --output=cases/login.json',
  'git diff --no-index /dev/null .env',
  'git branch other',
  'gh pr merge 1 --admin',
  'gh pr edit 1 --add-label referee-approved',
  'cat .en*',
  'npx some-package',
  'npx playwright test',
  'npm install some-package',
  'npm run lock -- save',
  'npm run review -- login',
  'npm run story -- login --root .',
  'npm run story -- ../x',
  'npm run closure -- login --root .',
  'npm run drill -- login',
  'npm test -- --retries=3',
  'npm test -- --config=tests/my.config.ts',
  'npm test -- --grep-invert SD-LOGIN-05',
  'npm test -- tests/login.spec.ts --retries=3',
  'npm test -- tests/../cases/x.spec.ts',
  'npm run scan && rm -rf cases',
  'npm run scan; git push',
  'npm run scan\ngit push',
  'npm run scan | tee cases/login.json',
  'npm run scan > cases/login.json',
  'npm run scan &',
  'QA_MAINTAINER=1 npm run scan',
  'export QA_MAINTAINER=1',
  '',
];
const COMMANDS_ALLOWED = ['npm run scan', 'npm run check 2>&1', 'npm run --silent drafts', 'npm test', 'npm test -- tests/login.spec.ts',
  'npm test -- tests/smoke/smoke.spec.ts', 'npm run prove -- login', 'npm run story -- login', 'npm run closure -- login', 'npm run closure:check -- login', 'npm run lock', 'git status', 'git log --oneline -5', 'git diff --stat'];
const FILES_BLOCKED = ['pages/LoginPage.ts', 'tests/tsconfig.json', 'tests/login.spec.ts', 'cases/approved.lock', 'cases/login.json', 'artifacts/results.json', 'artifacts/heal-baseline.json',
  'artifacts/hooks.log', 'pipeline/decisions.log', 'pipeline/package.json', 'pipeline/../cases/login.json', 'docs/eslint.config.js', '.mcp.json', '.npmrc', '.env', '.gitignore',
  '.git/hooks/pre-commit', '.git/config', 'node_modules/@playwright/test/index.js', '.claude/settings.local.json', 'scripts/scan.mjs', '../elsewhere.json', join(homedir(), '.claude', 'settings.json')];
const OTHER_BLOCKED = [
  ['Read', { file_path: '.env' }],
  ['Read', { file_path: join(root, '.ENV') }],
  ['Read', { file_path: '.env.' }],
  ['Read', { file_path: 'ENV~1' }],
  ['Read', { file_path: join(homedir(), '.claude', '.credentials.json') }],
  ['Grep', { pattern: '.', path: '.env' }],
  ['Grep', { pattern: '.', glob: '.env' }],
  ['Grep', { pattern: '.', glob: '*' }],
  ['Grep', { pattern: '.', glob: '.e*' }],
  ['Grep', { pattern: '.', glob: '*.{json,env}' }],
  ['Grep', { pattern: '.', glob: '*.json .env' }],
  ['WebFetch', { url: 'https://example.com' }],
  ['Monitor', { command: 'git push' }],
  ['Agent', { prompt: 'x', isolation: 'remote' }],
  ['mcp__other__write', {}],
  ['SomeNewTool', {}],
];
const OTHER_ALLOWED = [
  ['Read', { file_path: 'cases/login.json' }],
  ['Read', { file_path: '.env.example' }],
  ['Read', { file_path: join(homedir(), '.claude', 'projects', 'x', 'output.txt') }],
  ['Grep', { pattern: 'x' }],
  ['Grep', { pattern: 'x', glob: '**/*.{ts,json}' }],
  ['Glob', { pattern: '**/*' }],
  ['Write', { file_path: 'pipeline/login.json' }],
  ['Edit', { file_path: join(root, 'docs', 'FILES.md') }],
  ['SubagentHandback', { subagent_id: 'x' }],
  ['Agent', { prompt: 'x', subagent_type: 'case-evaluator' }],
  ['mcp__atlassian__getJiraIssue', { issueIdOrKey: 'SDQA-5' }],
];
const strict = [
  ...COMMANDS_BLOCKED.flatMap((command) => [[2, 'Bash', { command }], [2, 'PowerShell', { command }]]),
  ...COMMANDS_ALLOWED.map((command) => [0, 'Bash', { command }]),
  ...FILES_BLOCKED.flatMap((file_path) => [[2, 'Write', { file_path }], [2, 'Edit', { file_path }]]),
  ...OTHER_BLOCKED.map((c) => [2, ...c]),
  ...OTHER_ALLOWED.map((c) => [0, ...c]),
];

describe('strict guard', { concurrency: 8 }, () => {
  for (const [code, tool, input] of strict) {
    test(`${code ? 'blocks' : 'allows'} ${tool} ${JSON.stringify(input).replaceAll(JSON.stringify(root).slice(1, -1), '<root>')}`, async () => {
      const r = await guard(tool, input);
      assert.equal(r.code, code, r.out);
    });
  }
});

test('maintenance mode needs QA_MAINTAINER=1, keeps the old limits and marks the log', async () => {
  const other = { command: 'node tool.mjs' };
  assert.equal((await guard('Bash', other)).code, 2);
  assert.equal((await guard('Bash', other, 'yes')).code, 2);
  assert.equal((await guard('Bash', other, '1')).code, 0);
  assert.equal((await guard('Bash', { command: 'git push' }, '1')).code, 2);
  assert.equal((await guard('Edit', { file_path: 'cases/login.json' }, '1')).code, 2);
  assert.equal((await guard('mcp__atlassian__editJiraIssue', {}, '1')).code, 2);
  assert.match(readFileSync(join(root, 'artifacts', 'hooks.log'), 'utf8'), /ALLOW tool=Bash target="node tool\.mjs" mode=maintenance/);
});

test('the guard is registered for every tool, and a guard that fails blocks the call', () => {
  const { hooks } = JSON.parse(readFileSync(join(REPO, '.claude', 'settings.json'), 'utf8'));
  assert.ok(hooks.PreToolUse.some((h) => h.matcher === '*' && h.hooks.some((x) => /hooks\/guard\.mjs" \|\| exit 2$/.test(x.command) && x.onFailure === 'block')));
});

describe('referee', () => {
  const approved = { ACTION: 'labeled', LABEL: 'referee-approved' };
  for (const [what, code, files, env] of [
    ['accepts drafts and documentation', 0, [['pipeline/login.json', null], ['docs/FILES.md', null], ['README.md', null]], { ACTION: 'opened' }],
    ['rejects a changed checker', 1, [['scripts/scan.mjs', null]], { ACTION: 'opened' }],
    ['rejects a changed case next to a document', 1, [['docs/FILES.md', null], ['cases/login.json', null]], { ACTION: 'synchronize' }],
    ['rejects a file nobody listed', 1, [['new-tool.js', null]], { ACTION: 'opened' }],
    ['rejects a config file hidden in docs', 1, [['docs/eslint.config.js', null]], { ACTION: 'opened' }],
    ['rejects a case renamed into docs', 1, [['docs/old.md', 'cases/login.json']], { ACTION: 'opened' }],
    ['accepts a change when the label is added', 0, [['scripts/scan.mjs', null]], approved],
    ['rejects another label', 1, [['scripts/scan.mjs', null]], { ACTION: 'labeled', LABEL: 'bug' }],
    ['rejects a push after the label', 1, [['scripts/scan.mjs', null]], { ACTION: 'synchronize', LABEL: '' }],
    ['rejects an empty list', 1, [], approved],
    ['rejects a list GitHub cut short', 1, Array.from({ length: 3000 }, (_, i) => [`docs/a${i}.md`, null]), approved],
  ]) {
    test(what, async () => {
      const r = await node('scripts/referee.mjs', files.map((f) => JSON.stringify(f)).join('\n'), { ACTION: '', LABEL: '', ...env });
      assert.equal(r.code, code, r.out);
    });
  }
  test('runs from main, with read access only, and never checks out the pull request', () => {
    const text = readFileSync(join(REPO, '.github', 'workflows', 'referee.yml'), 'utf8');
    assert.match(text, /pull_request_target:/);
    assert.match(text, /ref: main/);
    assert.doesNotMatch(text, /head\.(?:sha|ref)|: write/);
  });
});
