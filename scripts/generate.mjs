#!/usr/bin/env node
/**
 * Turns approved cases into Playwright tests, with no AI and no hand-written code.
 *   node scripts/generate.mjs         write tests/<area>.spec.ts for every cases/<area>.json
 *   node scripts/generate.mjs check   fail if a test file differs from what its cases generate
 * Only tests/smoke/ may hold hand-written tests. Nothing is ever deleted.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caseFiles, contractIds, finish, projectRoot, read, show, testFiles } from './lib/sources.mjs';
import { caseProblems, specCode } from './lib/steps.mjs';

const root = projectRoot();
const checking = process.argv[2] === 'check';
const contract = contractIds(root);
const problems = [];
const wanted = new Map();
let count = 0;

for (const { area, file, cases, error } of caseFiles(root)) {
  if (error) problems.push(`${file} ${error}`);
  const bad = cases.flatMap((c) => caseProblems(c, contract).map((p) => `${file} ${c.id}: ${p}`));
  problems.push(...bad);
  if (!bad.length && cases.length) wanted.set(`tests/${area}.spec.ts`, specCode(area, cases));
  count += cases.length;
}

for (const path of testFiles(root)) {
  const file = show(root, path);
  if (!wanted.has(file) && !file.startsWith('tests/smoke/')) problems.push(`${file} is not generated from any case; a person must remove it or add its case`);
}

if (checking) {
  for (const [file, code] of wanted) {
    const now = read(join(root, file)).replaceAll('\r\n', '\n');
    if (now !== code) problems.push(`${file} ${now ? 'was edited by hand or is out of date' : 'does not exist yet'}; run: npm run generate`);
  }
} else if (!problems.length) {
  mkdirSync(join(root, 'tests'), { recursive: true });
  for (const [file, code] of wanted) writeFileSync(join(root, file), code);
}
finish(checking ? 'generate:check' : 'generate', problems, `${count} cases in ${wanted.size} test files`);
