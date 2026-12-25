#!/usr/bin/env node
/**
 * Turns the contract into page classes and approved cases into Playwright tests, with no AI and no hand-written code.
 *   node scripts/generate.mjs         write pages/<Page>.ts and tests/<area>.spec.ts
 *   node scripts/generate.mjs check   fail if one of them differs from what the contract and cases generate
 * Only tests/smoke/ may hold hand-written tests. Nothing is ever deleted.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pageFiles } from './lib/pages.mjs';
import { caseFiles, contractProblems, finish, generatedPages, projectRoot, read, readContract, show, testFiles } from './lib/sources.mjs';
import { caseProblems, specCode } from './lib/steps.mjs';

const root = projectRoot();
const checking = process.argv[2] === 'check';
const contract = readContract(root);
const problems = contractProblems(root);
const wanted = pageFiles(contract);
const pages = wanted.size;
let count = 0;

for (const { area, file, cases, error } of caseFiles(root)) {
  if (error) problems.push(`${file} ${error}`);
  const bad = cases.flatMap((c) => caseProblems(c, contract).map((p) => `${file} ${c.id}: ${p}`));
  problems.push(...bad);
  if (!bad.length && cases.length) wanted.set(`tests/${area}.spec.ts`, specCode(area, cases, contract));
  count += cases.length;
}

for (const path of testFiles(root)) {
  const file = show(root, path);
  if (!wanted.has(file) && !file.startsWith('tests/smoke/')) problems.push(`${file} is not generated from any case; a person must remove it or add its case`);
}
for (const path of generatedPages(root)) {
  const file = show(root, path);
  if (!wanted.has(file)) problems.push(`${file} is not generated from the contract; a person must remove it`);
}

if (checking) {
  for (const [file, code] of wanted) {
    const now = read(join(root, file)).replaceAll('\r\n', '\n');
    if (now !== code) problems.push(`${file} ${now ? 'was edited by hand or is out of date' : 'does not exist yet'}; run: npm run generate`);
  }
} else if (!problems.length) {
  for (const [file, code] of wanted) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), code);
  }
}
finish(checking ? 'generate:check' : 'generate', problems, `${pages} page classes, ${count} cases in ${wanted.size - pages} test files`);
