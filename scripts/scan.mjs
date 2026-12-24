#!/usr/bin/env node
/**
 * Spec scanner. Run: npm run scan
 * Reads the code without running it and fails on fixed waits, selectors outside the contract, hidden
 * tests, tests that cite no PRD rule, and passwords written into files.
 */
import { join } from 'node:path';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { contractIds, finish, prdRules, projectRoot, read, show, testFiles } from './lib/sources.mjs';
import { parseSpec } from './lib/spec-ast.mjs';

const root = projectRoot();
const problems = [];
const rules = prdRules(root);
const contract = contractIds(root);
if (!rules.size) problems.push('PRD.md: no rules found');
if (!contract.size) problems.push('contract/contract.md: no selectors found');

const WAITS = new Map([
  ['waitForTimeout', 'fixed wait'],
  ['setTimeout', 'fixed wait'],
  ['waitForSelector', 'use a web-first expect() instead'],
]);
const SELECTORS = new Set(['locator', 'frameLocator', '$', '$$', '$eval', '$$eval', 'evaluate', 'evaluateAll', 'evaluateHandle',
  'getByRole', 'getByText', 'getByLabel', 'getByPlaceholder', 'getByAltText', 'getByTitle']);

function checkCommon(spec, name) {
  for (const { name: call, line, args } of spec.calls) {
    if (WAITS.has(call)) problems.push(`${name}:${line} ${call}(): ${WAITS.get(call)}`);
    if (args.includes('networkidle')) problems.push(`${name}:${line} networkidle: wait for something visible instead`);
    if (SELECTORS.has(call)) problems.push(`${name}:${line} ${call}(): select only with getByTestId('<contract id>')`);
  }
  for (const { id, line } of spec.ids) {
    if (id === undefined) problems.push(`${name}:${line} getByTestId() needs a literal ID so it can be checked`);
    else if (!contract.has(id)) problems.push(`${name}:${line} "${id}" is not in contract/contract.md`);
  }
}

const files = testFiles(root);
const testDir = join(root, 'tests');
for (const entry of existsSync(testDir) ? readdirSync(testDir, { recursive: true }) : []) {
  const path = join(testDir, entry);
  if (statSync(path).isFile() && !/(\.[cm]?tsx?|\.gitkeep)$/.test(path)) problems.push(`${show(root, path)}: only TypeScript files belong in tests/`);
}
const titles = new Map();
let tests = 0;
for (const file of files) {
  const name = show(root, file);
  const spec = parseSpec(file);
  checkCommon(spec, name);
  for (const { from, line } of spec.imports) {
    if (!/^(\.\.\/)+fixtures$/.test(from)) problems.push(`${name}:${line} imports "${from}": a spec may import only the fixtures`);
  }
  for (const { name: call, line } of spec.calls) if (call === 'goto') problems.push(`${name}:${line} goto(): navigate with open(page, path)`);
  for (const { name: used, line } of spec.machine) problems.push(`${name}:${line} a spec may not use ${used}`);
  for (const { what, line } of spec.hiders) problems.push(`${name}:${line} ${what} hides failures`);
  if (!spec.tests.length) problems.push(`${name}: contains no tests the scanner can read`);
  for (const t of spec.tests) {
    tests++;
    const at = `${name}:${t.line}`;
    if (!t.caseId) problems.push(`${at} title must start with a case ID: "${t.title}"`);
    else if (titles.has(t.caseId)) problems.push(`${at} ${t.caseId} is already used at ${titles.get(t.caseId)}`);
    else titles.set(t.caseId, at);
    if (!t.rules.length) problems.push(`${at} cites no PRD rule, for example [AUTH-1]: "${t.title}"`);
    for (const r of t.rules) if (!rules.has(r)) problems.push(`${at} cites ${r}, which is not in PRD.md`);
    if (!t.assertions.length) problems.push(`${at} asserts nothing: "${t.title}"`);
  }
}
if (!tests) problems.push('tests/: no tests found');
if (read(join(root, 'fixtures.ts'))) checkCommon(parseSpec(join(root, 'fixtures.ts')), 'fixtures.ts');

// Passwords belong in .env.example (public demo values) and .env. The value itself is never printed.
const secrets = [...read(join(root, '.env.example')).matchAll(/^(\w*(?:PASSWORD|SECRET|TOKEN)\w*)=(\S+)/gm)];
const SKIP = new Set(['node_modules', 'artifacts', 'playwright-report', 'test-results', '.git', '.env', '.env.example']);
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else for (const [, key, value] of secrets) if (read(path).includes(value)) problems.push(`${show(root, path)}: contains the value of ${key}; read it from the environment`);
  }
})(root);

finish('scan', problems, `${tests} tests in ${files.length} files, ${contract.size} contract selectors, ${rules.size} rules`);
