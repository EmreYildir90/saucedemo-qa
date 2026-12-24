#!/usr/bin/env node
/**
 * Draft checker. Run: npm run drafts
 * Checks every pipeline/<area>.json before a person reviews it. It finds mistakes of form; whether a
 * case really tests its rule is still for case-evaluator and the person to judge.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { caseFiles, finish, prdRules, projectRoot, read, readContract } from './lib/sources.mjs';
import { caseProblems } from './lib/steps.mjs';

const root = projectRoot();
const problems = [];
const rules = prdRules(root);
const contract = readContract(root);

const list = (v) => (Array.isArray(v) ? v : []);
const titleKey = (c) => String(c.title ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const bodyKey = (c) => JSON.stringify([c.start, c.steps, c.expected]);

const ids = new Map();
const titles = new Map();
const bodies = new Map();
function remember(c, where) {
  ids.set(c.id, where);
  titles.set(titleKey(c), where);
  bodies.set(bodyKey(c), where);
}
for (const { file, cases } of caseFiles(root)) for (const c of cases) remember(c, `${c.id} in ${file}`);

const dir = join(root, 'pipeline');
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
let drafts = 0;

for (const f of files) {
  const file = `pipeline/${f}`;
  const area = f.slice(0, -'.json'.length);
  let data;
  try {
    data = JSON.parse(read(join(dir, f)));
  } catch (err) {
    problems.push(`${file} is not valid JSON: ${err.message}`);
    continue;
  }
  if (!Array.isArray(data)) {
    problems.push(`${file} must be a JSON array`);
    continue;
  }
  for (const [index, c] of data.entries()) {
    drafts++;
    if (c === null || typeof c !== 'object') {
      problems.push(`${file} item ${index + 1} is not a case`);
      continue;
    }
    const bad = (why) => problems.push(`${file} ${c.id ?? `item ${index + 1}`}: ${why}`);

    if (!/^SD-[A-Z]+-\d{2}$/.test(c.id ?? '')) bad('id must look like SD-CART-01');
    if (c.area !== area) bad(`area must be "${area}"`);
    if (!rules.has(c.rule)) bad(`cites ${c.rule ?? 'no rule'}, which is not in PRD.md`);
    if (!titleKey(c)) bad('has no title');
    for (const key of ['given', 'steps', 'expected', 'testIds']) if (!list(c[key]).length) bad(`"${key}" must be a non-empty list`);
    for (const id of list(c.testIds)) if (!contract.has(id)) bad(`test ID "${id}" is not in the contract`);
    caseProblems(c, contract).forEach(bad);
    const used = new Set([...list(c.steps), ...list(c.expected)].map((s) => s?.testId).filter(Boolean));
    for (const id of used) if (!list(c.testIds).includes(id)) bad(`uses "${id}" but does not list it in testIds`);
    for (const id of list(c.testIds)) if (!used.has(id)) bad(`lists "${id}" in testIds but never uses it`);
    if (list(c.expected).length && list(c.expected).every((e) => (e?.value ?? null) === null)) bad('expects no exact value, only that something is visible');

    if (ids.has(c.id)) bad(`id is already used by ${ids.get(c.id)}`);
    if (titleKey(c) && titles.has(titleKey(c))) bad(`same title as ${titles.get(titleKey(c))}`);
    if (list(c.steps).length && bodies.has(bodyKey(c))) bad(`same steps and expected results as ${bodies.get(bodyKey(c))}`);
    remember(c, `${c.id} in ${file}`);
  }
}

finish('drafts', problems, `${drafts} draft case${drafts === 1 ? '' : 's'} in ${files.length} file${files.length === 1 ? '' : 's'}`);
