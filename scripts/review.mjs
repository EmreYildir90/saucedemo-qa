#!/usr/bin/env node
/**
 * Human approval. A person runs it in a terminal: node scripts/review.mjs <area>
 * Shows each draft in pipeline/<area>.json. Approved drafts move to cases/<area>.json; the others stay.
 * Every decision is added to pipeline/decisions.log.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { prdRules, projectRoot, read } from './lib/sources.mjs';

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.log('review: a person must run this in a terminal');
  process.exit(2);
}

const root = projectRoot();
const area = process.argv[2];
const draftFile = join(root, 'pipeline', `${area}.json`);
const caseFile = join(root, 'cases', `${area}.json`);
if (!/^[a-z]+$/.test(area ?? '') || !read(draftFile)) {
  console.log('Usage: node scripts/review.mjs <area>, where pipeline/<area>.json exists');
  process.exit(1);
}

const check = spawnSync(process.execPath, [join(import.meta.dirname, 'drafts.mjs'), '--root', root], { stdio: 'inherit' });
if (check.status !== 0) {
  console.log('review: fix the drafts first');
  process.exit(1);
}

const rules = prdRules(root);
const drafts = JSON.parse(read(draftFile));
const approved = JSON.parse(read(caseFile) || '[]');
const rl = createInterface({ input: process.stdin, output: process.stdout });
const save = (path, data) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);

for (const c of [...drafts]) {
  console.log(`\n${c.id}  ${c.title}\n  rule   ${c.rule}: ${rules.get(c.rule)}`);
  for (const g of c.given) console.log(`  given  ${g}`);
  c.steps.forEach((s, i) => console.log(`  step ${i + 1} ${s}`));
  for (const e of c.expected) console.log(`  expect ${e.testId ?? 'page'} ${e.assert} ${JSON.stringify(e.value)}`);
  let answer = '';
  while (!['a', 'r', 's', 'q'].includes(answer)) answer = (await rl.question('approve, reject, skip or quit [a/r/s/q]: ')).trim().toLowerCase();
  if (answer === 'q') break;
  if (answer === 's') continue;
  const reason = answer === 'r' ? (await rl.question('why? ')).trim() : '';
  if (answer === 'a') {
    approved.push(c);
    drafts.splice(drafts.indexOf(c), 1);
    // Write the case before the draft, so an interruption cannot lose it.
    save(caseFile, approved);
    save(draftFile, drafts);
  }
  appendFileSync(join(root, 'pipeline', 'decisions.log'), `${new Date().toISOString()} ${answer === 'a' ? 'APPROVE' : 'REJECT'} ${c.id} ${JSON.stringify(reason)}\n`);
}
rl.close();
console.log('\nreview: done. New cases need tests, so npm run trace fails until they are automated.');
