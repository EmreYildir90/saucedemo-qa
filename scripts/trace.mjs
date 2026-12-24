#!/usr/bin/env node
/**
 * Traceability: PRD rule -> case -> test. Run: npm run trace
 * Fails when a rule has no case, a case has no test, a test has no case, or a test no longer checks
 * exactly what its case expects. Writes artifacts/traceability.md.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caseFiles, finish, prdRules, projectRoot, readContract, show, testFiles } from './lib/sources.mjs';
import { parseSpec } from './lib/spec-ast.mjs';

const root = projectRoot();
const problems = [];
const rules = prdRules(root);
const contract = readContract(root);
const filled = (v) => Array.isArray(v) && v.length > 0;

const tests = new Map();
for (const file of testFiles(root)) {
  for (const t of parseSpec(file, contract).tests) if (t.caseId?.startsWith('SD-')) tests.set(t.caseId, { ...t, file: show(root, file) });
}

const cases = new Map();
const files = caseFiles(root);
if (!files.length) problems.push('cases/: no case files found');
for (const { area, file, cases: list, error } of files) {
  if (error) problems.push(`${file} ${error}`);
  for (const c of list) {
    const bad = (why) => problems.push(`${file} ${c.id ?? '(no id)'}: ${why}`);
    if (!/^SD-[A-Z]+-\d{2}$/.test(c.id ?? '')) bad('id must look like SD-CART-01');
    if (cases.has(c.id)) bad('duplicate id');
    cases.set(c.id, c);
    if (c.area !== area) bad(`area must be "${area}"`);
    if (!c.title) bad('has no title');
    if (!rules.has(c.rule)) bad(`cites ${c.rule ?? 'no rule'}, which is not in PRD.md`);
    for (const key of ['given', 'steps', 'expected', 'testIds']) if (!filled(c[key])) bad(`"${key}" must be a non-empty list`);
    for (const id of c.testIds ?? []) if (!contract.has(id)) bad(`test ID "${id}" is not in the contract`);
    for (const e of c.expected ?? []) if (e.testId && !c.testIds?.includes(e.testId)) bad(`expects "${e.testId}" but does not list it in testIds`);

    const t = tests.get(c.id);
    if (!t) { bad(`no test; expected one in tests/${area}.spec.ts`); continue; }
    if (t.file !== `tests/${area}.spec.ts`) bad(`its test is in ${t.file}, not tests/${area}.spec.ts`);
    if (!t.rules.includes(c.rule)) bad(`its test does not cite [${c.rule}]`);
    for (const id of c.testIds ?? []) if (!t.ids.has(id)) bad(`its test never uses "${id}"`);
    for (const e of c.expected ?? []) {
      const same = (a) => a.matcher === e.assert && JSON.stringify(a.value) === JSON.stringify(e.value ?? null) && (!e.testId || a.ids.has(e.testId));
      if (!t.assertions.some(same)) bad(`its test does not assert ${e.testId ?? 'page'} ${e.assert} ${JSON.stringify(e.value ?? null)}`);
    }
  }
}
for (const [id, t] of tests) if (!cases.has(id)) problems.push(`${t.file}:${t.line} ${id} has no case`);

const rows = [];
for (const [rule, text] of rules) {
  const citing = [...cases.values()].filter((c) => c.rule === rule);
  if (!citing.length) problems.push(`PRD.md ${rule} has no case`);
  rows.push(`| ${rule} | ${text.replaceAll('|', '/')} | ${citing.map((c) => `${c.id}${tests.has(c.id) ? '' : ' (no test)'}`).join(', ') || '**none**'} |`);
}
mkdirSync(join(root, 'artifacts'), { recursive: true });
writeFileSync(join(root, 'artifacts', 'traceability.md'), `# Traceability\n\nWritten by \`npm run trace\`. Do not edit.\n\n| Rule | Requirement | Cases, each with a test of the same ID |\n|---|---|---|\n${rows.join('\n')}\n`);

finish('trace', problems, `${rules.size} rules, ${cases.size} cases, ${tests.size} tests; table in artifacts/traceability.md`);
